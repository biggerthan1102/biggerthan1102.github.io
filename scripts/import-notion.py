#!/usr/bin/env python3
"""把一个公开 Notion 页面导入为站内的同源详情页（正文 + 图片 + 数据 JSON）。

原理：Notion 跨域 iframe 无法被父页面读取高度，所以把正文抓下来存本站，
用 detail-renderer.js 同源渲染，页面随内容自然增高。

用法：
    python3 scripts/import-notion.py <notion-url> <slug> [options]

示例：
    python3 scripts/import-notion.py \\
      'https://forested-stitch-258.notion.site/Memory-Graph-ce7fd03aedd741738006eec76273ccf2?pvs=73' \\
      memory-graph --kind more --title 'Instruments 内存排查'

可选参数：
    --kind more|featured   详情页分类，默认 more
    --title 标题           覆盖 Notion 页面标题
    --summary 摘要         封面下方摘要，默认取正文首段
    --tags a,b,c           标签，逗号分隔
    --cover 路径            封面图路径（相对 assets/media/），默认沿用首页卡片旧封面
    --force                覆盖已存在的 JSON / 图片

依赖：仅 Python 标准库。
入口：详情页由站点根 detail.html?id=<kind>/<slug> 渲染（detail-chrome.js + detail-renderer.js）。
"""
from __future__ import annotations

import argparse
import html as html_mod
import json
import re
import ssl
import sys
import urllib.parse
import urllib.request
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
CHUNK_API = "https://www.notion.so/api/v3/loadPageChunk"
IMAGE_PROXY = "https://www.notion.so/image/"
UA = "Mozilla/5.0"


# ---------- 网络 ----------

def post_json(url: str, payload: dict) -> dict:
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        url, data=data,
        headers={"Content-Type": "application/json", "User-Agent": UA},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=45, context=ssl.create_default_context()) as r:
        return json.loads(r.read())


def get_bytes(url: str) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=45, context=ssl.create_default_context()) as r:
        return r.read()


# ---------- 解析 Notion ----------

PAGE_ID_RE = re.compile(r"([0-9a-f]{8})([0-9a-f]{4})([0-9a-f]{4})([0-9a-f]{4})([0-9a-f]{12})", re.I)


def normalize_page_id(url_or_id: str) -> str:
    m = PAGE_ID_RE.search(url_or_id.replace("-", ""))
    if not m:
        raise ValueError(f"未能从输入中识别 32 位 Notion 页面 ID：{url_or_id}")
    return "-".join(m.groups())


def fetch_record_map(page_id: str) -> dict:
    resp = post_json(CHUNK_API, {
        "pageId": page_id, "limit": 100,
        "cursor": {"stack": []}, "chunkNumber": 0, "verticalColumns": False,
    })
    return resp.get("recordMap", {})


def title_of(block_val: dict) -> str:
    parts = ((block_val.get("properties") or {}).get("title")) or []
    return "".join(p[0] for p in parts if isinstance(p, list) and p)


def flatten_rich(parts) -> tuple[str, dict]:
    """把 Notion 富文本转成 (纯文本, flags)。flags: bold/italic/code/strike。"""
    flags = {"bold": False, "italic": False, "code": False, "strike": False}
    plain = []
    for p in parts or []:
        if not isinstance(p, list) or not p:
            continue
        text = str(p[0]) if p[0] is not None else ""
        plain.append(text)
        ann = p[1] if len(p) > 1 and isinstance(p[1], list) else []
        # annotations 形如 [["b"], ["i"]] 或 [["b","i"]]
        flat = [x for group in ann for x in (group if isinstance(group, list) else [group])]
        for k, v in (("b", "bold"), ("i", "italic"), ("c", "code"), ("s", "strike")):
            if k in flat:
                flags[v] = True
    return "".join(plain), flags


