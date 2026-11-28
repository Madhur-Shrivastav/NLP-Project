import { useCallback, useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, RefreshCw } from "lucide-react";
import Auth from "./components/Auth";
import Sidebar from "./components/Sidebar";
import ChatPanel from "./components/ChatPanel";
import { supabase } from "./lib/supabase";
import {
  askQuestion,
  createConversation,
  deleteConversation,
  deleteDocument,
  getConversationMessages,
  getConversations,
  getDocuments,
  uploadDocument,
} from "./lib/api";

export default function App() {
  const [session, setSession] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [documents, setDocuments] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    if (!supabase) {
      setAuthReady(true);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthReady(true);
    });
    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        setSession(nextSession);
      },
    );
    return () => listener.subscription.unsubscribe();
  }, []);

  const refreshDocuments = useCallback(async () => {
    if (!session?.access_token) return;
    try {
      const result = await getDocuments(session.access_token);
      setDocuments(result);
      setSelectedIds((current) =>
        current.filter((id) => result.some((doc) => doc.id === id)),
      );
    } catch (error) {
      setNotice({ type: "error", text: error.message });
    }
  }, [session]);

  const refreshConversations = useCallback(async () => {
    if (!session?.access_token) return;
    try {
      setConversations(await getConversations(session.access_token));
    } catch (error) {
      setNotice({ type: "error", text: error.message });
    }
  }, [session]);

  useEffect(() => {
    refreshDocuments();
    refreshConversations();
  }, [refreshDocuments, refreshConversations]);

  function showNotice(type, text) {
    setNotice({ type, text });
    window.setTimeout(() => setNotice(null), 5000);
  }

  async function handleUpload(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !session) return;
    setUploading(true);
    try {
      const doc = await uploadDocument(session.access_token, file);
      setDocuments((current) => [doc, ...current]);
      setSelectedIds((current) => [...current, doc.id]);
      showNotice("success", "Document uploaded and indexed successfully.");
    } catch (error) {
      showNotice("error", error.message);
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Delete this document and its indexed chunks?")) return;
    try {
      await deleteDocument(session.access_token, id);
      setDocuments((current) => current.filter((doc) => doc.id !== id));
      setSelectedIds((current) => current.filter((value) => value !== id));
      showNotice("success", "Document deleted.");
    } catch (error) {
      showNotice("error", error.message);
    }
  }

  async function handleNewChat() {
    setActiveConversationId(null);
    setMessages([]);
  }

  async function handleSelectConversation(conversation) {
    if (!session || busy) return;
    try {
      setActiveConversationId(conversation.id);
      setSelectedIds(conversation.document_ids || []);
      const history = await getConversationMessages(
        session.access_token,
        conversation.id,
      );
      setMessages(
        history.map((message) => ({
          id: message.id,
          role: message.role,
          content: message.content,
          sources: message.sources || [],
        })),
      );
    } catch (error) {
      showNotice("error", error.message);
    }
  }

  async function handleDeleteConversation(id) {
    if (!window.confirm("Delete this conversation and all its messages?"))
      return;
    try {
      await deleteConversation(session.access_token, id);
      setConversations((current) => current.filter((item) => item.id !== id));
      if (activeConversationId === id) {
        setActiveConversationId(null);
        setMessages([]);
      }
    } catch (error) {
      showNotice("error", error.message);
    }
  }

  async function handleSend(question) {
    if (!session || busy) return;
    if (selectedIds.length === 0) {
      showNotice("error", "Please select at least one document.");
      return;
    }

    setBusy(true);
    setMessages((current) => [...current, { role: "user", content: question }]);

    try {
      let conversationId = activeConversationId;
      if (!conversationId) {
        const conversation = await createConversation(
          session.access_token,
          selectedIds,
        );
        conversationId = conversation.id;
        setActiveConversationId(conversationId);
        setConversations((current) => [conversation, ...current]);
      }

      const result = await askQuestion(
        session.access_token,
        question,
        selectedIds,
        conversationId,
      );

      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content: result.answer,
          sources: result.sources || [],
        },
      ]);
      await refreshConversations();
    } catch (error) {
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content: `I couldn't complete that request: ${error.message}`,
          sources: [],
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    await supabase?.auth.signOut();
    setSession(null);
    setDocuments([]);
    setSelectedIds([]);
    setConversations([]);
    setActiveConversationId(null);
    setMessages([]);
  }

  if (!authReady) {
    return (
      <div className="loading-screen">
        <RefreshCw className="spin" /> Loading DocuMind...
      </div>
    );
  }
  if (!session) return <Auth onAuthenticated={setSession} />;

  return (
    <div className="app-shell">
      <Sidebar
        documents={documents}
        selectedIds={selectedIds}
        onToggleDocument={(id) =>
          setSelectedIds((current) =>
            current.includes(id)
              ? current.filter((x) => x !== id)
              : [...current, id],
          )
        }
        onUpload={handleUpload}
        onDelete={handleDelete}
        onSignOut={handleSignOut}
        onNewChat={handleNewChat}
        conversations={conversations}
        activeConversationId={activeConversationId}
        onSelectConversation={handleSelectConversation}
        onDeleteConversation={handleDeleteConversation}
        uploading={uploading}
      />
      <main className="main-panel">
        {notice && (
          <div className={`toast ${notice.type}`}>
            <span>
              {notice.type === "success" ? (
                <CheckCircle2 size={17} />
              ) : (
                <AlertCircle size={17} />
              )}
            </span>
            {notice.text}
            <button onClick={() => setNotice(null)}>×</button>
          </div>
        )}
        <ChatPanel
          messages={messages}
          onSend={handleSend}
          busy={busy}
          selectedCount={selectedIds.length}
        />
      </main>
    </div>
  );
}
