#!/usr/bin/env python3
"""从 public/brand/mark.svg 导出各尺寸图标。先 pip install cairosvg，再运行 npm run icons。"""
from pathlib import Path

import cairosvg

PUBLIC = Path(__file__).resolve().parent.parent / "public"
MARK = (PUBLIC / "brand" / "mark.svg").read_text()
VIEW, TILE = 'viewBox="182 58 700 700"', '<rect x="182" y="58" width="700" height="700" rx="158"'


def variant(margin: int) -> str:
    """去掉底板圆角并向外留边：系统会自己裁圆角，安卓还会裁掉外圈。"""
    assert VIEW in MARK and TILE in MARK, "mark.svg 的画布或底板变了，需要同步改这里"
    x, y, size = 182 - margin, 58 - margin, 700 + margin * 2
    return MARK.replace(VIEW, f'viewBox="{x} {y} {size} {size}"').replace(
        TILE, f'<rect x="{x}" y="{y}" width="{size}" height="{size}"'
    )


for name, svg, size in [
    ("icon-192.png", MARK, 192),
    ("icon-512.png", MARK, 512),
    ("apple-touch-icon.png", variant(0), 180),
    ("icon-192-maskable.png", variant(70), 192),
    ("icon-512-maskable.png", variant(70), 512),
]:
    out = PUBLIC / "icons" / name
    cairosvg.svg2png(bytestring=svg.encode(), write_to=str(out), output_width=size, output_height=size)
    print(f"{out.relative_to(PUBLIC)} {out.stat().st_size // 1024} KB")
