// Layer 4: Vervin Floating Pill, Controllable Card & Overpowered Snip UI
(() => {
  if (window.__VERVIN_LOADED__) return;
  window.__VERVIN_LOADED__ = true;

  const LANGUAGES = [
    "English", "Russian", "Uzbek", "Spanish", "French", "German",
    "Japanese", "Korean", "Chinese", "Arabic", "Portuguese", "Italian", "Turkish"
  ];
  const TONES = ["Natural", "Concise", "Formal", "Casual"];

  const LOGO_SVG = `<svg width="18" height="18" viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <rect width="32" height="32" rx="9" fill="url(#vvG)"/>
    <path d="M8.8 10L15.4 23L22 10" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="23.5" cy="9" r="2.7" fill="#E9D5FF"/>
    <defs><linearGradient id="vvG" x1="0" y1="0" x2="32" y2="32"><stop stop-color="#9333EA"/><stop offset="1" stop-color="#4F46E5"/></linearGradient></defs>
  </svg>`;

  const ICONS = {
    grip: `<svg width="10" height="14" viewBox="0 0 10 14" fill="currentColor" opacity="0.38"><circle cx="2.5" cy="2.5" r="1.1"/><circle cx="7.5" cy="2.5" r="1.1"/><circle cx="2.5" cy="7" r="1.1"/><circle cx="7.5" cy="7" r="1.1"/><circle cx="2.5" cy="11.5" r="1.1"/><circle cx="7.5" cy="11.5" r="1.1"/></svg>`,
    back: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>`,
    moon: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`,
    sun: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`,
    pin: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 17v5M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 1 1 0 0 0 1-1V4a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v1a1 1 0 0 0 1 1 1 1 0 0 1 1 1z"/></svg>`,
    dock: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M15 3v18"/></svg>`,
    wide: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>`,
    min: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14"/></svg>`,
    close: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg>`,
    search: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`,
    snip: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 8V6a2 2 0 0 1 2-2h2M4 16v2a2 2 0 0 0 2 2h2m8-16h2a2 2 0 0 1 2 2v2m-4 12h2a2 2 0 0 0 2-2v-2"/><circle cx="12" cy="12" r="3"/></svg>`,
    copy: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
    check: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>`,
    speak: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>`,
    save: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>`,
    send: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>`,
  };

  const esc = (s) => (globalThis.vervinEscape ? globalThis.vervinEscape(s) : String(s || ""));
  const fmt = (s) => (globalThis.vervinFormatRich ? globalThis.vervinFormatRich(s) : esc(s));

  let host = null;
  let shadow = null;
  let pillEl = null;
  let cardEl = null;
  let snipOverlayEl = null;
  let snipMenuEl = null;

  let uiLang = globalThis.vervinDetectUiLang ? globalThis.vervinDetectUiLang() : "en";
  let currentSelectionText = "";
  let currentRect = null;
  let currentEditableEl = null;
  let savedRange = null;
  let savedInputRange = null;

  let currentMode = "quick";
  let currentTargetLang = "English";
  let currentTone = "Natural";
  let floatingEnabled = true;
  let snipActionMenuEnabled = true;
  let disabledDomains = [];
  let activeRequestId = 0;

  let isPinned = false;
  let isMinimized = false;
  let isWide = false;
  let isDockedRight = false;
  let isLargeFont = false;
  let userPositioned = false;
  let themePref = "auto";

  let lastResultText = "";
  let currentPhotoDataUrl = "";
  let currentPhotoImageUrl = "";
  let currentSnipMode = "translate";
  let currentSnipPrompt = "";
  let pendingSnipRect = null;

  const responseCache = new Map();
  const cardHistory = [];
  let cardHistoryIndex = -1;

  const t = (key, vars) => (globalThis.vervinT ? globalThis.vervinT(uiLang, key, vars) : key);

  function cacheGet(key) {
    if (!responseCache.has(key)) return null;
    const val = responseCache.get(key);
    responseCache.delete(key);
    responseCache.set(key, val);
    return val;
  }
  function cacheSet(key, val) {
    if (responseCache.size >= 40) responseCache.delete(responseCache.keys().next().value);
    responseCache.set(key, val);
  }
  function isSitePaused() {
    const h = (window.location.hostname || "").toLowerCase();
    return Boolean(h && disabledDomains.includes(h));
  }
  function isDarkResolved() {
    if (themePref === "dark") return true;
    if (themePref === "light") return false;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  }

  function safeSend(msg, cb) {
    if (!chrome?.runtime?.id) {
      if (cb) cb({ error: t("err_reloaded") });
      return;
    }
    try {
      chrome.runtime.sendMessage(msg, (resp) => {
        if (chrome.runtime.lastError) {
          if (cb) cb({ error: t("err_reloaded") });
          return;
        }
        if (cb) cb(resp || {});
      });
    } catch {
      if (cb) cb({ error: t("err_reloaded") });
    }
  }

  function ensureShadowUI() {
    if (host && document.contains(host)) return;

    host = document.createElement("div");
    host.id = "vervin-extension-root";
    host.style.cssText = "all: initial; position: fixed; top: 0; left: 0; z-index: 2147483647; pointer-events: none;";
    shadow = host.attachShadow({ mode: "open" });

    const style = document.createElement("style");
    style.textContent = `
      * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif; -webkit-font-smoothing: antialiased; }

      :host {
        --vv-bg: rgba(252, 251, 249, 0.95);
        --vv-card: #ffffff;
        --vv-surface: #f4f2ee;
        --vv-track: #eceae4;
        --vv-border: rgba(22, 21, 26, 0.09);
        --vv-border-hi: rgba(22, 21, 26, 0.16);
        --vv-ink: #16151a;
        --vv-body: #34323b;
        --vv-muted: #72707a;
        --vv-accent: #7c3aed;
        --vv-accent-hover: #6d28d9;
        --vv-accent-grad: linear-gradient(180deg, #8b5cf6 0%, #6d28d9 100%);
        --vv-accent-soft: rgba(124, 58, 237, 0.09);
        --vv-accent-border: rgba(124, 58, 237, 0.25);
        --vv-shadow: 0 24px 64px -14px rgba(17, 15, 28, 0.24), 0 6px 18px -4px rgba(17, 15, 28, 0.09), 0 0 0 1px rgba(17, 15, 28, 0.07), inset 0 1px 0 rgba(255, 255, 255, 0.7);
      }

      .dark {
        --vv-bg: rgba(20, 19, 26, 0.95);
        --vv-card: #1a1922;
        --vv-surface: #22212c;
        --vv-track: #2a2936;
        --vv-border: rgba(255, 255, 255, 0.09);
        --vv-border-hi: rgba(255, 255, 255, 0.16);
        --vv-ink: #f5f4f8;
        --vv-body: #d5d3de;
        --vv-muted: #9895a6;
        --vv-accent: #8b5cf6;
        --vv-accent-hover: #7c3aed;
        --vv-accent-grad: linear-gradient(180deg, #9f7aea 0%, #7c3aed 100%);
        --vv-accent-soft: rgba(139, 92, 246, 0.16);
        --vv-accent-border: rgba(167, 139, 250, 0.34);
        --vv-shadow: 0 28px 72px -12px rgba(0, 0, 0, 0.68), 0 0 0 1px rgba(255, 255, 255, 0.09), inset 0 1px 0 rgba(255, 255, 255, 0.06);
      }

      @keyframes vvPop {
        from { opacity: 0; transform: translateY(5px) scale(0.98); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }

      /* Frosted Selection Pill */
      .vv-pill {
        position: fixed;
        pointer-events: auto;
        display: none;
        align-items: center;
        gap: 2px;
        background: var(--vv-bg);
        backdrop-filter: blur(20px) saturate(165%);
        -webkit-backdrop-filter: blur(20px) saturate(165%);
        color: var(--vv-ink);
        border-radius: 12px;
        padding: 3.5px;
        box-shadow: var(--vv-shadow);
        user-select: none;
        animation: vvPop 0.16s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .vv-pill-btn {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        background: transparent;
        border: none;
        color: var(--vv-body);
        font-size: 12px;
        font-weight: 500;
        padding: 5.5px 9.5px;
        border-radius: 8.5px;
        cursor: pointer;
        transition: background 0.13s, color 0.13s, transform 0.1s;
      }
      .vv-pill-btn:hover { background: var(--vv-surface); color: var(--vv-ink); }
      .vv-pill-btn:active { transform: scale(0.96); }
      .vv-pill-btn.primary { color: var(--vv-ink); font-weight: 600; }
      .vv-pill-btn.primary:hover { background: var(--vv-accent-soft); color: var(--vv-accent); }
      .vv-pill-sep { width: 1px; height: 14px; background: var(--vv-border); margin: 0 1.5px; }

      /* Controllable Floating Card */
      .vv-card {
        position: fixed;
        pointer-events: auto;
        display: none;
        flex-direction: column;
        width: 420px;
        min-width: 332px;
        max-width: min(660px, calc(100vw - 24px));
        max-height: min(620px, calc(100vh - 24px));
        background: var(--vv-bg);
        backdrop-filter: blur(22px) saturate(165%);
        -webkit-backdrop-filter: blur(22px) saturate(165%);
        color: var(--vv-body);
        border-radius: 16px;
        box-shadow: var(--vv-shadow);
        overflow: hidden;
        animation: vvPop 0.18s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .vv-card::before {
        content: "";
        display: block;
        height: 2px;
        width: 100%;
        flex-shrink: 0;
        background: linear-gradient(90deg, #9333ea 0%, #4f46e5 100%);
      }
      .vv-card.wide { width: 530px; }
      .vv-card.docked {
        top: 16px !important;
        right: 16px !important;
        left: auto !important;
        max-height: calc(100vh - 32px) !important;
      }
      .vv-card.large-font .vv-body { font-size: 14.5px; }
      .vv-card.large-font .vv-trans { font-size: 17px; }
      .vv-card.minimized { max-height: 44px !important; }
      .vv-card.minimized .vv-modebar,
      .vv-card.minimized .vv-tones,
      .vv-card.minimized .vv-body,
      .vv-card.minimized .vv-followup,
      .vv-card.minimized .vv-foot { display: none !important; }

      /* Header */
      .vv-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 8px 10px 8px 9px;
        border-bottom: 1px solid var(--vv-border);
        cursor: grab;
        user-select: none;
        gap: 6px;
      }
      .vv-head:active { cursor: grabbing; }
      .vv-brand { display: flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 600; color: var(--vv-ink); letter-spacing: -0.015em; }
      .vv-grip { display: inline-flex; align-items: center; color: var(--vv-muted); padding: 0 2px; }
      .vv-head-right { display: flex; align-items: center; gap: 2px; }

      .vv-select {
        background: var(--vv-surface);
        color: var(--vv-ink);
        border: 1px solid var(--vv-border);
        border-radius: 7px;
        padding: 3px 7px;
        font-size: 11.5px;
        font-weight: 500;
        outline: none;
        cursor: pointer;
        margin-inline-end: 3px;
      }
      .vv-select:focus { border-color: var(--vv-accent); }

      .vv-icbtn {
        background: transparent;
        border: none;
        color: var(--vv-muted);
        width: 26px;
        height: 26px;
        border-radius: 7px;
        font-size: 11px;
        font-weight: 600;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition: background 0.12s, color 0.12s;
      }
      .vv-icbtn:hover { background: var(--vv-surface); color: var(--vv-ink); }
      .vv-icbtn.active { background: var(--vv-accent-soft); color: var(--vv-accent); }

      /* Segmented Pill Mode Bar */
      .vv-modebar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 8px 12px;
        border-bottom: 1px solid var(--vv-border);
      }
      .vv-seg {
        display: inline-flex;
        background: var(--vv-track);
        padding: 2.5px;
        border-radius: 9px;
        gap: 2px;
        flex: 1;
      }
      .vv-tab {
        flex: 1;
        background: transparent;
        border: none;
        color: var(--vv-muted);
        font-size: 11.5px;
        font-weight: 500;
        padding: 5px 6px;
        border-radius: 7px;
        cursor: pointer;
        white-space: nowrap;
        transition: background 0.12s, color 0.12s;
      }
      .vv-tab:hover { color: var(--vv-ink); }
      .vv-tab.active {
        background: var(--vv-bg);
        color: var(--vv-ink);
        font-weight: 600;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
      }
      .vv-snip-chip {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        background: var(--vv-accent-soft);
        border: 1px solid var(--vv-accent-border);
        color: var(--vv-accent);
        font-size: 11.5px;
        font-weight: 600;
        padding: 5px 9px;
        border-radius: 8px;
        cursor: pointer;
        flex-shrink: 0;
      }
      .vv-snip-chip:hover { background: var(--vv-accent); color: #ffffff; border-color: var(--vv-accent); }

      /* Tone Bar */
      .vv-tones { display: none; gap: 5px; padding: 8px 12px 0; flex-wrap: wrap; }
      .vv-tones.show { display: flex; }
      .vv-tone {
        background: var(--vv-surface);
        border: 1px solid var(--vv-border);
        color: var(--vv-muted);
        font-size: 11px;
        font-weight: 500;
        padding: 3px 9px;
        border-radius: 999px;
        cursor: pointer;
      }
      .vv-tone.active { background: var(--vv-accent-soft); border-color: var(--vv-accent-border); color: var(--vv-accent); font-weight: 600; }

      /* Body */
      .vv-body {
        padding: 13px 14px;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 11px;
        font-size: 13px;
        line-height: 1.56;
        scrollbar-width: thin;
        scrollbar-color: var(--vv-border-hi) transparent;
      }
      .vv-body::-webkit-scrollbar { width: 5px; }
      .vv-body::-webkit-scrollbar-thumb { background: var(--vv-border-hi); border-radius: 999px; }

      /* Result Hero Card */
      .vv-hero {
        background: var(--vv-card);
        border: 1px solid var(--vv-border);
        box-shadow: 0 4px 16px -6px rgba(17, 15, 28, 0.08);
        border-radius: 12px;
        padding: 13px 14px;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .vv-hero-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .vv-tags { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
      .vv-pill-tag {
        font-size: 10.8px;
        font-weight: 600;
        color: var(--vv-accent);
        background: var(--vv-accent-soft);
        border: 1px solid var(--vv-accent-border);
        padding: 2px 8px;
        border-radius: 999px;
      }
      .vv-tone-tag { font-size: 11px; color: var(--vv-muted); }
      .vv-hero-actions { display: flex; align-items: center; gap: 2px; }

      .vv-trans {
        font-size: 15px;
        font-weight: 600;
        color: var(--vv-ink);
        line-height: 1.5;
        letter-spacing: -0.01em;
        word-break: break-word;
      }
      .vv-pron { font-size: 11.5px; color: var(--vv-muted); margin-top: -3px; }

      .vv-explain {
        font-size: 12.5px;
        color: var(--vv-body);
        padding: 9px 11px;
        border-radius: 9px;
        border-inline-start: 2.5px solid var(--vv-accent);
        background: var(--vv-surface);
      }

      .vv-sec-lbl {
        font-size: 10.5px;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        color: var(--vv-muted);
        margin-bottom: 5px;
      }

      .vv-list { display: flex; flex-direction: column; gap: 6px; }
      .vv-note {
        font-size: 12.2px;
        color: var(--vv-body);
        padding-inline-start: 9px;
        border-inline-start: 2px solid var(--vv-accent-border);
      }
      .vv-note strong { color: var(--vv-ink); font-weight: 600; }

      .vv-alt {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 10px;
        font-size: 12.2px;
        color: var(--vv-body);
        padding: 7px 10px;
        border-radius: 8px;
        border: 1px solid var(--vv-border);
        background: var(--vv-bg);
        cursor: pointer;
        transition: border-color 0.12s, background 0.12s;
      }
      .vv-alt:hover { border-color: var(--vv-accent-border); background: var(--vv-accent-soft); }
      .vv-alt-left { display: flex; align-items: baseline; gap: 8px; }
      .vv-alt-lbl { font-size: 10.5px; font-weight: 600; color: var(--vv-accent); flex-shrink: 0; }
      .vv-alt-hint { font-size: 10.5px; color: var(--vv-muted); opacity: 0; transition: opacity 0.12s; flex-shrink: 0; }
      .vv-alt:hover .vv-alt-hint { opacity: 1; }

      .vv-source {
        display: flex;
        flex-direction: column;
        gap: 2px;
        padding: 8px 10px;
        border: 1px solid var(--vv-border);
        border-radius: 9px;
        text-decoration: none;
        color: inherit;
        background: var(--vv-surface);
        transition: border-color 0.12s;
      }
      .vv-source:hover { border-color: var(--vv-accent-border); }
      .vv-source-title { font-size: 12px; font-weight: 600; color: var(--vv-ink); }
      .vv-source-url { font-size: 10.5px; color: var(--vv-accent); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .vv-source-snip { font-size: 11px; color: var(--vv-muted); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }

      .vv-thumb { width: 100%; max-height: 148px; object-fit: contain; background: var(--vv-surface); border: 1px solid var(--vv-border); border-radius: 9px; cursor: zoom-in; transition: max-height 0.18s ease; }
      .vv-thumb.zoomed { max-height: 360px; cursor: zoom-out; }
      .vv-ocr {
        font-size: 12px;
        color: var(--vv-body);
        background: var(--vv-surface);
        border: 1px solid var(--vv-border);
        border-radius: 8px;
        padding: 8px 10px;
        white-space: pre-wrap;
        word-break: break-word;
      }

      .vv-inline-code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.9em; background: var(--vv-accent-soft); color: var(--vv-accent); padding: 1px 4px; border-radius: 4px; }
      .vv-code-block { background: #141418; color: #f4f4f6; padding: 9px 11px; border-radius: 8px; overflow-x: auto; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px; margin: 6px 0; }

      .vv-followup-ans { background: var(--vv-accent-soft); border: 1px solid var(--vv-accent-border); border-radius: 9px; padding: 9px 11px; font-size: 12.5px; color: var(--vv-ink); }

      .vv-action-strip { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
      .vv-btn {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        background: var(--vv-bg);
        border: 1px solid var(--vv-border-hi);
        color: var(--vv-ink);
        font-size: 11.5px;
        font-weight: 500;
        padding: 5px 10px;
        border-radius: 8px;
        cursor: pointer;
        transition: background 0.12s, border-color 0.12s;
      }
      .vv-btn:hover { background: var(--vv-surface); }
      .vv-btn-primary { background: var(--vv-accent-grad); border-color: var(--vv-accent); color: #ffffff; box-shadow: 0 4px 12px -3px rgba(124, 58, 237, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.22); }
      .vv-btn-primary:hover { filter: brightness(1.06); }

      /* Notion AI-Style Follow-Up Pill */
      .vv-followup {
        padding: 8px 12px;
        border-top: 1px solid var(--vv-border);
      }
      .vv-followup-shell {
        display: flex;
        align-items: center;
        gap: 6px;
        background: var(--vv-card);
        border: 1px solid var(--vv-border-hi);
        border-radius: 11px;
        padding: 4px 4px 4px 11px;
        transition: border-color 0.14s, box-shadow 0.14s;
      }
      .vv-followup-shell:focus-within {
        border-color: var(--vv-accent);
        box-shadow: 0 0 0 3px var(--vv-accent-soft);
      }
      .vv-followup-shell input {
        flex: 1;
        border: none;
        background: transparent;
        color: var(--vv-ink);
        font-size: 12.2px;
        outline: none;
      }
      .vv-send-btn {
        width: 27px;
        height: 27px;
        border-radius: 8px;
        border: none;
        background: var(--vv-accent-grad);
        box-shadow: 0 3px 10px -2px rgba(124, 58, 237, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.22);
        color: #ffffff;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition: transform 0.12s, filter 0.12s;
      }
      .vv-send-btn:hover { filter: brightness(1.07); }
      .vv-send-btn:active { transform: scale(0.95); }

      /* Footer */
      .vv-foot {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 6px 16px 6px 12px;
        border-top: 1px solid var(--vv-border);
        font-size: 11px;
        color: var(--vv-muted);
        position: relative;
        gap: 8px;
      }
      .vv-foot-left { display: flex; align-items: center; gap: 6px; min-width: 0; overflow: hidden; }
      .vv-foot-right { display: flex; align-items: center; gap: 4px; flex-shrink: 0; }
      .vv-foot-btn {
        background: transparent;
        border: none;
        color: var(--vv-muted);
        font-size: 10.5px;
        font-weight: 600;
        padding: 2px 5px;
        border-radius: 5px;
        cursor: pointer;
      }
      .vv-foot-btn:hover { background: var(--vv-surface); color: var(--vv-ink); }
      .vv-foot-btn.active { background: var(--vv-accent-soft); color: var(--vv-accent); }
      .vv-mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10.5px; color: var(--vv-muted); white-space: nowrap; }
      .vv-link { background: none; border: none; color: var(--vv-accent); font-size: 11px; font-weight: 600; cursor: pointer; white-space: nowrap; }
      .vv-link:hover { text-decoration: underline; }
      .vv-resize {
        position: absolute;
        inset-inline-end: 3px;
        bottom: 3px;
        width: 11px;
        height: 11px;
        cursor: nwse-resize;
        opacity: 0.4;
        background: linear-gradient(135deg, transparent 50%, var(--vv-muted) 50%, var(--vv-muted) 65%, transparent 65%, transparent 78%, var(--vv-muted) 78%);
      }

      /* Shimmer Skeleton */
      .vv-skel-wrap { display: flex; flex-direction: column; gap: 10px; padding: 2px 0; }
      .vv-loading-row { display: flex; align-items: center; gap: 8px; font-size: 12px; color: var(--vv-muted); }
      .vv-spinner { width: 14px; height: 14px; border-radius: 50%; border: 2px solid var(--vv-accent-soft); border-top-color: var(--vv-accent); animation: vvSpin 0.65s linear infinite; }
      @keyframes vvSpin { to { transform: rotate(360deg); } }
      .vv-skel { height: 12px; border-radius: 6px; background: linear-gradient(90deg, var(--vv-surface) 25%, var(--vv-track) 50%, var(--vv-surface) 75%); background-size: 200% 100%; animation: vvShimmer 1.15s ease-in-out infinite; }
      .vv-skel.lg { height: 18px; width: 86%; }
      .vv-skel.md { width: 68%; }
      .vv-skel.box { height: 56px; border-radius: 10px; }
      @keyframes vvShimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }

      .vv-error {
        background: rgba(220, 38, 38, 0.08);
        border: 1px solid rgba(220, 38, 38, 0.25);
        color: #dc2626;
        padding: 10px 12px;
        border-radius: 9px;
        font-size: 12px;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      /* Snip Overlay */
      .vv-snip-overlay {
        position: fixed;
        inset: 0;
        pointer-events: auto;
        display: none;
        background: rgba(12, 12, 18, 0.26);
        cursor: crosshair;
        user-select: none;
      }
      .vv-snip-hint {
        position: fixed;
        top: 18px;
        left: 50%;
        transform: translateX(-50%);
        background: rgba(20, 20, 24, 0.92);
        backdrop-filter: blur(10px);
        color: #ffffff;
        font-size: 12px;
        font-weight: 500;
        padding: 8px 15px;
        border-radius: 999px;
        box-shadow: 0 12px 32px rgba(0, 0, 0, 0.28);
        pointer-events: none;
        white-space: nowrap;
      }
      .vv-snip-box {
        position: fixed;
        display: none;
        border: 1.5px solid #8b5cf6;
        background: rgba(139, 92, 246, 0.06);
        box-shadow: 0 0 0 9999px rgba(12, 12, 18, 0.42);
        pointer-events: none;
      }
      .vv-snip-corner {
        position: absolute;
        width: 8px;
        height: 8px;
        background: #ffffff;
        border: 1.5px solid #7c3aed;
        border-radius: 2px;
      }
      .vv-snip-corner.tl { top: -4px; left: -4px; }
      .vv-snip-corner.tr { top: -4px; right: -4px; }
      .vv-snip-corner.bl { bottom: -4px; left: -4px; }
      .vv-snip-corner.br { bottom: -4px; right: -4px; }
      .vv-snip-dims {
        position: absolute;
        top: -28px;
        left: 0;
        background: linear-gradient(180deg, #8b5cf6 0%, #6d28d9 100%);
        color: #fff;
        font-size: 10.5px;
        font-weight: 600;
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        padding: 3px 8px;
        border-radius: 6px;
        box-shadow: 0 4px 12px rgba(124, 58, 237, 0.4);
        white-space: nowrap;
      }
      .vv-snip-menu {
        position: fixed;
        pointer-events: auto;
        display: none;
        flex-direction: column;
        gap: 6px;
        background: var(--vv-bg);
        backdrop-filter: blur(14px);
        border-radius: 11px;
        padding: 6px;
        box-shadow: var(--vv-shadow);
        animation: vvPop 0.12s ease-out;
      }
      .vv-snip-row { display: flex; align-items: center; gap: 4px; }
      .vv-snip-ask { display: none; gap: 5px; }
      .vv-snip-ask.show { display: flex; }
      .vv-snip-ask input {
        width: 230px;
        border: 1px solid var(--vv-border-hi);
        background: var(--vv-surface);
        color: var(--vv-ink);
        border-radius: 7px;
        padding: 5px 9px;
        font-size: 12px;
        outline: none;
      }
      .vv-snip-ask input:focus { border-color: var(--vv-accent); }
    `;

    // Selection Pill
    pillEl = document.createElement("div");
    pillEl.className = "vv-pill";
    pillEl.innerHTML = `
      <button class="vv-pill-btn primary" id="vvPillExplain">${LOGO_SVG}<span data-i18n="pill_explain">Explain</span></button>
      <span class="vv-pill-sep"></span>
      <button class="vv-pill-btn" id="vvPillSearch">${ICONS.search}<span data-i18n="pill_search">Search</span></button>
      <span class="vv-pill-sep"></span>
      <button class="vv-pill-btn" id="vvPillSnip" title="Alt+Shift+S">${ICONS.snip}</button>
    `;
    pillEl.addEventListener("mousedown", (e) => e.preventDefault());

    // Floating Controllable Card
    cardEl = document.createElement("div");
    cardEl.className = "vv-card";
    cardEl.innerHTML = `
      <div class="vv-head" id="vvDragBar">
        <div class="vv-brand">
          <span class="vv-grip">${ICONS.grip}</span>
          <button class="vv-icbtn" id="vvBackBtn" style="display:none;" title="Previous">${ICONS.back}</button>
          ${LOGO_SVG}
          <span>Vervin</span>
        </div>
        <div class="vv-head-right">
          <select class="vv-select" id="vvLangSelect">
            ${LANGUAGES.map((l) => `<option value="${l}">${l}</option>`).join("")}
          </select>
          <button class="vv-icbtn" id="vvPinBtn">${ICONS.pin}</button>
          <button class="vv-icbtn" id="vvDockBtn">${ICONS.dock}</button>
          <button class="vv-icbtn" id="vvThemeBtn">${ICONS.moon}</button>
          <button class="vv-icbtn" id="vvCloseBtn">${ICONS.close}</button>
        </div>
      </div>

      <div class="vv-modebar">
        <div class="vv-seg">
          <button class="vv-tab active" data-mode="quick" data-i18n="tab_translate">Translate</button>
          <button class="vv-tab" data-mode="explain" data-i18n="tab_explain">Explain</button>
          <button class="vv-tab" data-mode="rewrite" data-i18n="tab_rewrite">Rewrite</button>
          <button class="vv-tab" data-mode="search" data-i18n="tab_search">Search</button>
        </div>
        <button class="vv-snip-chip" id="vvCardSnipBtn" title="Alt+Shift+S">
          ${ICONS.snip}
          <span data-i18n="pill_snip">Snip</span>
        </button>
      </div>

      <div class="vv-tones" id="vvToneBar">
        ${TONES.map((tn) => `<button class="vv-tone ${tn === "Natural" ? "active" : ""}" data-tone="${tn}">${tn}</button>`).join("")}
      </div>

      <div class="vv-body" id="vvBody"></div>

      <form class="vv-followup" id="vvFollowupForm">
        <div class="vv-followup-shell">
          <input type="text" id="vvFollowupInput" />
          <button type="submit" class="vv-send-btn" title="Send">${ICONS.send}</button>
        </div>
      </form>

      <div class="vv-foot">
        <div class="vv-foot-left">
          <span id="vvQuotaText">Ready</span>
          <span class="vv-mono" id="vvLatencyFoot"></span>
        </div>
        <div class="vv-foot-right">
          <button class="vv-foot-btn" id="vvFontBtn">Aa</button>
          <button class="vv-foot-btn" id="vvWideBtn">Wide</button>
          <button class="vv-foot-btn" id="vvMinBtn">—</button>
          <button class="vv-link" id="vvUpgradeBtn" data-i18n="btn_plans">Plans</button>
        </div>
        <div class="vv-resize" id="vvResizeHandle"></div>
      </div>
    `;
    cardEl.addEventListener("mousedown", (e) => e.stopPropagation());

    // Snip Overlay
    snipOverlayEl = document.createElement("div");
    snipOverlayEl.className = "vv-snip-overlay";
    snipOverlayEl.innerHTML = `
      <div class="vv-snip-hint" id="vvSnipHint"></div>
      <div class="vv-snip-box" id="vvSnipBox">
        <span class="vv-snip-dims" id="vvSnipDims">0 × 0</span>
        <span class="vv-snip-corner tl"></span>
        <span class="vv-snip-corner tr"></span>
        <span class="vv-snip-corner bl"></span>
        <span class="vv-snip-corner br"></span>
      </div>
    `;

    // Snip Action Menu
    snipMenuEl = document.createElement("div");
    snipMenuEl.className = "vv-snip-menu";
    snipMenuEl.innerHTML = `
      <div class="vv-snip-row">
        <button class="vv-btn vv-btn-primary" data-snip-act="translate" data-i18n="snip_act_translate">Translate</button>
        <button class="vv-btn" data-snip-act="explain" data-i18n="snip_act_explain">Explain</button>
        <button class="vv-btn" data-snip-act="ocr" data-i18n="snip_act_ocr">Copy OCR</button>
        <button class="vv-btn" id="vvSnipAskToggle" data-i18n="snip_act_ask">Ask...</button>
        <button class="vv-btn" id="vvSnipCancelBtn" aria-label="Cancel">${ICONS.close}</button>
      </div>
      <form class="vv-snip-ask" id="vvSnipAskForm">
        <input type="text" id="vvSnipAskInput" />
        <button type="submit" class="vv-btn vv-btn-primary" data-i18n="btn_ask">Ask</button>
      </form>
    `;
    snipMenuEl.addEventListener("mousedown", (e) => e.stopPropagation());

    shadow.appendChild(style);
    shadow.appendChild(pillEl);
    shadow.appendChild(cardEl);
    shadow.appendChild(snipOverlayEl);
    shadow.appendChild(snipMenuEl);
    document.documentElement.appendChild(host);

    applyLocalization();
    applyTheme();
    wireControls();
    wireSnipOverlay();
  }

  function applyTheme() {
    if (!cardEl || !pillEl || !snipMenuEl) return;
    const dark = isDarkResolved();
    cardEl.classList.toggle("dark", dark);
    pillEl.classList.toggle("dark", dark);
    snipMenuEl.classList.toggle("dark", dark);
    const btn = shadow?.getElementById("vvThemeBtn");
    if (btn) btn.innerHTML = dark ? ICONS.sun : ICONS.moon;
  }

  function applyLocalization() {
    if (!shadow) return;
    const rtl = globalThis.vervinIsRtl ? globalThis.vervinIsRtl(uiLang) : false;
    cardEl.dir = rtl ? "rtl" : "ltr";
    pillEl.dir = rtl ? "rtl" : "ltr";
    snipMenuEl.dir = rtl ? "rtl" : "ltr";

    shadow.querySelectorAll("[data-i18n]").forEach((el) => {
      el.textContent = t(el.dataset.i18n);
    });
    shadow.getElementById("vvFollowupInput").placeholder = t("placeholder_followup");
    shadow.getElementById("vvSnipHint").textContent = t("snip_hint");
    shadow.getElementById("vvSnipAskInput").placeholder = t("snip_ask_placeholder");
    shadow.getElementById("vvPinBtn").title = t("tooltip_pin");
    shadow.getElementById("vvDockBtn").title = t("tooltip_dock");
    shadow.getElementById("vvWideBtn").title = t("tooltip_wide");
    shadow.getElementById("vvMinBtn").title = t("tooltip_min");
    shadow.getElementById("vvFontBtn").title = t("tooltip_font");
    shadow.getElementById("vvCloseBtn").title = t("tooltip_close");
  }

  function wireControls() {
    shadow.getElementById("vvPillExplain").addEventListener("click", (e) => {
      e.stopPropagation();
      currentMode = "quick";
      openCardAndRun();
    });
    shadow.getElementById("vvPillSearch").addEventListener("click", (e) => {
      e.stopPropagation();
      currentMode = "search";
      openCardAndRun();
    });
    shadow.getElementById("vvPillSnip").addEventListener("click", (e) => {
      e.stopPropagation();
      startSnipMode();
    });

    shadow.getElementById("vvCardSnipBtn").addEventListener("click", startSnipMode);
    shadow.getElementById("vvCloseBtn").addEventListener("click", () => {
      isPinned = false;
      shadow.getElementById("vvPinBtn").classList.remove("active");
      hideAll(true);
    });

    shadow.getElementById("vvThemeBtn").addEventListener("click", () => {
      themePref = isDarkResolved() ? "light" : "dark";
      applyTheme();
      safeSend({ type: "VERVIN_SAVE_SETTINGS", payload: { theme: themePref } });
    });

    shadow.getElementById("vvBackBtn").addEventListener("click", () => {
      if (cardHistoryIndex > 0) {
        cardHistoryIndex -= 1;
        const snap = cardHistory[cardHistoryIndex];
        if (snap) {
          currentSelectionText = snap.text;
          currentMode = snap.mode;
          syncTabUI();
          if (snap.mode === "search") renderSearchResult({ ...snap.result, cached: true });
          else renderTextResult({ ...snap.result, cached: true });
          shadow.getElementById("vvBackBtn").style.display = cardHistoryIndex > 0 ? "inline-flex" : "none";
        }
      }
    });

    shadow.getElementById("vvPinBtn").addEventListener("click", () => {
      isPinned = !isPinned;
      shadow.getElementById("vvPinBtn").classList.toggle("active", isPinned);
    });

    shadow.getElementById("vvDockBtn").addEventListener("click", () => {
      isDockedRight = !isDockedRight;
      cardEl.classList.toggle("docked", isDockedRight);
      shadow.getElementById("vvDockBtn").classList.toggle("active", isDockedRight);
      if (isDockedRight) {
        isPinned = true;
        shadow.getElementById("vvPinBtn").classList.add("active");
      }
    });

    shadow.getElementById("vvWideBtn").addEventListener("click", () => {
      isWide = !isWide;
      cardEl.style.width = "";
      cardEl.classList.toggle("wide", isWide);
      shadow.getElementById("vvWideBtn").classList.toggle("active", isWide);
    });

    shadow.getElementById("vvFontBtn").addEventListener("click", () => {
      isLargeFont = !isLargeFont;
      cardEl.classList.toggle("large-font", isLargeFont);
      shadow.getElementById("vvFontBtn").classList.toggle("active", isLargeFont);
      safeSend({ type: "VERVIN_SAVE_SETTINGS", payload: { fontScale: isLargeFont ? "large" : "normal" } });
    });

    shadow.getElementById("vvMinBtn").addEventListener("click", () => {
      isMinimized = !isMinimized;
      cardEl.classList.toggle("minimized", isMinimized);
      shadow.getElementById("vvMinBtn").classList.toggle("active", isMinimized);
    });

    shadow.getElementById("vvUpgradeBtn").addEventListener("click", () => {
      safeSend({ type: "VERVIN_OPEN_POPUP_UPGRADE" });
    });

    const langSelect = shadow.getElementById("vvLangSelect");
    langSelect.value = currentTargetLang;
    langSelect.addEventListener("change", () => {
      currentTargetLang = langSelect.value;
      safeSend({ type: "VERVIN_SAVE_SETTINGS", payload: { targetLang: currentTargetLang } });
      runCurrentMode();
    });

    shadow.querySelectorAll(".vv-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        currentMode = tab.dataset.mode;
        syncTabUI();
        runCurrentMode();
      });
    });

    shadow.querySelectorAll(".vv-tone").forEach((btn) => {
      btn.addEventListener("click", () => {
        currentTone = btn.dataset.tone;
        shadow.querySelectorAll(".vv-tone").forEach((b) => b.classList.toggle("active", b === btn));
        runCurrentMode();
      });
    });

    // Unified Drag + Resize handler
    let dragMode = null;
    let ox = 0, oy = 0, sw = 416, sh = 420;

    shadow.getElementById("vvDragBar").addEventListener("mousedown", (e) => {
      if (e.target.closest("button, select")) return;
      if (isDockedRight) {
        isDockedRight = false;
        cardEl.classList.remove("docked");
        shadow.getElementById("vvDockBtn").classList.remove("active");
      }
      const r = cardEl.getBoundingClientRect();
      dragMode = "move";
      ox = e.clientX - r.left;
      oy = e.clientY - r.top;
      e.preventDefault();
    });

    shadow.getElementById("vvResizeHandle").addEventListener("mousedown", (e) => {
      const r = cardEl.getBoundingClientRect();
      dragMode = "resize";
      ox = e.clientX;
      oy = e.clientY;
      sw = r.width;
      sh = r.height;
      e.preventDefault();
      e.stopPropagation();
    });

    window.addEventListener("mousemove", (e) => {
      if (!dragMode) return;
      if (dragMode === "move") {
        userPositioned = true;
        const maxX = window.innerWidth - Math.min(cardEl.offsetWidth || 340, window.innerWidth) - 8;
        const maxY = window.innerHeight - 44;
        cardEl.style.left = `${Math.round(Math.max(8, Math.min(maxX, e.clientX - ox)))}px`;
        cardEl.style.top = `${Math.round(Math.max(8, Math.min(maxY, e.clientY - oy)))}px`;
      } else if (dragMode === "resize") {
        const w = Math.max(330, Math.min(window.innerWidth - 24, sw + (e.clientX - ox)));
        const h = Math.max(240, Math.min(window.innerHeight - 24, sh + (e.clientY - oy)));
        cardEl.style.width = `${Math.round(w)}px`;
        cardEl.style.maxHeight = `${Math.round(h)}px`;
      }
    });
    window.addEventListener("mouseup", () => {
      dragMode = null;
    });

    // Keep floating card cleanly inside viewport if browser window is resized
    window.addEventListener("resize", () => {
      if (!cardEl || cardEl.style.display !== "flex" || isDockedRight) return;
      const r = cardEl.getBoundingClientRect();
      const maxX = Math.max(8, window.innerWidth - r.width - 8);
      const maxY = Math.max(8, window.innerHeight - 48);
      if (r.left > maxX) cardEl.style.left = `${Math.round(maxX)}px`;
      if (r.top > maxY) cardEl.style.top = `${Math.round(maxY)}px`;
    });

    shadow.getElementById("vvFollowupForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const input = shadow.getElementById("vvFollowupInput");
      const q = input.value.trim();
      if (!q) return;
      input.value = "";
      runFollowup(q);
    });
  }

  function wireSnipOverlay() {
    const box = shadow.getElementById("vvSnipBox");
    const dims = shadow.getElementById("vvSnipDims");
    let sx = 0, sy = 0, dragging = false;

    function findMedia(x, y) {
      snipOverlayEl.style.pointerEvents = "none";
      const el = document.elementFromPoint(x, y);
      snipOverlayEl.style.pointerEvents = "auto";
      const media = el?.closest?.("img, canvas, video, svg, figure");
      if (!media) return null;
      const r = media.getBoundingClientRect();
      return r.width >= 24 && r.height >= 24 ? r : null;
    }

    function paintBox(r) {
      box.style.display = "block";
      box.style.left = `${Math.round(r.left)}px`;
      box.style.top = `${Math.round(r.top)}px`;
      box.style.width = `${Math.round(r.width)}px`;
      box.style.height = `${Math.round(r.height)}px`;
      dims.textContent = `${Math.round(r.width)} × ${Math.round(r.height)}`;
    }

    snipOverlayEl.addEventListener("mousemove", (e) => {
      if (dragging) {
        paintBox({
          left: Math.min(sx, e.clientX),
          top: Math.min(sy, e.clientY),
          width: Math.abs(e.clientX - sx),
          height: Math.abs(e.clientY - sy),
        });
      } else if (e.shiftKey) {
        const snap = findMedia(e.clientX, e.clientY);
        if (snap) paintBox(snap);
        else box.style.display = "none";
      }
    });

    snipOverlayEl.addEventListener("mousedown", (e) => {
      snipMenuEl.style.display = "none";
      if (e.shiftKey) {
        const snap = findMedia(e.clientX, e.clientY);
        if (snap) {
          pendingSnipRect = { left: snap.left, top: snap.top, width: snap.width, height: snap.height, right: snap.right, bottom: snap.bottom };
          finishSnipSelection(pendingSnipRect);
          return;
        }
      }
      dragging = true;
      sx = e.clientX;
      sy = e.clientY;
      paintBox({ left: sx, top: sy, width: 0, height: 0 });
    });

    snipOverlayEl.addEventListener("mouseup", (e) => {
      if (!dragging) return;
      dragging = false;
      const rect = {
        left: Math.min(sx, e.clientX),
        top: Math.min(sy, e.clientY),
        width: Math.abs(e.clientX - sx),
        height: Math.abs(e.clientY - sy),
        right: Math.max(sx, e.clientX),
        bottom: Math.max(sy, e.clientY),
      };
      if (rect.width < 12 || rect.height < 12) {
        stopSnipMode();
        return;
      }
      pendingSnipRect = rect;
      finishSnipSelection(rect);
    });

    snipMenuEl.querySelectorAll("[data-snip-act]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const act = btn.dataset.snipAct;
        const rect = pendingSnipRect;
        stopSnipMode();
        if (rect) captureAndAnalyzeRegion(rect, act, "");
      });
    });

    shadow.getElementById("vvSnipAskToggle").addEventListener("click", () => {
      const row = shadow.getElementById("vvSnipAskForm");
      row.classList.toggle("show");
      if (row.classList.contains("show")) {
        // Re-clamp snip menu inside viewport after expanding Ask input
        const mr = snipMenuEl.getBoundingClientRect();
        if (mr.bottom > window.innerHeight - 12) {
          snipMenuEl.style.top = `${Math.max(12, window.innerHeight - mr.height - 12)}px`;
        }
        if (mr.right > window.innerWidth - 12) {
          snipMenuEl.style.left = `${Math.max(12, window.innerWidth - mr.width - 12)}px`;
        }
        shadow.getElementById("vvSnipAskInput").focus();
      }
    });

    shadow.getElementById("vvSnipAskForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const prompt = shadow.getElementById("vvSnipAskInput").value.trim();
      shadow.getElementById("vvSnipAskInput").value = "";
      const rect = pendingSnipRect;
      stopSnipMode();
      if (rect) captureAndAnalyzeRegion(rect, "ask", prompt);
    });

    shadow.getElementById("vvSnipCancelBtn").addEventListener("click", stopSnipMode);
  }

  function finishSnipSelection(rect) {
    if (!snipActionMenuEnabled) {
      stopSnipMode();
      captureAndAnalyzeRegion(rect, "translate", "");
      return;
    }
    shadow.getElementById("vvSnipAskForm").classList.remove("show");
    snipMenuEl.style.display = "flex";
    const menuW = 360;
    const menuH = 54;
    const left = Math.max(12, Math.min(window.innerWidth - menuW - 12, rect.left));
    const top = rect.bottom + menuH + 16 <= window.innerHeight ? rect.bottom + 10 : Math.max(12, rect.top - menuH - 10);
    snipMenuEl.style.left = `${Math.round(left)}px`;
    snipMenuEl.style.top = `${Math.round(top)}px`;
  }

  function startSnipMode() {
    ensureShadowUI();
    hideAll(true);
    pendingSnipRect = null;
    snipOverlayEl.style.display = "block";
    shadow.getElementById("vvSnipBox").style.display = "none";
    snipMenuEl.style.display = "none";
  }

  function stopSnipMode() {
    if (snipOverlayEl) snipOverlayEl.style.display = "none";
    if (snipMenuEl) snipMenuEl.style.display = "none";
  }

  function captureAndAnalyzeRegion(rect, snipMode = "translate", prompt = "") {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        safeSend({ type: "VERVIN_CAPTURE_TAB" }, (cap) => {
          if (!cap?.ok || !cap.dataUrl) {
            openCardAt(rect);
            showError({ error: cap?.error || "Could not capture screen on this tab." });
            return;
          }
          const img = new Image();
          img.onload = () => {
            // Exact screenshot-to-viewport ratio fixes crop misalignment at any browser zoom (75%-150%) or Retina DPI
            const scaleX = img.width / Math.max(1, window.innerWidth);
            const scaleY = img.height / Math.max(1, window.innerHeight);
            const sx = Math.max(0, Math.round(rect.left * scaleX));
            const sy = Math.max(0, Math.round(rect.top * scaleY));
            const sw = Math.max(1, Math.min(img.width - sx, Math.round(rect.width * scaleX)));
            const sh = Math.max(1, Math.min(img.height - sy, Math.round(rect.height * scaleY)));
            const canvas = document.createElement("canvas");
            const scale = Math.min(1, 1400 / Math.max(sw, sh, 1));
            canvas.width = Math.max(1, Math.round(sw * scale));
            canvas.height = Math.max(1, Math.round(sh * scale));
            canvas.getContext("2d").drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);

            currentPhotoDataUrl = canvas.toDataURL("image/png");
            currentPhotoImageUrl = "";
            currentSnipMode = snipMode;
            currentSnipPrompt = prompt;
            currentMode = "photo";
            currentRect = rect;
            openCardAndRun();
          };
          img.src = cap.dataUrl;
        });
      });
    });
  }

  function syncTabUI() {
    shadow.querySelectorAll(".vv-tab").forEach((tb) => tb.classList.toggle("active", tb.dataset.mode === currentMode));
    shadow.getElementById("vvToneBar").classList.toggle("show", currentMode === "rewrite");
  }

  function hidePill() {
    if (pillEl) pillEl.style.display = "none";
  }

  function hideAll(force = false) {
    hidePill();
    if (force || !isPinned) {
      if (cardEl) cardEl.style.display = "none";
      userPositioned = false;
    }
  }

  function openCardAt(rect) {
    ensureShadowUI();
    hidePill();
    const alreadyOpen = cardEl.style.display === "flex";
    isMinimized = false;
    cardEl.classList.remove("minimized");
    cardEl.classList.toggle("wide", isWide);
    cardEl.classList.toggle("large-font", isLargeFont);
    cardEl.classList.toggle("docked", isDockedRight);
    shadow.getElementById("vvPinBtn").classList.toggle("active", isPinned);
    shadow.getElementById("vvWideBtn").classList.toggle("active", isWide);
    shadow.getElementById("vvFontBtn").classList.toggle("active", isLargeFont);
    shadow.getElementById("vvDockBtn").classList.toggle("active", isDockedRight);
    cardEl.style.display = "flex";
    shadow.getElementById("vvLangSelect").value = currentTargetLang;
    syncTabUI();

    if ((alreadyOpen && (isPinned || userPositioned)) || isDockedRight) return;

    const width = isWide ? 530 : 416;
    const estH = 380;
    const pad = 12;
    const validRect = rect && (rect.width > 0 || rect.height > 0 || rect.left > 0 || rect.top > 0);
    const r = validRect ? rect : { left: window.innerWidth - width - 24, top: 72, bottom: 72, right: window.innerWidth - 24, height: 0 };

    let left = r.left;
    let top = (r.bottom || r.top) + 10;

    // Smart 4-quadrant placement: below -> above -> side of tall selection -> viewport clamped
    if (top + estH > window.innerHeight - pad) {
      if ((r.top || 0) - estH - 10 >= pad) {
        top = r.top - estH - 10;
      } else if ((r.right || 0) + width + 16 <= window.innerWidth - pad) {
        left = r.right + 12;
        top = Math.max(pad, Math.min(window.innerHeight - estH - pad, r.top || pad));
      } else {
        top = Math.max(pad, window.innerHeight - estH - pad);
      }
    }
    if (left + width > window.innerWidth - pad) left = Math.max(pad, window.innerWidth - width - pad);
    if (left < pad) left = pad;

    cardEl.style.left = `${Math.round(left)}px`;
    cardEl.style.top = `${Math.round(top)}px`;
  }

  function openCardAndRun() {
    openCardAt(currentRect);
    runCurrentMode();
  }

  function showLoading(label) {
    shadow.getElementById("vvLatencyFoot").textContent = "";
    shadow.getElementById("vvBody").innerHTML = `
      <div class="vv-skel-wrap">
        <div class="vv-loading-row"><div class="vv-spinner"></div><span>${esc(label)}</span></div>
        <div class="vv-skel lg"></div>
        <div class="vv-skel md"></div>
        <div class="vv-skel box"></div>
      </div>`;
  }

  function pushCardHistory(mode, text, result) {
    if (!text || !result) return;
    const prev = cardHistory[cardHistoryIndex];
    if (prev && prev.text === text && prev.mode === mode) return;
    cardHistory.splice(cardHistoryIndex + 1);
    cardHistory.push({ mode, text, result });
    if (cardHistory.length > 15) cardHistory.shift();
    cardHistoryIndex = cardHistory.length - 1;
    const btn = shadow?.getElementById("vvBackBtn");
    if (btn) btn.style.display = cardHistoryIndex > 0 ? "inline-flex" : "none";
  }

  function updateQuotaFooter(usage) {
    if (!usage) return;
    shadow.getElementById("vvQuotaText").textContent = t("quota_left", {
      remaining: usage.remainingToday,
      limit: usage.dailyLimit,
      plan: usage.planName,
    });
  }

  function showError(resp) {
    const body = shadow.getElementById("vvBody");
    const isQuota = resp?.code === "LIMIT_REACHED" || resp?.code === "CHAR_LIMIT_EXCEEDED";
    body.innerHTML = `
      <div class="vv-error">
        <div>${esc(resp?.error || "Could not complete request. Please try again.")}</div>
        ${isQuota ? `<button class="vv-btn vv-btn-primary" id="vvInlineUpgrade">${esc(t("btn_upgrade"))}</button>` : ""}
      </div>`;
    shadow.getElementById("vvInlineUpgrade")?.addEventListener("click", () => {
      safeSend({ type: "VERVIN_OPEN_POPUP_UPGRADE" });
    });
  }

  function renderTextResult(r) {
    lastResultText = r.translation || "";
    shadow.getElementById("vvLatencyFoot").textContent = r.cached ? "cached" : `${r.latency_ms || 0} ms`;

    const notesHtml = (r.grammar_notes || [])
      .map((n) => `<div class="vv-note"><strong>${esc(n.term)}</strong> — ${fmt(n.note)}</div>`)
      .join("");
    const altsHtml = (r.alternatives || [])
      .map(
        (a, i) => `
        <div class="vv-alt" data-alt-idx="${i}">
          <div class="vv-alt-left"><span class="vv-alt-lbl">${esc(a.label)}</span><span>${fmt(a.text)}</span></div>
          <span class="vv-alt-hint">${esc(t("btn_copy"))}</span>
        </div>`
      )
      .join("");

    shadow.getElementById("vvBody").innerHTML = `
      <div class="vv-hero">
        <div class="vv-hero-top">
          <div class="vv-tags">
            <span class="vv-pill-tag">${esc(r.detected_language || "Auto")} → ${esc(currentTargetLang)}</span>
            ${r.tone ? `<span class="vv-tone-tag">${esc(r.tone)}</span>` : ""}
          </div>
          <div class="vv-hero-actions">
            <button class="vv-icbtn" id="vvCopyBtn" title="${esc(t("btn_copy"))}">${ICONS.copy}</button>
            <button class="vv-icbtn" id="vvSpeakBtn" title="${esc(t("btn_listen"))}">${ICONS.speak}</button>
            <button class="vv-icbtn" id="vvSaveBtn" title="${esc(t("btn_save"))}">${ICONS.save}</button>
          </div>
        </div>
        <div class="vv-trans">${fmt(r.translation)}</div>
        ${r.pronunciation ? `<div class="vv-pron">${esc(r.pronunciation)}</div>` : ""}
        ${currentEditableEl ? `<div class="vv-action-strip"><button class="vv-btn vv-btn-primary" id="vvReplaceBtn">${esc(t("btn_replace"))}</button></div>` : ""}
      </div>
      ${r.explanation ? `<div class="vv-explain">${fmt(r.explanation)}</div>` : ""}
      ${notesHtml ? `<div><div class="vv-sec-lbl">${esc(t("sec_notes"))}</div><div class="vv-list">${notesHtml}</div></div>` : ""}
      ${altsHtml ? `<div><div class="vv-sec-lbl">${esc(t("sec_alternatives"))}</div><div class="vv-list">${altsHtml}</div></div>` : ""}
      <div id="vvFollowupSlot"></div>`;

    wireResultActions(r);
  }

  function renderSearchResult(r) {
    lastResultText = r.summary || "";
    shadow.getElementById("vvLatencyFoot").textContent = r.cached ? "cached" : `${r.latency_ms || 0} ms`;

    const pointsHtml = (r.key_points || []).map((pt) => `<div class="vv-note">${fmt(pt)}</div>`).join("");
    const sourcesHtml = (r.sources || [])
      .map(
        (s, i) => `
        <a class="vv-source" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">
          <div class="vv-source-title">[${i + 1}] ${esc(s.title)}</div>
          <div class="vv-source-url">${esc(s.url)}</div>
          ${s.snippet ? `<div class="vv-source-snip">${esc(s.snippet)}</div>` : ""}
        </a>`
      )
      .join("");

    shadow.getElementById("vvBody").innerHTML = `
      <div class="vv-hero">
        <div class="vv-hero-top">
          <span class="vv-pill-tag">${esc(t("tab_search"))}</span>
          <div class="vv-hero-actions">
            <button class="vv-icbtn" id="vvCopyBtn" title="${esc(t("btn_copy"))}">${ICONS.copy}</button>
            <button class="vv-icbtn" id="vvSaveBtn" title="${esc(t("btn_save"))}">${ICONS.save}</button>
          </div>
        </div>
        <div class="vv-trans" style="font-size:13.5px; font-weight:500;">${fmt(r.summary)}</div>
      </div>
      ${pointsHtml ? `<div><div class="vv-sec-lbl">${esc(t("sec_key_points"))}</div><div class="vv-list">${pointsHtml}</div></div>` : ""}
      ${sourcesHtml ? `<div><div class="vv-sec-lbl">${esc(t("sec_sources"))}</div><div class="vv-list">${sourcesHtml}</div></div>` : ""}
      <div id="vvFollowupSlot"></div>`;

    wireResultActions({ translation: r.summary, explanation: (r.key_points || []).join(" • ") });
  }

  function runCurrentMode() {
    if (currentMode === "search") return runWebSearch();
    if (currentMode === "photo") return runPhotoVision();
    return runTextAnalyze();
  }

  function runTextAnalyze() {
    const cacheKey = `text|${currentMode}|${currentTargetLang}|${currentTone}|${currentSelectionText}`;
    const hit = cacheGet(cacheKey);
    if (hit) return renderTextResult({ ...hit, cached: true });

    const reqId = ++activeRequestId;
    showLoading(t("loading_text"));
    safeSend(
      {
        type: "VERVIN_ANALYZE",
        payload: { text: currentSelectionText, targetLang: currentTargetLang, mode: currentMode, tone: currentTone },
      },
      (resp) => {
        if (reqId !== activeRequestId) return;
        updateQuotaFooter(resp?.usage);
        if (!resp || resp.error) return showError(resp);
        cacheSet(cacheKey, resp.result);
        pushCardHistory(currentMode, currentSelectionText, resp.result);
        renderTextResult(resp.result);
      }
    );
  }

  function runWebSearch() {
    const cacheKey = `search|${currentTargetLang}|${currentSelectionText}`;
    const hit = cacheGet(cacheKey);
    if (hit) return renderSearchResult({ ...hit, cached: true });

    const reqId = ++activeRequestId;
    showLoading(t("loading_search"));
    safeSend({ type: "VERVIN_WEB_SEARCH", payload: { query: currentSelectionText, targetLang: currentTargetLang } }, (resp) => {
      if (reqId !== activeRequestId) return;
      updateQuotaFooter(resp?.usage);
      if (!resp || resp.error) return showError(resp);
      cacheSet(cacheKey, resp.result);
      pushCardHistory("search", currentSelectionText, resp.result);
      renderSearchResult(resp.result);
    });
  }

  function runPhotoVision() {
    const reqId = ++activeRequestId;
    showLoading(t("loading_photo"));
    safeSend(
      {
        type: "VERVIN_ANALYZE_IMAGE",
        payload: {
          dataUrl: currentPhotoDataUrl,
          imageUrl: currentPhotoImageUrl,
          targetLang: currentTargetLang,
          snipMode: currentSnipMode,
          prompt: currentSnipPrompt,
        },
      },
      (resp) => {
        if (reqId !== activeRequestId) return;
        updateQuotaFooter(resp?.usage);
        if (!resp || resp.error) return showError(resp);

        const r = resp.result;
        lastResultText = r.translation || r.extracted_text || r.explanation || "";
        currentSelectionText = r.extracted_text || currentSelectionText || "Snipped photo";
        shadow.getElementById("vvLatencyFoot").textContent = `${r.latency_ms || 0} ms`;

        if (currentSnipMode === "ocr" && (r.extracted_text || r.translation)) {
          navigator.clipboard.writeText(r.extracted_text || r.translation).catch(() => {});
        }

        const notesHtml = (r.grammar_notes || [])
          .map((n) => `<div class="vv-note"><strong>${esc(n.term)}</strong> — ${fmt(n.note)}</div>`)
          .join("");

        shadow.getElementById("vvBody").innerHTML = `
          ${r.image_preview ? `<img class="vv-thumb" src="${r.image_preview}" alt="Snip" />` : ""}
          <div class="vv-hero">
            <div class="vv-hero-top">
              <span class="vv-pill-tag">${esc(t("tab_photo"))} · ${esc(currentSnipMode.toUpperCase())}</span>
              <div class="vv-hero-actions">
                <button class="vv-icbtn" id="vvCopyBtn" title="${esc(t("btn_copy"))}">${ICONS.copy}</button>
                <button class="vv-icbtn" id="vvSaveBtn" title="${esc(t("btn_save"))}">${ICONS.save}</button>
              </div>
            </div>
            <div class="vv-trans">${fmt(r.translation)}</div>
          </div>
          ${r.extracted_text ? `<div><div class="vv-sec-lbl">${esc(t("sec_detected_text"))}</div><div class="vv-ocr">${esc(r.extracted_text)}</div></div>` : ""}
          ${r.explanation ? `<div class="vv-explain">${fmt(r.explanation)}</div>` : ""}
          ${notesHtml ? `<div><div class="vv-sec-lbl">${esc(t("sec_notes"))}</div><div class="vv-list">${notesHtml}</div></div>` : ""}
          <div id="vvFollowupSlot"></div>
          <div class="vv-action-strip">
            ${r.extracted_text ? `<button class="vv-btn" id="vvCopyOcrBtn">${esc(t("btn_copy_ocr"))}</button>` : ""}
            ${r.extracted_text ? `<button class="vv-btn" id="vvSearchOcrBtn">${esc(t("btn_search_ocr"))}</button>` : ""}
            <button class="vv-btn" id="vvResnipBtn">${esc(t("btn_resnip"))}</button>
            ${r.image_preview ? `<button class="vv-btn" id="vvDownloadSnipBtn">PNG</button>` : ""}
          </div>`;

        wireResultActions(r);
        shadow.querySelector(".vv-thumb")?.addEventListener("click", (e) => e.target.classList.toggle("zoomed"));
        shadow.getElementById("vvCopyOcrBtn")?.addEventListener("click", (e) => {
          navigator.clipboard.writeText(r.extracted_text || "");
          e.target.textContent = t("btn_copied");
        });
        shadow.getElementById("vvSearchOcrBtn")?.addEventListener("click", () => {
          currentSelectionText = r.extracted_text || r.translation || "";
          currentMode = "search";
          syncTabUI();
          runWebSearch();
        });
        shadow.getElementById("vvResnipBtn")?.addEventListener("click", startSnipMode);
        shadow.getElementById("vvDownloadSnipBtn")?.addEventListener("click", () => {
          const a = document.createElement("a");
          a.href = r.image_preview;
          a.download = `vervin-snip-${Date.now()}.png`;
          a.click();
        });
      }
    );
  }

  function runFollowup(question) {
    const slot = shadow.getElementById("vvFollowupSlot");
    if (!slot) return;
    slot.innerHTML = `<div class="vv-loading-row"><div class="vv-spinner"></div><span>${esc(t("loading_followup"))}</span></div>`;
    safeSend(
      {
        type: "VERVIN_FOLLOWUP",
        payload: { question, contextText: currentSelectionText, previousTranslation: lastResultText, targetLang: currentTargetLang },
      },
      (resp) => {
        updateQuotaFooter(resp?.usage);
        if (!resp || resp.error) {
          slot.innerHTML = `<div class="vv-error">${esc(resp?.error || "Follow-up failed.")}</div>`;
          return;
        }
        slot.innerHTML = `<div class="vv-followup-ans">${fmt(resp.result.answer)}</div>`;
      }
    );
  }

  function replaceSelectionText(newText) {
    if (!currentEditableEl || !document.contains(currentEditableEl)) return false;
    if (currentEditableEl.tagName === "TEXTAREA" || currentEditableEl.tagName === "INPUT") {
      if (!savedInputRange) return false;
      currentEditableEl.focus();
      const { start, end } = savedInputRange;
      currentEditableEl.value = currentEditableEl.value.slice(0, start) + newText + currentEditableEl.value.slice(end);
      currentEditableEl.setSelectionRange(start, start + newText.length);
      currentEditableEl.dispatchEvent(new Event("input", { bubbles: true }));
      return true;
    }
    if (currentEditableEl.isContentEditable && savedRange) {
      currentEditableEl.focus();
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(savedRange);
      document.execCommand("insertText", false, newText);
      return true;
    }
    return false;
  }

  function wireResultActions(r) {
    shadow.getElementById("vvCopyBtn")?.addEventListener("click", (e) => {
      const btn = e.currentTarget;
      navigator.clipboard.writeText(r.translation || "");
      btn.classList.add("active");
      btn.innerHTML = ICONS.check;
      setTimeout(() => {
        btn.classList.remove("active");
        btn.innerHTML = ICONS.copy;
      }, 1300);
    });

    shadow.getElementById("vvSpeakBtn")?.addEventListener("click", () => {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(new SpeechSynthesisUtterance(r.translation || currentSelectionText));
      }
    });

    shadow.getElementById("vvSaveBtn")?.addEventListener("click", (e) => {
      const btn = e.currentTarget;
      safeSend(
        {
          type: "VERVIN_SAVE_PHRASE",
          payload: {
            source: currentSelectionText,
            translation: r.translation,
            explanation: r.explanation,
            targetLang: currentTargetLang,
            url: window.location.href,
          },
        },
        (saveRes) => {
          if (!saveRes?.error) {
            btn.classList.add("active");
            btn.innerHTML = ICONS.check;
            setTimeout(() => {
              btn.innerHTML = ICONS.save;
            }, 1400);
          }
        }
      );
    });

    shadow.getElementById("vvReplaceBtn")?.addEventListener("click", (e) => {
      if (replaceSelectionText(r.translation || "")) e.target.textContent = t("btn_replaced");
    });

    shadow.querySelectorAll(".vv-alt").forEach((el) => {
      el.addEventListener("click", () => {
        const altText = r.alternatives?.[Number(el.dataset.altIdx)]?.text || "";
        if (!altText) return;
        navigator.clipboard.writeText(altText);
        const hint = el.querySelector(".vv-alt-hint");
        const prev = hint.textContent;
        hint.textContent = t("btn_copied");
        hint.style.opacity = "1";
        setTimeout(() => {
          hint.textContent = prev;
          hint.style.opacity = "";
        }, 1200);
      });
    });
  }

  function detectSelection() {
    const active = document.activeElement;
    let text = "";
    let rect = null;
    currentEditableEl = null;
    savedRange = null;
    savedInputRange = null;

    if (active && active.tagName === "INPUT" && active.type === "password") return false;
    if (active && (active.tagName === "TEXTAREA" || (active.tagName === "INPUT" && /^(text|search|email|url)$/i.test(active.type)))) {
      const s = active.selectionStart;
      const e = active.selectionEnd;
      if (typeof s === "number" && typeof e === "number" && e > s) {
        text = active.value.slice(s, e).trim();
        rect = active.getBoundingClientRect();
        currentEditableEl = active;
        savedInputRange = { start: s, end: e };
      }
    } else {
      const sel = window.getSelection();
      if (sel && !sel.isCollapsed) {
        text = sel.toString().trim();
        if (sel.rangeCount > 0) {
          const range = sel.getRangeAt(0);
          const rects = range.getClientRects();
          // Use last line rect for crisp pill/card placement on multi-line selections
          rect = rects.length ? rects[rects.length - 1] : range.getBoundingClientRect();
          if (active && active.isContentEditable) {
            currentEditableEl = active;
            savedRange = range.cloneRange();
          }
        }
      }
    }

    if (text && text.length >= 2 && rect && (rect.width > 0 || rect.height > 0)) {
      currentSelectionText = text;
      currentRect = rect;
      return true;
    }
    return false;
  }

  function showPillAt(rect) {
    ensureShadowUI();
    pillEl.style.display = "inline-flex";
    const pillW = 205;
    const pillH = 38;
    const pad = 10;
    const left = Math.min(window.innerWidth - pillW - pad, Math.max(pad, rect.right - 70));
    // Flip pill cleanly BELOW selection when highlighted near top of viewport so it never covers text
    const top = rect.top >= pillH + pad + 6 ? rect.top - pillH - 6 : Math.min(window.innerHeight - pillH - pad, rect.bottom + 8);
    pillEl.style.left = `${Math.round(left)}px`;
    pillEl.style.top = `${Math.round(top)}px`;
  }

  function applySettings(s) {
    if (!s) return;
    currentTargetLang = s.targetLang || "English";
    floatingEnabled = s.floatingEnabled !== false;
    snipActionMenuEnabled = s.snipActionMenu !== false;
    isLargeFont = s.fontScale === "large";
    themePref = s.theme || "auto";
    disabledDomains = Array.isArray(s.disabledDomains) ? s.disabledDomains : [];
    uiLang = s.uiLang && s.uiLang !== "auto" ? s.uiLang : globalThis.vervinDetectUiLang ? globalThis.vervinDetectUiLang() : "en";
    if (shadow) {
      applyLocalization();
      applyTheme();
    }
  }

  safeSend({ type: "VERVIN_GET_STATE" }, (res) => {
    if (!res?.settings) return;
    isPinned = Boolean(res.settings.popupPinnedDefault);
    isWide = Boolean(res.settings.popupWideDefault);
    applySettings(res.settings);
  });

  if (chrome?.storage?.onChanged) {
    chrome.storage.onChanged.addListener((changes) => {
      if (changes.settings?.newValue) applySettings(changes.settings.newValue);
    });
  }

  document.addEventListener("mouseup", (e) => {
    if (host && e.composedPath().includes(host)) return;
    if (snipOverlayEl && snipOverlayEl.style.display === "block") return;
    if (isSitePaused()) return;
    setTimeout(() => {
      if (detectSelection()) {
        if (floatingEnabled && (!cardEl || cardEl.style.display === "none" || isPinned)) showPillAt(currentRect);
      } else {
        hidePill();
      }
    }, 15);
  });

  document.addEventListener("mousedown", (e) => {
    if (host && e.composedPath().includes(host)) return;
    hideAll(false);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (snipOverlayEl && snipOverlayEl.style.display === "block") stopSnipMode();
      else hideAll(true);
      return;
    }
    // 1-4 quick tab switch when card is open and user isn't typing in an input
    if (cardEl && cardEl.style.display === "flex" && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const tag = (e.composedPath()[0]?.tagName || "").toUpperCase();
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const map = { "1": "quick", "2": "explain", "3": "rewrite", "4": "search" };
      if (map[e.key] && currentSelectionText) {
        currentMode = map[e.key];
        syncTabUI();
        runCurrentMode();
      }
    }
  });

  if (chrome?.runtime?.onMessage) {
    chrome.runtime.onMessage.addListener((msg) => {
      if (msg.type === "VERVIN_TRIGGER_SELECTION") {
        currentSelectionText = msg.text || "";
        currentMode = msg.mode || "quick";
        if (!currentRect) detectSelection();
        if (currentSelectionText) openCardAndRun();
      } else if (msg.type === "VERVIN_TRIGGER_SHORTCUT") {
        if (detectSelection()) {
          currentMode = "quick";
          openCardAndRun();
        }
      } else if (msg.type === "VERVIN_START_SNIP") {
        startSnipMode();
      } else if (msg.type === "VERVIN_TRIGGER_IMAGE_URL" && msg.imageUrl) {
        currentPhotoImageUrl = msg.imageUrl;
        currentPhotoDataUrl = "";
        currentSnipMode = "translate";
        currentSnipPrompt = "";
        currentMode = "photo";
        currentRect = { left: window.innerWidth - 440, top: 72, bottom: 72, width: 1, height: 1 };
        openCardAndRun();
      }
    });
  }
})();
