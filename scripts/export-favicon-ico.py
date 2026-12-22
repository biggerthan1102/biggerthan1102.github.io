#!/usr/bin/env python3
"""从 assets/brand/avatar-favicon.png 生成站点根目录 favicon.ico（16/32/48）。"""
from pathlib import Path

from PIL import Image

REPO = Path(__file__).resolve().parent.parent
SRC = REPO / "assets/brand/avatar-favicon.png"
OUT = REPO / "favicon.ico"


def main() -> None:
    img = Image.open(SRC).convert("RGBA")
    sizes = (16, 32, 48)
    frames = [img.resize((s, s), Image.Resampling.LANCZOS) for s in sizes]
    frames[0].save(
        OUT,
        format="ICO",
        sizes=[(s, s) for s in sizes],
        append_images=frames[1:],
    )
    print("wrote", OUT)


if __name__ == "__main__":
    main()