def _segment_flags(p) -> dict:
    """单个富文本片段的 annotations。"""
    flags = {"bold": False, "italic": False, "code": False, "strike": False}
    ann = p[1] if len(p) > 1 and isinstance(p[1], list) else []
    flat = [x for group in ann for x in (group if isinstance(group, list) else [group])]
    for k, v in (("b", "bold"), ("i", "italic"), ("c", "code"), ("s", "strike")):
        if k in flat:
            flags[v] = True
    return flags


def inline_html(parts) -> str:
    """逐片段套 HTML，避免一个片段的 code/bold 串到整段。"""
    pieces = []
    for p in parts or []:
        if not isinstance(p, list) or not p:
            continue
        text = str(p[0]) if p[0] is not None else ""
        if not text:
            continue
        out = html_mod.escape(text)
        fl = _segment_flags(p)
        if fl["bold"]:
            out = f"<strong>{out}</strong>"
        if fl["italic"]:
            out = f"<em>{out}</em>"
        if fl["strike"]:
            out = f"<s>{out}</s>"
        if fl["code"]:
            out = f"<code>{out}</code>"
        pieces.append(out)
    return "".join(pieces)


def walk_blocks(page_id: str, record: dict):
    """按页面 content 顺序递归产出 (block_id, block_value, depth)。

    depth 仅用于列表分组：Notion 的嵌套列表项（numbered_list 的 content）
    不能拍平成同一级，否则两组 1-3 会变成一条 1-6。
    """
    blocks = record.get("block", {})
    out = []
    seen = set()

    def visit(bid: str, depth: int):
        if bid in seen:
            return
        seen.add(bid)
        node = blocks.get(bid) or {}
        val = (node.get("value") or {}).get("value")
        if not val:
            return
        out.append((bid, val, depth))
        for cid in val.get("content") or []:
            visit(cid, depth + 1)

    root = ((blocks.get(page_id) or {}).get("value") or {}).get("value") or {}
    for cid in root.get("content") or []:
        visit(cid, 0)
    return out


def image_source(val: dict) -> str:
    src = (val.get("properties") or {}).get("source")
    while isinstance(src, list) and src:
        src = src[0]
    return src if isinstance(src, str) and src.startswith("http") else ""


def image_proxy_url(src: str, block_id: str) -> str:
    return IMAGE_PROXY + urllib.parse.quote(src, safe="") + \
        f"?table=block&id={block_id}&cache=v2"


def guess_ext(src: str, data: bytes) -> str:
    path = urllib.parse.urlparse(src).path.lower()
    for ext in (".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg"):
        if path.endswith(ext):
            return ".jpg" if ext == ".jpeg" else ext
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        return ".png"
    if data[:3] == b"\xff\xd8\xff":
        return ".jpg"
    if data[:6] in (b"GIF87a", b"GIF89a"):
        return ".gif"
    return ".jpg"


# ---------- 组装正文 ----------

HEADING_TYPES = {"header": "h2", "sub_header": "h3", "subsub_header": "h4",
                 "heading_1": "h2", "heading_2": "h3", "heading_3": "h4"}
LIST_TYPES = {"bulleted_list_item": "ul", "numbered_list_item": "ol",
              "bulleted_list": "ul", "numbered_list": "ol"}


def render_list_group(items: list[tuple[int, str, str]]) -> str:
    """把一段连续的列表块 [(depth, tag, html), ...] 递归渲染成合法嵌套列表。

    规则：depth 相同的是同级 <li>；depth 更大的是上一项的子列表。
    """
    def render_level(start: int, base_depth: int) -> tuple[str, int]:
        tag = items[start][1]
        parts: list[str] = []          # 每项形如 "<li>内容</li>"
        i = start
        while i < len(items):
            depth, itag, content = items[i]
            if depth < base_depth:
                break
            if depth > base_depth:
                # 子列表：嵌到上一个 <li> 的 </li> 之前
                sub, i = render_level(i, depth)
                if parts:
                    pos = parts[-1].rfind("</li>")
                    parts[-1] = parts[-1][:pos] + sub + parts[-1][pos:]
                else:
                    parts.append(sub)
                continue
            if itag != tag:
                break
            parts.append(f"<li>{content}</li>")
            i += 1
        return f"<{tag}>{''.join(parts)}</{tag}>", i

    rendered, _ = render_level(0, items[0][0])
    return rendered


