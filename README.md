<p align="center">
  <img src="web/public/vervin-banner.svg" alt="Vervin — React Web App & Chrome Extension for Translation, Grammar, Rewrites, Cited Search & Photo OCR" width="100%" />
</p>

<h1 align="center">Vervin</h1>

<p align="center">
  <strong>React 19 + TypeScript + Vite Web App (<code>web/</code>) + Secure Manifest V3 Chrome Extension (<code>extension/</code>).</strong><br />
  Instant translation, grammar &amp; idiom notes, inline tone rewrites, cited web search, photo OCR, PBKDF2/JWT accounts, and an Anki-ready phrasebook.
</p>

---

## Clean Repository Structure

```text
web/         # React 19 + TypeScript + Vite 6 SaaS App (Landing /, App /app, Auth /auth, Legal)
extension/   # Pure-JS Chrome Extension (Manifest V3, strict CSP, sender verification, 8 languages)
worker/      # Cloudflare Edge Worker API (PBKDF2-SHA256 + HMAC JWT auth, KV sync, quotas)
scripts/     # Clean Chrome Web Store ZIP packager
tests/       # 6 automated test suites (manifest, i18n, assets, secrets, UI, security)
```

---

## Run Locally

### 1. React Web App (`web/`)
```bash
cd web
npm install
npm run dev       # Starts Vite dev server with /, /app, /auth, /privacy, /terms
npm run build     # Runs strict tsc --noEmit && vite build
```

### 2. Chrome Extension (`extension/`)
1. Open `chrome://extensions` in Chrome, Arc, Brave, or Edge.
2. Enable **Developer mode** (top right).
3. Click **Load unpacked** and select [`extension/`](extension/).
4. Highlight any text (`Alt+L`) or snip any image (`Alt+Shift+S`).

---

## Security Highlights

- **Authentication:** Salted **PBKDF2-SHA256** (100,000 iterations) password hashing + **HMAC-SHA256** signed JWT sessions (`worker/index.js`) with browser Web Crypto fallback when running static.
- **Chrome Extension Hardening:** Strict `content_security_policy` (`script-src 'self'; object-src 'none'`), minimal permissions (`storage`, `contextMenus`, `activeTab`), `sender.id === chrome.runtime.id` verification, allowlisted settings storage, and HTTPS/data-image URL validation.
- **Vercel Deployment:** Pre-configured via [`vercel.json`](vercel.json) (`cd web && npm run build` → `web/dist`, SPA rewrites, strict CSP & HSTS headers).

---

## Verify & Package

```bash
python3 tests/verify.py             # Run all 6 automated verification suites
python3 scripts/build-store-zip.py  # Build clean vervin-chrome-web-store.zip
```

## License

MIT — see [`LICENSE`](LICENSE).
