import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { AuthSession, PlanId, PlanSpec, SavedPhrase } from "../types";
import { restoreSession, revokeSession, saveSession } from "../lib/auth";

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
  authReady: boolean;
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
  const [session, setSessionState] = useState<AuthSession | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [planId, setPlanId] = useState<PlanId>("free");
  const [quotaUsed, setQuotaUsed] = useState<number>(() => {
    try {
      const q = JSON.parse(localStorage.getItem("vervin_wa_quota") || "{}") as { date?: string; count?: number };
      return q.date === todayKey() ? Number(q.count || 0) : 0;
    } catch {
      return 0;
    }
  });
  const [dark, setDark] = useState<boolean>(() => localStorage.getItem("vervin_wa_theme") === "dark");
  const [targetLang, setTargetLangState] = useState<string>(() => localStorage.getItem("vervin_wa_lang") || "English");
  const [phrases, setPhrases] = useState<SavedPhrase[]>([]);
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
    setPlanId(s?.user.plan && PLANS[s.user.plan] ? s.user.plan : "free");
    setPhrases([]);
    setQuotaUsed(0);
    if (s) {
      try {
        setPhrases(JSON.parse(localStorage.getItem("vervin_wa_saved:" + s.user.email) || "[]"));
      } catch { /* ignore invalid local data */ }
    }
  }, []);

  useEffect(() => {
    let active = true;
    restoreSession().then((s) => {
      if (active) { setSession(s); setAuthReady(true); }
    });
    return () => { active = false; };
  }, [setSession]);

  const signOut = useCallback(() => {
    const previous = session;
    setSession(null);
    notify("Signed out");
    if (previous) void revokeSession(previous).then(ok => {
      if (!ok) notify("Signed out on this device; server logout could not be confirmed.");
    });
  }, [notify, session, setSession]);

  const plan = PLANS[planId];

  const consumeQuota = useCallback((): boolean => {
    notify("AI features are not enabled during the authentication beta.");
    return false;
  }, [notify]);

  const applyLicense = useCallback((_rawKey: string) => {
    return { ok: false, message: "Paid plans are not available during the authentication beta." };
  }, []);

  const setTargetLang = useCallback((lang: string) => {
    setTargetLangState(lang);
    localStorage.setItem("vervin_wa_lang", lang);
  }, []);

  const addPhrase = useCallback(
    (source: string, translation: string, lang: string) => {
      if (!translation.trim() || !session) return;
      const entry: SavedPhrase = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        source,
        translation,
        lang,
        date: new Date().toLocaleDateString(),
      };
      setPhrases((prev) => {
        const next = [entry, ...prev].slice(0, 500);
        if (session) localStorage.setItem("vervin_wa_saved:" + session.user.email, JSON.stringify(next));
        return next;
      });
      notify("Saved to Phrasebook");
    },
    [notify, session]
  );

  const removePhrase = useCallback((id: string) => {
    setPhrases((prev) => {
      const next = prev.filter((p) => p.id !== id);
      if (session) localStorage.setItem("vervin_wa_saved:" + session.user.email, JSON.stringify(next));
      return next;
    });
  }, [session]);

  const clearPhrases = useCallback(() => {
    setPhrases([]);
    if (session) localStorage.removeItem("vervin_wa_saved:" + session.user.email);
    notify("Phrasebook cleared");
  }, [notify, session]);

  const toggleDark = useCallback(() => setDark((d) => !d), []);

  const value = useMemo<AppContextValue>(
    () => ({
      session,
      authReady,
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
      authReady,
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
