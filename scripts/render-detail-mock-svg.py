#!/usr/bin/env python3
"""生成详情页用 UI 示意 SVG（高对比块，避免「只有细条」）。"""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / "assets/media"
BG = "#C8F0E8"
INK = "#04364A"
PRIMARY = "#176B87"
ACCENT = "#64CCC5"
CARD = "#FFFFFF"


def frame(title: str, inner: str, w: int = 900, h: int = 520) -> str:
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="{ACCENT}" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="{BG}"/>
    </linearGradient>
  </defs>
  <rect width="100%" height="100%" fill="url(#g)"/>
  <rect x="0" y="0" width="100%" height="56" fill="{PRIMARY}" opacity="0.92"/>
  <text x="24" y="36" fill="#fff" font-family="system-ui,sans-serif" font-size="15" font-weight="700">{title}</text>
  {inner}
</svg>"""


def panel(x, y, w, h, label: str, fill=CARD, preview: str = "chips"):
    inner = ""
    pad = 16
    iw, ih = w - pad * 2, h - pad * 2 - 36
    top = y + pad + 24
    if preview == "registry":
        for i in range(5):
            inner += f'<rect x="{x+pad}" y="{top + i * 34}" width="{iw}" height="22" rx="8" fill="{ACCENT}" opacity="{0.35 + i * 0.08}"/>'
    elif preview == "blocks":
        gx, gy = x + pad, top
        cw = (iw - 8) // 3
        inner += f'<rect x="{gx}" y="{gy}" width="{cw * 2 + 4}" height="{ih}" rx="10" fill="{PRIMARY}" opacity="0.25"/>'
        inner += f'<rect x="{gx + cw * 2 + 8}" y="{gy}" width="{cw}" height="{ih // 2 - 2}" rx="10" fill="{ACCENT}" opacity="0.5"/>'
        inner += f'<rect x="{gx + cw * 2 + 8}" y="{gy + ih // 2 + 6}" width="{cw}" height="{ih // 2 - 2}" rx="10" fill="{PRIMARY}" opacity="0.4"/>'
        inner += f'<rect x="{gx}" y="{gy + ih + 10}" width="{iw}" height="36" rx="8" fill="{INK}" opacity="0.06"/>'
        for j in range(4):
            inner += f'<rect x="{gx + j * 72}" y="{gy + ih + 18}" width="56" height="20" rx="10" fill="{CARD}" stroke="{INK}" stroke-opacity="0.1"/>'
    elif preview == "transitions":
        inner += f'<line x1="{x+pad}" y1="{top + 40}" x2="{x+w-pad}" y2="{top + 40}" stroke="{INK}" stroke-opacity="0.15" stroke-width="2"/>'
        for i in range(3):
            ry = top + 70 + i * 88
            inner += f'<rect x="{x+pad}" y="{ry}" width="{iw}" height="56" rx="12" fill="{CARD}" stroke="{INK}" stroke-opacity="0.1"/>'
            if i < 2:
                inner += f'<path d="M{x+pad+iw//2} {ry+56} v18" stroke="{PRIMARY}" stroke-width="2" fill="none"/>'
    else:
        rows = max(3, min(5, ih // 48))
        for i in range(rows):
            inner += f'<rect x="{x+pad}" y="{top + i * 44}" width="{iw - i * 18}" height="28" rx="10" fill="{PRIMARY}" opacity="{0.18 + (i % 3) * 0.08}"/>'
    return f"""
  <rect x="{x}" y="{y}" width="{w}" height="{h}" rx="18" fill="{fill}" stroke="{INK}" stroke-opacity="0.12" stroke-width="2"/>
  <rect x="{x+pad}" y="{y+pad}" width="{min(iw,200)}" height="12" rx="6" fill="{PRIMARY}" opacity="0.35"/>
  <text x="{x+pad}" y="{y+pad+11}" fill="{INK}" font-family="system-ui" font-size="11" opacity="0.5">preview</text>
  {inner}
  <text x="{x+20}" y="{y+h-16}" fill="{PRIMARY}" font-family="system-ui" font-size="13" font-weight="600">{label}</text>"""


MOCKS = {
    "ghp-bootstrap-steps.svg": frame(
        "github-pages-bootstrap",
        panel(24, 76, 400, 88, "① Cookie → github.com")
        + panel(24, 180, 400, 88, "② SSH + config.json")
        + panel(24, 284, 400, 88, "③ Playwright 建仓")
        + panel(24, 388, 400, 88, "④ git push · curl 200")
        + panel(448, 76, 428, 400, "site_dir 与 origin"),
    ),
    "ghp-serve-preview.svg": frame(
        "site_dir · serve.sh",
        panel(24, 76, 520, 400, "浏览器 localhost:8790")
        + f'<rect x="568" y="76" width="308" height="400" rx="18" fill="{INK}"/>'
        + f'<text x="592" y="120" fill="{ACCENT}" font-family="monospace" font-size="13">$ ./serve.sh</text>'
        + f'<text x="592" y="150" fill="#DAFFFB" font-family="monospace" font-size="12">127.0.0.1:8790</text>'
        + panel(592, 180, 260, 120, "index.html", fill="#0A5568"),
    ),
    "studio-gates-flow.svg": frame(
        "product-studio · gates",
        "".join(
            panel(24 + i * 130, 120, 110, 64, name)
            for i, name in enumerate(["prd", "design", "dev", "qa", "uat"])
        )
        + panel(24, 220, 852, 240, "scope 变更 → 收回 gates → 重走阶段"),
    ),
}

def detail_template_stack_inner() -> str:
    """数据驱动详情：薄壳 + layout/data → renderer → 页面（非图廊示意）。"""
    parts: list[str] = []

    def box(x, y, w, h, title: str, lines: list[str], fill=CARD):
        parts.append(
            f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="14" fill="{fill}" '
            f'stroke="{INK}" stroke-opacity="0.14" stroke-width="2"/>'
        )
        parts.append(
            f'<text x="{x + 16}" y="{y + 28}" fill="{PRIMARY}" font-family="system-ui,sans-serif" '
            f'font-size="14" font-weight="700">{title}</text>'
        )
        for i, line in enumerate(lines):
            parts.append(
                f'<text x="{x + 16}" y="{y + 50 + i * 18}" fill="{INK}" font-family="ui-monospace,monospace" '
                f'font-size="11" opacity="0.82">{line}</text>'
            )

    def arrow(x1, y1, x2, y2):
        parts.append(
            f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{PRIMARY}" stroke-width="2.5" stroke-linecap="round"/>'
        )
        parts.append(
            f'<polygon points="{x2},{y2} {x2 - 9},{y2 - 4.5} {x2 - 9},{y2 + 4.5}" fill="{PRIMARY}"/>'
        )

    # 登记层（配置，不直接渲染）
    parts.append(
        f'<rect x="24" y="72" width="852" height="52" rx="12" fill="{INK}" opacity="0.06"/>'
    )
    reg = "registry.json · media-blocks.json · section-transitions.json · content-layouts.json"
    parts.append(
        f'<text x="40" y="94" fill="{INK}" font-family="system-ui,sans-serif" font-size="12" '
        f'font-weight="600">产品登记（枚举 / 块 id）</text>'
    )
    parts.append(
        f'<text x="40" y="112" fill="{PRIMARY}" font-family="ui-monospace,monospace" font-size="10.5">{reg}</text>'
    )

    box(36, 148, 258, 88, "① 薄壳 HTML", ["featured/hayo-ai.html", "data-detail-kind · slug"])
    box(36, 252, 258, 100, "② layout", ["layout/detail/featured/…", "header · sectionsLayout[]"])
    box(36, 368, 258, 100, "③ data", ["data/detail/featured/…", "meta · sections[] · media[]"])

    # merge
    parts.append(
        f'<rect x="330" y="268" width="120" height="88" rx="16" fill="{PRIMARY}"/>'
    )
    parts.append(
        f'<text x="348" y="304" fill="#fff" font-family="system-ui,sans-serif" font-size="13" '
        f'font-weight="700">detail-</text>'
    )
    parts.append(
        f'<text x="348" y="324" fill="#fff" font-family="system-ui,sans-serif" font-size="13" '
        f'font-weight="700">renderer.js</text>'
    )
    parts.append(
        f'<text x="348" y="344" fill="#DAFFFB" font-family="system-ui,sans-serif" font-size="10">按 section.id 合并</text>'
    )

    arrow(294, 196, 330, 312)
    arrow(294, 302, 330, 312)
    arrow(294, 418, 330, 312)

    # output page
    ox, oy, ow, oh = 490, 140, 374, 328
    parts.append(
        f'<rect x="{ox}" y="{oy}" width="{ow}" height="{oh}" rx="18" fill="{CARD}" '
        f'stroke="{INK}" stroke-opacity="0.14" stroke-width="2"/>'
    )
    parts.append(
        f'<text x="{ox + 18}" y="{oy + 32}" fill="{PRIMARY}" font-family="system-ui,sans-serif" '
        f'font-size="14" font-weight="700">④ 注入 #detail-root</text>'
    )
    parts.append(
        f'<rect x="{ox + 18}" y="{oy + 48}" width="{ow - 36}" height="44" rx="10" fill="{ACCENT}" opacity="0.35"/>'
    )
    parts.append(
        f'<text x="{ox + 28}" y="{oy + 76}" fill="{INK}" font-family="system-ui,sans-serif" font-size="11">hero-minimal · 标题 / 摘要</text>'
    )
    for i in range(3):
        sy = oy + 108 + i * 72
        parts.append(
            f'<rect x="{ox + 18}" y="{sy}" width="{ow - 36}" height="56" rx="10" fill="{PRIMARY}" opacity="{0.12 + i * 0.04}"/>'
        )
        parts.append(
            f'<text x="{ox + 28}" y="{sy + 24}" fill="{INK}" font-family="system-ui,sans-serif" font-size="11" opacity="0.7">section · prose / 图廊</text>'
        )
        if i < 2:
            parts.append(
                f'<line x1="{ox + ow // 2}" y1="{sy + 56}" x2="{ox + ow // 2}" y2="{sy + 68}" '
                f'stroke="{INK}" stroke-opacity="0.2" stroke-width="1.5"/>'
            )

    arrow(450, 312, 490, 280)

    parts.append(
        f'<text x="36" y="494" fill="{INK}" font-family="system-ui,sans-serif" font-size="11" opacity="0.65">'
        f'改版式改 layout · 改文案/图改 data · HTML 薄壳通常不变</text>'
    )
    return "\n  ".join(parts)


MOCKS["detail-template-stack.svg"] = frame(
    "数据驱动详情 · 合并栈",
    detail_template_stack_inner(),
    w=900,
    h=520,
)


def main() -> None:
    for rel, svg in MOCKS.items():
        path = ROOT / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(svg.strip() + "\n", encoding="utf-8")
        print("wrote", path)


if __name__ == "__main__":
    main()