// Layer 3: Thin Manifest V3 Service Worker Router — Vervin
import { VERVIN_CONFIG, PLANS } from "./core/config.js";
import { buildUsageSummary, checkQuota, getEffectiveKeys, getState, recordUsage } from "./core/storage.js";
import { callLLM, fetchWithTimeout, listCerebrasModels, parseAIJson, stripThinking } from "./services/llm.js";
import { runWebSearch } from "./services/search.js";
import { runVisionAnalysis } from "./services/vision.js";

async function callWorkerEndpoint(path, body, licenseKey = "") {
  const base = (VERVIN_CONFIG.SAAS_WORKER_URL || "").replace(/\/$/, "");
  const res = await fetchWithTimeout(`${base}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(licenseKey ? { Authorization: `Bearer ${licenseKey}` } : {}),
    },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Worker error (${res.status})`);
  return data.result;
}

async function handleTextAnalyze(payload) {
  const text = String(payload.text || "").trim();
  const targetLang = String(payload.targetLang || "English").trim() || "English";
  const mode = ["quick", "explain", "rewrite"].includes(payload.mode) ? payload.mode : "quick";
  const tone = String(payload.tone || "Natural").trim() || "Natural";
  if (!text) return { error: "Select or enter text first." };

  const { settings, usage, phrases, history } = await getState();
  const plan = PLANS[settings.plan] || PLANS.free;
  const quotaErr = checkQuota(settings, usage, phrases, text.length);
  if (quotaErr) return quotaErr;

  if (VERVIN_CONFIG.SAAS_WORKER_URL) {
    const result = await callWorkerEndpoint(
      "/api/analyze",
      { text, targetLang, mode, tone, deepExplain: plan.deepExplain },
      settings.licenseKey
    );
    await recordUsage(usage, history, {
      mode,
      source: text.slice(0, 120),
      translation: String(result.translation || "").slice(0, 140),
      provider: result.provider || "Worker",
      latency_ms: result.latency_ms || 0,
    });
    return { result, usage: buildUsageSummary(settings, usage, phrases) };
  }

  const taskMap = {
    quick: `Translate naturally into ${targetLang} and briefly explain the meaning and any idioms in plain ${targetLang}. If the text is already written in ${targetLang}, do NOT repeat it verbatim—instead give a clearer plain-language phrasing in "translation" and unpack any tricky terms, jargon, or idioms in "explanation" and "grammar_notes".`,
    explain: `Translate into ${targetLang} (or clarify clearly if already in ${targetLang}), explain nuance, context, and register in ${targetLang}, list grammar/vocabulary notes, and suggest natural alternatives.`,
    rewrite: `Fix grammar, clarity, and phrasing in ${targetLang} using a ${tone} tone. Put the improved version in "translation", explain key edits in "grammar_notes", and offer alternatives.`,
  };

  const depthRule = plan.deepExplain
    ? "Provide 3 concise grammar_notes and 3 practical alternatives."
    : "Provide 1 concise grammar_note and 1 alternative.";

  const messages = [
    {
      role: "system",
      content: [
        "You are Vervin, a concise language translator and writing assistant.",
        "Reply immediately with valid JSON only. No markdown fences.",
        'Schema: {"detected_language":"","translation":"","pronunciation":"","tone":"","explanation":"","grammar_notes":[{"term":"","note":""}],"alternatives":[{"label":"","text":""}]}',
        'Set "pronunciation" only for non-Latin scripts; otherwise "".',
        'Keep "explanation" to 1-2 clear sentences.',
        depthRule,
        "/no_think",
      ].join("\n"),
    },
    { role: "user", content: `${taskMap[mode]}\n\nText:\n"""${text}"""` },
  ];

  const llm = await callLLM(settings, messages, 1600);
  const result = parseAIJson(llm.content, {
    detected_language: "Auto",
    translation: stripThinking(llm.content),
    pronunciation: "",
    tone: "Neutral",
    explanation: "",
    grammar_notes: [],
    alternatives: [],
  });

  if (!plan.deepExplain) {
    result.grammar_notes = (result.grammar_notes || []).slice(0, 1);
    result.alternatives = (result.alternatives || []).slice(0, 1);
  }
  result.provider = llm.provider;
  result.model = llm.model;
  result.latency_ms = llm.latency_ms;

  await recordUsage(usage, history, {
    mode,
    source: text.slice(0, 120),
    translation: String(result.translation || "").slice(0, 140),
    provider: llm.provider,
    latency_ms: llm.latency_ms,
  });

  return { result, usage: buildUsageSummary(settings, usage, phrases) };
}

