import { LANGUAGES } from "./core/config.js";

let state = null;
let billingCycle = "monthly";
let photoMode = "translate";
let currentTabDomain = "";
let popupRequestId = 0;
let uiLang = globalThis.lexoraDetectUiLang ? globalThis.lexoraDetectUiLang() : "en";

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));
const esc = (s) => (globalThis.lexoraEscape ? globalThis.lexoraEscape(s) : String(s || ""));
const fmt = (s) => (globalThis.lexoraFormatRich ? globalThis.lexoraFormatRich(s) : esc(s));
const t = (k, v) => (globalThis.lexoraT ? globalThis.lexoraT(uiLang, k, v) : k);

function sendMsg(msg) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(msg, (resp) => resolve(resp || {}));
  });
}

function applyTheme(themePref = "auto") {
  const dark =
    themePref === "dark" ||
    (themePref === "auto" && window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.body.classList.toggle("dark", dark);
  const btn = $("#popupThemeBtn");
  if (btn) btn.textContent = dark ? "☀" : "☾";
}

function applyLocalization() {
  const rtl = globalThis.lexoraIsRtl ? globalThis.lexoraIsRtl(uiLang) : false;
  $("#popupRoot").dir = rtl ? "rtl" : "ltr";
  $$("[data-i18n]").forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  $("#inputText").placeholder = t("placeholder_input");
  $("#searchInput").placeholder = t("placeholder_search");
  const savedSearch = $("#savedSearchInput");
  if (savedSearch) savedSearch.placeholder = t("search_saved_placeholder");
}

function switchTab(tabName) {
  $$(".tab").forEach((tb) => tb.classList.toggle("active", tb.dataset.tab === tabName));
  $$(".panel").forEach((p) => p.classList.toggle("hidden", p.id !== `panel-${tabName}`));
}

function renderState() {
  if (!state) return;
  const { settings, usage, phrases, plans } = state;

  uiLang =
    settings.uiLang && settings.uiLang !== "auto"
      ? settings.uiLang
      : globalThis.lexoraDetectUiLang
      ? globalThis.lexoraDetectUiLang()
      : "en";
  applyLocalization();
  applyTheme(settings.theme || "auto");
  if ($("#themeSelect")) $("#themeSelect").value = settings.theme || "auto";

  $("#planBadge").textContent = usage.planBadge;
  $("#engineSub").textContent = usage.liveAI
    ? `Cerebras · ${usage.activeModel || "inkling-2-mini"}`
    : "No API key configured";
  $("#onboardingBanner").classList.toggle("hidden", Boolean(usage.liveAI));

  if (currentTabDomain) {
    const paused = (settings.disabledDomains || []).includes(currentTabDomain);
    $("#siteToggleRow").classList.remove("hidden");
    $("#siteDomainLabel").textContent = paused ? `Paused on ${currentTabDomain}` : `Active on ${currentTabDomain}`;
    $("#siteToggleBtn").textContent = paused ? "Resume" : "Pause";
  }

  $("#quotaNumbers").textContent = `${usage.usedToday} / ${usage.dailyLimit}`;
  const pct = Math.min(100, Math.round((usage.usedToday / Math.max(1, usage.dailyLimit)) * 100));
  $("#quotaBar").style.width = `${pct}%`;
  $("#quotaChars").textContent = `${usage.maxChars.toLocaleString()} char limit`;

  $("#targetLang").value = settings.targetLang || "English";
  $("#uiLangSelect").value = settings.uiLang || "auto";
  $("#floatingToggle").checked = settings.floatingEnabled !== false;
  $("#snipMenuToggle").checked = settings.snipActionMenu !== false;
  $("#pinnedDefaultToggle").checked = Boolean(settings.popupPinnedDefault);
  $("#wideDefaultToggle").checked = Boolean(settings.popupWideDefault);
  $("#cerebrasModel").value = settings.cerebrasModel || "inkling-2-mini";
  $("#cerebrasKey").value = settings.cerebrasApiKey || "";
  $("#groqKey").value = settings.groqApiKey || "";

  $("#cerebrasKeyHint").textContent =
    settings.hasDefaultCerebrasKey && !settings.cerebrasApiKey
      ? `(active: ${settings.effectiveCerebrasMasked})`
      : "";

  updateCharCounter();
  renderPhrases(phrases, usage);
  renderPlans(plans, settings.plan);
}

function updateCharCounter() {
  const max = state?.usage?.maxChars || 600;
  const len = ($("#inputText").value || "").length;
  const el = $("#charCounter");
  el.textContent = `${len} / ${max}`;
  el.style.color = len > max ? "#dc2626" : "";
}

function renderPhrases(phrases, usage) {
  const filter = ($("#savedSearchInput")?.value || "").trim().toLowerCase();
  const filtered = filter
    ? phrases.filter(
        (p) =>
          String(p.source || "").toLowerCase().includes(filter) ||
          String(p.translation || "").toLowerCase().includes(filter) ||
          String(p.explanation || "").toLowerCase().includes(filter)
      )
    : phrases;

  $("#savedCountLabel").textContent = `${phrases.length} / ${usage.maxPhrases}`;
  const list = $("#phrasesList");
  if (!filtered.length) {
    list.innerHTML = `<div class="muted">${esc(phrases.length ? "No matching saved items." : t("saved_empty"))}</div>`;
    return;
  }
  list.innerHTML = filtered
    .map(
      (p) => `
      <div class="phrase-item">
        <div>
          <div class="phrase-src">${esc(p.source)}</div>
          <div class="phrase-tr">${fmt(p.translation)}</div>
          ${p.explanation ? `<div class="muted">${fmt(p.explanation)}</div>` : ""}
        </div>
        <button class="del-btn" data-del-id="${p.id}" title="Remove">×</button>
      </div>`
    )
    .join("");

  list.querySelectorAll("[data-del-id]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const res = await sendMsg({ type: "LEXORA_DELETE_PHRASE", id: Number(btn.dataset.delId) });
      if (res.ok) {
        state.phrases = res.phrases;
        state.usage = res.usage;
        renderState();
      }
    });
  });
}

