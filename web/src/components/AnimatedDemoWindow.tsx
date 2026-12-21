import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Logo } from "./Logo";

export type DemoId = "idiom" | "rewrite" | "snip" | "search";
type DemoTone = "Natural" | "Formal" | "Concise";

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

export const DEMO_CASES: Record<
  DemoId,
  {
    tab: string;
    rowTitle: string;
    rowSub: string;
    rowAge: string;
    avatar: string;
    tone: string;
    site: string;
    before: string;
    highlight: string;
    replacedHighlight?: string;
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
    site: "Gmail · Composer",
    before: "Hi team, quick update on the release: ",
    highlight: "We was gonna shipped the update yesterday but the api keep throwing weird timeout errors.",
    replacedHighlight: "We planned to ship the update yesterday, but the API kept throwing unexpected timeout errors.",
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

interface AnimatedDemoWindowProps {
  demoId: DemoId;
  onSelectDemo: (id: DemoId) => void;
  primaryTo: string;
}

export function AnimatedDemoWindow({ demoId, onSelectDemo, primaryTo }: AnimatedDemoWindowProps) {
  const [demoTone, setDemoTone] = useState<DemoTone>("Natural");
  const [replaced, setReplaced] = useState(false);
  const [snipFlash, setSnipFlash] = useState(false);
  const [autoPlay, setAutoPlay] = useState(true);
  const [cursor, setCursor] = useState({ x: 180, y: 120, visible: false, down: false });
  const [ring, setRing] = useState({ x: 180, y: 120, tick: 0 });

  const stageRef = useRef<HTMLDivElement | null>(null);
  const onSelectRef = useRef(onSelectDemo);
  onSelectRef.current = onSelectDemo;

  const activeDemo = DEMO_CASES[demoId];

  useEffect(() => {
    if (!autoPlay) {
      setCursor((c) => ({ ...c, visible: false, down: false }));
      return;
    }
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    let alive = true;
    const timers: number[] = [];
    const wait = (ms: number) =>
      new Promise<void>((resolve) => {
        const id = window.setTimeout(resolve, ms);
        timers.push(id);
      });

    const getCenter = (selector: string): [number, number] | null => {
      const root = stageRef.current;
      if (!root) return null;
      const el = root.querySelector<HTMLElement>(selector);
      if (!el) return null;
      const rr = root.getBoundingClientRect();
      const er = el.getBoundingClientRect();
      if (!er.width || !er.height) return null;
      return [er.left - rr.left + er.width * 0.52, er.top - rr.top + er.height * 0.55];
    };

    const glideAndClick = async (selector: string, action: () => void, holdAfter = 1350) => {
      if (!alive) return;
      const pt = getCenter(selector);
      if (!pt) {
        action();
        await wait(holdAfter);
        return;
      }
      const [x, y] = pt;
      setCursor({ x, y, visible: true, down: false });
      await wait(780);
      if (!alive) return;
      setCursor({ x, y, visible: true, down: true });
      setRing((r) => ({ x, y, tick: r.tick + 1 }));
      await wait(140);
      if (!alive) return;
      action();
      setCursor({ x, y, visible: true, down: false });
      await wait(holdAfter);
    };

    const runTour = async () => {
      await wait(700);
      while (alive) {
        // 1. Start on Idiom -> click Formal tone
        await glideAndClick('[data-demo-row="idiom"]', () => {
          onSelectRef.current("idiom");
          setDemoTone("Natural");
          setReplaced(false);
          setSnipFlash(false);
        }, 900);
        await glideAndClick('[data-demo-tone="Formal"]', () => {
          setDemoTone("Formal");
        }, 1250);

        // 2. Switch to Rewrite -> click Replace in place
        await glideAndClick('[data-demo-row="rewrite"]', () => {
          onSelectRef.current("rewrite");
          setDemoTone("Natural");
          setReplaced(false);
        }, 1000);
        await glideAndClick('[data-demo-replace]', () => {
          setReplaced(true);
        }, 1450);

        // 3. Switch to Photo Snip OCR -> flash crop reticle + switch to Concise
        await glideAndClick('[data-demo-row="snip"]', () => {
          onSelectRef.current("snip");
          setDemoTone("Natural");
          setSnipFlash(true);
        }, 1250);
        await glideAndClick('[data-demo-tone="Concise"]', () => {
          setDemoTone("Concise");
        }, 1200);

        // 4. Switch to Cited Search
        await glideAndClick('[data-demo-row="search"]', () => {
          onSelectRef.current("search");
          setDemoTone("Natural");
          setSnipFlash(false);
        }, 1650);
      }
    };

    runTour();

    return () => {
      alive = false;
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [autoPlay]);

  function userSelectDemo(id: DemoId) {
    setAutoPlay(false);
    setReplaced(false);
    setSnipFlash(id === "snip");
    onSelectDemo(id);
  }

  function userSelectTone(t: DemoTone) {
    setAutoPlay(false);
    setDemoTone(t);
  }

  function userToggleReplace() {
    setAutoPlay(false);
    setReplaced((v) => !v);
  }

  const displayPassageHighlight =
    demoId === "rewrite" && replaced && activeDemo.replacedHighlight
      ? activeDemo.replacedHighlight
      : activeDemo.highlight;

  return (
    <div ref={stageRef} className="ui ui-panel ui-win vv-app-frame fill">
      <div className="ui-win__bar">
        <span className="ui-dots" aria-hidden="true"><i /><i /><i /></span>
        <span className="ui-win__crumb">
          <Logo size={14} id="winLogo" />
          Vervin <i>/</i> <b>{activeDemo.tab}</b>
        </span>
        <span className="ui-spacer" />
        <button
          type="button"
          className="vv-demo-play"
          onClick={() => setAutoPlay((v) => !v)}
          aria-pressed={autoPlay}
        >
          <span className={`vv-demo-dot ${autoPlay ? "is-on" : ""}`} />
          <span>{autoPlay ? "Live walkthrough · Pause" : "Replay walkthrough"}</span>
        </button>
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
                data-demo-row={key}
                aria-selected={selected}
                className={`vv-app-row ${selected ? "is-on" : ""}`}
                onClick={() => userSelectDemo(key)}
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
              <mark
                className={`vv-app-hl ${demoId === "rewrite" && replaced ? "is-replaced" : ""} ${snipFlash ? "is-snip" : ""}`}
              >
                {displayPassageHighlight}
              </mark>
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
                    data-demo-tone={t}
                    className={`vv-tone-chip ${demoTone === t ? "is-on" : ""}`}
                    onClick={() => userSelectTone(t)}
                  >
                    {t}
                  </button>
                ))}
              </div>
              {demoId === "rewrite" ? (
                <button
                  type="button"
                  data-demo-replace
                  className={`vv-replace-btn ${replaced ? "is-done" : ""}`}
                  onClick={userToggleReplace}
                >
                  {replaced ? "Replaced ✓" : "Replace in place"}
                </button>
              ) : (
                <Link className="link" to={primaryTo}>Open in Web App</Link>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Real tasteskill vector cursor + expanding click ripple */}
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
  );
}
