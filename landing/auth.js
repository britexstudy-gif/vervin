(() => {
  const SESSION_KEY = "vervin_auth_session";
  const LOCAL_USERS_KEY = "vervin_local_users_v1";

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));
  const enc = new TextEncoder();

  let mode = new URLSearchParams(location.search).get("mode") === "signup" ? "signup" : "login";

  function getWorkerUrl() {
    return (window.VERVIN_LOCAL_CONFIG?.SAAS_WORKER_URL || "").trim().replace(/\/$/, "");
  }

  function showError(msg) {
    const el = $("#authError");
    if (!msg) { el.classList.add("hidden"); return; }
    el.textContent = msg;
    el.classList.remove("hidden");
  }

  function syncModeUI() {
    const isSignup = mode === "signup";
    $$("#authModeTabs .seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.authMode === mode));
    $("#nameField").classList.toggle("hidden", !isSignup);
    $("#pwdMeterWrap").classList.toggle("hidden", !isSignup);
    $("#authHeading").textContent = isSignup ? "Create your Vervin account" : "Welcome back";
    $("#authSub").textContent = isSignup
      ? "Start with 30 free daily lookups across Web & Chrome."
      : "Sign in to sync your phrasebook and plan across Web & Chrome.";
    $("#authSubmitBtn").textContent = isSignup ? "Create account" : "Sign in";
    $("#authPassword").setAttribute("autocomplete", isSignup ? "new-password" : "current-password");
    showError("");
  }

  function scorePassword(pwd) {
    let score = 0;
    if (pwd.length >= 8) score += 1;
    if (pwd.length >= 12) score += 1;
    if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score += 1;
    if (/\d/.test(pwd) || /[^A-Za-z0-9]/.test(pwd)) score += 1;
    return score;
  }

  $("#authPassword").addEventListener("input", () => {
    const pwd = $("#authPassword").value;
    const score = scorePassword(pwd);
    const labels = ["Minimum 8 chars", "Weak", "Fair", "Good", "Strong"];
    const widths = ["10%", "30%", "55%", "80%", "100%"];
    $("#pwdFill").style.width = widths[score];
    $("#pwdLabel").textContent = labels[score];
  });

  $("#togglePwdBtn").addEventListener("click", () => {
    const inp = $("#authPassword");
    const isPwd = inp.type === "password";
    inp.type = isPwd ? "text" : "password";
    $("#togglePwdBtn").textContent = isPwd ? "Hide" : "Show";
  });

  $$("#authModeTabs .seg-btn").forEach((b) => {
    b.addEventListener("click", () => {
      mode = b.dataset.authMode;
      syncModeUI();
    });
  });

  /* Browser Web Crypto PBKDF2-SHA256 for local/offline mode when Worker is not yet deployed */
  async function hashLocalPassword(password, saltHex = null) {
    const salt = saltHex
      ? new Uint8Array(saltHex.match(/.{2}/g).map((h) => parseInt(h, 16)))
      : crypto.getRandomValues(new Uint8Array(16));
    const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: 100000, hash: "SHA-256" }, key, 256);
    const toHex = (u8) => Array.from(u8).map((b) => b.toString(16).padStart(2, "0")).join("");
    return `${toHex(salt)}.${toHex(new Uint8Array(bits))}`;
  }

  function loadLocalUsers() {
    try { return JSON.parse(localStorage.getItem(LOCAL_USERS_KEY) || "{}"); } catch { return {}; }
  }

  async function submitAuth(e) {
    e.preventDefault();
    showError("");

    const email = $("#authEmail").value.trim().toLowerCase();
    const password = $("#authPassword").value;
    const name = ($("#authName").value.trim() || email.split("@")[0]).slice(0, 60);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      showError("Please enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      showError("Password must be at least 8 characters.");
      return;
    }

    const btn = $("#authSubmitBtn");
    btn.disabled = true;
    btn.textContent = mode === "signup" ? "Creating account..." : "Signing in...";

    try {
      const worker = getWorkerUrl();
      if (worker) {
        const res = await fetch(`${worker}/api/auth/${mode}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password, name }),
        });
        const data = await res.json();
        if (!res.ok) {
          showError(data.error || "Authentication failed.");
          return;
        }
        localStorage.setItem(SESSION_KEY, JSON.stringify({
          token: data.token,
          user: data.user,
          mode: "cloud",
        }));
        location.href = "/app";
        return;
      }

      // Local Web Crypto Auth Mode (works immediately on static Vercel / localhost)
      const users = loadLocalUsers();
      if (mode === "signup") {
        if (users[email]) {
          showError("An account with this email already exists. Try signing in.");
          return;
        }
        const hash = await hashLocalPassword(password);
        users[email] = { email, name, plan: localStorage.getItem("vervin_wa_plan") || "free", hash, createdAt: Date.now() };
        localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
      } else {
        const rec = users[email];
        if (!rec) {
          showError("No account found for this email. Switch to Create account.");
          return;
        }
        const [saltHex] = rec.hash.split(".");
        const check = await hashLocalPassword(password, saltHex);
        if (check !== rec.hash) {
          showError("Incorrect password.");
          return;
        }
      }

      const rec = users[email];
      const sessionToken = `vv_local_${btoa(email).replace(/=+$/, "")}_${Date.now().toString(36)}`;
      localStorage.setItem(SESSION_KEY, JSON.stringify({
        token: sessionToken,
        user: { email: rec.email, name: rec.name, plan: rec.plan || "free" },
        mode: "local",
      }));
      location.href = "/app";
    } catch (err) {
      showError(err?.message || "Could not complete authentication.");
    } finally {
      btn.disabled = false;
      syncModeUI();
    }
  }

  if (localStorage.getItem("vervin_wa_theme") === "dark") {
    document.body.classList.add("dark");
  }

  $("#authForm").addEventListener("submit", submitAuth);
  syncModeUI();
})();
