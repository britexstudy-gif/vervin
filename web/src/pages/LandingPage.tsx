import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";
import { Logo } from "../components/Logo";
import { PLANS, useApp } from "../context/AppContext";
import type { PlanSpec } from "../types";

type HeroMode = "translate" | "explain" | "rewrite" | "snip";
type HeroTone = "Natural" | "Formal" | "Concise";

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

export function LandingPage() {
  const { session } = useApp();
  const [heroMode, setHeroMode] = useState<HeroMode>("translate");
  const [heroTone, setHeroTone] = useState<HeroTone>("Natural");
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
            <Link to="/app">Web App</Link>
            <a href="#modes">Features</a>
            <a href="#shortcuts">Shortcuts</a>
            <a href="#pricing">Plans</a>
          </nav>

          <div className="nav-right">
            {session ? (
              <Link to="/app" className="btn btn-purple btn-sm">
                Open App ({session.user.name})
              </Link>
            ) : (
              <>
                <Link to="/auth" className="btn btn-outline btn-sm">Sign in</Link>
                <Link to="/app" className="btn btn-purple btn-sm">Open Web App</Link>
              </>
            )}
            <a href="#install" className="btn btn-ink btn-sm">Add to Chrome</a>
          </div>
        </div>
      </header>

      <main>
        {/* Pure Architectural Hero Canvas (Zero AI Images) */}
        <section className="hero-section">
          <div className="container">
            <div className="hero-banner">
              <div className="hero-grid-bg" aria-hidden="true" />
              <div className="hero-grid">
                <div className="hero-copy">
                  <div className="hero-kicker enter-item enter-1">
                    <span className="kicker-dot" />
                    <span>React Web App &amp; Chrome Extension · 30 free lookups daily</span>
                  </div>
                  <h1 className="enter-item enter-2">
                    Read every page in your
                    <br />
                    <span className="serif-accent">own language.</span>
                  </h1>
                  <p className="hero-lead enter-item enter-3">
                    Use Vervin directly in the Web App or install the Chrome extension to highlight text and snip any image for instant translation, grammar notes, inline tone rewrites, and cited web search.
                  </p>
                  <div className="hero-cta enter-item enter-4">
                    <Link to="/app" className="btn btn-purple btn-lg">
                      <span>Open Web App</span>
                      <ArrowRight size={15} className="m-arrow" />
                    </Link>
                    <a href="#install" className="btn btn-glass btn-lg">Install Chrome extension</a>
                  </div>
                  <div className="hero-facts enter-item enter-5">
                    <div className="fact-pill"><strong>Web App</strong> works on any device</div>
                    <div className="fact-pill"><strong>Alt+Shift+S</strong> photo snip OCR</div>
                    <div className="fact-pill"><strong>14</strong> translation languages</div>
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
                      <span className="stage-kbd">1–4</span>
                    </div>
                  </div>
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

        {/* Pure-UI Bento Feature Grid */}
        <section className="section" id="modes">
          <div className="container">
            <div className="sec-head">
              <div className="eyebrow">Built for deep reading</div>
              <h2>Four tools unified in one calm workspace</h2>
              <p>Read foreign articles, polish messages, verify facts, and extract text from images without switching tabs.</p>
            </div>

            <div className="bento-grid">
              {/* Card 1: Pure-UI Optical Snip Showcase */}
              <article className="bento-card bento-wide bento-visual">
                <div className="bento-media snip-ui-stage" aria-hidden="true">
                  <div className="snip-doc-mock">
                    <div className="snip-doc-kicker">本日のおすすめ · TODAY'S SPECIAL</div>
                    <div className="snip-selection-box">
                      <span className="sb-dims">312 × 94 px</span>
                      <span className="sb-c tl" /><span className="sb-c tr" />
                      <span className="sb-c bl" /><span className="sb-c br" />
                      <div className="snip-doc-line"><span>抹茶ラテ（ホット・アイス）</span><strong>¥680</strong></div>
                      <div className="snip-doc-line"><span>黒蜜きな粉トースト</span><strong>¥820</strong></div>
                    </div>
                    <div className="snip-action-bar">
                      <span className="sab-primary">Translate</span>
                      <span>Explain</span>
                      <span>Copy OCR</span>
                      <span>Ask</span>
                    </div>
                  </div>
                  <div className="bento-lens-tag">
                    <kbd>Alt+Shift+S</kbd>
                    <span>Hold Shift to snap media</span>
                  </div>
                </div>
                <div className="bento-body">
                  <div className="bento-kicker">Visual OCR &amp; Snip</div>
                  <h3>Snip photos, slides, charts, and locked PDFs</h3>
                  <p>Drag over any region on screen—or drop a screenshot into the Web App—then pick Translate, Explain, Copy OCR, or Ask in one click.</p>
                  <div className="bento-snip-pills">
                    <span>Translate</span><span>Explain</span><span>Copy OCR</span><span>Ask</span>
                  </div>
                </div>
              </article>

              {/* Card 2: Inline Rewrite Diff Fragment */}
              <article className="bento-card bento-frag-card">
                <div className="bento-copy">
                  <div className="bento-kicker">Translate &amp; Rewrite</div>
                  <h3>Natural phrasing and inline edits</h3>
                  <p>Get idiom notes, pronunciation, and four tone rewrites with one-click Replace right inside Gmail or Docs.</p>
                </div>
                <div className="frag-panel" aria-hidden="true">
                  <div className="frag-window">
                    <div className="frag-row-del">We was gonna shipped the update yesterday</div>
                    <div className="frag-row-add">We planned to ship the update yesterday</div>
                    <div className="frag-foot">
                      <span className="frag-tag">Professional</span>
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
                  <p>Highlight an unfamiliar term, company, or concept to pull live web sources into a short cited summary.</p>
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

              {/* Card 4: Comfort & Controls */}
              <article className="bento-card bento-wide">
                <div className="bento-split-inner">
                  <div>
                    <div className="bento-kicker">Comfort &amp; Control</div>
                    <h3>Engineered for focus on every website</h3>
                    <p>Drag anywhere, pin open while scrolling, dock right, switch light or dark themes, mute noisy domains, and export saved vocabulary to CSV / Anki.</p>
                  </div>
                  <div className="bento-controls-preview">
                    {["Pin open", "Dock right", "Light / Dark", "Mute domain", "Anki CSV export", "8 UI languages"].map((c) => (
                      <div key={c} className="ctrl-chip"><span className="ctrl-dot" />{c}</div>
                    ))}
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* Shortcuts */}
        <section className="section section-stone" id="shortcuts">
          <div className="container">
            <div className="sec-head">
              <div className="eyebrow">Speed first</div>
              <h2>Keyboard shortcuts</h2>
              <p>Trigger translations, screen snips, and mode switches without moving your hand off the keyboard.</p>
            </div>
            <div className="data-table">
              <div className="dt-row dt-head">
                <span>Action</span><span>Shortcut</span><span>Scope</span>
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
              <div className="dt-row">
                <strong>Dismiss card or snip</strong>
                <span><kbd>Esc</kbd></span>
                <span className="muted">Instant close</span>
              </div>
            </div>
          </div>
        </section>

        {/* Install Steps */}
        <section className="section" id="install">
          <div className="container">
            <div className="sec-head">
              <div className="eyebrow">Ready in 30 seconds</div>
              <h2>Use the Web App or install in Chrome</h2>
              <p>Run Vervin instantly in any browser at <code>/app</code>, or load the secure Manifest V3 extension in Chrome, Arc, Brave, or Edge.</p>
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
        <section className="section section-stone" id="pricing">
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
                      <Link to="/app" className="btn btn-outline full">Open Web App free</Link>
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
                <p>30 free daily lookups. Start immediately in the Web App or install in Chrome, Arc, Brave, and Edge.</p>
                <div className="close-actions">
                  <Link to="/app" className="btn btn-light btn-lg">Open Web App</Link>
                  <Link to="/auth?mode=signup" className="btn btn-dark-ghost btn-lg">Create free account</Link>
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
