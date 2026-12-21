// Layer 1: Core Configuration — Vervin
export const VERVIN_CONFIG = {
  // Paste your key in Extension Popup -> Settings (or extension/core/local.config.json for local builds)
  CEREBRAS_API_KEY: "",
  CEREBRAS_MODEL: "inkling-2-mini",
  CEREBRAS_FALLBACK_MODELS: [
    "inkling-2-mini",
    "inkling-2-small",
    "qwen-3.8-27b",
    "qwen-3-32b",
    "gpt-oss-120b",
  ],

  GROQ_API_KEY: "",
  GROQ_MODEL: "qwen/qwen3-32b",

  DEFAULT_PROVIDER: "auto",
  REQUEST_TIMEOUT_MS: 22000,
  SAAS_WORKER_URL: "",

  STRIPE_LINKS: {
    pro_monthly: "",
    pro_yearly: "",
    power_monthly: "",
    power_yearly: "",
  },

  DEMO_LICENSE_KEYS: {
    "VERVIN-PRO-2026": "pro",
    "VERVIN-POWER-2026": "power",
  },
};

export const PLANS = {
  free: {
    id: "free",
    name: "Starter",
    badge: "Free",
    priceMonthly: 0,
    priceYearly: 0,
    dailyRequests: 30,
    maxChars: 600,
    maxPhrases: 25,
    deepExplain: false,
    features: [
      "30 requests per day",
      "Up to 600 characters per selection",
      "Translate, explain, web search & photo snip",
      "25 saved items",
    ],
  },
  pro: {
    id: "pro",
    name: "Pro",
    badge: "Pro",
    priceMonthly: 4.99,
    priceYearly: 3.25,
    dailyRequests: 500,
    maxChars: 4000,
    maxPhrases: 1000,
    deepExplain: true,
    features: [
      "500 lookups per day",
      "Up to 4,000 characters per selection",
      "Full grammar notes, 3 tone rewrites & follow-ups",
      "Unlimited photo snipping & cited web search",
      "1,000 saved phrases + CSV / Anki export",
    ],
  },
  power: {
    id: "power",
    name: "Power",
    badge: "Power",
    priceMonthly: 14.99,
    priceYearly: 9.99,
    dailyRequests: 3000,
    maxChars: 10000,
    maxPhrases: 10000,
    deepExplain: true,
    features: [
      "3,000 lookups per day",
      "Up to 10,000 characters per selection",
      "Priority response queue",
      "10,000 saved phrases",
    ],
  },
};

export const LANGUAGES = [
  "English",
  "Russian",
  "Uzbek",
  "Spanish",
  "French",
  "German",
  "Japanese",
  "Korean",
  "Chinese",
  "Arabic",
  "Portuguese",
  "Italian",
  "Turkish",
  "Hindi",
];

export const TONES = ["Natural", "Concise", "Formal", "Casual"];
