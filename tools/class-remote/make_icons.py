# 우리반 수업 리모컨 아이콘 만들기 (남색 판 + 하늘색 리모컨 + 노란 단추)
# 사용법: python3 tools/class-remote/make_icons.py class-remote/icons
from PIL import Image, ImageDraw
import sys
out = sys.argv[1]
NAVY = (35, 57, 91, 255); SKY = (63, 158, 232, 255); YELLOW = (255, 201, 77, 255); PAPER = (243, 246, 251, 255)
def icon(size, rounded=True):
    S = size * 4
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if rounded: d.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * .22), fill=NAVY)
    else: d.rectangle([0, 0, S, S], fill=NAVY)
    # 전파 두 줄
    for i, r in enumerate((.17, .27)):
        cx, cy = S * .5, S * .25
        d.arc([cx - S * r, cy - S * r, cx + S * r, cy + S * r], 215, 325, fill=YELLOW, width=int(S * .04))
    # 리모컨 몸통
    d.rounded_rectangle([S * .33, S * .3, S * .67, S * .88], radius=int(S * .09), fill=SKY)
    # 큰 노란 단추
    cx, cy, r = S * .5, S * .45, S * .08
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=YELLOW)
    # 작은 단추 4개
    for row in range(2):
        for col in range(2):
            x = S * (.41 + col * .18); y = S * (.62 + row * .12); r = S * .035
            d.ellipse([x - r, y - r, x + r, y + r], fill=PAPER)
    return im.resize((size, size), Image.LANCZOS)
icon(192).save(f'{out}/icon-192.png')
icon(512).save(f'{out}/icon-512.png')
icon(180, rounded=False).convert('RGB').save(f'{out}/icon-180.png')
