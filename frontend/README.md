# DocuMind AI Frontend

React + Vite frontend for the FastAPI RAG backend.

## Setup

1. Install Node.js 18 or newer.
2. Extract this folder.
3. Run:

```bash
npm install
```

4. Copy `.env.example` to `.env`.
5. Add your Supabase project URL and **publishable/anon key**. Do not put the service-role key in the frontend.
6. Ensure the backend is running at `http://127.0.0.1:8000` and its CORS origins include `http://localhost:5173`.

## Start

```bash
npm run dev
```

Open http://localhost:5173

## Features

- Supabase email/password sign-up and sign-in
- Restores the existing Supabase session
- Upload PDF, DOCX, and TXT files to FastAPI
- Lists, selects, and deletes documents
- Sends chat questions with the Supabase access token
- Displays generated answers and returned source references

## Important

- The frontend uses the Supabase anon/publishable key only.
- The Supabase service-role key and Gemini key must remain in the backend `.env`.
- The current backend returns source metadata, not exact quoted excerpts or clickable PDF page previews.
- Selected documents are sent to the backend; if none are selected, the backend searches all documents owned by the authenticated user.
