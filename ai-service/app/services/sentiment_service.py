import os
import re
import psycopg2
from psycopg2.extras import RealDictCursor
from typing import Dict, Any, List, Optional
from datetime import datetime
from app.config import settings
from app.core.logging import logger

class SentimentService:
    def __init__(self):
        self.model = None
        self.tokenizer = None
        self._is_transformer_loaded = False
        self._init_model()

    def _init_model(self):
        """
        Attempts to load FinBERT locally. If PyTorch / transformers weights are unavailable,
        FINBERT_OFFLINE is active, or in offline environments, falls back smoothly to an expert financial lexicon classifier.
        """
        if getattr(settings, "FINBERT_OFFLINE", False):
            logger.info("FinBERT configured in offline/lexicon fallback mode for instant local execution.")
            self._is_transformer_loaded = False
            return

        try:
            from transformers import AutoTokenizer, AutoModelForSequenceClassification, pipeline
            logger.info("Initializing FinBERT financial sentiment model...")
            self.tokenizer = AutoTokenizer.from_pretrained(settings.FINBERT_MODEL_NAME)
            self.model = AutoModelForSequenceClassification.from_pretrained(settings.FINBERT_MODEL_NAME)
            self.nlp = pipeline("text-classification", model=self.model, tokenizer=self.tokenizer, top_k=None)
            self._is_transformer_loaded = True
            logger.info("✅ FinBERT model loaded successfully.")
        except Exception as e:
            logger.warn(f"FinBERT weights unavailable or load failed ({e}). Using financial domain rule-engine.")
            self._is_transformer_loaded = False

    def analyze_text(
        self, 
        text: str, 
        stock_symbol: Optional[str] = None, 
        news_id: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Analyzes financial news sentiment into Positive, Negative, Neutral scores.
        """
        if self._is_transformer_loaded and hasattr(self, 'nlp'):
            try:
                raw_results = self.nlp(text[:512])[0]
                scores = {item['label'].lower(): float(item['score']) for item in raw_results}
                pos = scores.get('positive', 0.0)
                neg = scores.get('negative', 0.0)
                neu = scores.get('neutral', 0.0)
            except Exception as e:
                logger.warn(f"Transformer inference error: {e}. Falling back to lexicon.")
                pos, neg, neu = self._lexicon_scoring(text)
        else:
            pos, neg, neu = self._lexicon_scoring(text)

        # Compound score: positive - negative (scaled -1.0 to +1.0)
        compound = round(pos - neg, 4)

        if compound >= 0.15:
            sentiment = "POSITIVE"
        elif compound <= -0.15:
            sentiment = "NEGATIVE"
        else:
            sentiment = "NEUTRAL"

        result = {
            "news_id": news_id,
            "text": text,
            "sentiment": sentiment,
            "positive_score": round(pos, 4),
            "negative_score": round(neg, 4),
            "neutral_score": round(neu, 4),
            "compound_score": compound,
            "stock_symbol": stock_symbol,
            "analyzed_at": datetime.now().isoformat()
        }

        # Persist if news_id provided
        if news_id:
            self._persist_sentiment(result)

        return result

    def analyze_all_database_news(self) -> List[Dict[str, Any]]:
        """
        Processes all financial_news items in stocksense_level3_db,
        classifies sentiment, and saves results into news_sentiments.
        """
        conn = psycopg2.connect(settings.DATABASE_URL)
        news_items = []
        try:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute("SELECT id, title, summary, \"relatedSymbols\" FROM financial_news ORDER BY \"publishedAt\" DESC;")
                news_items = cur.fetchall()
        finally:
            conn.close()

        analyzed_list = []
        for item in news_items:
            text = f"{item['title']}. {item['summary']}"
            symbol = item['relatedSymbols'][0] if item['relatedSymbols'] else None
            sentiment_res = self.analyze_text(text=text, stock_symbol=symbol, news_id=item['id'])
            analyzed_list.append(sentiment_res)

        return analyzed_list

    def _lexicon_scoring(self, text: str) -> tuple:
        """
        Robust financial domain sentiment lexicon for deterministic, zero-cost analysis.
        """
        positive_keywords = {
            'growth', 'grow', 'grows', 'profit', 'profits', 'profitable', 'surge', 'surges', 
            'gains', 'gain', 'highs', 'high', 'boost', 'boosts', 'upgrade', 'upgrades',
            'record', 'dividend', 'dividends', 'revenue', 'revenues', 'rally', 'beat', 'beats', 
            'expansion', 'contract', 'contracts', 'agreement', 'secured', 'strong', 'momentum', 
            'order', 'orders', 'win', 'wins', 'soars', 'soar', 'bullish', 'jump', 'jumps'
        }
        negative_keywords = {
            'loss', 'losses', 'decline', 'declines', 'drop', 'drops', 'slump', 'slumps', 
            'down', 'inflation', 'cut', 'cuts', 'deficit', 'risk', 'risks', 'recession', 
            'fall', 'falls', 'probe', 'penalty', 'warning', 'warnings', 'miss', 'misses', 
            'default', 'debt', 'debts', 'concern', 'concerns', 'volatility', 'weak', 
            'weakness', 'sluggish', 'bearish', 'tumble', 'crash', 'fell'
        }

        # Check for phrase-level negators like "net loss" or "decline in profit"
        lower_text = text.lower()
        words = re.findall(r'\b[a-zA-Z]+\b', lower_text)
        
        pos_hits = sum(1 for w in words if w in positive_keywords)
        neg_hits = sum(1 for w in words if w in negative_keywords)
        
        # Penalize positive keywords if preceded by decline/drop/fall
        if "decline in" in lower_text or "drop in" in lower_text or "fall in" in lower_text:
            pos_hits = max(0, pos_hits - 1)
            neg_hits += 1

        total_hits = pos_hits + neg_hits

        if total_hits == 0:
            return 0.15, 0.15, 0.70

        pos_score = (pos_hits / (total_hits + 2)) * 0.8
        neg_score = (neg_hits / (total_hits + 2)) * 0.8
        neu_score = max(0.0, 1.0 - (pos_score + neg_score))

        return round(pos_score, 4), round(neg_score, 4), round(neu_score, 4)

    def _persist_sentiment(self, data: Dict[str, Any]):
        conn = psycopg2.connect(settings.DATABASE_URL)
        try:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                stock_id = None
                if data.get("stock_symbol"):
                    cur.execute("SELECT id FROM stocks WHERE symbol = %s", (data["stock_symbol"].upper(),))
                    s = cur.fetchone()
                    if s:
                        stock_id = s['id']

                cur.execute("""
                    INSERT INTO news_sentiments (
                        id, "newsId", "stockId", sentiment, "positiveScore", "negativeScore", "neutralScore", "compoundScore", "analyzedAt"
                    ) VALUES (
                        gen_random_uuid(), %s, %s, %s, %s, %s, %s, %s, NOW()
                    );
                """, (
                    data["news_id"],
                    stock_id,
                    data["sentiment"],
                    data["positive_score"],
                    data["negative_score"],
                    data["neutral_score"],
                    data["compound_score"]
                ))
                conn.commit()
        except Exception as e:
            logger.warn(f"Failed to persist news sentiment: {e}")
        finally:
            conn.close()
