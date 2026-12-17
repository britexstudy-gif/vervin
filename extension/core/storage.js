// Layer 1: Storage Repository (ES Module for background.js & services)
import { VERVIN_CONFIG, PLANS } from "./config.js";

export const DEFAULT_SETTINGS = {
  cerebrasApiKey: "",
  cerebrasModel: VERVIN_CONFIG.CEREBRAS_MODEL,
  groqApiKey: "",
  groqModel: VERVIN_CONFIG.GROQ_MODEL,
  provider: VERVIN_CONFIG.DEFAULT_PROVIDER,
  uiLang: "auto",
  theme: "auto", // auto | light | dark
  targetLang: "English",
  tone: "Natural",
  floatingEnabled: true,
  popupPinnedDefault: false,
  popupWideDefault: false,
  snipActionMenu: true,
  fontScale: "normal", // normal | large
  disabledDomains: [],
  plan: "free",
  billingCycle: "monthly",
  licenseKey: "",
};

let localConfigCache = null;
let localConfigLoaded = false;

export async function loadLocalConfig() {
  if (localConfigLoaded) return localConfigCache || {};
  localConfigLoaded = true;
  try {
    const url = chrome.runtime.getURL("core/local.config.json");
    const res = await fetch(url);
    if (res.ok) {
      localConfigCache = await res.json();
    }
  } catch {
    localConfigCache = {};
  }
  return localConfigCache || {};
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

export async function getState() {
  await loadLocalConfig();
  const data = await chrome.storage.local.get(["settings", "usage", "phrases", "history", "cardRect"]);
  const rawSettings = data.settings || {};
  const settings = {
    ...DEFAULT_SETTINGS,
    ...rawSettings,
    disabledDomains: Array.isArray(rawSettings.disabledDomains) ? rawSettings.disabledDomains : [],
  };
  let usage = data.usage || { date: todayKey(), count: 0, totalLatency: 0, totalAllTime: 0 };
  if (usage.date !== todayKey()) {
    usage = { ...usage, date: todayKey(), count: 0 };
    await chrome.storage.local.set({ usage });
  }
  const phrases = Array.isArray(data.phrases) ? data.phrases : [];
  const history = Array.isArray(data.history) ? data.history : [];
  const cardRect = data.cardRect || null;
  return { settings, usage, phrases, history, cardRect };
}

export function getEffectiveKeys(settings) {
  const local = localConfigCache || {};
  return {
    cerebrasKey: (settings.cerebrasApiKey || local.CEREBRAS_API_KEY || VERVIN_CONFIG.CEREBRAS_API_KEY || "").trim(),
    cerebrasModel: (settings.cerebrasModel || local.CEREBRAS_MODEL || VERVIN_CONFIG.CEREBRAS_MODEL || "inkling-2-mini").trim(),
    groqKey: (settings.groqApiKey || local.GROQ_API_KEY || VERVIN_CONFIG.GROQ_API_KEY || "").trim(),
    groqModel: (settings.groqModel || local.GROQ_MODEL || VERVIN_CONFIG.GROQ_MODEL || "qwen/qwen3-32b").trim(),
    hasLocalOverride: Boolean(local.CEREBRAS_API_KEY || local.GROQ_API_KEY),
  };
}

export function buildUsageSummary(settings, usage, phrases) {
  const plan = PLANS[settings.plan] || PLANS.free;
  const keys = getEffectiveKeys(settings);
  return {
    plan: plan.id,
    planName: plan.name,
    planBadge: plan.badge,
    usedToday: usage.count,
    dailyLimit: plan.dailyRequests,
    remainingToday: Math.max(0, plan.dailyRequests - usage.count),
    maxChars: plan.maxChars,
    maxPhrases: plan.maxPhrases,
    phrasesCount: phrases.length,
    deepExplain: plan.deepExplain,
    avgLatencyMs: usage.totalAllTime > 0 ? Math.round((usage.totalLatency || 0) / usage.totalAllTime) : 0,
    liveAI: Boolean(keys.cerebrasKey || keys.groqKey || VERVIN_CONFIG.SAAS_WORKER_URL),
    cerebrasReady: Boolean(keys.cerebrasKey),
    groqReady: Boolean(keys.groqKey),
    activeModel: keys.cerebrasModel,
  };
}

export function checkQuota(settings, usage, phrases, charCount = 0) {
  const plan = PLANS[settings.plan] || PLANS.free;
  if (usage.count >= plan.dailyRequests) {
    return {
      error: `Daily limit reached (${plan.dailyRequests}/${plan.dailyRequests} on ${plan.name}). Upgrade to Pro for 500/day.`,
      code: "LIMIT_REACHED",
      usage: buildUsageSummary(settings, usage, phrases),
    };
  }
  if (charCount > plan.maxChars) {
    return {
      error: `Selection is ${charCount} chars (limit ${plan.maxChars} on ${plan.name}). Upgrade to Pro for 4,000 chars.`,
      code: "CHAR_LIMIT_EXCEEDED",
      usage: buildUsageSummary(settings, usage, phrases),
    };
  }
  return null;
}

export async function recordUsage(usage, history, entry) {
  usage.count += 1;
  usage.totalAllTime = (usage.totalAllTime || 0) + 1;
  usage.totalLatency = (usage.totalLatency || 0) + (entry.latency_ms || 0);
  const updatedHistory = [{ id: Date.now(), ...entry, at: new Date().toISOString() }, ...history].slice(0, 30);
  await chrome.storage.local.set({ usage, history: updatedHistory });
}
