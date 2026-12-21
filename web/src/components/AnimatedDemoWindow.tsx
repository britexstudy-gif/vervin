import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Logo } from "./Logo";

export type DemoId = "idiom" | "rewrite" | "snip" | "search";

type StagePhase =
  | "idle"       // Clean webpage — Vervin is completely closed!
  | "selecting"  // Cursor drags across text OR draws snip box on photo
  | "pill"       // Vervin floating pill pops open next to selection
  | "loading"    // Cursor clicked pill -> Vervin card opens with quick shimmer
  | "result"     // Vervin card shows full result
  | "applied";   // In Gmail: cursor clicked Replace -> text updates live!

const POINTER_SVG = (
  <svg viewBox="0 0 20 20" aria-hidden="true">
    <path
      d="M4.5 2.8v13.4c0 .5.6.7.9.4l3.2-3.1 2.2 4.9c.1.3.5.4.8.3l1.6-.7c.3-.1.4-.5.3-.8l-2.2-4.8 4.4-.3c.5 0 .7-.6.3-.9L5.4 2.4c-.4-.3-.9 0-.9.4Z"
      fill="#161513"
      stroke="#ffffff"
      strokeWidth="1.35"
      strokeLinejoin="round"
    />
  </svg>
);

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

interface AnimatedDemoWindowProps {
  demoId: DemoId;
  onSelectDemo: (id: DemoId) => void;
}

