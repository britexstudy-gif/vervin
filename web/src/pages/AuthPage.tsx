import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Logo } from "../components/Logo";
import { authenticate } from "../lib/auth";
import { useApp } from "../context/AppContext";

function scorePassword(pwd: string): number {
  let score = 0;
  if (pwd.length >= 8) score += 1;
  if (pwd.length >= 12) score += 1;
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score += 1;
  if (/\d/.test(pwd) || /[^A-Za-z0-9]/.test(pwd)) score += 1;
  return score;
}

const STRENGTH_LABELS = ["Minimum 8 chars", "Weak", "Fair", "Good", "Strong"];
const STRENGTH_WIDTHS = ["10%", "30%", "55%", "80%", "100%"];

export function AuthPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { setSession } = useApp();

  const [mode, setMode] = useState<"login" | "signup">(params.get("mode") === "signup" ? "signup" : "login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const score = scorePassword(password);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const session = await authenticate(mode, email, password, name);
      setSession(session);
      navigate("/app");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not complete authentication.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-shell">
      <div className="auth-left">
        <div className="auth-header">
          <Link to="/" className="brand">
            <Logo size={28} id="authLogoGrad" />
            <span className="wordmark">Vervin</span>
          </Link>
          <Link to="/app" className="ghost-btn">Continue as guest →</Link>
        </div>

        <div className="auth-card">
          <div className="seg full">
            <button
              type="button"
              className={`seg-btn ${mode === "login" ? "active" : ""}`}
              style={{ flex: 1 }}
              onClick={() => { setMode("login"); setError(""); }}
            >
              Sign in
            </button>
            <button
              type="button"
              className={`seg-btn ${mode === "signup" ? "active" : ""}`}
              style={{ flex: 1 }}
              onClick={() => { setMode("signup"); setError(""); }}
            >
              Create account
            </button>
          </div>

          <div>
            <h1 className="auth-title">{mode === "signup" ? "Create your Vervin account" : "Welcome back"}</h1>
            <p className="muted">
              {mode === "signup"
                ? "Start with 30 free daily lookups across Web & Chrome."
                : "Sign in to sync your phrasebook and plan across Web & Chrome."}
            </p>
          </div>

          {error && <div className="auth-error" role="alert">{error}</div>}

          <form onSubmit={handleSubmit} className="auth-form" noValidate>
            {mode === "signup" && (
              <div className="field">
                <label htmlFor="authName">Full name</label>
                <input
                  id="authName"
                  type="text"
                  className="input"
                  autoComplete="name"
                  placeholder="Alex Morgan"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
            )}

            <div className="field">
              <label htmlFor="authEmail">Email address</label>
              <input
                id="authEmail"
                type="email"
                className="input"
                autoComplete="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="field">
              <div className="field-top">
                <label htmlFor="authPassword">Password</label>
                <button type="button" className="ghost-btn" onClick={() => setShowPwd((v) => !v)}>
                  {showPwd ? "Hide" : "Show"}
                </button>
              </div>
              <input
                id="authPassword"
                type={showPwd ? "text" : "password"}
                className="input"
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                required
                minLength={8}
                placeholder="At least 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              {mode === "signup" && (
                <div className="pwd-meter">
                  <div className="pwd-bar"><div className="pwd-fill" style={{ width: STRENGTH_WIDTHS[score] }} /></div>
                  <span className="mono">{STRENGTH_LABELS[score]}</span>
                </div>
              )}
            </div>

            <button type="submit" className="btn btn-purple full" disabled={busy}>
              {busy ? "Please wait..." : mode === "signup" ? "Create account" : "Sign in"}
            </button>
          </form>

          <div className="auth-foot">
            <span className="muted">Protected with PBKDF2-SHA256 hashing &amp; signed session tokens.</span>
            <div className="auth-legal">
              <Link to="/privacy">Privacy</Link> · <Link to="/terms">Terms</Link>
            </div>
          </div>
        </div>
      </div>

      <aside className="auth-right" aria-hidden="true">
        <div className="auth-grid-bg" />
        <div className="auth-showcase">
          <div className="lang-pill">Web App + Chrome Extension</div>
          <h2>One account everywhere you read.</h2>
          <p>Keep your saved idioms, daily quota, and Pro plan synced seamlessly between the Vervin Web App and Chrome Extension.</p>
          <div className="auth-points">
            <div className="auth-pt"><strong>Zero tracking</strong><span>Only processes text or images you explicitly send.</span></div>
            <div className="auth-pt"><strong>Encrypted auth</strong><span>Salted PBKDF2-SHA256 passwords &amp; signed JWT sessions.</span></div>
            <div className="auth-pt"><strong>Anki-ready phrasebook</strong><span>Export saved vocabulary to CSV in one click.</span></div>
          </div>
        </div>
      </aside>
    </div>
  );
}
