// Layer 4: Comfort-Engineered Controllable Shadow DOM UI & Overpowered Snip
(() => {
  if (window.__LEXORA_LOADED__) return;
  window.__LEXORA_LOADED__ = true;

  const LANGUAGES = [
    "English", "Russian", "Uzbek", "Spanish", "French", "German",
    "Japanese", "Korean", "Chinese", "Arabic", "Portuguese", "Italian", "Turkish"
  ];
  const TONES = ["Natural", "Concise", "Formal", "Casual"];

  const LOGO_SVG = `<svg width="18" height="18" viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <rect width="32" height="32" rx="9" fill="url(#lxG)"/>
    <path d="M9.5 22V10H13V19H21.5V22H9.5Z" fill="#fff"/>
    <circle cx="21.5" cy="11.5" r="3" fill="#E9D5FF"/>
    <defs><linearGradient id="lxG" x1="0" y1="0" x2="32" y2="32"><stop stop-color="#9333EA"/><stop offset="1" stop-color="#4F46E5"/></linearGradient></defs>
  </svg>`;

  const esc = (s) => (globalThis.lexoraEscape ? globalThis.lexoraEscape(s) : String(s || ""));
  const fmt = (s) => (globalThis.lexoraFormatRich ? globalThis.lexoraFormatRich(s) : esc(s));

  let host = null;
  let shadow = null;
  let pillEl = null;
  let cardEl = null;
  let snipOverlayEl = null;
  let snipMenuEl = null;

  // State
  let uiLang = globalThis.lexoraDetectUiLang ? globalThis.lexoraDetectUiLang() : "en";
  let currentSelectionText = "";
  let currentRect = null;
  let currentEditableEl = null;
  let savedRange = null;
  let savedInputRange = null;

  let currentMode = "quick"; // quick | explain | rewrite | search | photo
  let currentTargetLang = "English";
  let currentTone = "Natural";
  let floatingEnabled = true;
  let snipActionMenuEnabled = true;
  let disabledDomains = [];
  let activeRequestId = 0;

  // In-memory LRU cache (max 40 entries) so tab switching is instant & free
  const responseCache = new Map();
  function cacheGet(key) {
    if (!responseCache.has(key)) return null;
    const val = responseCache.get(key);
    responseCache.delete(key);
    responseCache.set(key, val);
    return val;
  }
  function cacheSet(key, val) {
    if (responseCache.size >= 40) {
      responseCache.delete(responseCache.keys().next().value);
    }
    responseCache.set(key, val);
  }
  function isSitePaused() {
    const hostName = (window.location.hostname || "").toLowerCase();
    return Boolean(hostName && disabledDomains.includes(hostName));
  }

  // Window comfort state
  let isPinned = false;
  let isMinimized = false;
  let isWide = false;
  let isDockedRight = false;
  let isLargeFont = false;
  let userPositioned = false;
  let themePref = "auto"; // auto | light | dark

  // Session history inside the floating card so Back (←) works effortlessly
  const cardHistory = [];
  let cardHistoryIndex = -1;

  function isDarkResolved() {
    if (themePref === "dark") return true;
    if (themePref === "light") return false;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  }

  function applyTheme() {
    if (!cardEl || !pillEl || !snipMenuEl) return;
    const dark = isDarkResolved();
    cardEl.classList.toggle("dark", dark);
    pillEl.classList.toggle("dark", dark);
    snipMenuEl.classList.toggle("dark", dark);
    const btn = shadow?.getElementById("lexThemeBtn");
    if (btn) btn.textContent = dark ? "☀" : "☾";
  }

  // Vision & follow-up state
  let lastResultText = "";
  let currentPhotoDataUrl = "";
  let currentPhotoImageUrl = "";
  let currentSnipMode = "translate";
  let currentSnipPrompt = "";
  let pendingSnipRect = null;

  const t = (key, vars) => (globalThis.lexoraT ? globalThis.lexoraT(uiLang, key, vars) : key);

  // Safe chrome.runtime wrapper (fixes "Extension context invalidated" crash on reload)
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
    host.id = "lexora-extension-root";
    host.style.cssText = "all: initial; position: fixed; top: 0; left: 0; z-index: 2147483647; pointer-events: none;";
    shadow = host.attachShadow({ mode: "open" });

    const style = document.createElement("style");
    style.textContent = `
      * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif; -webkit-font-smoothing: antialiased; }

      .lex-pill {
        position: fixed;
        pointer-events: auto;
        display: none;
        align-items: center;
        gap: 2px;
        background: #ffffff;
        color: #191919;
        border: 1px solid #e6e5e2;
        border-radius: 10px;
        padding: 3px;
        box-shadow: 0 8px 24px -6px rgba(15, 15, 15, 0.16), 0 1px 3px rgba(15, 15, 15, 0.08);
        user-select: none;
        animation: lexFade 0.12s ease-out;
      }
      @keyframes lexFade {
        from { opacity: 0; transform: translateY(3px); }
        to { opacity: 1; transform: translateY(0); }
      }
      .lex-pill-btn {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        background: transparent;
        border: none;
        color: #37352f;
        font-size: 12px;
        font-weight: 500;
        padding: 4px 8px;
        border-radius: 7px;
        cursor: pointer;
      }
      .lex-pill-btn:hover { background: #f3f2ef; color: #191919; }
      .lex-pill-sep { width: 1px; height: 15px; background: #e9e9e7; margin: 0 1px; }

      /* Controllable Card */
      .lex-card {
        position: fixed;
        pointer-events: auto;
        display: none;
        flex-direction: column;
        width: 404px;
        min-width: 320px;
        max-width: min(660px, calc(100vw - 24px));
        max-height: min(620px, calc(100vh - 24px));
        background: #ffffff;
        color: #37352f;
        border: 1px solid #e6e5e2;
        border-radius: 13px;
        box-shadow: 0 22px 54px -14px rgba(15, 15, 15, 0.2), 0 4px 12px -2px rgba(15, 15, 15, 0.06);
        overflow: hidden;
      }
      .lex-card.wide { width: 520px; }
      .lex-card.docked {
        top: 16px !important;
        right: 16px !important;
        left: auto !important;
        max-height: calc(100vh - 32px) !important;
      }
      .lex-card.large-font .lex-body { font-size: 14.5px; }
      .lex-card.large-font .lex-translation { font-size: 16.5px; }
      .lex-card.minimized { max-height: 44px !important; }
      .lex-card.minimized .lex-tabs,
      .lex-card.minimized .lex-tones,
      .lex-card.minimized .lex-body,
      .lex-card.minimized .lex-followup,
      .lex-card.minimized .lex-foot { display: none !important; }

      /* Notion Dark Mode Tokens */
      .lex-pill.dark, .lex-snip-menu.dark {
        background: #202020;
        color: #ececeb;
        border-color: #333333;
        box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45);
      }
      .lex-pill.dark .lex-pill-btn { color: #d9d9d7; }
      .lex-pill.dark .lex-pill-btn:hover { background: #2d2d2d; color: #ffffff; }
      .lex-pill.dark .lex-pill-sep { background: #333333; }

      .lex-card.dark {
        background: #191919;
        color: #e4e4e2;
        border-color: #2f2f2f;
        box-shadow: 0 24px 60px -12px rgba(0, 0, 0, 0.65);
      }
      .lex-card.dark .lex-head,
      .lex-card.dark .lex-foot { background: #202020; border-color: #2f2f2f; color: #9b9a97; }
      .lex-card.dark .lex-brand { color: #f2f2f0; }
      .lex-card.dark .lex-tabs { background: #191919; border-color: #2f2f2f; }
      .lex-card.dark .lex-tab { color: #9b9a97; }
      .lex-card.dark .lex-tab:hover { color: #f2f2f0; }
      .lex-card.dark .lex-tab.active { color: #a78bfa; border-bottom-color: #a78bfa; }
      .lex-card.dark .lex-select,
      .lex-card.dark .lex-snip-mini,
      .lex-card.dark .lex-tone-btn,
      .lex-card.dark .lex-btn,
      .lex-card.dark .lex-followup input,
      .lex-card.dark .lex-alt,
      .lex-card.dark .lex-source {
        background: #242424;
        color: #e4e4e2;
        border-color: #363636;
      }
      .lex-card.dark .lex-btn:hover,
      .lex-card.dark .lex-icon-btn:hover { background: #2f2f2f; color: #ffffff; }
      .lex-card.dark .lex-btn-primary { background: #7c3aed; border-color: #7c3aed; color: #ffffff; }
      .lex-card.dark .lex-icon-btn.active { background: rgba(167, 139, 250, 0.18); color: #c4b5fd; }
      .lex-card.dark .lex-translation,
      .lex-card.dark .lex-note strong,
      .lex-card.dark .lex-source-title { color: #f5f5f4; }
      .lex-card.dark .lex-explain,
      .lex-card.dark .lex-ocr-box { background: #222222; border-color: #303030; color: #d8d8d6; }
      .lex-card.dark .lex-note { color: #c8c8c5; border-inline-start-color: #6d28d9; }
      .lex-card.dark .lex-tag { background: rgba(167, 139, 250, 0.16); color: #c4b5fd; }
      .lex-card.dark .lex-followup { background: #191919; border-color: #2f2f2f; }
      .lex-card.dark .lex-followup-ans { background: rgba(124, 58, 237, 0.18); border-color: #5b21b6; color: #ede9fe; }
      .lex-card.dark .lex-inline-code { background: rgba(167, 139, 250, 0.18); color: #ddd6fe; }
      .lex-card.dark .lex-skel { background: linear-gradient(90deg, #252525 25%, #303030 50%, #252525 75%); background-size: 200% 100%; }

      /* Shimmer Skeleton */
      .lex-skel-wrap { display: flex; flex-direction: column; gap: 9px; padding: 4px 0; }
      .lex-skel {
        height: 12px;
        border-radius: 6px;
        background: linear-gradient(90deg, #f0efec 25%, #e5e4e0 50%, #f0efec 75%);
        background-size: 200% 100%;
        animation: lexShimmer 1.2s ease-in-out infinite;
      }
      .lex-skel.lg { height: 18px; width: 88%; }
      .lex-skel.md { width: 72%; }
      .lex-skel.box { height: 52px; border-radius: 8px; }
      @keyframes lexShimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }

      .lex-photo-thumb { cursor: zoom-in; transition: max-height 0.18s ease; }
      .lex-photo-thumb.zoomed { max-height: 360px; cursor: zoom-out; }

      .lex-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 8px 10px;
        background: #fbfbfa;
        border-bottom: 1px solid #ecebe8;
        cursor: grab;
        user-select: none;
        gap: 6px;
      }
      .lex-head:active { cursor: grabbing; }
      .lex-brand { display: flex; align-items: center; gap: 7px; font-size: 12.5px; font-weight: 600; color: #191919; }
      .lex-head-controls { display: flex; align-items: center; gap: 2px; }
      .lex-select {
        background: #ffffff;
        color: #37352f;
        border: 1px solid #e4e3df;
        border-radius: 6px;
        padding: 3px 6px;
        font-size: 11px;
        font-weight: 500;
        outline: none;
        cursor: pointer;
        margin-inline-end: 3px;
      }
      .lex-select:focus { border-color: #7c3aed; }
      .lex-icon-btn {
        background: transparent;
        border: none;
        color: #787774;
        width: 24px;
        height: 24px;
        border-radius: 6px;
        font-size: 11px;
        font-weight: 600;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
      }
      .lex-icon-btn:hover { background: #efeeeb; color: #191919; }
      .lex-icon-btn.active { background: #f3e8ff; color: #7c3aed; }

      .lex-tabs {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 0 12px;
        border-bottom: 1px solid #ecebe8;
        background: #ffffff;
        gap: 8px;
      }
      .lex-tab-list { display: flex; gap: 14px; overflow-x: auto; }
      .lex-tab {
        background: transparent;
        border: none;
        border-bottom: 1.5px solid transparent;
        color: #787774;
        font-size: 12px;
        font-weight: 500;
        padding: 8px 0;
        margin-bottom: -1px;
        cursor: pointer;
        white-space: nowrap;
      }
      .lex-tab:hover { color: #191919; }
      .lex-tab.active { color: #7c3aed; border-bottom-color: #7c3aed; font-weight: 600; }

      .lex-snip-mini {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        background: #f7f6f3;
        border: 1px solid #e6e5e2;
        color: #37352f;
        font-size: 11px;
        font-weight: 500;
        padding: 3px 7px;
        border-radius: 6px;
        cursor: pointer;
        flex-shrink: 0;
      }
      .lex-snip-mini:hover { background: #f3e8ff; border-color: #d8b4fe; color: #6d28d9; }

      .lex-tones { display: none; gap: 5px; padding: 8px 12px 0; flex-wrap: wrap; }
      .lex-tones.show { display: flex; }
      .lex-tone-btn {
        background: #f7f6f3;
        border: 1px solid #e6e5e2;
        color: #55534e;
        font-size: 11px;
        font-weight: 500;
        padding: 3px 8px;
        border-radius: 6px;
        cursor: pointer;
      }
      .lex-tone-btn.active { background: #f5f3ff; border-color: #c4b5fd; color: #7c3aed; font-weight: 600; }

      .lex-body {
        padding: 13px 14px;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 11px;
        font-size: 13px;
        line-height: 1.55;
        scrollbar-width: thin;
        scrollbar-color: #d8d7d3 transparent;
      }
      .lex-body::-webkit-scrollbar { width: 6px; }
      .lex-body::-webkit-scrollbar-thumb { background: #dad9d5; border-radius: 999px; }
      .lex-body::-webkit-scrollbar-track { background: transparent; }

      .lex-loading { display: flex; align-items: center; gap: 9px; padding: 18px 2px; color: #787774; font-size: 12.5px; }
      .lex-spinner { width: 15px; height: 15px; border-radius: 50%; border: 2px solid #ede9fe; border-top-color: #7c3aed; animation: lexSpin 0.65s linear infinite; }
      @keyframes lexSpin { to { transform: rotate(360deg); } }

      .lex-meta { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 11px; color: #787774; }
      .lex-meta-left { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
      .lex-tag { color: #6d28d9; background: #f5f3ff; padding: 2px 7px; border-radius: 5px; font-weight: 600; }
      .lex-mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10.5px; color: #9b9a97; }

      .lex-photo-thumb { width: 100%; max-height: 150px; object-fit: contain; background: #f7f6f3; border: 1px solid #e9e9e7; border-radius: 8px; }
      .lex-ocr-box {
        font-size: 12px;
        color: #4a4842;
        background: #f7f6f3;
        padding: 8px 10px;
        border-radius: 7px;
        border: 1px solid #ecebe8;
        white-space: pre-wrap;
        word-break: break-word;
      }

      .lex-translation { font-size: 14.5px; font-weight: 600; color: #191919; line-height: 1.5; word-break: break-word; }
      .lex-pron { font-size: 11.5px; color: #787774; margin-top: -6px; }
      .lex-explain { font-size: 12.5px; color: #37352f; background: #f7f6f3; border-radius: 8px; padding: 9px 11px; word-break: break-word; }

      .lex-inline-code {
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: 0.9em;
        background: rgba(124, 58, 237, 0.09);
        color: #5b21b6;
        padding: 1px 4px;
        border-radius: 4px;
      }
      .lex-code-block {
        background: #19191d;
        color: #f4f4f6;
        padding: 9px 11px;
        border-radius: 7px;
        overflow-x: auto;
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: 11.5px;
        line-height: 1.45;
        margin: 6px 0;
      }

      .lex-section-label { font-size: 10.5px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; color: #9b9a97; margin-bottom: 5px; }
      .lex-notes, .lex-alts, .lex-sources { display: flex; flex-direction: column; gap: 6px; }
      .lex-note { font-size: 12px; color: #4a4842; padding-inline-start: 9px; border-inline-start: 2px solid #ddd6fe; }
      .lex-note strong { color: #191919; font-weight: 600; }

      .lex-alt {
        display: flex;
        align-items: baseline;
        gap: 8px;
        font-size: 12px;
        color: #37352f;
        padding: 6px 8px;
        border-radius: 7px;
        border: 1px solid #ecebe8;
        cursor: pointer;
      }
      .lex-alt:hover { background: #faf8ff; border-color: #d8b4fe; }
      .lex-alt-label { font-size: 10.5px; font-weight: 600; color: #7c3aed; flex-shrink: 0; }

      .lex-source {
        display: flex;
        flex-direction: column;
        gap: 2px;
        padding: 7px 9px;
        border: 1px solid #ecebe8;
        border-radius: 8px;
        text-decoration: none;
        color: inherit;
        background: #fbfbfa;
      }
      .lex-source:hover { border-color: #c4b5fd; background: #faf8ff; }
      .lex-source-title { font-size: 12px; font-weight: 600; color: #191919; }
      .lex-source-url { font-size: 10.5px; color: #7c3aed; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .lex-source-snip { font-size: 11px; color: #787774; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }

      .lex-followup-ans { background: #f5f3ff; border: 1px solid #ddd6fe; border-radius: 8px; padding: 8px 10px; font-size: 12.5px; color: #2e1065; }

      .lex-actions { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
      .lex-btn {
        background: #ffffff;
        border: 1px solid #e4e3df;
        color: #37352f;
        font-size: 11.5px;
        font-weight: 500;
        padding: 5px 9px;
        border-radius: 7px;
        cursor: pointer;
      }
      .lex-btn:hover { background: #f7f6f3; }
      .lex-btn-primary { background: #7c3aed; border-color: #7c3aed; color: #ffffff; }
      .lex-btn-primary:hover { background: #6d28d9; }

      .lex-followup { display: flex; gap: 6px; padding: 8px 12px; border-top: 1px solid #ecebe8; background: #ffffff; }
      .lex-followup input {
        flex: 1;
        border: 1px solid #e4e3df;
        border-radius: 7px;
        padding: 6px 9px;
        font-size: 12px;
        color: #191919;
        outline: none;
        background: #fbfbfa;
      }
      .lex-followup input:focus { border-color: #7c3aed; background: #ffffff; }

      .lex-error {
        background: #fff5f5;
        border: 1px solid #fecaca;
        color: #b91c1c;
        padding: 10px 12px;
        border-radius: 8px;
        font-size: 12px;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .lex-foot {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 7px 14px 7px 12px;
        background: #fbfbfa;
        border-top: 1px solid #ecebe8;
        font-size: 11px;
        color: #787774;
        position: relative;
      }
      .lex-link { background: none; border: none; color: #7c3aed; font-size: 11px; font-weight: 600; cursor: pointer; }
      .lex-link:hover { text-decoration: underline; }
      .lex-resize {
        position: absolute;
        right: 2px;
        bottom: 2px;
        width: 12px;
        height: 12px;
        cursor: nwse-resize;
        opacity: 0.45;
        background: linear-gradient(135deg, transparent 50%, #9b9a97 50%, #9b9a97 65%, transparent 65%, transparent 78%, #9b9a97 78%);
      }

      /* Overpowered Snip Overlay & Instant Action Bar */
      .lex-snip-overlay {
        position: fixed;
        inset: 0;
        pointer-events: auto;
        display: none;
        background: rgba(15, 15, 20, 0.24);
        cursor: crosshair;
        user-select: none;
      }
      .lex-snip-hint {
        position: fixed;
        top: 18px;
        left: 50%;
        transform: translateX(-50%);
        background: #191919;
        color: #ffffff;
        font-size: 12px;
        font-weight: 500;
        padding: 7px 14px;
        border-radius: 999px;
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.25);
        pointer-events: none;
        white-space: nowrap;
      }
      .lex-snip-box {
        position: fixed;
        display: none;
        border: 2px solid #7c3aed;
        background: rgba(124, 58, 237, 0.06);
        box-shadow: 0 0 0 9999px rgba(15, 15, 20, 0.36);
        pointer-events: none;
      }
      .lex-snip-dims {
        position: absolute;
        top: -24px;
        left: 0;
        background: #7c3aed;
        color: #fff;
        font-size: 10.5px;
        font-family: ui-monospace, monospace;
        padding: 2px 6px;
        border-radius: 4px;
        white-space: nowrap;
      }
      .lex-snip-menu {
        position: fixed;
        pointer-events: auto;
        display: none;
        flex-direction: column;
        gap: 6px;
        background: #ffffff;
        border: 1px solid #e6e5e2;
        border-radius: 10px;
        padding: 6px;
        box-shadow: 0 16px 40px -8px rgba(15, 15, 20, 0.28);
        animation: lexFade 0.12s ease-out;
      }
      .lex-snip-menu-row { display: flex; align-items: center; gap: 4px; }
      .lex-snip-ask-row { display: none; gap: 5px; }
      .lex-snip-ask-row.show { display: flex; }
      .lex-snip-ask-row input {
        width: 220px;
        border: 1px solid #e4e3df;
        border-radius: 6px;
        padding: 5px 8px;
        font-size: 12px;
        color: #191919;
        outline: none;
      }
      .lex-snip-ask-row input:focus { border-color: #7c3aed; }
    `;

    // Mini Selection Toolbar
    pillEl = document.createElement("div");
    pillEl.className = "lex-pill";
    pillEl.innerHTML = `
      <button class="lex-pill-btn" id="lexPillExplain">${LOGO_SVG}<span data-i18n="pill_explain">Explain</span></button>
      <span class="lex-pill-sep"></span>
      <button class="lex-pill-btn" id="lexPillSearch">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
        <span data-i18n="pill_search">Search</span>
      </button>
      <span class="lex-pill-sep"></span>
      <button class="lex-pill-btn" id="lexPillSnip">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 8V6a2 2 0 0 1 2-2h2M4 16v2a2 2 0 0 0 2 2h2m8-16h2a2 2 0 0 1 2 2v2m-4 12h2a2 2 0 0 0 2-2v-2"/><circle cx="12" cy="12" r="3"/></svg>
      </button>
    `;
    pillEl.addEventListener("mousedown", (e) => e.preventDefault());

    // Controllable Main Card
    cardEl = document.createElement("div");
    cardEl.className = "lex-card";
    cardEl.innerHTML = `
      <div class="lex-head" id="lexDragBar">
        <div class="lex-brand">
          <button class="lex-icon-btn" id="lexBackBtn" title="Previous" style="display:none;">←</button>
          ${LOGO_SVG}<span>Lexora</span>
        </div>
        <div class="lex-head-controls">
          <select class="lex-select" id="lexLangSelect">
            ${LANGUAGES.map((l) => `<option value="${l}">${l}</option>`).join("")}
          </select>
          <button class="lex-icon-btn" id="lexThemeBtn" title="Toggle theme">☾</button>
          <button class="lex-icon-btn" id="lexFontBtn">Aa</button>
          <button class="lex-icon-btn" id="lexPinBtn">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 17v5M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 1 1 0 0 0 1-1V4a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v1a1 1 0 0 0 1 1 1 1 0 0 1 1 1z"/></svg>
          </button>
          <button class="lex-icon-btn" id="lexDockBtn">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M15 3v18"/></svg>
          </button>
          <button class="lex-icon-btn" id="lexWideBtn">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>
          </button>
          <button class="lex-icon-btn" id="lexMinBtn">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14"/></svg>
          </button>
          <button class="lex-icon-btn" id="lexCloseBtn">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg>
          </button>
        </div>
      </div>

      <div class="lex-tabs">
        <div class="lex-tab-list">
          <button class="lex-tab active" data-mode="quick" data-i18n="tab_translate">Translate</button>
          <button class="lex-tab" data-mode="explain" data-i18n="tab_explain">Explain</button>
          <button class="lex-tab" data-mode="rewrite" data-i18n="tab_rewrite">Rewrite</button>
          <button class="lex-tab" data-mode="search" data-i18n="tab_search">Search</button>
        </div>
        <button class="lex-snip-mini" id="lexCardSnipBtn">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 8V6a2 2 0 0 1 2-2h2M4 16v2a2 2 0 0 0 2 2h2m8-16h2a2 2 0 0 1 2 2v2m-4 12h2a2 2 0 0 0 2-2v-2"/><circle cx="12" cy="12" r="3"/></svg>
          <span data-i18n="pill_snip">Snip</span>
        </button>
      </div>

      <div class="lex-tones" id="lexToneBar">
        ${TONES.map((tn) => `<button class="lex-tone-btn ${tn === "Natural" ? "active" : ""}" data-tone="${tn}">${tn}</button>`).join("")}
      </div>

      <div class="lex-body" id="lexBody"></div>

      <form class="lex-followup" id="lexFollowupForm">
        <input type="text" id="lexFollowupInput" />
        <button type="submit" class="lex-btn lex-btn-primary" data-i18n="btn_ask">Ask</button>
      </form>

      <div class="lex-foot">
        <span id="lexQuotaText">Ready</span>
        <button class="lex-link" id="lexUpgradeBtn" data-i18n="btn_plans">Plans</button>
        <div class="lex-resize" id="lexResizeHandle"></div>
      </div>
    `;
    cardEl.addEventListener("mousedown", (e) => e.stopPropagation());

    // Snip Overlay
    snipOverlayEl = document.createElement("div");
    snipOverlayEl.className = "lex-snip-overlay";
    snipOverlayEl.innerHTML = `
      <div class="lex-snip-hint" id="lexSnipHint"></div>
      <div class="lex-snip-box" id="lexSnipBox"><span class="lex-snip-dims" id="lexSnipDims">0 × 0</span></div>
    `;

    // Instant Snip Action Menu (Overpowered 4-mode picker)
    snipMenuEl = document.createElement("div");
    snipMenuEl.className = "lex-snip-menu";
    snipMenuEl.innerHTML = `
      <div class="lex-snip-menu-row">
        <button class="lex-btn lex-btn-primary" data-snip-act="translate" data-i18n="snip_act_translate">Translate</button>
        <button class="lex-btn" data-snip-act="explain" data-i18n="snip_act_explain">Explain</button>
        <button class="lex-btn" data-snip-act="ocr" data-i18n="snip_act_ocr">Copy OCR</button>
        <button class="lex-btn" id="lexSnipAskToggle" data-i18n="snip_act_ask">Ask...</button>
        <button class="lex-btn" id="lexSnipCancelBtn" data-i18n="snip_act_cancel">Cancel</button>
      </div>
      <form class="lex-snip-ask-row" id="lexSnipAskForm">
        <input type="text" id="lexSnipAskInput" />
        <button type="submit" class="lex-btn lex-btn-primary" data-i18n="btn_ask">Ask</button>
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

  function applyLocalization() {
    if (!shadow) return;
    const rtl = globalThis.lexoraIsRtl ? globalThis.lexoraIsRtl(uiLang) : false;
    cardEl.dir = rtl ? "rtl" : "ltr";
    pillEl.dir = rtl ? "rtl" : "ltr";
    snipMenuEl.dir = rtl ? "rtl" : "ltr";

    shadow.querySelectorAll("[data-i18n]").forEach((el) => {
      el.textContent = t(el.dataset.i18n);
    });
    shadow.getElementById("lexFollowupInput").placeholder = t("placeholder_followup");
    shadow.getElementById("lexSnipHint").textContent = t("snip_hint");
    shadow.getElementById("lexSnipAskInput").placeholder = t("snip_ask_placeholder");
    shadow.getElementById("lexPinBtn").title = t("tooltip_pin");
    shadow.getElementById("lexDockBtn").title = t("tooltip_dock");
    shadow.getElementById("lexWideBtn").title = t("tooltip_wide");
    shadow.getElementById("lexMinBtn").title = t("tooltip_min");
    shadow.getElementById("lexFontBtn").title = t("tooltip_font");
    shadow.getElementById("lexCloseBtn").title = t("tooltip_close");
  }

  function wireControls() {
    shadow.getElementById("lexPillExplain").addEventListener("click", (e) => {
      e.stopPropagation();
      currentMode = "quick";
      openCardAndRun();
    });
    shadow.getElementById("lexPillSearch").addEventListener("click", (e) => {
      e.stopPropagation();
      currentMode = "search";
      openCardAndRun();
    });
    shadow.getElementById("lexPillSnip").addEventListener("click", (e) => {
      e.stopPropagation();
      startSnipMode();
    });

    shadow.getElementById("lexCardSnipBtn").addEventListener("click", startSnipMode);
    shadow.getElementById("lexCloseBtn").addEventListener("click", () => {
      isPinned = false;
      shadow.getElementById("lexPinBtn").classList.remove("active");
      hideAll(true);
    });

    shadow.getElementById("lexPinBtn").addEventListener("click", () => {
      isPinned = !isPinned;
      shadow.getElementById("lexPinBtn").classList.toggle("active", isPinned);
    });

    shadow.getElementById("lexDockBtn").addEventListener("click", () => {
      isDockedRight = !isDockedRight;
      cardEl.classList.toggle("docked", isDockedRight);
      shadow.getElementById("lexDockBtn").classList.toggle("active", isDockedRight);
      if (isDockedRight) {
        isPinned = true;
        shadow.getElementById("lexPinBtn").classList.add("active");
      }
    });

    shadow.getElementById("lexWideBtn").addEventListener("click", () => {
      isWide = !isWide;
      cardEl.style.width = "";
      cardEl.classList.toggle("wide", isWide);
      shadow.getElementById("lexWideBtn").classList.toggle("active", isWide);
    });

    shadow.getElementById("lexThemeBtn").addEventListener("click", () => {
      themePref = isDarkResolved() ? "light" : "dark";
      applyTheme();
      safeSend({ type: "LEXORA_SAVE_SETTINGS", payload: { theme: themePref } });
    });

    shadow.getElementById("lexBackBtn").addEventListener("click", () => {
      if (cardHistoryIndex > 0) {
        cardHistoryIndex -= 1;
        const snap = cardHistory[cardHistoryIndex];
        if (snap) {
          currentSelectionText = snap.text;
          currentMode = snap.mode;
          syncTabUI();
          if (snap.mode === "search") renderSearchResult({ ...snap.result, cached: true });
          else renderTextResult({ ...snap.result, cached: true });
          shadow.getElementById("lexBackBtn").style.display = cardHistoryIndex > 0 ? "inline-flex" : "none";
        }
      }
    });

    shadow.getElementById("lexFontBtn").addEventListener("click", () => {
      isLargeFont = !isLargeFont;
      cardEl.classList.toggle("large-font", isLargeFont);
      shadow.getElementById("lexFontBtn").classList.toggle("active", isLargeFont);
      safeSend({ type: "LEXORA_SAVE_SETTINGS", payload: { fontScale: isLargeFont ? "large" : "normal" } });
    });

    shadow.getElementById("lexMinBtn").addEventListener("click", () => {
      isMinimized = !isMinimized;
      cardEl.classList.toggle("minimized", isMinimized);
      shadow.getElementById("lexMinBtn").classList.toggle("active", isMinimized);
    });

    shadow.getElementById("lexUpgradeBtn").addEventListener("click", () => {
      safeSend({ type: "LEXORA_OPEN_POPUP_UPGRADE" });
    });

    const langSelect = shadow.getElementById("lexLangSelect");
    langSelect.value = currentTargetLang;
    langSelect.addEventListener("change", () => {
      currentTargetLang = langSelect.value;
      safeSend({ type: "LEXORA_SAVE_SETTINGS", payload: { targetLang: currentTargetLang } });
      runCurrentMode();
    });

    shadow.querySelectorAll(".lex-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        currentMode = tab.dataset.mode;
        syncTabUI();
        runCurrentMode();
      });
    });

    shadow.querySelectorAll(".lex-tone-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        currentTone = btn.dataset.tone;
        shadow.querySelectorAll(".lex-tone-btn").forEach((b) => b.classList.toggle("active", b === btn));
        runCurrentMode();
      });
    });

    // Single unified pointer handler for drag + resize (no listener leaks)
    let dragMode = null; // "move" | "resize"
    let ox = 0, oy = 0, sw = 404, sh = 420;

    shadow.getElementById("lexDragBar").addEventListener("mousedown", (e) => {
      if (e.target.closest("button, select")) return;
      if (isDockedRight) {
        isDockedRight = false;
        cardEl.classList.remove("docked");
        shadow.getElementById("lexDockBtn").classList.remove("active");
      }
      const r = cardEl.getBoundingClientRect();
      dragMode = "move";
      ox = e.clientX - r.left;
      oy = e.clientY - r.top;
      e.preventDefault();
    });

    shadow.getElementById("lexResizeHandle").addEventListener("mousedown", (e) => {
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
        const w = Math.max(320, Math.min(window.innerWidth - 24, sw + (e.clientX - ox)));
        const h = Math.max(240, Math.min(window.innerHeight - 24, sh + (e.clientY - oy)));
        cardEl.style.width = `${Math.round(w)}px`;
        cardEl.style.maxHeight = `${Math.round(h)}px`;
      }
    });

    window.addEventListener("mouseup", () => {
      dragMode = null;
    });

    // Follow-up submit
    shadow.getElementById("lexFollowupForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const input = shadow.getElementById("lexFollowupInput");
      const q = input.value.trim();
      if (!q) return;
      input.value = "";
      runFollowup(q);
    });
  }

  // Overpowered Snip: Drag region OR hold Shift to snap to hovered image/canvas/video!
  function wireSnipOverlay() {
    const box = shadow.getElementById("lexSnipBox");
    const dims = shadow.getElementById("lexSnipDims");
    let sx = 0, sy = 0, dragging = false;

    function findMediaUnderPoint(x, y) {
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
        const snap = findMediaUnderPoint(e.clientX, e.clientY);
        if (snap) paintBox(snap);
        else box.style.display = "none";
      }
    });

    snipOverlayEl.addEventListener("mousedown", (e) => {
      snipMenuEl.style.display = "none";
      if (e.shiftKey) {
        const snap = findMediaUnderPoint(e.clientX, e.clientY);
        if (snap) {
          pendingSnipRect = {
            left: snap.left,
            top: snap.top,
            width: snap.width,
            height: snap.height,
            right: snap.right,
            bottom: snap.bottom,
          };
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

    // Snip Instant Action Menu buttons
    snipMenuEl.querySelectorAll("[data-snip-act]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const act = btn.dataset.snipAct;
        const rect = pendingSnipRect;
        stopSnipMode();
        if (rect) captureAndAnalyzeRegion(rect, act, "");
      });
    });

    shadow.getElementById("lexSnipAskToggle").addEventListener("click", () => {
      const row = shadow.getElementById("lexSnipAskForm");
      row.classList.toggle("show");
      if (row.classList.contains("show")) shadow.getElementById("lexSnipAskInput").focus();
    });

    shadow.getElementById("lexSnipAskForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const prompt = shadow.getElementById("lexSnipAskInput").value.trim();
      shadow.getElementById("lexSnipAskInput").value = "";
      const rect = pendingSnipRect;
      stopSnipMode();
      if (rect) captureAndAnalyzeRegion(rect, "ask", prompt);
    });

    shadow.getElementById("lexSnipCancelBtn").addEventListener("click", stopSnipMode);
  }

  function finishSnipSelection(rect) {
    if (!snipActionMenuEnabled) {
      stopSnipMode();
      captureAndAnalyzeRegion(rect, "translate", "");
      return;
    }
    // Flip-smart positioning: below rect when space allows, otherwise cleanly above
    shadow.getElementById("lexSnipAskForm").classList.remove("show");
    snipMenuEl.style.display = "flex";
    const menuW = 370;
    const menuH = 54;
    const left = Math.max(12, Math.min(window.innerWidth - menuW - 12, rect.left));
    const preferBelow = rect.bottom + menuH + 16 <= window.innerHeight;
    const top = preferBelow
      ? rect.bottom + 10
      : Math.max(12, rect.top - menuH - 10);
    snipMenuEl.style.left = `${Math.round(left)}px`;
    snipMenuEl.style.top = `${Math.round(top)}px`;
  }

  function startSnipMode() {
    ensureShadowUI();
    hideAll(true);
    pendingSnipRect = null;
    snipOverlayEl.style.display = "block";
    shadow.getElementById("lexSnipBox").style.display = "none";
    snipMenuEl.style.display = "none";
  }

  function stopSnipMode() {
    if (snipOverlayEl) snipOverlayEl.style.display = "none";
    if (snipMenuEl) snipMenuEl.style.display = "none";
  }

  function captureAndAnalyzeRegion(rect, snipMode = "translate", prompt = "") {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        safeSend({ type: "LEXORA_CAPTURE_TAB" }, (cap) => {
          if (!cap?.ok || !cap.dataUrl) {
            openCardAt(rect);
            showError({ error: cap?.error || "Could not capture screen on this tab." });
            return;
          }
          const img = new Image();
          img.onload = () => {
            const dpr = window.devicePixelRatio || 1;
            const sx = Math.max(0, Math.round(rect.left * dpr));
            const sy = Math.max(0, Math.round(rect.top * dpr));
            const sw = Math.min(img.width - sx, Math.round(rect.width * dpr));
            const sh = Math.min(img.height - sy, Math.round(rect.height * dpr));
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
    shadow.querySelectorAll(".lex-tab").forEach((tb) => tb.classList.toggle("active", tb.dataset.mode === currentMode));
    shadow.getElementById("lexToneBar").classList.toggle("show", currentMode === "rewrite");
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
    shadow.getElementById("lexPinBtn").classList.toggle("active", isPinned);
    shadow.getElementById("lexWideBtn").classList.toggle("active", isWide);
    shadow.getElementById("lexFontBtn").classList.toggle("active", isLargeFont);
    shadow.getElementById("lexDockBtn").classList.toggle("active", isDockedRight);
    cardEl.style.display = "flex";
    shadow.getElementById("lexLangSelect").value = currentTargetLang;
    syncTabUI();

    // Bug fix: keep user's dragged or pinned position instead of jumping!
    if ((alreadyOpen && (isPinned || userPositioned)) || isDockedRight) return;

    const width = isWide ? 520 : 404;
    const pad = 12;
    const validRect = rect && (rect.width > 0 || rect.height > 0 || rect.left > 0 || rect.top > 0);
    const r = validRect ? rect : { left: window.innerWidth - width - 24, top: 72, bottom: 72 };
    let left = r.left;
    let top = (r.bottom || r.top) + 10;
    if (left + width > window.innerWidth - pad) left = Math.max(pad, window.innerWidth - width - pad);
    if (left < pad) left = pad;
    if (top + 420 > window.innerHeight - pad) top = Math.max(pad, (r.top || 80) - 430);
    if (top < pad) top = pad;
    cardEl.style.left = `${Math.round(left)}px`;
    cardEl.style.top = `${Math.round(top)}px`;
  }

  function openCardAndRun() {
    openCardAt(currentRect);
    runCurrentMode();
  }

  function showLoading(label) {
    shadow.getElementById("lexBody").innerHTML = `
      <div class="lex-skel-wrap">
        <div class="lex-loading" style="padding:2px 0 4px;">
          <div class="lex-spinner"></div>
          <span>${esc(label)}</span>
        </div>
        <div class="lex-skel lg"></div>
        <div class="lex-skel md"></div>
        <div class="lex-skel box"></div>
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
    const btn = shadow?.getElementById("lexBackBtn");
    if (btn) btn.style.display = cardHistoryIndex > 0 ? "inline-flex" : "none";
  }

  function updateQuotaFooter(usage) {
    if (!usage) return;
    shadow.getElementById("lexQuotaText").textContent = t("quota_left", {
      remaining: usage.remainingToday,
      limit: usage.dailyLimit,
      plan: usage.planName,
    });
  }

  function showError(resp) {
    const body = shadow.getElementById("lexBody");
    const isQuota = resp?.code === "LIMIT_REACHED" || resp?.code === "CHAR_LIMIT_EXCEEDED";
    const isNoKey = resp?.code === "NO_API_KEY";
    body.innerHTML = `
      <div class="lex-error">
        <div>${esc(resp?.error || "Request failed.")}</div>
        ${isQuota ? `<button class="lex-btn lex-btn-primary" id="lexInlineUpgrade">${esc(t("btn_upgrade"))}</button>` : ""}
        ${isNoKey ? `<button class="lex-btn lex-btn-primary" id="lexInlineUpgrade">${esc(t("btn_setup_key"))}</button>` : ""}
      </div>`;
    shadow.getElementById("lexInlineUpgrade")?.addEventListener("click", () => {
      safeSend({ type: "LEXORA_OPEN_POPUP_UPGRADE" });
    });
  }

  function renderTextResult(r) {
    lastResultText = r.translation || "";
    const notesHtml = (r.grammar_notes || [])
      .map((n) => `<div class="lex-note"><strong>${esc(n.term)}</strong> — ${fmt(n.note)}</div>`)
      .join("");
    const altsHtml = (r.alternatives || [])
      .map(
        (a, i) => `
        <div class="lex-alt" data-alt-idx="${i}">
          <span class="lex-alt-label">${esc(a.label)}</span>
          <span>${fmt(a.text)}</span>
        </div>`
      )
      .join("");

    shadow.getElementById("lexBody").innerHTML = `
      <div class="lex-meta">
        <div class="lex-meta-left">
          <span class="lex-tag">${esc(r.detected_language || "Auto")} → ${esc(currentTargetLang)}</span>
          ${r.tone ? `<span>${esc(r.tone)}</span>` : ""}
        </div>
        <span class="lex-mono">${r.cached ? "cached" : `${r.latency_ms || 0} ms`} · ${esc(r.model || "")}</span>
      </div>
      <div class="lex-translation">${fmt(r.translation)}</div>
      ${r.pronunciation ? `<div class="lex-pron">${esc(r.pronunciation)}</div>` : ""}
      ${r.explanation ? `<div class="lex-explain">${fmt(r.explanation)}</div>` : ""}
      ${notesHtml ? `<div><div class="lex-section-label">${esc(t("sec_notes"))}</div><div class="lex-notes">${notesHtml}</div></div>` : ""}
      ${altsHtml ? `<div><div class="lex-section-label">${esc(t("sec_alternatives"))}</div><div class="lex-alts">${altsHtml}</div></div>` : ""}
      <div id="lexFollowupSlot"></div>
      <div class="lex-actions">
        <button class="lex-btn lex-btn-primary" id="lexCopyBtn">${esc(t("btn_copy"))}</button>
        <button class="lex-btn" id="lexSpeakBtn">${esc(t("btn_listen"))}</button>
        <button class="lex-btn" id="lexSaveBtn">${esc(t("btn_save"))}</button>
        ${currentEditableEl ? `<button class="lex-btn lex-btn-primary" id="lexReplaceBtn">${esc(t("btn_replace"))}</button>` : ""}
      </div>`;
    wireResultActions(r);
  }

  function runCurrentMode() {
    if (currentMode === "search") return runWebSearch();
    if (currentMode === "photo") return runPhotoVision();
    return runTextAnalyze();
  }

  function runTextAnalyze() {
    const cacheKey = `text|${currentMode}|${currentTargetLang}|${currentTone}|${currentSelectionText}`;
    const hit = cacheGet(cacheKey);
    if (hit) {
      renderTextResult({ ...hit, cached: true });
      return;
    }

    const reqId = ++activeRequestId;
    showLoading(t("loading_text"));
    safeSend(
      {
        type: "LEXORA_ANALYZE",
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

  function renderSearchResult(r) {
    lastResultText = r.summary || "";
    const pointsHtml = (r.key_points || []).map((pt) => `<div class="lex-note">${fmt(pt)}</div>`).join("");
    const sourcesHtml = (r.sources || [])
      .map(
        (s, i) => `
        <a class="lex-source" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">
          <div class="lex-source-title">[${i + 1}] ${esc(s.title)}</div>
          <div class="lex-source-url">${esc(s.url)}</div>
          ${s.snippet ? `<div class="lex-source-snip">${esc(s.snippet)}</div>` : ""}
        </a>`
      )
      .join("");

    shadow.getElementById("lexBody").innerHTML = `
      <div class="lex-meta">
        <span class="lex-tag">${esc(t("tab_search"))}</span>
        <span class="lex-mono">${r.cached ? "cached" : `${r.latency_ms || 0} ms`} · ${esc(r.model || "")}</span>
      </div>
      <div class="lex-translation" style="font-size:13.5px; font-weight:500;">${fmt(r.summary)}</div>
      ${pointsHtml ? `<div><div class="lex-section-label">${esc(t("sec_key_points"))}</div><div class="lex-notes">${pointsHtml}</div></div>` : ""}
      ${sourcesHtml ? `<div><div class="lex-section-label">${esc(t("sec_sources"))}</div><div class="lex-sources">${sourcesHtml}</div></div>` : ""}
      <div id="lexFollowupSlot"></div>
      <div class="lex-actions">
        <button class="lex-btn lex-btn-primary" id="lexCopyBtn">${esc(t("btn_copy"))}</button>
        <button class="lex-btn" id="lexSaveBtn">${esc(t("btn_save"))}</button>
      </div>`;
    wireResultActions({ translation: r.summary, explanation: (r.key_points || []).join(" • ") });
  }

  function runWebSearch() {
    const cacheKey = `search|${currentTargetLang}|${currentSelectionText}`;
    const hit = cacheGet(cacheKey);
    if (hit) {
      renderSearchResult({ ...hit, cached: true });
      return;
    }

    const reqId = ++activeRequestId;
    showLoading(t("loading_search"));
    safeSend({ type: "LEXORA_WEB_SEARCH", payload: { query: currentSelectionText, targetLang: currentTargetLang } }, (resp) => {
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
        type: "LEXORA_ANALYZE_IMAGE",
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

        if (currentSnipMode === "ocr" && (r.extracted_text || r.translation)) {
          navigator.clipboard.writeText(r.extracted_text || r.translation).catch(() => {});
        }

        const notesHtml = (r.grammar_notes || [])
          .map((n) => `<div class="lex-note"><strong>${esc(n.term)}</strong> — ${fmt(n.note)}</div>`)
          .join("");

        shadow.getElementById("lexBody").innerHTML = `
          <div class="lex-meta">
            <span class="lex-tag">${esc(t("tab_photo"))} · ${esc(currentSnipMode.toUpperCase())}</span>
            <span class="lex-mono">${r.latency_ms || 0} ms · ${esc(r.model || "")}</span>
          </div>
          ${r.image_preview ? `<img class="lex-photo-thumb" src="${r.image_preview}" alt="Snip" />` : ""}
          ${r.extracted_text ? `<div><div class="lex-section-label">${esc(t("sec_detected_text"))}</div><div class="lex-ocr-box">${esc(r.extracted_text)}</div></div>` : ""}
          <div class="lex-translation">${fmt(r.translation)}</div>
          ${r.explanation ? `<div class="lex-explain">${fmt(r.explanation)}</div>` : ""}
          ${notesHtml ? `<div><div class="lex-section-label">${esc(t("sec_notes"))}</div><div class="lex-notes">${notesHtml}</div></div>` : ""}
          <div id="lexFollowupSlot"></div>
          <div class="lex-actions">
            <button class="lex-btn lex-btn-primary" id="lexCopyBtn">${esc(currentSnipMode === "ocr" ? t("btn_copied") : t("btn_copy"))}</button>
            ${r.extracted_text ? `<button class="lex-btn" id="lexCopyOcrBtn">${esc(t("btn_copy_ocr"))}</button>` : ""}
            ${r.extracted_text ? `<button class="lex-btn" id="lexSearchOcrBtn">${esc(t("btn_search_ocr"))}</button>` : ""}
            <button class="lex-btn" id="lexResnipBtn">${esc(t("btn_resnip"))}</button>
            ${r.image_preview ? `<button class="lex-btn" id="lexDownloadSnipBtn">PNG</button>` : ""}
            <button class="lex-btn" id="lexSaveBtn">${esc(t("btn_save"))}</button>
          </div>`;

        wireResultActions(r);
        shadow.querySelector(".lex-photo-thumb")?.addEventListener("click", (e) => {
          e.target.classList.toggle("zoomed");
        });
        shadow.getElementById("lexDownloadSnipBtn")?.addEventListener("click", () => {
          const a = document.createElement("a");
          a.href = r.image_preview;
          a.download = `lexora-snip-${Date.now()}.png`;
          a.click();
        });
        shadow.getElementById("lexCopyOcrBtn")?.addEventListener("click", (e) => {
          navigator.clipboard.writeText(r.extracted_text || "");
          e.target.textContent = t("btn_copied");
        });
        shadow.getElementById("lexSearchOcrBtn")?.addEventListener("click", () => {
          currentSelectionText = r.extracted_text || r.translation || "";
          currentMode = "search";
          syncTabUI();
          runWebSearch();
        });
        shadow.getElementById("lexResnipBtn")?.addEventListener("click", startSnipMode);
      }
    );
  }

  function runFollowup(question) {
    const slot = shadow.getElementById("lexFollowupSlot");
    if (!slot) return;
    slot.innerHTML = `<div class="lex-loading" style="padding:6px 0;"><div class="lex-spinner"></div><span>${esc(t("loading_followup"))}</span></div>`;
    safeSend(
      {
        type: "LEXORA_FOLLOWUP",
        payload: {
          question,
          contextText: currentSelectionText,
          previousTranslation: lastResultText,
          targetLang: currentTargetLang,
        },
      },
      (resp) => {
        updateQuotaFooter(resp?.usage);
        if (!resp || resp.error) {
          slot.innerHTML = `<div class="lex-error">${esc(resp?.error || "Follow-up failed.")}</div>`;
          return;
        }
        slot.innerHTML = `<div class="lex-followup-ans">${fmt(resp.result.answer)}</div>`;
      }
    );
  }

  // Bug fix: properly restores saved input selection or contenteditable Range before replacing!
  function replaceSelectionText(newText) {
    if (!currentEditableEl || !document.contains(currentEditableEl)) return false;
    if (currentEditableEl.tagName === "TEXTAREA" || currentEditableEl.tagName === "INPUT") {
      if (!savedInputRange) return false;
      currentEditableEl.focus();
      const { start, end } = savedInputRange;
      const val = currentEditableEl.value;
      currentEditableEl.value = val.slice(0, start) + newText + val.slice(end);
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
    shadow.getElementById("lexCopyBtn")?.addEventListener("click", (e) => {
      navigator.clipboard.writeText(r.translation || "");
      e.target.textContent = t("btn_copied");
      setTimeout(() => (e.target.textContent = t("btn_copy")), 1400);
    });

    shadow.getElementById("lexSpeakBtn")?.addEventListener("click", () => {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(new SpeechSynthesisUtterance(r.translation || currentSelectionText));
      }
    });

    shadow.getElementById("lexSaveBtn")?.addEventListener("click", (e) => {
      safeSend(
        {
          type: "LEXORA_SAVE_PHRASE",
          payload: {
            source: currentSelectionText,
            translation: r.translation,
            explanation: r.explanation,
            targetLang: currentTargetLang,
            url: window.location.href,
          },
        },
        (saveRes) => {
          e.target.textContent = saveRes?.error ? "Limit" : t("btn_saved");
        }
      );
    });

    shadow.getElementById("lexReplaceBtn")?.addEventListener("click", (e) => {
      if (replaceSelectionText(r.translation || "")) {
        e.target.textContent = t("btn_replaced");
      }
    });

    shadow.querySelectorAll(".lex-alt").forEach((el) => {
      el.addEventListener("click", () => {
        const altText = r.alternatives?.[Number(el.dataset.altIdx)]?.text || "";
        if (!altText) return;
        navigator.clipboard.writeText(altText);
        const label = el.querySelector(".lex-alt-label");
        const prev = label.textContent;
        label.textContent = t("btn_copied");
        setTimeout(() => (label.textContent = prev), 1200);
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

    if (active && active.tagName === "INPUT" && active.type === "password") {
      return false;
    }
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
          rect = range.getBoundingClientRect();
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
    const left = Math.min(window.innerWidth - 200, Math.max(10, rect.right - 60));
    const top = Math.max(10, rect.top - 42);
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
    if (s.uiLang && s.uiLang !== "auto") {
      uiLang = s.uiLang;
    } else {
      uiLang = globalThis.lexoraDetectUiLang ? globalThis.lexoraDetectUiLang() : "en";
    }
    if (shadow) {
      applyLocalization();
      applyTheme();
    }
  }

  safeSend({ type: "LEXORA_GET_STATE" }, (res) => {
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
        if (floatingEnabled && (!cardEl || cardEl.style.display === "none" || isPinned)) {
          showPillAt(currentRect);
        }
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
      if (snipOverlayEl && snipOverlayEl.style.display === "block") {
        stopSnipMode();
      } else {
        hideAll(true);
      }
    }
  });

  if (chrome?.runtime?.onMessage) {
    chrome.runtime.onMessage.addListener((msg) => {
      if (msg.type === "LEXORA_TRIGGER_SELECTION") {
        currentSelectionText = msg.text || "";
        currentMode = msg.mode || "quick";
        if (!currentRect) detectSelection();
        if (currentSelectionText) openCardAndRun();
      } else if (msg.type === "LEXORA_TRIGGER_SHORTCUT") {
        if (detectSelection()) {
          currentMode = "quick";
          openCardAndRun();
        }
      } else if (msg.type === "LEXORA_START_SNIP") {
        startSnipMode();
      } else if (msg.type === "LEXORA_TRIGGER_IMAGE_URL" && msg.imageUrl) {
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