def build_sections(ordered, media_dir_rel: Path, slug: str, force: bool, summary_hint: str):
    """把块序列切分为 sections：标题块开新节，图片走下载并放入当前节。"""
    sections: list[dict] = []
    media_count = 0
    body_parts: list[str] = []
    current_section: dict | None = None

    def ensure_section():
        nonlocal current_section
        if current_section is None:
            current_section = {"id": f"sec-{len(sections) + 1}", "bodyParts": [], "media": []}
            sections.append(current_section)
        return current_section

    def add_part(text: str):
        nonlocal body_parts, current_section
        # 确保当前有 section 可写（正文可能出现在第一个标题之前）
        if current_section is None:
            current_section = {"id": f"sec-{len(sections) + 1}", "bodyParts": [], "media": []}
            sections.append(current_section)
            body_parts = current_section["bodyParts"]
        body_parts.append(text)

    i = 0
    total = len(ordered)
    while i < total:
        bid, val, depth = ordered[i]
        typ = val.get("type")
        props = val.get("properties") or {}

        if typ == "page":
            i += 1
            continue

        if typ == "image":
            src = image_source(val)
            if not src:
                i += 1
                continue
            media_count += 1
            dest_dir = REPO / "assets/media" / slug
            dest_dir.mkdir(parents=True, exist_ok=True)
            ext_hint = guess_ext(src, b"")
            dest = dest_dir / f"img-{media_count:02d}{ext_hint}"
            if dest.exists() and not force and dest.stat().st_size > 2000:
                data = dest.read_bytes()
            else:
                data = get_bytes(image_proxy_url(src, bid))
                real_ext = guess_ext(src, data)
                if real_ext != ext_hint:
                    dest = dest_dir / f"img-{media_count:02d}{real_ext}"
                dest.write_bytes(data)
            rel = dest.relative_to(REPO / "assets").as_posix()
            ensure_section()["media"].append({
                "src": f"../assets/{rel}", "alt": f"配图 {media_count}",
            })
            i += 1
            continue

        if typ in HEADING_TYPES:
            text = title_of(val) or inline_html(props.get("title"))
            if text:
                current_section = {
                    "id": f"sec-{len(sections) + 1}",
                    "title": html_mod.unescape(text), "bodyParts": [], "media": [],
                }
                sections.append(current_section)
                body_parts = current_section["bodyParts"]
            i += 1
            continue

        if typ in LIST_TYPES:
            # 一次性收集连续列表块（可能被空 text 块打断，跳过它们）
            group: list[tuple[int, str, str]] = []
            j = i
            while j < total:
                bj, vj, dj = ordered[j]
                tj = vj.get("type")
                if tj in LIST_TYPES:
                    ih = inline_html((vj.get("properties") or {}).get("title"))
                    if ih:
                        group.append((dj, LIST_TYPES[tj], ih))  # 存纯内容，<li> 由渲染器统一包
                elif tj == "text" and not flatten_rich((vj.get("properties") or {}).get("title"))[0].strip():
                    pass  # 空文本块不打断列表
                else:
                    break
                j += 1
            if group:
                # 以第一段的最小 depth 为基准归一化，避免绝对 depth 造成错位
                base = min(g[0] for g in group)
                group = [(d - base, t, h) for d, t, h in group]
                add_part(render_list_group(group))
            i = j
            continue

        # 普通文本 / 引用 / 代码 等
        rich = props.get("title")
        txt = inline_html(rich) if rich else ""
        if txt:
            if typ == "quote":
                txt = f"<blockquote>{txt}</blockquote>"
            elif typ == "code":
                lang_parts = props.get("language")
                lang = flatten_rich(lang_parts)[0].strip() if lang_parts else ""
                code_text = flatten_rich(rich)[0]
                attr = f' data-lang="{html_mod.escape(lang)}"' if lang else ""
                txt = f"<pre{attr}><code>{html_mod.escape(code_text)}</code></pre>"
            add_part(txt)
        i += 1

    # 把 body_parts 归位到最后使用的 section（标题切换时已指向对应列表）
    # 这里按 section 收集：重建映射
    cur = None
    collected: dict[int, list[str]] = {}
    for s in sections:
        collected[id(s)] = []
    # 已在 add_part 时写入 body_parts，映射到当前 section
    # （上方 add_part 直接写 body_parts，标题切换会换引用，故已归位）

    # 清理空节，合并只有标题没有内容的节到下一节之后
    sections = [s for s in sections if s["bodyParts"] or s["media"] or s.get("title")]
    out = []
    pending_title = None
    for s in sections:
        if pending_title:
            s["title"] = pending_title
            pending_title = None
        body = "\n\n".join(s["bodyParts"]).strip()
        rec = {"id": s["id"]}
        if s.get("title"):
            rec["title"] = s["title"]
        if body:
            rec["body"] = body
        if s["media"]:
            rec["media"] = s["media"]
        if not body and not s["media"]:
            pending_title = rec.get("title")
            continue
        out.append(rec)
    if pending_title and out:
        out[-1].setdefault("title", pending_title)
    return out, media_count


