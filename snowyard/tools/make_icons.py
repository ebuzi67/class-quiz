"""펑펑 눈마당 앱 아이콘 만들기: python3 snowyard/tools/make_icons.py
노을빛 하늘 + 눈 언덕 + 빨간 털모자를 쓴 눈사람(남색 테두리). icons/icon-512·192·180.png를 만들어요."""
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / 'icons'
OUT.mkdir(exist_ok=True)
S = 1024  # 크게 그린 뒤 줄여서 테두리를 매끈하게
INK = (40, 54, 85)
SNOW = (251, 246, 236)
RED = (217, 75, 75)
GREEN = (47, 125, 91)
GOLD = (242, 193, 78)


def lerp(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


img = Image.new('RGB', (S, S))
g = ImageDraw.Draw(img)
top, bottom = (207, 230, 247), (246, 207, 211)  # 하늘색 → 노을 분홍
for y in range(S):
    g.line([(0, y), (S, y)], fill=lerp(top, bottom, y / S))

# 반짝이 눈송이 점
for x, y, r in [(170, 200, 14), (820, 170, 18), (880, 420, 12), (130, 470, 12), (300, 120, 10), (690, 300, 10)]:
    g.ellipse([x - r, y - r, x + r, y + r], fill=(255, 255, 255))

# 눈 언덕
g.ellipse([-300, 700, 1324, 1500], fill=SNOW, outline=INK, width=18)


def ball(cx, cy, r):
    g.ellipse([cx - r, cy - r, cx + r, cy + r], fill=SNOW, outline=INK, width=20)


cx = 512
ball(cx, 690, 210)   # 아래
ball(cx, 430, 150)   # 위
# 눈·입·당근 코
for ex in (-52, 52):
    g.ellipse([cx + ex - 16, 400 - 16, cx + ex + 16, 400 + 16], fill=INK)
g.polygon([(cx, 440), (cx + 95, 462), (cx, 482)], fill=(255, 154, 60), outline=INK)
for i, mx in enumerate((-50, -25, 0, 25, 50)):
    my = 512 - (abs(mx) * 0.35)
    g.ellipse([cx + mx - 9, my - 9, cx + mx + 9, my + 9], fill=INK)
# 초록 목도리
g.rounded_rectangle([cx - 150, 545, cx + 150, 600], radius=26, fill=GREEN, outline=INK, width=14)
g.rounded_rectangle([cx + 60, 570, cx + 120, 700], radius=20, fill=GREEN, outline=INK, width=14)
# 빨간 털모자 + 흰 테두리 + 금색 방울
g.pieslice([cx - 150, 190, cx + 150, 490], 180, 360, fill=RED, outline=INK, width=18)
g.rounded_rectangle([cx - 165, 320, cx + 165, 375], radius=28, fill=SNOW, outline=INK, width=16)
g.ellipse([cx - 45, 150, cx + 45, 240], fill=GOLD, outline=INK, width=16)

for size in (512, 192, 180):
    img.resize((size, size), Image.LANCZOS).save(OUT / f'icon-{size}.png', optimize=True)
    print(f'icons/icon-{size}.png')
