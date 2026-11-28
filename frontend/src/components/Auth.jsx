import { useState } from "react";
import { BrainCircuit, Mail, Lock, ArrowRight } from "lucide-react";
import { supabase } from "../lib/supabase";

export default function Auth({ onAuthenticated }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function submit(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    if (!supabase) {
      setError("Supabase is not configured. Add the VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY values to your .env file.");
      return;
    }
    setBusy(true);
    try {
      const result = mode === "login"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password });

      if (result.error) throw result.error;
      if (result.data.session) onAuthenticated(result.data.session);
      else setNotice("Account created. Check your email to confirm your account, then sign in.");
    } catch (err) {
      setError(err.message || "Authentication failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-card">
        <div className="brand-mark"><BrainCircuit size={27} /></div>
        <p className="eyebrow">YOUR DOCUMENT INTELLIGENCE WORKSPACE</p>
        <h1>Think beyond<br /><span>the pages.</span></h1>
        <p className="muted auth-copy">Upload your documents, ask questions, and get answers grounded in your own sources.</p>
        <div className="auth-tabs">
          <button className={mode === "login" ? "active" : ""} onClick={() => setMode("login")}>Sign in</button>
          <button className={mode === "signup" ? "active" : ""} onClick={() => setMode("signup")}>Create account</button>
        </div>
        <form onSubmit={submit} className="auth-form">
          <label>Email address</label>
          <div className="field"><Mail size={17} /><input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required /></div>
          <label>Password</label>
          <div className="field"><Lock size={17} /><input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 6 characters" minLength={6} required /></div>
          {error && <p className="error-text">{error}</p>}
          {notice && <p className="success-text">{notice}</p>}
          <button className="primary-btn full-btn" disabled={busy}>{busy ? "Please wait..." : mode === "login" ? "Sign in" : "Create account"} <ArrowRight size={17} /></button>
        </form>
        <p className="tiny muted">Authentication is securely handled by Supabase.</p>
      </section>
    </main>
  );
}
