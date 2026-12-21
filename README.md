<p align="center">
  <img src="landing/assets/vervin-banner.svg" alt="Vervin — Web App & Chrome Extension for Translation, Grammar, Rewrites, Cited Search & Photo OCR" width="100%" />
</p>

<h1 align="center">Vervin</h1>

<p align="center">
  <strong>Use Vervin as a standalone Web App (<code>/app</code>) or as a Chrome Extension.</strong><br />
  Instant translation, grammar &amp; idiom notes, inline tone rewrites, cited web search, photo OCR, and an Anki-ready phrasebook.
</p>

<p align="center">
  <a href="#two-ways-to-use-vervin">Web App + Extension</a> ·
  <a href="#install-in-chrome-30-seconds">Install in Chrome</a> ·
  <a href="#keyboard-shortcuts">Shortcuts</a> ·
  <a href="#deploy-on-vercel">Deploy</a>
</p>

---

## Two Ways to Use Vervin

- **Web App (`landing/app.html` → `/app`):** Open directly in any desktop or mobile browser with 5 workspaces — *Translate & Explain* (with follow-up Q&A), *Rewrite Studio*, *Photo OCR*, *Cited Search*, and *Saved Phrasebook* (with CSV / Anki export & Light/Dark mode).
- **Chrome Extension (`extension/`):** Highlight any text or press `Alt+Shift+S` to snip any image, slide, chart, or PDF on any webpage — right inside Gmail, Notion, Google Docs, and every tab.

## Core Features

1. **Instant Translation & Grammar Notes** — Natural translation across 14 languages with pronunciation, idiom breakdown, and follow-up questions.
2. **Rewrite Studio & Inline Replace** — Polish emails or drafts in *Natural*, *Concise*, *Formal*, or *Casual* tone and replace text in place.
3. **Photo Snip & OCR (`Alt+Shift+S`)** — Drag over any image or drop a screenshot to translate, explain, copy OCR text, or ask a question.
4. **Cited Web Search** — Look up unfamiliar terms or claims with live Wikipedia & web citations right beside your text.
5. **Controllable Window & Phrasebook** — Drag, pin open, dock right, switch Light/Dark mode, mute specific domains, and export saved phrases to CSV / Anki.

---

## Install in Chrome (30 Seconds)

Works in **Chrome, Arc, Brave, and Edge** with zero build step (pure JavaScript, Manifest V3):

1. Clone or download this repository.
2. Open `chrome://extensions` in your browser.
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and select the [`extension/`](extension/) folder.
5. Highlight any sentence on any webpage — or press `Alt+Shift+S` to snip an image.

---

## Keyboard Shortcuts

| Action | Chrome Extension | Web App (`/app`) |
| --- | --- | --- |
| Translate & explain | `Alt + L` or floating pill | `⌘ / Ctrl + Enter` |
| Snip screen / Photo OCR | `Alt + Shift + S` (`Shift` to snap) | `3` or paste image (`⌘ + V`) |
| Switch modes / views | `1`–`4` while card is open | `1`–`5` workspaces |
| Close card / modal | `Esc` | `Esc` |

---

## Project Structure

```text
landing/
  index.html          # Product landing page + live interactive sandbox
  app.html            # Full standalone Vervin Web App (/app)
  webapp.css / .js    # Web App styles & 5-workspace logic
  privacy.html        # Privacy Policy (/privacy)
  terms.html          # Terms of Service (/terms)
extension/            # Pure-JS Chrome Extension (Manifest V3)
worker/               # Optional Cloudflare Edge Worker proxy & KV quotas
scripts/              # Chrome Web Store clean ZIP packager
tests/                # Automated manifest, i18n, asset & secret-safety checks
```

### Verify & Package

```bash
python3 tests/verify.py             # Run all 5 automated test suites
python3 scripts/build-store-zip.py  # Build clean vervin-chrome-web-store.zip
```

---

## Deploy on Vercel

Pre-configured via [`vercel.json`](vercel.json) (`outputDirectory: "landing"`, `cleanUrls: true`):
- `/` — Landing page
- `/app` — Full Vervin Web App
- `/privacy` & `/terms` — Legal pages for Chrome Web Store submission

---

## License

MIT — see [`LICENSE`](LICENSE).
