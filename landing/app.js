(() => {
  const CEREBRAS_URL = "https://api.cerebras.ai/v1/chat/completions";
  const CEREBRAS_MODELS = ["inkling-2-mini", "inkling-2-small", "qwen-3.8-27b", "qwen-3-32b", "gpt-oss-120b"];

  function getCerebrasKey() {
    const stored = (localStorage.getItem("vervin_cerebras_key") || "").trim();
    if (stored) return stored;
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
      explanation: "Pairs two classic French expressions—accepting setbacks calmly while urging immediate action before an opportunity passes.",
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
      title: "Draft email polish",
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
      title: "Live web lookup",
      text: "What is Cerebras wafer-scale engine inference?",
      detected_language: "Web Search",
      translation: "Cerebras uses a single dinner-plate-sized wafer-scale chip (WSE) with massive on-chip SRAM to run LLM inference at thousands of tokens per second without off-chip memory bottlenecks.",
      pronunciation: "",
      tone: "Cited summary",
      explanation: "Click Run Vervin to query live Wikipedia/web snippets and synthesize an answer with Cerebras.",
      grammar_notes: [],
      alternatives: [],
    },
    photo: {
      title: "Quick photo vision",
      text: "",
      detected_language: "Photo Vision",
      translation: "Upload or paste any screenshot, foreign menu, slide, or chart on the left.",
      pronunciation: "",
      tone: "Multimodal",
      explanation: "Vervin sends your cropped image directly to Cerebras Inkling 2 vision to extract text, translate it, and explain what it means.",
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
        "30 requests per day",
        "Up to 600 characters per selection",
        "Translate, explain, web search & photo snip",
        "20 saved items",
      ],
    },
    {
      id: "pro",
      name: "Pro",
      badge: "Popular",
      monthly: 9,
      yearly: 7,
      license: "VERVIN-PRO-2026",
      features: [
        "500 requests per day",
        "Up to 4,000 characters per selection",
        "Deep grammar notes, 3 tone rewrites & follow-ups",
        "Unlimited photo vision & live web search",
        "1,000 saved items",
      ],
    },
    {
      id: "power",
      name: "Power",
      badge: "",
      monthly: 24,
      yearly: 19,
      license: "VERVIN-POWER-2026",
      features: [
        "3,000 requests per day",
        "Up to 10,000 characters per selection",
        "Priority Cerebras Inkling 2 & Groq routing",
        "10,000 saved items",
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

  async function callCerebras(messages) {
    const apiKey = getCerebrasKey();
    if (!apiKey) {
      throw new Error("Add your Cerebras API key via the API Key button above to test live");
    }
    let lastErr = "API error";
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
        if (!res.ok) {
          lastErr = `${model} (${res.status})`;
          continue;
        }
        const data = await res.json();
        const raw = stripThink(data?.choices?.[0]?.message?.content || "");
        return { raw, model, latency_ms: Math.round(performance.now() - t0) };
      } catch (e) {
        clearTimeout(timer);
        lastErr = e.name === "AbortError" ? "Timeout" : e.message;
      }
    }
    throw new Error(lastErr);
  }

  function renderResult(r, targetLang) {
    $("#demoLangTag").textContent =
      r.detected_language === "Web Search" || r.detected_language === "Photo Vision"
        ? r.detected_language
        : `${r.detected_language || "Auto"} → ${targetLang}`;
    $("#demoToneTag").textContent = r.tone || "";
    $("#demoSpeedTag").textContent = r.latency_ms
      ? `${r.latency_ms} ms · ${r.model || "inkling-2-mini"}`
      : "Cerebras · inkling-2-mini";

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
    btn.textContent = "Running...";

    try {
      if (mode === "photo") {
        if (!uploadedPhotoDataUrl) {
          $("#demoStatusText").textContent = "Drop or upload an image first.";
          btn.disabled = false;
          btn.textContent = "Run Vervin";
          return;
        }
        $("#demoStatusText").textContent = "Reading image with Cerebras vision...";
        const llm = await callCerebras([
          {
            role: "system",
            content: 'Return ONLY JSON: {"detected_language":"Photo Vision","translation":"main translation or summary","explanation":"2 concise sentences","grammar_notes":[{"term":"Detected text","note":"..."}]}\n/no_think',
          },
          {
            role: "user",
            content: [
              { type: "text", text: `Read any text in this image, translate into ${targetLang}, and explain clearly.` },
              { type: "image_url", image_url: { url: uploadedPhotoDataUrl } },
            ],
          },
        ]);
        const parsed = safeParseJson(llm.raw, { detected_language: "Photo Vision", explanation: "" });
        parsed.latency_ms = llm.latency_ms;
        parsed.model = llm.model;
        renderResult(parsed, targetLang);
        $("#demoStatusText").textContent = `Done in ${llm.latency_ms} ms (${llm.model})`;
      } else if (mode === "search") {
        const q = $("#demoInput").value.trim();
        if (!q) return;
        $("#demoStatusText").textContent = "Fetching live web sources...";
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

        const llm = await callCerebras([
          {
            role: "system",
            content: `Return ONLY JSON: {"detected_language":"Web Search","tone":"Cited summary","translation":"2-3 crisp sentences in ${targetLang} with [1] citations","explanation":"","grammar_notes":[{"term":"Key fact","note":"..."}]}\n/no_think`,
          },
          {
            role: "user",
            content: `Query: ${q}\nSources:\n${sources.map((s, i) => `[${i + 1}] ${s.title}: ${s.snippet}`).join("\n")}`,
          },
        ]);
        const parsed = safeParseJson(llm.raw, { detected_language: "Web Search", tone: "Cited summary" });
        parsed.sources = sources;
        parsed.latency_ms = llm.latency_ms;
        parsed.model = llm.model;
        renderResult(parsed, targetLang);
        $("#demoStatusText").textContent = `Searched & synthesized in ${llm.latency_ms} ms`;
      } else {
        const text = $("#demoInput").value.trim();
        if (!text) return;
        $("#demoStatusText").textContent = "Calling Cerebras...";
        const llm = await callCerebras([
          {
            role: "system",
            content: 'Return ONLY JSON: {"detected_language":"","translation":"","pronunciation":"","tone":"","explanation":"","grammar_notes":[{"term":"","note":""}],"alternatives":[{"label":"","text":""}]}\nInclude 2 concise grammar_notes and 2 alternatives.\n/no_think',
          },
          { role: "user", content: `Mode: ${mode}. Target language: ${targetLang}.\nText:\n"""${text}"""` },
        ]);
        const parsed = safeParseJson(llm.raw, { detected_language: "Auto", explanation: "" });
        parsed.latency_ms = llm.latency_ms;
        parsed.model = llm.model;
        renderResult(parsed, targetLang);
        $("#demoStatusText").textContent = `Done in ${llm.latency_ms} ms (${llm.model})`;
      }
    } catch (err) {
      $("#demoStatusText").textContent = `Preview mode (${err.message})`;
    } finally {
      btn.disabled = false;
      btn.textContent = "Run Vervin";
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
            ${p.id === "free" ? "Get started free" : `Choose ${p.name}`}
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
        const total = cycle === "yearly" ? plan.yearly * 12 : plan.monthly;
        $("#checkoutHeading").textContent = `Upgrade to ${plan.name}`;
        $("#checkoutPlanName").textContent = `${plan.name} · ${cycle === "yearly" ? "Yearly" : "Monthly"}`;
        $("#checkoutPrice").textContent = `$${total}.00`;
        $("#issuedKeyBox").classList.add("hidden");
        $("#completeCheckoutBtn").classList.remove("hidden");
        $("#checkoutModal").classList.remove("hidden");
      });
    });
  }

  // Sidebar preset switching
  $$(".sb-item").forEach((item) => {
    item.addEventListener("click", () => {
      $$(".sb-item").forEach((x) => x.classList.toggle("active", x === item));
      const key = item.dataset.preset;
      const p = PRESETS[key];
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

  // Photo upload & paste in landing workspace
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
      cta: "Add to Chrome — Free",
      demoBtn: "Try live workspace",
      runBtn: "Run Vervin",
      lead: "Select text, drag across any image, or search the live web from a controllable floating card—without leaving the page you are reading.",
    },
    ru: {
      cta: "Установить в Chrome — Бесплатно",
      demoBtn: "Открыть демо",
      runBtn: "Запустить Vervin",
      lead: "Выделяйте текст, вырезайте любую картинку с экрана или ищите в сети из управляемой плавающей карточки — не покидая вкладку.",
    },
    uz: {
      cta: "Chrome'ga qo'shish — Bepul",
      demoBtn: "Jonli sinab ko'rish",
      runBtn: "Vervin'ni ishga tushirish",
      lead: "Matnni belgilang, ekrandan rasm kesing yoki boshqariladigan suzuvchi oynadan internetda qidiring — sahifadan chiqmasdan.",
    },
    es: {
      cta: "Añadir a Chrome — Gratis",
      demoBtn: "Probar demo",
      runBtn: "Ejecutar Vervin",
      lead: "Selecciona texto, recorta cualquier imagen o busca en la web desde una tarjeta flotante controlable sin salir de tu pestaña.",
    },
    fr: {
      cta: "Ajouter à Chrome — Gratuit",
      demoBtn: "Essayer la démo",
      runBtn: "Lancer Vervin",
      lead: "Sélectionnez du texte, capturez n'importe quelle image ou cherchez sur le web depuis une fenêtre flottante sans quitter votre onglet.",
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

  $("#demoCopyBtn")?.addEventListener("click", (e) => {
    const txt = $("#demoTranslation").textContent || "";
    if (!txt) return;
    navigator.clipboard.writeText(txt).catch(() => {});
    e.target.textContent = "Copied";
    setTimeout(() => (e.target.textContent = "Copy"), 1300);
  });

  $("#trySampleSnipBtn")?.addEventListener("click", () => {
    // Render a crisp realistic Japanese cafe menu card to canvas as a sample snip image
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
      tone: "Sample OCR + Translate",
      translation: "Today's Special: Matcha Latte (Hot/Iced) ¥680 · Brown Sugar Kinako Toast ¥820 · Tax included, Wi-Fi available.",
      explanation: "Extracted Japanese menu text and translated each item cleanly. Click API Key above and Run Vervin to test live with Cerebras Inkling 2 vision.",
      grammar_notes: [
        { term: "本日のおすすめ", note: "Today's recommendation / house special." },
        { term: "税込価格", note: "Tax-included price (no extra consumption tax added)." },
      ],
    }, $("#demoTargetLang").value);
    if (getCerebrasKey()) runDemo();
  });

  $("#setDemoKeyBtn")?.addEventListener("click", () => {
    const current = getCerebrasKey();
    const entered = window.prompt("Enter your Cerebras API key (stored only in your browser localStorage):", current);
    if (entered !== null) {
      localStorage.setItem("vervin_cerebras_key", entered.trim());
      $("#demoStatusText").textContent = entered.trim()
        ? "Live Cerebras key saved locally"
        : "Preview mode (no key set)";
    }
  });

  syncModePanels();
  renderPricing();
  renderResult(PRESETS.french, "English");
})();
