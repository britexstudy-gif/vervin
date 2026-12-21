import { useEffect, useState } from "react";
import { Logo } from "./Logo";

type SnipMode = "translate" | "explain" | "ocr" | "ask";

const SNIP_MODES: {
  id: SnipMode;
  num: string;
  label: string;
  sub: string;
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
    badge: "Japanese → English",
    title: "Matcha Latte (Hot / Iced) ¥680 · Kinako Toast ¥820",
    body: "Prices include consumption tax (税込価格). Seasonal roast available until 17:00.",
    meta: "290 ms · Detected vertical & horizontal kana",
  },
  {
    id: "explain",
    num: "02",
    label: "Explain",
    sub: "Unpack unfamiliar terms, labels, and abbreviations",
    badge: "Cultural & menu note",
    title: "黒蜜きな粉 (kuromitsu kinako)",
    body: "Okinawan dark brown sugar syrup paired with roasted soybean flour — a classic Kyoto café topping.",
    meta: "Explained directly from image pixels",
  },
  {
    id: "ocr",
    num: "03",
    label: "Copy OCR",
    sub: "Extract clean text straight to your clipboard",
    badge: "Plain text extracted",
    title: "抹茶ラテ（ホット・アイス）¥680 / 黒蜜きな粉トースト ¥820",
    body: "※ 税込価格 · 本日のハンドドリップ（深煎り）¥620 — ready to paste or send to Search.",
    meta: "42 characters · 1-click copy",
  },
  {
    id: "ask",
    num: "04",
    label: "Ask",
    sub: "Ask any follow-up question about the cropped region",
    badge: "Q: Is there a dairy-free option?",
    title: "Hand-drip coffee (深煎り ¥620) is naturally dairy-free.",
    body: "The menu notes oat milk substitution (+¥80) for the Matcha Latte on request.",
    meta: "Answered in context from the crop",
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
    }, 3800);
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

      <div className="span-7 start-6">
        <div className="vv-snip-stage">
          {/* Crafted unselectable Japanese café signboard / menu canvas */}
          <div className="vv-menu-canvas">
            <div className="vv-menu-head">
              <span>珈琲 喫茶 かもめ · KYOTO</span>
              <span className="mono">MENU.JPG · UNSELECTABLE</span>
            </div>

            <div className="vv-menu-faded">本日のハンドドリップ（深煎り）………… ¥620</div>

            {/* Active Vervin Snip Reticle */}
            <div className="vv-reticle">
              <span className="vv-reticle-corner tl" />
              <span className="vv-reticle-corner tr" />
              <span className="vv-reticle-corner bl" />
              <span className="vv-reticle-corner br" />
              <span className="vv-reticle-dim mono">312 × 94 px · Alt+Shift+S</span>
              <div className="vv-menu-line">
                <span>抹茶ラテ（ホット・アイス）</span>
                <b>¥680</b>
              </div>
              <div className="vv-menu-line">
                <span>黒蜜きな粉トースト</span>
                <b>¥820</b>
              </div>
              <div className="vv-menu-foot-note">※ 税込価格 · オーツミルク変更 +¥80</div>
            </div>

            {/* 4-mode Snip Action Pill */}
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

          {/* Live extracted output card */}
          <div className="vv-snip-out" aria-live="polite">
            <div className="vv-snip-out-top">
              <span className="vv-snip-badge">{active.badge}</span>
              <span className="mono">{active.meta}</span>
            </div>
            <div className="vv-snip-out-title">{active.title}</div>
            <p className="vv-snip-out-body">{active.body}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
