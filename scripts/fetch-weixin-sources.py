#!/usr/bin/env python3
"""按 temp-ref 全文 URL + chrome-cookie-export 拉公众号正文。勿提交 .fetch-cache。"""
from __future__ import annotations

import json
import re
import ssl
import sys
from pathlib import Path
from urllib.request import Request, urlopen

REPO = Path(__file__).resolve().parent.parent
WORK = REPO.parent  # …/projects
TEMP_REF = WORK / "lx_my_work/studio-projects/temp-ref.md"
COOKIE_FILE = WORK / "lx_my_work/skills/public/chrome-cookie-export/cookies/export/mp.weixin.qq.com_cookies.json"
OUT = REPO / "assets/detail-media/.fetch-cache"


def cookie_header() -> str:
    items = json.loads(COOKIE_FILE.read_text())
    return "; ".join(f"{c['name']}={c['value']}" for c in items if "qq.com" in c.get("domain", ""))


def parse_sections(text: str) -> list[tuple[str, str]]:
    sec = None
    pairs: list[tuple[str, str]] = []
    for line in text.splitlines():
        if line.startswith("下面是"):
            if "考拉" in line:
                sec = "kaola"
            elif "lingochamp" in line.lower():
                sec = "lingo"
            elif "hayo" in line.lower():
                sec = "hayo"
            else:
                sec = None
        if line.startswith("https://mp.weixin.qq.com") and sec:
            pairs.append((sec, line.strip()))
    return pairs


def fetch_html(url: str) -> str:
    req = Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
            "Cookie": cookie_header(),
        },
    )
    with urlopen(req, timeout=35, context=ssl.create_default_context()) as r:
        return r.read().decode("utf-8", errors="replace")


def parse_article(html: str) -> dict:
    title = ""
    m = re.search(r'property="og:title" content="([^"]*)"', html)
    if m:
        title = m.group(1)
    body = ""
    m = re.search(r'id="js_content"[^>]*>(.*?)</div>\s*<script', html, re.S)
    if m:
        chunk = m.group(1)
        chunk = re.sub(r"<br\s*/?>", "\n", chunk, flags=re.I)
        chunk = re.sub(r"</p>", "\n", chunk, flags=re.I)
        body = re.sub(r"<[^>]+>", "", chunk).strip()
    imgs = re.findall(r'data-src="(https?://mmbiz\.qpic\.cn[^"]+)"', html)
    return {"title": title, "body": body, "imgs": imgs, "ok": len(body) > 100}


def main() -> int:
    if not COOKIE_FILE.exists():
        print("先运行 chrome-cookie-export：mp.weixin.qq.com", file=sys.stderr)
        return 1
    if not TEMP_REF.exists():
        print("缺少 temp-ref.md", file=sys.stderr)
        return 1
    pairs = parse_sections(TEMP_REF.read_text())
    OUT.mkdir(parents=True, exist_ok=True)
    results = {}
    for sec, url in pairs:
        sn = re.search(r"sn=([a-f0-9]+)", url)
        key = f"{sec}-{sn.group(1)[:8]}" if sn else url[-12:]
        art = parse_article(fetch_html(url))
        results[key] = art
        print(key, art["ok"], art["title"][:50], len(art["body"]))
    (OUT / "weixin-full.json").write_text(json.dumps(results, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())