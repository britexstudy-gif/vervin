import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, Eye, EyeOff, Lock, ShieldCheck } from "lucide-react";
import { Logo } from "../components/Logo";
import { authenticate } from "../lib/auth";
import { useApp } from "../context/AppContext";

export function AuthPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { session, setSession, authReady } = useApp();

  const nextPath = params.get("next") || "/app";
  const [mode, setMode] = useState<"login" | "signup">(params.get("mode") === "signup" ? "signup" : "login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (session) {
      navigate(nextPath.startsWith("/app") && !nextPath.startsWith("//") ? nextPath : "/app", { replace: true });
    }
  }, [session, navigate, nextPath]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const nextSession = await authenticate(mode, email, password);
      setSession(nextSession);
      navigate(nextPath.startsWith("/app") && !nextPath.startsWith("//") ? nextPath : "/app", { replace: true });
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
              Registration
            </button>
          </div>

          <div>
            <h1 className="auth-title">{mode === "signup" ? "Registration coming soon" : "Sign in to Vervin"}</h1>
            <p className="t-small muted">
              {mode === "signup"
                ? "Public registration is not open yet. Invited testers can sign in with their existing account."
                : "Enter your email and password to open your Vervin workspace."}
            </p>
          </div>

          {error && <div className="auth-error" role="alert">{error}</div>}

          {mode === "signup" ? (
            <button type="button" className="btn btn--primary full" onClick={() => { setMode("login"); setError(""); }}>Sign in as an invited tester</button>
          ) : (
          <form onSubmit={handleSubmit} className="auth-form" noValidate>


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
                  autoComplete="current-password"
                  required
                  maxLength={128}
                  placeholder="Your password"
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

            </div>

            <button type="submit" className="btn btn--primary full" disabled={busy || !authReady}>
              <span>{busy ? "Please wait..." : "Sign in to workspace"}</span>
              {!busy && <ArrowRight size={15} />}
            </button>
          </form>
          )}

          <div className="auth-foot">
            <span className="auth-sec-line">
              <ShieldCheck size={14} />
              Private beta · secure cloud sessions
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
            Vervin is in private testing. AI features and paid plans are not enabled yet.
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
