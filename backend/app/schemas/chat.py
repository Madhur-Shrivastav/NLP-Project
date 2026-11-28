from pydantic import BaseModel, Field


class ChatRequest(BaseModel):
    question: str = Field(min_length=2, max_length=4000)
    document_ids: list[str] | None = None
    conversation_id: str | None = None


class SourceReference(BaseModel):
    document_id: str
    filename: str
    page_number: int | None = None
    chunk_id: int


class ChatResponse(BaseModel):
    answer: str
    sources: list[SourceReference]


class ConversationCreate(BaseModel):
    title: str = Field(default="New Chat", min_length=1, max_length=200)
    document_ids: list[str] = Field(default_factory=list)
