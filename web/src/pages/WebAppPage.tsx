import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Bookmark,
  Camera,
  Command,
  History,
  Languages,
  LogOut,
  Moon,
  PenLine,
  Search,
  Send,
  Sun,
  Volume2,
} from "lucide-react";
import { Logo } from "../components/Logo";
import { CommandPalette } from "../components/CommandPalette";
import { SpotlightCard } from "../components/reactbits/SpotlightCard";
import { useApp } from "../context/AppContext";
import {
  SAMPLES,
  TARGET_LANGUAGES,
  analyzePhoto,
  analyzeText,
  askFollowup,
  citedWebSearch,
  rewriteDraft,
} from "../lib/ai";
import type { AnalysisResult, FollowupMessage, PhotoMode, ToneOption, WorkspaceView } from "../types";

interface SessionHistoryItem {
  id: string;
  source: string;
  result: AnalysisResult;
  lang: string;
}

const VIEW_META: Record<WorkspaceView, { title: string; sub: string }> = {
  translate: { title: "Translate & Explain", sub: "Natural translation, pronunciation, idioms, and follow-up Q&A" },
  rewrite: { title: "Rewrite Studio", sub: "Polish emails, essays, and messages across four tones" },
  photo: { title: "Photo OCR", sub: "Extract, translate, or explain text inside screenshots, slides, and menus" },
  search: { title: "Cited Search", sub: "Verify terms and concepts with live sources in one calm view" },
  saved: { title: "Phrasebook", sub: "Your saved translations and notes — searchable and Anki CSV ready" },
};

function ResultSkeleton() {
  return (
    <div className="skel-stack" aria-busy="true" aria-label="Loading result">
      <div className="skel skel-lg" />
      <div className="skel skel-md" />
      <div className="skel skel-box" />
      <div className="skel skel-sm" />
      <div className="skel skel-sm" style={{ width: "62%" }} />
    </div>
  );
}

