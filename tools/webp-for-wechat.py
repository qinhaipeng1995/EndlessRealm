"""微信小游戏产物处理：把 webp 素材转成真正的 PNG。

当前版本的微信开发者工具在打包小游戏时会丢弃 .webp 文件，导致手机端
素材全部加载失败（本地模拟器正常）。构建完成后运行本脚本，把输出目录
里的 .webp 转成 PNG（Pillow 量化，保留透明通道），并同步改写 game.js
里的 .webp 引用。

用法:
    python tools/webp-for-wechat.py [输出目录 ...]
默认处理 build/mini/wx 与 build/mini/tt。
"""

from pathlib import Path
import sys

from PIL import Image


def convert(root: Path) -> int:
    count = 0
    for source in root.rglob("*.webp"):
        target = source.with_suffix(".png")
        image = Image.open(source)
        if image.mode != "RGBA":
            image = image.convert("RGBA")
        image.quantize(colors=256, method=Image.FASTOCTREE).save(target, optimize=True)
        source.unlink()
        count += 1
    game = root / "game.js"
    if game.exists():
        text = game.read_text(encoding="utf-8")
        if ".webp" in text:
            game.write_text(text.replace(".webp", ".png"), encoding="utf-8")
    return count


def main() -> None:
    roots = [Path(arg) for arg in sys.argv[1:]] or [
        Path("build/mini/wx"),
        Path("build/mini/tt"),
    ]
    for root in roots:
        if not root.exists():
            continue
        print(f"{root}: 转换 {convert(root)} 个 webp -> png")


if __name__ == "__main__":
    main()
