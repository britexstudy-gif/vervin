import { useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, BookOpen, Briefcase, Check, FlaskConical, Lock, ShieldCheck, Sparkles } from "lucide-react";
import { Logo } from "../components/Logo";
import { BlurText } from "../components/reactbits/BlurText";
import { CountUp } from "../components/reactbits/CountUp";
import { Magnet } from "../components/reactbits/Magnet";
import { SpotlightCard } from "../components/reactbits/SpotlightCard";
import { PLANS, useApp } from "../context/AppContext";
import type { PlanSpec } from "../types";

type FrameScenario = "idiom" | "rewrite" | "snip" | "search";
type HeroTone = "Natural" | "Formal" | "Concise";

const SPRING = { type: "spring" as const, stiffness: 420, damping: 34 };

const FRAME_SCENARIOS: Record<
  FrameScenario,
  {
    tab: string;
    site: string;
    before: string;
    highlight: string;
    after: string;
    lang: string;
    ms: string;
    tones: Record<HeroTone, string>;
    noteTerm: string;
    noteBody: string;
  }
> = {
  idiom: {
    tab: "Japanese Idiom",
    site: "NOTION · READING NOTES",
    before: "During the tea ceremony lecture, the host repeated: ",
    highlight: "「一期一会を大切にして、今日の出会いに感謝しましょう。」",
    after: " — a phrase you hear across Japanese literature.",
    lang: "Japanese → English",
    ms: "180 ms",
    tones: {
      Natural: "Let's treasure every once-in-a-lifetime encounter and be grateful for today's meeting.",
      Formal: "Let us cherish each unrepeatable encounter and express gratitude for meeting today.",
      Concise: "Treasure every unique encounter and appreciate today's meeting.",
    },
    noteTerm: "一期一会 (ichigo ichie)",
    noteBody: "Four-character idiom meaning one lifetime, one meeting — each encounter happens only once.",
  },
  rewrite: {
    tab: "Gmail Rewrite",
    site: "GMAIL · COMPOSER",
    before: "Hi team, quick update on the release: ",
    highlight: "We was gonna shipped the update yesterday but the api keep throwing weird timeout errors.",
    after: " Let me know if you want to review the logs.",
    lang: "Inline Rewrite",
    ms: "160 ms",
    tones: {
      Natural: "We planned to ship the update yesterday, but the API kept throwing unexpected timeout errors.",
      Formal: "Yesterday's scheduled release was delayed due to recurring API timeout errors.",
      Concise: "Yesterday's release slipped due to unexpected API timeouts.",
    },
    noteTerm: "3 fixes · 1-click Replace",
    noteBody: "Fixed past tense ('planned to ship'), verb agreement ('kept'), and capitalized 'API'.",
  },
  snip: {
    tab: "Photo Snip OCR",
    site: "PDF / IMAGE · ALT+SHIFT+S",
    before: "Snipped region (312 × 94 px) from an unselectable café menu image: ",
    highlight: "抹茶ラテ（ホット・アイス）¥680 · 黒蜜きな粉トースト ¥820",
    after: " · ※ 税込価格",
    lang: "Photo OCR",
    ms: "290 ms",
    tones: {
      Natural: "Matcha Latte (Hot / Iced) ¥680 · Brown Sugar Kinako Toast ¥820 · Tax included.",
      Formal: "House Specials: Matcha Latte (¥680) and Brown Sugar Kinako Toast (¥820), tax inclusive.",
      Concise: "Matcha Latte ¥680 · Kinako Toast ¥820 (tax incl.)",
    },
    noteTerm: "税込価格 (zeikomi kakaku)",
    noteBody: "Tax-included pricing extracted directly from the photo without manual typing.",
  },
  search: {
    tab: "Cited Search",
    site: "ARXIV · RESEARCH PAPER",
    before: "Long-term vocabulary retention improves sharply when students schedule reviews via ",
    highlight: "spaced repetition",
    after: " rather than massed cramming.",
    lang: "Cited Search",
    ms: "340 ms",
    tones: {
      Natural: "Spaced repetition schedules reviews at widening intervals right before forgetting, improving long-term recall with less study time [1].",
      Formal: "Spaced repetition is an evidence-based learning technique using expanding review intervals to exploit the psychological spacing effect [1].",
      Concise: "Reviewing material at expanding intervals beats cramming for long-term memory [1].",
    },
    noteTerm: "[1] Spaced repetition — Wikipedia",
    noteBody: "en.wikipedia.org/wiki/Spaced_repetition · Opens directly inside the same floating card.",
  },
};

