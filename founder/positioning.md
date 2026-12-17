# Vervin — Founder Positioning, Brand, Pricing & Launch Brief

## 1. Positioning Statement

> For international students, remote professionals, and bilingual readers who constantly switch tabs between translators, screenshot OCR tools, and grammar checkers, **Vervin** is the Chrome reading and writing extension that translates, explains nuance, rewrites inline, searches cited sources, and snips text inside images from one controllable floating card—unlike single-purpose translators such as Google Translate or DeepL that leave idioms unexplained and images untranslatable.

### First Audience Segments
1. **Bilingual knowledge workers & remote teams** reading docs, Slack, Gmail, and foreign articles daily (highest willingness to pay for inline Replace + high daily quota).
2. **University students & language learners** studying foreign papers, Japanese/European/Russian media, and saving phrases into Anki (love CSV export + photo snip OCR on PDFs/slides).
3. **Researchers & analysts** who want quick cited web lookup without spawning 20 browser tabs.

## 2. Brand Identity

- **Name:** Vervin (coined from Latin *verba* + *fin*; checked clear of conflicting Chrome translator extensions).
  - *Before commercial launch:* run official trademark searches in USPTO (Class 9 / Class 42) and EUIPO, and register `vervin.app` / `getvervin.com` + `@vervinapp` handles.
- **One-line promise:** Understand, rewrite, and translate any text or image on the web without leaving your tab.
- **Voice (3 adjectives):**
  - **Plain** — Do: state what each button does ("Translate selection"). Don't: use hype or metaphors ("Unlock limitless fluency").
  - **Quiet** — Do: stay out of the reader's way with per-site pause and dark mode. Don't: interrupt with modal popups or badge spam.
  - **Specific** — Do: name real numbers ("30 free lookups/day", "`Alt+Shift+S`"). Don't: invent fake ratings or customer counts.
- **Colour system (WCAG AA compliant):**
  - Canvas Light: `#FFFFFF` / Warm Stone `#F7F6F3` with `#191919` ink (contrast > 16:1).
  - Canvas Dark: `#18181B` / Surface `#222226` with `#F4F4F5` ink (contrast > 14:1).
  - Brand Accent: `#7C3AED` (white text on `#7C3AED` = 5.7:1 AA pass).

## 3. Pricing Ladder & Unit Economics Strategy

| Tier | Price | Daily Limit | Max Selection | Reason to Upgrade |
|---|---|---|---|---|
| **Starter** | $0 / mo | 30 lookups/day | 600 chars | Habit formation; lets users experience Snip, Search & Translate daily |
| **Pro** | $9 / mo ($7/mo yearly) | 500 lookups/day | 4,000 chars | Full grammar & idiom notes, 3 tone rewrites, 1,000 saved phrases + CSV/Anki export |
| **Power** | $24 / mo ($19/mo yearly) | 3,000 lookups/day | 10,000 chars | Heavy researchers, translators, and full-document workflows |

### Price Validation Plan (Real Buyers)
- Run a Chrome Web Store soft launch with **Pro at $9/mo** vs an A/B pricing page test at **$7/mo** and **$12/mo** once 200+ weekly active users hit the 30/day free cap.
- Track free-to-paid conversion at the daily-limit paywall and photo-snip upgrade trigger.
- Never show fake crossed-out prices; keep yearly savings honest (`$84/yr` vs `$108/yr` = 22%).

## 4. Launch Channels (First 30 Days)

1. **Chrome Web Store SEO** — Target concrete search queries: "translate text inside image chrome", "ai grammar explainer extension", "snip ocr translate chrome".
2. **Short 15-second screen demos (X / TikTok / Reddit)** — Show one real problem per clip:
   - Clip 1: Pressing `Alt+Shift+S` on a Japanese PDF/menu and getting instant OCR + translation.
   - Clip 2: Highlighting a sloppy email inside Gmail → Rewrite → 1-click Replace.
   - Clip 3: Saving 10 phrases from a French article → 1-click Export CSV into Anki.
3. **Product Hunt + Hacker News (Show HN)** — Lead with the architecture (zero-bloat Manifest V3, Shadow DOM isolation, sub-second inference, local-first privacy).

### Weekly Numbers to Watch
- **Day-1 activation:** % of installs that complete >= 3 lookups on day 1 (target: > 45%).
- **Day-7 retention:** % of activated users still translating or snipping on day 7 (target: > 25%).
- **Paywall conversion:** % of users who hit 30/day and start Pro checkout (target: > 4%).
