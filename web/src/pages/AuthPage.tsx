import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, Check, Eye, EyeOff, Lock, ShieldCheck } from "lucide-react";
import { Logo } from "../components/Logo";
import { BlurText } from "../components/reactbits/BlurText";
import { SpotlightCard } from "../components/reactbits/SpotlightCard";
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
  const { session, setSession } = useApp();

  const nextPath = params.get("next") || "/app";
  const [mode, setMode] = useState<"login" | "signup">(params.get("mode") === "signup" ? "signup" : "login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // If already signed in, go straight to the Web App
  useEffect(() => {
    if (session) {
      navigate(nextPath.startsWith("/") ? nextPath : "/app", { replace: true });
    }
  }, [session, navigate, nextPath]);

  const score = scorePassword(password);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const nextSession = await authenticate(mode, email, password, name);
      setSession(nextSession);
      navigate(nextPath.startsWith("/") ? nextPath : "/app", { replace: true });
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
          <Link to="/" className="ghost-btn">← Back to home</Link>
        </div>

        <div className="auth-card">
          <div className="auth-lock-badge">
            <Lock size={12} />
            <span>Sign in required to open Vervin Web App</span>
          </div>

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
            <h1 className="auth-title">
              <BlurText text={mode === "signup" ? "Create your account" : "Sign in to Vervin"} delayMs={45} />
            </h1>
            <p className="muted">
              {mode === "signup"
                ? "Includes 30 free daily lookups across the Web App and Chrome Extension."
                : "Enter your email and password to open your Vervin workspace."}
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
              <label htmlFor="authPassword">Password</label>
              <div className="input-pwd-wrap">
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
                <button
                  type="button"
                  className="pwd-eye-btn"
                  aria-label={showPwd ? "Hide password" : "Show password"}
                  onClick={() => setShowPwd((v) => !v)}
                >
                  {showPwd ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              {mode === "signup" && (
                <>
                  <div className="pwd-meter">
                    <div className="pwd-bar"><div className="pwd-fill" style={{ width: STRENGTH_WIDTHS[score] }} /></div>
                    <span className="mono">{STRENGTH_LABELS[score]}</span>
                  </div>
                  <div className="pwd-reqs">
                    <span className={password.length >= 8 ? "ok" : ""}><Check size={11} /> 8+ characters</span>
                    <span className={/[A-Za-z]/.test(password) && /\d/.test(password) ? "ok" : ""}><Check size={11} /> Letters &amp; numbers</span>
                  </div>
                </>
              )}
            </div>

            <button type="submit" className="btn btn-purple full" disabled={busy}>
              <span>{busy ? "Please wait..." : mode === "signup" ? "Create account & open app" : "Sign in to workspace"}</span>
              {!busy && <ArrowRight size={15} />}
            </button>
          </form>

          <div className="auth-foot">
            <span className="auth-sec-line">
              <ShieldCheck size={13} />
              PBKDF2-SHA256 salted hashing &amp; signed JWT sessions
            </span>
            <div className="auth-legal">
              <Link to="/privacy">Privacy</Link> · <Link to="/terms">Terms</Link>
            </div>
          </div>
        </div>
      </div>

      <aside className="auth-right" aria-hidden="true">
        <div className="auth-grid-bg" />
        <div className="auth-showcase">
          <div className="close-kicker">Web App + Chrome Extension</div>
          <h2>One calm workspace for every language.</h2>
          <p>Sign in once to unlock all 5 Vervin workspaces, synced phrasebooks, daily quotas, and instant Anki exports.</p>

          <div className="auth-preview-mini">
            <div className="apm-top">
              <Logo size={16} id="authMiniGrad" />
              <span>Vervin Workspace</span>
              <span className="apm-kbd">⌘K</span>
            </div>
            <div className="apm-line">Translate · Explain · Rewrite · Photo OCR · Search</div>
          </div>

          <div className="auth-points">
            <SpotlightCard className="auth-pt" spotlightColor="rgba(167, 139, 250, 0.22)">
              <strong>Explicit selection only</strong>
              <span>Processes only text or images you submit—never background tabs.</span>
            </SpotlightCard>
            <SpotlightCard className="auth-pt" spotlightColor="rgba(167, 139, 250, 0.22)">
              <strong>Salted PBKDF2 &amp; JWT auth</strong>
              <span>100,000-iteration password hashing and signed session tokens.</span>
            </SpotlightCard>
            <SpotlightCard className="auth-pt" spotlightColor="rgba(167, 139, 250, 0.22)">
              <strong>Anki CSV phrasebook</strong>
              <span>Save idioms from Web or Chrome and export in one click.</span>
            </SpotlightCard>
          </div>
        </div>
      </aside>
    </div>
  );
}
