from pydantic import BaseModel, Field
from typing import Optional, List


class RagAskRequest(BaseModel):
    user_id: str
    question: str = Field(..., min_length=3, max_length=1000)
    stock_id: Optional[str] = None
    top_k: int = Field(5, ge=1, le=10)