# ---------- 写文件 ----------

def write_if_absent(path: Path, content: str, force: bool, label: str):
    if path.exists() and not force:
        print(f"skip {label}: {path.relative_to(REPO)}（已存在，加 --force 覆盖）")
        return False
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content, encoding="utf-8")
    print(f"write {label}: {path.relative_to(REPO)}")
    return True


def make_layout(kind: str, slug: str, sections: list[dict]) -> dict:
    secs = []
    for s in sections:
        n = len(s.get("media", []))
        rec = {
            "id": s["id"],
            "titleVariant": "headline",
            "bodyVariant": "prose",
            "mediaLayout": "none" if n == 0 else ("single" if n == 1 else "gallery-grid"),
            "sectionGlue": "prose-tight",
        }
        if secs:
            rec["sectionJoin"] = "rule"
        secs.append(rec)
    return {
        "version": 1, "kind": kind, "slug": slug,
        "layout": {"header": "hero-minimal", "sectionFlow": "stream"},
        "sectionsLayout": secs,
    }


def upsert_home_card(kind: str, slug: str, title: str, cover: str):
    path = REPO / "assets/data/home-cards.json"
    if not path.exists():
        return
    data = json.loads(path.read_text(encoding="utf-8"))
    key = "featured" if kind == "featured" else "more"
    cards = data.setdefault(key, [])
    found = False
    for c in cards:
        if c.get("slug") == slug:
            found = True
            break
    if not found:
        cards.append({
            "slug": slug, "title": title, "subtitle": "技术笔记",
            "cover": cover or "assets/media/embed-notion-cover.svg",
        })
        path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"write 首页卡片: {slug}")


# ---------- 主流程 ----------

