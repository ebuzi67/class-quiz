# 우리 반 교실 화면 아이콘 만들기 (하늘색 판 + 시간표 줄 + 주황 동그라미)
# 사용법: python3 tools/classroom/make_icons.py classroom/icons
from PIL import Image, ImageDraw
import sys
out = sys.argv[1]
BOARD = (255, 255, 255, 255); CHALK = (43, 143, 214, 255); YELLOW = (242, 106, 27, 255); WOOD = (126, 196, 236, 255)
def icon(size, rounded=True):
    S = size * 4
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if rounded: d.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * .22), fill=WOOD)
    else: d.rectangle([0, 0, S, S], fill=WOOD)
    m = S * .09
    d.rounded_rectangle([m, m, S - m, S - m * 1.7], radius=int(S * .08), fill=BOARD)
    # 분필 줄 세 개
    for i, w in enumerate((.50, .38, .44)):
        y = S * (.27 + i * .15)
        d.rounded_rectangle([S * .2, y, S * (.2 + w), y + S * .045], radius=int(S * .02), fill=CHALK)
    # 노란 동그라미(뽑기 번호)
    cx, cy, r = S * .72, S * .56, S * .13
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=YELLOW, width=int(S * .035))
    # 분필 받침 위 분필
    d.rounded_rectangle([S * .58, S * .855, S * .78, S * .9], radius=int(S * .02), fill=YELLOW)
    return im.resize((size, size), Image.LANCZOS)
icon(192).save(f'{out}/icon-192.png')
icon(512).save(f'{out}/icon-512.png')
icon(180, rounded=False).convert('RGB').save(f'{out}/icon-180.png')
