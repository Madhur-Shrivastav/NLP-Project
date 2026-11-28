from datetime import datetime
from pydantic import BaseModel


class DocumentResponse(BaseModel):
    id: str
    filename: str
    mime_type: str | None = None
    status: str
    page_count: int | None = None
    created_at: datetime | None = None
