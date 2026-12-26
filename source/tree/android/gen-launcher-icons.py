#!/usr/bin/env python3
"""从已有软件图标生成安卓 launcher 各密度 PNG（纯本地，禁止外链图片）。

源图标为红底黑字「言」，缩放后与各 mipmap 密度一一对应，
保证安卓桌面图标、PWA 图标与官网页面图片视觉完全一致。
"""

from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image

SOURCE_ICON = Path("/workspace/wenyan-recite/deploy/app/icon-512.png")
PROJECT_DIR = Path(__file__).resolve().parent

# mipmap 密度目录 -> 图标边长（px）
DENSITIES: dict[str, int] = {
    "mipmap-mdpi": 48,
    "mipmap-hdpi": 72,
    "mipmap-xhdpi": 96,
    "mipmap-xxhdpi": 144,
    "mipmap-xxxhdpi": 192,
}


def generate_icons(source: Path, project_dir: Path) -> int:
    """把源图标以 LANCZOS 缩放到各密度并写出真实 PNG。

    Args:
        source: 512x512 源 PNG 路径。
        project_dir: android 工程根目录，图标写入其 res/ 下。

    Returns:
        成功写出的 PNG 数量。

    Raises:
        FileNotFoundError: 源图标不存在。
        OSError: 源图标无法被 Pillow 解码。
    """
    if not source.is_file():
        raise FileNotFoundError(f"图标源文件不存在: {source}")

    with Image.open(source) as image:
        base = image.convert("RGBA")

    written = 0
    for folder, size in DENSITIES.items():
        target_dir = project_dir / "res" / folder
        target_dir.mkdir(parents=True, exist_ok=True)
        icon = base.resize((size, size), Image.Resampling.LANCZOS)
        target = target_dir / "ic_launcher.png"
        icon.save(target, format="PNG", optimize=True)
        written += 1
        print(f"  {folder}/ic_launcher.png  {size}x{size}")
    return written


def main() -> int:
    """入口：打印来源与结果，返回进程退出码。"""
    print(f"[icons] 源图标: {SOURCE_ICON}")
    try:
        total = generate_icons(SOURCE_ICON, PROJECT_DIR)
    except (FileNotFoundError, OSError) as error:
        print(f"[icons] 失败: {error}", file=sys.stderr)
        return 1
    print(f"[icons] 已生成 {total} 个 mipmap PNG")
    return 0


if __name__ == "__main__":
    sys.exit(main())
