#!/usr/bin/env python3
"""Build a clean, secret-free ZIP ready for Chrome Web Store upload."""

import pathlib
import re
import sys
import zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
EXT = ROOT / "extension"
OUT = ROOT / "vervin-chrome-web-store.zip"

EXCLUDED_NAMES = {
    "local.config.json",
    "local.config.example.json",
    ".DS_Store",
}
SECRET_RE = re.compile(r"(csk-[A-Za-z0-9]{12,}|gsk_[A-Za-z0-9]{12,}|sk_live_[A-Za-z0-9]{12,})")


def main():
    count = 0
    with zipfile.ZipFile(OUT, "w", zipfile.ZIP_DEFLATED) as zf:
        for p in sorted(EXT.rglob("*")):
            if not p.is_file():
                continue
            if p.name.startswith(".") or p.name in EXCLUDED_NAMES:
                continue
            if p.suffix in {".js", ".json", ".html", ".css"}:
                text = p.read_text(encoding="utf-8")
                if SECRET_RE.search(text):
                    print(f"ABORT: Secret detected in {p.relative_to(ROOT)}", file=sys.stderr)
                    sys.exit(1)
            zf.write(p, p.relative_to(EXT))
            count += 1

    print(f"Built {OUT.name} ({count} files, {OUT.stat().st_size} bytes) — clean for Chrome Web Store upload.")


if __name__ == "__main__":
    main()
