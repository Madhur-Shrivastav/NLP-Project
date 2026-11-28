import {
  FileText,
  Plus,
  Trash2,
  LogOut,
  BrainCircuit,
  MessageSquare,
} from "lucide-react";

export default function Sidebar({
  documents,
  selectedIds,
  onToggleDocument,
  onUpload,
  onDelete,
  onSignOut,
  uploading,
  onNewChat,
  conversations = [],
  activeConversationId,
  onSelectConversation,
  onDeleteConversation,
}) {
  return (
    <aside className="sidebar">
      <div className="side-brand">
        <div className="brand-mark small"><BrainCircuit size={20} /></div>
        <div><strong>DocumentAI</strong><span>AI WORKSPACE</span></div>
      </div>

      <button className="new-chat-btn" onClick={onNewChat}>
        <Plus size={17} /> New conversation
      </button>

      <div className="side-section-head">
        <span>CHAT HISTORY</span>
        <span>{conversations.length}</span>
      </div>
      <div className="document-list conversation-list">
        {conversations.map((conversation) => (
          <div
            className={`document-row ${activeConversationId === conversation.id ? "selected" : ""}`}
            key={conversation.id}
          >
            <button
              className="document-select"
              onClick={() => onSelectConversation(conversation)}
              title={conversation.title}
            >
              <MessageSquare size={16} />
              <span><strong>{conversation.title || "New Chat"}</strong></span>
            </button>
            <button
              className="icon-btn delete-btn"
              title="Delete conversation"
              onClick={() => onDeleteConversation(conversation.id)}
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}
        {!conversations.length && <p className="empty-library">Your conversations will appear here.</p>}
      </div>

      <div className="side-section-head">
        <span>YOUR LIBRARY</span>
        <span>{documents.length}</span>
      </div>
      <label className={`upload-tile ${uploading ? "disabled" : ""}`}>
        <input type="file" accept=".pdf,.docx,.txt" onChange={onUpload} disabled={uploading} />
        <div className="upload-icon"><Plus size={18} /></div>
        <div>
          <strong>{uploading ? "Uploading document..." : "Add documents"}</strong>
          <small>PDF, DOCX or TXT · Max 20 MB</small>
        </div>
      </label>
      <div className="document-list">
        {documents.map((doc) => (
          <div className={`document-row ${selectedIds.includes(doc.id) ? "selected" : ""}`} key={doc.id}>
            <button className="document-select" onClick={() => onToggleDocument(doc.id)} title="Include or exclude from chat">
              <FileText size={17} />
              <span>
                <strong>{doc.filename}</strong>
                <small>{doc.status === "ready" ? "Ready to query" : doc.status}</small>
              </span>
            </button>
            <button className="icon-btn delete-btn" title="Delete document" onClick={() => onDelete(doc.id)}>
              <Trash2 size={14} />
            </button>
          </div>
        ))}
        {!documents.length && <p className="empty-library">Your uploaded documents will appear here.</p>}
      </div>

      <div className="sidebar-bottom">
        <div className="privacy-note"><span className="status-dot" /> Your workspace is private</div>
        <button className="signout-btn" onClick={onSignOut}><LogOut size={16} /> Sign out</button>
      </div>
    </aside>
  );
}
