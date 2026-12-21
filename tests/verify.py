#!/usr/bin/env python3
"""Automated integrity, i18n parity, asset, and secret-safety tests for Vervin."""

import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
EXT = ROOT / "extension"
LANDING = ROOT / "landing"
WORKER = ROOT / "worker"


def test_manifest_and_assets():
    manifest_path = EXT / "manifest.json"
    m = json.loads(manifest_path.read_text(encoding="utf-8"))
    assert m["manifest_version"] == 3, "Manifest must be V3"
    assert m["background"].get("type") == "module", "Background worker must be ES module"

    refs = (
        list(m["icons"].values())
        + [m["background"]["service_worker"], m["action"]["default_popup"]]
        + m["content_scripts"][0]["js"]
    )
    for rel in refs:
        p = EXT / rel
        assert p.exists(), f"Missing manifest reference: {rel}"

    for sz, rel in m["icons"].items():
        raw = (EXT / rel).read_bytes()
        assert raw[:8] == b"\x89PNG\r\n\x1a\n", f"Invalid PNG header for icon {sz}"

    assert "vervin-explain-selection" in m["commands"]
    assert "vervin-snip-photo" in m["commands"]
    assert "tabs" not in m["permissions"], "Avoid broad 'tabs' permission for faster Chrome Web Store review"
    assert (ROOT / "vercel.json").exists(), "Missing vercel.json"
    assert (LANDING / "privacy.html").exists(), "Missing landing/privacy.html for Chrome Web Store"
    assert (LANDING / "terms.html").exists(), "Missing landing/terms.html"
    print(f"PASS manifest, permissions & Vercel/legal assets (v{m['version']})")


def test_classic_and_module_scripts():
    m = json.loads((EXT / "manifest.json").read_text(encoding="utf-8"))
    for rel in m["content_scripts"][0]["js"]:
        src = (EXT / rel).read_text(encoding="utf-8")
        assert not re.search(r"^\s*(import|export)\s", src, re.M), f"Illegal ES syntax in classic script: {rel}"

    for js in list(EXT.rglob("*.js")) + list(WORKER.rglob("*.js")):
        src = js.read_text(encoding="utf-8")
        for imp in re.findall(r"""from\s+["'](\.[^"']+)["']""", src):
            target = (js.parent / imp).resolve()
            assert target.exists(), f"Broken relative import in {js.relative_to(ROOT)}: {imp}"

    for html_path in [EXT / "popup.html", LANDING / "index.html", LANDING / "app.html", LANDING / "auth.html", LANDING / "privacy.html", LANDING / "terms.html"]:
        html = html_path.read_text(encoding="utf-8")
        for ref in re.findall(r"""(?:src|href)=["']([^"'#http][^"']*)["']""", html):
            if ref in {"local.config.js", "/", "/app", "/auth", "/#install", "/privacy", "/terms"}:
                continue  # optional local override or Vercel cleanUrl route
            assert (html_path.parent / ref).exists(), f"Missing HTML ref in {html_path.relative_to(ROOT)}: {ref}"

    print("PASS classic scripts, ES imports & HTML asset links")


def test_i18n_parity():
    locales_src = (EXT / "core/locales.js").read_text(encoding="utf-8")

    # Parse per-language key blocks
    lang_blocks = {}
    langs = ["en", "ru", "uz", "es", "fr", "de", "ja", "ar"]
    for idx, code in enumerate(langs):
        start_m = re.search(rf"\b{code}:\s*\{{", locales_src)
        assert start_m, f"Missing locale block: {code}"
        start = start_m.end()
        if idx + 1 < len(langs):
            end_m = re.search(rf"\b{langs[idx + 1]}:\s*\{{", locales_src[start:])
            end = start + end_m.start()
        else:
            end = locales_src.find("function detectDefaultUiLang", start)
        block = locales_src[start:end]
        lang_blocks[code] = set(re.findall(r"^\s*([a-z0-9_]+):", block, re.M))

    used_keys = set()
    for p in [EXT / "popup.html", EXT / "content.js"]:
        used_keys.update(re.findall(r'data-i18n="([^"]+)"', p.read_text(encoding="utf-8")))
    for p in [EXT / "content.js", EXT / "popup.js"]:
        used_keys.update(re.findall(r"""\bt\(\s*["']([a-z0-9_]+)["']""", p.read_text(encoding="utf-8")))

    for code, keys in lang_blocks.items():
        missing = sorted(used_keys - keys)
        assert not missing, f"Locale '{code}' missing keys: {missing}"

    print(f"PASS i18n parity ({len(used_keys)} keys verified across {len(langs)} languages)")


