<p align="center">
  <img src="landing/assets/hero-banner.jpg" alt="Vervin — Chrome Translator, Explainer & Photo Snip" width="100%" />
</p>

<h1 align="center">Vervin</h1>

<p align="center">
  <strong>One-click Chrome translator, grammar explainer, inline rewriter, cited web search, and photo snip OCR.</strong><br />
  Highlight any text or snip any image on the web — right inside Gmail, Notion, PDFs, and every tab.
</p>

<p align="center">
  <a href="#install-in-chrome-30-seconds">Install in Chrome</a> ·
  <a href="#what-vervin-does">Features</a> ·
  <a href="#keyboard-shortcuts">Shortcuts</a> ·
  <a href="#deploy-landing-page">Deploy</a>
</p>

---

## What Vervin Does

Reading or writing in another language usually means juggling a translator tab, a grammar checker, and a screenshot tool. **Vervin puts all four into one calm, floating card** that stays right beside your text:

1. **Instant Translation & Grammar Notes** — Highlight any sentence on any webpage for a natural translation, pronunciation, idiom breakdown, and grammar notes across 14 languages.
2. **Inline Tone Rewrites** — Rewrite emails or drafts in *Natural*, *Concise*, *Formal*, or *Casual* tone and click **Replace** to update text directly in place.
3. **Photo Snip OCR (`Alt+Shift+S`)** — Drag over any image, slide, chart, or locked PDF (hold `Shift` to snap onto an image) to translate, explain, copy OCR text, or ask a question.
4. **Cited Web Search** — Highlight any unfamiliar term or claim to get a short summary with clickable web sources without opening a new tab.
5. **Controllable Window & Phrasebook** — Drag, pin open, dock to the right edge, switch Light/Dark mode, mute specific websites, and export saved vocabulary to CSV / Anki.

<p align="center">
  <img src="landing/assets/snip-banner.jpg" alt="Vervin Photo Snip OCR" width="88%" />
</p>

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

| Action | Shortcut |
| --- | --- |
| Translate & explain selected text | `Alt + L` (or click the floating pill) |
| Snip any screen region / image OCR | `Alt + Shift + S` (hold `Shift` to snap media) |
| Switch card mode while open | `1` Translate · `2` Explain · `3` Rewrite · `4` Search |
| Close floating card or cancel snip | `Esc` |

---

## Project Structure

```text
extension/   # Pure-JS Chrome Extension (Manifest V3) — load unpacked directly
landing/     # Static landing page + interactive demo + /privacy & /terms
worker/      # Optional Cloudflare Edge Worker proxy & daily quota enforcement
scripts/     # Chrome Web Store clean ZIP packager (build-store-zip.py)
tests/       # Automated manifest, i18n (8 languages), asset & secret-safety checks
```

### Local Development & Verification

- Copy `extension/core/local.config.example.json` → `extension/core/local.config.json` (gitignored) if testing locally without a hosted worker.
- Run automated tests:
  ```bash
  python3 tests/verify.py
  ```
- Build a clean, secret-free Chrome Web Store package (`vervin-chrome-web-store.zip`):
  ```bash
  python3 scripts/build-store-zip.py
  ```

---

## Deploy Landing Page

The static landing page in `landing/` is pre-configured for **Vercel** via [`vercel.json`](vercel.json) (`cleanUrls: true`, security headers, `/privacy` and `/terms` routes ready for Chrome Web Store submission). Simply import this repo into Vercel and deploy.

---

## License

MIT — see [`LICENSE`](LICENSE).
