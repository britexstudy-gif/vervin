import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, Lock, ShieldCheck, Sparkles } from "lucide-react";
import { Logo } from "../components/Logo";
import { PLANS, useApp } from "../context/AppContext";
import type { PlanSpec } from "../types";

type HeroMode = "translate" | "explain" | "rewrite" | "snip";
type HeroTone = "Natural" | "Formal" | "Concise";
type SnipPreviewTab = "Translate" | "Explain" | "Copy OCR" | "Ask";

const HERO_DATA: Record<
  HeroMode,
  { lang: string; ms: string; quote: string; tones: Record<HeroTone, string>; noteTerm: string; noteBody: string }
> = {
  translate: {
    lang: "Japanese → English",
    ms: "180 ms",
    quote: "「一期一会を大切にして、今日の出会いに感謝しましょう。」",
    tones: {
      Natural: "Let's treasure every once-in-a-lifetime encounter and be grateful for today's meeting.",
      Formal: "Let us cherish each unrepeatable encounter and express gratitude for meeting today.",
      Concise: "Treasure every unique encounter and appreciate today's meeting.",
    },
    noteTerm: "一期一会 (ichigo ichie)",
    noteBody: "Idiom meaning one lifetime, one meeting; reminds listeners that each moment is unrepeatable.",
  },
  explain: {
    lang: "French · Idiom",
    ms: "210 ms",
    quote: "“Il faut battre le fer pendant qu'il est chaud.”",
    tones: {
      Natural: "Strike while the iron is hot — act immediately while conditions are favorable.",
      Formal: "Seize an opportunity promptly before the favorable window closes.",
      Concise: "Act now while the timing is right.",
    },
    noteTerm: "il faut + infinitive",
    noteBody: "Impersonal structure meaning 'one must' or 'you need to', paired with a blacksmithing proverb.",
  },
  rewrite: {
    lang: "Inline Rewrite",
    ms: "160 ms",
    quote: "“We was gonna shipped the update yesterday but api keep timing out.”",
    tones: {
      Natural: "We planned to ship the update yesterday, but the API kept timing out.",
      Formal: "Yesterday's scheduled release was delayed due to recurring API timeouts.",
      Concise: "Yesterday's release slipped because of API timeouts.",
    },
    noteTerm: "Grammar fixed",
    noteBody: "Corrected past tense ('planned to ship'), verb agreement ('kept'), and capitalized 'API'.",
  },
  snip: {
    lang: "Photo Snip OCR",
    ms: "290 ms",
    quote: "Snipped region · 312 × 94 px · Alt+Shift+S",
    tones: {
      Natural: "Today's Special: Matcha Latte ¥680 · Kinako Toast ¥820 · Tax included.",
      Formal: "House Recommendation: Matcha Latte (¥680), Brown Sugar Kinako Toast (¥820), tax inclusive.",
      Concise: "Matcha Latte ¥680 · Kinako Toast ¥820 (tax incl.)",
    },
    noteTerm: "税込価格",
    noteBody: "Extracted directly from an unselectable menu photo and translated line-by-line.",
  },
};

const SNIP_PREVIEW_OUTPUT: Record<SnipPreviewTab, string> = {
  Translate: "Matcha Latte (Hot / Iced) ¥680 · Brown Sugar Kinako Toast ¥820",
  Explain: "「黒蜜きな粉」 pairs Okinawan brown sugar syrup (kuromitsu) with roasted soybean flour (kinako).",
  "Copy OCR": "抹茶ラテ（ホット・アイス） ¥680 / 黒蜜きな粉トースト ¥820",
  Ask: "Both items are café specials under ¥1,000 (~$5.50), with tax included.",
};

