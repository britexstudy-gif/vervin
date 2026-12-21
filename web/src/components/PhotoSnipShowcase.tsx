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
    sub: "Natural English from travel boards, slides, and PDFs",
    target: "top",
    dim: "312 × 94 px",
    badge: "Spanish → English",
    title: "AVE 3082 to Madrid · Departs 16:40 · Gate B12",
    body: "Boarding closes 5 minutes before departure (Embarque cerrado 5 min antes).",
    meta: "240 ms · Read directly from pixels",
  },
  {
    id: "explain",
    num: "02",
    label: "Explain",
    sub: "Unpack unfamiliar terms, fare rules, and labels",
    target: "top",
    dim: "312 × 94 px",
    badge: "Travel & ticket note",
    title: "AVE (Alta Velocidad Española)",
    body: "Spain's high-speed rail service — requires luggage security screening before reaching Gate B12.",
    meta: "Explained directly from the crop",
  },
  {
    id: "ocr",
    num: "03",
    label: "Copy OCR",
    sub: "Extract clean text straight to your clipboard",
    target: "bottom",
    dim: "286 × 52 px",
    badge: "Plain text extracted",
    title: "EQUIPAJE DE MANO INCLUIDO · CAMBIO SIN COSTO HASTA 24H",
    body: "Clean UTF-8 text copied to your clipboard or sent straight to Cited Search.",
    meta: "55 characters · 1-click copy",
  },
  {
    id: "ask",
    num: "04",
    label: "Ask",
    sub: "Ask any follow-up question about the cropped region",
    target: "bottom",
    dim: "286 × 52 px",
    badge: "Q: Can I reschedule this ticket for free?",
    title: "Yes — free ticket changes are allowed up to 24 hours before departure.",
    body: "Reads the bottom fare policy ('Cambio sin costo hasta 24h') directly from the screenshot.",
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

      <div className="span-7 start-6 vv-snip-open">
        <div className="vv-menu-canvas">
          <div className="vv-menu-head">
            <span>BARCELONA SANTS · RENFE</span>
            <span className="mono">TICKET.PDF · UNSELECTABLE</span>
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
              <span>AVE 3082 · MADRID PUERTA DE ATOCHA</span>
              <b>16:40</b>
            </div>
            <div className="vv-menu-line">
              <span>PUERTA B12 · EMBARQUE CERRADO 5 MIN ANTES</span>
              <b>COCHE 04</b>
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
              <span>EQUIPAJE DE MANO INCLUIDO</span>
              <b>TARIFA ELIGE</b>
            </div>
            <div className="vv-menu-foot-note">CAMBIO SIN COSTO HASTA 24H ANTES DE LA SALIDA</div>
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