async function handleFollowup(payload) {
  const question = String(payload.question || "").trim();
  const contextText = String(payload.contextText || "").trim();
  const previousTranslation = String(payload.previousTranslation || "").trim();
  const targetLang = String(payload.targetLang || "English").trim();
  if (!question) return { error: "Type a follow-up question." };

  const { settings, usage, phrases, history } = await getState();
  const quotaErr = checkQuota(settings, usage, phrases, question.length);
  if (quotaErr) return quotaErr;

  if (VERVIN_CONFIG.SAAS_WORKER_URL) {
    const result = await callWorkerEndpoint(
      "/api/followup",
      { question, contextText, previousTranslation, targetLang },
      settings.licenseKey
    );
    await recordUsage(usage, history, {
      mode: "followup",
      source: question.slice(0, 120),
      translation: String(result.answer || "").slice(0, 140),
      provider: result.provider || "Worker",
      latency_ms: result.latency_ms || 0,
    });
    return { result, usage: buildUsageSummary(settings, usage, phrases) };
  }

  const llm = await callLLM(
    settings,
    [
      {
        role: "system",
        content: `You are Vervin. Answer the user's follow-up concisely in ${targetLang} (2-4 sentences, markdown **bold** and \`code\` allowed, no filler). /no_think`,
      },
      {
        role: "user",
        content: `Original: """${contextText}"""\nPrevious answer: """${previousTranslation}"""\nFollow-up: ${question}`,
      },
    ],
    700
  );

  const answer = stripThinking(llm.content);
  await recordUsage(usage, history, {
    mode: "followup",
    source: question.slice(0, 120),
    translation: answer.slice(0, 140),
    provider: llm.provider,
    latency_ms: llm.latency_ms,
  });

  return {
    result: { answer, provider: llm.provider, model: llm.model, latency_ms: llm.latency_ms },
    usage: buildUsageSummary(settings, usage, phrases),
  };
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({ id: "vervin-explain", title: "Vervin: Translate & Explain", contexts: ["selection"] });
    chrome.contextMenus.create({ id: "vervin-search", title: "Vervin: Web Search Selection", contexts: ["selection"] });
    chrome.contextMenus.create({ id: "vervin-image", title: "Vervin: Translate & Explain Image", contexts: ["image"] });
    chrome.contextMenus.create({ id: "vervin-snip", title: "Vervin: Quick Photo Snip (Alt+Shift+S)", contexts: ["page", "selection", "image"] });
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (!tab?.id) return;
  if (info.menuItemId === "vervin-explain" && info.selectionText) {
    chrome.tabs.sendMessage(tab.id, { type: "VERVIN_TRIGGER_SELECTION", text: info.selectionText, mode: "quick" }).catch(() => {});
  } else if (info.menuItemId === "vervin-search" && info.selectionText) {
    chrome.tabs.sendMessage(tab.id, { type: "VERVIN_TRIGGER_SELECTION", text: info.selectionText, mode: "search" }).catch(() => {});
  } else if (info.menuItemId === "vervin-image" && info.srcUrl) {
    chrome.tabs.sendMessage(tab.id, { type: "VERVIN_TRIGGER_IMAGE_URL", imageUrl: info.srcUrl }).catch(() => {});
  } else if (info.menuItemId === "vervin-snip") {
    chrome.tabs.sendMessage(tab.id, { type: "VERVIN_START_SNIP" }).catch(() => {});
  }
});

chrome.commands.onCommand.addListener(async (command) => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;
  if (command === "vervin-explain-selection") {
    chrome.tabs.sendMessage(tab.id, { type: "VERVIN_TRIGGER_SHORTCUT" }).catch(() => {});
  } else if (command === "vervin-snip-photo") {
    chrome.tabs.sendMessage(tab.id, { type: "VERVIN_START_SNIP" }).catch(() => {});
  }
});

const SAFE_SETTINGS_KEYS = new Set([
  "targetLang", "uiLang", "theme", "defaultTone", "floatingEnabled",
  "snipActionMenu", "pinnedDefault", "wideDefault", "disabledDomains",
  "licenseKey", "authToken", "plan",
]);