export function LandingPage() {
  const { session } = useApp();
  const [heroMode, setHeroMode] = useState<HeroMode>("translate");
  const [heroTone, setHeroTone] = useState<HeroTone>("Natural");
  const [snipTab, setSnipTab] = useState<SnipPreviewTab>("Translate");
  const [cycle, setCycle] = useState<"monthly" | "yearly">("monthly");
  const [checkoutPlan, setCheckoutPlan] = useState<PlanSpec | null>(null);
  const [issuedKey, setIssuedKey] = useState<string | null>(null);

  const stage = HERO_DATA[heroMode];
  const planList = [PLANS.free, PLANS.pro, PLANS.power];

  return (
    <div className="landing-root">
      {/* Header */}
      <header className="nav">
        <div className="container nav-inner">
          <Link to="/" className="brand">
            <Logo size={28} id="navLogoGrad" />
            <span className="wordmark">Vervin</span>
          </Link>

          <nav className="nav-links" aria-label="Primary">
            <a href="#modes">Product</a>
            <a href="#security">Security</a>
            <a href="#shortcuts">Shortcuts</a>
            <a href="#pricing">Pricing</a>
          </nav>

          <div className="nav-right">
            {session ? (
              <Link to="/app" className="btn btn-purple btn-sm">
                Open Workspace →
              </Link>
            ) : (
              <>
                <Link to="/auth" className="ghost-btn">Sign in</Link>
                <Link to="/auth?mode=signup" className="btn btn-purple btn-sm">Get started free</Link>
              </>
            )}
            <a href="#install" className="btn btn-ink btn-sm">Chrome Extension</a>
          </div>
        </div>
      </header>

      <main>
        {/* Full-Bleed Architectural Hero */}
        <section className="hero-full">
          <div className="hero-grid-bg" aria-hidden="true" />
          <div className="container hero-full-grid">
            <div className="hero-copy">
              <div className="hero-kicker enter-item enter-1">
                <span className="kicker-dot" />
                <span>Web App &amp; Manifest V3 Extension · 30 free daily lookups</span>
              </div>
              <h1 className="enter-item enter-2">
                Read every page in your
                <br />
                <span className="serif-accent">own language.</span>
              </h1>
              <p className="hero-lead enter-item enter-3">
                Sign in to the Vervin Web App or install the Chrome extension to highlight any sentence or snip any image for instant translation, grammar notes, inline rewrites, and cited web search.
              </p>
              <div className="hero-cta enter-item enter-4">
                <Link to={session ? "/app" : "/auth?mode=signup"} className="btn btn-purple btn-lg">
                  <span>{session ? "Open Web App" : "Start free in Web App"}</span>
                  <ArrowRight size={15} className="m-arrow" />
                </Link>
                <a href="#install" className="btn btn-outline btn-lg">Install Chrome extension</a>
              </div>

              <div className="hero-metrics enter-item enter-5">
                <div><strong>~180ms</strong><span>Median response</span></div>
                <div><strong>14</strong><span>Target languages</span></div>
                <div><strong>8</strong><span>UI locales + RTL</span></div>
                <div><strong>PBKDF2</strong><span>Salted JWT auth</span></div>
              </div>
            </div>

            {/* Interactive Floating Stage */}
            <div className="hero-stage enter-item enter-4">
              <div className="stage-pill" role="tablist" aria-label="Preview modes">
                {(["translate", "explain", "rewrite", "snip"] as HeroMode[]).map((m, idx) => (
                  <span key={m} className="stage-pill-wrap">
                    {idx > 0 && <span className="stage-sep" />}
                    <button
                      type="button"
                      role="tab"
                      aria-selected={heroMode === m}
                      className={`stage-pill-btn ${heroMode === m ? "active" : ""}`}
                      onClick={() => setHeroMode(m)}
                    >
                      {m === "translate" && <Logo size={14} id="pillLogoGrad" />}
                      <span>{m.charAt(0).toUpperCase() + m.slice(1)}</span>
                    </button>
                  </span>
                ))}
              </div>

              <div className="stage-card">
                <div className="stage-card-head">
                  <div className="stage-card-title">
                    <Logo size={16} id="stageCardGrad" />
                    <span>Vervin</span>
                  </div>
                  <div className="stage-card-badges">
                    <span className="lang-pill">{stage.lang}</span>
                    <span className="mono">{stage.ms}</span>
                  </div>
                </div>
                <div className="stage-card-quote">{stage.quote}</div>
                <div className="stage-card-result">{stage.tones[heroTone]}</div>
                <div className="stage-card-note">
                  <strong>{stage.noteTerm}</strong> — {stage.noteBody}
                </div>
                <div className="stage-card-foot">
                  {(["Natural", "Formal", "Concise"] as HeroTone[]).map((tone) => (
                    <button
                      key={tone}
                      type="button"
                      className={`stage-chip ${heroTone === tone ? "active" : ""}`}
                      onClick={() => setHeroTone(tone)}
                    >
                      {tone}
                    </button>
                  ))}
                  <span className="stage-kbd">⌘K</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Supported Surfaces Strip */}
        <section className="surfaces-strip" aria-label="Supported websites">
          <div className="container surfaces-inner">
            <span className="surfaces-label">Works inside every tab</span>
            <div className="surfaces-list">
              {["Gmail", "Notion", "Google Docs", "arXiv & PDFs", "GitHub", "Substack", "Wikipedia", "Slack"].map((s) => (
                <span key={s}>{s}</span>
              ))}
            </div>
          </div>
        </section>

        {/* Interactive Pure-UI Bento Showcase */}
        <section className="section" id="modes">
          <div className="container">
            <div className="sec-head">
              <div className="eyebrow">Built for deep reading</div>
              <h2>Five workspaces unified in one calm instrument</h2>
              <p>Read foreign articles, polish messages, verify facts, extract text from images, and save vocabulary without tab clutter.</p>
            </div>

            <div className="bento-grid">
              {/* Card 1: Interactive Optical Snip Specimen */}
              <article className="bento-card bento-wide bento-visual">
                <div className="bento-media snip-ui-stage">
                  <div className="snip-doc-mock">
                    <div className="snip-doc-kicker">本日のおすすめ · TODAY'S SPECIAL</div>
                    <div className="snip-selection-box">
                      <span className="sb-dims">312 × 94 px</span>
                      <span className="sb-c tl" /><span className="sb-c tr" />
                      <span className="sb-c bl" /><span className="sb-c br" />
                      <div className="snip-doc-line"><span>抹茶ラテ（ホット・アイス）</span><strong>¥680</strong></div>
                      <div className="snip-doc-line"><span>黒蜜きな粉トースト</span><strong>¥820</strong></div>
                    </div>
                    <div className="snip-action-bar" role="tablist" aria-label="Snip actions">
                      {(["Translate", "Explain", "Copy OCR", "Ask"] as SnipPreviewTab[]).map((tab) => (
                        <button
                          key={tab}
                          type="button"
                          className={snipTab === tab ? "sab-primary" : ""}
                          onClick={() => setSnipTab(tab)}
                        >
                          {tab}
                        </button>
                      ))}
                    </div>
                    <div className="snip-live-out">{SNIP_PREVIEW_OUTPUT[snipTab]}</div>
                  </div>
                </div>
                <div className="bento-body">
                  <div className="bento-kicker">Visual OCR &amp; Snip</div>
                  <h3>Snip photos, slides, charts, and locked PDFs</h3>
                  <p>Click any action on the left to preview how Vervin extracts and translates unselectable text from images—or press <kbd>Alt+Shift+S</kbd> in Chrome.</p>
                  <div className="bento-snip-pills">
                    <span>Shift to snap image</span>
                    <span>Clipboard Cmd+V</span>
                    <span>Zoomable crop</span>
                  </div>
                </div>
              </article>

              {/* Card 2: Rewrite Diff Fragment */}
              <article className="bento-card bento-frag-card">
                <div className="bento-copy">
                  <div className="bento-kicker">Rewrite Studio</div>
                  <h3>Natural phrasing and inline edits</h3>
                  <p>Fix grammar, sharpen tone across 4 styles, and click Replace right inside Gmail, Notion, or Docs.</p>
                </div>
                <div className="frag-panel" aria-hidden="true">
                  <div className="frag-window">
                    <div className="frag-row-del">We was gonna shipped the update yesterday</div>
                    <div className="frag-row-add">We planned to ship the update yesterday</div>
                    <div className="frag-foot">
                      <span className="frag-tag">Professional · 3 fixes</span>
                      <span className="frag-cta">Replace in place</span>
                    </div>
                  </div>
                </div>
              </article>

              {/* Card 3: Cited Search Fragment */}
              <article className="bento-card bento-frag-card">
                <div className="bento-copy">
                  <div className="bento-kicker">Cited Web Search</div>
                  <h3>Verify claims without opening a tab</h3>
                  <p>Highlight an unfamiliar term or paper to pull live sources into a concise cited summary.</p>
                </div>
                <div className="frag-panel" aria-hidden="true">
                  <div className="frag-window">
                    <div className="frag-summary">
                      Spaced repetition schedules reviews at widening intervals right before forgetting <span className="frag-cite">[1]</span>.
                    </div>
                    <div className="frag-src">
                      <div className="frag-src-title">[1] Spaced repetition — Wikipedia</div>
                      <div className="frag-src-url">en.wikipedia.org/wiki/Spaced_repetition</div>
                    </div>
                  </div>
                </div>
              </article>

              {/* Card 4: Command Palette & Window Controls */}
              <article className="bento-card bento-wide">
                <div className="bento-split-inner">
                  <div>
                    <div className="bento-kicker">UI Engineering</div>
                    <h3>Keyboard-first control in Web &amp; Chrome</h3>
                    <p>Press <kbd>⌘K</kbd> in the Web App to jump workspaces or export Anki CSV, and drag, pin, dock, or switch Light/Dark on the floating Chrome card.</p>
                  </div>
                  <div className="bento-controls-preview">
                    {["⌘K Command palette", "Pin & dock card", "Light / Dark theme", "Mute noisy sites", "Anki CSV export", "8 UI languages"].map((c) => (
                      <div key={c} className="ctrl-chip"><span className="ctrl-dot" />{c}</div>
                    ))}
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* Security & Architecture */}
        <section className="section section-stone" id="security">
          <div className="container">
            <div className="sec-head">
              <div className="eyebrow">Security by design</div>
              <h2>Hardened from auth to Chrome Web Store</h2>
              <p>Built to protect your sessions, respect your privacy, and pass strict browser security reviews.</p>
            </div>
            <div className="steps">
              <div className="step">
                <div className="sec-ico"><Lock size={17} /></div>
                <h3>PBKDF2-SHA256 + Signed JWT</h3>
                <p>Passwords are salted and hashed with 100,000 PBKDF2 iterations and paired with HMAC-SHA256 signed session tokens.</p>
              </div>
              <div className="step">
                <div className="sec-ico"><ShieldCheck size={17} /></div>
                <h3>Strict Extension CSP</h3>
                <p>Manifest V3 enforces <code>script-src 'self'</code>, verifies <code>sender.id</code> on every message, and requests only 3 minimal permissions.</p>
              </div>
              <div className="step">
                <div className="sec-ico"><Sparkles size={17} /></div>
                <h3>Zero Background Tracking</h3>
                <p>Vervin only processes the specific sentence you highlight or region you snip—never your browsing history or idle tabs.</p>
              </div>
            </div>
          </div>
        </section>

        {/* Shortcuts */}
        <section className="section" id="shortcuts">
          <div className="container">
            <div className="sec-head">
              <div className="eyebrow">Speed first</div>
              <h2>Keyboard shortcuts</h2>
              <p>Keep your hands on the keyboard across both the Web App and Chrome Extension.</p>
            </div>
            <div className="data-table">
              <div className="dt-row dt-head">
                <span>Action</span><span>Shortcut</span><span>Scope</span>
              </div>
              <div className="dt-row">
                <strong>Command palette</strong>
                <span><kbd>⌘</kbd> + <kbd>K</kbd></span>
                <span className="muted">Web App global jump &amp; actions</span>
              </div>
              <div className="dt-row">
                <strong>Translate &amp; explain</strong>
                <span><kbd>Alt</kbd> + <kbd>L</kbd> or <kbd>⌘</kbd> + <kbd>Enter</kbd></span>
                <span className="muted">Any webpage or Web App</span>
              </div>
              <div className="dt-row">
                <strong>Snip screen region</strong>
                <span><kbd>Alt</kbd> + <kbd>Shift</kbd> + <kbd>S</kbd></span>
                <span className="muted">Any image, chart, or PDF</span>
              </div>
              <div className="dt-row">
                <strong>Switch modes / workspaces</strong>
                <span><kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> <kbd>4</kbd> <kbd>5</kbd></span>
                <span className="muted">Translate, Rewrite, Photo, Search, Saved</span>
              </div>
            </div>
          </div>
        </section>

        {/* Install Steps */}
        <section className="section section-stone" id="install">
          <div className="container">
            <div className="sec-head">
              <div className="eyebrow">Ready in 30 seconds</div>
              <h2>Install the Chrome extension</h2>
              <p>Works across Chrome, Arc, Brave, and Edge—or sign straight into the Web App with zero install.</p>
            </div>
            <div className="steps">
              <div className="step">
                <span className="step-idx">01</span>
                <h3>Open extensions page</h3>
                <p>Visit <code>chrome://extensions</code> and switch <strong>Developer mode</strong> on in the top right.</p>
              </div>
              <div className="step">
                <span className="step-idx">02</span>
                <h3>Load Vervin</h3>
                <p>Click <strong>Load unpacked</strong> and select the <code>extension/</code> folder.</p>
              </div>
              <div className="step">
                <span className="step-idx">03</span>
                <h3>Highlight or snip</h3>
                <p>Select any sentence on the web or press <kbd>Alt+Shift+S</kbd> to snip an image.</p>
              </div>
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section className="section" id="pricing">
          <div className="container">
            <div className="sec-head-split">
              <div className="sec-head" style={{ marginBottom: 0 }}>
                <div className="eyebrow">Simple pricing</div>
                <h2>Plans and daily limits</h2>
                <p>Start free with 30 lookups every day across Web &amp; Chrome. Upgrade when you need higher daily limits.</p>
              </div>
              <div className="seg">
                <button type="button" className={`seg-btn ${cycle === "monthly" ? "active" : ""}`} onClick={() => setCycle("monthly")}>
                  Monthly
                </button>
                <button type="button" className={`seg-btn ${cycle === "yearly" ? "active" : ""}`} onClick={() => setCycle("yearly")}>
                  Yearly <span className="save">Save 35%</span>
                </button>
              </div>
            </div>

            <div className="pricing-grid">
              {planList.map((p) => {
                const price = cycle === "yearly" ? p.yearly : p.monthly;
                return (
                  <div key={p.id} className={`price-card ${p.id === "pro" ? "featured" : ""}`}>
                    <div className="price-head">
                      <h3>{p.name}</h3>
                      {p.badge && <span className="price-badge">{p.badge}</span>}
                    </div>
                    <div className="price-val">
                      <strong>${price}</strong>
                      <span>/month{cycle === "yearly" && price > 0 ? ", billed yearly" : ""}</span>
                    </div>
                    <ul className="price-list">
                      {p.features.map((f) => (
                        <li key={f}><Check size={14} className="check-ico" />{f}</li>
                      ))}
                    </ul>
                    {p.id === "free" ? (
                      <Link to="/auth?mode=signup" className="btn btn-outline full">Create free account</Link>
                    ) : (
                      <button
                        type="button"
                        className={`btn ${p.id === "pro" ? "btn-purple" : "btn-outline"} full`}
                        onClick={() => { setCheckoutPlan(p); setIssuedKey(null); }}
                      >
                        Choose {p.name}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Dark Architectural Close Band */}
        <section className="close-sec">
          <div className="container">
            <div className="close-banner">
              <div className="close-grid-bg" aria-hidden="true" />
              <div className="close-banner-content">
                <div className="close-kicker">Web App + Chrome Extension · Free daily tier</div>
                <h2>
                  Read every page in your
                  <br />
                  <span className="serif-accent-light">own language.</span>
                </h2>
                <p>30 free daily lookups. Create an account in 10 seconds to open your Vervin workspace.</p>
                <div className="close-actions">
                  <Link to={session ? "/app" : "/auth?mode=signup"} className="btn btn-light btn-lg">
                    {session ? "Open Workspace" : "Create free account"}
                  </Link>
                  <Link to="/auth" className="btn btn-dark-ghost btn-lg">Sign in</Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="container footer-inner">
          <div className="brand-sm">
            <Logo size={22} id="footLogoGrad" />
            <span>Vervin</span>
          </div>
          <div className="footer-links">
            <Link to="/app" className="foot-link">Web App</Link>
            <span>·</span>
            <Link to="/auth" className="foot-link">Sign in</Link>
            <span>·</span>
            <Link to="/privacy" className="foot-link">Privacy</Link>
            <span>·</span>
            <Link to="/terms" className="foot-link">Terms</Link>
            <span>·</span>
            <a href="https://github.com/britexstudy-gif/vervin" target="_blank" rel="noopener noreferrer" className="foot-link">GitHub</a>
          </div>
        </div>
      </footer>

      {checkoutPlan && (
        <div className="modal" onClick={() => setCheckoutPlan(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="modal-close" onClick={() => setCheckoutPlan(null)} aria-label="Close">×</button>
            <div className="modal-kicker">Plan activation</div>
            <h3>Upgrade to {checkoutPlan.name}</h3>
            <div className="checkout-line">
              <span>{checkoutPlan.name} · {cycle === "yearly" ? "Yearly" : "Monthly"}</span>
              <strong>${cycle === "yearly" ? (checkoutPlan.yearly * 12).toFixed(2) : checkoutPlan.monthly.toFixed(2)}</strong>
            </div>
            {!issuedKey ? (
              <button
                type="button"
                className="btn btn-purple full"
                onClick={() => setIssuedKey(checkoutPlan.license || "VERVIN-PRO-2026")}
              >
                Generate license key
              </button>
            ) : (
              <div className="issued-box">
                <div className="muted">Apply this key in Vervin Web App → Plans &amp; License:</div>
                <div className="issued-row">
                  <code>{issuedKey}</code>
                  <button type="button" className="btn btn-outline btn-xs" onClick={() => navigator.clipboard.writeText(issuedKey)}>
                    Copy
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
