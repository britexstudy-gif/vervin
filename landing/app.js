(() => {
  const CEREBRAS_URL = "https://api.cerebras.ai/v1/chat/completions";
  const CEREBRAS_MODELS = ["inkling-2-mini", "inkling-2-small", "qwen-3.8-27b", "qwen-3-32b", "gpt-oss-120b"];

  function getLocalKey() {
    return (window.VERVIN_LOCAL_CONFIG?.CEREBRAS_API_KEY || "").trim();
  }

  const PRESETS = {
    french: {
      title: "French reading notes",
      text: "C'est la vie, mais il faut battre le fer pendant qu'il est chaud.",
      detected_language: "French",
      translation: "That's life, but you have to strike while the iron is hot.",
      pronunciation: "seh lah vee, meh eel foh bah-truh luh fehr pahn-dahn keel eh shoh",
      tone: "Idiomatic",
      explanation: "Pairs two French expressions—accepting setbacks calmly while urging immediate action before an opportunity passes.",
      grammar_notes: [
        { term: "il faut + infinitive", note: "Impersonal form meaning 'one must' or 'you have to'." },
        { term: "battre le fer pendant qu'il est chaud", note: "Idiom matching 'strike while the iron is hot'." },
      ],
      alternatives: [
        { label: "Casual", text: "Life happens—take the chance while it's right in front of you." },
        { label: "Concise", text: "That's life—act while the timing is right." },
      ],
    },
    japanese: {
      title: "Japanese idiom study",
      text: "一期一会を大切にして、今日の出会いに感謝しましょう。",
      detected_language: "Japanese",
      translation: "Let's treasure every once-in-a-lifetime encounter and be grateful for today's meeting.",
      pronunciation: "Ichigo ichie o taisetsu ni shite, kyō no deai ni kansha shimashō.",
      tone: "Respectful",
      explanation: "Centers on 'ichigo ichie' (one lifetime, one meeting), reminding listeners that each encounter is unrepeatable.",
      grammar_notes: [
        { term: "一期一会", note: "Four-character idiom meaning 'one time, one meeting'." },
        { term: "感謝しましょう", note: "Polite volitional form ('let's be grateful')." },
      ],
      alternatives: [
        { label: "Natural", text: "Let's cherish this moment and appreciate meeting today." },
      ],
    },
    grammar: {
      title: "Draft email rewrite",
      text: "We was gonna shipped the update yesterday but the api keep throwing weird timeout errors.",
      detected_language: "English",
      translation: "We planned to ship the update yesterday, but the API kept throwing unexpected timeout errors.",
      pronunciation: "",
      tone: "Professional",
      explanation: "Fixed verb agreement, past-tense consistency, acronym capitalization, and informal phrasing.",
      grammar_notes: [
        { term: "we was gonna shipped", note: "Use past 'were' or 'planned to ship'." },
        { term: "api keep throwing", note: "Use past 'kept' and capitalize 'API'." },
      ],
      alternatives: [
        { label: "Concise", text: "Yesterday's release was delayed by unexpected API timeouts." },
      ],
    },
    search: {
      title: "Cited web lookup",
      text: "What is spaced repetition for language learning?",
      detected_language: "Web Search",
      translation: "Spaced repetition schedules vocabulary reviews at widening intervals—right before you forget a word—which strengthens long-term memory with less study time [1].",
      pronunciation: "",
      tone: "Cited summary",
      explanation: "Vervin pulls live web sources and pairs them with a concise summary inside the same floating card.",
      grammar_notes: [
        { term: "Active recall", note: "Testing yourself on a phrase strengthens retention far more than re-reading." },
      ],
      alternatives: [],
      sources: [
        { title: "Spaced repetition — Wikipedia", url: "https://en.wikipedia.org/wiki/Spaced_repetition" },
      ],
    },
    photo: {
      title: "Photo snip OCR",
      text: "",
      detected_language: "Photo Vision",
      translation: "Drop an image on the left or click 'Load sample Japanese menu' to preview photo OCR and translation.",
      pronunciation: "",
      tone: "Visual OCR",
      explanation: "In Chrome, press Alt+Shift+S to drag over any slide, chart, PDF, or menu and pick Translate, Explain, Copy OCR, or Ask.",
      grammar_notes: [],
      alternatives: [],
    },
  };

  const PLANS = [
    {
      id: "free",
      name: "Starter",
      badge: "",
      monthly: 0,
      yearly: 0,
      license: null,
      features: [
        "30 lookups per day",
        "Up to 600 characters per selection",
        "Translate, explain, web search & photo snip",
        "25 saved phrases",
      ],
    },
    {
      id: "pro",
      name: "Pro",
      badge: "Popular",
      monthly: 4.99,
      yearly: 3.25,
      license: "VERVIN-PRO-2026",
      features: [
        "500 lookups per day",
        "Up to 4,000 characters per selection",
        "Full grammar notes, 3 tone rewrites & follow-ups",
        "Unlimited photo snipping & cited web search",
        "1,000 saved phrases + CSV / Anki export",
      ],
    },
    {
      id: "power",
      name: "Power",
      badge: "",
      monthly: 14.99,
      yearly: 9.99,
      license: "VERVIN-POWER-2026",
      features: [
        "3,000 lookups per day",
        "Up to 10,000 characters per selection",
        "Priority response queue",
        "10,000 saved phrases",
      ],
    },
  ];

  let cycle = "monthly";
  let mode = "quick";
  let selectedPlan = null;
  let uploadedPhotoDataUrl = "";

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));
  const esc = (s) => String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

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

  function fmtRich(str) {
    return esc(str)
      .replace(/`([^`\n]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/\n/g, "<br/>");
  }

  async function callBackend(messages) {
    const apiKey = getLocalKey();
    if (!apiKey) return null;
    for (const model of CEREBRAS_MODELS) {
      const t0 = performance.now();
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 20000);
      try {
        const res = await fetch(CEREBRAS_URL, {
          method: "POST",
          signal: ctrl.signal,
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
          body: JSON.stringify({ model, messages, temperature: 0.2, max_tokens: 1500 }),
        });
        clearTimeout(timer);
        if (!res.ok) continue;
        const data = await res.json();
        const raw = stripThink(data?.choices?.[0]?.message?.content || "");
        return { raw, latency_ms: Math.round(performance.now() - t0) };
      } catch {
        clearTimeout(timer);
      }
    }
    return null;
  }

  function renderResult(r, targetLang) {
    $("#demoLangTag").textContent =
      r.detected_language === "Web Search" || r.detected_language === "Photo Vision"
        ? r.detected_language
        : `${r.detected_language || "Auto"} → ${targetLang}`;
    $("#demoToneTag").textContent = r.tone || "";
    $("#demoSpeedTag").textContent = r.latency_ms ? `${r.latency_ms} ms` : "Instant";

    $("#demoTranslation").innerHTML = fmtRich(r.translation || "");
    $("#demoPron").textContent = r.pronunciation || "";
    $("#demoPron").classList.toggle("hidden", !r.pronunciation);

    $("#demoExplanation").innerHTML = fmtRich(r.explanation || "");
    $("#demoExplanation").classList.toggle("hidden", !r.explanation);

    $("#demoNotes").innerHTML = (r.grammar_notes || [])
      .map((n) => `<div class="note-row"><strong>${esc(n.term)}</strong> — ${fmtRich(n.note)}</div>`)
      .join("");

    if (r.sources?.length) {
      $("#demoAlts").innerHTML = r.sources
        .map(
          (s, i) => `
          <a class="src-item" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">
            <div style="font-size:0.8rem;font-weight:600;color:#191919;">[${i + 1}] ${esc(s.title)}</div>
            <div style="font-size:0.72rem;color:#7c3aed;">${esc(s.url)}</div>
          </a>`
        )
        .join("");
    } else {
      $("#demoAlts").innerHTML = (r.alternatives || [])
        .map((a) => `<div class="alt-row"><span class="alt-label">${esc(a.label)}</span><span>${esc(a.text)}</span></div>`)
        .join("");
    }
  }

  function syncModePanels() {
    $$("#demoModes .card-tab").forEach((b) => b.classList.toggle("active", b.dataset.mode === mode));
    $("#textInputBlock").classList.toggle("hidden", mode === "photo");
    $("#photoInputBlock").classList.toggle("hidden", mode !== "photo");
  }

  async function runDemo() {
    const targetLang = $("#demoTargetLang").value;
    const btn = $("#demoRunBtn");
    btn.disabled = true;
    btn.textContent = "Working...";

    try {
      if (mode === "photo") {
        if (!uploadedPhotoDataUrl) {
          $("#demoStatusText").textContent = "Load a sample or drop an image first.";
          return;
        }
        const llm = await callBackend([
          {
            role: "system",
            content: 'Return ONLY JSON: {"detected_language":"Photo Vision","translation":"","explanation":"","grammar_notes":[{"term":"Detected text","note":""}]}\n/no_think',
          },
          {
            role: "user",
            content: [
              { type: "text", text: `Read any text in this image, translate into ${targetLang}, and explain clearly.` },
              { type: "image_url", image_url: { url: uploadedPhotoDataUrl } },
            ],
          },
        ]);
        if (llm) {
          const parsed = safeParseJson(llm.raw, { detected_language: "Photo Vision", explanation: "" });
          parsed.latency_ms = llm.latency_ms;
          renderResult(parsed, targetLang);
          $("#demoStatusText").textContent = `Translated in ${llm.latency_ms} ms`;
        }
      } else if (mode === "search") {
        const q = $("#demoInput").value.trim();
        if (!q) return;
        let sources = [];
        try {
          const w = await fetch(`https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&srlimit=3&format=json&origin=*`);
          const wd = await w.json();
          sources = (wd?.query?.search || []).map((it) => ({
            title: `${it.title} — Wikipedia`,
            url: `https://en.wikipedia.org/wiki/${encodeURIComponent(it.title.replace(/ /g, "_"))}`,
            snippet: it.snippet.replace(/<[^>]+>/g, ""),
          }));
        } catch {}

        const llm = await callBackend([
          {
            role: "system",
            content: `Return ONLY JSON: {"detected_language":"Web Search","tone":"Cited summary","translation":"2-3 crisp sentences in ${targetLang} with [1] citations","explanation":"","grammar_notes":[{"term":"Key point","note":"..."}]}\n/no_think`,
          },
          {
            role: "user",
            content: `Query: ${q}\nSources:\n${sources.map((s, i) => `[${i + 1}] ${s.title}: ${s.snippet}`).join("\n")}`,
          },
        ]);
        if (llm) {
          const parsed = safeParseJson(llm.raw, { detected_language: "Web Search", tone: "Cited summary" });
          parsed.sources = sources;
          parsed.latency_ms = llm.latency_ms;
          renderResult(parsed, targetLang);
          $("#demoStatusText").textContent = `Answered in ${llm.latency_ms} ms`;
        } else if (sources.length) {
          renderResult({
            detected_language: "Web Search",
            tone: "Live Wikipedia sources",
            translation: sources[0].snippet || PRESETS.search.translation,
            explanation: "Install the Chrome extension for full cited summaries on any selection.",
            sources,
          }, targetLang);
          $("#demoStatusText").textContent = `${sources.length} live sources found`;
        }
      } else {
        const text = $("#demoInput").value.trim();
        if (!text) return;
        const llm = await callBackend([
          {
            role: "system",
            content: 'Return ONLY JSON: {"detected_language":"","translation":"","pronunciation":"","tone":"","explanation":"","grammar_notes":[{"term":"","note":""}],"alternatives":[{"label":"","text":""}]}\nInclude 2 concise grammar_notes and 2 alternatives.\n/no_think',
          },
          { role: "user", content: `Mode: ${mode}. Target language: ${targetLang}.\nText:\n"""${text}"""` },
        ]);
        if (llm) {
          const parsed = safeParseJson(llm.raw, { detected_language: "Auto", explanation: "" });
          parsed.latency_ms = llm.latency_ms;
          renderResult(parsed, targetLang);
          $("#demoStatusText").textContent = `Done in ${llm.latency_ms} ms`;
        } else {
          const match = Object.values(PRESETS).find((p) => p.text && p.text.toLowerCase() === text.toLowerCase());
          if (match) renderResult(match, targetLang);
          $("#demoStatusText").textContent = "Showing interactive sample";
        }
      }
    } finally {
      btn.disabled = false;
      btn.textContent = "Translate selection";
    }
  }

  function renderPricing() {
    $("#pricingGrid").innerHTML = PLANS.map((p) => {
      const price = cycle === "yearly" ? p.yearly : p.monthly;
      return `
        <div class="price-card ${p.id === "pro" ? "featured" : ""}">
          <div class="price-head">
            <h3>${p.name}</h3>
            ${p.badge ? `<span class="price-badge">${p.badge}</span>` : ""}
          </div>
          <div class="price-val">
            <strong>$${price}</strong>
            <span>/month${cycle === "yearly" && price > 0 ? ", billed yearly" : ""}</span>
          </div>
          <ul class="price-list">${p.features.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>
          <button class="btn ${p.id === "pro" ? "btn-purple" : "btn-outline"} full" data-buy="${p.id}">
            ${p.id === "free" ? "Install Chrome extension" : `Choose ${p.name}`}
          </button>
        </div>`;
    }).join("");

    $$("[data-buy]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const plan = PLANS.find((x) => x.id === btn.dataset.buy);
        if (!plan || plan.id === "free") {
          location.hash = "#install";
          return;
        }
        selectedPlan = plan;
        const total = cycle === "yearly" ? (plan.yearly * 12).toFixed(2) : plan.monthly.toFixed(2);
        $("#checkoutHeading").textContent = `Upgrade to ${plan.name}`;
        $("#checkoutPlanName").textContent = `${plan.name} · ${cycle === "yearly" ? "Yearly" : "Monthly"}`;
        $("#checkoutPrice").textContent = `$${total}`;
        $("#issuedKeyBox").classList.add("hidden");
        $("#completeCheckoutBtn").classList.remove("hidden");
        $("#checkoutModal").classList.remove("hidden");
      });
    });
  }

  $$(".sb-item").forEach((item) => {
    item.addEventListener("click", () => {
      $$(".sb-item").forEach((x) => x.classList.toggle("active", x === item));
      const p = PRESETS[item.dataset.preset];
      mode = item.dataset.mode || "quick";
      $("#docTitleCrumb").textContent = p.title;
      $("#docHeading").textContent = p.title;
      if (p.text) $("#demoInput").value = p.text;
      syncModePanels();
      renderResult(p, $("#demoTargetLang").value);
    });
  });

  $$("#demoModes .card-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      mode = tab.dataset.mode;
      syncModePanels();
      if (mode !== "photo") runDemo();
    });
  });

  $("#demoTargetLang").addEventListener("change", () => {
    if (mode !== "photo" || uploadedPhotoDataUrl) runDemo();
  });
  $("#demoRunBtn").addEventListener("click", runDemo);

  const drop = $("#landingPhotoDrop");
  const fileIn = $("#landingPhotoFile");
  function handleFile(file) {
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => {
      uploadedPhotoDataUrl = reader.result;
      $("#landingPhotoPreview").src = uploadedPhotoDataUrl;
      $("#landingPhotoPreview").classList.remove("hidden");
      mode = "photo";
      syncModePanels();
      runDemo();
    };
    reader.readAsDataURL(file);
  }
  drop.addEventListener("click", () => fileIn.click());
  fileIn.addEventListener("change", () => handleFile(fileIn.files?.[0]));
  drop.addEventListener("dragover", (e) => e.preventDefault());
  drop.addEventListener("drop", (e) => {
    e.preventDefault();
    handleFile(e.dataTransfer.files?.[0]);
  });
  document.addEventListener("paste", (e) => {
    const imgItem = Array.from(e.clipboardData?.items || []).find((i) => i.type.startsWith("image/"));
    if (imgItem) handleFile(imgItem.getAsFile());
  });

  $("#demoCopyBtn")?.addEventListener("click", (e) => {
    const txt = $("#demoTranslation").textContent || "";
    if (!txt) return;
    navigator.clipboard.writeText(txt).catch(() => {});
    e.target.textContent = "Copied";
    setTimeout(() => (e.target.textContent = "Copy"), 1300);
  });

  $("#trySampleSnipBtn")?.addEventListener("click", () => {
    const c = document.createElement("canvas");
    c.width = 520;
    c.height = 240;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#faf8f3";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = "#d8d4c8";
    ctx.lineWidth = 2;
    ctx.strokeRect(12, 12, c.width - 24, c.height - 24);
    ctx.fillStyle = "#191919";
    ctx.font = "bold 24px sans-serif";
    ctx.fillText("本日のおすすめ  TODAY'S SPECIAL", 34, 62);
    ctx.font = "20px sans-serif";
    ctx.fillText("抹茶ラテ（ホット・アイス）  ¥680", 34, 118);
    ctx.fillText("黒蜜きな粉トースト          ¥820", 34, 160);
    ctx.fillStyle = "#6b6a66";
    ctx.font = "15px sans-serif";
    ctx.fillText("※ 税込価格・Wi-Fi完備", 34, 204);

    uploadedPhotoDataUrl = c.toDataURL("image/png");
    $("#landingPhotoPreview").src = uploadedPhotoDataUrl;
    $("#landingPhotoPreview").classList.remove("hidden");
    mode = "photo";
    syncModePanels();
    renderResult({
      detected_language: "Photo Vision",
      tone: "OCR + Translation",
      translation: "Today's Special: Matcha Latte (Hot/Iced) ¥680 · Brown Sugar Kinako Toast ¥820 · Tax included, Wi-Fi available.",
      explanation: "Extracted the Japanese text directly from the image and translated each menu line cleanly.",
      grammar_notes: [
        { term: "本日のおすすめ", note: "Today's recommendation / house special." },
        { term: "税込価格", note: "Tax-included price." },
      ],
    }, $("#demoTargetLang").value);
    if (getLocalKey()) runDemo();
  });

  $$("#billingToggle .seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      cycle = btn.dataset.cycle;
      $$("#billingToggle .seg-btn").forEach((b) => b.classList.toggle("active", b === btn));
      renderPricing();
    });
  });

  $("#completeCheckoutBtn").addEventListener("click", () => {
    if (!selectedPlan) return;
    $("#completeCheckoutBtn").classList.add("hidden");
    $("#issuedKeyText").textContent = selectedPlan.license;
    $("#issuedKeyBox").classList.remove("hidden");
  });
  $("#copyIssuedKeyBtn").addEventListener("click", (e) => {
    navigator.clipboard.writeText($("#issuedKeyText").textContent);
    e.target.textContent = "Copied";
  });
  $$("[data-close]").forEach((btn) => {
    btn.addEventListener("click", () => $(`#${btn.dataset.close}`).classList.add("hidden"));
  });

  const LANDING_I18N = {
    en: {
      cta: "Install Chrome extension",
      demoBtn: "Try the demo",
      runBtn: "Translate selection",
      lead: "Highlight text or snip any image for instant translation, grammar notes, inline rewrites, and cited web search. Works inside Gmail, Notion, PDFs, and every tab.",
    },
    ru: {
      cta: "Установить в Chrome",
      demoBtn: "Открыть демо",
      runBtn: "Перевести фрагмент",
      lead: "Выделяйте текст или вырезайте картинку для мгновенного перевода, разбора грамматики, рерайта и поиска с источниками. Работает в Gmail, Notion, PDF и на любом сайте.",
    },
    uz: {
      cta: "Chrome'ga o'rnatish",
      demoBtn: "Demoni sinash",
      runBtn: "Matnni tarjima qilish",
      lead: "Matnni belgilang yoki rasm kesing — tezkor tarjima, grammatika izohi, qayta yozish va manbali qidiruv bir oynada. Gmail, Notion, PDF va har qanday saytda ishlaydi.",
    },
    es: {
      cta: "Instalar en Chrome",
      demoBtn: "Probar demo",
      runBtn: "Traducir selección",
      lead: "Resalta texto o recorta cualquier imagen para obtener traducción, notas de gramática, reescritura en línea y búsqueda con fuentes en Gmail, Notion, PDF y cualquier pestaña.",
    },
    fr: {
      cta: "Installer sur Chrome",
      demoBtn: "Essayer la démo",
      runBtn: "Traduire la sélection",
      lead: "Sélectionnez un texte ou capturez une image pour traduire, expliquer la grammaire, réécrire sur place et chercher des sources dans Gmail, Notion, PDF et chaque onglet.",
    },
  };

  $("#landingUiLang")?.addEventListener("change", (e) => {
    const loc = LANDING_I18N[e.target.value] || LANDING_I18N.en;
    const ctas = $$(".hero-cta a");
    if (ctas[0]) ctas[0].textContent = loc.cta;
    if (ctas[1]) ctas[1].textContent = loc.demoBtn;
    $(".hero-lead").textContent = loc.lead;
    $("#demoRunBtn").textContent = loc.runBtn;
  });

  // Interactive Hero Stage switcher (Translate / Explain / Rewrite / Snip + Tones)
  const HERO_STAGE_DATA = {
    translate: {
      lang: "Japanese → English",
      ms: "180 ms",
      quote: "「一期一会を大切にして、今日の出会いに感謝しましょう。」",
      tones: {
        Natural: "Let's treasure every once-in-a-lifetime encounter and be grateful for today's meeting.",
        Formal: "Let us cherish each unrepeatable encounter and express gratitude for meeting today.",
        Concise: "Treasure every unique encounter and appreciate today's meeting.",
      },
      note: "<strong>一期一会 (ichigo ichie)</strong> — Idiom meaning one lifetime, one meeting; reminds listeners that each moment is unrepeatable.",
    },
    explain: {
      lang: "French · Idiom",
      ms: "210 ms",
      quote: "“Il faut battre le fer pendant qu'il est chaud.”",
      tones: {
        Natural: "Strike while the iron is hot — act immediately while conditions are favorable.",
        Formal: "Seize an opportunity promptly before the favorable window closes.",
        Concise: "Act now while the timing is right.",
      },
      note: "<strong>il faut + infinitive</strong> — Impersonal structure meaning 'one must' or 'you need to', paired with a blacksmithing proverb.",
    },
    rewrite: {
      lang: "Inline Rewrite",
      ms: "160 ms",
      quote: "“We was gonna shipped the update yesterday but api keep timing out.”",
      tones: {
        Natural: "We planned to ship the update yesterday, but the API kept timing out.",
        Formal: "Yesterday's scheduled release was delayed due to recurring API timeouts.",
        Concise: "Yesterday's release slipped because of API timeouts.",
      },
      note: "<strong>Grammar fixed</strong> — Corrected past tense ('planned to ship'), verb agreement ('kept'), and capitalized 'API'.",
    },
    snip: {
      lang: "Photo Snip OCR",
      ms: "290 ms",
      quote: "Snipped region · 420 × 180 px · Alt+Shift+S",
      tones: {
        Natural: "Today's Special: Matcha Latte ¥680 · Kinako Toast ¥820 · Tax included.",
        Formal: "House Recommendation: Matcha Latte (¥680), Brown Sugar Kinako Toast (¥820), tax inclusive.",
        Concise: "Matcha Latte ¥680 · Kinako Toast ¥820 (tax incl.)",
      },
      note: "<strong>税込価格</strong> — Extracted directly from an unselectable menu photo and translated line-by-line.",
    },
  };

  let heroStageMode = "translate";
  let heroStageTone = "Natural";

  function renderHeroStage() {
    const item = HERO_STAGE_DATA[heroStageMode];
    if (!item || !$("#heroStageResult")) return;
    $("#heroStageLang").textContent = item.lang;
    $("#heroStageMs").textContent = item.ms;
    $("#heroStageQuote").textContent = item.quote;
    $("#heroStageResult").textContent = item.tones[heroStageTone] || item.tones.Natural;
    $("#heroStageNote").innerHTML = item.note;
  }

  $$("[data-hero-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      heroStageMode = btn.dataset.heroMode;
      $$("[data-hero-mode]").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("active", active);
        b.setAttribute("aria-selected", String(active));
      });
      renderHeroStage();
    });
  });

  $$("[data-hero-tone]").forEach((btn) => {
    btn.addEventListener("click", () => {
      heroStageTone = btn.dataset.heroTone;
      $$("[data-hero-tone]").forEach((b) => b.classList.toggle("active", b === btn));
      renderHeroStage();
    });
  });

  renderHeroStage();
  syncModePanels();
  renderPricing();
  renderResult(PRESETS.french, "English");
})();
