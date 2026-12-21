import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bookmark,
  Camera,
  Check,
  Copy,
  Globe,
  Languages,
  PenLine,
  Search,
  Sparkles,
  Volume2,
} from "lucide-react";
import { Logo } from "./Logo";

type HeroTool = "translate" | "rewrite" | "snip" | "search";
type HeroTone = "Natural" | "Formal" | "Concise";

const HERO_TOOLS: {
  id: HeroTool;
  label: string;
  pillLabel: string;
  icon: typeof Languages;
  sourceLabel: string;
  beforeText: string;
  sourceText: string;
  afterText: string;
  langBadge: string;
  ms: string;
  outputs: Record<HeroTone, string>;
  noteTitle: string;
  noteBody: string;
  speechLang: string;
}[] = [
  {
    id: "translate",
    label: "Translate",
    pillLabel: "Translate",
    icon: Languages,
    sourceLabel: "Spanish · El País",
    beforeText: "En su última entrevista, la arquitecta explicó: ",
    sourceText: "A veces hay que dar el primer paso aunque el camino no esté claro.",
    afterText: " Una lección útil para cualquier proyecto.",
    langBadge: "Spanish → English",
    ms: "172 ms",
    outputs: {
      Natural: "Sometimes you have to take the first step even when the path isn't clear.",
      Formal: "At times, one must take the initial step even when the path ahead remains uncertain.",
      Concise: "Take the first step, even when the path is unclear.",
    },
    noteTitle: "dar el primer paso",
    noteBody: "Literally 'to give the first step' — rendered naturally as 'take the first step'.",
    speechLang: "es-ES",
  },
  {
    id: "rewrite",
    label: "Rewrite",
    pillLabel: "Rewrite",
    icon: PenLine,
    sourceLabel: "Gmail · Reply draft",
    beforeText: "Hi Maria — ",
    sourceText: "Sorry for late reply, can we push meeting to Friday afternoon?",
    afterText: " Let me know what time works best for your team.",
    langBadge: "Inline Rewrite",
    ms: "148 ms",
    outputs: {
      Natural: "Sorry for the delayed reply — could we move our meeting to Friday afternoon?",
      Formal: "Apologies for the delay in responding. Would Friday afternoon work to reschedule our meeting?",
      Concise: "Sorry for the delay — can we move our meeting to Friday afternoon?",
    },
    noteTitle: "Polished phrasing & tone",
    noteBody: "Ready for 1-click Replace inside Gmail, Slack, Notion, or Google Docs.",
    speechLang: "en-US",
  },
  {
    id: "snip",
    label: "Photo Snip",
    pillLabel: "Snip",
    icon: Camera,
    sourceLabel: "Italian · Station board (288 × 84 px)",
    beforeText: "Snipped directly from unselectable station photo: ",
    sourceText: "MILANO CENTRALE · FR 9624 · BINARIO 14 · PARTENZA 14:25 · RITARDO +10 MIN",
    afterText: "",
    langBadge: "Photo OCR",
    ms: "238 ms",
    outputs: {
      Natural: "Milano Centrale · Frecciarossa 9624 · Platform 14 · Departs 14:25 (10 min delay).",
      Formal: "Departure notice: Train FR 9624 from Milano Centrale, Platform 14 at 14:25 (delayed 10 minutes).",
      Concise: "FR 9624 · Platform 14 · 14:25 (+10m delay).",
    },
    noteTitle: "Binario / Ritardo",
    noteBody: "Extracted directly from unselectable image pixels via Alt+Shift+S.",
    speechLang: "it-IT",
  },
  {
    id: "search",
    label: "Cited Search",
    pillLabel: "Search",
    icon: Search,
    sourceLabel: "ArXiv · Memory study",
    beforeText: "Students retained 2.4× more vocabulary when scheduling reviews via ",
    sourceText: "spaced repetition",
    afterText: " instead of cramming before an exam.",
    langBadge: "Wikipedia [1]",
    ms: "305 ms",
    outputs: {
      Natural: "Spaced repetition schedules reviews at widening intervals right before forgetting, improving long-term recall [1].",
      Formal: "Spaced repetition is an evidence-based learning method exploiting the spacing effect via expanding review intervals [1].",
      Concise: "Reviewing at expanding intervals beats cramming for long-term recall [1].",
    },
    noteTitle: "[1] Spaced repetition — Wikipedia",
    noteBody: "Verified beside the paragraph with clickable citations — no extra browser tabs.",
    speechLang: "en-US",
  },
];

const APP_MARKS = [
  { name: "Gmail", src: "/assets/icons/gmail.svg" },
  { name: "Notion", src: "/assets/icons/notion.svg" },
  { name: "Google Docs", src: "/assets/icons/google-docs.svg" },
  { name: "Slack", src: "/assets/icons/slack.svg" },
  { name: "Figma", src: "/assets/icons/figma.svg" },
];

