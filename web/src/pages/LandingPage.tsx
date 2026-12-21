import { useState } from "react";
import { Link } from "react-router-dom";
import { Logo } from "../components/Logo";
import { VervinHubDiagram } from "../components/VervinHubDiagram";
import { PLANS, useApp } from "../context/AppContext";
import type { PlanSpec } from "../types";

type DemoId = "idiom" | "rewrite" | "snip" | "search";
type DemoTone = "Natural" | "Formal" | "Concise";

const HERO_MARKS = [
  {
    id: "jp",
    kind: "Japanese idiom",
    phrase: "一期一会を大切にして",
    translation: "Treasure every once-in-a-lifetime encounter.",
    where: "Ichigo ichie · literal: one lifetime, one meeting",
  },
  {
    id: "fr",
    kind: "French idiom",
    phrase: "battre le fer pendant qu'il est chaud",
    translation: "Strike while the iron is hot — act while conditions favor you.",
    where: "Figurative · never translated word-for-word",
  },
] as const;

const DEMO_CASES: Record<
  DemoId,
  {
    tab: string;
    rowTitle: string;
    rowSub: string;
    rowAge: string;
    avatar: string;
    tone: string;
    status: string;
    site: string;
    before: string;
    highlight: string;
    after: string;
    lang: string;
    ms: string;
    tones: Record<DemoTone, string>;
    noteTitle: string;
    noteBody: string;
  }
> = {
  idiom: {
    tab: "Translate & Explain",
    rowTitle: "Tea ceremony notes",
    rowSub: "Notion · Japanese idiom",
    rowAge: "2m",
    avatar: "JP",
    tone: "1",
    status: "Explained",
    site: "Notion · Reading notes",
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
    noteTitle: "一期一会 (ichigo ichie)",
    noteBody: "Four-character idiom meaning one lifetime, one meeting — each gathering happens only once.",
  },
  rewrite: {
    tab: "Rewrite in Place",
    rowTitle: "Release delay update",
    rowSub: "Gmail · Composer draft",
    rowAge: "6m",
    avatar: "GM",
    tone: "3",
    status: "Replaced",
    site: "Gmail · Composer",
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
    noteTitle: "3 fixes · 1-click Replace",
    noteBody: "Corrected past tense ('planned to ship'), verb agreement ('kept'), and capitalized 'API'.",
  },
  snip: {
    tab: "Photo Snip OCR",
    rowTitle: "Kyoto café menu.jpg",
    rowSub: "PDF / Image · Alt+Shift+S",
    rowAge: "11m",
    avatar: "OC",
    tone: "4",
    status: "Extracted",
    site: "Image region · 312 × 94 px",
    before: "Snipped directly from an unselectable menu photo: ",
    highlight: "抹茶ラテ（ホット・アイス）¥680 · 黒蜜きな粉トースト ¥820",
    after: " · ※ 税込価格",
    lang: "Photo OCR",
    ms: "290 ms",
    tones: {
      Natural: "Matcha Latte (Hot / Iced) ¥680 · Brown Sugar Kinako Toast ¥820 · Tax included.",
      Formal: "House Specials: Matcha Latte (¥680) and Brown Sugar Kinako Toast (¥820), tax inclusive.",
      Concise: "Matcha Latte ¥680 · Kinako Toast ¥820 (tax incl.)",
    },
    noteTitle: "税込価格 (zeikomi kakaku)",
    noteBody: "Tax-included pricing read straight from pixels — hold Shift while snipping to snap onto images.",
  },
  search: {
    tab: "Cited Search",
    rowTitle: "Spaced repetition",
    rowSub: "ArXiv · Research paper",
    rowAge: "18m",
    avatar: "SR",
    tone: "5",
    status: "Cited",
    site: "ArXiv · Memory recall study",
    before: "Long-term vocabulary retention improves sharply when students schedule reviews via ",
    highlight: "spaced repetition",
    after: " rather than massed cramming.",
    lang: "Cited Search",
    ms: "340 ms",
    tones: {
      Natural: "Spaced repetition schedules reviews at widening intervals right before forgetting, improving long-term recall with less study time [1].",
      Formal: "Spaced repetition is an evidence-based technique using expanding review intervals to exploit the spacing effect [1].",
      Concise: "Reviewing material at expanding intervals beats cramming for long-term memory [1].",
    },
    noteTitle: "[1] Spaced repetition — Wikipedia",
    noteBody: "en.wikipedia.org/wiki/Spaced_repetition · Sources open beside the passage without tab switching.",
  },
};