const RAIL_ITEMS = [
  {
    num: "01",
    title: "Translate passages and unpack idioms",
    desc: "Natural translations across 14 languages with pronunciation and plain grammar notes.",
    tag: "Translate & Explain",
    del: "Literal: Beat the iron while it is warm.",
    add: "Strike while the iron is hot — act immediately while conditions favor you.",
    footLeft: "French → English · Idiomatic",
    footRight: "Alt + L",
  },
  {
    num: "02",
    title: "Rewrite emails and replace in place",
    desc: "Switch between Natural, Concise, Formal, and Casual tones inside Gmail, Slack, or Docs.",
    tag: "Rewrite Studio",
    del: "We was gonna shipped the update yesterday but api keep timing out.",
    add: "We planned to ship the update yesterday, but the API kept timing out.",
    footLeft: "Grammar + tone fixed",
    footRight: "1-click Replace",
  },
  {
    num: "03",
    title: "Snip text locked inside images and PDFs",
    desc: "Drag over any slide, chart, or screenshot — hold Shift to snap onto an image.",
    tag: "Photo Snip OCR",
    del: "Unselectable text inside scanned PDF or Japanese menu photo",
    add: "Today's Special: Matcha Latte ¥680 · Brown Sugar Kinako Toast ¥820 (tax incl.)",
    footLeft: "Translate · Explain · Copy OCR · Ask",
    footRight: "Alt + Shift + S",
  },
  {
    num: "04",
    title: "Search cited sources without leaving your tab",
    desc: "Highlight an unfamiliar term or claim to pull live Wikipedia summaries and links.",
    tag: "Cited Web Search",
    del: "Opening 5 new browser tabs to verify one concept",
    add: "Spaced repetition schedules reviews at widening intervals right before forgetting [1].",
    footLeft: "Clickable [1] [2] citations",
    footRight: "Press 4 in card",
  },
  {
    num: "05",
    title: "Save idioms and export Anki CSV",
    desc: "Every saved translation lands in a searchable phrasebook ready for Anki or Excel.",
    tag: "Phrasebook & Export",
    del: "Translations lost the moment you close the tab",
    add: "vervin-phrasebook.csv · Source, Translation, Language, Date — ready to import.",
    footLeft: "Synced across Web & Chrome",
    footRight: "⌘K → Export CSV",
  },
];