function renderPlans(plans, currentPlan) {
  const container = $("#plansList");
  container.innerHTML = Object.values(plans || {})
    .map((p) => {
      const price = billingCycle === "yearly" ? p.priceYearly : p.priceMonthly;
      const isCurrent = p.id === currentPlan;
      const btnText = isCurrent
        ? "Current plan"
        : p.id === "free"
        ? "Switch to Starter"
        : `Upgrade to ${p.name} ($${price}/mo)`;
      return `
        <div class="plan-card ${p.id === "pro" ? "pro" : ""}">
          <div class="plan-top">
            <strong>${esc(p.name)}</strong>
            <span class="plan-price">$${price}<span class="muted">/mo</span></span>
          </div>
          <ul class="plan-feats">
            ${p.features.map((f) => `<li>${esc(f)}</li>`).join("")}
          </ul>
          <button class="btn ${p.id === "pro" ? "btn-primary" : "btn-secondary"} full" data-plan-id="${p.id}" ${isCurrent ? "disabled" : ""}>
            ${esc(btnText)}
          </button>
        </div>`;
    })
    .join("");

  container.querySelectorAll("[data-plan-id]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const planId = btn.dataset.planId;
      const stripeLink = state?.stripeLinks?.[`${planId}_${billingCycle}`];
      if (stripeLink && planId !== "free") {
        chrome.tabs.create({ url: stripeLink });
        return;
      }
      const res = await sendMsg({ type: "LEXORA_UPGRADE_PLAN", plan: planId, billingCycle });
      if (res.ok) {
        state.settings = res.settings;
        state.usage = res.usage;
        renderState();
      }
    });
  });
}

