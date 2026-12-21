import { useState } from "react";
import { Logo } from "./Logo";

const HERO_PASSAGES = [
  {
    id: "jp",
    tabUrl: "kyoto-journal.jp/essays/ichigo-ichie",
    pageKicker: "Kyoto Craft Journal · Essay",
    pageTitle: "茶の湯と一期一会の心",
    before: "During the autumn tea gathering, the host reminded every guest: ",
    highlight: "「一期一会を大切にして、今日の出会いに感謝しましょう。」",
    after: " Each cup is poured only once in a lifetime.",
    lang: "Japanese → English",
    ms: "180 ms",
    translation: "Let's treasure every once-in-a-lifetime encounter and be grateful for today's meeting.",
    pron: "Ichigo ichie o taisetsu ni shite, kyō no deai ni kansha shimashō.",
    noteTitle: "一期一会 (ichigo ichie)",
    noteBody: "Four-character idiom meaning one lifetime, one meeting — cherish every gathering as unrepeatable.",
  },
  {
    id: "fr",
    tabUrl: "lemonde.fr/economie/industrie",
    pageKicker: "Le Monde · Économie",
    pageTitle: "Les ateliers européens accélèrent",
    before: "Face à la demande printanière, les directeurs conseillent de ",
    highlight: "battre le fer pendant qu'il est chaud",
    after: " avant la clôture des commandes trimestrielles.",
    lang: "French → English",
    ms: "165 ms",
    translation: "Strike while the iron is hot — act immediately while favorable conditions hold.",
    pron: "ba-trə lə fɛʁ pɑ̃-dɑ̃ kil ɛ ʃo",
    noteTitle: "Idiom · Figurative",
    noteBody: "Never translated literally ('beat the iron while warm'); signals urgency during an open window.",
  },
] as const;

export function HeroShowcase() {
  const [idx, setIdx] = useState(0);
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);
  const active = HERO_PASSAGES[idx];

  function handleCopy() {
    navigator.clipboard?.writeText(active.translation).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="panel hero-stage-panel">
      <div className="vv-browser">
        {/* Realistic minimal browser chrome */}
        <div className="vv-browser-bar">
          <span className="ui-dots" aria-hidden="true"><i /><i /><i /></span>
          <div className="vv-browser-url">
            <span className="vv-url-lock" aria-hidden="true">
              <svg width="11" height="11" viewBox="0 0 16 16" fill="none">
                <rect x="3" y="7" width="10" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
                <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            </span>
            <span>{active.tabUrl}</span>
          </div>
          <div className="vv-browser-ext" title="Vervin extension active">
            <Logo size={16} id="heroBarLogo" />
            <span className="vv-ext-dot" />
          </div>
        </div>

        {/* Live webpage canvas */}
        <div className="vv-browser-page">
          <div className="vv-page-top">
            <span className="vv-page-kicker">{active.pageKicker}</span>
            <div className="vv-page-switch" role="tablist" aria-label="Sample page">
              {HERO_PASSAGES.map((p, i) => (
                <button
                  key={p.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === i}
                  className={`vv-mini-tab ${idx === i ? "is-on" : ""}`}
                  onClick={() => { setIdx(i); setSaved(false); setCopied(false); }}
                >
                  {p.id === "jp" ? "Japanese" : "French"}
                </button>
              ))}
            </div>
          </div>

          <h2 className="vv-page-h">{active.pageTitle}</h2>

          <p className="vv-page-p">
            {active.before}
            <mark className="vv-page-hl">{active.highlight}</mark>
            {active.after}
          </p>

          {/* Vervin Frosted Selection Pill */}
          <div className="vv-hero-pill" aria-hidden="true">
            <Logo size={14} id="heroPillLogo" />
            <span className="is-on">Translate</span>
            <span>Explain</span>
            <span>Rewrite</span>
            <span>Snip</span>
          </div>

          {/* Vervin Floating Result Card */}
          <div className="vv-hero-card">
            <div className="vv-hero-card-head">
              <span className="vv-hero-card-lang">{active.lang}</span>
              <span className="vv-hero-card-ms mono">{active.ms}</span>
            </div>
            <div className="vv-hero-card-tr">{active.translation}</div>
            <div className="vv-hero-card-pron">{active.pron}</div>
            <div className="vv-hero-card-note">
              <strong>{active.noteTitle}</strong>
              <span>{active.noteBody}</span>
            </div>
            <div className="vv-hero-card-foot">
              <button type="button" className="vv-mini-btn" onClick={handleCopy}>
                {copied ? "Copied ✓" : "Copy"}
              </button>
              <button type="button" className={`vv-mini-btn ${saved ? "is-saved" : ""}`} onClick={() => setSaved((v) => !v)}>
                {saved ? "Saved to Anki ✓" : "Save phrase"}
              </button>
              <span className="vv-hero-kbd mono">Alt + L</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
