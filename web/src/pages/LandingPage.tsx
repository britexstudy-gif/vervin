import { useState } from "react";
import { Link } from "react-router-dom";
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
      {/* Obsidian Glass Nav */}
      <header className="landing-nav">
        <div className="container nav-inner">
          <Link to="/" className="brand">
            <Logo size={26} id="navLogoGrad" />
            <span className="wordmark">Vervin</span>
          </Link>

          <nav className="nav-links" aria-label="Primary">
            <a href="#workspaces">Workspaces</a>
            <a href="#audiences">Who it's for</a>
            <a href="#install">Chrome Extension</a>
            <a href="#pricing">Pricing</a>
          </nav>

          <div className="nav-right">
            {!session && <Link to="/auth" className="nav-link-dark">Sign in</Link>}
            <Link to={primaryTo} className="btn btn-purple btn-sm">{primaryLabel}</Link>
          </div>
        </div>
      </header>

      <main>
        {/* Monumental Obsidian Hero + Full-Width Interactive App-Frame */}
        <section className="obsidian-hero">
          <div className="obsidian-grid" aria-hidden="true" />
          <div className="container">
            <div className="hero-center">
              <div className="hero-pill-badge">
                <span className="pulse-dot" />
                <span>Web App &amp; Chrome Extension · 30 free lookups a day</span>
              </div>

              <h1>
                <BlurText
                  text="Translator, explainer, and photo OCR for bilingual readers."
                  accentWords={["photo", "OCR"]}
                />
              </h1>

              <p className="hero-sub">
                Translate idioms, unpack grammar, rewrite emails in place, search cited sources, and snip text inside images—without switching between five browser tabs.
              </p>

              <div className="hero-actions">
                <Magnet>
                  <Link to={primaryTo} className="btn btn-purple btn-lg">
                    <span>{primaryLabel}</span>
                    <ArrowRight size={15} />
                  </Link>
                </Magnet>
                <a href="#install" className="btn btn-dark-ghost btn-lg">Install Chrome extension</a>
              </div>

              <div className="hero-stat-bar">
                <span className="hero-stat"><strong><CountUp to={180} prefix="~" suffix="ms" /></strong> median lookup</span>
                <span className="hero-stat"><strong><CountUp to={30} suffix="/day" /></strong> free tier</span>
                <span className="hero-stat"><strong><CountUp to={14} /></strong> target languages</span>
                <span className="hero-stat"><strong><CountUp to={8} /></strong> UI locales</span>
              </div>
            </div>

            {/* Interactive Full-Width App-Frame Showcase */}
            <div className="hero-app-frame">
              <div className="frame-chrome">
                <div className="chrome-dots" aria-hidden="true"><span /><span /><span /></div>
                <div className="chrome-tabs" role="tablist" aria-label="Interactive scenarios">
                  {(Object.keys(FRAME_SCENARIOS) as FrameScenario[]).map((k) => (
                    <button
                      key={k}
                      type="button"
                      role="tab"
                      aria-selected={scenario === k}
                      className={`chrome-tab ${scenario === k ? "active" : ""}`}
                      onClick={() => setScenario(k)}
                    >
                      {FRAME_SCENARIOS[k].tab}
                    </button>
                  ))}
                </div>
                <span className="chrome-badge">{activeFrame.ms}</span>
              </div>

              <div className="frame-body">
                <div className="frame-page">
                  <div className="frame-page-meta">{activeFrame.site}</div>
                  <p className="frame-page-text">
                    {activeFrame.before}
                    <span className="frame-highlight">{activeFrame.highlight}</span>
                    {activeFrame.after}
                  </p>
                  <div className="frame-pill-row">
                    <span className="frame-pill-chip">Alt + L</span>
                    <span className="frame-pill-chip">Alt + Shift + S</span>
                    <span className="frame-pill-chip">⌘K in Web App</span>
                  </div>
                </div>

                <div className="frame-card-wrap">
                  <div className="frame-vervin-card">
                    <div className="fvc-head">
                      <span className="fvc-brand">
                        <Logo size={16} id="fvcGrad" />
                        Vervin
                      </span>
                      <span className="fvc-lang">{activeFrame.lang}</span>
                    </div>
                    <div className="fvc-main">{activeFrame.tones[tone]}</div>
                    <div className="fvc-note">
                      <strong>{activeFrame.noteTerm}</strong> — {activeFrame.noteBody}
                    </div>
                    <div className="fvc-tones">
                      {(["Natural", "Formal", "Concise"] as HeroTone[]).map((t) => (
                        <button
                          key={t}
                          type="button"
                          className={`fvc-tone ${tone === t ? "active" : ""}`}
                          onClick={() => setTone(t)}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Crisp White Swiss Studio: Interactive Numbered Feature Rail */}
        <section className="studio-section" id="workspaces">
          <div className="container">
            <div className="sec-head">
              <div className="eyebrow">Workspaces</div>
              <h2>Five tools in one quiet floating card</h2>
              <p>Click any workflow below to inspect how Vervin works across both the Web App and Chrome Extension.</p>
            </div>

            <div className="feature-rail-grid">
              <div className="rail-list" role="tablist" aria-label="Vervin capabilities">
                {RAIL_ITEMS.map((item, idx) => (
                  <button
                    key={item.num}
                    type="button"
                    role="tab"
                    aria-selected={railIdx === idx}
                    className={`rail-btn ${railIdx === idx ? "active" : ""}`}
                    onClick={() => setRailIdx(idx)}
                  >
                    <span className="rail-num">{item.num}</span>
                    <div>
                      <h3>{item.title}</h3>
                      <p>{item.desc}</p>
                    </div>
                  </button>
                ))}
              </div>

              <div className="rail-stage">
                <div>
                  <div className="rail-stage-tag">{activeRail.num} · {activeRail.tag}</div>
                </div>
                <div className="rail-stage-box">
                  <div className="rail-stage-del">{activeRail.del}</div>
                  <div className="rail-stage-add">{activeRail.add}</div>
                </div>
                <div className="rail-stage-foot">
                  <span>{activeRail.footLeft}</span>
                  <kbd>{activeRail.footRight}</kbd>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Founder Positioning: Audiences & Comparison Matrix */}
        <section className="studio-section-alt" id="audiences">
          <div className="container">
            <div className="sec-head">
              <div className="eyebrow">Who uses Vervin</div>
              <h2>Built for bilingual work, study, and research</h2>
              <p>Why international teams, students, and analysts switch from single-purpose translators.</p>
            </div>

            <div className="cards-3">
              <SpotlightCard className="studio-card">
                <div className="studio-ico"><Briefcase size={17} /></div>
                <h3>Remote teams &amp; bilingual workers</h3>
                <p>Rewrite rough emails in Gmail or Slack and click Replace in place without copy-pasting across tabs.</p>
              </SpotlightCard>
              <SpotlightCard className="studio-card">
                <div className="studio-ico"><BookOpen size={17} /></div>
                <h3>Students &amp; language learners</h3>
                <p>Snip Japanese, French, or German slides and PDFs, unpack idioms, and export saved phrases to Anki CSV.</p>
              </SpotlightCard>
              <SpotlightCard className="studio-card">
                <div className="studio-ico"><FlaskConical size={17} /></div>
                <h3>Researchers &amp; analysts</h3>
                <p>Verify technical terms and claims with cited Wikipedia summaries right next to the paragraph.</p>
              </SpotlightCard>
            </div>

            <div className="cmp-table">
              <div className="cmp-row cmp-head">
                <span>Workflow</span><span>Google Translate / DeepL</span><span>Vervin</span>
              </div>
              <div className="cmp-row">
                <strong>Idiom &amp; grammar context</strong>
                <span className="muted">Literal translation only</span>
                <span className="cmp-yes">Natural translation plus plain nuance notes</span>
              </div>
              <div className="cmp-row">
                <strong>Text inside images &amp; PDFs</strong>
                <span className="muted">Not selectable</span>
                <span className="cmp-yes">Photo Snip (Alt+Shift+S) with instant OCR</span>
              </div>
              <div className="cmp-row">
                <strong>Polishing emails &amp; drafts</strong>
                <span className="muted">Copy-paste across tabs</span>
                <span className="cmp-yes">4 tone rewrites with 1-click Replace in place</span>
              </div>
              <div className="cmp-row">
                <strong>Reviewing vocabulary later</strong>
                <span className="muted">Lost when tab closes</span>
                <span className="cmp-yes">Searchable phrasebook + Anki CSV export</span>
              </div>
            </div>
          </div>
        </section>

        {/* Chrome Install Strip */}
        <section className="studio-section" id="install">
          <div className="container">
            <div className="sec-head">
              <div className="eyebrow">Chrome Extension</div>
              <h2>Install in Chrome in 30 seconds</h2>
              <p>Works across Chrome, Arc, Brave, and Edge — or sign into the Web App on any device.</p>
            </div>
            <div className="cards-3">
              <div className="studio-card">
                <span className="rail-num">01</span>
                <h3>Open extensions page</h3>
                <p>Visit <code>chrome://extensions</code> and switch <strong>Developer mode</strong> on in the top right.</p>
              </div>
              <div className="studio-card">
                <span className="rail-num">02</span>
                <h3>Load extension folder</h3>
                <p>Click <strong>Load unpacked</strong> and select the <code>extension/</code> folder.</p>
              </div>
              <div className="studio-card">
                <span className="rail-num">03</span>
                <h3>Highlight or snip</h3>
                <p>Highlight any sentence on the web or press <kbd>Alt+Shift+S</kbd> to snip an image.</p>
              </div>
            </div>
          </div>
        </section>

        {/* Dark Obsidian Pricing & Security Band */}
        <section className="obsidian-band" id="pricing">
          <div className="container">
            <div className="sec-head-split">
              <div className="sec-head" style={{ marginBottom: 0 }}>
                <div className="eyebrow">Pricing</div>
                <h2>Plans and daily limits</h2>
                <p>Start free with 30 lookups every day across Web &amp; Chrome. Upgrade when you hit the daily cap.</p>
              </div>
              <div className="seg-dark">
                <button type="button" className={cycle === "monthly" ? "active" : ""} onClick={() => setCycle("monthly")}>
                  Monthly
                </button>
                <button type="button" className={cycle === "yearly" ? "active" : ""} onClick={() => setCycle("yearly")}>
                  Yearly <span className="save-chip">Save 35%</span>
                </button>
              </div>
            </div>

            <div className="price-grid">
              {planList.map((p) => {
                const price = cycle === "yearly" ? p.yearly : p.monthly;
                return (
                  <SpotlightCard
                    key={p.id}
                    className={`obs-price-card ${p.id === "pro" ? "featured" : ""}`}
                    spotlightColor="rgba(167, 139, 250, 0.22)"
                  >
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
                <Lock size={17} className="sec-item-ico" />
                <div>
                  <strong>PBKDF2-SHA256 &amp; Signed JWT</strong>
                  <span>Salted 100k-iteration password hashing with signed session tokens.</span>
                </div>
              </div>
              <div className="sec-item">
                <ShieldCheck size={17} className="sec-item-ico" />
                <div>
                  <strong>Strict Manifest V3 CSP</strong>
                  <span>Enforces script-src 'self', checks sender.id, and uses 3 minimal permissions.</span>
                </div>
              </div>
              <div className="sec-item">
                <Sparkles size={17} className="sec-item-ico" />
                <div>
                  <strong>Explicit Selection Only</strong>
                  <span>Processes only text you highlight or regions you snip — zero page tracking.</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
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
