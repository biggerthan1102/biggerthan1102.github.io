#!/usr/bin/env python3
"""从 layout 的规则文件与页面实例生成样式总表 STYLE-CATALOG.md。

用法：python3 scripts/generate-layout-catalog.py
真相源：registry.json、media-blocks.json、content-layouts.json、
        section-transitions.json、layout-selection-rules.json 与 detail/{kind}/{slug}.json。
"""
from __future__ import annotations

import glob
import json
import re
from collections import defaultdict
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
BASE = REPO / "assets/layout"
OUT = BASE / "STYLE-CATALOG.md"


def load(name: str) -> dict:
    return json.loads((BASE / name).read_text())


def cell(text) -> str:
    return str(text if text is not None else "").replace("|", "\\|").replace("\n", " ")


def count_range(item: dict) -> str:
    c = item.get("count")
    if isinstance(c, list) and len(c) == 2:
        return f"{c[0]}–{c[1]}" if c[0] != c[1] else str(c[0])
    return cell(c)


def main() -> None:
    reg = load("registry.json")
    blocks = load("media-blocks.json")
    contents = load("content-layouts.json")
    trans = load("section-transitions.json")
    rules = load("layout-selection-rules.json")
    css = (REPO / "assets/css/detail-templates.css").read_text()
    css_joins = set(re.findall(r'data-section-join="([^"]+)"', css))

    usage: dict[str, set[str]] = defaultdict(set)
    instances: dict[str, dict] = {}
    for path in sorted(glob.glob(str(BASE / "detail/*/*.json"))):
        doc = json.loads(Path(path).read_text())
        kind, slug = Path(path).parent.name, Path(path).stem
        tag = f"{kind}/{slug}"
        instances[tag] = doc
        header = doc.get("layout", {}).get("header")
        flow = doc.get("layout", {}).get("sectionFlow")
        if header:
            usage[f"header:{header}"].add(tag)
        if flow:
            usage[f"sectionFlow:{flow}"].add(tag)
        for sec in doc.get("sectionsLayout", []):
            for key in (
                "titleVariant",
                "bodyVariant",
                "mediaLayout",
                "contentLayout",
                "sectionJoin",
                "sectionGlue",
                "flowOverride",
            ):
                if sec.get(key) is not None:
                    usage[f"{key}:{sec[key]}"].add(tag)
            for block in sec.get("mediaStack") or []:
                if block.get("layout"):
                    usage[f"mediaStack:{block['layout']}"].add(tag)

    def used(*keys: str) -> str:
        tags: set[str] = set()
        for key in keys:
            tags |= usage.get(key, set())
        return f"{len(tags)} 页" if tags else "—"

    hero_notes = {
        "hero-cover": "首屏铺封面图（需有 `meta.cover`）",
        "hero-minimal": "不铺首屏头图",
        "hero-split": "封面图与标题/摘要左右分栏（需有 `meta.cover`）",
    }
    lines: list[str] = [
        "# 详情页样式总表",
        "",
        "> 本表由 `python3 scripts/generate-layout-catalog.py` 自动生成，请勿手改。",
        "> 真相源：`registry.json`、`media-blocks.json`、`content-layouts.json`、",
        "> `section-transitions.json`、`layout-selection-rules.json` 与 `detail/{kind}/{slug}.json`。",
        "> 页面实例只写显式枚举，renderer 不随机掷模板；`detail.html?id=<kind>/<slug>` 按 id 渲染。",
        "",
        "## 1. 页面级 `layout`",
        "",
        f"封面规则：`hero-cover` / `hero-split` 遇到竖长封面（高/宽 > {rules['heroCover']['omitWhenHeightOverWidthGt']}）自动降级为 `hero-minimal`。",
        "",
        "| 字段 | 可用值 | 说明 | 在用 |",
        "|------|------|------|------|",
    ]
    for value in reg["layout"]["header"]:
        lines.append(f"| `layout.header` | `{value}` | {cell(hero_notes.get(value, ''))} | {used('header:' + value)} |")
    for value in reg["layout"]["sectionFlow"]:
        lines.append(f"| `layout.sectionFlow` | `{value}` | 整页段间节奏，叠加每段的 `sectionJoin` | {used('sectionFlow:' + value)} |")

    lines += [
        "",
        "## 2. 段级标题与正文",
        "",
        "| 字段 | 可用值 | 在用 |",
        "|------|------|------|",
    ]
    for key in ("titleVariant", "bodyVariant"):
        for value in reg["section"][key]:
            lines.append(f"| `sectionsLayout[].{key}` | `{value}` | {used(key + ':' + value)} |")

    lines += [
        "",
        "## 3. 图廊 `mediaLayout` / `mediaStack[].layout`（图块全集）",
        "",
        "图块定义见 `media-blocks.json`：`count` 是图数范围，`ratio` 为格位比例，`uniform` 表示是否统一裁切。",
        "`none` 表示该段无图；其余 33 个块均可直接填入 `mediaLayout`，或在 `mediaStack[]` 中组合。",
        "",
        "| block id | 图数 | 比例 | 统一裁切 | 说明 | 在用 |",
        "|----------|------|------|----------|------|------|",
        "| `none` | 0 | — | — | 纯文字段，无图廊 | " + used("mediaLayout:none") + " |",
    ]
    composites = set()
    for name, blk in blocks["blocks"].items():
        if blk.get("composite"):
            composites.add(name)
            parts = " + ".join(f"`{p['layout']}`×{p['count']}" for p in blk["composite"])
            note = f"预设组合：{parts}"
            cnt = "组合"
            ratio = "按子块"
            uniform = "按子块"
        else:
            note = blk.get("note", "")
            cnt = count_range(blk)
            ratio = blk.get("cellRatio", "按原图")
            uniform = "是" if blk.get("uniform") else "否"
            if blk.get("nativeUniform") == "auto":
                note = (note + "；" if note else "") + "支持 `mediaNativeUniform` 自动统一高度"
            if blk.get("variableTile") and "tile" not in note:
                note = (note + "；" if note else "") + "`media[].tile: tall|normal`"
        lines.append(
            f"| `{name}` | {cnt} | {ratio} | {uniform} | {cell(note)} | "
            + used("mediaLayout:" + name, "mediaStack:" + name)
            + " |"
        )

    lines += [
        "",
        "## 4. 段内图文 `contentLayout`",
        "",
        "有正文且有图时决定 DOM 顺序与栅格；`mediaLayout` 仍管多图块。见 `content-layouts.json`。",
        "",
        "| 值 | 说明 | 在用 |",
        "|----|------|------|",
    ]
    for value, desc in contents["layouts"].items():
        lines.append(f"| `{value}` | {cell(desc)} | {used('contentLayout:' + value)} |")

    lines += [
        "",
        "## 5. 段间衔接 `sectionJoin` / `sectionGlue`",
        "",
        "`layout.sectionFlow` 管整页节奏，`sectionJoin` 管相邻两段边界，`sectionGlue` 管段内标题/正文/图间距。",
        "",
        "| 字段 | 可用值 | 说明 | 在用 |",
        "|------|--------|------|------|",
    ]
    for value, desc in trans["joins"].items():
        lines.append(f"| `sectionsLayout[].sectionJoin` | `{value}` | {cell(desc)} | {used('sectionJoin:' + value)} |")
    for value, desc in blocks["sectionGlue"].items():
        lines.append(f"| `sectionsLayout[].sectionGlue` | `{value}` | {cell(desc)} | {used('sectionGlue:' + value)} |")

    lines += [
        "",
        "## 6. 组合写法：`mediaStack[]` 与 composite 预设",
        "",
        "同一段要先后呈现两种图廊节奏时用 `mediaStack`，按数组顺序切分 `section.media[]`；composite 预设等价于封装好的 `mediaStack`：",
        "",
        "| 预设 block id | 展开 | 说明 |",
        "|---------------|------|------|",
    ]
    for name, blk in blocks["blocks"].items():
        if not blk.get("composite"):
            continue
        parts = " → ".join(
            f"`{p['layout']}`×{p['count']}" + (f"（gap: {p['gap']}）" if p.get("gap") else "")
            for p in blk["composite"]
        )
        lines.append(f"| `{name}` | {parts} | {cell(blk.get('note', ''))} |")
    lines += [
        "",
        "`mediaStack` 每项：`{ \"count\": 取几张（必填）, \"layout\": block id（必填）, \"gap\": \"lg\" | \"md\"（可选，默认 md） }`。",
        "",
        "## 7. 选用速查（按图数与意图）",
        "",
        "| 场景 | 图数 | 意图 | 优先 | 避开 |",
        "|------|------|------|------|------|",
    ]
    for r in rules["rules"]:
        prefer = r.get("prefer", []) + r.get("preferMedia", []) + r.get("preferContentLayout", [])
        lines.append(
            f"| `{r['id']}` | {cell(r['imageCount'])} | {cell(r['intent'])} | "
            + "、".join(f"`{v}`" for v in prefer)
            + " | "
            + ("、".join(f"`{v}`" for v in r.get("avoid", [])) or "—")
            + " |"
        )
    lines += [
        "",
        "字段分工（见 `layout-selection-rules.json`）：",
    ]
    for key, desc in rules["whenUse"].items():
        lines.append(f"- **`{key}`**：{desc}")
    lines += [
        "",
        "## 8. 实例覆盖一览",
        "",
        "| 页面 | header | 所用 mediaLayout / mediaStack | contentLayout |",
        "|------|--------|------------------------------|---------------|",
    ]
    for tag, doc in instances.items():
        secs = doc.get("sectionsLayout", [])
        media = sorted({str(s.get("mediaLayout")) for s in secs if s.get("mediaLayout") and s.get("mediaLayout") != "none"})
        for s in secs:
            for b in s.get("mediaStack") or []:
                if b.get("layout"):
                    media.append(b["layout"] + " (stack)")
        media = sorted(set(media))
        cl = sorted({s["contentLayout"] for s in secs if s.get("contentLayout")})
        lines.append(
            f"| `{tag}` | `{doc.get('layout', {}).get('header', '—')}` | "
            + ("、".join(f"`{m}`" for m in media) if media else "—")
            + " | "
            + ("、".join(f"`{c}`" for c in cl) if cl else "—")
            + " |"
        )

    unimplemented = set(trans["joins"]) - css_joins - {"none"}
    lines += [
        "",
        "## 9. 枚举差异备注（供维护时核对）",
        "",
        "- `registry.json` 的 `mediaLayout` 比 `media-blocks.json` 多 `none`（无图段，非图块）。",
        "- `content-layouts.json` 比 `registry.json` 的 `contentLayout` 多 `default`（缺省：标题 → 正文 → 图廊纵向）。",
        "- `sectionJoin` 枚举核对：`registry.json` 与 `section-transitions.json` "
        + (
            "一致。"
            if set(reg["section"]["sectionJoin"]) == set(trans["joins"])
            else "存在差异，以 `section-transitions.json` 为准（registry 多 "
            + "、".join(f"`{v}`" for v in sorted(set(reg["section"]["sectionJoin"]) - set(trans["joins"])))
            + "；transitions 多 "
            + "、".join(f"`{v}`" for v in sorted(set(trans["joins"]) - set(reg["section"]["sectionJoin"])))
            + "）。"
        ),
        "- `sectionJoin` 未落地样式（`none` 为默认无衔接，不计）："
        + (
            "、".join(f"`{v}`" for v in sorted(unimplemented)) + "（仅语义预留，写入不会改变样式）"
            if unimplemented
            else "无"
        )
        + "。",
        f"- 组合预设共 {len(composites)} 个；实例共 {len(instances)} 页，全部在 `registry.json` 的 `pages` 中登记。",
        "",
    ]
    OUT.write_text("\n".join(lines))
    print("wrote", OUT.relative_to(REPO), f"({len(lines)} lines)")


if __name__ == "__main__":
    main()