async function runTranslate() {
  const text = $("#inputText").value.trim();
  const targetLang = $("#targetLang").value;
  const mode = $("#modeSelect").value;
  $("#errorBox").classList.add("hidden");
  if (!text) return;

  const reqId = ++popupRequestId;
  const btn = $("#runBtn");
  btn.disabled = true;
  btn.textContent = t("btn_analyzing");

  const res = await sendMsg({
    type: "LEXORA_ANALYZE",
    payload: { text, targetLang, mode, tone: "Natural" },
  });
  if (reqId !== popupRequestId) return;

  btn.disabled = false;
  btn.textContent = t("btn_analyze");
  if (res.usage) {
    state.usage = res.usage;
    renderState();
  }
  if (res.error) {
    $("#errorBox").textContent = res.error;
    $("#errorBox").classList.remove("hidden");
    return;
  }

  const r = res.result;
  const notesHtml = (r.grammar_notes || [])
    .map((n) => `<div class="note-row"><strong>${esc(n.term)}</strong> — ${fmt(n.note)}</div>`)
    .join("");

  const box = $("#resultBox");
  box.classList.remove("hidden");
  box.innerHTML = `
    <div class="res-meta">
      <span class="res-tag">${esc(r.detected_language || "Auto")} → ${esc(targetLang)}</span>
      <span>${r.latency_ms} ms · ${esc(r.model || "")}</span>
    </div>
    <div class="res-trans">${fmt(r.translation)}</div>
    ${r.explanation ? `<div class="res-exp">${fmt(r.explanation)}</div>` : ""}
    ${notesHtml}
    <div class="res-actions">
      <button class="btn btn-primary" id="copyResBtn">${esc(t("btn_copy"))}</button>
      <button class="btn btn-secondary" id="saveResBtn">${esc(t("btn_save"))}</button>
    </div>
  `;

  $("#copyResBtn").addEventListener("click", (e) => {
    navigator.clipboard.writeText(r.translation || "");
    e.target.textContent = t("btn_copied");
  });
  $("#saveResBtn").addEventListener("click", async (e) => {
    const saveRes = await sendMsg({
      type: "LEXORA_SAVE_PHRASE",
      payload: { source: text, translation: r.translation, explanation: r.explanation, targetLang },
    });
    e.target.textContent = saveRes.error ? "Limit" : t("btn_saved");
    if (!saveRes.error) {
      state = await sendMsg({ type: "LEXORA_GET_STATE" });
      renderState();
    }
  });
}

async function runWebSearch(e) {
  e.preventDefault();
  const query = $("#searchInput").value.trim();
  const targetLang = $("#targetLang").value;
  $("#searchError").classList.add("hidden");
  if (!query) return;

  const reqId = ++popupRequestId;
  const btn = $("#searchBtn");
  btn.disabled = true;
  btn.textContent = t("btn_searching");

  const res = await sendMsg({ type: "LEXORA_WEB_SEARCH", payload: { query, targetLang } });
  if (reqId !== popupRequestId) return;
  btn.disabled = false;
  btn.textContent = t("btn_search");
  if (res.usage) {
    state.usage = res.usage;
    renderState();
  }
  if (res.error) {
    $("#searchError").textContent = res.error;
    $("#searchError").classList.remove("hidden");
    return;
  }

  const r = res.result;
  const pts = (r.key_points || []).map((pt) => `<div class="note-row">${fmt(pt)}</div>`).join("");
  const srcs = (r.sources || [])
    .map(
      (s, i) => `
      <a class="src-link" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">
        <div class="src-title">[${i + 1}] ${esc(s.title)}</div>
        <div class="src-url">${esc(s.url)}</div>
      </a>`
    )
    .join("");

  const box = $("#searchResult");
  box.classList.remove("hidden");
  box.innerHTML = `
    <div class="res-meta">
      <span class="res-tag">${esc(t("tab_search"))}</span>
      <span>${r.latency_ms} ms · ${esc(r.model || "")}</span>
    </div>
    <div class="res-exp" style="color:#191919;">${fmt(r.summary)}</div>
    ${pts}
    ${srcs}
  `;
}

async function triggerScreenSnip() {
  const res = await sendMsg({ type: "LEXORA_TRIGGER_SNIP_ACTIVE_TAB" });
  if (res.ok) {
    window.close();
  } else {
    switchTab("photo");
    $("#photoError").textContent = "Open a standard webpage tab to snip on screen, or drop/paste an image below.";
    $("#photoError").classList.remove("hidden");
  }
}

