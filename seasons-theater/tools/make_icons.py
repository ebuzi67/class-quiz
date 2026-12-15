# 우리반 사계절 극장 앱 아이콘 만들기
# 남색 바탕 + 크림색 아치 화면 + 계절 색 점 4개. 실행: python3 seasons-theater/tools/make_icons.py
from pathlib import Path
from PIL import Image, ImageDraw

NAVY = (38, 52, 79)
CREAM = (255, 248, 238)
GOLD = (242, 193, 78)
SEASONS = [(244, 167, 185), (79, 179, 217), (229, 138, 78), (156, 195, 230)]
OUT = Path(__file__).resolve().parent.parent / 'icons'


def draw(size):
    s = 4  # 크게 그린 뒤 줄여서 가장자리를 부드럽게
    W = size * s
    img = Image.new('RGB', (W, W), NAVY)
    d = ImageDraw.Draw(img)
    # 아치 화면 (안전 영역 안쪽에 두어 둥근 아이콘에서도 잘리지 않게)
    aw, top, bottom = W * 0.46, W * 0.2, W * 0.66
    cx = W / 2
    left, right = cx - aw / 2, cx + aw / 2
    line = W * 0.045
    def arch(l, t, r, b, fill):
        rad = (r - l) / 2
        d.ellipse([l, t, r, t + 2 * rad], fill=fill)
        d.rectangle([l, t + rad, r, b], fill=fill)
    arch(left, top, right, bottom, CREAM)
    arch(left + line, top + line, right - line, bottom - line * 0.2, NAVY)
    # 화면 속 작은 금빛 별 빛
    r = W * 0.035
    d.ellipse([cx - r, top + (bottom - top) * 0.52 - r, cx + r, top + (bottom - top) * 0.52 + r], fill=GOLD)
    # 바닥 선
    d.rounded_rectangle([W * 0.2, bottom - line * 0.2, W * 0.8, bottom + line * 0.6], radius=line * 0.4, fill=CREAM)
    # 계절 점 4개
    dot = W * 0.055
    y = W * 0.79
    gap = W * 0.135
    for i, c in enumerate(SEASONS):
        x = cx + (i - 1.5) * gap
        d.ellipse([x - dot, y - dot, x + dot, y + dot], fill=c)
    return img.resize((size, size), Image.LANCZOS)


OUT.mkdir(exist_ok=True)
for n in (192, 512, 180):
    draw(n).save(OUT / f'icon-{n}.png', optimize=True)
    print('만들었어요:', OUT / f'icon-{n}.png')
