import os
import json
import joblib
import urllib.request
from datetime import datetime
from typing import Dict, Any, List, Optional
import numpy as np
import psycopg2
from psycopg2.extras import RealDictCursor, Json
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.decomposition import TruncatedSVD
from sklearn.preprocessing import normalize

from app.config import settings
from app.core.logging import logger
from app.services.risk_service import RiskService

EMBEDDING_DIM = 64


class RagService:
    """
    Local, zero-cost Retrieval-Augmented Generation (RAG) engine.
    Indexes public stock research documents using local TF-IDF + LSA dense embeddings
    and generates strictly citation-grounded answers (Ollama local LLM if active,
    otherwise deterministic retrieval-grounded synthesis).
    """

    def __init__(self):
        os.makedirs(settings.MODEL_DIR, exist_ok=True)
        self.vectorizer_path = os.path.join(settings.MODEL_DIR, "rag_vectorizer.joblib")
        self.svd_path = os.path.join(settings.MODEL_DIR, "rag_svd.joblib")
        self.risk_service = RiskService()

    def _collect_corpus(self) -> List[Dict[str, Any]]:
        conn = psycopg2.connect(settings.DATABASE_URL)
        docs: List[Dict[str, Any]] = []
        try:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                # 1. Stock Profiles
                cur.execute(
                    """
                    SELECT id, symbol, "companyName", exchange, sector, description,
                           "currentPrice", "dayHigh", "dayLow", "changePercent", "marketCap", "peRatio", volume
                    FROM stocks ORDER BY symbol ASC;
                    """
                )
                stocks = cur.fetchall()
                for s in stocks:
                    docs.append(
                        {
                            "stock_id": s["id"],
                            "symbol": s["symbol"],
                            "source_type": "STOCK_PROFILE",
                            "source_id": s["id"],
                            "title": f"{s['symbol']} ({s['companyName']}) - Profile & Valuation",
                            "content": (
                                f"Stock {s['symbol']} ({s['companyName']}) trades on {s['exchange']} in the {s['sector']} sector. "
                                f"Sample current price: ₹{s['currentPrice']:.2f}, change: {s['changePercent']:+.2f}%, "
                                f"day range: ₹{s['dayLow']:.2f} to ₹{s['dayHigh']:.2f}, market cap: {s['marketCap']}, "
                                f"P/E ratio: {s['peRatio']}, volume: {s['volume']}. Description: {s['description']}"
                            ),
                        }
                    )

                # 2. Latest ML Predictions per stock
                cur.execute(
                    """
                    SELECT DISTINCT ON (sp."stockId", m.name)
                        sp.id, sp."stockId", s.symbol, m.name as model_name,
                        sp."predictedPrice", sp."currentPrice", sp."predictedReturn",
                        sp."confidenceLower", sp."confidenceUpper", sp."targetDate", sp.explanation, sp."featuresUsed"
                    FROM stock_predictions sp
                    JOIN stocks s ON sp."stockId" = s.id
                    JOIN ml_models m ON sp."modelId" = m.id
                    ORDER BY sp."stockId", m.name, sp."createdAt" DESC;
                    """
                )
                for p in cur.fetchall():
                    feats = p["featuresUsed"] or {}
                    rsi_str = f"RSI(14)={feats.get('rsi_14'):.1f}" if isinstance(feats.get("rsi_14"), (int, float)) else ""
                    macd_str = f"MACD={feats.get('macd'):.2f}" if isinstance(feats.get("macd"), (int, float)) else ""
                    docs.append(
                        {
                            "stock_id": p["stockId"],
                            "symbol": p["symbol"],
                            "source_type": "PREDICTION",
                            "source_id": p["id"],
                            "title": f"{p['symbol']} Latest Prediction ({p['model_name']})",
                            "content": (
                                f"ML prediction for {p['symbol']} using {p['model_name']}: "
                                f"Current price ₹{p['currentPrice']:.2f}, predicted next-day close ₹{p['predictedPrice']:.2f} "
                                f"({p['predictedReturn']:+.2f}% return) for target date {str(p['targetDate'])[:10]}. "
                                f"95% confidence bounds: ₹{p['confidenceLower']} to ₹{p['confidenceUpper']}. "
                                f"Technical indicators at prediction time: {rsi_str} {macd_str}. {p['explanation'] or ''}"
                            ),
                        }
                    )

                # 3. Latest Multi-factor Recommendations per stock
                cur.execute(
                    """
                    SELECT DISTINCT ON (ar."stockId")
                        ar.id, ar."stockId", s.symbol, ar.classification, ar."confidenceScore",
                        ar."riskLevel", ar.summary, ar."technicalFactors", ar."sentimentFactors", ar."generatedAt"
                    FROM ai_recommendations ar
                    JOIN stocks s ON ar."stockId" = s.id
                    ORDER BY ar."stockId", ar."generatedAt" DESC;
                    """
                )
                for rec in cur.fetchall():
                    docs.append(
                        {
                            "stock_id": rec["stockId"],
                            "symbol": rec["symbol"],
                            "source_type": "RECOMMENDATION",
                            "source_id": rec["id"],
                            "title": f"{rec['symbol']} AI Research Classification ({rec['classification']})",
                            "content": (
                                f"AI Research Recommendation for {rec['symbol']}: Classification is {rec['classification']} "
                                f"with confidence score {rec['confidenceScore']} and risk level {rec['riskLevel']}. "
                                f"Synthesis summary: {rec['summary']}"
                            ),
                        }
                    )

                # 4. Financial News & FinBERT Sentiment
                cur.execute(
                    """
                    SELECT fn.id, fn.title, fn.summary, fn.source, fn.category, fn."relatedSymbols",
                           ns.sentiment, ns."compoundScore", ns."stockId"
                    FROM financial_news fn
                    LEFT JOIN LATERAL (
                        SELECT sentiment, "compoundScore", "stockId"
                        FROM news_sentiments
                        WHERE "newsId" = fn.id
                        ORDER BY "analyzedAt" DESC LIMIT 1
                    ) ns ON true
                    ORDER BY fn."publishedAt" DESC;
                    """
                )
                for n in cur.fetchall():
                    syms = ", ".join(n["relatedSymbols"] or [])
                    sent_txt = f"FinBERT Sentiment: {n['sentiment']} (compound score {n['compoundScore']})" if n["sentiment"] else "Sentiment not yet scored."
                    docs.append(
                        {
                            "stock_id": n["stockId"],
                            "symbol": (n["relatedSymbols"][0] if n["relatedSymbols"] else None),
                            "source_type": "SENTIMENT",
                            "source_id": n["id"],
                            "title": f"News ({n['source']}): {n['title']}",
                            "content": (
                                f"Financial News Article ({n['category']}, source {n['source']}) related to [{syms}]: "
                                f"{n['title']}. {n['summary']} {sent_txt}"
                            ),
                        }
                    )

                # 5. Latest Risk Analyses (ensure stocks have at least 1 risk record if needed)
                cur.execute(
                    """
                    SELECT DISTINCT ON (ra."stockId")
                        ra.id, ra."stockId", s.symbol, ra."calculationPeriodDays", ra."dataPointsUsed",
                        ra."historicalVolatility", ra."annualizedVolatility", ra."maxDrawdown",
                        ra."sharpeRatio", ra.beta, ra.var95, ra.var99, ra."riskLevel"
                    FROM risk_analyses ra
                    JOIN stocks s ON ra."stockId" = s.id
                    ORDER BY ra."stockId", ra."calculatedAt" DESC;
                    """
                )
                existing_risk_rows = cur.fetchall()
                risk_stock_ids = {r["stockId"] for r in existing_risk_rows}
        finally:
            conn.close()

        # Generate risk rows for any stocks lacking one yet so RAG always has complete risk coverage
        for s in stocks:
            if s["id"] not in risk_stock_ids:
                try:
                    self.risk_service.analyze_stock_risk(s["id"], lookback_days=90)
                except Exception:
                    pass

        conn = psycopg2.connect(settings.DATABASE_URL)
        try:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute(
                    """
                    SELECT DISTINCT ON (ra."stockId")
                        ra.id, ra."stockId", s.symbol, ra."calculationPeriodDays", ra."dataPointsUsed",
                        ra."historicalVolatility", ra."annualizedVolatility", ra."maxDrawdown",
                        ra."sharpeRatio", ra.beta, ra.var95, ra.var99, ra."riskLevel"
                    FROM risk_analyses ra
                    JOIN stocks s ON ra."stockId" = s.id
                    ORDER BY ra."stockId", ra."calculatedAt" DESC;
                    """
                )
                for rk in cur.fetchall():
                    docs.append(
                        {
                            "stock_id": rk["stockId"],
                            "symbol": rk["symbol"],
                            "source_type": "RISK",
                            "source_id": rk["id"],
                            "title": f"{rk['symbol']} Quantitative Risk Profile ({rk['riskLevel']})",
                            "content": (
                                f"Risk Analysis for {rk['symbol']} over {rk['dataPointsUsed']} trading days: "
                                f"Risk Level = {rk['riskLevel']}, Annualized Volatility = {rk['annualizedVolatility']}%, "
                                f"Daily Volatility = {rk['historicalVolatility']}%, Max Drawdown = {rk['maxDrawdown']}%, "
                                f"Sharpe Ratio = {rk['sharpeRatio']}, Beta = {rk['beta']}, "
                                f"1-Day 95% VaR = {rk['var95']}%, 99% VaR = {rk['var99']}%."
                            ),
                        }
                    )
        finally:
            conn.close()

        return docs

    def index_documents(self) -> Dict[str, Any]:
        docs = self._collect_corpus()
        if not docs:
            return {"indexed_count": 0, "embedding_model": "local-tfidf-lsa-v1"}

        texts = [f"{d['title']} {d['content']}" for d in docs]
        vectorizer = TfidfVectorizer(stop_words="english", max_features=2048, ngram_range=(1, 2))
        tfidf_matrix = vectorizer.fit_transform(texts)

        n_components = min(EMBEDDING_DIM, tfidf_matrix.shape[1] - 1, tfidf_matrix.shape[0] - 1)
        if n_components >= 2:
            svd = TruncatedSVD(n_components=n_components, random_state=42)
            dense = normalize(svd.fit_transform(tfidf_matrix))
        else:
            svd = None
            dense = normalize(tfidf_matrix.toarray())

        joblib.dump(vectorizer, self.vectorizer_path)
        joblib.dump(svd, self.svd_path)

        conn = psycopg2.connect(settings.DATABASE_URL)
        try:
            with conn.cursor() as cur:
                for idx, doc in enumerate(docs):
                    emb_list = [float(x) for x in dense[idx]]
                    cur.execute(
                        """
                        INSERT INTO rag_documents (
                            id, "stockId", "sourceType", "sourceId", title, content, "embeddingModel", embedding, "updatedAt"
                        ) VALUES (
                            gen_random_uuid(), %s, %s, %s, %s, %s, %s, %s, NOW()
                        )
                        ON CONFLICT ("sourceType", "sourceId") DO UPDATE SET
                            "stockId" = EXCLUDED."stockId",
                            title = EXCLUDED.title,
                            content = EXCLUDED.content,
                            "embeddingModel" = EXCLUDED."embeddingModel",
                            embedding = EXCLUDED.embedding,
                            "updatedAt" = NOW();
                        """,
                        (
                            doc["stock_id"],
                            doc["source_type"],
                            doc["source_id"],
                            doc["title"],
                            doc["content"],
                            "local-tfidf-lsa-v1",
                            emb_list,
                        ),
                    )
                conn.commit()
        finally:
            conn.close()

        logger.info(f"Indexed {len(docs)} documents into rag_documents.")
        return {"indexed_count": len(docs), "embedding_model": "local-tfidf-lsa-v1"}

    def _embed_query(self, query: str) -> Optional[np.ndarray]:
        if not os.path.exists(self.vectorizer_path):
            return None
        vectorizer = joblib.load(self.vectorizer_path)
        svd = joblib.load(self.svd_path) if os.path.exists(self.svd_path) else None
        q_tfidf = vectorizer.transform([query])
        if svd is not None:
            q_vec = normalize(svd.transform(q_tfidf))[0]
        else:
            q_vec = normalize(q_tfidf.toarray())[0]
        return q_vec

    def _try_local_ollama(self, question: str, context_blocks: List[str]) -> Optional[str]:
        """Attempts optional local Ollama generation if Ollama daemon is running on localhost:11434."""
        ollama_model = os.getenv("OLLAMA_MODEL", "")
        if not ollama_model:
            return None
        try:
            prompt = (
                "You are a financial research assistant. Answer ONLY from the provided verified database context. "
                "Never invent numbers or facts not present in the context. State unavailable data clearly.\n\n"
                f"Context:\n{chr(10).join(context_blocks)}\n\nQuestion: {question}\nAnswer:"
            )
            req = urllib.request.Request(
                "http://localhost:11434/api/generate",
                data=json.dumps({"model": ollama_model, "prompt": prompt, "stream": False}).encode(),
                headers={"Content-Type": "application/json"},
            )
            with urllib.request.urlopen(req, timeout=8) as resp:
                data = json.loads(resp.read().decode())
                return data.get("response")
        except Exception:
            return None

    def ask_question(self, user_id: str, question: str, stock_id: Optional[str] = None, top_k: int = 5) -> Dict[str, Any]:
        # Auto-index if rag_documents is empty
        conn = psycopg2.connect(settings.DATABASE_URL)
        try:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute("SELECT COUNT(*) as cnt FROM rag_documents;")
                cnt = cur.fetchone()["cnt"]
                cur.execute('SELECT id, symbol, "companyName" FROM stocks;')
                all_stocks = cur.fetchall()
        finally:
            conn.close()

        if cnt == 0 or not os.path.exists(self.vectorizer_path):
            self.index_documents()

        # Detect mentioned stock symbols in the question for smart filtering / comparison
        q_upper = question.upper()
        mentioned_stock_ids = set()
        if stock_id:
            mentioned_stock_ids.add(stock_id)
        for st in all_stocks:
            if st["symbol"].upper() in q_upper or st["companyName"].split()[0].upper() in q_upper:
                mentioned_stock_ids.add(st["id"])

        q_vec = self._embed_query(question)

        conn = psycopg2.connect(settings.DATABASE_URL)
        try:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute(
                    """
                    SELECT rd.id, rd."stockId", s.symbol, rd."sourceType", rd."sourceId",
                           rd.title, rd.content, rd.embedding
                    FROM rag_documents rd
                    LEFT JOIN stocks s ON rd."stockId" = s.id;
                    """
                )
                rows = cur.fetchall()
        finally:
            conn.close()

        # Score documents via Cosine Similarity + exact keyword/stock boost
        q_tokens = {w.lower() for w in question.split() if len(w) > 2}
        scored: List[Dict[str, Any]] = []
        for r in rows:
            emb = np.array(r["embedding"], dtype=float)
            cos_sim = float(np.dot(q_vec, emb)) if (q_vec is not None and len(q_vec) == len(emb)) else 0.0
            text_lower = f"{r['title']} {r['content']}".lower()
            keyword_overlap = sum(1 for t in q_tokens if t in text_lower) / max(len(q_tokens), 1)
            stock_boost = 0.45 if (mentioned_stock_ids and r["stockId"] in mentioned_stock_ids) else 0.0

            # Type-specific boost based on question intent
            type_boost = 0.0
            if any(k in q_upper for k in ["RISK", "VOLATIL", "DRAWDOWN", "SHARPE", "BETA", "VAR"]) and r["sourceType"] == "RISK":
                type_boost = 0.25
            elif any(k in q_upper for k in ["PREDICT", "FORECAST", "PRICE", "TARGET"]) and r["sourceType"] == "PREDICTION":
                type_boost = 0.25
            elif any(k in q_upper for k in ["BULLISH", "BEARISH", "RECOMMEND", "STANCE", "TECHNICAL", "RSI", "MACD"]) and r["sourceType"] == "RECOMMENDATION":
                type_boost = 0.25
            elif any(k in q_upper for k in ["NEWS", "SENTIMENT", "HEADLINE", "FINBERT"]) and r["sourceType"] == "SENTIMENT":
                type_boost = 0.25

            final_score = round(min(0.99, max(0.0, (cos_sim * 0.5) + (keyword_overlap * 0.35) + stock_boost + type_boost)), 4)
            scored.append({**r, "similarity_score": final_score})

        scored.sort(key=lambda x: x["similarity_score"], reverse=True)
        selected = [d for d in scored[:top_k] if d["similarity_score"] > 0.08]

        stored_facts: List[str] = []
        sources_used: List[Dict[str, Any]] = []
        unavailable: List[str] = []

        if not selected:
            unavailable.append(
                "No matching verified stock records, predictions, risk analyses, or sentiment reports were found in the local research database for this query."
            )
            model_explanation = (
                "Insufficient stored research context to answer safely without fabricating data. "
                "Try asking about one of the 15 indexed NSE stocks (e.g., RELIANCE, TCS, HDFCBANK, INFY, LT, TATAMOTORS)."
            )
            answer = f"Unavailable Information:\n- {unavailable[0]}\n\nGuidance:\n{model_explanation}"
            generation_mode = "RETRIEVAL_SYNTHESIS"
        else:
            context_blocks = []
            for d in selected:
                stored_facts.append(f"[{d['sourceType']} | {d['symbol'] or 'MARKET'}] {d['content']}")
                context_blocks.append(f"Source ({d['title']}): {d['content']}")
                sources_used.append(
                    {
                        "source_type": d["sourceType"],
                        "source_id": d["sourceId"],
                        "symbol": d["symbol"],
                        "title": d["title"],
                        "snippet": d["content"][:200] + ("..." if len(d["content"]) > 200 else ""),
                        "similarity_score": d["similarity_score"],
                    }
                )

            ollama_resp = self._try_local_ollama(question, context_blocks)
            if ollama_resp:
                generation_mode = "LOCAL_OLLAMA"
                model_explanation = ollama_resp
            else:
                generation_mode = "RETRIEVAL_SYNTHESIS"
                model_explanation = (
                    f"Based on {len(selected)} retrieved database record(s), this synthesis summarizes the verified quantitative "
                    f"metrics (ML forecasts, technical indicators, FinBERT news sentiment, and historical risk metrics) stored locally in PostgreSQL. "
                    f"Local generative LLM daemon (Ollama) is not configured, so output is rendered via deterministic retrieval-grounded synthesis."
                )

            unavailable.append(
                "Real-time intraday exchange feeds, forward corporate earnings filings, and broker order books are not connected under the zero-cost sample-data configuration."
            )

            facts_md = "\n".join(f"- {fact}" for fact in stored_facts)
            unavail_md = "\n".join(f"- {u}" for u in unavailable)
            answer = (
                f"### Stored Facts (Database Evidence)\n{facts_md}\n\n"
                f"### Model-Generated Explanation\n{model_explanation}\n\n"
                f"### Unavailable Information & Scope\n{unavail_md}"
            )

        now_iso = datetime.now().isoformat()
        log_id = self._persist_query_log(user_id, stock_id, question, answer, sources_used, generation_mode)

        return {
            "id": log_id,
            "question": question,
            "answer": answer,
            "stored_facts": stored_facts,
            "model_explanation": model_explanation,
            "unavailable_information": unavailable,
            "sources_used": sources_used,
            "generation_mode": generation_mode,
            "created_at": now_iso,
            "disclaimer": "Grounded exclusively in local research records. Educational information only, not financial advice.",
        }

    def get_user_history(self, user_id: str, limit: int = 20) -> List[Dict[str, Any]]:
        conn = psycopg2.connect(settings.DATABASE_URL)
        try:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute(
                    """
                    SELECT id, "userId", "stockId", question, answer, "sourcesUsed", "generationMode", "createdAt"
                    FROM rag_query_logs
                    WHERE "userId" = %s
                    ORDER BY "createdAt" DESC
                    LIMIT %s;
                    """,
                    (user_id, limit),
                )
                return cur.fetchall()
        finally:
            conn.close()

    def _persist_query_log(
        self,
        user_id: str,
        stock_id: Optional[str],
        question: str,
        answer: str,
        sources_used: List[Dict[str, Any]],
        generation_mode: str,
    ) -> Optional[str]:
        conn = psycopg2.connect(settings.DATABASE_URL)
        try:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute(
                    """
                    INSERT INTO rag_query_logs (
                        id, "userId", "stockId", question, answer, "sourcesUsed", "generationMode", "createdAt"
                    ) VALUES (
                        gen_random_uuid(), %s, %s, %s, %s, %s, %s, NOW()
                    ) RETURNING id;
                    """,
                    (user_id, stock_id, question, answer, Json(sources_used), generation_mode),
                )
                row = cur.fetchone()
                conn.commit()
                return str(row["id"]) if row else None
        except Exception as e:
            logger.warning(f"Failed to persist RAG query log: {e}")
            return None
        finally:
            conn.close()