export function LandingPage() {
  const { session } = useApp();
  const [scenario, setScenario] = useState<FrameScenario>("idiom");
  const [tone, setTone] = useState<HeroTone>("Natural");
  const [railIdx, setRailIdx] = useState(0);
  const [cycle, setCycle] = useState<"monthly" | "yearly">("monthly");
  const [checkoutPlan, setCheckoutPlan] = useState<PlanSpec | null>(null);
  const [issuedKey, setIssuedKey] = useState<string | null>(null);

  const activeFrame = FRAME_SCENARIOS[scenario];
  const activeRail = RAIL_ITEMS[railIdx];
  const planList = [PLANS.free, PLANS.pro, PLANS.power];
  const primaryTo = session ? "/app" : "/auth?mode=signup";
  const primaryLabel = session ? "Open Web App" : "Create free account";

  return (
    <div>
      {/* Linear Translucent Nav */}
      <header className="ln-nav">
        <div className="container nav-inner">
          <Link to="/" className="brand">
            <Logo size={24} id="navLogoGrad" />
            <span className="wordmark">Vervin</span>
          </Link>

          <nav className="nav-links" aria-label="Primary">
            <a href="#workspaces">Workspaces</a>
            <a href="#audiences">Who uses Vervin</a>
            <a href="#install">Chrome Extension</a>
            <a href="#pricing">Pricing</a>
          </nav>

          <div className="nav-right">
            {!session && <Link to="/auth" className="ghost-btn">Sign in</Link>}
            <Link to={primaryTo} className="btn btn-light btn-sm">{primaryLabel}</Link>
          </div>
        </div>
      </header>

      <main>
        {/* Linear Left-Aligned Hero + Full-Width Interactive App-Frame */}
        <section className="ln-hero">
          <div className="container">
            <div className="ln-hero-copy">
              <div className="ln-kicker">
                <span className="ln-dot" />
                <span>Web App &amp; Chrome Extension · 30 free lookups a day</span>
              </div>

              <h1>
                <BlurText
                  text="Translator, explainer, and photo OCR for bilingual readers."
                  accentWords={["photo", "OCR"]}
                />
              </h1>

              <p className="ln-lead">
                Translate idioms, unpack grammar, rewrite emails in place, search cited sources, and snip text inside images—without switching between five browser tabs.
              </p>

              <div className="ln-cta-row">
                <Magnet>
                  <Link to={primaryTo} className="btn btn-purple btn-lg">
                    <span>{primaryLabel}</span>
                    <ArrowRight size={15} />
                  </Link>
                </Magnet>
                <a href="#install" className="btn btn-dark-ghost btn-lg">Install Chrome extension</a>
              </div>

              <div className="ln-metrics">
                <div className="ln-metric"><strong><CountUp to={180} prefix="~" suffix="ms" /></strong><span>Median lookup</span></div>
                <div className="ln-metric"><strong><CountUp to={30} suffix="/day" /></strong><span>Free Starter tier</span></div>
                <div className="ln-metric"><strong><CountUp to={14} /></strong><span>Target languages</span></div>
                <div className="ln-metric"><strong><CountUp to={8} /></strong><span>UI locales + RTL</span></div>
              </div>
            </div>

            {/* Linear Interactive Workspace Showcase Frame */}
            <motion.div
              className="ln-stage-wrap"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="ln-stage-bar">
                <div className="ln-dots" aria-hidden="true"><span /><span /><span /></div>
                <div className="ln-tabs" role="tablist" aria-label="Interactive scenarios">
                  {(Object.keys(FRAME_SCENARIOS) as FrameScenario[]).map((k) => (
                    <button
                      key={k}
                      type="button"
                      role="tab"
                      aria-selected={scenario === k}
                      className={`ln-tab ${scenario === k ? "active" : ""}`}
                      onClick={() => setScenario(k)}
                    >
                      {scenario === k && (
                        <motion.span layoutId="heroTab" className="ln-tab-pill" transition={SPRING} />
                      )}
                      {FRAME_SCENARIOS[k].tab}
                    </button>
                  ))}
                </div>
                <span className="mono">{activeFrame.ms}</span>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={scenario}
                  className="ln-stage-grid"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2 }}
                >
                  <div className="ln-stage-doc">
                    <div className="ln-doc-tag">{activeFrame.site}</div>
                    <p className="ln-doc-body">
                      {activeFrame.before}
                      <span className="ln-hl">{activeFrame.highlight}</span>
                      {activeFrame.after}
                    </p>
                    <div className="ln-doc-keys">
                      <kbd>Alt + L</kbd>
                      <kbd>Alt + Shift + S</kbd>
                      <kbd>⌘K in Web App</kbd>
                    </div>
                  </div>

                  <div className="ln-stage-card-pane">
                    <div className="ln-float-card">
                      <div className="ln-fc-head">
                        <span className="ln-fc-brand">
                          <Logo size={16} id="fvcGrad" />
                          Vervin
                        </span>
                        <span className="lang-pill">{activeFrame.lang}</span>
                      </div>
                      <div className="ln-fc-main">{activeFrame.tones[tone]}</div>
                      <div className="ln-fc-note">
                        <strong>{activeFrame.noteTerm}</strong> — {activeFrame.noteBody}
                      </div>
                      <div className="ln-fc-tones">
                        {(["Natural", "Formal", "Concise"] as HeroTone[]).map((t) => (
                          <button
                            key={t}
                            type="button"
                            className={`ln-tone-btn ${tone === t ? "active" : ""}`}
                            onClick={() => setTone(t)}
                          >
                            {t}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </motion.div>
          </div>
        </section>

        {/* Section 2: Interactive Numbered Feature Rail (All Linear Dark) */}
        <section className="ln-section" id="workspaces">
          <div className="container">
            <div className="ln-head">
              <div className="ln-eyebrow">Workspaces</div>
              <h2>Five tools in one quiet floating card</h2>
              <p>Select any workflow to inspect how Vervin works across both the Web App and Chrome Extension.</p>
            </div>

            <div className="ln-rail-grid">
              <div className="ln-rail" role="tablist" aria-label="Vervin capabilities">
                {RAIL_ITEMS.map((item, idx) => (
                  <button
                    key={item.num}
                    type="button"
                    role="tab"
                    aria-selected={railIdx === idx}
                    className={`ln-rail-item ${railIdx === idx ? "active" : ""}`}
                    onClick={() => setRailIdx(idx)}
                  >
                    {railIdx === idx && (
                      <motion.span layoutId="railIndicator" className="ln-rail-bar" transition={SPRING} />
                    )}
                    <span className="ln-rail-num">{item.num}</span>
                    <div>
                      <h3>{item.title}</h3>
                      <p>{item.desc}</p>
                    </div>
                  </button>
                ))}
              </div>

              <div className="ln-rail-preview">
                <div className="ln-eyebrow" style={{ marginBottom: 0 }}>
                  {activeRail.num} · {activeRail.tag}
                </div>
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeRail.num}
                    className="ln-rp-box"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.18 }}
                  >
                    <div className="ln-rp-del">{activeRail.del}</div>
                    <div className="ln-rp-add">{activeRail.add}</div>
                  </motion.div>
                </AnimatePresence>
                <div className="ln-rp-foot">
                  <span>{activeRail.footLeft}</span>
                  <kbd>{activeRail.footRight}</kbd>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: Founder Positioning — Audiences & Comparison Matrix */}
        <section className="ln-section" id="audiences">
          <div className="container">
            <div className="ln-head">
              <div className="ln-eyebrow">Who uses Vervin</div>
              <h2>Built for bilingual work, study, and research</h2>
              <p>Why international teams, students, and analysts switch from single-purpose translators.</p>
            </div>

            <div className="ln-grid-3">
              <SpotlightCard className="ln-card">
                <div className="ln-card-ico"><Briefcase size={16} /></div>
                <h3>Remote teams &amp; bilingual workers</h3>
                <p>Rewrite rough emails in Gmail or Slack and click Replace in place without copy-pasting across tabs.</p>
              </SpotlightCard>
              <SpotlightCard className="ln-card">
                <div className="ln-card-ico"><BookOpen size={16} /></div>
                <h3>Students &amp; language learners</h3>
                <p>Snip Japanese, French, or German slides and PDFs, unpack idioms, and export saved phrases to Anki CSV.</p>
              </SpotlightCard>
              <SpotlightCard className="ln-card">
                <div className="ln-card-ico"><FlaskConical size={16} /></div>
                <h3>Researchers &amp; analysts</h3>
                <p>Verify technical terms and claims with cited Wikipedia summaries right next to the paragraph.</p>
              </SpotlightCard>
            </div>

            <div className="ln-matrix">
              <div className="ln-m-row ln-m-head">
                <span>Workflow</span><span>Google Translate / DeepL</span><span>Vervin</span>
              </div>
              <div className="ln-m-row">
                <strong>Idiom &amp; grammar context</strong>
                <span className="muted">Literal translation only</span>
                <span className="ln-m-yes">Natural translation plus plain nuance notes</span>
              </div>
              <div className="ln-m-row">
                <strong>Text inside images &amp; PDFs</strong>
                <span className="muted">Not selectable</span>
                <span className="ln-m-yes">Photo Snip (Alt+Shift+S) with instant OCR</span>
              </div>
              <div className="ln-m-row">
                <strong>Polishing emails &amp; drafts</strong>
                <span className="muted">Copy-paste across tabs</span>
                <span className="ln-m-yes">4 tone rewrites with 1-click Replace in place</span>
              </div>
              <div className="ln-m-row">
                <strong>Reviewing vocabulary later</strong>
                <span className="muted">Lost when tab closes</span>
                <span className="ln-m-yes">Searchable phrasebook + Anki CSV export</span>
              </div>
            </div>
          </div>
        </section>

        {/* Section 4: Install Chrome Extension */}
        <section className="ln-section" id="install">
          <div className="container">
            <div className="ln-head">
              <div className="ln-eyebrow">Chrome Extension</div>
              <h2>Install in Chrome in 30 seconds</h2>
              <p>Works across Chrome, Arc, Brave, and Edge — or sign into the Web App on any device.</p>
            </div>
            <div className="ln-grid-3">
              <SpotlightCard className="ln-card">
                <span className="ln-rail-num">01</span>
                <h3>Open extensions page</h3>
                <p>Visit <code>chrome://extensions</code> and switch <strong>Developer mode</strong> on in the top right.</p>
              </SpotlightCard>
              <SpotlightCard className="ln-card">
                <span className="ln-rail-num">02</span>
                <h3>Load extension folder</h3>
                <p>Click <strong>Load unpacked</strong> and select the <code>extension/</code> folder.</p>
              </SpotlightCard>
              <SpotlightCard className="ln-card">
                <span className="ln-rail-num">03</span>
                <h3>Highlight or snip</h3>
                <p>Highlight any sentence on the web or press <kbd>Alt+Shift+S</kbd> to snip an image.</p>
              </SpotlightCard>
            </div>
          </div>
        </section>

        {/* Section 5: Pricing & Security */}
        <section className="ln-section" id="pricing">
          <div className="container">
            <div className="ln-head-split">
              <div className="ln-head" style={{ marginBottom: 0 }}>
                <div className="ln-eyebrow">Pricing</div>
                <h2>Plans and daily limits</h2>
                <p>Start free with 30 lookups every day across Web &amp; Chrome. Upgrade when you hit the daily cap.</p>
              </div>
              <div className="ln-seg">
                <button type="button" className={`ln-seg-btn ${cycle === "monthly" ? "active" : ""}`} onClick={() => setCycle("monthly")}>
                  {cycle === "monthly" && <motion.span layoutId="billingPill" className="ln-seg-pill" transition={SPRING} />}
                  Monthly
                </button>
                <button type="button" className={`ln-seg-btn ${cycle === "yearly" ? "active" : ""}`} onClick={() => setCycle("yearly")}>
                  {cycle === "yearly" && <motion.span layoutId="billingPill" className="ln-seg-pill" transition={SPRING} />}
                  Yearly <span className="save-chip">Save 35%</span>
                </button>
              </div>
            </div>

            <div className="ln-grid-3">
              {planList.map((p) => {
                const price = cycle === "yearly" ? p.yearly : p.monthly;
                return (
                  <SpotlightCard key={p.id} className={`ln-price-card ${p.id === "pro" ? "featured" : ""}`}>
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
                      <Link to="/auth?mode=signup" className="btn btn-dark-ghost full">Create free account</Link>
                    ) : (
                      <button
                        type="button"
                        className={`btn ${p.id === "pro" ? "btn-purple" : "btn-dark-ghost"} full`}
                        onClick={() => { setCheckoutPlan(p); setIssuedKey(null); }}
                      >
                        Choose {p.name}
                      </button>
                    )}
                  </SpotlightCard>
                );
              })}
            </div>

            <div className="security-strip">
              <div className="sec-item">
                <Lock size={16} className="sec-item-ico" />
                <div>
                  <strong>PBKDF2-SHA256 &amp; Signed JWT</strong>
                  <span>Salted 100k-iteration password hashing with signed session tokens.</span>
                </div>
              </div>
              <div className="sec-item">
                <ShieldCheck size={16} className="sec-item-ico" />
                <div>
                  <strong>Strict Manifest V3 CSP</strong>
                  <span>Enforces script-src 'self', checks sender.id, and uses 3 minimal permissions.</span>
                </div>
              </div>
              <div className="sec-item">
                <Sparkles size={16} className="sec-item-ico" />
                <div>
                  <strong>Explicit Selection Only</strong>
                  <span>Processes only text you highlight or regions you snip — zero page tracking.</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="ln-footer">
        <div className="container footer-inner">
          <div className="brand-sm">
            <Logo size={20} id="footLogoGrad" />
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