def main() -> int:
    ap = argparse.ArgumentParser(description="导入公开 Notion 页面为站内同源详情页")
    ap.add_argument("url", help="Notion 页面 URL 或 32 位页面 ID")
    ap.add_argument("slug", help="详情页 slug，如 memory-graph")
    ap.add_argument("--kind", choices=["more", "featured"], default="more")
    ap.add_argument("--title", help="覆盖页面标题")
    ap.add_argument("--summary", help="摘要，默认取第一正文段")
    ap.add_argument("--tags", help="标签，逗号分隔")
    ap.add_argument("--cover", help="封面图路径（相对 assets/media/）")
    ap.add_argument("--force", action="store_true", help="覆盖已存在的文件")
    args = ap.parse_args()

    try:
        page_id = normalize_page_id(args.url)
        print(f"page id: {page_id}")
        record = fetch_record_map(page_id)
    except Exception as e:
        print(f"抓取失败: {e}", file=sys.stderr)
        return 1

    page_node = ((record.get("block", {}).get(page_id) or {}).get("value") or {}).get("value") or {}
    notion_title = title_of(page_node) or "未命名"
    title = args.title or notion_title

    ordered = walk_blocks(page_id, record)
    print(f"共 {len(ordered)} 个块")

    sections, media_count = build_sections(
        ordered, Path(f"assets/media/{args.slug}"), args.slug, args.force, args.summary or ""
    )
    if not sections:
        print("没有解析到正文", file=sys.stderr)
        return 1

    # 摘要：显式 > 正文里第一段纯文本段落（跳过列表/代码/图片）
    summary = args.summary
    if not summary:
        for _bid, val, _depth in ordered:
            if val.get("type") in LIST_TYPES or val.get("type") == "code":
                continue
            rich = (val.get("properties") or {}).get("title")
            plain = flatten_rich(rich)[0].strip() if rich else ""
            if len(plain) >= 8:
                summary = plain
                break
    if summary:
        # 在第一处句末标点收尾，避免截断半句
        cut = re.split(r"(?<=[。.!?！？])", summary, maxsplit=1)[0]
        if len(cut) >= 8:
            summary = cut
        summary = summary.strip()[:140]
        # 纯标题式短句（无句末标点）不适合当摘要，留空让用户在 --summary 指定
        if len(summary) < 12 and not re.search(r"[。.!?！？]$", summary):
            summary = ""

    # 封面：显式 > 首页卡片旧值 > 默认
    cover_rel = None
    if args.cover:
        cover_rel = args.cover
    else:
        home_path = REPO / "assets/data/home-cards.json"
        if home_path.exists():
            data = json.loads(home_path.read_text(encoding="utf-8"))
            for c in data.get("featured" if args.kind == "featured" else "more", []):
                if c.get("slug") == args.slug and c.get("cover"):
                    cover_rel = c["cover"]
                    break
    cover_src = cover_rel
    if cover_rel and cover_rel.startswith("assets/"):
        cover_src = cover_rel[len("assets/"):]

    content = {
        "version": 1, "kind": args.kind, "slug": args.slug,
        "layoutRef": f"assets/layout/detail/{args.kind}/{args.slug}.json",
        "meta": {
            "title": title,
            "summary": summary,
            "cover": cover_src or "",
            "tags": [t.strip() for t in args.tags.split(",") if t.strip()] if args.tags else [],
        },
        "sections": sections,
        "relatedLinks": [{
            "label": "在 Notion 中查看原文",
            "href": args.url if args.url.startswith("http") else f"https://www.notion.so/{page_id.replace('-', '')}",
        }],
    }

    data_path = REPO / f"assets/data/detail/{args.kind}/{args.slug}.json"
    layout_path = REPO / f"assets/layout/detail/{args.kind}/{args.slug}.json"

    write_if_absent(data_path, json.dumps(content, ensure_ascii=False, indent=2) + "\n",
                    args.force, "正文数据")
    write_if_absent(layout_path, json.dumps(make_layout(args.kind, args.slug, sections),
                    ensure_ascii=False, indent=2) + "\n", args.force, "版式配置")
    upsert_home_card(args.kind, args.slug, title, cover_src)

    print(f"\n完成：{len(sections)} 节，{media_count} 张图")
    print(f"预览：cd {REPO} && ./serve.sh 8790  →  http://127.0.0.1:8790/detail.html?id={args.kind}/{args.slug}")
    print("提示：正文为机器转换，建议打开 JSON 检查标题分层、图片 alt 与文案断句。")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
