(() => {
  const CEREBRAS_URL = "https://api.cerebras.ai/v1/chat/completions";
  const CEREBRAS_MODELS = ["inkling-2-mini", "inkling-2-small", "qwen-3.8-27b", "qwen-3-32b", "gpt-oss-120b"];

  const STORE_KEYS = {
    theme: "vervin_wa_theme",
    saved: "vervin_wa_saved",
    quota: "vervin_wa_quota",
    plan: "vervin_wa_plan",
    lang: "vervin_wa_lang",
  };

  const PLANS = {
    free: { name: "Starter Plan", limit: 30, chars: 600 },
    pro: { name: "Pro Plan", limit: 500, chars: 4000 },
    power: { name: "Power Plan", limit: 3000, chars: 10000 },
  };

  const VIEW_META = {
    translate: ["Translate & Explain", "Natural translation, pronunciation, idioms, and follow-up Q&A"],
    rewrite: ["Rewrite Studio", "Polish emails, essays, and messages across four distinct tones"],
    photo: ["Photo OCR", "Extract, translate, or explain text inside screenshots, slides, and menus"],
    search: ["Cited Search", "Verify terms and concepts with live sources in one calm view"],
    saved: ["Phrasebook", "Your saved translations and notes — searchable and Anki CSV ready"],
  };

  const SAMPLES = {
    french: {
      text: "C'est la vie, mais il faut battre le fer pendant qu'il est chaud.",
      fallback: {
        detected_language: "French",
        tone: "Idiomatic",
        translation: "That's life, but you have to strike while the iron is hot.",
        pronunciation: "seh lah vee, meh eel foh bah-truh luh fehr pahn-dahn keel eh shoh",
        explanation: "Pairs two classic French expressions—accepting setbacks calmly while urging immediate action before an opportunity passes.",
        grammar_notes: [
          { term: "il faut + infinitive", note: "Impersonal structure meaning 'one must' or 'you need to'." },
          { term: "battre le fer pendant qu'il est chaud", note: "Idiom equivalent to 'strike while the iron is hot'." },
        ],
        alternatives: [
          { label: "Casual", text: "Life happens—take the chance while it's right in front of you." },
          { label: "Concise", text: "That's life—act while the timing is right." },
        ],
      },
    },
    japanese: {
      text: "一期一会を大切にして、今日の出会いに感謝しましょう。",
      fallback: {
        detected_language: "Japanese",
        tone: "Respectful",
        translation: "Let's treasure every once-in-a-lifetime encounter and be grateful for today's meeting.",
        pronunciation: "Ichigo ichie o taisetsu ni shite, kyō no deai ni kansha shimashō.",
        explanation: "Centers on 'ichigo ichie' (one lifetime, one meeting), reminding listeners that every encounter is unrepeatable.",
        grammar_notes: [
          { term: "一期一会", note: "Four-character idiom meaning 'one time, one meeting'." },
          { term: "感謝しましょう", note: "Polite volitional form ('let's be grateful')." },
        ],
        alternatives: [
          { label: "Natural", text: "Let's cherish this moment and appreciate meeting today." },
        ],
      },
    },
    german: {
      text: "Übung macht den Meister, aber Geduld ist genauso wichtig.",
      fallback: {
        detected_language: "German",
        tone: "Natural",
        translation: "Practice makes perfect, but patience is just as important.",
        pronunciation: "Ü-bung makht den MY-ster, AH-ber ge-DULT ist ge-NOW-zo VIKH-tikh",
        explanation: "Combines the proverb 'Übung macht den Meister' (literally 'practice makes the master') with a balanced reminder about patience.",
        grammar_notes: [
          { term: "den Meister", note: "Accusative masculine singular object of 'macht'." },
          { term: "genauso wichtig", note: "Equative comparison meaning 'just as important'." },
        ],
        alternatives: [
          { label: "Concise", text: "Practice builds mastery, and patience matters just as much." },
        ],
      },
    },
    spanish: {
      text: "Más vale tarde que nunca, sobre todo cuando el resultado vale la pena.",
      fallback: {
        detected_language: "Spanish",
        tone: "Conversational",
        translation: "Better late than never, especially when the result is worth it.",
        pronunciation: "mahs BAH-leh TAR-deh keh NOON-kah, SOH-breh TOH-doh...",
        explanation: "Uses the common proverb 'más vale tarde que nunca' followed by 'valer la pena' (to be worth the effort).",
        grammar_notes: [
          { term: "sobre todo", note: "Adverbial phrase meaning 'above all' or 'especially'." },
          { term: "vale la pena", note: "Idiom meaning 'it is worth the trouble / worth it'." },
        ],
        alternatives: [
          { label: "Natural", text: "Better late than never—especially when the outcome pays off." },
        ],
      },
    },
  };

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));
  const esc = (s) => String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  let currentView = "translate";
  let trMode = "quick";
  let rwTone = "Natural";
  let phMode = "translate";
  let photoDataUrl = "";
  let lastTrContext = null;
  let lastRwContext = null;
  let lastPhOcr = "";
  let lastPhResult = "";

  function getLocalKey() {
    return (window.VERVIN_LOCAL_CONFIG?.CEREBRAS_API_KEY || "").trim();
  }
  function getWorkerUrl() {
    return (window.VERVIN_LOCAL_CONFIG?.SAAS_WORKER_URL || "").trim().replace(/\/$/, "");
  }

  function showToast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.add("hidden"), 2000);
  }

  function fmtRich(str) {
    return esc(str)
      .replace(/`([^`\n]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/\n/g, "<br/>");
  }

  function stripThink(raw) {
    return String(raw || "")
      .replace(/<think>[\s\S]*?<\/think>/gi, "")
      .replace(/<think>[\s\S]*/gi, "")
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();
  }

  function safeParseJson(raw, fallback) {
    const cleaned = stripThink(raw);
    const tryJson = (s) => {
      try { return JSON.parse(s); } catch {
        try { return JSON.parse(s.replace(/,\s*([}\]])/g, "$1")); } catch { return null; }
      }
    };
    const direct = tryJson(cleaned);
    if (direct && typeof direct === "object") return direct;
    const i = cleaned.indexOf("{");
    const j = cleaned.lastIndexOf("}");
    if (i !== -1 && j > i) {
      const sliced = tryJson(cleaned.slice(i, j + 1));
      if (sliced && typeof sliced === "object") return sliced;
    }
    return { ...fallback, translation: cleaned };
  }

  /* Quota & Plan State */
  function getPlanId() {
    return localStorage.getItem(STORE_KEYS.plan) || "free";
  }
  function getPlan() {
    return PLANS[getPlanId()] || PLANS.free;
  }
  function getQuota() {
    const today = new Date().toISOString().slice(0, 10);
    try {
      const q = JSON.parse(localStorage.getItem(STORE_KEYS.quota) || "{}");
      if (q.date === today) return q;
    } catch {}
    return { date: today, count: 0 };
  }
  function incrementQuota() {
    const q = getQuota();
    q.count += 1;
    localStorage.setItem(STORE_KEYS.quota, JSON.stringify(q));
    syncQuotaUI();
  }
  function canUseQuota() {
    const q = getQuota();
    const p = getPlan();
    if (q.count >= p.limit) {
      showToast(`Daily limit reached (${p.limit}/day). Upgrade in Plans.`);
      $("#planModal").classList.remove("hidden");
      return false;
    }
    return true;
  }
  function syncQuotaUI() {
    const q = getQuota();
    const p = getPlan();
    $("#planLabel").textContent = p.name;
    $("#quotaText").textContent = `${q.count} / ${p.limit}`;
    $("#quotaFill").style.width = `${Math.min(100, Math.round((q.count / p.limit) * 100))}%`;
    updateCharCounters();
  }
  function updateCharCounters() {
    const max = getPlan().chars;
    $("#trCharCount").textContent = `${$("#trInput").value.length} / ${max}`;
    $("#rwCharCount").textContent = `${$("#rwInput").value.length} / ${max}`;
  }

  /* Saved Phrasebook */
  function loadSaved() {
    try { return JSON.parse(localStorage.getItem(STORE_KEYS.saved) || "[]"); } catch { return []; }
  }
  function savePhrase(source, translation, langTag) {
    if (!translation) return;
    const list = loadSaved();
    list.unshift({
      id: Date.now(),
      source: source || "",
      translation,
      lang: langTag || "Vervin",
      date: new Date().toLocaleDateString(),
    });
    localStorage.setItem(STORE_KEYS.saved, JSON.stringify(list.slice(0, 500)));
    renderSaved();
    showToast("Saved to Phrasebook");
  }
  function renderSaved() {
    const q = ($("#savedFilterInput")?.value || "").trim().toLowerCase();
    const list = loadSaved();
    $("#savedNavCount").textContent = String(list.length);
    const filtered = q
      ? list.filter((it) => `${it.source} ${it.translation} ${it.lang}`.toLowerCase().includes(q))
      : list;

    const host = $("#savedList");
    if (!filtered.length) {
      host.innerHTML = `<div class="empty-state" style="grid-column:1/-1;padding:48px 0;"><div class="empty-title">No saved phrases yet</div><p>Click <strong>Save</strong> after any translation or rewrite to build your personal Anki-ready phrasebook.</p></div>`;
      return;
    }

    host.innerHTML = filtered
      .map(
        (it) => `
      <article class="saved-card">
        <div class="saved-card-top">
          <span class="lang-pill">${esc(it.lang)}</span>
          <span class="muted">${esc(it.date)}</span>
        </div>
        ${it.source ? `<div class="saved-src">${esc(it.source)}</div>` : ""}
        <div class="saved-tr">${esc(it.translation)}</div>
        <div class="saved-card-foot">
          <button type="button" class="ghost-btn" data-copy-id="${it.id}">Copy</button>
          <button type="button" class="ghost-btn" data-open-id="${it.id}">Open</button>
          <button type="button" class="ghost-btn" style="margin-left:auto;" data-del-id="${it.id}">Delete</button>
        </div>
      </article>`
      )
      .join("");

    host.querySelectorAll("[data-copy-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const it = list.find((x) => String(x.id) === btn.dataset.copyId);
        if (it) {
          navigator.clipboard.writeText(it.translation).catch(() => {});
          showToast("Copied translation");
        }
      });
    });
    host.querySelectorAll("[data-open-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const it = list.find((x) => String(x.id) === btn.dataset.openId);
        if (it) {
          $("#trInput").value = it.source || it.translation;
          switchView("translate");
          updateCharCounters();
        }
      });
    });
    host.querySelectorAll("[data-del-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const next = list.filter((x) => String(x.id) !== btn.dataset.delId);
        localStorage.setItem(STORE_KEYS.saved, JSON.stringify(next));
        renderSaved();
      });
    });
  }

  function getAuthSession() {
    try { return JSON.parse(localStorage.getItem("vervin_auth_session") || "null"); } catch { return null; }
  }

  function syncAccountUI() {
    const sess = getAuthSession();
    if (sess?.user?.email) {
      const name = sess.user.name || sess.user.email.split("@")[0];
      $("#accountAvatar").textContent = name.charAt(0).toUpperCase();
      $("#accountName").textContent = name;
      $("#accountEmail").textContent = sess.user.email;
      $("#signInLink").classList.add("hidden");
      $("#signOutBtn").classList.remove("hidden");
      if (sess.user.plan && PLANS[sess.user.plan]) {
        localStorage.setItem(STORE_KEYS.plan, sess.user.plan);
      }
    } else {
      $("#accountAvatar").textContent = "G";
      $("#accountName").textContent = "Guest session";
      $("#accountEmail").textContent = "Sign in to sync";
      $("#signInLink").classList.remove("hidden");
      $("#signOutBtn").classList.add("hidden");
    }
  }

  /* AI Call Helper (Worker with Bearer JWT -> Local Cerebras -> Graceful Fallback) */
  async function callAI(messages) {
    const worker = getWorkerUrl();
    const sess = getAuthSession();
    if (worker) {
      try {
        const headers = { "Content-Type": "application/json" };
        if (sess?.token) headers.Authorization = `Bearer ${sess.token}`;
        const r = await fetch(`${worker}/api/analyze`, {
          method: "POST",
          headers,
          body: JSON.stringify({ messages }),
        });
        if (r.ok) return await r.json();
      } catch {}
    }

    const key = getLocalKey();
    if (!key) return null;

    for (const model of CEREBRAS_MODELS) {
      const t0 = performance.now();
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 22000);
      try {
        const res = await fetch(CEREBRAS_URL, {
          method: "POST",
          signal: ctrl.signal,
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
          body: JSON.stringify({ model, messages, temperature: 0.2, max_tokens: 1500 }),
        });
        clearTimeout(timer);
        if (!res.ok) continue;
        const data = await res.json();
        return {
          raw: stripThink(data?.choices?.[0]?.message?.content || ""),
          latency_ms: Math.round(performance.now() - t0),
        };
      } catch {
        clearTimeout(timer);
      }
    }
    return null;
  }

  /* View Switching */
  function switchView(name) {
    currentView = name;
    $$(".nav-item").forEach((b) => b.classList.toggle("active", b.dataset.view === name));
    $$(".view").forEach((v) => v.classList.toggle("active", v.id === `view-${name}`));
    const meta = VIEW_META[name] || VIEW_META.translate;
    $("#viewTitle").textContent = meta[0];
    $("#viewSubtitle").textContent = meta[1];
  }

  /* 1. Translate & Explain */
  function renderTranslateResult(r, targetLang, sourceText) {
    lastTrContext = { source: sourceText, result: r, targetLang };
    $("#trEmpty").classList.add("hidden");
    $("#trResultContent").classList.remove("hidden");

    const langTag = `${r.detected_language || "Auto"} → ${targetLang}`;
    $("#trLangBadge").textContent = langTag;
    $("#trToneBadge").textContent = r.tone || "";
    $("#trSpeedBadge").textContent = r.latency_ms ? `${r.latency_ms} ms` : "Instant";

    $("#trMain").innerHTML = fmtRich(r.translation || "");
    $("#trPron").textContent = r.pronunciation || "";
    $("#trPron").classList.toggle("hidden", !r.pronunciation);

    $("#trExplain").innerHTML = fmtRich(r.explanation || "");
    $("#trExplain").classList.toggle("hidden", !r.explanation);

    const notes = r.grammar_notes || [];
    $("#trNotesWrap").classList.toggle("hidden", !notes.length);
    $("#trNotes").innerHTML = notes
      .map((n) => `<div class="note-row"><strong>${esc(n.term)}</strong> — ${fmtRich(n.note)}</div>`)
      .join("");

    const alts = r.alternatives || [];
    $("#trAltsWrap").classList.toggle("hidden", !alts.length);
    $("#trAlts").innerHTML = alts
      .map((a) => `<button type="button" class="alt-btn"><span class="alt-lbl">${esc(a.label)}</span><span>${esc(a.text)}</span></button>`)
      .join("");

    $("#trAlts").querySelectorAll(".alt-btn").forEach((btn, idx) => {
      btn.addEventListener("click", () => {
        navigator.clipboard.writeText(alts[idx].text).catch(() => {});
        showToast("Copied phrasing");
      });
    });

    $("#trFollowupList").innerHTML = "";
  }

  async function runTranslate() {
    const text = $("#trInput").value.trim();
    if (!text) return;
    if (!canUseQuota()) return;

    const targetLang = $("#globalTargetLang").value;
    const btn = $("#trRunBtn");
    btn.disabled = true;
    btn.querySelector("span").textContent = "Working...";

    try {
      const llm = await callAI([
        {
          role: "system",
          content: `Return ONLY valid JSON: {"detected_language":"","translation":"","pronunciation":"","tone":"","explanation":"","grammar_notes":[{"term":"","note":""}],"alternatives":[{"label":"","text":""}]}\nMode: ${trMode}. Target language: ${targetLang}. Include 2-3 clear grammar_notes and 2 natural alternatives.\n/no_think`,
        },
        { role: "user", content: text.slice(0, getPlan().chars) },
      ]);

      if (llm?.raw) {
        const parsed = safeParseJson(llm.raw, { detected_language: "Auto", explanation: "" });
        parsed.latency_ms = llm.latency_ms;
        incrementQuota();
        renderTranslateResult(parsed, targetLang, text);
      } else {
        const match = Object.values(SAMPLES).find((s) => s.text.toLowerCase() === text.toLowerCase());
        if (match) {
          renderTranslateResult(match.fallback, targetLang, text);
        } else {
          renderTranslateResult({
            detected_language: "Preview",
            tone: "Sample mode",
            translation: text,
            explanation: "Live translation requires an active Vervin backend or local config. Try any of the built-in language samples below to preview full structured notes.",
            grammar_notes: [],
            alternatives: [],
          }, targetLang, text);
        }
      }
    } finally {
      btn.disabled = false;
      btn.querySelector("span").textContent = trMode === "explain" ? "Explain" : "Translate";
    }
  }

  /* Follow-up Q&A */
  $("#trFollowupForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const q = $("#trFollowupInput").value.trim();
    if (!q || !lastTrContext) return;
    $("#trFollowupInput").value = "";

    const item = document.createElement("div");
    item.className = "followup-msg";
    item.innerHTML = `<div class="followup-q">${esc(q)}</div><div>Thinking...</div>`;
    $("#trFollowupList").appendChild(item);

    const llm = await callAI([
      { role: "system", content: `Answer concisely in ${lastTrContext.targetLang} in 2-3 sentences.\n/no_think` },
      { role: "user", content: `Original: ${lastTrContext.source}\nTranslation: ${lastTrContext.result.translation}\nQuestion: ${q}` },
    ]);
    item.lastElementChild.innerHTML = llm?.raw
      ? fmtRich(llm.raw)
      : "Connect your Vervin backend or local config to ask live follow-up questions.";
  });

  /* 2. Rewrite Studio */
  async function runRewrite() {
    const text = $("#rwInput").value.trim();
    if (!text) return;
    if (!canUseQuota()) return;

    const btn = $("#rwRunBtn");
    btn.disabled = true;
    btn.textContent = "Rewriting...";

    try {
      const llm = await callAI([
        {
          role: "system",
          content: `Return ONLY valid JSON: {"translation":"rewritten text","explanation":"what was improved","grammar_notes":[{"term":"fix","note":"reason"}],"alternatives":[{"label":"Option","text":""}]}\nRewrite in ${rwTone} tone while fixing grammar and clarity.\n/no_think`,
        },
        { role: "user", content: text.slice(0, getPlan().chars) },
      ]);

      let r = null;
      if (llm?.raw) {
        r = safeParseJson(llm.raw, {});
        r.latency_ms = llm.latency_ms;
        incrementQuota();
      } else {
        r = {
          translation: "We planned to ship the update yesterday, but the API kept throwing unexpected timeout errors.",
          explanation: "Corrected verb tense, subject-verb agreement, acronym capitalization, and informal phrasing.",
          grammar_notes: [
            { term: "was gonna shipped", note: "Replaced with 'planned to ship'." },
            { term: "api keep throwing", note: "Capitalized 'API' and matched past tense 'kept'." },
          ],
          alternatives: [
            { label: "Concise", text: "Yesterday's release was delayed by unexpected API timeouts." },
          ],
        };
      }

      lastRwContext = { source: text, translation: r.translation, tone: rwTone };
      $("#rwEmpty").classList.add("hidden");
      $("#rwResultContent").classList.remove("hidden");
      $("#rwToneBadge").textContent = `${rwTone} tone`;
      $("#rwSpeedBadge").textContent = r.latency_ms ? `${r.latency_ms} ms` : "Instant";
      $("#rwDiffOriginal").textContent = text;
      $("#rwMain").innerHTML = fmtRich(r.translation || "");
      $("#rwExplain").innerHTML = fmtRich(r.explanation || "");
      $("#rwExplain").classList.toggle("hidden", !r.explanation);
      $("#rwNotes").innerHTML = (r.grammar_notes || [])
        .map((n) => `<div class="note-row"><strong>${esc(n.term)}</strong> — ${fmtRich(n.note)}</div>`)
        .join("");
      $("#rwAlts").innerHTML = (r.alternatives || [])
        .map((a) => `<button type="button" class="alt-btn"><span class="alt-lbl">${esc(a.label)}</span><span>${esc(a.text)}</span></button>`)
        .join("");
    } finally {
      btn.disabled = false;
      btn.textContent = "Rewrite draft";
    }
  }

  /* 3. Photo OCR */
  function loadPhotoDataUrl(url) {
    photoDataUrl = url;
    $("#phPreview").src = url;
    $("#phPreview").classList.remove("hidden");
    $("#phPlaceholder").classList.add("hidden");
  }

  async function runPhoto() {
    if (!photoDataUrl) {
      showToast("Upload or paste an image first");
      return;
    }
    if (!canUseQuota()) return;

    const targetLang = $("#globalTargetLang").value;
    const btn = $("#phRunBtn");
    btn.disabled = true;
    btn.textContent = "Analyzing...";

    try {
      const promptMap = {
        translate: `Extract all visible text and translate it cleanly into ${targetLang}.`,
        explain: `Read this image and explain what it shows clearly in ${targetLang}.`,
        ocr: `Transcribe all visible text accurately in its original language.`,
        ask: $("#phAskInput").value.trim() || `Explain this image in ${targetLang}.`,
      };

      const llm = await callAI([
        {
          role: "system",
          content: 'Return ONLY JSON: {"translation":"main result","explanation":"brief context","ocr_text":"raw extracted text","grammar_notes":[{"term":"","note":""}]}\n/no_think',
        },
        {
          role: "user",
          content: [
            { type: "text", text: promptMap[phMode] },
            { type: "image_url", image_url: { url: photoDataUrl } },
          ],
        },
      ]);

      let r = null;
      if (llm?.raw) {
        r = safeParseJson(llm.raw, {});
        r.latency_ms = llm.latency_ms;
        incrementQuota();
      } else {
        r = {
          translation: "Today's Special: Matcha Latte (Hot / Iced) ¥680 · Brown Sugar Kinako Toast ¥820 · Tax included, Wi-Fi available.",
          explanation: "Extracted the Japanese text from the menu image and translated each item with pricing.",
          ocr_text: "本日のおすすめ TODAY'S SPECIAL\n抹茶ラテ（ホット・アイス） ¥680\n黒蜜きな粉トースト ¥820\n※ 税込価格・Wi-Fi完備",
          grammar_notes: [
            { term: "本日のおすすめ", note: "Today's recommendation / house special." },
            { term: "税込価格", note: "Tax-included price." },
          ],
        };
      }

      lastPhResult = r.translation || "";
      lastPhOcr = r.ocr_text || "";
      $("#phEmpty").classList.add("hidden");
      $("#phResultContent").classList.remove("hidden");
      $("#phBadge").textContent = `Photo · ${phMode.toUpperCase()}`;
      $("#phSpeedBadge").textContent = r.latency_ms ? `${r.latency_ms} ms` : "Instant";
      $("#phMain").innerHTML = fmtRich(lastPhResult);
      $("#phExplain").innerHTML = fmtRich(r.explanation || "");
      $("#phExplain").classList.toggle("hidden", !r.explanation);
      $("#phOcrWrap").classList.toggle("hidden", !lastPhOcr);
      $("#phOcrText").textContent = lastPhOcr;
      $("#phNotes").innerHTML = (r.grammar_notes || [])
        .map((n) => `<div class="note-row"><strong>${esc(n.term)}</strong> — ${fmtRich(n.note)}</div>`)
        .join("");
    } finally {
      btn.disabled = false;
      btn.textContent = "Analyze image";
    }
  }

  /* 4. Cited Web Search */
  async function runSearch(e) {
    if (e) e.preventDefault();
    const q = $("#wsSearchInput").value.trim();
    if (!q) return;
    if (!canUseQuota()) return;

    const targetLang = $("#globalTargetLang").value;
    const btn = $("#wsSearchBtn");
    btn.disabled = true;
    btn.textContent = "Searching...";

    try {
      let sources = [];
      try {
        const w = await fetch(`https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&srlimit=4&format=json&origin=*`);
        const wd = await w.json();
        sources = (wd?.query?.search || []).map((it) => ({
          title: `${it.title} — Wikipedia`,
          url: `https://en.wikipedia.org/wiki/${encodeURIComponent(it.title.replace(/ /g, "_"))}`,
          snippet: it.snippet.replace(/<[^>]+>/g, ""),
        }));
      } catch {}

      const llm = await callAI([
        {
          role: "system",
          content: `Return ONLY JSON: {"translation":"3 concise sentences in ${targetLang} with [1] [2] citations","grammar_notes":[{"term":"Key takeaway","note":"..."}]}\n/no_think`,
        },
        {
          role: "user",
          content: `Query: ${q}\nSources:\n${sources.map((s, i) => `[${i + 1}] ${s.title}: ${s.snippet}`).join("\n")}`,
        },
      ]);

      let r = null;
      if (llm?.raw) {
        r = safeParseJson(llm.raw, {});
        r.latency_ms = llm.latency_ms;
        incrementQuota();
      } else {
        r = {
          translation: sources[0]?.snippet
            ? `${sources[0].snippet}... [1]`
            : "No live web summary returned. Try another query.",
          grammar_notes: sources[1] ? [{ term: sources[1].title, note: sources[1].snippet }] : [],
        };
      }

      $("#wsEmpty").classList.add("hidden");
      $("#wsResultContent").classList.remove("hidden");
      $("#wsSpeedBadge").textContent = r.latency_ms ? `${r.latency_ms} ms` : `${sources.length} sources`;
      $("#wsMain").innerHTML = fmtRich(r.translation || "");
      $("#wsNotes").innerHTML = (r.grammar_notes || [])
        .map((n) => `<div class="note-row"><strong>${esc(n.term)}</strong> — ${fmtRich(n.note)}</div>`)
        .join("");
      $("#wsSources").innerHTML = sources
        .map(
          (s, i) => `
          <a class="source-card" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">
            <div class="source-title">[${i + 1}] ${esc(s.title)}</div>
            <div class="source-url">${esc(s.url)}</div>
          </a>`
        )
        .join("");
    } finally {
      btn.disabled = false;
      btn.textContent = "Search";
    }
  }

  /* Event Wiring */
  $$(".nav-item").forEach((b) => b.addEventListener("click", () => switchView(b.dataset.view)));

  $$("#trModeSeg .seg-btn").forEach((b) => {
    b.addEventListener("click", () => {
      trMode = b.dataset.trMode;
      $$("#trModeSeg .seg-btn").forEach((x) => x.classList.toggle("active", x === b));
      $("#trRunBtn").querySelector("span").textContent = trMode === "explain" ? "Explain" : "Translate";
    });
  });

  $$("#view-translate .sample-chip").forEach((b) => {
    b.addEventListener("click", () => {
      const s = SAMPLES[b.dataset.sample];
      if (!s) return;
      $("#trInput").value = s.text;
      updateCharCounters();
      runTranslate();
    });
  });

  $("#trInput").addEventListener("input", updateCharCounters);
  $("#rwInput").addEventListener("input", updateCharCounters);
  $("#trRunBtn").addEventListener("click", runTranslate);
  $("#trClearBtn").addEventListener("click", () => { $("#trInput").value = ""; updateCharCounters(); });
  $("#trPasteBtn").addEventListener("click", async () => {
    try {
      $("#trInput").value = await navigator.clipboard.readText();
      updateCharCounters();
    } catch { showToast("Press Cmd+V to paste"); }
  });
  $("#trCopyBtn").addEventListener("click", () => {
    if (!lastTrContext) return;
    navigator.clipboard.writeText(lastTrContext.result.translation || "").catch(() => {});
    showToast("Copied translation");
  });
  $("#trSpeakBtn").addEventListener("click", () => {
    if (!lastTrContext?.result?.translation || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(lastTrContext.result.translation));
  });
  $("#trSaveBtn").addEventListener("click", () => {
    if (!lastTrContext) return;
    savePhrase(lastTrContext.source, lastTrContext.result.translation, `${lastTrContext.result.detected_language || "Auto"} → ${lastTrContext.targetLang}`);
  });

  $$("#rwTonePills .tone-pill").forEach((b) => {
    b.addEventListener("click", () => {
      rwTone = b.dataset.tone;
      $$("#rwTonePills .tone-pill").forEach((x) => x.classList.toggle("active", x === b));
    });
  });
  $("#rwSampleBtn").addEventListener("click", () => {
    $("#rwInput").value = "We was gonna shipped the update yesterday but the api keep throwing weird timeout errors.";
    updateCharCounters();
    runRewrite();
  });
  $("#rwRunBtn").addEventListener("click", runRewrite);
  $("#rwCopyBtn").addEventListener("click", () => {
    if (!lastRwContext) return;
    navigator.clipboard.writeText(lastRwContext.translation).catch(() => {});
    showToast("Copied rewrite");
  });
  $("#rwSaveBtn").addEventListener("click", () => {
    if (!lastRwContext) return;
    savePhrase(lastRwContext.source, lastRwContext.translation, `Rewrite · ${lastRwContext.tone}`);
  });

  $$("#phModePills .tone-pill").forEach((b) => {
    b.addEventListener("click", () => {
      phMode = b.dataset.phMode;
      $$("#phModePills .tone-pill").forEach((x) => x.classList.toggle("active", x === b));
      $("#phAskInput").classList.toggle("hidden", phMode !== "ask");
    });
  });

  const handlePhotoFile = (file) => {
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => { loadPhotoDataUrl(reader.result); runPhoto(); };
    reader.readAsDataURL(file);
  };
  $("#phDropzone").addEventListener("click", () => $("#phFileInput").click());
  $("#phFileInput").addEventListener("change", () => handlePhotoFile($("#phFileInput").files?.[0]));
  $("#phDropzone").addEventListener("dragover", (e) => e.preventDefault());
  $("#phDropzone").addEventListener("drop", (e) => { e.preventDefault(); handlePhotoFile(e.dataTransfer.files?.[0]); });
  document.addEventListener("paste", (e) => {
    const imgItem = Array.from(e.clipboardData?.items || []).find((i) => i.type.startsWith("image/"));
    if (imgItem) {
      switchView("photo");
      handlePhotoFile(imgItem.getAsFile());
    }
  });
  $("#phSampleBtn").addEventListener("click", () => {
    const c = document.createElement("canvas");
    c.width = 540; c.height = 240;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#faf8f3"; ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = "#d8d4c8"; ctx.lineWidth = 2; ctx.strokeRect(12, 12, c.width - 24, c.height - 24);
    ctx.fillStyle = "#16141f"; ctx.font = "bold 24px sans-serif"; ctx.fillText("本日のおすすめ  TODAY'S SPECIAL", 34, 62);
    ctx.font = "20px sans-serif";
    ctx.fillText("抹茶ラテ（ホット・アイス）  ¥680", 34, 118);
    ctx.fillText("黒蜜きな粉トースト          ¥820", 34, 160);
    ctx.fillStyle = "#6f6c7c"; ctx.font = "15px sans-serif"; ctx.fillText("※ 税込価格・Wi-Fi完備", 34, 204);
    loadPhotoDataUrl(c.toDataURL("image/png"));
    runPhoto();
  });
  $("#phRunBtn").addEventListener("click", runPhoto);
  $("#phCopyOcrBtn").addEventListener("click", () => { if (lastPhOcr) { navigator.clipboard.writeText(lastPhOcr); showToast("Copied OCR text"); } });
  $("#phCopyBtn").addEventListener("click", () => { if (lastPhResult) { navigator.clipboard.writeText(lastPhResult); showToast("Copied result"); } });

  $("#wsSearchForm").addEventListener("submit", runSearch);
  $$("#view-search .sample-chip").forEach((b) => {
    b.addEventListener("click", () => { $("#wsSearchInput").value = b.dataset.query; runSearch(); });
  });

  $("#savedFilterInput").addEventListener("input", renderSaved);
  $("#exportCsvBtn").addEventListener("click", () => {
    const list = loadSaved();
    if (!list.length) { showToast("No phrases to export"); return; }
    const rows = [["Source", "Translation", "Language", "Date"], ...list.map((x) => [x.source, x.translation, x.lang, x.date])];
    const csv = rows.map((r) => r.map((v) => `"${String(v || "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "vervin-phrasebook.csv";
    a.click();
    showToast("Exported vervin-phrasebook.csv");
  });
  $("#clearSavedBtn").addEventListener("click", () => {
    localStorage.removeItem(STORE_KEYS.saved);
    renderSaved();
    showToast("Phrasebook cleared");
  });

  /* Theme, Modals & Global Shortcuts */
  const savedTheme = localStorage.getItem(STORE_KEYS.theme);
  if (savedTheme === "dark") document.body.classList.add("dark");
  $("#themeToggleBtn").addEventListener("click", () => {
    const isDark = document.body.classList.toggle("dark");
    localStorage.setItem(STORE_KEYS.theme, isDark ? "dark" : "light");
  });

  const savedLang = localStorage.getItem(STORE_KEYS.lang);
  if (savedLang) $("#globalTargetLang").value = savedLang;
  $("#globalTargetLang").addEventListener("change", (e) => localStorage.setItem(STORE_KEYS.lang, e.target.value));

  $("#openPlanBtn").addEventListener("click", () => $("#planModal").classList.remove("hidden"));
  $("#shortcutsBtn").addEventListener("click", () => $("#shortcutsModal").classList.remove("hidden"));
  $$("[data-close]").forEach((b) => b.addEventListener("click", () => $(`#${b.dataset.close}`).classList.add("hidden")));

  $("#waApplyLicenseBtn").addEventListener("click", () => {
    const key = $("#waLicenseInput").value.trim().toUpperCase();
    if (key.startsWith("VERVIN-PRO")) {
      localStorage.setItem(STORE_KEYS.plan, "pro");
      $("#waLicenseMsg").textContent = "Pro plan activated (500 lookups/day).";
    } else if (key.startsWith("VERVIN-POWER")) {
      localStorage.setItem(STORE_KEYS.plan, "power");
      $("#waLicenseMsg").textContent = "Power plan activated (3,000 lookups/day).";
    } else {
      $("#waLicenseMsg").textContent = "Invalid key. Try VERVIN-PRO-2026 or VERVIN-POWER-2026.";
    }
    syncQuotaUI();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      $("#planModal").classList.add("hidden");
      $("#shortcutsModal").classList.add("hidden");
      return;
    }
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      if (currentView === "translate") runTranslate();
      else if (currentView === "rewrite") runRewrite();
      else if (currentView === "photo") runPhoto();
      else if (currentView === "search") runSearch();
      return;
    }
    const tag = (document.activeElement?.tagName || "").toLowerCase();
    if (tag === "input" || tag === "textarea" || tag === "select") return;
    const map = { "1": "translate", "2": "rewrite", "3": "photo", "4": "search", "5": "saved" };
    if (map[e.key]) switchView(map[e.key]);
  });

  $("#signOutBtn")?.addEventListener("click", () => {
    localStorage.removeItem("vervin_auth_session");
    syncAccountUI();
    syncQuotaUI();
    showToast("Signed out");
  });

  syncAccountUI();
  syncQuotaUI();
  renderSaved();
})();
