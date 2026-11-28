const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api/v1";

async function request(path, accessToken, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      Authorization: `Bearer ${accessToken}`,
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.detail || data.message || `Request failed (${response.status})`);
  }
  return data;
}

export function getDocuments(token) {
  return request("/documents", token);
}

export function uploadDocument(token, file) {
  const body = new FormData();
  body.append("file", file);
  return request("/documents/upload", token, { method: "POST", body });
}

export function deleteDocument(token, id) {
  return request(`/documents/${id}`, token, { method: "DELETE" });
}

export function createConversation(token, documentIds = []) {
  return request("/conversations", token, {
    method: "POST",
    body: JSON.stringify({ title: "New Chat", document_ids: documentIds }),
  });
}

export function getConversations(token) {
  return request("/conversations", token);
}

export function getConversationMessages(token, conversationId) {
  return request(`/conversations/${conversationId}/messages`, token);
}

export function deleteConversation(token, conversationId) {
  return request(`/conversations/${conversationId}`, token, { method: "DELETE" });
}

export function askQuestion(token, question, documentIds = [], conversationId) {
  return request("/chat", token, {
    method: "POST",
    body: JSON.stringify({
      question,
      document_ids: documentIds,
      conversation_id: conversationId,
    }),
  });
}
