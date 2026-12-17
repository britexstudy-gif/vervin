# Vervin

**Minimalist AI Chrome Extension SaaS** — one-click translation, Grammarly-style grammar & nuance explanations, inline rewrites, grounded live web search, and quick photo snip OCR/vision.

Zero build step. Pure Manifest V3 JavaScript + Notion-style static landing page + optional Cloudflare Edge Worker.

## Features

- **One-click selection toolbar (`Alt+L`)**: Highlight text on any site for instant translation, grammar & idiom breakdown, tone rewrites (`Natural`, `Concise`, `Formal`, `Casual`), audio playback, and 1-click **Replace** inside inputs, textareas, Gmail, and Notion.
- **Overpowered Quick Photo Snip (`Alt+Shift+S`)**: Drag across any photo, slide, PDF, chart, or foreign menu—or hold `Shift` to auto-snap onto any image/canvas/video—then pick **Translate**, **Explain**, **Copy OCR** (auto-copies), or **Ask...**, with 1-click **Re-snip** and **Search text** handoff.
- **Grounded Web Search**: Highlight any term or query from the popup to fetch live DuckDuckGo + Wikipedia sources synthesized into a concise cited summary.
- **Controllable Floating Window**: Draggable header, **Pin** open, **Dock to right edge**, **Wide mode** (`404px` ↔ `520px`), corner resize, **Font size toggle (`Aa`)**, inline follow-ups, per-site **Pause/Resume**, and an in-memory **LRU cache** so switching tabs is instant and free.
- **Searchable Phrasebook & CSV / Anki Export**: Filter saved items and download a ready-to-import CSV spreadsheet in one click.
- **8-Language UI Localization**: English, Russian, Uzbek, Spanish, French, German, Japanese, and Arabic (with full RTL layout).
- **SaaS Plans, Quotas & Edge Proxy**: Built-in daily request & character limits (Starter / Pro / Power), Stripe Payment Links, license keys, and a complete Cloudflare Worker (`worker/index.js`) for server-side key protection.

## Architecture

```text
extension/
├── manifest.json            # Manifest V3 (v1.4.0)
├── background.js            # Layer 3: Thin service worker router, context menus & tab capture
├── content.js               # Layer 4: Shadow DOM controllable window & overpowered Snip overlay
├── popup.{html,css,js}      # Layer 4: Extension popup (Translate, Search, Photo, Saved, Controls)
├── core/                    # Layer 1: Config, 8-lang i18n, XSS-safe rich formatter, storage
│   ├── config.js
│   ├── locales.js
│   ├── format-ui.js
│   └── storage.js
└── services/                # Layer 2: LLM (Cerebras Inkling 2 + Groq), Web Search & Vision
    ├── llm.js
    ├── search.js
    └── vision.js
landing/                     # Notion-style SaaS landing page (static HTML/CSS/JS)
worker/                      # Optional Cloudflare Worker API (analyze, vision, search, followup)
tests/verify.py              # Automated manifest, import, i18n parity & secret-safety test suite
```

## Quick Start (Local Development)

1. Copy `extension/core/local.config.example.json` to `extension/core/local.config.json` (gitignored) and add your inference key.
2. Open `chrome://extensions` → enable **Developer mode** → click **Load unpacked** → select `extension/`.
3. Highlight any text (`Alt+L`) or snip any region on screen (`Alt+Shift+S`).

See [founder/positioning.md](founder/positioning.md) for the positioning statement, brand system, pricing ladder, and 30-day launch plan.

## Production Edge Worker (Optional)

Keep API keys hidden server-side when publishing to the Chrome Web Store:

```bash
cd worker
wrangler secret put CEREBRAS_API_KEY
wrangler secret put GROQ_API_KEY   # optional fallback
wrangler deploy
```

Then set `SAAS_WORKER_URL` in `extension/core/config.js`.

## Verification

```bash
python3 tests/verify.py
```

## License

MIT — see [LICENSE](LICENSE).
