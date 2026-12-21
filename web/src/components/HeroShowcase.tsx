import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Logo } from "./Logo";

const HERO_CASES = [
  {
    id: "jp",
    label: "Japanese idiom",
    tabUrl: "kyoto-journal.jp/essays/ichigo-ichie",
    pageKicker: "Kyoto Craft Journal",
    pageTitle: "茶の湯と一期一会の心",
    before: "During the autumn gathering, the host reminded every guest: ",
    highlight: "「一期一会を大切にして、今日の出会いに感謝しましょう。」",
    after: " Every bowl is poured only once.",
    lang: "Japanese → English",
    speechLang: "ja-JP",
    ms: "180 ms",
    pillActive: "Translate",
    translation: "Let's treasure every once-in-a-lifetime encounter and be grateful for today's meeting.",
    pron: "Ichigo ichie o taisetsu ni shite, kyō no deai ni kansha shimashō.",
    noteTitle: "一期一会 (ichigo ichie)",
    noteBody: "Four-character idiom: one lifetime, one meeting — cherish each encounter as unrepeatable.",
  },
  {
    id: "fr",
    label: "French quote",
    tabUrl: "lemonde.fr/economie/ateliers",
    pageKicker: "Le Monde · Économie",
    pageTitle: "Les ateliers européens accélèrent",
    before: "Face à la demande printanière, les directeurs conseillent de ",
    highlight: "battre le fer pendant qu'il est chaud",
    after: " avant la clôture des commandes.",
    lang: "French → English",
    speechLang: "fr-FR",
    ms: "165 ms",
    pillActive: "Explain",
    translation: "Strike while the iron is hot — act immediately while favorable conditions hold.",
    pron: "ba-trə lə fɛʁ pɑ̃-dɑ̃ kil ɛ ʃo",
    noteTitle: "Idiom · Figurative",
    noteBody: "Never translated literally ('beat the iron while warm'); signals urgency during an open window.",
  },
  {
    id: "rw",
    label: "Email rewrite",
    tabUrl: "mail.google.com/mail/u/0/#compose",
    pageKicker: "Gmail · New message",
    pageTitle: "Re: Q4 release timeline",
    before: "Quick update before standup: ",
    highlight: "We was gonna shipped the update yesterday but the api keep timing out.",
    replaced: "We planned to ship the update yesterday, but the API kept timing out.",
    after: " Logs are attached below.",
    lang: "Natural rewrite",
    speechLang: "en-US",
    ms: "150 ms",
    pillActive: "Rewrite",
    translation: "We planned to ship the update yesterday, but the API kept timing out.",
    pron: "3 grammar fixes · Natural tone",
    noteTitle: "Fixed tense & agreement",
    noteBody: "Changed 'was gonna shipped' → 'planned to ship', 'keep' → 'kept', and capitalized 'API'.",
  },
] as const;

export function HeroShowcase() {
  const [idx, setIdx] = useState(0);
  const [phase, setPhase] = useState<"idle" | "selecting" | "ready">("selecting");
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);
  const [replaced, setReplaced] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [autoCycle, setAutoCycle] = useState(true);

  const active = HERO_CASES[idx];

  // Live highlight sweep -> pill pop -> card reveal on every scenario change
  useEffect(() => {
    setPhase("idle");
    setCopied(false);
    setSaved(false);
    setReplaced(false);

    const t1 = window.setTimeout(() => setPhase("selecting"), 90);
    const t2 = window.setTimeout(() => setPhase("ready"), 620);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [idx]);

  // Subtle auto-rotation across the 3 real workflows until the user interacts
  useEffect(() => {
    if (!autoCycle) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const id = window.setInterval(() => {
      setIdx((curr) => (curr + 1) % HERO_CASES.length);
    }, 5200);
    return () => window.clearInterval(id);
  }, [autoCycle]);

  function selectCase(nextIdx: number) {
    setAutoCycle(false);
    setIdx(nextIdx);
  }

  function handleCopy() {
    setAutoCycle(false);
    navigator.clipboard?.writeText(active.translation).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  }

  function handleListen() {
    setAutoCycle(false);
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(active.id === "rw" ? active.translation : active.highlight);
    utter.lang = active.speechLang;
    utter.onstart = () => setSpeaking(true);
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utter);
  }

  const displayHighlight = active.id === "rw" && replaced ? active.replaced : active.highlight;

  return (
    <div className="vv-hero-stage" onMouseEnter={() => setAutoCycle(false)}>
      <div className="vv-browser">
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
          <div className="vv-browser-ext" title="Vervin active on this tab">
            <Logo size={16} id="heroBarLogo" />
            <span className="vv-ext-dot" />
          </div>
        </div>

        <div className="vv-browser-page">
          <div className="vv-page-top">
            <span className="vv-page-kicker">{active.pageKicker}</span>
            <div className="vv-page-switch" role="tablist" aria-label="Try live examples">
              {HERO_CASES.map((c, i) => (
                <button
                  key={c.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === i}
                  className={`vv-mini-tab ${idx === i ? "is-on" : ""}`}
                  onClick={() => selectCase(i)}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <h2 className="vv-page-h">{active.pageTitle}</h2>

          <p className="vv-page-p">
            {active.before}
            <mark
              className={`vv-page-hl ${phase !== "idle" ? "is-swept" : ""} ${replaced ? "is-replaced" : ""}`}
            >
              {displayHighlight}
            </mark>
            {active.after}
          </p>

          {/* Animated frosted selection pill */}
          <motion.div
            key={`pill-${active.id}`}
            className="vv-hero-pill"
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={phase !== "idle" ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            aria-hidden="true"
          >
            <Logo size={14} id="heroPillLogo" />
            {(["Translate", "Explain", "Rewrite", "Snip"] as const).map((tab) => (
              <span key={tab} className={active.pillActive === tab ? "is-on" : ""}>{tab}</span>
            ))}
          </motion.div>

          {/* Live floating Vervin result card */}
          <AnimatePresence mode="wait">
            <motion.div
              key={active.id}
              className="vv-hero-card"
              initial={{ opacity: 0, y: 10 }}
              animate={phase === "ready" ? { opacity: 1, y: 0 } : { opacity: 0.35, y: 6 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            >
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
                {active.id === "rw" ? (
                  <button
                    type="button"
                    className={`vv-mini-btn vv-mini-btn--ink ${replaced ? "is-saved" : ""}`}
                    onClick={() => { setAutoCycle(false); setReplaced((v) => !v); }}
                  >
                    {replaced ? "Replaced in draft ✓" : "Replace in place"}
                  </button>
                ) : (
                  <button type="button" className="vv-mini-btn" onClick={handleListen}>
                    {speaking ? "Speaking…" : "Listen"}
                  </button>
                )}
                <button type="button" className="vv-mini-btn" onClick={handleCopy}>
                  {copied ? "Copied ✓" : "Copy"}
                </button>
                <button
                  type="button"
                  className={`vv-mini-btn ${saved ? "is-saved" : ""}`}
                  onClick={() => { setAutoCycle(false); setSaved((v) => !v); }}
                >
                  {saved ? "Saved ✓" : "Save"}
                </button>
                <span className="vv-hero-kbd mono">Alt + L</span>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
