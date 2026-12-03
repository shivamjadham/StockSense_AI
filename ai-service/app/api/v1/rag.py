from fastapi import APIRouter, HTTPException, Query
from app.schemas.rag import RagAskRequest
from app.services.rag_service import RagService

router = APIRouter()
rag_service = RagService()


@router.post("/ask")
def ask_assistant(request: RagAskRequest):
    try:
        return rag_service.ask_question(
            user_id=request.user_id,
            question=request.question,
            stock_id=request.stock_id,
            top_k=request.top_k,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"RAG query failed: {str(e)}")


@router.post("/reindex")
def reindex_documents():
    try:
        return rag_service.index_documents()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"RAG reindexing failed: {str(e)}")


@router.get("/history/{user_id}")
def get_user_history(user_id: str, limit: int = Query(20, ge=1, le=50)):
    try:
        return rag_service.get_user_history(user_id=user_id, limit=limit)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to load history: {str(e)}")
