import { useState } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Logo } from "../components/Logo";
import { HeroShowcase } from "../components/HeroShowcase";
import { AnimatedDemoWindow, type DemoId } from "../components/AnimatedDemoWindow";
import { PhotoSnipShowcase } from "../components/PhotoSnipShowcase";
import { PLANS, useApp } from "../context/AppContext";
import type { PlanSpec } from "../types";

const INITIAL_TOGGLES = [
  { id: "pill", label: "Floating selection bar", sub: "Shows beside highlighted text", on: true },
  { id: "pin", label: "Pin window while reading", sub: "Keeps the card docked to the right", on: true },
  { id: "snip", label: "Instant photo snip menu", sub: "Translate, Explain, Copy OCR, or Ask", on: true },
  { id: "pause", label: "Pause on Figma", sub: "Skip selection triggers on design canvases", on: false },
];

const ARROW_SVG = (
  <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
    <path className="m-arrow__stem" d="M1 6h8" />
    <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
  </svg>
);

export function LandingPage() {
  const { session, notify } = useApp();
  const [demoId, setDemoId] = useState<DemoId>("idiom");
  const [diffApplied, setDiffApplied] = useState(false);
  const [toggles, setToggles] = useState(INITIAL_TOGGLES);
  const [cycle, setCycle] = useState<"monthly" | "yearly">("monthly");
  const [selectedPlan, setSelectedPlan] = useState<PlanSpec | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const activeToggleCount = toggles.filter((t) => t.on).length;
  const planList = [PLANS.free, PLANS.pro, PLANS.power];
  const primaryTo = session ? "/app" : "/auth?mode=signup";
  const primaryLabel = session ? "Open Web App" : "Create free account";

  function toggleSetting(id: string) {
    setToggles((prev) => prev.map((item) => (item.id === id ? { ...item, on: !item.on } : item)));
  }

  function copyKey(key: string) {
    navigator.clipboard.writeText(key).then(() => notify("License key copied")).catch(() => {});
  }

  return (
    <div className="landing-page">
      <header className={`nav ${mobileNavOpen ? "is-open" : ""}`}>
        <div className="wrap nav__bar">
          <a className="skip-link" href="#top">Skip to content</a>
          <Link className="nav__logo" to="/">
            <Logo size={24} id="navLogoGrad" />
            <span>Vervin</span>
          </Link>

          <nav className="nav__links" aria-label="Main">
            <div
              className={`nav__item ${menuOpen ? "is-open" : ""}`}
              onMouseEnter={() => setMenuOpen(true)}
              onMouseLeave={() => setMenuOpen(false)}
            >
              <a
                className="nav__link"
                href="#features"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen(false)}
              >
                Features
                <svg className="chev" viewBox="0 0 12 12" aria-hidden="true">
                  <path d="M3 4.5l3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </a>
              <div className="nav__menu">
                <div className="wrap grid">
                  <div className="menu-col span-4">
                    <p className="t-label">Reading &amp; writing</p>
                    <a href="#demo" onClick={() => { setDemoId("idiom"); setMenuOpen(false); }}>
                      Translate &amp; Explain<span>Idioms, pronunciation, grammar notes</span>
                    </a>
                    <a href="#demo" onClick={() => { setDemoId("rewrite"); setMenuOpen(false); }}>
                      Rewrite in Place<span>Four tones with one-click Replace</span>
                    </a>
                  </div>
                  <div className="menu-col span-4">
                    <p className="t-label">Research &amp; capture</p>
                    <a href="#everywhere" onClick={() => setMenuOpen(false)}>
                      Photo Snip OCR<span>Read text inside images and PDFs</span>
                    </a>
                    <a href="#demo" onClick={() => { setDemoId("search"); setMenuOpen(false); }}>
                      Cited Web Search<span>Live Wikipedia summaries with links</span>
                    </a>
                  </div>
                  <div className="menu-col span-4">
                    <p className="t-label">Workspace</p>
                    <Link to="/app" onClick={() => setMenuOpen(false)}>
                      Vervin Web App<span>Standalone workspace + Anki CSV export</span>
                    </Link>
                    <a href="#install" onClick={() => setMenuOpen(false)}>
                      Chrome Extension<span>Manifest V3, 3 minimal permissions</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
            <div className="nav__item"><a className="nav__link" href="#demo" onClick={() => { setMenuOpen(false); setMobileNavOpen(false); }}>Demo</a></div>
            <div className="nav__item"><a className="nav__link" href="#everywhere" onClick={() => { setMenuOpen(false); setMobileNavOpen(false); }}>Photo Snip</a></div>
            <div className="nav__item"><a className="nav__link" href="#pricing" onClick={() => { setMenuOpen(false); setMobileNavOpen(false); }}>Pricing</a></div>
            <div className="nav__item"><a className="nav__link" href="#faq" onClick={() => { setMenuOpen(false); setMobileNavOpen(false); }}>Questions</a></div>
          </nav>

          <div className="nav__actions">
            {!session && <Link className="nav__link" to="/auth">Sign in</Link>}
            <Link className="btn btn--primary" to={primaryTo}>{primaryLabel}</Link>
          </div>

          <button
            className="nav__toggle"
            type="button"
            aria-expanded={mobileNavOpen}
            aria-label="Menu"
            onClick={() => setMobileNavOpen((v) => !v)}
          >
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
              <path d="M2 5h14M2 13h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </header>

      <main id="top">
        {/* SCREEN 1: Crisp editorial top + full-width live interactive browser stage (ZERO empty void) */}
        <section className="vv-hero ground-base" aria-labelledby="hero-h">
          <div className="wrap vv-hero-wrap">
            <motion.div
              className="vv-hero-top"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="vv-hero-head">
                <p className="hero-notice">Chrome extension &amp; web app · 30 free lookups a day</p>
                <h1 id="hero-h">Translate, explain, and snip any page in place.</h1>
              </div>

              <div className="vv-hero-aside">
                <p className="t-lead">
                  Highlight text to unpack idioms, rewrite emails across four tones, search cited sources, or grab text locked inside images.
                </p>
                <div className="btn-row">
                  <Link className="btn btn--primary" to={primaryTo}>
                    {primaryLabel}
                    {ARROW_SVG}
                  </Link>
                  <a className="btn btn--secondary" href="#demo">Watch live walkthrough</a>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            >
              <HeroShowcase />
            </motion.div>
          </div>
        </section>

        {/* SCREEN 2: True human-flow Demo (page at rest -> cursor selects/snaps -> Vervin opens & does the job) */}
        <section className="vv-band ground-surface" id="demo" aria-labelledby="demo-h">
          <div className="wrap">
            <div className="section-head vv-compact-head">
              <h2 id="demo-h">
                Highlight or snap, then Vervin opens.{" "}
                <span className="muted">Watch how it works on real pages without leaving your tab.</span>
              </h2>
            </div>

            <AnimatedDemoWindow demoId={demoId} onSelectDemo={setDemoId} />
          </div>
        </section>

        {/* SCREEN 3: Compact, tight 2x2 Features grid (NO 708px giant empty beige boxes!) */}
        <section className="vv-band ground-base" id="features" aria-labelledby="features-h">
          <div className="wrap">
            <div className="section-head vv-compact-head">
              <h2 id="features-h">
                Built for bilingual reading and writing.{" "}
                <span className="muted">Compact tools that stay out of your way until you highlight.</span>
              </h2>
            </div>

            <div className="vv-feat-grid">
              <article className="vv-feat-item">
                <h3>Unpack idioms and grammar in context</h3>
                <p>Natural translations across 14 languages with plain-language notes on why a phrase works.</p>
                <div className="vv-feat-visual">
                  <div className="ui ui-doc" data-ui="doc">
                    <article className="ui-doc__page">
                      <div className="ui-doc__label">Le Monde · Économie</div>
                      <div className="ui-doc__text">
                        Les exportateurs préfèrent{" "}
                        <mark className="ui-doc__mark is-on">prendre leur temps</mark> avant d&rsquo;ajuster leurs tarifs.
                      </div>
                    </article>
                    <aside className="ui-doc__note ui-panel is-on">
                      <div className="ui-doc__kind"><span className="ui-doc__dot" /><span>Idiomatic</span></div>
                      <div className="ui-doc__msg">Exporters prefer to take their time before adjusting rates.</div>
                    </aside>
                  </div>
                </div>
              </article>

              <article className="vv-feat-item">
                <h3>Rewrite rough messages and replace in place</h3>
                <p>Switch between Natural, Formal, Concise, and Casual inside Slack, Gmail, or Docs.</p>
                <div className="vv-feat-visual">
                  <div className="ui ui-panel ui-diff" data-ui="diff-review">
                    <div className="ui-diff__head">
                      <span className="ui-diff__tool" aria-hidden="true">
                        <img src="/assets/icons/slack.svg" alt="" />
                      </span>
                      <span className="ui-diff__repo">Slack</span>
                      <i className="ui-diff__slash" aria-hidden="true">/</i>
                      <span className="ui-diff__path"><b>#client-launch</b></span>
                    </div>
                    <div className="ui-diff__lines">
                      <div className="ui-diff__ln is-del">
                        <i>1</i><i />
                        <span className="ui-diff__code">Can u send deck asap need for client call</span>
                      </div>
                      <div className="ui-diff__ln is-add">
                        <i /><i>1</i>
                        <span className="ui-diff__code">Could you share the deck before the client call?</span>
                      </div>
                      <div className="ui-diff__thread">
                        <div className="ui-diff__by">
                          <span className="ui-avatar" data-tone="1">VV</span>
                          <span className="ui-diff__name">Formal tone</span>
                          <span className="ui-spacer" />
                          <button
                            type="button"
                            className="ui-btn ui-btn--sm"
                            onClick={() => setDiffApplied((v) => !v)}
                          >
                            {diffApplied ? "Replaced ✓" : "Replace"}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </article>

              <article className="vv-feat-item">
                <h3>Search cited sources without new tabs</h3>
                <p>Press 4 inside the card to pull live Wikipedia summaries and clickable references.</p>
                <div className="vv-feat-visual">
                  <div className="ui ui-panel ui-search" data-ui="search">
                    <div className="ui-search__field">
                      <svg className="ui-icon" viewBox="0 0 16 16" aria-hidden="true">
                        <circle cx="7" cy="7" r="4.5" />
                        <path d="m10.5 10.5 3 3" />
                      </svg>
                      <span className="ui-search__q"><span>spaced repetition</span><i className="ui-search__caret" /></span>
                      <kbd className="ui-search__kbd">4</kbd>
                    </div>
                    <ul className="ui-search__list">
                      <li className="ui-search__row is-sel">
                        <span className="ui-search__ico"><b>[1]</b></span>
                        <span className="ui-search__t"><b>Spaced repetition</b> — spacing effect &amp; recall</span>
                        <span className="ui-search__m">Wikipedia</span>
                      </li>
                      <li className="ui-search__row">
                        <span className="ui-search__ico"><b>[2]</b></span>
                        <span className="ui-search__t"><b>Forgetting curve</b> — Ebbinghaus retention</span>
                        <span className="ui-search__m">Wikipedia</span>
                      </li>
                      <li className="ui-search__row">
                        <span className="ui-search__ico"><b>[3]</b></span>
                        <span className="ui-search__t"><b>Active recall</b> — retrieval testing effect</span>
                        <span className="ui-search__m">Wikipedia</span>
                      </li>
                    </ul>
                  </div>
                </div>
              </article>

              <article className="vv-feat-item">
                <h3>Control every site, shortcut, and window</h3>
                <p>Dock right, pin open while reading, pause on specific domains, or export saved phrases.</p>
                <div className="vv-feat-visual">
                  <div className="ui ui-panel ui-toggles" data-ui="toggles">
                    <div className="ui-head">
                      <Logo size={15} id="tgLogo" />
                      <div className="ui-title">Preferences</div>
                      <span className="ui-spacer" />
                      <div className="ui-meta">{activeToggleCount} of {toggles.length} on</div>
                    </div>
                    <ul className="ui-toggles__list">
                      {toggles.map((item) => (
                        <li key={item.id} className="ui-tg">
                          <span className="ui-tg__text">
                            <span className="ui-tg__label">{item.label}</span>
                          </span>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={item.on}
                            aria-label={item.label}
                            className={`ui-switch ${item.on ? "is-on" : ""}`}
                            onClick={() => toggleSetting(item.id)}
                          >
                            <i />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* SCREEN 4: Dark Band — Photo Snip Viewfinder Showcase */}
        <section className="vv-band ground-inverse" id="everywhere" aria-labelledby="everywhere-h">
          <PhotoSnipShowcase />
        </section>

        {/* SCREEN 5: Pricing (open hairline columns, clean horizontal billing switch) */}
        <section className="vv-band ground-surface" id="pricing" aria-labelledby="pricing-h">
          <div className="wrap">
            <div className="vv-pricing-head">
              <div>
                <h2 id="pricing-h">
                  Plans and daily limits.{" "}
                  <span className="muted">Start free across Web and Chrome.</span>
                </h2>
              </div>
              <div className="tabs" role="tablist" aria-label="Billing cycle">
                <button
                  type="button"
                  role="tab"
                  className="tab"
                  aria-selected={cycle === "monthly"}
                  onClick={() => setCycle("monthly")}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  role="tab"
                  className="tab"
                  aria-selected={cycle === "yearly"}
                  onClick={() => setCycle("yearly")}
                >
                  Yearly (save 35%)
                </button>
              </div>
            </div>

            <div className="grid vv-pricing-open">
              {planList.map((p) => {
                const price = cycle === "yearly" ? p.yearly : p.monthly;
                const featured = p.id === "pro";
                return (
                  <article key={p.id} className={`plan vv-plan-col span-4 ${featured ? "is-featured" : ""}`}>
                    <div className="plan__name">
                      <span>{p.name}</span>
                      {featured && <span className="plan__badge">Most popular</span>}
                    </div>
                    <div className="plan__price">
                      <span>${price}</span>
                      <small>/month{cycle === "yearly" && price > 0 ? ", billed yearly" : ""}</small>
                    </div>
                    <p className="plan__for">
                      {p.id === "free"
                        ? "For daily reading, quick translations, and testing Photo OCR."
                        : p.id === "pro"
                        ? "For bilingual work, full grammar notes, tone rewrites, and Anki export."
                        : "For heavy research, long documents, and priority speed."}
                    </p>
                    {p.id === "free" ? (
                      <Link className="plan__btn" to={primaryTo}>
                        {primaryLabel}
                      </Link>
                    ) : (
                      <button
                        type="button"
                        className={`plan__btn ${featured ? "plan__btn--primary" : ""}`}
                        onClick={() => setSelectedPlan(p)}
                      >
                        Choose {p.name}
                      </button>
                    )}
                    <ul className="plan__list">
                      {p.features.map((f) => (
                        <li key={f}>{f}</li>
                      ))}
                    </ul>
                  </article>
                );
              })}
            </div>

            {selectedPlan && (
              <div className="vv-license-bar" role="status">
                <div>
                  <strong>{selectedPlan.name} activation key:</strong>{" "}
                  <code>{selectedPlan.license || "VERVIN-PRO-2026"}</code>{" "}
                  <span className="muted">Paste inside Web App → Plans &amp; License or Extension Settings.</span>
                </div>
                <div className="vv-license-actions">
                  <button
                    type="button"
                    className="btn btn--secondary"
                    onClick={() => copyKey(selectedPlan.license || "VERVIN-PRO-2026")}
                  >
                    Copy key
                  </button>
                  <Link className="btn btn--primary" to={primaryTo}>Open Web App</Link>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* SCREEN 6: Chrome Install + Open FAQ */}
        <section className="vv-band ground-base" id="install" aria-labelledby="install-h">
          <div className="wrap grid">
            <div className="span-5 stack-6">
              <div className="section-head" style={{ marginBottom: 0 }}>
                <h2 id="install-h">Install in Chrome in 30 seconds</h2>
                <p>Works on Chrome, Arc, Brave, and Edge — or open the Web App directly in any browser.</p>
              </div>
              <ul className="rows">
                <li>
                  <span className="rows__name">Open extensions</span>
                  <span className="rows__value mono">01</span>
                  <p>Go to <code>chrome://extensions</code> and turn on Developer mode in the top right.</p>
                </li>
                <li>
                  <span className="rows__name">Load unpacked folder</span>
                  <span className="rows__value mono">02</span>
                  <p>Click <strong>Load unpacked</strong> and choose the <code>extension/</code> folder from the Vervin zip.</p>
                </li>
                <li>
                  <span className="rows__name">Highlight or snip</span>
                  <span className="rows__value mono">03</span>
                  <p>Select any text on a webpage or press <code>Alt+Shift+S</code> to translate text inside a photo.</p>
                </li>
              </ul>
              <div className="btn-row">
                <Link className="btn btn--primary" to={primaryTo}>
                  {primaryLabel}
                  {ARROW_SVG}
                </Link>
                <Link className="btn btn--secondary" to="/auth">
                  Sign in to Web App
                </Link>
              </div>
            </div>

            <div className="span-6 start-7" id="faq">
              <div className="section-head" style={{ marginBottom: "28px" }}>
                <h2>Common questions</h2>
              </div>
              <div className="faq">
                <div className="faq__item">
                  <h3>Does Vervin read the pages I visit in the background?</h3>
                  <p>No. Vervin only sends the exact text you highlight or the screenshot region you drag to snip. The extension requests three minimal permissions: storage, contextMenus, and activeTab.</p>
                </div>
                <div className="faq__item">
                  <h3>How does Photo Snip work on PDFs and images?</h3>
                  <p>Press Alt+Shift+S to drag over any slide, chart, or menu photo—or hold Shift to snap to an image—then pick Translate, Explain, Copy OCR, or Ask.</p>
                </div>
                <div className="faq__item">
                  <h3>Can I export saved vocabulary to Anki?</h3>
                  <p>Yes. Every phrase you save in the floating card or Web App lands in your searchable phrasebook and exports cleanly as an Anki-ready CSV file.</p>
                </div>
                <div className="faq__item">
                  <h3>Do I need to enter my own API key?</h3>
                  <p>No. Vervin works out of the box with a clean account sign-in and 30 free daily lookups across both the Web App and Chrome Extension.</p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Closing Footer */}
      <footer className="footer closing footer--dark ground-inverse vv-closing" id="contact" aria-labelledby="close-h">
        <div className="wrap">
          <div className="closing__cta close--type">
            <div className="section-head">
              <h2 id="close-h">Read and write in any language.</h2>
              <p>30 free lookups every day across the Web App and Chrome Extension.</p>
            </div>
            <Link className="btn btn--primary btn--xl btn--wide" to={primaryTo}>
              <span>{primaryLabel}</span>
              {ARROW_SVG}
            </Link>
          </div>

          <div className="closing__links">
            <div className="grid">
              <div className="span-4 stack-4">
                <Link className="nav__logo" to="/">
                  <Logo size={24} id="footLogoGrad" />
                  <span>Vervin</span>
                </Link>
                <p className="footer__lede">Translator, grammar explainer, photo OCR, and cited search in one calm window.</p>
              </div>
              <div className="span-2 start-7 footer__col">
                <h3>Product</h3>
                <ul>
                  <li><a href="#demo">Walkthrough</a></li>
                  <li><a href="#features">Features</a></li>
                  <li><a href="#everywhere">Photo Snip</a></li>
                  <li><a href="#pricing">Pricing</a></li>
                </ul>
              </div>
              <div className="span-2 footer__col">
                <h3>Extension</h3>
                <ul>
                  <li><a href="#install">Chrome install</a></li>
                  <li><Link to="/app">Web App</Link></li>
                  <li><a href="#faq">Questions</a></li>
                </ul>
              </div>
              <div className="span-2 footer__col">
                <h3>Legal</h3>
                <ul>
                  <li><Link to="/privacy">Privacy</Link></li>
                  <li><Link to="/terms">Terms</Link></li>
                  <li><Link to="/auth">Sign in</Link></li>
                </ul>
              </div>
            </div>
            <div className="footer__legal">
              <span>&copy; 2026 Vervin</span>
              <span>PBKDF2-SHA256 &amp; Signed JWT · Strict Manifest V3 CSP</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
