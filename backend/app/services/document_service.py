from datetime import datetime, timezone
from uuid import uuid4
from fastapi import UploadFile
from app.config import settings
from app.integrations.supabase import get_supabase
from app.services.document_parser import extract_pages
from app.services.chunking import chunk_pages
from app.services.embedding_service import embed_texts


async def ingest_document(file: UploadFile, user_id: str) -> dict:
    filename = file.filename or "uploaded_document"
    content = await file.read()

    if not content:
        raise ValueError("The uploaded file is empty.")
    if len(content) > settings.max_upload_size_mb * 1024 * 1024:
        raise ValueError(f"File exceeds the {settings.max_upload_size_mb} MB limit.")

    pages = extract_pages(filename, content)
    chunks = chunk_pages(pages)
    if not chunks:
        raise ValueError("No usable text could be extracted from the document.")

    document_id = str(uuid4())
    storage_path = f"{user_id}/{document_id}/{filename}"
    mime_type = file.content_type or "application/octet-stream"
    supabase = get_supabase()

    # Upload original file to the private Supabase Storage bucket.
    supabase.storage.from_(settings.supabase_storage_bucket).upload(
        path=storage_path,
        file=content,
        file_options={"content-type": mime_type, "upsert": "false"},
    )

    doc_record = {
        "id": document_id,
        "user_id": user_id,
        "filename": filename,
        "storage_path": storage_path,
        "mime_type": mime_type,
        "status": "processing",
        "page_count": len(pages) if filename.lower().endswith(".pdf") else None,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }

    try:
        supabase.table("documents").insert(doc_record).execute()

        vectors = embed_texts([item["content"] for item in chunks])
        rows = []
        for item, vector in zip(chunks, vectors):
            rows.append({
                "document_id": document_id,
                "user_id": user_id,
                "content": item["content"],
                "page_number": item["page_number"],
                "chunk_index": item["chunk_index"],
                "embedding": vector,
            })

        # Insert in batches to avoid oversized REST requests.
        for offset in range(0, len(rows), 100):
            supabase.table("document_chunks").insert(rows[offset:offset + 100]).execute()

        supabase.table("documents").update({"status": "ready"}).eq(
            "id", document_id
        ).eq("user_id", user_id).execute()

        doc_record["status"] = "ready"
        return doc_record

    except Exception:
        supabase.table("documents").update({"status": "failed"}).eq(
            "id", document_id
        ).eq("user_id", user_id).execute()
        raise


def list_documents(user_id: str) -> list[dict]:
    response = (
        get_supabase().table("documents")
        .select("id,filename,mime_type,status,page_count,created_at")
        .eq("user_id", user_id)
        .order("created_at", desc=True)
        .execute()
    )
    return response.data or []


def remove_document(document_id: str, user_id: str) -> bool:
    supabase = get_supabase()
    found = (
        supabase.table("documents")
        .select("id,storage_path")
        .eq("id", document_id)
        .eq("user_id", user_id)
        .maybe_single()
        .execute()
    )
    if not found.data:
        return False

    storage_path = found.data["storage_path"]
    supabase.table("document_chunks").delete().eq(
        "document_id", document_id
    ).eq("user_id", user_id).execute()
    supabase.table("documents").delete().eq(
        "id", document_id
    ).eq("user_id", user_id).execute()

    if storage_path:
        supabase.storage.from_(settings.supabase_storage_bucket).remove([storage_path])
    return True