export function AnimatedDemoWindow({ demoId, onSelectDemo }: AnimatedDemoWindowProps) {
  const [phase, setPhase] = useState<StagePhase>("idle");
  const [autoPlay, setAutoPlay] = useState(true);
  const [stepCaption, setStepCaption] = useState("Reading page…");
  const [cursor, setCursor] = useState({ x: 80, y: 120, visible: false, down: false });
  const [ring, setRing] = useState({ x: 80, y: 120, tick: 0 });

  const stageRef = useRef<HTMLDivElement | null>(null);
  const onSelectRef = useRef(onSelectDemo);
  onSelectRef.current = onSelectDemo;

  const scene = DEMO_SCENES.find((s) => s.id === demoId) || DEMO_SCENES[0];

  useEffect(() => {
    if (!autoPlay) {
      setCursor((c) => ({ ...c, visible: false, down: false }));
      setPhase("result");
      setStepCaption("Interactive preview");
      return;
    }
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setPhase("result");
      return;
    }

    let alive = true;
    const timers: number[] = [];
    const wait = (ms: number) =>
      new Promise<void>((resolve) => {
        const id = window.setTimeout(resolve, ms);
        timers.push(id);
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

    const runScene = async (id: DemoId) => {
      if (!alive) return;
      onSelectRef.current(id);
      // 1. Clean webpage — Vervin completely closed!
      setPhase("idle");
      setStepCaption(id === "snip" ? "1. Viewing image on page (Vervin closed)" : "1. Reading webpage (Vervin closed)");
      setCursor({ x: 90, y: 260, visible: true, down: false });
      await wait(750);
      if (!alive) return;

      // 2. Cursor glides to target text or photo and physically drags across it
      const targetSel = id === "snip" ? "[data-snip-zone]" : "[data-hl-target]";
      const box = getBox(targetSel);
      if (box) {
        const sx = box.left + 8;
        const sy = box.top + 12;
        const ex = box.left + box.width - 10;
        const ey = box.top + box.height - 10;

        setCursor({ x: sx, y: sy, visible: true, down: false });
        setStepCaption(id === "snip" ? "2. Pressing Alt+Shift+S to snap photo…" : "2. Highlighting phrase on page…");
        await wait(620);
        if (!alive) return;

        // Press down & drag across
        setCursor({ x: sx, y: sy, visible: true, down: true });
        setPhase("selecting");
        await wait(90);
        if (!alive) return;

        setCursor({ x: ex, y: ey, visible: true, down: true });
        await wait(760);
        if (!alive) return;

        // Release mouse -> Vervin floating pill pops open!
        setCursor({ x: ex, y: ey, visible: true, down: false });
        setPhase("pill");
        setStepCaption("3. Vervin pill appears beside selection");
        await wait(480);
        if (!alive) return;
      } else {
        setPhase("pill");
        await wait(450);
      }

      // 3. Cursor glides onto the floating pill button and clicks it
      const pillBox = getBox("[data-pill-action]");
      if (pillBox) {
        setCursor({ x: pillBox.cx, y: pillBox.cy, visible: true, down: false });
        await wait(520);
        if (!alive) return;
        setCursor({ x: pillBox.cx, y: pillBox.cy, visible: true, down: true });
        setRing((r) => ({ x: pillBox.cx, y: pillBox.cy, tick: r.tick + 1 }));
        await wait(130);
        if (!alive) return;
        setCursor({ x: pillBox.cx, y: pillBox.cy, visible: true, down: false });
      }

      // 4. Vervin floating card opens with brief shimmer, then delivers answer
      setPhase("loading");
      setStepCaption("4. Vervin opens beside selection…");
      await wait(420);
      if (!alive) return;

      setPhase("result");
      setStepCaption(id === "snip" ? "5. Photo text translated in 280 ms" : "5. Answer ready right beside the page");
      await wait(1450);
      if (!alive) return;

      // 5. For Gmail Rewrite, cursor clicks Replace so the email text actually changes in place!
      if (id === "rewrite") {
        const repBox = getBox("[data-card-replace]");
        if (repBox) {
          setCursor({ x: repBox.cx, y: repBox.cy, visible: true, down: false });
          await wait(520);
          if (!alive) return;
          setCursor({ x: repBox.cx, y: repBox.cy, visible: true, down: true });
          setRing((r) => ({ x: repBox.cx, y: repBox.cy, tick: r.tick + 1 }));
          await wait(130);
          if (!alive) return;
          setCursor({ x: repBox.cx, y: repBox.cy, visible: true, down: false });
        }
        setPhase("applied");
        setStepCaption("6. Replaced directly inside Gmail draft ✓");
        await wait(1550);
      } else {
        await wait(850);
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
    };
  }, [autoPlay]);

  function pickScene(id: DemoId) {
    onSelectDemo(id);
    if (!autoPlay) {
      setPhase("result");
    } else {
      // Restart walkthrough from the clicked scene
      setAutoPlay(false);
      window.setTimeout(() => setAutoPlay(true), 20);
    }
  }

  const showSelection = phase !== "idle";
  const showPill = phase === "pill";
  const showCard = phase === "loading" || phase === "result" || phase === "applied";

  return (
    <div className="vv-demo-shell">
      {/* Single clean horizontal workflow bar (NO duplicate sidebar, NO vertical tower) */}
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

      {/* Authentic Chrome Browser Canvas where Vervin starts CLOSED, then pops open on action */}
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

        <div className={`vv-demo-stage ${demoId === "snip" && showSelection ? "is-snip-dim" : ""}`}>
          {/* Left/Main realistic webpage content */}
          <div className="vv-demo-page-content">
            {demoId === "idiom" && (
              <>
                <div className="vv-demo-kicker">Notion · Japanese Literature Notes</div>
                <h3 className="vv-demo-h">Tea ceremony hospitality</h3>
                <p className="vv-demo-p">
                  In 16th-century tea essays, Sen no Rikyū’s disciples wrote:{" "}
                  <mark data-hl-target className={`vv-demo-hl ${showSelection ? "is-swept" : ""}`}>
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
                    className={`vv-demo-hl ${showSelection ? "is-swept" : ""} ${phase === "applied" ? "is-replaced" : ""}`}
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
                  <div className="vv-demo-photo-row">
                    <span>抹茶ラテ（ホット・アイス）</span>
                    <b>¥680</b>
                  </div>
                  <div className="vv-demo-photo-row">
                    <span>黒蜜きな粉トースト</span>
                    <b>¥820</b>
                  </div>
                  <div className="vv-demo-photo-sub">※ 税込価格 · オーツミルク変更 +¥80</div>

                  <div className={`vv-demo-snip-box ${showSelection ? "is-drawn" : ""}`}>
                    <span className="vv-demo-snip-badge mono">312 × 94 px</span>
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
                  <mark data-hl-target className={`vv-demo-hl ${showSelection ? "is-swept" : ""}`}>
                    spaced repetition
                  </mark>{" "}
                  rather than rereading chapters the night before an exam.
                </p>
                <p className="vv-demo-p is-muted">
                  Intervals expand dynamically after each successful retrieval attempt.
                </p>
              </>
            )}

            {/* Step 3: Floating Vervin pill pops open RIGHT beside the selection when cursor releases */}
            <AnimatePresence>
              {showPill && (
                <motion.div
                  className="vv-float-pill"
                  initial={{ opacity: 0, y: 8, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.94 }}
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                >
                  <Logo size={14} id="demoPillLogo" />
                  <button type="button" data-pill-action className="is-primary">
                    {scene.actionWord}
                  </button>
                  <span>Explain</span>
                  <span>Copy</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Step 4: Floating Vervin Card — COMPLETELY HIDDEN until user clicks the pill! */}
          <div className="vv-demo-card-slot">
            <AnimatePresence>
              {showCard && (
                <motion.div
                  key={demoId}
                  className="vv-pop-card"
                  initial={{ opacity: 0, y: 12, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.97 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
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
                      <div className="vv-pop-result">{scene.result}</div>
                      <div className="vv-app-note">
                        <strong>{scene.noteTitle}</strong>
                        <span>{scene.noteBody}</span>
                      </div>
                      <div className="vv-pop-foot">
                        <span className="mono">{scene.ms}</span>
                        {demoId === "rewrite" ? (
                          <button
                            type="button"
                            data-card-replace
                            className={`vv-replace-btn ${phase === "applied" ? "is-done" : ""}`}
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

        {/* Real macOS pointer cursor + expanding click ripple */}
        {ring.tick > 0 && (
          <span
            key={ring.tick}
            className="ui-ring is-on"
            style={{ ["--at" as string]: `translate(${ring.x}px, ${ring.y}px)` }}
            aria-hidden="true"
          />
        )}
        <span
          className={`ui-pointer vv-demo-cursor ${cursor.visible ? "is-vis" : ""} ${cursor.down ? "is-down" : ""}`}
          style={{ transform: `translate(${cursor.x}px, ${cursor.y}px)` }}
          aria-hidden="true"
        >
          {POINTER_SVG}
        </span>
      </div>
    </div>
  );
}