export function WebAppPage() {
  const navigate = useNavigate();
  const {
    session,
    signOut,
    plan,
    applyLicense,
    quotaUsed,
    consumeQuota,
    dark,
    toggleDark,
    targetLang,
    setTargetLang,
    phrases,
    addPhrase,
    removePhrase,
    clearPhrases,
    notify,
  } = useApp();

  const [view, setView] = useState<WorkspaceView>("translate");
  const [cmdOpen, setCmdOpen] = useState(false);
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [showKbModal, setShowKbModal] = useState(false);
  const [licenseInput, setLicenseInput] = useState("");
  const [licenseMsg, setLicenseMsg] = useState("");

  // 1. Translate state + session history
  const [trMode, setTrMode] = useState<"quick" | "explain">("quick");
  const [trInput, setTrInput] = useState("");
  const [trBusy, setTrBusy] = useState(false);
  const [trResult, setTrResult] = useState<AnalysisResult | null>(null);
  const [trHistory, setTrHistory] = useState<SessionHistoryItem[]>([]);
  const [followups, setFollowups] = useState<FollowupMessage[]>([]);
  const [followupInput, setFollowupInput] = useState("");

  // 2. Rewrite state
  const [rwTone, setRwTone] = useState<ToneOption>("Natural");
  const [rwInput, setRwInput] = useState("");
  const [rwBusy, setRwBusy] = useState(false);
  const [rwResult, setRwResult] = useState<AnalysisResult | null>(null);

  // 3. Photo OCR state
  const [phMode, setPhMode] = useState<PhotoMode>("translate");
  const [phDataUrl, setPhDataUrl] = useState("");
  const [phAsk, setPhAsk] = useState("");
  const [phBusy, setPhBusy] = useState(false);
  const [phResult, setPhResult] = useState<AnalysisResult | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  // 4. Cited Search state
  const [searchQuery, setSearchQuery] = useState("");
  const [searchBusy, setSearchBusy] = useState(false);
  const [searchResult, setSearchResult] = useState<AnalysisResult | null>(null);

  // 5. Phrasebook filter
  const [savedFilter, setSavedFilter] = useState("");

  const handleSignOut = useCallback(() => {
    signOut();
    navigate("/auth", { replace: true });
  }, [signOut, navigate]);

  const runTranslate = useCallback(
    async (overrideText?: string) => {
      const text = (overrideText ?? trInput).trim();
      if (!text || !consumeQuota()) return;
      setTrBusy(true);
      try {
        const res = await analyzeText(text.slice(0, plan.charLimit), targetLang, trMode, session?.token);
        setTrResult(res);
        setFollowups([]);
        setTrHistory((prev) => [{ id: String(Date.now()), source: text, result: res, lang: targetLang }, ...prev].slice(0, 6));
      } finally {
        setTrBusy(false);
      }
    },
    [trInput, consumeQuota, plan.charLimit, targetLang, trMode, session?.token]
  );

  const runRewrite = useCallback(
    async (overrideText?: string) => {
      const text = (overrideText ?? rwInput).trim();
      if (!text || !consumeQuota()) return;
      setRwBusy(true);
      try {
        const res = await rewriteDraft(text.slice(0, plan.charLimit), rwTone, session?.token);
        setRwResult(res);
      } finally {
        setRwBusy(false);
      }
    },
    [rwInput, consumeQuota, plan.charLimit, rwTone, session?.token]
  );

  const runPhoto = useCallback(
    async (overrideUrl?: string) => {
      const url = overrideUrl ?? phDataUrl;
      if (!url) {
        notify("Upload or paste an image first");
        return;
      }
      if (!consumeQuota()) return;
      setPhBusy(true);
      try {
        const res = await analyzePhoto(url, phMode, targetLang, phAsk, session?.token);
        setPhResult(res);
      } finally {
        setPhBusy(false);
      }
    },
    [phDataUrl, notify, consumeQuota, phMode, targetLang, phAsk, session?.token]
  );

  const runSearch = useCallback(
    async (overrideQuery?: string) => {
      const q = (overrideQuery ?? searchQuery).trim();
      if (!q || !consumeQuota()) return;
      setSearchBusy(true);
      try {
        const res = await citedWebSearch(q, targetLang, session?.token);
        setSearchResult(res);
      } finally {
        setSearchBusy(false);
      }
    },
    [searchQuery, consumeQuota, targetLang, session?.token]
  );

  const handlePhotoFile = useCallback(
    (file?: File | null) => {
      if (!file || !file.type.startsWith("image/")) return;
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = String(reader.result || "");
        setPhDataUrl(dataUrl);
        setView("photo");
        void runPhoto(dataUrl);
      };
      reader.readAsDataURL(file);
    },
    [runPhoto]
  );

  const exportCsv = useCallback(() => {
    if (!phrases.length) {
      notify("No phrases to export");
      return;
    }
    const rows = [["Source", "Translation", "Language", "Date"], ...phrases.map((x) => [x.source, x.translation, x.lang, x.date])];
    const csv = rows.map((r) => r.map((v) => `"${String(v || "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "vervin-phrasebook.csv";
    a.click();
    notify("Exported vervin-phrasebook.csv");
  }, [phrases, notify]);

  // Global keyboard shortcuts (⌘K, ⌘↵, 1-5, Esc) + clipboard image paste
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
        return;
      }
      if (e.key === "Escape") {
        setCmdOpen(false);
        setShowPlanModal(false);
        setShowKbModal(false);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        if (view === "translate") void runTranslate();
        else if (view === "rewrite") void runRewrite();
        else if (view === "photo") void runPhoto();
        else if (view === "search") void runSearch();
        return;
      }
      const tag = (document.activeElement?.tagName || "").toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      const map: Record<string, WorkspaceView> = {
        "1": "translate",
        "2": "rewrite",
        "3": "photo",
        "4": "search",
        "5": "saved",
      };
      if (map[e.key]) setView(map[e.key]);
    };

    const onPaste = (e: ClipboardEvent) => {
      const img = Array.from(e.clipboardData?.items || []).find((i) => i.type.startsWith("image/"));
      if (img) handlePhotoFile(img.getAsFile());
    };

    window.addEventListener("keydown", onKey);
    document.addEventListener("paste", onPaste);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("paste", onPaste);
    };
  }, [view, runTranslate, runRewrite, runPhoto, runSearch, handlePhotoFile]);

  async function handleFollowupSubmit(e: FormEvent) {
    e.preventDefault();
    const q = followupInput.trim();
    if (!q || !trResult) return;
    setFollowupInput("");
    const id = String(Date.now());
    setFollowups((prev) => [...prev, { id, question: q, answer: "Thinking..." }]);
    const ans = await askFollowup(trInput, trResult.translation, q, targetLang, session?.token);
    setFollowups((prev) => prev.map((m) => (m.id === id ? { ...m, answer: ans } : m)));
  }

  function loadSampleMenu() {
    const c = document.createElement("canvas");
    c.width = 540;
    c.height = 240;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#faf8f3";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = "#d8d4c8";
    ctx.lineWidth = 2;
    ctx.strokeRect(12, 12, c.width - 24, c.height - 24);
    ctx.fillStyle = "#16141f";
    ctx.font = "bold 24px sans-serif";
    ctx.fillText("本日のおすすめ  TODAY'S SPECIAL", 34, 62);
    ctx.font = "20px sans-serif";
    ctx.fillText("抹茶ラテ（ホット・アイス）  ¥680", 34, 118);
    ctx.fillText("黒蜜きな粉トースト          ¥820", 34, 160);
    ctx.fillStyle = "#6f6c7c";
    ctx.font = "15px sans-serif";
    ctx.fillText("※ 税込価格・Wi-Fi完備", 34, 204);
    const url = c.toDataURL("image/png");
    setPhDataUrl(url);
    void runPhoto(url);
  }

  const filteredPhrases = savedFilter.trim()
    ? phrases.filter((p) => `${p.source} ${p.translation} ${p.lang}`.toLowerCase().includes(savedFilter.trim().toLowerCase()))
    : phrases;

  const meta = VIEW_META[view];
  const quotaPct = Math.min(100, Math.round((quotaUsed / plan.dailyLimit) * 100));
  const trWords = trInput.trim() ? trInput.trim().split(/\s+/).length : 0;

  return (
    <div className="app-shell">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sb-top">
          <Link to="/" className="brand" title="Back to Home">
            <Logo size={26} id="waLogoGrad" />
            <span className="wordmark">Vervin</span>
            <span className="app-pill">Web</span>
          </Link>
        </div>

        <button type="button" className="sb-cmd-btn" onClick={() => setCmdOpen(true)}>
          <Command size={13} />
          <span>Quick command...</span>
          <kbd>⌘K</kbd>
        </button>

        <nav className="sb-nav" aria-label="Workspaces">
          {(
            [
              ["translate", "Translate & Explain", "1", <Languages key="l" size={16} />],
              ["rewrite", "Rewrite Studio", "2", <PenLine key="p" size={16} />],
              ["photo", "Photo OCR", "3", <Camera key="c" size={16} />],
              ["search", "Cited Search", "4", <Search key="s" size={16} />],
              ["saved", "Phrasebook", String(phrases.length), <Bookmark key="b" size={16} />],
            ] as const
          ).map(([id, label, badge, icon]) => (
            <button
              key={id}
              type="button"
              className={`nav-item ${view === id ? "active" : ""}`}
              onClick={() => setView(id)}
            >
              {view === id && (
                <motion.span
                  layoutId="sidebarActive"
                  className="nav-active-bg"
                  transition={{ type: "spring", stiffness: 450, damping: 35 }}
                />
              )}
              {icon}
              <span>{label}</span>
              {id === "saved" ? <span className="nav-count">{badge}</span> : <kbd>{badge}</kbd>}
            </button>
          ))}
        </nav>

        <div className="sb-footer">
          <div className="account-box">
            <div className="account-row">
              <div className="account-avatar">
                {session ? session.user.name.charAt(0).toUpperCase() : "V"}
              </div>
              <div className="account-meta">
                <div className="account-name">{session?.user.name || "Member"}</div>
                <div className="account-email">{session?.user.email || ""}</div>
              </div>
              <button type="button" className="icon-btn-sm" onClick={handleSignOut} title="Sign out" aria-label="Sign out">
                <LogOut size={14} />
              </button>
            </div>
            <div className="sync-tag">
              <span className="sync-dot" />
              <span>{session?.mode === "cloud" ? "Cloud JWT synced" : "Encrypted local vault"}</span>
            </div>
          </div>

          <div className="quota-box">
            <div className="quota-top">
              <span className="quota-plan">{plan.name} Plan</span>
              <span className="mono">{quotaUsed} / {plan.dailyLimit}</span>
            </div>
            <div className="quota-track"><div className="quota-fill" style={{ width: `${quotaPct}%` }} /></div>
            <button type="button" className="btn btn-outline btn-xs full" onClick={() => setShowPlanModal(true)}>
              Plans &amp; License
            </button>
          </div>

          <Link to="/#install" className="ext-promo">
            <div className="ext-promo-title">Chrome Extension</div>
            <div className="ext-promo-sub">Highlight &amp; snip on any tab →</div>
          </Link>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="workspace">
        <header className="topbar">
          <div className="topbar-left">
            <h1>{meta.title}</h1>
            <span className="topbar-sub">{meta.sub}</span>
          </div>

          <div className="topbar-right">
            <label className="lang-picker">
              <span className="muted">Target</span>
              <select className="select" value={targetLang} onChange={(e) => setTargetLang(e.target.value)}>
                {TARGET_LANGUAGES.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>
            </label>
            <button type="button" className="icon-btn" onClick={() => setShowKbModal(true)} title="Shortcuts">?</button>
            <button type="button" className="icon-btn" onClick={toggleDark} aria-label="Toggle theme">
              {dark ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          </div>
        </header>

        <main className="content">
          {/* VIEW 1: TRANSLATE & EXPLAIN */}
          {view === "translate" && (
            <div className="split-grid">
              <div className="pane">
                <div className="pane-head">
                  <div className="seg">
                    <button type="button" className={`seg-btn ${trMode === "quick" ? "active" : ""}`} onClick={() => setTrMode("quick")}>Translate</button>
                    <button type="button" className={`seg-btn ${trMode === "explain" ? "active" : ""}`} onClick={() => setTrMode("explain")}>Deep Explain</button>
                  </div>
                  <div className="pane-tools">
                    <button
                      type="button"
                      className="ghost-btn"
                      onClick={async () => {
                        try { setTrInput(await navigator.clipboard.readText()); } catch { notify("Press Cmd+V to paste"); }
                      }}
                    >
                      Paste
                    </button>
                    <button type="button" className="ghost-btn" onClick={() => setTrInput("")}>Clear</button>
                  </div>
                </div>

                <textarea
                  className="editor-area"
                  placeholder="Paste or type any sentence, paragraph, or idiom to translate and unpack..."
                  value={trInput}
                  onChange={(e) => setTrInput(e.target.value)}
                />

                <div className="sample-strip">
                  <span className="muted">Try:</span>
                  {Object.entries(SAMPLES).map(([key, s]) => (
                    <button
                      key={key}
                      type="button"
                      className="sample-chip"
                      onClick={() => { setTrInput(s.text); void runTranslate(s.text); }}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>

                <div className="pane-foot">
                  <div className="meter-meta">
                    <span className="mono">{trWords} words · {trInput.length} / {plan.charLimit}</span>
                  </div>
                  <button type="button" className="btn btn-purple" disabled={trBusy} onClick={() => void runTranslate()}>
                    <span>{trBusy ? "Working..." : trMode === "explain" ? "Explain" : "Translate"}</span>
                    <kbd className="kbd-on-dark">⌘↵</kbd>
                  </button>
                </div>
              </div>

              <div className="pane">
                <div className="pane-head">
                  <div className="out-badges">
                    <span className="lang-pill">
                      {trResult ? `${trResult.detected_language || "Auto"} → ${targetLang}` : "Ready"}
                    </span>
                    {trResult?.tone && <span className="muted">{trResult.tone}</span>}
                    {trResult?.latency_ms && <span className="mono">{trResult.latency_ms} ms</span>}
                  </div>
                  <div className="pane-tools">
                    <button
                      type="button"
                      className="ghost-btn"
                      onClick={() => {
                        if (!trResult?.translation || !window.speechSynthesis) return;
                        window.speechSynthesis.cancel();
                        window.speechSynthesis.speak(new SpeechSynthesisUtterance(trResult.translation));
                      }}
                      title="Listen"
                    >
                      <Volume2 size={13} />
                    </button>
                    <button
                      type="button"
                      className="ghost-btn"
                      onClick={() => {
                        if (!trResult?.translation) return;
                        void navigator.clipboard.writeText(trResult.translation);
                        notify("Copied translation");
                      }}
                    >
                      Copy
                    </button>
                    <button
                      type="button"
                      className="ghost-btn"
                      onClick={() => {
                        if (!trResult?.translation) return;
                        addPhrase(trInput, trResult.translation, `${trResult.detected_language || "Auto"} → ${targetLang}`);
                      }}
                    >
                      Save
                    </button>
                  </div>
                </div>

                {!!trHistory.length && (
                  <div className="history-strip">
                    <History size={12} className="muted" />
                    {trHistory.map((h) => (
                      <button
                        key={h.id}
                        type="button"
                        className="hist-chip"
                        onClick={() => { setTrInput(h.source); setTrResult(h.result); setFollowups([]); }}
                      >
                        {h.source.slice(0, 26)}{h.source.length > 26 ? "…" : ""}
                      </button>
                    ))}
                  </div>
                )}

                <div className="output-scroll">
                  {trBusy ? (
                    <ResultSkeleton />
                  ) : !trResult ? (
                    <div className="empty-state">
                      <div className="empty-title">Ready to translate &amp; explain</div>
                      <p>Pick a sample on the left or paste any text and press <kbd>⌘</kbd> + <kbd>Enter</kbd>.</p>
                    </div>
                  ) : (
                    <div className="result-stack">
                      <div className="res-main">{trResult.translation}</div>
                      {trResult.pronunciation && <div className="res-pron">{trResult.pronunciation}</div>}
                      {trResult.explanation && <div className="res-explain">{trResult.explanation}</div>}
                      {!!trResult.grammar_notes?.length && (
                        <div>
                          <div className="res-sec-title">Grammar &amp; nuance notes</div>
                          <div className="res-notes">
                            {trResult.grammar_notes.map((n) => (
                              <div key={`${n.term}-${n.note}`} className="note-row">
                                <strong>{n.term}</strong> — {n.note}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      {!!trResult.alternatives?.length && (
                        <div>
                          <div className="res-sec-title">Alternative phrasings (click to copy)</div>
                          <div className="res-alts">
                            {trResult.alternatives.map((a) => (
                              <button
                                key={`${a.label}-${a.text}`}
                                type="button"
                                className="alt-btn"
                                onClick={() => { void navigator.clipboard.writeText(a.text); notify("Copied phrasing"); }}
                              >
                                <span className="alt-lbl">{a.label}</span>
                                <span>{a.text}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                      {!!followups.length && (
                        <div className="followup-list">
                          {followups.map((m) => (
                            <div key={m.id} className="followup-msg">
                              <div className="followup-q">{m.question}</div>
                              <div>{m.answer}</div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <form className="followup-bar" onSubmit={handleFollowupSubmit}>
                  <input
                    type="text"
                    placeholder="Ask a follow-up question about grammar, tone, or context..."
                    value={followupInput}
                    onChange={(e) => setFollowupInput(e.target.value)}
                  />
                  <button type="submit" className="send-btn" aria-label="Send follow-up">
                    <Send size={14} />
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* VIEW 2: REWRITE STUDIO */}
          {view === "rewrite" && (
            <div className="split-grid">
              <div className="pane">
                <div className="pane-head">
                  <div className="tone-pills">
                    {(["Natural", "Concise", "Formal", "Casual"] as ToneOption[]).map((t) => (
                      <button
                        key={t}
                        type="button"
                        className={`tone-pill ${rwTone === t ? "active" : ""}`}
                        onClick={() => setRwTone(t)}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="ghost-btn"
                    onClick={() => {
                      const s = "We was gonna shipped the update yesterday but the api keep throwing weird timeout errors.";
                      setRwInput(s);
                      void runRewrite(s);
                    }}
                  >
                    Load sample draft
                  </button>
                </div>

                <textarea
                  className="editor-area"
                  placeholder="Paste a rough email, Slack message, or paragraph to polish grammar and tone..."
                  value={rwInput}
                  onChange={(e) => setRwInput(e.target.value)}
                />

                <div className="pane-foot">
                  <span className="mono">{rwInput.length} / {plan.charLimit}</span>
                  <button type="button" className="btn btn-purple" disabled={rwBusy} onClick={() => void runRewrite()}>
                    {rwBusy ? "Rewriting..." : "Rewrite draft"}
                  </button>
                </div>
              </div>

              <div className="pane">
                <div className="pane-head">
                  <div className="out-badges">
                    <span className="lang-pill">{rwTone} tone</span>
                    {rwResult?.latency_ms && <span className="mono">{rwResult.latency_ms} ms</span>}
                  </div>
                  <div className="pane-tools">
                    <button
                      type="button"
                      className="ghost-btn"
                      onClick={() => {
                        if (!rwResult?.translation) return;
                        void navigator.clipboard.writeText(rwResult.translation);
                        notify("Copied rewrite");
                      }}
                    >
                      Copy
                    </button>
                    <button
                      type="button"
                      className="ghost-btn"
                      onClick={() => {
                        if (!rwResult?.translation) return;
                        addPhrase(rwInput, rwResult.translation, `Rewrite · ${rwTone}`);
                      }}
                    >
                      Save
                    </button>
                  </div>
                </div>

                <div className="output-scroll">
                  {rwBusy ? (
                    <ResultSkeleton />
                  ) : !rwResult ? (
                    <div className="empty-state">
                      <div className="empty-title">Polish tone &amp; grammar</div>
                      <p>Choose a tone above, paste your draft, and Vervin will clean up phrasing while explaining every fix.</p>
                    </div>
                  ) : (
                    <div className="result-stack">
                      <div className="diff-block">{rwInput}</div>
                      <div className="res-main">{rwResult.translation}</div>
                      {rwResult.explanation && <div className="res-explain">{rwResult.explanation}</div>}
                      {!!rwResult.grammar_notes?.length && (
                        <div className="res-notes">
                          {rwResult.grammar_notes.map((n) => (
                            <div key={`${n.term}-${n.note}`} className="note-row">
                              <strong>{n.term}</strong> — {n.note}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* VIEW 3: PHOTO OCR */}
          {view === "photo" && (
            <div className="split-grid">
              <div className="pane">
                <div className="pane-head">
                  <div className="tone-pills">
                    {(["translate", "explain", "ocr", "ask"] as PhotoMode[]).map((m) => (
                      <button
                        key={m}
                        type="button"
                        className={`tone-pill ${phMode === m ? "active" : ""}`}
                        onClick={() => setPhMode(m)}
                      >
                        {m === "ocr" ? "Copy OCR" : m.charAt(0).toUpperCase() + m.slice(1)}
                      </button>
                    ))}
                  </div>
                  <button type="button" className="ghost-btn" onClick={loadSampleMenu}>Sample menu</button>
                </div>

                <div className="photo-zone-wrap">
                  <div
                    className="viewfinder-drop"
                    onClick={() => fileRef.current?.click()}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => { e.preventDefault(); handlePhotoFile(e.dataTransfer.files?.[0]); }}
                  >
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handlePhotoFile(e.target.files?.[0])}
                    />
                    {phDataUrl ? (
                      <img src={phDataUrl} alt="Uploaded preview" className="vf-preview" />
                    ) : (
                      <div>
                        <div className="vf-title">Drop, paste (Cmd+V), or click to upload an image</div>
                        <p className="muted">Menus, slides, PDF screenshots, charts, or handwritten notes.</p>
                      </div>
                    )}
                  </div>
                  {phMode === "ask" && (
                    <input
                      type="text"
                      className="input"
                      placeholder="What would you like to ask about this image?"
                      value={phAsk}
                      onChange={(e) => setPhAsk(e.target.value)}
                    />
                  )}
                </div>

                <div className="pane-foot">
                  <span className="muted">Press <kbd>Alt+Shift+S</kbd> in Chrome to snip any webpage</span>
                  <button type="button" className="btn btn-purple" disabled={phBusy} onClick={() => void runPhoto()}>
                    {phBusy ? "Analyzing..." : "Analyze image"}
                  </button>
                </div>
              </div>

              <div className="pane">
                <div className="pane-head">
                  <div className="out-badges">
                    <span className="lang-pill">Photo · {phMode.toUpperCase()}</span>
                    {phResult?.latency_ms && <span className="mono">{phResult.latency_ms} ms</span>}
                  </div>
                  <div className="pane-tools">
                    <button
                      type="button"
                      className="ghost-btn"
                      onClick={() => {
                        if (!phResult?.ocr_text) return;
                        void navigator.clipboard.writeText(phResult.ocr_text);
                        notify("Copied OCR text");
                      }}
                    >
                      Copy OCR
                    </button>
                    <button
                      type="button"
                      className="ghost-btn"
                      onClick={() => {
                        if (!phResult?.translation) return;
                        void navigator.clipboard.writeText(phResult.translation);
                        notify("Copied result");
                      }}
                    >
                      Copy
                    </button>
                  </div>
                </div>

                <div className="output-scroll">
                  {phBusy ? (
                    <ResultSkeleton />
                  ) : !phResult ? (
                    <div className="empty-state">
                      <div className="empty-title">No image analyzed yet</div>
                      <p>Upload any screenshot, paste from your clipboard, or click <strong>Sample menu</strong>.</p>
                    </div>
                  ) : (
                    <div className="result-stack">
                      <div className="res-main">{phResult.translation}</div>
                      {phResult.explanation && <div className="res-explain">{phResult.explanation}</div>}
                      {phResult.ocr_text && (
                        <div>
                          <div className="res-sec-title">Extracted text (OCR)</div>
                          <pre className="ocr-box">{phResult.ocr_text}</pre>
                        </div>
                      )}
                      {!!phResult.grammar_notes?.length && (
                        <div className="res-notes">
                          {phResult.grammar_notes.map((n) => (
                            <div key={`${n.term}-${n.note}`} className="note-row">
                              <strong>{n.term}</strong> — {n.note}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* VIEW 4: CITED SEARCH */}
          {view === "search" && (
            <div className="search-workspace">
              <form
                className="search-hero-bar"
                onSubmit={(e) => { e.preventDefault(); void runSearch(); }}
              >
                <Search size={18} className="muted" />
                <input
                  type="text"
                  placeholder="Search any term, concept, or question with live citations..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <button type="submit" className="btn btn-purple" disabled={searchBusy}>
                  {searchBusy ? "Searching..." : "Search"}
                </button>
              </form>

              <div className="sample-strip search-samples">
                <span className="muted">Examples:</span>
                {[
                  "What is spaced repetition for language learning?",
                  "Bretton Woods monetary system",
                  "How does CRISPR gene editing work?",
                ].map((q) => (
                  <button
                    key={q}
                    type="button"
                    className="sample-chip"
                    onClick={() => { setSearchQuery(q); void runSearch(q); }}
                  >
                    {q}
                  </button>
                ))}
              </div>

              <div className="search-results-card">
                {searchBusy ? (
                  <ResultSkeleton />
                ) : !searchResult ? (
                  <div className="empty-state">
                    <div className="empty-title">Cited web answers without tab hopping</div>
                    <p>Vervin pulls live Wikipedia references and summarizes them concisely in {targetLang}.</p>
                  </div>
                ) : (
                  <div className="result-stack">
                    <div className="out-badges">
                      <span className="lang-pill">Cited Summary</span>
                      {searchResult.latency_ms && <span className="mono">{searchResult.latency_ms} ms</span>}
                    </div>
                    <div className="res-main">{searchResult.translation}</div>
                    {!!searchResult.grammar_notes?.length && (
                      <div className="res-notes">
                        {searchResult.grammar_notes.map((n) => (
                          <div key={`${n.term}-${n.note}`} className="note-row">
                            <strong>{n.term}</strong> — {n.note}
                          </div>
                        ))}
                      </div>
                    )}
                    {!!searchResult.sources?.length && (
                      <div>
                        <div className="res-sec-title">Sources</div>
                        <div className="sources-grid">
                          {searchResult.sources.map((s, idx) => (
                            <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer" className="source-card">
                              <div className="source-title">[{idx + 1}] {s.title}</div>
                              <div className="source-url">{s.url}</div>
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* VIEW 5: PHRASEBOOK */}
          {view === "saved" && (
            <div className="saved-workspace">
              <div className="saved-toolbar">
                <input
                  type="text"
                  className="input"
                  placeholder="Search saved translations, idioms, or languages..."
                  value={savedFilter}
                  onChange={(e) => setSavedFilter(e.target.value)}
                />
                <button type="button" className="btn btn-outline" onClick={exportCsv}>Export CSV / Anki</button>
                <button type="button" className="btn btn-outline" onClick={clearPhrases}>Clear all</button>
              </div>

              {!filteredPhrases.length ? (
                <div className="empty-state" style={{ padding: "56px 0" }}>
                  <div className="empty-title">No saved phrases yet</div>
                  <p>Click <strong>Save</strong> after any translation or rewrite to build your Anki-ready phrasebook.</p>
                </div>
              ) : (
                <div className="saved-list">
                  {filteredPhrases.map((p) => (
                    <SpotlightCard key={p.id} className="saved-card">
                      <div className="saved-card-top">
                        <span className="lang-pill">{p.lang}</span>
                        <span className="muted">{p.date}</span>
                      </div>
                      {p.source && <div className="saved-src">{p.source}</div>}
                      <div className="saved-tr">{p.translation}</div>
                      <div className="saved-card-foot">
                        <button
                          type="button"
                          className="ghost-btn"
                          onClick={() => { void navigator.clipboard.writeText(p.translation); notify("Copied translation"); }}
                        >
                          Copy
                        </button>
                        <button
                          type="button"
                          className="ghost-btn"
                          onClick={() => { setTrInput(p.source || p.translation); setView("translate"); }}
                        >
                          Open
                        </button>
                        <button
                          type="button"
                          className="ghost-btn"
                          style={{ marginLeft: "auto" }}
                          onClick={() => removePhrase(p.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </SpotlightCard>
                  ))}
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* ⌘K Command Palette */}
      <CommandPalette
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        dark={dark}
        onSelectView={setView}
        onToggleTheme={toggleDark}
        onExportCsv={exportCsv}
        onOpenPlans={() => setShowPlanModal(true)}
        onSignOut={handleSignOut}
      />

      {/* Plans Modal */}
      {showPlanModal && (
        <div className="modal" onClick={() => setShowPlanModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="modal-close" onClick={() => setShowPlanModal(false)} aria-label="Close">×</button>
            <div className="modal-kicker">Plans &amp; License</div>
            <h3>Daily lookup limits</h3>
            <div className="plan-rows">
              <div className="plan-row"><div><strong>Starter</strong><div className="muted">30 lookups / day · 600 chars</div></div><span className="mono">$0</span></div>
              <div className="plan-row featured"><div><strong>Pro</strong><div className="muted">500 lookups / day · 4,000 chars</div></div><span className="mono">$4.99/mo</span></div>
              <div className="plan-row"><div><strong>Power</strong><div className="muted">3,000 lookups / day · 10,000 chars</div></div><span className="mono">$14.99/mo</span></div>
            </div>
            <div className="license-bar">
              <input
                type="text"
                className="input"
                placeholder="Enter license key (e.g. VERVIN-PRO-2026)"
                value={licenseInput}
                onChange={(e) => setLicenseInput(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-purple"
                onClick={() => setLicenseMsg(applyLicense(licenseInput).message)}
              >
                Apply
              </button>
            </div>
            {licenseMsg && <div className="muted">{licenseMsg}</div>}
          </div>
        </div>
      )}

      {/* Shortcuts Modal */}
      {showKbModal && (
        <div className="modal" onClick={() => setShowKbModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="modal-close" onClick={() => setShowKbModal(false)} aria-label="Close">×</button>
            <div className="modal-kicker">Keyboard shortcuts</div>
            <h3>Move faster in Vervin</h3>
            <div className="kb-list">
              <div><span>Command palette</span><span><kbd>⌘</kbd> + <kbd>K</kbd></span></div>
              <div><span>Run translate / rewrite</span><span><kbd>⌘</kbd> + <kbd>Enter</kbd></span></div>
              <div><span>Switch workspaces</span><span><kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> <kbd>4</kbd> <kbd>5</kbd></span></div>
              <div><span>Paste image in Photo OCR</span><span><kbd>⌘</kbd> + <kbd>V</kbd></span></div>
              <div><span>Close dialogs</span><span><kbd>Esc</kbd></span></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
