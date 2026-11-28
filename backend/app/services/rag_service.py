
import re

from google import genai
from google.genai import types

from app.config import settings
from app.integrations.supabase import get_supabase
from app.services.embedding_service import embed_query


# --------------------------------------------------
# 1. Handle greetings and simple conversations
# --------------------------------------------------

def handle_small_talk(question: str):
    text = question.lower().strip()
    text = re.sub(r"[.!?,]+$", "", text)

    greetings = {
        "hi": "Hi! How can I help you today?",
        "hello": "Hello! What would you like to explore?",
        "hey": "Hey! How can I assist you?",
        "good morning": "Good morning! How can I help you?",
        "good afternoon": "Good afternoon! What can I help you with?",
        "good evening": "Good evening! How can I help you today?",
        "how are you": "I'm doing great! Thanks for asking. How can I help you?",
        "thanks": "You're welcome! Happy to help.",
        "thank you": "You're most welcome!",
        "bye": "Goodbye! Have a great day.",
        "goodbye": "Goodbye! Feel free to come back whenever you need help.",
        "who are you": "I'm DocuMind AI, your intelligent document assistant. I can help you understand, summarise and explore your documents.",
        "what can you do": "I can analyse your uploaded documents, answer questions, summarise content and help you find specific information across multiple files.",
    }

    return greetings.get(text)


# --------------------------------------------------
# 2. Gemini answer generation
# --------------------------------------------------

def generate_answer(question: str, context: str) -> str:

    client = genai.Client(api_key=settings.gemini_api_key)

    prompt = f"""
You are DocuMind AI, a friendly, intelligent and helpful
AI document assistant.

PERSONALITY:
- Speak naturally, like a helpful human assistant.
- Be friendly, polite and conversational.
- Avoid robotic or unnecessarily formal language.
- Use simple, understandable English.
- Adapt the length of your response to the question.
- Do not provide unnecessarily long explanations.
- Use headings and bullet points only when useful.

DOCUMENT QUESTION ANSWERING RULES:

1. Answer factual questions using the supplied document context.
2. Never invent information that is not present in the documents.
3. If the documents do not contain the answer, clearly explain
   that the available documents do not provide enough information.
4. Cite relevant information using [Source 1], [Source 2], etc.
5. If the user asks for a summary, organise the main points clearly.
6. If the user asks for an explanation, explain concepts simply.
7. If the user asks a follow-up question, use the available
   conversation context only if it has been supplied.

RESPONSE STYLE:
- Simple questions deserve simple answers.
- Technical questions deserve clear explanations.
- Avoid repeating the question unnecessarily.
- Do not force citations into conversational responses.
- Never claim to have read information that is not supplied.

DOCUMENT CONTEXT:

{context}

USER QUESTION:

{question}

Provide a natural, helpful and accurate response.
"""

    response = client.models.generate_content(
        model=settings.gemini_model,
        contents=prompt,
        config=types.GenerateContentConfig(
            temperature=0.4
        )
    )

    if not response.text:
        raise RuntimeError("Gemini returned an empty response.")

    return response.text.strip()


# --------------------------------------------------
# 3. Main RAG pipeline
# --------------------------------------------------

def answer_question(payload, user_id: str) -> dict:

    question = payload.question.strip()

    if not question:
        raise ValueError("Question cannot be empty.")

    # First handle greetings and simple conversations.
    small_talk_response = handle_small_talk(question)

    if small_talk_response:
        return {
            "answer": small_talk_response,
            "sources": []
        }
    
    if not payload.document_ids:
        raise ValueError(
            "Please select at least one document "
            "before asking a question."
        )

    # Generate question embedding.
    query_vector = embed_query(question)

    # Retrieve relevant document chunks.
    rpc_args = {
        "query_embedding": query_vector,
        "match_count": settings.retrieval_top_k,
        "filter_user_id": user_id,
        "filter_document_ids": payload.document_ids,
    }

    result = (
        get_supabase()
        .rpc("match_document_chunks", rpc_args)
        .execute()
    )

    matches = result.data or []

    # No relevant documents found.
    if not matches:
        return {
            "answer": (
                "I couldn't find relevant information in your uploaded "
                "documents. Could you try rephrasing your question?"
            ),
            "sources": []
        }

    # Construct context.
    context_parts = []
    sources = []

    for index, match in enumerate(matches, start=1):

        filename = match.get("filename") or "Unknown document"

        page = match.get("page_number")

        page_label = (
            f", Page {page}"
            if page is not None
            else ""
        )

        context_parts.append(
            f"""
[Source {index}]
Document: {filename}{page_label}

Content:
{match['content']}
"""
        )

        sources.append({
            "document_id": str(match["document_id"]),
            "filename": filename,
            "page_number": page,
            "chunk_id": int(match["chunk_id"])
        })

    context = "\n\n".join(context_parts)

    # Generate natural, context-aware answer.
    answer = generate_answer(question, context)

    return {
        "answer": answer,
        "sources": sources
    }
