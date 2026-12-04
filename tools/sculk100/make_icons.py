# '스컬크 100일 생존 로그' 앱 아이콘을 sculk100/icons/에 만들어요.
# 어두운 청록 바탕, 가장자리에서 번지는 빛나는 정맥, 가운데 감염 게이지 고리와 "100"을 그려요.
# 실행: python3 tools/sculk100/make_icons.py
import math
import random
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont

OUT = Path(__file__).resolve().parents[2] / "sculk100" / "icons"
S = 1024


def veins(draw, rnd, color, width):
    for i in range(14):
        side = i % 4
        if side == 0:
            x, y, a = rnd.uniform(0, S), 0, math.pi / 2
        elif side == 1:
            x, y, a = S, rnd.uniform(0, S), math.pi
        elif side == 2:
            x, y, a = rnd.uniform(0, S), S, -math.pi / 2
        else:
            x, y, a = 0, rnd.uniform(0, S), 0
        w = width
        for _ in range(9):
            nx, ny = x + math.cos(a) * 42, y + math.sin(a) * 42
            draw.line([(x, y), (nx, ny)], fill=color, width=max(2, int(w)))
            x, y, a, w = nx, ny, a + rnd.uniform(-.6, .6), w * .86
        draw.ellipse((x - 9, y - 9, x + 9, y + 9), fill=(68, 247, 255))


def make():
    img = Image.new("RGB", (S, S))
    d = ImageDraw.Draw(img)
    for r in range(S, 0, -8):  # 가운데가 밝은 둥근 바탕
        t = r / S
        c = (int(6 + 20 * (1 - t)), int(14 + 44 * (1 - t)), int(24 + 44 * (1 - t)))
        d.ellipse((S / 2 - r, S / 2 - r, S / 2 + r, S / 2 + r), fill=c)
    glow = Image.new("RGB", (S, S))
    veins(ImageDraw.Draw(glow), random.Random(7), (41, 230, 224), 22)
    img = Image.composite(glow, img, glow.convert("L").point(lambda v: 255 if v else 0))
    img = Image.blend(img, img.filter(ImageFilter.GaussianBlur(14)), .35)
    d = ImageDraw.Draw(img)
    # 감염 게이지 고리 (85% 지점까지 청록→보라)
    box = (232, 232, 792, 792)
    d.ellipse(box, fill=(8, 16, 22), outline=(40, 60, 66), width=10)
    for k in range(0, 306, 2):
        t = k / 306
        col = (int(41 + 100 * t), int(230 - 150 * t), int(224 + 31 * t))
        d.arc(box, -90 + k, -90 + k + 3, fill=col, width=42)
    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf", 230)
    except OSError:
        font = ImageFont.load_default()
    d.text((S / 2, S / 2), "100", fill=(225, 250, 248), font=font, anchor="mm")
    OUT.mkdir(parents=True, exist_ok=True)
    for size in (512, 192, 180):
        img.resize((size, size), Image.LANCZOS).save(OUT / f"icon-{size}.png")


if __name__ == "__main__":
    make()
