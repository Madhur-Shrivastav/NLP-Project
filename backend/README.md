# DocuMind AI — Backend

FastAPI backend for document question answering with RAG, Google Gemini, local GTE-small embeddings, and Supabase (PostgreSQL + pgvector + Storage).

## Requirements

- Python 3.11 or newer
- A Supabase project
- A Gemini API key
- No Docker or local PostgreSQL required

## 1. Configure Supabase

1. Create a Supabase project.
2. Open SQL Editor and run `supabase/schema.sql`.
3. Open Storage and create a **private** bucket named `documents`.
4. In Project Settings → API, copy the Project URL and service-role key.
5. Keep the service-role key private; it belongs only in the backend `.env`.

## 2. Install

Windows PowerShell:

```powershell
cd DocuMind-AI-backend
py -3.11 -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

If PowerShell blocks activation, run:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.venv\Scripts\Activate.ps1
```

## 3. Environment

Copy `.env.example` to `.env`, then fill in your Gemini API key, Supabase URL, and Supabase service-role key.

Do not commit `.env` or share the service-role key.

## 4. Run

```powershell
uvicorn app.main:app --reload
```

Open http://127.0.0.1:8000/docs

## 5. Authentication

The upload, list, delete, and chat endpoints require a Supabase Auth access token:

`Authorization: Bearer YOUR_SUPABASE_ACCESS_TOKEN`

The React application should sign users in through Supabase Auth and pass the returned access token to FastAPI.

## 6. API endpoints

- `GET /api/v1/health` — health check
- `POST /api/v1/documents/upload` — upload PDF, DOCX, or TXT
- `GET /api/v1/documents` — list the signed-in user's documents
- `DELETE /api/v1/documents/{document_id}` — delete a document and its chunks
- `POST /api/v1/chat` — ask a question against all or selected uploaded documents

Chat request:

```json
{
  "question": "What are the main findings?",
  "document_ids": null
}
```

For a selected-document question, provide an array of document UUIDs.

## Notes and current limitations

- PDF text extraction is supported. Scanned PDFs need an OCR stage, which is not included yet.
- DOCX and TXT files are processed as a single page-like text unit; page citations are therefore unavailable for these formats.
- Embeddings are generated locally using `thenlper/gte-small` (384 dimensions).
- Gemini is used only for answer generation.
- The initial chunking strategy is character-based with overlap. We can improve it to sentence-aware/token-aware chunking later.
- Chat history persistence, rate limiting, background ingestion, and advanced reranking are planned follow-up improvements.
- For production, add stricter upload validation, file scanning, request limits, structured logging, and tests.