async function analyzePhotoDataUrl(dataUrl) {
  $("#photoError").classList.add("hidden");
  const box = $("#photoResult");
  box.classList.remove("hidden");
  box.innerHTML = `<div class="muted">${esc(t("loading_photo"))}</div>`;

  const res = await sendMsg({
    type: "LEXORA_ANALYZE_IMAGE",
    payload: { dataUrl, targetLang: $("#targetLang").value, snipMode: photoMode },
  });

  if (res.usage) {
    state.usage = res.usage;
    renderState();
  }
  if (res.error) {
    box.classList.add("hidden");
    $("#photoError").textContent = res.error;
    $("#photoError").classList.remove("hidden");
    return;
  }

  const r = res.result;
  if (photoMode === "ocr" && (r.extracted_text || r.translation)) {
    navigator.clipboard.writeText(r.extracted_text || r.translation).catch(() => {});
  }
  box.innerHTML = `
    <div class="res-meta">
      <span class="res-tag">${esc(t("tab_photo"))} · ${esc(photoMode.toUpperCase())}</span>
      <span>${r.latency_ms} ms · ${esc(r.model || "")}</span>
    </div>
    <img class="thumb" src="${dataUrl}" alt="Selected photo" />
    ${r.extracted_text ? `<div class="note-row" style="white-space:pre-wrap;"><strong>${esc(t("sec_detected_text"))}:</strong> ${esc(r.extracted_text)}</div>` : ""}
    <div class="res-trans">${fmt(r.translation)}</div>
    ${r.explanation ? `<div class="res-exp">${fmt(r.explanation)}</div>` : ""}
    <div class="res-actions">
      <button class="btn btn-primary" id="copyPhotoBtn">${esc(photoMode === "ocr" ? t("btn_copied") : t("btn_copy"))}</button>
    </div>
  `;
  $("#copyPhotoBtn").addEventListener("click", (e) => {
    navigator.clipboard.writeText(r.translation || r.extracted_text || "");
    e.target.textContent = t("btn_copied");
  });
}

function readImageFile(file) {
  if (!file || !file.type.startsWith("image/")) return;
  const reader = new FileReader();
  reader.onload = () => analyzePhotoDataUrl(reader.result);
  reader.readAsDataURL(file);
}