export function HeroShowcase() {
  const [toolId, setToolId] = useState<HeroTool>("translate");
  const [tone, setTone] = useState<HeroTone>("Natural");
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  const active = HERO_TOOLS.find((t) => t.id === toolId) || HERO_TOOLS[0];

  function selectTool(id: HeroTool) {
    setToolId(id);
    setCopied(false);
    setSaved(false);
  }

  function handleCopy() {
    navigator.clipboard?.writeText(active.outputs[tone]).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  }

  function handleSpeak() {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(active.outputs[tone]);
    u.lang = "en-US";
    u.onstart = () => setSpeaking(true);
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(u);
  }

  return (
    <div className="vv-ui-stage">
      {/* Left UI Component: Floating Highlight & Quick Pill */}
      <motion.div
        className="vv-ui-side vv-ui-side--left"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="vv-comp-card">
          <div className="vv-comp-head">
            <span className="vv-comp-dot" />
            <span>{active.sourceLabel}</span>
          </div>
          <p className="vv-comp-quote">
            <span className="vv-comp-ctx">{active.beforeText}</span>
            <mark className="vv-comp-hl">{active.sourceText}</mark>
            <span className="vv-comp-ctx">{active.afterText}</span>
          </p>
          <div className="vv-comp-pill">
            <Logo size={13} id="hSideLogo" />
            {HERO_TOOLS.map((t) => (
              <button
                key={t.id}
                type="button"
                className={toolId === t.id ? "is-on" : ""}
                onClick={() => selectTool(t.id)}
              >
                {t.pillLabel}
              </button>
            ))}
          </div>
        </div>

        <div className="vv-comp-strip">
          <span className="vv-comp-strip-lbl">Works inside</span>
          <div className="vv-comp-icons">
            {APP_MARKS.map((app) => (
              <span key={app.name} className="vv-comp-ico" title={app.name}>
                <img src={app.src} alt={app.name} width={16} height={16} />
              </span>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Centerpiece UI Component: Real Vervin Interactive Floating Card */}
      <motion.div
        className="vv-ui-main"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="vv-ui-main-head">
          <div className="vv-ui-main-brand">
            <Logo size={20} id="heroMainLogo" />
            <span>Vervin</span>
            <span className="vv-ui-badge">{active.langBadge}</span>
          </div>

          <div className="vv-ui-seg" role="tablist" aria-label="Vervin modes">
            {HERO_TOOLS.map((t) => {
              const Icon = t.icon;
              const isOn = toolId === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={isOn}
                  className={`vv-ui-seg-btn ${isOn ? "is-on" : ""}`}
                  onClick={() => selectTool(t.id)}
                >
                  <Icon size={13} />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="vv-ui-main-body">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${toolId}-${tone}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="vv-ui-result-block"
            >
              <div className="vv-ui-result-text">{active.outputs[tone]}</div>
              <div className="vv-ui-note">
                <Sparkles size={14} className="vv-ui-note-ico" />
                <div>
                  <strong>{active.noteTitle}</strong>
                  <span>{active.noteBody}</span>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="vv-ui-main-foot">
          {toolId === "snip" ? (
            <span className="vv-hero-kbd mono" style={{ marginLeft: 0 }}>Alt + Shift + S · Photo OCR</span>
          ) : (
            <div className="vv-ui-tones" role="group" aria-label="Tone">
              {(["Natural", "Formal", "Concise"] as HeroTone[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  className={`vv-ui-tone ${tone === t ? "is-on" : ""}`}
                  onClick={() => setTone(t)}
                >
                  {t}
                </button>
              ))}
            </div>
          )}

          <div className="vv-ui-actions">
            <button type="button" className="vv-ui-icon-btn" onClick={handleSpeak} title="Listen">
              <Volume2 size={14} />
              <span>{speaking ? "Speaking…" : "Listen"}</span>
            </button>
            <button type="button" className="vv-ui-icon-btn" onClick={handleCopy} title="Copy">
              {copied ? <Check size={14} /> : <Copy size={14} />}
              <span>{copied ? "Copied" : "Copy"}</span>
            </button>
            <button
              type="button"
              className={`vv-ui-icon-btn vv-ui-icon-btn--ink ${saved ? "is-saved" : ""}`}
              onClick={() => setSaved((v) => !v)}
            >
              {saved ? <Check size={14} /> : <Bookmark size={14} />}
              <span>{saved ? "Saved" : "Save"}</span>
            </button>
          </div>
        </div>
      </motion.div>

      {/* Right UI Component: Live Phrasebook & Telemetry Widget */}
      <motion.div
        className="vv-ui-side vv-ui-side--right"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="vv-comp-card">
          <div className="vv-comp-head">
            <Globe size={13} />
            <span>Saved phrasebook</span>
            <span className="vv-comp-chip mono">Anki CSV</span>
          </div>
          <ul className="vv-comp-list">
            <li>
              <strong>dar el primer paso</strong>
              <span>take the first step · ES</span>
            </li>
            <li>
              <strong>prendre son temps</strong>
              <span>take one&rsquo;s time · FR</span>
            </li>
            <li>
              <strong>auf den Punkt bringen</strong>
              <span>get straight to the point · DE</span>
            </li>
          </ul>
        </div>

        <div className="vv-comp-metrics">
          <div>
            <strong>{active.ms}</strong>
            <span>Response</span>
          </div>
          <div>
            <strong>14</strong>
            <span>Languages</span>
          </div>
          <div>
            <strong>30/day</strong>
            <span>Free tier</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