function isSafeImageInput(val) {
  const s = String(val || "").trim();
  if (!s) return true;
  if (s.startsWith("data:image/")) return s.length <= 6 * 1024 * 1024;
  try {
    const u = new URL(s);
    return u.protocol === "https:";
  } catch {
    return false;
  }
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  (async () => {
    try {
      if (!sender || sender.id !== chrome.runtime.id || !msg || typeof msg.type !== "string") {
        return sendResponse({ error: "Unauthorized sender." });
      }
      if (msg.type === "VERVIN_GET_STATE") {
        const { settings, usage, phrases, history, cardRect } = await getState();
        const keys = getEffectiveKeys(settings);
        return sendResponse({
          settings: {
            ...settings,
            hasDefaultCerebrasKey: Boolean(VERVIN_CONFIG.CEREBRAS_API_KEY || keys.hasLocalOverride),
            effectiveCerebrasMasked: keys.cerebrasKey ? `${keys.cerebrasKey.slice(0, 8)}••••` : "",
          },
          usage: buildUsageSummary(settings, usage, phrases),
          phrases,
          history,
          cardRect,
          plans: PLANS,
          stripeLinks: VERVIN_CONFIG.STRIPE_LINKS,
        });
      }

      if (msg.type === "VERVIN_LIST_MODELS") {
        const { settings } = await getState();
        const models = await listCerebrasModels(settings);
        return sendResponse({ ok: true, models });
      }

      if (msg.type === "VERVIN_ANALYZE") return sendResponse(await handleTextAnalyze(msg.payload || {}));
      if (msg.type === "VERVIN_FOLLOWUP") return sendResponse(await handleFollowup(msg.payload || {}));

      if (msg.type === "VERVIN_WEB_SEARCH") {
        const query = String(msg.payload?.query || "").trim();
        const targetLang = String(msg.payload?.targetLang || "English").trim();
        if (!query) return sendResponse({ error: "Enter or select a query." });
        const { settings, usage, phrases, history } = await getState();
        const quotaErr = checkQuota(settings, usage, phrases, query.length);
        if (quotaErr) return sendResponse(quotaErr);

        const result = VERVIN_CONFIG.SAAS_WORKER_URL
          ? await callWorkerEndpoint("/api/search", { query, targetLang }, settings.licenseKey)
          : await runWebSearch(settings, query, targetLang);
        await recordUsage(usage, history, {
          mode: "search",
          source: query.slice(0, 120),
          translation: String(result.summary || "").slice(0, 140),
          provider: result.provider,
          latency_ms: result.latency_ms,
        });
        return sendResponse({ result, usage: buildUsageSummary(settings, usage, phrases) });
      }

      if (msg.type === "VERVIN_ANALYZE_IMAGE") {
        const payload = msg.payload || {};
        if (!isSafeImageInput(payload.imageDataUrl) || !isSafeImageInput(payload.imageUrl)) {
          return sendResponse({ error: "Invalid image source." });
        }
        const { settings, usage, phrases, history } = await getState();
        const quotaErr = checkQuota(settings, usage, phrases, 0);
        if (quotaErr) return sendResponse(quotaErr);

        const result = VERVIN_CONFIG.SAAS_WORKER_URL
          ? await callWorkerEndpoint("/api/vision", payload, settings.authToken || settings.licenseKey)
          : await runVisionAnalysis(settings, payload);
        await recordUsage(usage, history, {
          mode: "photo",
          source: (result.extracted_text || "Photo snip").slice(0, 120),
          translation: String(result.translation || "").slice(0, 140),
          provider: result.provider,
          latency_ms: result.latency_ms,
        });
        return sendResponse({ result, usage: buildUsageSummary(settings, usage, phrases) });
      }

      if (msg.type === "VERVIN_CAPTURE_TAB") {
        try {
          const winId = sender?.tab?.windowId ?? null;
          const dataUrl = await chrome.tabs.captureVisibleTab(winId, { format: "png" });
          return sendResponse({ ok: true, dataUrl });
        } catch {
          return sendResponse({
            ok: false,
            error: "Press Alt+Shift+S (or click Snip in the Vervin toolbar) to grant screen capture on this tab.",
          });
        }
      }

      if (msg.type === "VERVIN_TRIGGER_SNIP_ACTIVE_TAB") {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!tab?.id) return sendResponse({ error: "No active webpage tab found." });
        await chrome.tabs.sendMessage(tab.id, { type: "VERVIN_START_SNIP" });
        return sendResponse({ ok: true });
      }

      if (msg.type === "VERVIN_TOGGLE_SITE") {
        const domain = String(msg.domain || "").trim().toLowerCase();
        if (!domain) return sendResponse({ error: "Missing domain." });
        const { settings, usage, phrases } = await getState();
        const set = new Set(settings.disabledDomains || []);
        if (set.has(domain)) set.delete(domain);
        else set.add(domain);
        const updated = { ...settings, disabledDomains: Array.from(set) };
        await chrome.storage.local.set({ settings: updated });
        return sendResponse({
          ok: true,
          disabled: set.has(domain),
          settings: updated,
          usage: buildUsageSummary(updated, usage, phrases),
        });
      }

      if (msg.type === "VERVIN_SAVE_SETTINGS") {
        const { settings, usage, phrases } = await getState();
        const safePatch = {};
        for (const [k, v] of Object.entries(msg.payload || {})) {
          if (SAFE_SETTINGS_KEYS.has(k)) safePatch[k] = v;
        }
        const updated = { ...settings, ...safePatch };
        await chrome.storage.local.set({ settings: updated });
        return sendResponse({ ok: true, settings: updated, usage: buildUsageSummary(updated, usage, phrases) });
      }

      if (msg.type === "VERVIN_SAVE_PHRASE") {
        const { settings, usage, phrases } = await getState();
        const plan = PLANS[settings.plan] || PLANS.free;
        if (phrases.length >= plan.maxPhrases) {
          return sendResponse({ error: `Saved limit reached (${plan.maxPhrases} on ${plan.name}).`, code: "PHRASE_LIMIT_REACHED" });
        }
        const entry = {
          id: Date.now(),
          source: String(msg.payload?.source || "").slice(0, 500),
          translation: String(msg.payload?.translation || "").slice(0, 600),
          explanation: String(msg.payload?.explanation || "").slice(0, 800),
          targetLang: msg.payload?.targetLang || settings.targetLang,
          url: msg.payload?.url || "",
          createdAt: new Date().toISOString(),
        };
        const updatedPhrases = [entry, ...phrases];
        await chrome.storage.local.set({ phrases: updatedPhrases });
        return sendResponse({ ok: true, phrase: entry, usage: buildUsageSummary(settings, usage, updatedPhrases) });
      }

      if (msg.type === "VERVIN_DELETE_PHRASE") {
        const { settings, usage, phrases } = await getState();
        const updatedPhrases = phrases.filter((p) => p.id !== msg.id);
        await chrome.storage.local.set({ phrases: updatedPhrases });
        return sendResponse({ ok: true, phrases: updatedPhrases, usage: buildUsageSummary(settings, usage, updatedPhrases) });
      }

      if (msg.type === "VERVIN_UPGRADE_PLAN") {
        const { settings, usage, phrases } = await getState();
        if (!PLANS[msg.plan]) return sendResponse({ error: "Invalid plan." });
        const updated = { ...settings, plan: msg.plan, billingCycle: msg.billingCycle || settings.billingCycle };
        await chrome.storage.local.set({ settings: updated });
        return sendResponse({ ok: true, settings: updated, usage: buildUsageSummary(updated, usage, phrases) });
      }

      if (msg.type === "VERVIN_ACTIVATE_LICENSE") {
        const key = String(msg.licenseKey || "").trim().toUpperCase();
        const mappedPlan = VERVIN_CONFIG.DEMO_LICENSE_KEYS[key];
        if (!mappedPlan) return sendResponse({ error: "Invalid license key." });
        const { settings, usage, phrases } = await getState();
        const updated = { ...settings, plan: mappedPlan, licenseKey: key };
        await chrome.storage.local.set({ settings: updated });
        return sendResponse({ ok: true, plan: mappedPlan, settings: updated, usage: buildUsageSummary(updated, usage, phrases) });
      }

      if (msg.type === "VERVIN_OPEN_POPUP_UPGRADE") {
        chrome.action.openPopup().catch(() => {});
        return sendResponse({ ok: true });
      }

      sendResponse({ error: "Unknown message type" });
    } catch (err) {
      sendResponse({ error: err?.message || "Unexpected error", code: err?.code || undefined });
    }
  })();
  return true;
});
