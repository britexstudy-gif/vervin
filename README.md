# Lexora — Minimalist AI Extension SaaS for Chrome

Structured 4-layer Manifest V3 Chrome Extension + Notion-style SaaS Landing Page + Optional Cloudflare Edge Worker. Powered by Cerebras `inkling-2-mini` (with automatic fallback) and optional Groq fallback.

## Structured 4-Layer Architecture

- **Layer 1 — Core (`extension/core/`)**
  - `config.js` — Models (`inkling-2-mini` + fallback chain), plans, quotas, languages, tones
  - `locales.js` — 8-language UI localization (`EN`, `RU`, `UZ`, `ES`, `FR`, `DE`, `JA`, `AR` with RTL)
  - `format-ui.js` — XSS-safe rich text formatter (`**bold**`, inline `` `code` ``, fenced code blocks, line breaks)
  - `storage.js` — Safe `chrome.storage.local` repository with daily quota rollover & settings
- **Layer 2 — Services (`extension/services/`)**
  - `llm.js` — Unified Cerebras + Groq client with 22s `AbortController` timeouts, `<think>` stripping & JSON repair
  - `search.js` — Live DuckDuckGo + Wikipedia web search with grounded cited synthesis
  - `vision.js` — Multimodal OCR, translation, visual explanation & custom Q&A for snipped photos
- **Layer 3 — Orchestration (`extension/background.js`, `extension/manifest.json`)**
  - Thin MV3 router handling context menus, shortcuts (`Alt+L`, `Alt+Shift+S`), and `captureVisibleTab`
- **Layer 4 — Comfort UI (`extension/content.js`, `extension/popup.*`, `landing/`)**
  - Draggable, pinnable, right-dockable, resizable, font-scalable (`Aa`) Shadow DOM card + inline follow-ups
  - Overpowered Quick Photo Snip: drag region OR hold `Shift` to snap onto any image/canvas/video, then choose **Translate**, **Explain**, **Copy OCR** (auto-copies), or **Ask...**

## Quick Load in Chrome
1. Open `chrome://extensions` → enable **Developer mode** → **Load unpacked** → choose `extension/`.
2. Highlight any text (`Alt+L`) or snip any region on screen (`Alt+Shift+S`).
3. Switch UI language or default window controls anytime in **Popup → Controls**.
