import { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  Bot,
  BookOpen,
  User,
  Sparkles,
  Copy,
  Check,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export default function ChatPanel({ messages, onSend, busy, selectedCount }) {
  const [question, setQuestion] = useState("");
  const [copied, setCopied] = useState(-1);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, busy]);

  async function submit(event) {
    event.preventDefault();
    const value = question.trim();
    if (!value || busy) return;
    setQuestion("");
    onSend(value);
  }

  async function copyAnswer(text, index) {
    await navigator.clipboard.writeText(text);
    setCopied(index);
    setTimeout(() => setCopied(-1), 1200);
  }

  return (
    <section className="chat-area">
      <header className="topbar">
        <div>
          <span className="topbar-title">Document assistant</span>
          <span className="topbar-subtitle">
            Grounded answers from your library
          </span>
        </div>
        <div className="model-pill">
          <span className="status-dot" /> GEMINI POWERED
        </div>
      </header>
      <div className="conversation">
        {messages.length === 0 ? (
          <div className="welcome">
            <div className="welcome-icon">
              <Sparkles size={25} />
            </div>
            <p className="eyebrow">WELCOME TO DOCUMIND</p>
            <h2>
              Your documents.
              <br />
              <span>Your answers.</span>
            </h2>
            <p className="muted">
              Ask a question about your uploaded files. DocuMind retrieves
              relevant passages and uses them to compose an answer with source
              references.
            </p>
            <div className="suggestion-grid">
              {[
                "Summarise the key points",
                "What are the main findings?",
                "Compare the important concepts",
              ].map((item) => (
                <button key={item} onClick={() => setQuestion(item)}>
                  <BookOpen size={16} />
                  {item}
                </button>
              ))}
            </div>
            {selectedCount === 0 && (
              <p className="hint">
                Upload a document to get started. With no selection, all your
                ready documents are searched.
              </p>
            )}
          </div>
        ) : (
          messages.map((message, index) => (
            <article className={`message ${message.role}`} key={index}>
              <div className="avatar">
                {message.role === "assistant" ? (
                  <Bot size={18} />
                ) : (
                  <User size={18} />
                )}
              </div>
              <div className="message-content">
                <div className="message-label">
                  {message.role === "assistant" ? "DOCUMIND AI" : "YOU"}
                </div>
                <div className="message-text">
                  {message.role === "assistant" ? (
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {message.content}
                    </ReactMarkdown>
                  ) : (
                    message.content
                  )}
                </div>
                {message.role === "assistant" &&
                  message.sources?.length > 0 && (
                    <div className="sources">
                      <div className="sources-heading">
                        <BookOpen size={14} /> SOURCES USED
                      </div>
                      {message.sources.map((source, i) => (
                        <div
                          className="source-item"
                          key={`${source.chunk_id}-${i}`}
                        >
                          <span className="source-number">{i + 1}</span>
                          <span>
                            <strong>{source.filename}</strong>
                            <small>
                              {source.page_number
                                ? `Page ${source.page_number}`
                                : "Document passage"}{" "}
                              · Chunk {source.chunk_id}
                            </small>
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                {message.role === "assistant" && (
                  <button
                    className="copy-btn"
                    onClick={() => copyAnswer(message.content, index)}
                  >
                    {copied === index ? (
                      <Check size={14} />
                    ) : (
                      <Copy size={14} />
                    )}
                    {copied === index ? "Copied" : "Copy answer"}
                  </button>
                )}
              </div>
            </article>
          ))
        )}
        {busy && (
          <div className="typing">
            <div className="avatar">
              <Bot size={18} />
            </div>
            <div>
              <span className="message-label">DOCUMIND AI</span>
              <p>
                Searching your documents and preparing an answer
                <span className="dots">...</span>
              </p>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>
      <div className="composer-wrap">
        <form className="composer" onSubmit={submit}>
          <textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                submit(e);
              }
            }}
            placeholder="Ask anything about your documents..."
            rows={1}
          />
          <button
            className="send-btn"
            type="submit"
            disabled={!question.trim() || busy}
            aria-label="Send question"
          >
            <ArrowUp size={19} />
          </button>
        </form>
        <p className="composer-caption">
          AI can make mistakes. Verify important information against the cited
          source documents.
        </p>
      </div>
    </section>
  );
}
