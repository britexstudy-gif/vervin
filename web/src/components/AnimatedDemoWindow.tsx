import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Logo } from "./Logo";

export type DemoId = "idiom" | "rewrite" | "snip" | "search";
type CursorKind = "arrow" | "ibeam" | "crosshair" | "hand";
type StagePhase = "idle" | "selecting" | "pill" | "loading" | "result" | "applied";

const CURSOR_SVGS: Record<CursorKind, ReactNode> = {
  arrow: (
    <svg viewBox="0 0 22 22" width="22" height="22" aria-hidden="true">
      <path
        d="M4.5 2.6v14.2c0 .55.65.82 1.02.42l3.45-3.45 2.4 5.3c.14.32.52.46.84.31l1.75-.78c.32-.14.46-.52.31-.84l-2.38-5.16 4.72-.34c.54-.04.76-.7.34-1.05L5.48 2.2C5.08 1.88 4.5 2.15 4.5 2.6Z"
        fill="#161513"
        stroke="#ffffff"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  ),
  hand: (
    <svg viewBox="0 0 22 22" width="22" height="22" aria-hidden="true">
      <path
        d="M8.5 3.5a1.3 1.3 0 0 1 2.6 0v5.1h.6a1.3 1.3 0 0 1 2.4.5h.5a1.3 1.3 0 0 1 2.3.7v4.3c0 2.9-2.2 5.1-5 5.1h-1.4c-2.2 0-3.7-1.1-4.8-3.1l-2.1-3.8a1.3 1.3 0 0 1 2.1-1.5l1.6 1.6V3.5Z"
        fill="#161513"
        stroke="#ffffff"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
    </svg>
  ),
  ibeam: (
    <svg viewBox="0 0 22 22" width="22" height="22" aria-hidden="true">
      <path
        d="M7.5 3.5h7M7.5 18.5h7M11 3.5v15"
        fill="none"
        stroke="#ffffff"
        strokeWidth="3.6"
        strokeLinecap="round"
      />
      <path
        d="M7.5 3.5h7M7.5 18.5h7M11 3.5v15"
        fill="none"
        stroke="#161513"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  ),
  crosshair: (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
      <path d="M12 2v20M2 12h20" stroke="#ffffff" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M12 2v20M2 12h20" stroke="#5b21b6" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="12" cy="12" r="2.2" fill="#ffffff" stroke="#5b21b6" strokeWidth="1.4" />
    </svg>
  ),
};

export const DEMO_SCENES: {
  id: DemoId;
  tab: string;
  url: string;
  actionWord: string;
  langPill: string;
  ms: string;
  result: string;
  noteTitle: string;
  noteBody: string;
}[] = [
  {
    id: "idiom",
    tab: "Highlight & Translate",
    url: "notion.so/reading-notes/kyoto",
    actionWord: "Translate",
    langPill: "Japanese → English",
    ms: "180 ms",
    result: "Let's treasure every once-in-a-lifetime encounter and be grateful for today's meeting.",
    noteTitle: "一期一会 (ichigo ichie)",
    noteBody: "Literally 'one lifetime, one meeting' — reminds readers each gathering happens once.",
  },
  {
    id: "rewrite",
    tab: "Rewrite in Gmail",
    url: "mail.google.com/mail/u/0/#compose",
    actionWord: "Rewrite",
    langPill: "Natural tone",
    ms: "160 ms",
    result: "We planned to ship the update yesterday, but the API kept timing out.",
    noteTitle: "3 fixes · Ready to replace",
    noteBody: "Fixed past tense ('planned to ship'), verb agreement ('kept'), and capitalized 'API'.",
  },
  {
    id: "snip",
    tab: "Photo Snip OCR",
    url: "travel-kyoto.jp/cafes/kamome",
    actionWord: "Translate",
    langPill: "Photo OCR · 312 × 94 px",
    ms: "280 ms",
    result: "Matcha Latte (Hot / Iced) ¥680 · Brown Sugar Kinako Toast ¥820 · Tax included.",
    noteTitle: "税込価格 (zeikomi kakaku)",
    noteBody: "Read straight from an unselectable café signboard photo via Alt+Shift+S.",
  },
  {
    id: "search",
    tab: "Cited Search",
    url: "arxiv.org/abs/memory-recall",
    actionWord: "Search",
    langPill: "Wikipedia [1]",
    ms: "320 ms",
    result: "Spaced repetition schedules reviews at widening intervals right before forgetting, boosting long-term recall [1].",
    noteTitle: "[1] Spaced repetition — Wikipedia",
    noteBody: "Verified right beside the paper with clickable citations — zero extra browser tabs.",
  },
];

