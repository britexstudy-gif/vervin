import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, Check, Eye, EyeOff, Lock, ShieldCheck } from "lucide-react";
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
  const { session, setSession } = useApp();

  const nextPath = params.get("next") || "/app";
  const [mode, setMode] = useState<"login" | "signup">(params.get("mode") === "signup" ? "signup" : "login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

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
          <Link to="/" className="nav__logo">
            <Logo size={26} id="authLogoGrad" />
            <span>Vervin</span>
          </Link>
          <Link to="/" className="nav__link">← Back to home</Link>
        </div>

        <div className="auth-card">
          <div className="auth-lock-badge">
            <Lock size={13} />
            <span>Sign in to open Vervin Web App</span>
          </div>

          <div className="tabs full" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "login"}
              className="tab"
              style={{ flex: 1 }}
              onClick={() => { setMode("login"); setError(""); }}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signup"}
              className="tab"
              style={{ flex: 1 }}
              onClick={() => { setMode("signup"); setError(""); }}
            >
              Create account
            </button>
          </div>

          <div>
            <h1 className="auth-title">{mode === "signup" ? "Create your account" : "Sign in to Vervin"}</h1>
            <p className="t-small muted">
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
                  {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {mode === "signup" && (
                <>
                  <div className="pwd-meter">
                    <div className="pwd-bar"><div className="pwd-fill" style={{ width: STRENGTH_WIDTHS[score] }} /></div>
                    <span className="mono">{STRENGTH_LABELS[score]}</span>
                  </div>
                  <div className="pwd-reqs">
                    <span className={password.length >= 8 ? "ok" : ""}><Check size={12} /> 8+ characters</span>
                    <span className={/[A-Za-z]/.test(password) && /\d/.test(password) ? "ok" : ""}><Check size={12} /> Letters &amp; numbers</span>
                  </div>
                </>
              )}
            </div>

            <button type="submit" className="btn btn--primary full" disabled={busy}>
              <span>{busy ? "Please wait..." : mode === "signup" ? "Create account & open app" : "Sign in to workspace"}</span>
              {!busy && <ArrowRight size={15} />}
            </button>
          </form>

          <div className="auth-foot">
            <span className="auth-sec-line">
              <ShieldCheck size={14} />
              PBKDF2-SHA256 salted hashing &amp; signed JWT sessions
            </span>
            <div className="auth-legal">
              <Link to="/privacy">Privacy</Link> · <Link to="/terms">Terms</Link>
            </div>
          </div>
        </div>
      </div>

      <aside className="auth-right ground-inverse" aria-hidden="true">
        <div className="auth-showcase">
          <p className="t-label muted">Web App &amp; Chrome Extension</p>
          <h2>One calm workspace for every language.</h2>
          <p className="t-body">
            Translate idioms, rewrite emails across four tones, snip text inside images, search cited sources, and export saved phrases to Anki CSV.
          </p>
          <ul className="rows">
            <li><span className="rows__name">Starter tier</span><span className="rows__value">30 lookups / day</span></li>
            <li><span className="rows__name">Target languages</span><span className="rows__value">14 languages</span></li>
            <li><span className="rows__name">Phrasebook export</span><span className="rows__value">Anki CSV</span></li>
          </ul>
        </div>
      </aside>
    </div>
  );
}
