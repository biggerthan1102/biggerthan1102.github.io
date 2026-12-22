#!/usr/bin/env python3
"""按 repo 内取材清单与 Cookie 拉取微信公众号正文。

取材清单与 Cookie 都是本站自有的数据来源，随 repo 存放：
  - 取材清单：默认 sources/weixin-sources.md，可用 --sources 或 WEIXIN_SOURCES 覆盖。
  - Cookie：默认 sources/.private/mp.weixin.qq.com_cookies.json（已 gitignore），
    可用 --cookie 或 WEIXIN_COOKIE_FILE 覆盖。
抓取结果写入 assets/media/.fetch-cache/weixin-full.json（已 gitignore）。
"""
from __future__ import annotations

import argparse
import json
import os
import re
import ssl
import sys
from pathlib import Path
from urllib.request import Request, urlopen

REPO = Path(__file__).resolve().parent.parent
SOURCES_DIR = REPO / "sources"
OUT = REPO / "assets/media/.fetch-cache"

DEFAULT_SOURCES = SOURCES_DIR / "weixin-sources.md"
DEFAULT_COOKIE = SOURCES_DIR / ".private/mp.weixin.qq.com_cookies.json"


def resolve(cli_value, env_key: str, default: Path) -> Path:
    """CLI 参数 > 环境变量 > repo 内默认路径。"""
    raw = cli_value or os.environ.get(env_key)
    return Path(raw).expanduser() if raw else default


def cookie_header(cookie_file: Path) -> str:
    items = json.loads(cookie_file.read_text())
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


def fetch_html(url: str, cookie: str) -> str:
    req = Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
            "Cookie": cookie,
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
    ap = argparse.ArgumentParser(description="按 repo 内取材清单与 Cookie 拉公众号正文")
    ap.add_argument("--sources", help="取材清单（默认 sources/weixin-sources.md；可环境变量 WEIXIN_SOURCES）")
    ap.add_argument("--cookie", help="Cookie JSON（默认 sources/.private/…；可环境变量 WEIXIN_COOKIE_FILE）")
    args = ap.parse_args()

    sources = resolve(args.sources, "WEIXIN_SOURCES", DEFAULT_SOURCES)
    cookie_file = resolve(args.cookie, "WEIXIN_COOKIE_FILE", DEFAULT_COOKIE)

    if not cookie_file.exists():
        print(f"缺少 Cookie 文件：{cookie_file}；放入 sources/.private/ 或用 --cookie 指定", file=sys.stderr)
        return 1
    if not sources.exists():
        print(f"缺少取材清单：{sources}；用 --sources 或 WEIXIN_SOURCES 指定", file=sys.stderr)
        return 1

    pairs = parse_sections(sources.read_text())
    if not pairs:
        print(f"取材清单里没解析到条目：{sources}", file=sys.stderr)
        return 1

    cookie = cookie_header(cookie_file)
    OUT.mkdir(parents=True, exist_ok=True)
    results = {}
    for sec, url in pairs:
        sn = re.search(r"sn=([a-f0-9]+)", url)
        key = f"{sec}-{sn.group(1)[:8]}" if sn else url[-12:]
        art = parse_article(fetch_html(url, cookie))
        results[key] = art
        print(key, art["ok"], art["title"][:50], len(art["body"]))
    (OUT / "weixin-full.json").write_text(json.dumps(results, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
