import { Link } from "react-router-dom";
import { Logo } from "../components/Logo";

export function LegalPage({ kind }: { kind: "privacy" | "terms" }) {
  const isPrivacy = kind === "privacy";

  return (
    <div className="legal-root ground-base">
      <header className="nav">
        <div className="wrap nav__bar">
          <Link to="/" className="nav__logo">
            <Logo size={24} id="legalGrad" />
            <span>Vervin</span>
          </Link>
          <div className="nav__actions">
            <Link to="/" className="nav__link">Home</Link>
            <Link to="/app" className="btn btn--primary">Open Web App</Link>
          </div>
        </div>
      </header>

      <div className="wrap legal-body">
        <h1>{isPrivacy ? "Privacy Policy" : "Terms of Service"}</h1>
        <p className="t-small muted">Last updated: December 2026</p>

        {isPrivacy ? (
          <>
            <h2>1. What Vervin processes</h2>
            <p>Vervin only processes the specific text you select, paste, or type, or the screen region you explicitly snip. It never reads background tabs, browsing history, or unrelated page content.</p>
            <h2>2. Account &amp; phrasebook data</h2>
            <p>When you create an account, passwords are salted and hashed with PBKDF2-SHA256 (100,000 iterations). Saved phrases are stored in your browser or synced to your account storage and can be exported to CSV or deleted at any time.</p>
            <h2>3. Chrome Extension permissions</h2>
            <p>Vervin requests only minimal permissions (<code>storage</code>, <code>contextMenus</code>, and <code>activeTab</code>) with strict Content Security Policy enforcement.</p>
          </>
        ) : (
          <>
            <h2>1. Service &amp; plans</h2>
            <p>Vervin provides translation, grammar explanation, rewriting, photo OCR, and cited web search via the Web App and Chrome Extension. Starter accounts include 30 daily lookups free of charge; Pro and Power plans increase daily and character limits.</p>
            <h2>2. Acceptable use</h2>
            <p>Do not abuse automated scraping, attempt to bypass rate limits, or submit unlawful content. Paid plans may be canceled at any time.</p>
          </>
        )}
      </div>
    </div>
  );
}
