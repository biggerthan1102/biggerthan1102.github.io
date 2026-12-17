#!/usr/bin/env python3
"""从 weixin-full.json 下载稿内图到 detail-media/{kaola,lingochamp,hayo}/。"""
from __future__ import annotations

import json
import re
import ssl
import sys
from pathlib import Path
from urllib.parse import urlparse
from urllib.request import Request, urlopen

REPO = Path(__file__).resolve().parent.parent
CACHE = REPO / "assets/detail-media/.fetch-cache/weixin-full.json"
OUT_ROOT = REPO / "assets/detail-media"
PREFIX_MAP = {"kaola": "kaola", "lingo": "lingochamp", "hayo": "hayo"}


def ext_from_url(url: str) -> str:
    m = re.search(r"wx_fmt=(\w+)", url)
    if m:
        fmt = m.group(1).lower()
        if fmt == "jpeg":
            return ".jpg"
        return f".{fmt}"
    path = urlparse(url).path.lower()
    if path.endswith(".png"):
        return ".png"
    if path.endswith(".gif"):
        return ".gif"
    return ".jpg"


def download(url: str, dest: Path) -> bool:
    u = url if url.startswith("https") else url.replace("http://", "https://", 1)
    dest.parent.mkdir(parents=True, exist_ok=True)
    if dest.exists() and dest.stat().st_size > 2000:
        return True
    req = Request(u, headers={"User-Agent": "Mozilla/5.0", "Referer": "https://mp.weixin.qq.com/"})
    try:
        with urlopen(req, timeout=45, context=ssl.create_default_context()) as r:
            data = r.read()
    except OSError as e:
        print("fail", dest.name, e, file=sys.stderr)
        return False
    if len(data) < 800:
        return False
    dest.write_bytes(data)
    return True


def main() -> int:
    if not CACHE.exists():
        print("先运行 fetch-weixin-sources.py", file=sys.stderr)
        return 1
    articles = json.loads(CACHE.read_text())
    manifest: dict[str, list[str]] = {}

    for key, art in articles.items():
        prefix = key.split("-")[0]
        folder = PREFIX_MAP.get(prefix)
        if not folder or not art.get("imgs"):
            continue
        rel_paths: list[str] = []
        for i, url in enumerate(art["imgs"]):
            if "wx_fmt=gif" in url and i > 0:
                continue
            ext = ext_from_url(url)
            name = f"wx-{key.split('-', 1)[1][:8]}-{i:02d}{ext}"
            dest = OUT_ROOT / folder / name
            if download(url, dest):
                rel = f"../assets/detail-media/{folder}/{name}"
                rel_paths.append(rel)
                print("ok", name, dest.stat().st_size)
        if rel_paths:
            manifest[key] = rel_paths

    out = CACHE.parent / "weixin-media-manifest.json"
    out.write_text(json.dumps(manifest, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())