function exportPhrasesCsv() {
  const rows = state?.phrases || [];
  if (!rows.length) return;
  const csvEsc = (v) => `"${String(v || "").replace(/"/g, '""')}"`;
  const lines = ["Source,Translation,Explanation,TargetLanguage,Date"];
  for (const r of rows) {
    lines.push([r.source, r.translation, r.explanation, r.targetLang, r.createdAt].map(csvEsc).join(","));
  }
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `lexora-phrasebook-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function init() {
  $("#targetLang").innerHTML = LANGUAGES.map((l) => `<option value="${l}">${l}</option>`).join("");
  const uiOpts = [{ code: "auto", label: "Auto (Browser)" }, ...(globalThis.LEXORA_UI_LANGS || [])];
  $("#uiLangSelect").innerHTML = uiOpts.map((l) => `<option value="${l.code}">${l.label}</option>`).join("");

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.url && /^https?:\/\//i.test(tab.url)) {
      currentTabDomain = new URL(tab.url).hostname.toLowerCase();
    }
  } catch {}

  state = await sendMsg({ type: "LEXORA_GET_STATE" });
  renderState();

  $("#onboardSetupBtn")?.addEventListener("click", () => {
    switchTab("settings");
    $("#cerebrasKey")?.focus();
  });

  $("#siteToggleBtn")?.addEventListener("click", async () => {
    if (!currentTabDomain) return;
    const res = await sendMsg({ type: "LEXORA_TOGGLE_SITE", domain: currentTabDomain });
    if (res.ok) {
      state.settings = res.settings;
      renderState();
    }
  });

  $("#savedSearchInput")?.addEventListener("input", () => {
    if (state) renderPhrases(state.phrases, state.usage);
  });
  $("#exportCsvBtn")?.addEventListener("click", exportPhrasesCsv);

  $$(".tab").forEach((tb) => tb.addEventListener("click", () => switchTab(tb.dataset.tab)));
  $("#quickUpgradeBtn").addEventListener("click", () => {
    switchTab("settings");
    $("#billingAnchor").scrollIntoView({ behavior: "smooth" });
  });

  $("#headerSnipBtn").addEventListener("click", triggerScreenSnip);
  $("#snipRegionBtn").addEventListener("click", triggerScreenSnip);

  $$("[data-photo-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      photoMode = btn.dataset.photoMode;
      $$("[data-photo-mode]").forEach((b) => b.classList.toggle("active", b === btn));
    });
  });

  $("#inputText").addEventListener("input", updateCharCounter);
  $("#runBtn").addEventListener("click", runTranslate);
  $("#searchForm").addEventListener("submit", runWebSearch);

  const dz = $("#photoDropzone");
  const fileInput = $("#photoFileInput");
  dz.addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", () => readImageFile(fileInput.files?.[0]));
  dz.addEventListener("dragover", (e) => {
    e.preventDefault();
    dz.classList.add("dragover");
  });
  dz.addEventListener("dragleave", () => dz.classList.remove("dragover"));
  dz.addEventListener("drop", (e) => {
    e.preventDefault();
    dz.classList.remove("dragover");
    readImageFile(e.dataTransfer.files?.[0]);
  });
  document.addEventListener("paste", (e) => {
    const item = Array.from(e.clipboardData?.items || []).find((i) => i.type.startsWith("image/"));
    if (item) {
      switchTab("photo");
      readImageFile(item.getAsFile());
    }
  });

  $("#targetLang").addEventListener("change", async () => {
    const res = await sendMsg({ type: "LEXORA_SAVE_SETTINGS", payload: { targetLang: $("#targetLang").value } });
    if (res.ok) state.settings = res.settings;
  });

  $("#popupThemeBtn")?.addEventListener("click", async () => {
    const next = document.body.classList.contains("dark") ? "light" : "dark";
    const res = await sendMsg({ type: "LEXORA_SAVE_SETTINGS", payload: { theme: next } });
    if (res.ok) {
      state.settings = res.settings;
      renderState();
    }
  });

  $("#themeSelect")?.addEventListener("change", async () => {
    const res = await sendMsg({ type: "LEXORA_SAVE_SETTINGS", payload: { theme: $("#themeSelect").value } });
    if (res.ok) {
      state.settings = res.settings;
      renderState();
    }
  });

  $("#uiLangSelect").addEventListener("change", async () => {
    const res = await sendMsg({ type: "LEXORA_SAVE_SETTINGS", payload: { uiLang: $("#uiLangSelect").value } });
    if (res.ok) {
      state.settings = res.settings;
      renderState();
    }
  });

  $("#fetchModelsBtn").addEventListener("click", async () => {
    $("#modelsListHint").textContent = "Checking Cerebras models...";
    const res = await sendMsg({ type: "LEXORA_LIST_MODELS" });
    if (res.ok && res.models?.length) {
      $("#modelsListHint").textContent = `Available: ${res.models.join(", ")}`;
      $("#modelSuggestions").innerHTML = res.models.map((m) => `<option value="${esc(m)}"></option>`).join("");
    } else {
      $("#modelsListHint").textContent = res.error || "Could not fetch model list.";
    }
  });

  $("#saveKeysBtn").addEventListener("click", async () => {
    const res = await sendMsg({
      type: "LEXORA_SAVE_SETTINGS",
      payload: {
        uiLang: $("#uiLangSelect").value,
        theme: $("#themeSelect")?.value || "auto",
        floatingEnabled: $("#floatingToggle").checked,
        snipActionMenu: $("#snipMenuToggle").checked,
        popupPinnedDefault: $("#pinnedDefaultToggle").checked,
        popupWideDefault: $("#wideDefaultToggle").checked,
        cerebrasModel: $("#cerebrasModel").value.trim() || "inkling-2-mini",
        cerebrasApiKey: $("#cerebrasKey").value.trim(),
        groqApiKey: $("#groqKey").value.trim(),
      },
    });
    if (res.ok) {
      state.settings = res.settings;
      state.usage = res.usage;
      renderState();
      $("#saveStatus").textContent = t("settings_saved");
      setTimeout(() => ($("#saveStatus").textContent = ""), 2000);
    }
  });

  $$(".seg-btn").forEach((b) => {
    b.addEventListener("click", () => {
      billingCycle = b.dataset.cycle;
      $$(".seg-btn").forEach((x) => x.classList.toggle("active", x === b));
      renderPlans(state.plans, state.settings.plan);
    });
  });

  $("#activateLicenseBtn").addEventListener("click", async () => {
    const res = await sendMsg({ type: "LEXORA_ACTIVATE_LICENSE", licenseKey: $("#licenseInput").value.trim() });
    const msgEl = $("#licenseMsg");
    if (res.error) {
      msgEl.style.color = "#dc2626";
      msgEl.textContent = res.error;
    } else {
      msgEl.style.color = "#7c3aed";
      msgEl.textContent = `Activated ${res.plan} plan.`;
      state.settings = res.settings;
      state.usage = res.usage;
      renderState();
    }
  });
}

init();
