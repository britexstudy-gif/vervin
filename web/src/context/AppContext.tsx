import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { AuthSession, PlanId, PlanSpec, SavedPhrase } from "../types";
import { loadSession, saveSession } from "../lib/auth";

export const PLANS: Record<PlanId, PlanSpec> = {
  free: {
    id: "free",
    name: "Starter",
    monthly: 0,
    yearly: 0,
    dailyLimit: 30,
    charLimit: 600,
    features: [
      "30 lookups per day",
      "Up to 600 characters per selection",
      "Translate, explain, web search & photo OCR",
      "25 saved phrases",
    ],
  },
  pro: {
    id: "pro",
    name: "Pro",
    badge: "Popular",
    monthly: 4.99,
    yearly: 3.25,
    dailyLimit: 500,
    charLimit: 4000,
    license: "VERVIN-PRO-2026",
    features: [
      "500 lookups per day",
      "Up to 4,000 characters per selection",
      "Full grammar notes, 4 tone rewrites & follow-ups",
      "Unlimited photo OCR & cited web search",
      "1,000 saved phrases + CSV / Anki export",
    ],
  },
  power: {
    id: "power",
    name: "Power",
    monthly: 14.99,
    yearly: 9.99,
    dailyLimit: 3000,
    charLimit: 10000,
    license: "VERVIN-POWER-2026",
    features: [
      "3,000 lookups per day",
      "Up to 10,000 characters per selection",
      "Priority response queue",
      "10,000 saved phrases",
    ],
  },
};

interface AppContextValue {
  session: AuthSession | null;
  setSession: (s: AuthSession | null) => void;
  signOut: () => void;
  plan: PlanSpec;
  applyLicense: (key: string) => { ok: boolean; message: string };
  quotaUsed: number;
  consumeQuota: () => boolean;
  dark: boolean;
  toggleDark: () => void;
  targetLang: string;
  setTargetLang: (lang: string) => void;
  phrases: SavedPhrase[];
  addPhrase: (source: string, translation: string, lang: string) => void;
  removePhrase: (id: string) => void;
  clearPhrases: () => void;
  toast: string | null;
  notify: (msg: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [session, setSessionState] = useState<AuthSession | null>(() => loadSession());
  const [planId, setPlanId] = useState<PlanId>(() => {
    const saved = localStorage.getItem("vervin_wa_plan") as PlanId | null;
    return saved && PLANS[saved] ? saved : "free";
  });
  const [quotaUsed, setQuotaUsed] = useState<number>(() => {
    try {
      const q = JSON.parse(localStorage.getItem("vervin_wa_quota") || "{}") as { date?: string; count?: number };
      return q.date === todayKey() ? Number(q.count || 0) : 0;
    } catch {
      return 0;
    }
  });
  const [dark, setDark] = useState<boolean>(() => localStorage.getItem("vervin_wa_theme") !== "light");
  const [targetLang, setTargetLangState] = useState<string>(() => localStorage.getItem("vervin_wa_lang") || "English");
  const [phrases, setPhrases] = useState<SavedPhrase[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("vervin_wa_saved") || "[]") as SavedPhrase[];
    } catch {
      return [];
    }
  });
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    document.body.classList.toggle("dark", dark);
    localStorage.setItem("vervin_wa_theme", dark ? "dark" : "light");
  }, [dark]);

  const notify = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2200);
    return () => window.clearTimeout(t);
  }, [toast]);

  const setSession = useCallback((s: AuthSession | null) => {
    saveSession(s);
    setSessionState(s);
    if (s?.user.plan && PLANS[s.user.plan]) {
      setPlanId(s.user.plan);
      localStorage.setItem("vervin_wa_plan", s.user.plan);
    }
  }, []);

  const signOut = useCallback(() => {
    saveSession(null);
    setSessionState(null);
    notify("Signed out");
  }, [notify]);

  const plan = PLANS[planId];

  const consumeQuota = useCallback((): boolean => {
    if (quotaUsed >= plan.dailyLimit) {
      notify(`Daily limit reached (${plan.dailyLimit}/day). Upgrade in Plans.`);
      return false;
    }
    const next = quotaUsed + 1;
    setQuotaUsed(next);
    localStorage.setItem("vervin_wa_quota", JSON.stringify({ date: todayKey(), count: next }));
    return true;
  }, [quotaUsed, plan.dailyLimit, notify]);

  const applyLicense = useCallback((rawKey: string) => {
    const key = rawKey.trim().toUpperCase();
    if (key.startsWith("VERVIN-PRO")) {
      setPlanId("pro");
      localStorage.setItem("vervin_wa_plan", "pro");
      return { ok: true, message: "Pro plan activated (500 lookups/day)." };
    }
    if (key.startsWith("VERVIN-POWER")) {
      setPlanId("power");
      localStorage.setItem("vervin_wa_plan", "power");
      return { ok: true, message: "Power plan activated (3,000 lookups/day)." };
    }
    return { ok: false, message: "Invalid key. Try VERVIN-PRO-2026 or VERVIN-POWER-2026." };
  }, []);

  const setTargetLang = useCallback((lang: string) => {
    setTargetLangState(lang);
    localStorage.setItem("vervin_wa_lang", lang);
  }, []);

  const addPhrase = useCallback(
    (source: string, translation: string, lang: string) => {
      if (!translation.trim()) return;
      const entry: SavedPhrase = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        source,
        translation,
        lang,
        date: new Date().toLocaleDateString(),
      };
      setPhrases((prev) => {
        const next = [entry, ...prev].slice(0, 500);
        localStorage.setItem("vervin_wa_saved", JSON.stringify(next));
        return next;
      });
      notify("Saved to Phrasebook");
    },
    [notify]
  );

  const removePhrase = useCallback((id: string) => {
    setPhrases((prev) => {
      const next = prev.filter((p) => p.id !== id);
      localStorage.setItem("vervin_wa_saved", JSON.stringify(next));
      return next;
    });
  }, []);

  const clearPhrases = useCallback(() => {
    setPhrases([]);
    localStorage.removeItem("vervin_wa_saved");
    notify("Phrasebook cleared");
  }, [notify]);

  const toggleDark = useCallback(() => setDark((d) => !d), []);

  const value = useMemo<AppContextValue>(
    () => ({
      session,
      setSession,
      signOut,
      plan,
      applyLicense,
      quotaUsed,
      consumeQuota,
      dark,
      toggleDark,
      targetLang,
      setTargetLang,
      phrases,
      addPhrase,
      removePhrase,
      clearPhrases,
      toast,
      notify,
    }),
    [
      session,
      setSession,
      signOut,
      plan,
      applyLicense,
      quotaUsed,
      consumeQuota,
      dark,
      toggleDark,
      targetLang,
      setTargetLang,
      phrases,
      addPhrase,
      removePhrase,
      clearPhrases,
      toast,
      notify,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