def test_no_leaked_secrets():
    secret_re = re.compile(r"(csk-[A-Za-z0-9]{12,}|gsk_[A-Za-z0-9]{12,}|sk_live_[A-Za-z0-9]{12,})")
    local_only = {"local.config.json", "local.config.js"}
    checked = 0
    for folder in [EXT, LANDING, WORKER]:
        for p in folder.rglob("*"):
            if p.name in local_only:
                continue
            if p.is_file() and p.suffix in {".js", ".html", ".css", ".json", ".toml", ".md"}:
                text = p.read_text(encoding="utf-8")
                assert not secret_re.search(text), f"Potential secret found in {p.relative_to(ROOT)}"
                checked += 1
    gitignore = (ROOT / ".gitignore").read_text(encoding="utf-8")
    assert "extension/core/local.config.json" in gitignore, "local.config.json must be gitignored"
    assert "landing/local.config.js" in gitignore, "landing/local.config.js must be gitignored"
    print(f"PASS secret scan ({checked} public source files clean, local configs gitignored)")


def test_consumer_ui_clean():
    # Ensure user-facing UI never exposes raw developer API key inputs or model jargon
    forbidden = ["Cerebras API key", "Groq fallback key", "inkling-2-mini", "qwen-3.8"]
    for p in [EXT / "popup.html", LANDING / "index.html", LANDING / "app.html", LANDING / "auth.html"]:
        text = p.read_text(encoding="utf-8")
        for term in forbidden:
            assert term.lower() not in text.lower(), f"Developer jargon '{term}' leaked into {p.relative_to(ROOT)}"
    print("PASS consumer UI check (zero API key views or raw model jargon)")


def test_security_hardening():
    m = json.loads((EXT / "manifest.json").read_text(encoding="utf-8"))
    csp = m.get("content_security_policy", {}).get("extension_pages", "")
    assert "script-src 'self'" in csp and "object-src 'none'" in csp, "Extension CSP must enforce script-src 'self' and object-src 'none'"

    bg = (EXT / "background.js").read_text(encoding="utf-8")
    assert "sender.id !== chrome.runtime.id" in bg, "background.js must verify sender.id"
    assert "SAFE_SETTINGS_KEYS" in bg, "background.js must allowlist saved settings keys"

    worker = (WORKER / "index.js").read_text(encoding="utf-8")
    assert "PBKDF2" in worker and "HMAC" in worker, "worker/index.js must use PBKDF2 + HMAC JWT auth"

    vercel = json.loads((ROOT / "vercel.json").read_text(encoding="utf-8"))
    hdrs = {h["key"]: h["value"] for h in vercel["headers"][0]["headers"]}
    assert "Content-Security-Policy" in hdrs and "Strict-Transport-Security" in hdrs, "vercel.json must set CSP & HSTS"

    for p in list(EXT.rglob("*.js")) + list(LANDING.rglob("*.js")):
        if p.name == "local.config.js":
            continue
        src = p.read_text(encoding="utf-8")
        assert not re.search(r"\b(?:eval|Function)\s*\(", src), f"Unsafe dynamic code execution in {p.relative_to(ROOT)}"

    print("PASS security hardening (extension CSP, sender verify, PBKDF2/JWT auth, Vercel CSP/HSTS)")


def main():
    test_manifest_and_assets()
    test_classic_and_module_scripts()
    test_i18n_parity()
    test_no_leaked_secrets()
    test_consumer_ui_clean()
    test_security_hardening()
    print("ALL TESTS PASSED")


if __name__ == "__main__":
    try:
        main()
    except AssertionError as exc:
        print(f"FAIL: {exc}", file=sys.stderr)
        sys.exit(1)
