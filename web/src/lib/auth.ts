import type { AuthSession, PlanId } from "../types";

const SESSION_KEY = "vervin_auth_session";
const LOCAL_USERS_KEY = "vervin_local_users_v1";
const enc = new TextEncoder();

interface StoredLocalUser {
  email: string;
  name: string;
  plan: PlanId;
  hash: string;
  createdAt: number;
}

function getWorkerUrl(): string {
  return String(import.meta.env.VITE_WORKER_URL || "").trim().replace(/\/$/, "");
}

export function loadSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as AuthSession) : null;
  } catch {
    return null;
  }
}

export function saveSession(session: AuthSession | null): void {
  if (!session) localStorage.removeItem(SESSION_KEY);
  else localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

async function hashLocalPassword(password: string, saltHex?: string): Promise<string> {
  const salt = saltHex
    ? new Uint8Array((saltHex.match(/.{2}/g) || []).map((h) => parseInt(h, 16)))
    : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: 100000, hash: "SHA-256" }, key, 256);
  const toHex = (u8: Uint8Array) => Array.from(u8).map((b) => b.toString(16).padStart(2, "0")).join("");
  return `${toHex(salt)}.${toHex(new Uint8Array(bits))}`;
}

function loadLocalUsers(): Record<string, StoredLocalUser> {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_USERS_KEY) || "{}") as Record<string, StoredLocalUser>;
  } catch {
    return {};
  }
}

export async function authenticate(
  mode: "login" | "signup",
  emailInput: string,
  password: string,
  nameInput?: string
): Promise<AuthSession> {
  const email = emailInput.trim().toLowerCase();
  const name = (nameInput?.trim() || email.split("@")[0]).slice(0, 60);

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    throw new Error("Please enter a valid email address.");
  }
  if (password.length < 8) {
    throw new Error("Password must be at least 8 characters.");
  }

  const worker = getWorkerUrl();
  if (worker) {
    const res = await fetch(`${worker}/api/auth/${mode}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, name }),
    });
    const data = (await res.json()) as { token?: string; user?: AuthSession["user"]; error?: string };
    if (!res.ok || !data.token || !data.user) {
      throw new Error(data.error || "Authentication failed.");
    }
    const session: AuthSession = { token: data.token, user: data.user, mode: "cloud" };
    saveSession(session);
    return session;
  }

  const users = loadLocalUsers();
  if (mode === "signup") {
    if (users[email]) {
      throw new Error("An account with this email already exists. Try signing in.");
    }
    const hash = await hashLocalPassword(password);
    users[email] = { email, name, plan: "free", hash, createdAt: Date.now() };
    localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
  } else {
    const rec = users[email];
    if (!rec) throw new Error("No account found for this email. Switch to Create account.");
    const [saltHex] = rec.hash.split(".");
    const derived = await hashLocalPassword(password, saltHex);
    if (derived !== rec.hash) throw new Error("Incorrect password.");
  }

  const rec = users[email];
  const session: AuthSession = {
    token: `vv_local_${btoa(email).replace(/=+$/, "")}_${Date.now().toString(36)}`,
    user: { email: rec.email, name: rec.name, plan: rec.plan },
    mode: "local",
  };
  saveSession(session);
  return session;
}
