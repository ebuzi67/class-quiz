# '마음 빨래방' 앱 아이콘을 mind-laundry/icons/에 만들어요.
# 하늘색 바탕에 하얀 세탁기, 동그란 창 안에 파란 물과 비눗방울을 그려요.
# 실행: python3 tools/mind-laundry/make_icons.py
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw

OUT = Path(__file__).resolve().parents[2] / "mind-laundry" / "icons"
BG = (169, 212, 255)
BG2 = (220, 235, 255)
WHITE = (255, 255, 255)
CARD = (220, 235, 255)
BLUE = (111, 168, 245)
DEEP = (61, 111, 184)
WATER = (190, 226, 250)
LAV = (201, 195, 245)


def make(size):
    s = 1024
    img = Image.new("RGBA", (s, s), BG + (255,))
    d = ImageDraw.Draw(img)
    # 위에서 아래로 연해지는 바탕
    for y in range(s):
        t = y / s
        c = tuple(int(BG[i] + (BG2[i] - BG[i]) * t) for i in range(3))
        d.line([(0, y), (s, y)], fill=c)
    # 세탁기 몸통
    d.rounded_rectangle((212, 170, 812, 880), radius=110, fill=WHITE)
    d.rounded_rectangle((300, 840, 724, 862), radius=11, fill=CARD)
    # 조작판
    d.ellipse((280, 220, 340, 280), fill=CARD)
    d.rounded_rectangle((420, 222, 600, 278), radius=22, fill=(47, 58, 79))
    d.ellipse((690, 230, 730, 270), fill=(159, 224, 181))
    # 문
    cx, cy, r = 512, 560, 230
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=CARD)
    r2 = 190
    d.ellipse((cx - r2, cy - r2, cx + r2, cy + r2), fill=(244, 249, 255))
    # 물 (원 안쪽 아래 절반)
    water = Image.new("L", (s, s), 0)
    wd = ImageDraw.Draw(water)
    wd.ellipse((cx - r2, cy - r2, cx + r2, cy + r2), fill=255)
    cut = Image.new("L", (s, s), 0)
    cd = ImageDraw.Draw(cut)
    cd.rectangle((0, cy - 10, s, s), fill=255)
    # 물결: 수면을 동글동글하게 깎아요
    for i in range(-2, 5):
        x = cx - r2 + i * 95
        cd.ellipse((x, cy - 40, x + 95, cy + 20), fill=0)
    mask = ImageChops.multiply(water, cut)
    img.paste(Image.new("RGBA", (s, s), WATER + (255,)), (0, 0), mask)
    d = ImageDraw.Draw(img)
    # 비눗방울
    for (bx, by, br) in [(450, 520, 34), (560, 470, 24), (600, 590, 42), (420, 640, 22)]:
        d.ellipse((bx - br, by - br, bx + br, by + br), fill=WHITE, outline=LAV, width=6)
        d.ellipse((bx - br * 0.5, by - br * 0.6, bx - br * 0.1, by - br * 0.25), fill=(220, 235, 255))
    # 유리 반짝임
    d.chord((cx - r2 + 30, cy - r2 + 30, cx + r2 - 30, cy + r2 - 30), 200, 250, fill=WHITE)
    # 하트 하나 (마음)
    hx, hy = 512, 718
    d.ellipse((hx - 34, hy - 26, hx + 2, hy + 10), fill=BLUE)
    d.ellipse((hx - 2, hy - 26, hx + 34, hy + 10), fill=BLUE)
    d.polygon([(hx - 33, hy - 2), (hx + 33, hy - 2), (hx, hy + 36)], fill=BLUE)
    return img.convert("RGB").resize((size, size), Image.LANCZOS)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for size in (192, 512, 180):
        make(size).save(OUT / f"icon-{size}.png", optimize=True)


if __name__ == "__main__":
    main()
