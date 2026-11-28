# DocuMind AI
### Intelligent Document Question Answering System Using Retrieval-Augmented Generation (RAG)

DocuMind AI is an AI-powered document question-answering platform that enables users to upload documents and interact with their content using natural language.

The system uses Retrieval-Augmented Generation (RAG) to retrieve relevant information from uploaded documents and generate context-grounded answers using Google's Gemini model.

Instead of manually searching through lengthy documents, users can ask questions and receive relevant answers accompanied by source references, page numbers and chunk identifiers.

---

## 1. Key Features

- **User Authentication:** Secure registration and login using Supabase Authentication.
- **Document Upload:** Upload PDF, DOCX and TXT files.
- **Document Processing:** Extract text from uploaded documents and divide it into smaller chunks.
- **Text Embeddings:** Generate semantic vector representations using Sentence Transformers.
- **Vector Database:** Store document chunks and embeddings using Supabase PostgreSQL and pgvector.
- **Semantic Search:** Retrieve relevant document passages using cosine similarity.
- **AI-Powered Answers:** Generate context-aware responses using Google Gemini.
- **Document Selection:** Select one or multiple documents to restrict the retrieval scope.
- **Source Attribution:** Display source filenames, page numbers and chunk IDs.
- **Persistent Conversations:** Save chat history and messages in Supabase.
- **Conversation Management:** Create, retrieve, continue and delete previous conversations.

---

## 2. Technology Stack

| Component | Technology |
|---|---|
| Frontend | React.js, Vite, JavaScript, CSS |
| Backend | Python, FastAPI |
| LLM | Google Gemini 2.5 Flash |
| Embedding Model | thenlper/gte-small |
| Embedding Dimensions | 384 |
| Vector Database | Supabase PostgreSQL + pgvector |
| Authentication | Supabase Auth |
| File Storage | Supabase Storage |
| PDF Processing | PyMuPDF |
| DOCX Processing | python-docx |
| Semantic Retrieval | Cosine Distance |

---

## 3. Project Architecture

```text
                       USER
                        |
                        v
              REACT + VITE FRONTEND
                        |
              Supabase Authentication
                        |
                        v
                  FASTAPI BACKEND
                        |
             +----------+----------+
             |                     |
             v                     v
       DOCUMENT UPLOAD         CHAT REQUEST
             |                     |
             v                     v
       SUPABASE STORAGE      QUERY EMBEDDING
             |                     |
             v                     v
      DOCUMENT PARSING       SUPABASE PGVECTOR
             |                     |
             v                     v
        TEXT CHUNKING        SIMILARITY SEARCH
             |                     |
             v                     v
      EMBEDDING GENERATION   TOP-K CHUNKS
             |                     |
             v                     v
      SUPABASE DATABASE      CONTEXT CONSTRUCTION
                                   |
                                   v
                              GEMINI API
                                   |
                                   v
                            GENERATED ANSWER
                                   |
                                   v
                           SOURCE REFERENCES
                                   |
                                   v
                             REACT FRONTEND
```

---

## 4. How the System Works

### A. Document Ingestion

1. The user uploads a document through the React interface.
2. The frontend sends the file to the FastAPI backend.
3. The backend uploads the original file to Supabase Storage.
4. The document parser extracts text from the file.
5. Extracted text is divided into smaller chunks.
6. The embedding model converts each chunk into a 384-dimensional vector.
7. Document metadata, chunk content and embeddings are stored in Supabase.

### B. Document Chunking

The project uses character-based chunking with the following configuration:

| Parameter | Value |
|---|---:|
| Chunk Size | 900 characters |
| Chunk Overlap | 150 characters |

Overlap preserves some contextual information between consecutive chunks.

### C. Embedding Generation

The `thenlper/gte-small` Sentence Transformer model converts text chunks into numerical vectors.

Each generated embedding contains 384 dimensions.

These vectors represent the semantic characteristics of the text and are used for similarity-based retrieval.

### D. Question Answering

1. The user selects one or more documents.
2. The user submits a natural-language question.
3. FastAPI converts the question into an embedding.
4. Supabase pgvector searches the selected documents.
5. The top five relevant chunks are retrieved.
6. Retrieved passages are provided to Gemini as contextual information.
7. Gemini generates an answer based on the retrieved context.
8. The answer and source references are returned to the frontend.

### E. Persistent Conversations

DocuMind AI stores conversations and messages in Supabase.

The database maintains