const INITIAL_TOGGLES = [
  { id: "pill", label: "Floating selection bar", sub: "Shows beside highlighted text", on: true },
  { id: "pin", label: "Pin window while reading", sub: "Keeps the card docked to the right", on: true },
  { id: "snip", label: "Instant photo snip menu", sub: "Translate, Explain, Copy OCR, or Ask", on: true },
  { id: "dark", label: "Match page theme", sub: "Auto light and dark card surface", on: true },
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
  const [heroMarkIdx, setHeroMarkIdx] = useState(0);
  const [demoId, setDemoId] = useState<DemoId>("idiom");
  const [demoTone, setDemoTone] = useState<DemoTone>("Natural");
  const [diffApplied, setDiffApplied] = useState(false);
  const [toggles, setToggles] = useState(INITIAL_TOGGLES);
  const [cycle, setCycle] = useState<"monthly" | "yearly">("monthly");
  const [selectedPlan, setSelectedPlan] = useState<PlanSpec | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const activeHeroMark = HERO_MARKS[heroMarkIdx];
  const activeDemo = DEMO_CASES[demoId];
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
      {/* tasteskill fixed opaque nav */}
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
                    <a href="#demo" onClick={() => { setDemoId("snip"); setMenuOpen(false); }}>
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
            <div className="nav__item"><a className="nav__link" href="#demo" onClick={() => setMobileNavOpen(false)}>Demo</a></div>
            <div className="nav__item"><a className="nav__link" href="#pricing" onClick={() => setMobileNavOpen(false)}>Pricing</a></div>
            <div className="nav__item"><a className="nav__link" href="#install" onClick={() => setMobileNavOpen(false)}>Chrome</a></div>
            <div className="nav__item"><a className="nav__link" href="#faq" onClick={() => setMobileNavOpen(false)}>Questions</a></div>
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
        {/* SCREEN 1: tasteskill hero--split with interactive ui-doc stage */}
        <section className="hero hero--split ground-base" aria-labelledby="hero-h">
          <div className="wrap">
            <div className="hero-text grid hero-split">
              <div className="hero-copy span-5">
                <p className="hero-notice">Chrome extension &amp; web app · 30 free lookups a day</p>
                <h1 id="hero-h">Translate, explain, and snip any page in place</h1>
                <p className="t-lead">
                  Highlight a passage to unpack idioms, rewrite emails across four tones, verify claims with cited sources, or extract text locked inside images.
                </p>
                <div className="btn-row">
                  <Link className="btn btn--primary" to={primaryTo}>
                    {primaryLabel}
                    {ARROW_SVG}
                  </Link>
                  <a className="btn btn--secondary" href="#demo">Try the demo</a>
                </div>
                <dl className="hero-facts">
                  <div><dt>Median lookup</dt><dd>~180 ms</dd></div>
                  <div><dt>Free Starter</dt><dd>30 / day</dd></div>
                  <div><dt>Languages</dt><dd>14 + 8 locales</dd></div>
                </dl>
              </div>

              <div className="hero-visual span-6 start-7">
                <div className="panel hero-doc-panel">
                  <div className="stage stage--fade-b">
                    <div className="at-rise fit" style={{ ["--fit-max" as string]: "550px", ["--ax" as string]: "22px", ["--ay" as string]: "32px" }}>
                      <div className="ui ui-doc" data-ui="doc">
                        <article className="ui-doc__page">
                          <div className="ui-doc__label">Reading notes · Click a highlight</div>
                          <div className="ui-doc__title">Idioms that break literal translators</div>
                          <div className="ui-doc__text">
                            In tea ceremony essays, hosts repeat{" "}
                            <mark
                              role="button"
                              tabIndex={0}
                              className={`ui-doc__mark vv-click-mark ${heroMarkIdx === 0 ? "is-on" : "is-seen"}`}
                              onClick={() => setHeroMarkIdx(0)}
                              onKeyDown={(e) => e.key === "Enter" && setHeroMarkIdx(0)}
                            >
                              一期一会を大切にして
                            </mark>{" "}
                            to remind guests that each gathering is unrepeatable.
                          </div>
                          <div className="ui-doc__text">
                            In French business correspondence, writers often advise teams to{" "}
                            <mark
                              role="button"
                              tabIndex={0}
                              className={`ui-doc__mark vv-click-mark ${heroMarkIdx === 1 ? "is-on" : "is-seen"}`}
                              onClick={() => setHeroMarkIdx(1)}
                              onKeyDown={(e) => e.key === "Enter" && setHeroMarkIdx(1)}
                            >
                              battre le fer pendant qu&rsquo;il est chaud
                            </mark>{" "}
                            before a seasonal window closes.
                          </div>
                          <div className="ui-doc__text">
                            Vervin keeps the original paragraph visible and places the natural meaning, pronunciation, and nuance note directly beside it.
                          </div>
                        </article>
                        <aside
                          className="ui-doc__note ui-panel is-on"
                          style={{ marginTop: heroMarkIdx === 0 ? "32px" : "116px" }}
                          aria-live="polite"
                        >
                          <div className="ui-doc__kind">
                            <span className="ui-doc__dot" />
                            <span>{activeHeroMark.kind}</span>
                          </div>
                          <div className="ui-doc__msg">{activeHeroMark.translation}</div>
                          <div className="ui-doc__where">{activeHeroMark.where}</div>
                        </aside>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SCREEN 2: tasteskill app-frame interactive window */}
        <section className="section ground-surface" id="demo" aria-labelledby="demo-h">
          <div className="wrap">
            <div className="section-head--split">
              <div>
                <h2 id="demo-h">
                  Four tools in one window.{" "}
                  <span className="muted">Switch a tab or pick a row to inspect live output.</span>
                </h2>
              </div>
              <div className="tabs" role="tablist" aria-label="Interactive Vervin scenarios">
                {(Object.keys(DEMO_CASES) as DemoId[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    className="tab"
                    aria-selected={demoId === key}
                    onClick={() => setDemoId(key)}
                  >
                    {DEMO_CASES[key].tab}
                  </button>
                ))}
              </div>
            </div>

            <div className="ui ui-panel ui-win vv-app-frame fill">
              <div className="ui-win__bar">
                <span className="ui-dots" aria-hidden="true"><i /><i /><i /></span>
                <span className="ui-win__crumb">
                  <Logo size={14} id="winLogo" />
                  Vervin <i>/</i> <b>{activeDemo.tab}</b>
                </span>
                <span className="ui-spacer" />
                <span className="ui-win__search" aria-hidden="true">
                  <span className="ui-win__ph">{activeDemo.ms}</span>
                  <span className="ui-kbd">Alt+L</span>
                </span>
              </div>

              <div className="vv-app-body">
                <div className="vv-app-list" role="listbox" aria-label="Recent lookups">
                  <div className="vv-app-list-head">Recent lookups</div>
                  {(Object.keys(DEMO_CASES) as DemoId[]).map((key) => {
                    const row = DEMO_CASES[key];
                    const selected = key === demoId;
                    return (
                      <button
                        key={key}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        className={`vv-app-row ${selected ? "is-on" : ""}`}
                        onClick={() => setDemoId(key)}
                      >
                        <span className="ui-avatar" data-tone={row.tone}>{row.avatar}</span>
                        <span className="vv-app-row-text">
                          <strong>{row.rowTitle}</strong>
                          <span>{row.rowSub}</span>
                        </span>
                        <span className="vv-app-row-meta">{row.rowAge}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="vv-app-workspace">
                  <div className="vv-app-passage">
                    <div className="vv-app-site">{activeDemo.site}</div>
                    <p className="vv-app-text">
                      {activeDemo.before}
                      <mark className="vv-app-hl">{activeDemo.highlight}</mark>
                      {activeDemo.after}
                    </p>
                    <div className="vv-app-keys">
                      <span className="ui-kbd">Alt + L</span>
                      <span className="ui-kbd">Alt + Shift + S</span>
                      <span className="ui-kbd">⌘K in Web App</span>
                    </div>
                  </div>

                  <div className="vv-app-card">
                    <div className="vv-app-card-head">
                      <span className="vv-app-card-brand">
                        <Logo size={16} id="demoCardLogo" />
                        <span>Vervin</span>
                      </span>
                      <span className="vv-app-pill">{activeDemo.lang}</span>
                    </div>
                    <div className="vv-app-result">{activeDemo.tones[demoTone]}</div>
                    <div className="vv-app-note">
                      <strong>{activeDemo.noteTitle}</strong>
                      <span>{activeDemo.noteBody}</span>
                    </div>
                    <div className="vv-app-card-foot">
                      <div className="vv-tone-group" role="group" aria-label="Tone">
                        {(["Natural", "Formal", "Concise"] as DemoTone[]).map((t) => (
                          <button
                            key={t}
                            type="button"
                            className={`vv-tone-chip ${demoTone === t ? "is-on" : ""}`}
                            onClick={() => setDemoTone(t)}
                          >
                            {t}
                          </button>
                        ))}
                      </div>
                      <Link className="link" to={primaryTo}>Open in Web App</Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SCREENS 3-4: tasteskill features-2x2 (.g2, .card--open, real UI fragments) */}
        <section className="section g2 ground-base" id="features" aria-labelledby="features-h">
          <div className="wrap">
            <div className="group">
              <div className="section-head">
                <h2 id="features-h">
                  Built for bilingual reading and writing.{" "}
                  <span className="muted">Every tool sits beside your selection without leaving the tab.</span>
                </h2>
              </div>
              <div className="grid">
                <article className="card card--row card--open span-6">
                  <h3>Unpack idioms and grammar in context</h3>
                  <p>Natural translations across 14 languages with pronunciation guides and plain-language notes on why a phrase works.</p>
                  <div className="panel">
                    <div className="stage stage--fade-b">
                      <div className="at-corner fit" style={{ ["--fit-max" as string]: "536px", ["--ax" as string]: "20px", ["--ay" as string]: "24px" }}>
                        <div className="ui ui-doc" data-ui="doc">
                          <article className="ui-doc__page">
                            <div className="ui-doc__label">Le Monde · Economy</div>
                            <div className="ui-doc__title">Un marché qui reprend son souffle</div>
                            <div className="ui-doc__text">
                              Les exportateurs préfèrent{" "}
                              <mark className="ui-doc__mark is-on">prendre leur temps</mark> avant d&rsquo;ajuster leurs tarifs sur le trimestre.
                            </div>
                            <div className="ui-doc__text">
                              La demande reste stable malgré la hausse des coûts logistiques.
                            </div>
                          </article>
                          <aside className="ui-doc__note ui-panel is-on" style={{ marginTop: "24px" }}>
                            <div className="ui-doc__kind"><span className="ui-doc__dot" /><span>Natural phrasing</span></div>
                            <div className="ui-doc__msg">Exporters prefer to take their time before adjusting quarterly rates.</div>
                            <div className="ui-doc__where">French → English · Idiomatic</div>
                          </aside>
                        </div>
                      </div>
                    </div>
                  </div>
                </article>

                <article className="card card--row card--open span-6">
                  <h3>Rewrite rough drafts and replace in place</h3>
                  <p>Switch between Natural, Formal, Concise, and Casual inside Gmail, Slack, or Docs and replace the draft in one click.</p>
                  <div className="panel">
                    <div className="stage stage--fade-b">
                      <div className="at-corner fit" style={{ ["--fit-max" as string]: "460px", ["--ax" as string]: "24px", ["--ay" as string]: "24px" }}>
                        <div className="ui ui-panel ui-diff" data-ui="diff-review">
                          <div className="ui-diff__head">
                            <span className="ui-diff__tool" aria-hidden="true">
                              <img src="/assets/icons/gmail.svg" alt="" />
                            </span>
                            <span className="ui-diff__repo">Gmail</span>
                            <i className="ui-diff__slash" aria-hidden="true">/</i>
                            <span className="ui-diff__path"><b>Q4 release note</b></span>
                            <span className="ui-spacer" />
                            <span className="ui-diff__stat">
                              <b className="is-add"><span>+1</span></b>
                              <b className="is-del"><span>−1</span></b>
                            </span>
                          </div>
                          <div className="ui-diff__lines">
                            <div className="ui-diff__ln is-del">
                              <i>1</i><i />
                              <span className="ui-diff__code">We was gonna shipped the update yesterday.</span>
                            </div>
                            <div className="ui-diff__ln is-add">
                              <i /><i>1</i>
                              <span className="ui-diff__code">We planned to ship the update yesterday.</span>
                            </div>
                            <div className="ui-diff__thread">
                              <div className="ui-diff__by">
                                <span className="ui-avatar" data-tone="1">VV</span>
                                <span className="ui-diff__name">Vervin · Natural tone</span>
                                <span className="ui-spacer" />
                                <button
                                  type="button"
                                  className="ui-btn ui-btn--sm"
                                  onClick={() => setDiffApplied((v) => !v)}
                                >
                                  {diffApplied ? "Applied ✓" : "Replace in place"}
                                </button>
                              </div>
                              <div className="ui-diff__msg">
                                Fixed tense (&ldquo;planned to ship&rdquo;) without changing your meaning.
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              </div>
            </div>

            <div className="grid">
              <article className="card card--row card--open span-6">
                <h3>Search cited sources without leaving your tab</h3>
                <p>Highlight an unfamiliar term or press 4 inside the card to pull live Wikipedia summaries and clickable references.</p>
                <div className="panel">
                  <div className="stage stage--fade-b">
                    <div className="at-rise fit" style={{ ["--fit-max" as string]: "420px", ["--ax" as string]: "24px", ["--ay" as string]: "28px" }}>
                      <div className="ui ui-panel ui-search" data-ui="search">
                        <div className="ui-search__field">
                          <svg className="ui-icon" viewBox="0 0 16 16" aria-hidden="true">
                            <circle cx="7" cy="7" r="4.5" />
                            <path d="m10.5 10.5 3 3" />
                          </svg>
                          <span className="ui-search__q"><span>spaced repetition</span><i className="ui-search__caret" /></span>
                          <kbd className="ui-search__kbd">4</kbd>
                        </div>
                        <div className="ui-search__group">Cited sources</div>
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
                            <span className="ui-search__t">Export saved idioms to <b>Anki CSV</b></span>
                            <span className="ui-search__m">Phrasebook</span>
                          </li>
                        </ul>
                        <div className="ui-search__foot">
                          <span><kbd>1</kbd>–<kbd>4</kbd> switch tabs</span>
                          <span><kbd>Esc</kbd> close card</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </article>

              <article className="card card--row card--open span-6">
                <h3>Control every site, window, and photo snip</h3>
                <p>Dock the card right, pin it open while reading, pause on specific domains, or press Alt+Shift+S to OCR any image.</p>
                <div className="panel">
                  <div className="stage stage--fade-b">
                    <div className="at-rise fit" style={{ ["--fit-max" as string]: "420px", ["--ax" as string]: "24px", ["--ay" as string]: "24px" }}>
                      <div className="ui ui-panel ui-toggles" data-ui="toggles">
                        <div className="ui-head">
                          <Logo size={16} id="tgLogo" />
                          <div className="ui-title">Extension preferences</div>
                          <span className="ui-spacer" />
                          <div className="ui-meta">{activeToggleCount} of {toggles.length} on</div>
                        </div>
                        <ul className="ui-toggles__list">
                          {toggles.map((item) => (
                            <li key={item.id} className="ui-tg">
                              <span className="ui-tg__text">
                                <span className="ui-tg__label">{item.label}</span>
                                <span className="ui-tg__sub">{item.sub}</span>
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
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* SCREEN 5: Contrasting Dark Band with tasteskill real pulsing Hub Diagram */}
        <section className="section ground-inverse" id="everywhere" aria-labelledby="everywhere-h">
          <div className="wrap grid grid--middle">
            <div className="span-5 stack-5">
              <div className="section-head" style={{ marginBottom: 0 }}>
                <h2 id="everywhere-h">
                  Works inside the tabs you already keep open.
                </h2>
                <p>
                  Vervin processes only the sentence you highlight or the image region you snip — never background tabs or browsing history.
                </p>
              </div>
              <ul className="rows">
                <li>
                  <span className="rows__name">Translate &amp; explain selection</span>
                  <span className="rows__value mono">Alt + L</span>
                </li>
                <li>
                  <span className="rows__name">Photo snip OCR (hold Shift to snap)</span>
                  <span className="rows__value mono">Alt + Shift + S</span>
                </li>
                <li>
                  <span className="rows__name">Switch Translate, Explain, Rewrite, Search</span>
                  <span className="rows__value mono">Keys 1–4</span>
                </li>
                <li>
                  <span className="rows__name">Web App command palette &amp; Anki CSV</span>
                  <span className="rows__value mono">⌘K</span>
                </li>
              </ul>
            </div>

            <div className="span-7 start-6">
              <div className="panel vv-hub-panel">
                <VervinHubDiagram />
              </div>
            </div>
          </div>
        </section>

        {/* SCREEN 6: tasteskill pricing-three (no modal — clean inline activation strip) */}
        <section className="section ground-surface" id="pricing" aria-labelledby="pricing-h">
          <div className="wrap">
            <div className="section-head--split">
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

            <div className="grid">
              {planList.map((p) => {
                const price = cycle === "yearly" ? p.yearly : p.monthly;
                const featured = p.id === "pro";
                return (
                  <article key={p.id} className={`card plan span-4 ${featured ? "is-featured" : ""}`}>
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

        {/* SCREEN 7: Chrome Install + Open FAQ (no accordions per tasteskill system.md) */}
        <section className="section ground-base" id="install" aria-labelledby="install-h">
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
                <a className="btn btn--secondary" href="https://github.com/britexstudy-gif/vervin" target="_blank" rel="noopener noreferrer">
                  View on GitHub
                </a>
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

      {/* SCREEN 8: tasteskill footer.closing (footer--dark ground-inverse) */}
      <footer className="footer closing footer--dark ground-inverse" id="contact" aria-labelledby="close-h">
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
                  <li><a href="#demo">Interactive demo</a></li>
                  <li><a href="#features">Features</a></li>
                  <li><a href="#pricing">Pricing</a></li>
                  <li><Link to="/app">Web App</Link></li>
                </ul>
              </div>
              <div className="span-2 footer__col">
                <h3>Extension</h3>
                <ul>
                  <li><a href="#install">Chrome install</a></li>
                  <li><a href="#everywhere">Shortcuts</a></li>
                  <li><a href="#faq">Questions</a></li>
                </ul>
              </div>
              <div className="span-2 footer__col">
                <h3>Legal</h3>
                <ul>
                  <li><Link to="/privacy">Privacy</Link></li>
                  <li><Link to="/terms">Terms</Link></li>
                  <li><a href="https://github.com/britexstudy-gif/vervin" target="_blank" rel="noopener noreferrer">GitHub</a></li>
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
