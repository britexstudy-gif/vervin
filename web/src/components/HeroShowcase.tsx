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
    badge: "Japanese → English",
    ms: "180 ms",
    result: "Let's treasure every once-in-a-lifetime encounter.",
    pron: "Ichigo ichie o taisetsu ni shimashō.",
    noteTitle: "一期一会 (ichigo ichie)",
    noteBody: "Four-character idiom: one lifetime, one meeting — each gathering happens only once.",
    actionLabel: "Save to Anki",
  },
  photo: {
    pill: "Snip OCR",
    badge: "Photo Snip · 280 × 86 px",
    ms: "260 ms",
    result: "Matcha Latte (Hot / Iced) ¥680 · Kinako Toast ¥820 · Tax included.",
    pron: "Extracted directly from unselectable menu photo",
    noteTitle: "税込価格 (zeikomi kakaku)",
    noteBody: "Includes 10% consumption tax. Hold Shift while snipping to snap onto images.",
    actionLabel: "Copy OCR",
  },
  rewrite: {
    pill: "Rewrite",
    badge: "Natural tone · 1-click Replace",
    ms: "155 ms",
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
      {/* Slim realistic browser chrome */}
      <div className="vv-browser-bar">
        <span className="ui-dots" aria-hidden="true"><i /><i /><i /></span>
        <div className="vv-browser-tabs">
          <button
            type="button"
            className={`vv-btab ${active === "idiom" ? "is-on" : ""}`}
            onClick={() => selectSpot("idiom")}
          >
            kyoto-journal.jp
          </button>
          <button
            type="button"
            className={`vv-btab ${active === "photo" ? "is-on" : ""}`}
            onClick={() => selectSpot("photo")}
          >
            cafe-menu.jpg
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

      {/* Dense, realistic split webpage + live Vervin card right beside the target (ZERO empty void) */}
      <div className="vv-hero-canvas">
        {/* Left: Real webpage content (interactive: click the text, photo, or draft) */}
        <div className="vv-hero-doc">
          <div className="vv-hero-doc-kicker">Kyoto Craft Journal · Click any item to inspect</div>
          <h3 className="vv-hero-doc-title">茶の湯と一期一会 — Notes from a quiet Kyoto morning</h3>

          <p className="vv-hero-doc-p">
            Before pouring the first bowl, the host reminded everyone:{" "}
            <mark
              role="button"
              tabIndex={0}
              className={`vv-hero-mark ${active === "idiom" ? "is-on" : ""}`}
              onClick={() => selectSpot("idiom")}
              onKeyDown={(e) => e.key === "Enter" && selectSpot("idiom")}
            >
              「一期一会を大切にしましょう。」
            </mark>{" "}
            Each gathering occurs only once in a lifetime.
          </p>

          <div className="vv-hero-doc-row">
            {/* Clickable embedded photo card */}
            <div
              role="button"
              tabIndex={0}
              className={`vv-hero-photo ${active === "photo" ? "is-on" : ""}`}
              onClick={() => selectSpot("photo")}
              onKeyDown={(e) => e.key === "Enter" && selectSpot("photo")}
            >
              <div className="vv-hero-photo-tag">
                <span>珈琲 かもめ</span>
                <span className="mono">SNIP PHOTO</span>
              </div>
              <div className="vv-hero-photo-lines">
                <div><span>抹茶ラテ</span><b>¥680</b></div>
                <div><span>黒蜜きな粉トースト</span><b>¥820</b></div>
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

        {/* Right: Floating Vervin pill + live floating result card right beside it */}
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
