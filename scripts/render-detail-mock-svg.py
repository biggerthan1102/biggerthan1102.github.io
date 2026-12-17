#!/usr/bin/env python3
"""生成详情页用 UI 示意 SVG（高对比块，避免「只有细条」）。"""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / "assets/detail-media"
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
    "xiumi/compare-three-col.svg": frame(
        "Preview · 三列对比",
        panel(24, 76, 260, 400, "样式 A")
        + panel(310, 76, 260, 400, "样式 B")
        + panel(596, 76, 280, 400, "样式 C")
        + f'<rect x="24" y="76" width="852" height="44" rx="12" fill="{INK}" opacity="0.08"/>',
    ),
    "xiumi/themes-page.svg": frame(
        "Preview · 样式 / slot",
        panel(24, 76, 420, 160, "press_orange 模板")
        + panel(460, 76, 416, 160, "corp_memo 模板")
        + panel(24, 252, 200, 224, "grid_4")
        + panel(240, 252, 200, 224, "zigzag_lr")
        + panel(456, 252, 200, 224, "stack_overlap")
        + panel(672, 252, 204, 224, "side_69_31"),
    ),
    "xiumi/convert-modal.svg": frame(
        "Entry · 转化进度",
        f'<rect x="140" y="100" width="620" height="360" rx="24" fill="{CARD}" stroke="{INK}" stroke-opacity="0.15" stroke-width="2"/>'
        + f'<text x="176" y="150" font-size="18" font-weight="700" fill="{INK}" font-family="system-ui">转化进度</text>'
        + f'<rect x="176" y="180" width="548" height="16" rx="8" fill="{ACCENT}" opacity="0.4"/>'
        + f'<rect x="176" y="180" width="380" height="16" rx="8" fill="{PRIMARY}"/>'
        + panel(176, 220, 548, 200, "日志：convert_doc.py · output/")
        + f'<rect x="176" y="440" width="140" height="40" rx="12" fill="{PRIMARY}"/><text x="206" y="466" fill="#fff" font-size="13" font-family="system-ui">完成</text>',
        h=500,
    ),
    "xiumi/push-bookmark.svg": frame(
        "秀米导入 · 三步",
        panel(24, 76, 260, 180, "① 推送暂存")
        + panel(310, 76, 260, 180, "② 秀米页书签")
        + panel(596, 76, 280, 180, "③ 导入 HTML")
        + panel(24, 280, 852, 196, "Toast：请在秀米编辑器点击书签"),
    ),
    "notes/ghp-bootstrap-steps.svg": frame(
        "github-pages-bootstrap",
        panel(24, 76, 400, 88, "① Cookie → github.com")
        + panel(24, 180, 400, 88, "② SSH + config.json")
        + panel(24, 284, 400, 88, "③ Playwright 建仓")
        + panel(24, 388, 400, 88, "④ git push · curl 200")
        + panel(448, 76, 428, 400, "site_dir 与 origin"),
    ),
    "notes/ghp-serve-preview.svg": frame(
        "site_dir · serve.sh",
        panel(24, 76, 520, 400, "浏览器 localhost:8790")
        + f'<rect x="568" y="76" width="308" height="400" rx="18" fill="{INK}"/>'
        + f'<text x="592" y="120" fill="{ACCENT}" font-family="monospace" font-size="13">$ ./serve.sh</text>'
        + f'<text x="592" y="150" fill="#DAFFFB" font-family="monospace" font-size="12">127.0.0.1:8790</text>'
        + panel(592, 180, 260, 120, "index.html", fill="#0A5568"),
    ),
    "notes/studio-gates-flow.svg": frame(
        "product-studio · gates",
        "".join(
            panel(24 + i * 130, 120, 110, 64, name)
            for i, name in enumerate(["prd", "design", "dev", "qa", "uat"])
        )
        + panel(24, 220, 852, 240, "scope 变更 → 收回 gates → 重走阶段"),
    ),
    "notes/studio-abc-layers.svg": frame(
        "A · B · C · repo",
        panel(24, 90, 195, 380, "A Skill")
        + panel(235, 90, 195, 380, "B notes")
        + panel(446, 90, 195, 380, "C 档案")
        + panel(657, 90, 219, 380, "repo Pages"),
    ),
    "notes/detail-template-stack.svg": frame(
        "详情模板栈",
        panel(24, 90, 265, 380, "registry.json", preview="registry")
        + panel(310, 90, 265, 380, "media-blocks", preview="blocks")
        + panel(596, 90, 280, 380, "content + join", preview="transitions"),
        w=900,
    ),
}


def main() -> None:
    for rel, svg in MOCKS.items():
        path = ROOT / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(svg.strip() + "\n", encoding="utf-8")
        print("wrote", path)


if __name__ == "__main__":
    main()