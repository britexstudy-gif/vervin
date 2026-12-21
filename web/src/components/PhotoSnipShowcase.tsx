import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Logo } from "./Logo";

type SnipMode = "translate" | "explain" | "ocr" | "ask";

const SNIP_MODES: {
  id: SnipMode;
  num: string;
  label: string;
  sub: string;
  target: "top" | "bottom";
  dim: string;
  badge: string;
  title: string;
  body: string;
  meta: string;
}[] = [
  {
    id: "translate",
    num: "01",
    label: "Translate",
    sub: "Natural English from menus, slides, and signs",
    target: "top",
    dim: "312 × 94 px",
    badge: "Japanese → English",
    title: "Matcha Latte (Hot / Iced) ¥680 · Kinako Toast ¥820",
    body: "Prices include consumption tax (税込価格). Seasonal roast available until 17:00.",
    meta: "290 ms · Vertical & horizontal kana",
  },
  {
    id: "explain",
    num: "02",
    label: "Explain",
    sub: "Unpack unfamiliar terms, labels, and abbreviations",
    target: "top",
    dim: "312 × 94 px",
    badge: "Cultural & menu note",
    title: "黒蜜きな粉 (kuromitsu kinako)",
    body: "Okinawan dark brown sugar syrup paired with roasted soybean flour — a classic Kyoto café topping.",
    meta: "Explained directly from pixels",
  },
  {
    id: "ocr",
    num: "03",
    label: "Copy OCR",
    sub: "Extract clean text straight to your clipboard",
    target: "bottom",
    dim: "286 × 52 px",
    badge: "Plain text extracted",
    title: "本日のハンドドリップ（深煎り）¥620 · オーツミルク変更 +¥80",
    body: "Clean UTF-8 text copied to your clipboard or sent straight to Cited Search.",
    meta: "34 characters · 1-click copy",
  },
  {
    id: "ask",
    num: "04",
    label: "Ask",
    sub: "Ask any follow-up question about the cropped region",
    target: "bottom",
    dim: "286 × 52 px",
    badge: "Q: Is there a dairy-free option?",
    title: "Hand-drip coffee (¥620) is dairy-free, and oat milk is +¥80.",
    body: "Reads the bottom footnote (オーツミルク変更 +¥80) directly from the cropped menu photo.",
    meta: "Answered in context",
  },
];

export function PhotoSnipShowcase() {
  const [mode, setMode] = useState<SnipMode>("translate");
  const [auto, setAuto] = useState(true);

  useEffect(() => {
    if (!auto) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const order: SnipMode[] = ["translate", "explain", "ocr", "ask"];
    const id = window.setInterval(() => {
      setMode((curr) => order[(order.indexOf(curr) + 1) % order.length]);
    }, 3600);
    return () => window.clearInterval(id);
  }, [auto]);

  const active = SNIP_MODES.find((m) => m.id === mode) || SNIP_MODES[0];

  function pick(m: SnipMode) {
    setAuto(false);
    setMode(m);
  }

  return (
    <div className="wrap grid grid--middle">
      <div className="span-5 stack-5">
        <div className="section-head" style={{ marginBottom: 0 }}>
          <h2 id="everywhere-h">Snip any image, slide, or scanned PDF.</h2>
          <p>
            Press <code>Alt+Shift+S</code> to drag over unselectable text anywhere on screen—or hold <code>Shift</code> to snap straight onto an image.
          </p>
        </div>

        <ul className="rows vv-snip-rows">
          {SNIP_MODES.map((item) => (
            <li
              key={item.id}
              className={mode === item.id ? "is-on" : ""}
              onClick={() => pick(item.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === "Enter" && pick(item.id)}
            >
              <span className="rows__name">
                {item.label}
                <small>{item.sub}</small>
              </span>
              <span className="rows__value mono">{item.num}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* De-boxed: sits directly on the dark ground — zero outer wrapper box */}
      <div className="span-7 start-6 vv-snip-open">
        <div className="vv-menu-canvas">
          <div className="vv-menu-head">
            <span>珈琲 喫茶 かもめ · KYOTO</span>
            <span className="mono">MENU.JPG · UNSELECTABLE</span>
          </div>

          <div className={`vv-menu-region ${active.target === "top" ? "is-locked" : "is-dim"}`}>
            {active.target === "top" && (
              <motion.div
                layoutId="snipReticle"
                className="vv-reticle-frame"
                transition={{ type: "spring", stiffness: 360, damping: 32 }}
              >
                <span className="vv-reticle-corner tl" />
                <span className="vv-reticle-corner tr" />
                <span className="vv-reticle-corner bl" />
                <span className="vv-reticle-corner br" />
                <span className="vv-reticle-dim mono">{active.dim} · Alt+Shift+S</span>
                <span key={mode} className="vv-scan-beam" aria-hidden="true" />
              </motion.div>
            )}
            <div className="vv-menu-line">
              <span>抹茶ラテ（ホット・アイス）</span>
              <b>¥680</b>
            </div>
            <div className="vv-menu-line">
              <span>黒蜜きな粉トースト</span>
              <b>¥820</b>
            </div>
          </div>

          <div className={`vv-menu-region ${active.target === "bottom" ? "is-locked" : "is-dim"}`}>
            {active.target === "bottom" && (
              <motion.div
                layoutId="snipReticle"
                className="vv-reticle-frame"
                transition={{ type: "spring", stiffness: 360, damping: 32 }}
              >
                <span className="vv-reticle-corner tl" />
                <span className="vv-reticle-corner tr" />
                <span className="vv-reticle-corner bl" />
                <span className="vv-reticle-corner br" />
                <span className="vv-reticle-dim mono">{active.dim} · Alt+Shift+S</span>
                <span key={mode} className="vv-scan-beam" aria-hidden="true" />
              </motion.div>
            )}
            <div className="vv-menu-line">
              <span>本日のハンドドリップ（深煎り）</span>
              <b>¥620</b>
            </div>
            <div className="vv-menu-foot-note">※ 税込価格 · オーツミルク変更 +¥80</div>
          </div>

          <div className="vv-snip-bar" role="tablist" aria-label="Snip actions">
            <Logo size={15} id="snipLogo" />
            {SNIP_MODES.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={mode === item.id}
                className={`vv-snip-btn ${mode === item.id ? "is-on" : ""}`}
                onClick={() => pick(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={active.id}
            className="vv-snip-out"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2 }}
            aria-live="polite"
          >
            <div className="vv-snip-out-top">
              <span className="vv-snip-badge">{active.badge}</span>
              <span className="mono">{active.meta}</span>
            </div>
            <div className="vv-snip-out-title">{active.title}</div>
            <p className="vv-snip-out-body">{active.body}</p>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
