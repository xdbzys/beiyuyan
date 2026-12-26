#!/usr/bin/env python3.11
"""生成《背文雁》软件图标：红底 + 黑字「言」。

与安卓 launcher 图标、PWA 图标、官网 favicon / 页面图片保持同一套视觉。
PNG 用系统中文字体（Noto Serif CJK）绘制真实字形，SVG 用系统字体栈渲染
同一个字；字体全部缺失时 PNG 退化为几何笔画近似，保证脚本在任何环境都能产出。

用法：
    python3.11 scripts/gen-icons.py
输出：
    pwa-assets/icon-192.png
    pwa-assets/icon-512.png
    pwa-assets/icon.svg
"""
from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "pwa-assets"

BASE = 512
SUPERSAMPLE = 3
GLYPH = "言"
ARIA_LABEL = "背文雁 言"

# 软件图标配色：红底黑字，官网主色与之一致（#C62828 / #101010）。
BG_RED = (198, 40, 40, 255)        # #C62828
INK_BLACK = (16, 16, 16, 255)     # #101010
CORNER_RADIUS = 104               # SVG rect rx（512 基准）

# 字体候选：优先宋体风格粗体，与 icon.svg 的字体栈一致
FONT_CANDIDATES = (
    "/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc",
    "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc",
    "/usr/share/fonts/opentype/noto/NotoSerifCJK-Regular.ttc",
    "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc",
    "/usr/share/fonts/truetype/wqy/wqy-microhei.ttc",
)

# 「言」几何笔画兜底：点 + 三横 + 口（(起点, 终点, 线宽)，512 基准坐标）
FALLBACK_STROKES = (
    ((256, 92), (256, 126), 24),    # 点
    ((150, 158), (362, 158), 26),   # 横一
    ((176, 216), (336, 216), 22),   # 横二
    ((176, 274), (336, 274), 22),   # 横三
    ((200, 318), (312, 318), 22),   # 口：上横
    ((200, 318), (200, 410), 22),   # 口：左竖
    ((312, 318), (312, 410), 22),   # 口：右竖
    ((200, 410), (312, 410), 22),   # 口：下横
)


def load_font(pixel_size: int) -> ImageFont.FreeTypeFont | None:
    """加载第一个可用的中文 TrueType 字体；全部缺失时返回 None。"""
    for candidate in FONT_CANDIDATES:
        if not Path(candidate).is_file():
            continue
        try:
            return ImageFont.truetype(candidate, pixel_size)
        except OSError:
            continue
    return None


def render_png(size: int) -> Image.Image:
    """以 3 倍超采样绘制后 Lanczos 缩放，得到抗锯齿的方形图标。"""
    side = size * SUPERSAMPLE
    scale = side / BASE

    def p(value: float) -> int:
        return round(value * scale)

    def point(pair: tuple[int, int]) -> tuple[int, int]:
        return (p(pair[0]), p(pair[1]))

    image = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)

    # 1. 红底圆角方形：先画整幅红底，四角留透明圆角（与 SVG rx 一致）
    draw.rounded_rectangle(
        (0, 0, side - 1, side - 1),
        radius=p(CORNER_RADIUS),
        fill=BG_RED,
    )

    # 2. 主字「言」：优先真实字形，缺失时用几何笔画近似
    font = load_font(p(340))
    if font is not None:
        draw.text((side / 2, side / 2), GLYPH, font=font,
                  fill=INK_BLACK, anchor="mm")
    else:
        for start, end, width in FALLBACK_STROKES:
            stroke_width = p(width)
            draw.line([point(start), point(end)], fill=INK_BLACK, width=stroke_width)
            radius = stroke_width / 2
            for center in (start, end):
                cx, cy = point(center)
                draw.ellipse((cx - radius, cy - radius, cx + radius, cy + radius),
                             fill=INK_BLACK)

    return image.resize((size, size), Image.LANCZOS)


def build_svg() -> str:
    """输出与 pwa-assets/icon.svg 完全一致的软件图标 SVG。"""
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" '
        'width="512" height="512" role="img" aria-label="' + ARIA_LABEL + '">\n'
        '  <rect width="512" height="512" rx="104" fill="#C62828"/>\n'
        '  <text x="256" y="372" text-anchor="middle" '
        'font-family="\'Noto Serif CJK SC\',\'Songti SC\',\'SimSun\',serif" '
        'font-size="340" font-weight="700" fill="#101010">' + GLYPH + '</text>\n'
        '</svg>\n'
    )


def main() -> None:
    """生成 192 / 512 PNG 与 SVG，并打印实际文件信息。"""
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    for size in (192, 512):
        target = OUT_DIR / f"icon-{size}.png"
        render_png(size).save(target, "PNG", optimize=True)
        print(f"[gen-icons] {target} ({target.stat().st_size} bytes)")
    svg_target = OUT_DIR / "icon.svg"
    svg_target.write_text(build_svg(), encoding="utf-8")
    print(f"[gen-icons] {svg_target} ({svg_target.stat().st_size} bytes)")
    print(f"[gen-icons] 主字 {GLYPH} / 字体渲染: "
          f"{'可用' if load_font(340) is not None else '几何笔画兜底'}")


if __name__ == "__main__":
    main()
