import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Logo } from "./Logo";

type HeroHotspot = "idiom" | "photo" | "rewrite";

const HOTSPOTS: Record<
  HeroHotspot,
  {
    pill: string;
    badge: string;
    ms: string;
    result: string;
    pron?: string;
    noteTitle: string;
    noteBody: string;
    actionLabel: string;
  }
> = {
  idiom: {
    pill: "Translate",
    badge: "Spanish → English",
    ms: "175 ms",
    result: "Sometimes you have to take the first step even when the path isn't clear.",
    pron: "dar el primer paso · literally 'to give the first step'",
    noteTitle: "Idiom · Natural phrasing",
    noteBody: "Translated naturally as 'take the first step' rather than the literal 'give the first step'.",
    actionLabel: "Save to Anki",
  },
  photo: {
    pill: "Snip OCR",
    badge: "Italian → English · 288 × 84 px",
    ms: "240 ms",
    result: "Milano Centrale · Platform 14 · Frecciarossa 9624 · Departs 14:25 (10 min delay).",
    pron: "Extracted directly from unselectable station board photo",
    noteTitle: "Binario / Ritardo",
    noteBody: "'Binario' means track or platform; 'ritardo' indicates a departure delay.",
    actionLabel: "Copy OCR",
  },
  rewrite: {
    pill: "Rewrite",
    badge: "Natural tone · 1-click Replace",
    ms: "150 ms",
    result: "Sorry for the delayed reply — could we move our meeting to Friday?",
    pron: "Polished phrasing and punctuation · Natural tone",
    noteTitle: "Inline Gmail & Slack polish",
    noteBody: "Switch between Natural, Formal, Concise, and Casual without leaving the text box.",
    actionLabel: "Replace in place",
  },
};

export function HeroShowcase() {
  const [active, setActive] = useState<HeroHotspot>("idiom");
  const [doneAction, setDoneAction] = useState(false);
  const data = HOTSPOTS[active];

  function selectSpot(spot: HeroHotspot) {
    setActive(spot);
    setDoneAction(false);
  }

  return (
    <div className="vv-hero-browser">
      <div className="vv-browser-bar">
        <span className="ui-dots" aria-hidden="true"><i /><i /><i /></span>
        <div className="vv-browser-tabs">
          <button
            type="button"
            className={`vv-btab ${active === "idiom" ? "is-on" : ""}`}
            onClick={() => selectSpot("idiom")}
          >
            elpais.com/cultura
          </button>
          <button
            type="button"
            className={`vv-btab ${active === "photo" ? "is-on" : ""}`}
            onClick={() => selectSpot("photo")}
          >
            milano-board.jpg
          </button>
          <button
            type="button"
            className={`vv-btab ${active === "rewrite" ? "is-on" : ""}`}
            onClick={() => selectSpot("rewrite")}
          >
            mail.google.com
          </button>
        </div>
        <div className="vv-browser-ext" title="Vervin extension active">
          <Logo size={15} id="heroBarLogo" />
          <span className="vv-ext-dot" />
        </div>
      </div>

      <div className="vv-hero-canvas">
        {/* Left: Real interactive webpage content */}
        <div className="vv-hero-doc">
          <div className="vv-hero-doc-kicker">El País · Cultura · Click any item to inspect</div>
          <h3 className="vv-hero-doc-title">El arte de empezar sin certezas</h3>

          <p className="vv-hero-doc-p">
            En su última entrevista, la arquitecta resumió su proceso creativo:{" "}
            <mark
              role="button"
              tabIndex={0}
              className={`vv-hero-mark ${active === "idiom" ? "is-on" : ""}`}
              onClick={() => selectSpot("idiom")}
              onKeyDown={(e) => e.key === "Enter" && selectSpot("idiom")}
            >
              “A veces hay que dar el primer paso aunque el camino no esté claro.”
            </mark>{" "}
            Una lección que aplica a cada proyecto.
          </p>

          <div className="vv-hero-doc-row">
            {/* Clickable Italian station board photo card */}
            <div
              role="button"
              tabIndex={0}
              className={`vv-hero-photo ${active === "photo" ? "is-on" : ""}`}
              onClick={() => selectSpot("photo")}
              onKeyDown={(e) => e.key === "Enter" && selectSpot("photo")}
            >
              <div className="vv-hero-photo-tag">
                <span>MILANO CENTRALE</span>
                <span className="mono">SNIP PHOTO</span>
              </div>
              <div className="vv-hero-photo-lines">
                <div><span>FR 9624 · BINARIO 14</span><b>14:25</b></div>
                <div><span>RITARDO STIMATO</span><b>+10 MIN</b></div>
              </div>
              {active === "photo" && <span className="vv-hero-reticle" aria-hidden="true" />}
            </div>

            {/* Clickable rough draft reply */}
            <div
              role="button"
              tabIndex={0}
              className={`vv-hero-draft ${active === "rewrite" ? "is-on" : ""}`}
              onClick={() => selectSpot("rewrite")}
              onKeyDown={(e) => e.key === "Enter" && selectSpot("rewrite")}
            >
              <div className="vv-hero-draft-top">
                <span>Reply draft</span>
                <span className="mono">REWRITE</span>
              </div>
              <p>
                {active === "rewrite" && doneAction
                  ? "Sorry for the delayed reply — could we move our meeting to Friday?"
                  : "Sorry for late reply, can we push meeting to Friday?"}
              </p>
            </div>
          </div>
        </div>

        {/* Right: Floating Vervin pill + live floating result card */}
        <div className="vv-hero-overlay">
          <div className="vv-hero-pill">
            <Logo size={14} id="heroPillLogo" />
            {(["Translate", "Snip OCR", "Rewrite"] as const).map((label) => {
              const target: HeroHotspot = label === "Translate" ? "idiom" : label === "Snip OCR" ? "photo" : "rewrite";
              return (
                <button
                  key={label}
                  type="button"
                  className={data.pill === label ? "is-on" : ""}
                  onClick={() => selectSpot(target)}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={active}
              className="vv-hero-card"
              initial={{ opacity: 0, y: 8, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -5, scale: 0.985 }}
              transition={{ type: "spring", stiffness: 460, damping: 34 }}
            >
              <div className="vv-hero-card-head">
                <span className="vv-hero-card-lang">{data.badge}</span>
                <span className="vv-hero-card-ms mono">{data.ms}</span>
              </div>
              <div className="vv-hero-card-tr">{data.result}</div>
              {data.pron && <div className="vv-hero-card-pron">{data.pron}</div>}
              <div className="vv-hero-card-note">
                <strong>{data.noteTitle}</strong>
                <span>{data.noteBody}</span>
              </div>
              <div className="vv-hero-card-foot">
                <button
                  type="button"
                  className={`vv-mini-btn vv-mini-btn--ink ${doneAction ? "is-saved" : ""}`}
                  onClick={() => setDoneAction((v) => !v)}
                >
                  {doneAction ? "Done ✓" : data.actionLabel}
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
