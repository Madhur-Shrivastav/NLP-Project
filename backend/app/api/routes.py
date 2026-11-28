from datetime import datetime, timezone

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile

from app.api.dependencies import get_current_user
from app.integrations.supabase import get_supabase
from app.schemas.chat import ChatRequest, ChatResponse, ConversationCreate
from app.schemas.document import DocumentResponse
from app.services.document_service import (
    ingest_document, list_documents, remove_document
)
from app.services.rag_service import answer_question

router = APIRouter()


@router.get("/health")
def health():
    return {"status": "ok"}


@router.post("/documents/upload", response_model=DocumentResponse)
async def upload_document(file: UploadFile = File(...), user: dict = Depends(get_current_user)):
    try:
        return await ingest_document(file, user["id"])
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Document ingestion failed: {exc}")


@router.get("/documents", response_model=list[DocumentResponse])
def get_documents(user: dict = Depends(get_current_user)):
    return list_documents(user["id"])


@router.delete("/documents/{document_id}")
def delete_document(document_id: str, user: dict = Depends(get_current_user)):
    removed = remove_document(document_id, user["id"])
    if not removed:
        raise HTTPException(status_code=404, detail="Document not found.")
    return {"message": "Document deleted successfully."}


def _owned_conversation(conversation_id: str, user_id: str):
    result = (
        get_supabase().table("conversations")
        .select("id,user_id,title,document_ids")
        .eq("id", conversation_id)
        .eq("user_id", user_id)
        .maybe_single()
        .execute()
    )
    if not result.data:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    return result.data


@router.post("/conversations")
def create_conversation(
    payload: ConversationCreate,
    user: dict = Depends(get_current_user),
):
    now = datetime.now(timezone.utc).isoformat()
    result = get_supabase().table("conversations").insert({
        "user_id": user["id"],
        "title": payload.title,
        "document_ids": payload.document_ids,
        "created_at": now,
        "updated_at": now,
    }).execute()
    if not result.data:
        raise HTTPException(status_code=500, detail="Could not create conversation.")
    return result.data[0]


@router.get("/conversations")
def get_conversations(user: dict = Depends(get_current_user)):
    result = (
        get_supabase().table("conversations")
        .select("id,title,document_ids,created_at,updated_at")
        .eq("user_id", user["id"])
        .order("updated_at", desc=True)
        .execute()
    )
    return result.data or []


@router.get("/conversations/{conversation_id}/messages")
def get_conversation_messages(
    conversation_id: str,
    user: dict = Depends(get_current_user),
):
    _owned_conversation(conversation_id, user["id"])
    result = (
        get_supabase().table("messages")
        .select("id,role,content,sources,created_at")
        .eq("conversation_id", conversation_id)
        .order("created_at")
        .execute()
    )
    return result.data or []


@router.delete("/conversations/{conversation_id}")
def delete_conversation(
    conversation_id: str,
    user: dict = Depends(get_current_user),
):
    _owned_conversation(conversation_id, user["id"])
    get_supabase().table("conversations").delete().eq(
        "id", conversation_id
    ).eq("user_id", user["id"]).execute()
    return {"message": "Conversation deleted successfully."}


@router.post("/chat", response_model=ChatResponse)
def chat(payload: ChatRequest, user: dict = Depends(get_current_user)):
    try:
        if not payload.conversation_id:
            raise ValueError("A conversation_id is required.")
        conversation = _owned_conversation(payload.conversation_id, user["id"])

        # Persist the user's message before running retrieval and generation.
        get_supabase().table("messages").insert({
            "conversation_id": payload.conversation_id,
            "role": "user",
            "content": payload.question,
            "sources": [],
        }).execute()

        result = answer_question(payload, user["id"])
        response_data = result.model_dump() if hasattr(result, "model_dump") else result

        # Persist the assistant response and its source references.
        get_supabase().table("messages").insert({
            "conversation_id": payload.conversation_id,
            "role": "assistant",
            "content": response_data["answer"],
            "sources": response_data.get("sources", []),
        }).execute()

        title = conversation.get("title") or "New Chat"
        if title == "New Chat":
            title = payload.question.strip()[:60]
        get_supabase().table("conversations").update({
            "title": title,
            "document_ids": payload.document_ids or [],
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }).eq("id", payload.conversation_id).eq("user_id", user["id"]).execute()

        return response_data
    except HTTPException:
        raise
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Question answering failed: {exc}")