// Smooth quintic ease-in-out for organic human wrist velocity
function easeInOutQuint(t: number): number {
  return t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2;
}

// Gentle ease-out for dragging selections & snips
function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

interface AnimatedDemoWindowProps {
  demoId: DemoId;
  onSelectDemo: (id: DemoId) => void;
}

export function AnimatedDemoWindow({ demoId, onSelectDemo }: AnimatedDemoWindowProps) {
  const [phase, setPhase] = useState<StagePhase>("idle");
  const [autoPlay, setAutoPlay] = useState(true);
  const [stepCaption, setStepCaption] = useState("Reading page…");
  const [shortcutHud, setShortcutHud] = useState<string | null>(null);
  const [hlProgress, setHlProgress] = useState(0); // 0..1 locked 1:1 to I-beam drag
  const [snipRect, setSnipRect] = useState({ w: 0, h: 0, visible: false }); // 0..100% locked 1:1 to crosshair drag
  const [streamWords, setStreamWords] = useState(999);
  const [hoveredTarget, setHoveredTarget] = useState<string | null>(null);
  const [pressedTarget, setPressedTarget] = useState<string | null>(null);
  const [ring, setRing] = useState({ x: 80, y: 120, tick: 0 });
  const [cursorKind, setCursorKind] = useState<CursorKind>("arrow");
  const [cursorVisible, setCursorVisible] = useState(false);
  const [cursorDown, setCursorDown] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const cursorElRef = useRef<HTMLSpanElement | null>(null);
  const cursorPosRef = useRef({ x: 76, y: 240 });
  const onSelectRef = useRef(onSelectDemo);
  onSelectRef.current = onSelectDemo;

  const scene = DEMO_SCENES.find((s) => s.id === demoId) || DEMO_SCENES[0];
  const allWords = scene.result.split(" ");
  const visibleResult = allWords.slice(0, streamWords).join(" ");

  // Stream words smoothly whenever result phase opens
  useEffect(() => {
    if (phase !== "result" && phase !== "applied") return;
    if (!autoPlay) {
      setStreamWords(999);
      return;
    }
    setStreamWords(1);
    let count = 1;
    const total = allWords.length;
    const id = window.setInterval(() => {
      count += 2;
      if (count >= total) {
        setStreamWords(total);
        window.clearInterval(id);
      } else {
        setStreamWords(count);
      }
    }, 36);
    return () => window.clearInterval(id);
  }, [phase, demoId, autoPlay]);

  // 60fps curved Bezier cursor & drag-locked choreography
  useEffect(() => {
    if (!autoPlay) {
      setCursorVisible(false);
      setCursorDown(false);
      setHoveredTarget(null);
      setPressedTarget(null);
      setShortcutHud(null);
      setHlProgress(1);
      setSnipRect({ w: 100, h: 100, visible: true });
      setPhase("result");
      setStreamWords(999);
      setStepCaption("Interactive preview");
      return;
    }
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setHlProgress(1);
      setSnipRect({ w: 100, h: 100, visible: true });
      setPhase("result");
      setStreamWords(999);
      return;
    }

    let alive = true;
    const timers: number[] = [];
    const rafs: number[] = [];

    const wait = (ms: number) =>
      new Promise<void>((resolve) => {
        const id = window.setTimeout(resolve, ms);
        timers.push(id);
      });

    const setCursorXY = (x: number, y: number) => {
      cursorPosRef.current = { x, y };
      if (cursorElRef.current) {
        cursorElRef.current.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      }
    };

    // Organic quadratic Bezier glide with distance-adaptive duration & subtle wrist arc
    const moveCursor = (
      tx: number,
      ty: number,
      opts?: {
        duration?: number;
        arc?: number;
        linear?: boolean;
        onProgress?: (t: number, x: number, y: number) => void;
      }
    ) =>
      new Promise<void>((resolve) => {
        const sx = cursorPosRef.current.x;
        const sy = cursorPosRef.current.y;
        const dx = tx - sx;
        const dy = ty - sy;
        const dist = Math.hypot(dx, dy);
        const dur = opts?.duration ?? Math.max(320, Math.min(720, dist * 1.45));
        const arcMag = opts?.arc ?? Math.min(34, dist * 0.14);
        // Perpendicular control point for natural slight wrist curve
        const nx = dist > 1 ? -dy / dist : 0;
        const ny = dist > 1 ? dx / dist : 0;
        const cx = (sx + tx) * 0.5 + nx * arcMag;
        const cy = (sy + ty) * 0.5 + ny * arcMag;

        const start = performance.now();
        const frame = (now: number) => {
          if (!alive) return resolve();
          const raw = Math.min(1, (now - start) / Math.max(1, dur));
          const u = opts?.linear ? easeInOutCubic(raw) : easeInOutQuint(raw);
          const inv = 1 - u;
          const x = inv * inv * sx + 2 * inv * u * cx + u * u * tx;
          const y = inv * inv * sy + 2 * inv * u * cy + u * u * ty;
          setCursorXY(x, y);
          opts?.onProgress?.(u, x, y);
          if (raw < 1) {
            rafs.push(requestAnimationFrame(frame));
          } else {
            resolve();
          }
        };
        rafs.push(requestAnimationFrame(frame));
      });

    const getBox = (selector: string) => {
      const root = stageRef.current;
      if (!root) return null;
      const el = root.querySelector<HTMLElement>(selector);
      if (!el) return null;
      const rr = root.getBoundingClientRect();
      const er = el.getBoundingClientRect();
      if (!er.width || !er.height) return null;
      return {
        left: er.left - rr.left,
        top: er.top - rr.top,
        width: er.width,
        height: er.height,
        cx: er.left - rr.left + er.width * 0.5,
        cy: er.top - rr.top + er.height * 0.52,
      };
    };

    const clickEl = async (selector: string, tag: string) => {
      const box = getBox(selector);
      if (!box || !alive) return;
      setCursorKind("arrow");
      await moveCursor(box.cx, box.cy, { arc: 18 });
      if (!alive) return;
      setCursorKind("hand");
      setHoveredTarget(tag);
      await wait(120);
      if (!alive) return;
      setCursorDown(true);
      setPressedTarget(tag);
      setRing((r) => ({ x: box.cx, y: box.cy, tick: r.tick + 1 }));
      await wait(135);
      if (!alive) return;
      setCursorDown(false);
      setPressedTarget(null);
      setHoveredTarget(null);
    };

    const runScene = async (id: DemoId) => {
      if (!alive) return;
      onSelectRef.current(id);
      setPhase("idle");
      setHlProgress(0);
      setSnipRect({ w: 0, h: 0, visible: false });
      setShortcutHud(null);
      setHoveredTarget(null);
      setPressedTarget(null);
      setCursorKind("arrow");
      setCursorVisible(true);
      setStepCaption(id === "snip" ? "1. Viewing image on page" : "1. Reading page");

      // Natural entry drift
      setCursorXY(64, 290);
      await moveCursor(116, 240, { duration: 480, arc: -12 });
      await wait(320);
      if (!alive) return;

      if (id === "snip") {
        // Flash Alt+Shift+S shortcut HUD & switch to precision crosshair!
        setShortcutHud("Alt + Shift + S");
        setCursorKind("crosshair");
        setStepCaption("2. Alt + Shift + S · Dragging snip box");
        const box = getBox("[data-snip-zone]");
        if (box) {
          const sx = box.left + 10;
          const sy = box.top + 34;
          const ex = box.left + box.width - 10;
          const ey = box.top + box.height - 10;
          await moveCursor(sx, sy, { duration: 480, arc: 16 });
          if (!alive) return;
          setPhase("selecting");
          setCursorDown(true);
          setSnipRect({ w: 2, h: 2, visible: true });
          await wait(100);
          if (!alive) return;
          // 1:1 locked diagonal drag — reticle tracks the crosshair tip every single frame!
          await moveCursor(ex, ey, {
            duration: 760,
            arc: 0,
            linear: true,
            onProgress: (u) => {
              setSnipRect({ w: Math.max(2, u * 100), h: Math.max(2, u * 100), visible: true });
            },
          });
          if (!alive) return;
          setCursorDown(false);
          setRing((r) => ({ x: ex, y: ey, tick: r.tick + 1 }));
          setShortcutHud(null);
        }
      } else {
        // Move to start of text -> switch to I-beam -> drag-highlight 1:1 with cursor!
        const box = getBox("[data-hl-target]");
        if (box) {
          const sx = box.left + 4;
          const sy = box.top + Math.min(14, box.height * 0.42);
          const ex = box.left + box.width - 6;
          const ey = box.top + box.height - Math.min(12, box.height * 0.35);
          await moveCursor(sx, sy, { duration: 500, arc: -16 });
          if (!alive) return;
          setCursorKind("ibeam");
          setStepCaption("2. Highlighting selection");
          await wait(110);
          if (!alive) return;
          setPhase("selecting");
          setCursorDown(true);
          // 1:1 locked text highlight paint directly behind the moving I-beam!
          await moveCursor(ex, ey, {
            duration: 740,
            arc: 0,
            linear: true,
            onProgress: (u) => setHlProgress(u),
          });
          if (!alive) return;
          setCursorDown(false);
        }
      }

      // 3. Vervin floating pill springs open right next to the selection
      setPhase("pill");
      setCursorKind("arrow");
      setStepCaption("3. Vervin pill pops open");
      await wait(260);
      if (!alive) return;

      // 4. Cursor glides onto the pill button and clicks it with ripple + press
      await clickEl("[data-pill-action]", "pill");
      if (!alive) return;

      // 5. Vervin card springs open with snappy shimmer, then streams result
      setPhase("loading");
      setCursorKind("arrow");
      setStepCaption("4. Vervin opens beside text…");
      // Drift cursor naturally off to the side so it doesn't cover text
      moveCursor(cursorPosRef.current.x + 28, cursorPosRef.current.y + 34, { duration: 360, arc: 8 });
      await wait(340);
      if (!alive) return;

      setPhase("result");
      setStepCaption(id === "snip" ? "5. Photo text translated in 280 ms" : "5. Ready right beside the page");
      await wait(1400);
      if (!alive) return;

      // 6. For Gmail Rewrite, cursor glides smoothly to Replace in place and clicks it!
      if (id === "rewrite") {
        await clickEl("[data-card-replace]", "replace");
        if (!alive) return;
        setPhase("applied");
        setCursorKind("arrow");
        setStepCaption("6. Replaced directly in Gmail ✓");
        await moveCursor(cursorPosRef.current.x + 36, cursorPosRef.current.y + 20, { duration: 380, arc: 10 });
        await wait(1450);
      } else {
        await wait(900);
      }
    };

    const order: DemoId[] = ["idiom", "rewrite", "snip", "search"];
    const startIdx = Math.max(0, order.indexOf(demoId));

    const loopAll = async () => {
      let i = startIdx;
      while (alive) {
        await runScene(order[i % order.length]);
        i += 1;
      }
    };

    loopAll();

    return () => {
      alive = false;
      timers.forEach((id) => window.clearTimeout(id));
      rafs.forEach((id) => cancelAnimationFrame(id));
    };
  }, [autoPlay]);

  function pickScene(id: DemoId) {
    onSelectDemo(id);
    if (!autoPlay) {
      setHlProgress(1);
      setSnipRect({ w: 100, h: 100, visible: true });
      setPhase("result");
      setStreamWords(999);
    } else {
      setAutoPlay(false);
      window.setTimeout(() => setAutoPlay(true), 24);
    }
  }

  const showPill = phase === "pill";
  const showCard = phase === "loading" || phase === "result" || phase === "applied";
  const liveW = Math.round((snipRect.w / 100) * 312);
  const liveH = Math.round((snipRect.h / 100) * 94);

  return (
    <div className="vv-demo-shell">
      <div className="vv-demo-toolbar">
        <div className="vv-demo-pills" role="tablist" aria-label="Demo workflows">
          {DEMO_SCENES.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={demoId === s.id}
              className={`vv-demo-tab ${demoId === s.id ? "is-on" : ""}`}
              onClick={() => pickScene(s.id)}
            >
              <span className="mono">0{idx + 1}</span>
              <span>{s.tab}</span>
            </button>
          ))}
        </div>

        <button
          type="button"
          className="vv-demo-play"
          onClick={() => setAutoPlay((v) => !v)}
          aria-pressed={autoPlay}
        >
          <span className={`vv-demo-dot ${autoPlay ? "is-on" : ""}`} />
          <span>{autoPlay ? "Pause animation" : "Play animation"}</span>
        </button>
      </div>

      <div ref={stageRef} className="vv-demo-browser">
        <div className="vv-browser-bar">
          <span className="ui-dots" aria-hidden="true"><i /><i /><i /></span>
          <div className="vv-browser-url">
            <span>{scene.url}</span>
          </div>
          <span className="vv-demo-step-pill">{stepCaption}</span>
          <div className={`vv-browser-ext ${showCard ? "is-active" : ""}`}>
            <Logo size={15} id="demoBarLogo" />
            <span className="vv-ext-dot" />
          </div>
        </div>

        <div className={`vv-demo-stage ${demoId === "snip" && snipRect.visible ? "is-snip-dim" : ""}`}>
          <div className="vv-demo-page-content">
            {demoId === "idiom" && (
              <>
                <div className="vv-demo-kicker">Notion · Japanese Literature Notes</div>
                <h3 className="vv-demo-h">Tea ceremony hospitality</h3>
                <p className="vv-demo-p">
                  In 16th-century tea essays, Sen no Rikyū’s disciples wrote:{" "}
                  <mark
                    data-hl-target
                    className={`vv-demo-hl ${hlProgress > 0.02 ? "is-live" : ""}`}
                    style={{ ["--hl-pct" as string]: `${(hlProgress * 100).toFixed(1)}%` }}
                  >
                    「一期一会を大切にして、今日の出会いに感謝しましょう。」
                  </mark>{" "}
                  reminding hosts to treat every single gathering as unrepeatable.
                </p>
                <p className="vv-demo-p is-muted">
                  The phrase later entered everyday Japanese etiquette, architecture, and craft design.
                </p>
              </>
            )}

            {demoId === "rewrite" && (
              <>
                <div className="vv-demo-kicker">Gmail · Compose message</div>
                <h3 className="vv-demo-h">Subject: Release update for Thursday</h3>
                <p className="vv-demo-p">
                  Hi team, quick note before standup:{" "}
                  <mark
                    data-hl-target
                    className={`vv-demo-hl ${hlProgress > 0.02 ? "is-live" : ""} ${phase === "applied" ? "is-replaced" : ""}`}
                    style={{ ["--hl-pct" as string]: `${(hlProgress * 100).toFixed(1)}%` }}
                  >
                    {phase === "applied"
                      ? "We planned to ship the update yesterday, but the API kept timing out."
                      : "We was gonna shipped the update yesterday but the api keep timing out."}
                  </mark>{" "}
                  Let me know if you want to review the logs together.
                </p>
                <p className="vv-demo-p is-muted">Best, Alex</p>
              </>
            )}

            {demoId === "snip" && (
              <>
                <div className="vv-demo-kicker">Travel guide · Embedded photo (unselectable text)</div>
                <div className="vv-demo-photo-card" data-snip-zone>
                  <div className="vv-demo-photo-head">
                    <span>珈琲 喫茶 かもめ · KYOTO</span>
                    <span className="mono">JPG IMAGE</span>
                  </div>
                  <div className="vv-demo-photo-crop-zone">
                    <div className="vv-demo-photo-row">
                      <span>抹茶ラテ（ホット・アイス）</span>
                      <b>¥680</b>
                    </div>
                    <div className="vv-demo-photo-row">
                      <span>黒蜜きな粉トースト</span>
                      <b>¥820</b>
                    </div>
                    <div className="vv-demo-photo-sub">※ 税込価格 · オーツミルク変更 +¥80</div>

                    {/* 1:1 crosshair-locked live drag snip rectangle */}
                    {snipRect.visible && (
                      <div
                        className="vv-demo-snip-live"
                        style={{ width: `${snipRect.w}%`, height: `${snipRect.h}%` }}
                      >
                        <span className="vv-demo-snip-badge mono">
                          {liveW} × {liveH} px
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}

            {demoId === "search" && (
              <>
                <div className="vv-demo-kicker">ArXiv · Cognitive Psychology Review</div>
                <h3 className="vv-demo-h">Long-term vocabulary retention</h3>
                <p className="vv-demo-p">
                  Across 42 longitudinal studies, learners retained 2.4× more vocabulary when scheduling active recall through{" "}
                  <mark
                    data-hl-target
                    className={`vv-demo-hl ${hlProgress > 0.02 ? "is-live" : ""}`}
                    style={{ ["--hl-pct" as string]: `${(hlProgress * 100).toFixed(1)}%` }}
                  >
                    spaced repetition
                  </mark>{" "}
                  rather than rereading chapters the night before an exam.
                </p>
                <p className="vv-demo-p is-muted">
                  Intervals expand dynamically after each successful retrieval attempt.
                </p>
              </>
            )}

            {/* Floating Vervin pill — springs in crisp and unmounts cleanly (no ghost fade) */}
            <AnimatePresence>
              {showPill && (
                <motion.div
                  className="vv-float-pill"
                  initial={{ opacity: 0, y: 10, scale: 0.92 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.1 } }}
                  transition={{ type: "spring", stiffness: 520, damping: 32 }}
                >
                  <Logo size={14} id="demoPillLogo" />
                  <button
                    type="button"
                    data-pill-action
                    className={`is-primary ${hoveredTarget === "pill" ? "is-hov" : ""} ${pressedTarget === "pill" ? "is-press" : ""}`}
                  >
                    {scene.actionWord}
                  </button>
                  <span>Explain</span>
                  <span>Copy</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="vv-demo-card-slot">
            <AnimatePresence>
              {showCard && (
                <motion.div
                  key={demoId}
                  className="vv-pop-card"
                  initial={{ opacity: 0, y: 14, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.97, transition: { duration: 0.14 } }}
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                >
                  <div className="vv-app-card-head">
                    <span className="vv-app-card-brand">
                      <Logo size={16} id="demoPopLogo" />
                      <span>Vervin</span>
                    </span>
                    <span className="vv-app-pill">{scene.langPill}</span>
                  </div>

                  {phase === "loading" ? (
                    <div className="vv-pop-skel" aria-hidden="true">
                      <div className="skel skel-lg" />
                      <div className="skel skel-md" />
                      <div className="skel skel-box" />
                    </div>
                  ) : (
                    <>
                      <div className="vv-pop-result">{visibleResult}</div>
                      <motion.div
                        className="vv-app-note"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.24, delay: 0.14 }}
                      >
                        <strong>{scene.noteTitle}</strong>
                        <span>{scene.noteBody}</span>
                      </motion.div>
                      <div className="vv-pop-foot">
                        <span className="mono">{scene.ms}</span>
                        {demoId === "rewrite" ? (
                          <button
                            type="button"
                            data-card-replace
                            className={`vv-replace-btn ${phase === "applied" ? "is-done" : ""} ${hoveredTarget === "replace" ? "is-hov" : ""} ${pressedTarget === "replace" ? "is-press" : ""}`}
                            onClick={() => {
                              setAutoPlay(false);
                              setPhase((p) => (p === "applied" ? "result" : "applied"));
                            }}
                          >
                            {phase === "applied" ? "Replaced ✓" : "Replace in place"}
                          </button>
                        ) : (
                          <span className="vv-pop-saved">Ready to save · Anki CSV</span>
                        )}
                      </div>
                    </>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Keycap HUD overlay when Alt+Shift+S activates Photo Snip */}
        <AnimatePresence>
          {shortcutHud && (
            <motion.div
              className="vv-kbd-hud"
              initial={{ opacity: 0, y: 12, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.96 }}
              transition={{ type: "spring", stiffness: 460, damping: 30 }}
              aria-hidden="true"
            >
              <Logo size={14} id="hudLogo" />
              <span>Photo Snip</span>
              <kbd>{shortcutHud}</kbd>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Tactile double-ring click ripple */}
        {ring.tick > 0 && (
          <span
            key={ring.tick}
            className="vv-click-ring"
            style={{ transform: `translate3d(${ring.x}px, ${ring.y}px, 0)` }}
            aria-hidden="true"
          />
        )}

        {/* 60fps requestAnimationFrame curved-path cursor (Arrow / I-Beam / Crosshair / Hand) */}
        <span
          ref={cursorElRef}
          className={`vv-raf-cursor vv-raf-cursor--${cursorKind} ${cursorVisible ? "is-vis" : ""} ${cursorDown ? "is-down" : ""}`}
          aria-hidden="true"
        >
          {CURSOR_SVGS[cursorKind]}
        </span>
      </div>
    </div>
  );
}
