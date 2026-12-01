from fastapi import APIRouter, HTTPException
from typing import List
from app.schemas.sentiment import (
    SentimentAnalyzeRequest, 
    SentimentResponse, 
    BatchSentimentRequest, 
    BatchSentimentResponse
)
from app.services.sentiment_service import SentimentService

router = APIRouter()
sentiment_service = SentimentService()

@router.get("/news")
def list_news_sentiments():
    import psycopg2
    from psycopg2.extras import RealDictCursor
    from app.config import settings
    conn = psycopg2.connect(settings.DATABASE_URL)
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute("""
                SELECT 
                    n.id,
                    n.title,
                    n.summary,
                    n.source,
                    n.url,
                    n.category,
                    n."publishedAt" as published_at,
                    n."relatedSymbols" as related_symbols,
                    s.sentiment,
                    s."positiveScore" as positive_score,
                    s."negativeScore" as negative_score,
                    s."neutralScore" as neutral_score,
                    s."compoundScore" as compound_score,
                    s."analyzedAt" as analyzed_at
                FROM financial_news n
                LEFT JOIN LATERAL (
                    SELECT sentiment, "positiveScore", "negativeScore", "neutralScore", "compoundScore", "analyzedAt"
                    FROM news_sentiments
                    WHERE "newsId" = n.id
                    ORDER BY "analyzedAt" DESC LIMIT 1
                ) s ON true
                ORDER BY n."publishedAt" DESC;
            """)
            return cur.fetchall()
    finally:
        conn.close()

@router.post("/analyze", response_model=SentimentResponse)
def analyze_single_headline(request: SentimentAnalyzeRequest):
    try:
        res = sentiment_service.analyze_text(
            text=request.text,
            stock_symbol=request.stock_symbol,
            news_id=request.news_id
        )
        return res
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Sentiment analysis failed: {str(e)}")

@router.post("/analyze-all-news")
def analyze_all_database_news():
    try:
        results = sentiment_service.analyze_all_database_news()
        return {
            "status": "success",
            "count": len(results),
            "results": results
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to analyze news catalog: {str(e)}")
