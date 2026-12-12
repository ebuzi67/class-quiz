# 별사탕 점프랜드 아이콘 만들기 (게임 속 콩이 글자 지도를 그대로 써요)
# 사용법: python3 tools/jumpland/make_icons.py jumpland/icons
import re, sys
from PIL import Image, ImageDraw

out = sys.argv[1]
src = open('jumpland/js/sprites.js', encoding='utf-8').read()
top = re.search(r'var KONGI_TOP = \[(.*?)\];', src, re.S).group(1)
kongi = re.findall(r'"([^"]+)"', top) + ['.....44..44.....']
star = re.findall(r'"([^"]+)"', re.search(r'SPRITE_MAPS\.star = \[(.*?)\];', src, re.S).group(1))
COL = {'1': (168, 230, 226), '2': (255, 232, 163), '3': (255, 127, 107), '4': (43, 45, 92), '5': (139, 209, 124)}

def paint(d, rows, ox, oy, px):
    for y, row in enumerate(rows):
        for x, c in enumerate(row):
            if c in COL:
                d.rectangle([ox + x * px, oy + y * px, ox + (x + 1) * px - 1, oy + (y + 1) * px - 1], fill=COL[c])

def icon(size, rounded=True):
    S = 32 * 16  # 32칸 격자로 그린 뒤 줄여요
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if rounded: d.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * .22), fill=COL['1'])
    else: d.rectangle([0, 0, S, S], fill=COL['1'])
    px = 16
    d.rectangle([0, 25 * px, S, S], fill=COL['2'])        # 땅
    d.rectangle([0, 25 * px, S, 26 * px - 1], fill=COL['4'])
    if rounded:  # 둥근 모서리 밖은 다시 투명하게
        mask = Image.new('L', (S, S), 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * .22), fill=255)
        im.putalpha(mask)
        d = ImageDraw.Draw(im)
    paint(d, kongi, 4 * px, 9 * px, px)            # 콩이 (16칸)
    paint(d, star, 20 * px, 4 * px, px)            # 별사탕 (12칸)
    return im.resize((size, size), Image.NEAREST if size % 32 == 0 else Image.LANCZOS)

icon(192).save(f'{out}/icon-192.png')
icon(512).save(f'{out}/icon-512.png')
icon(180, rounded=False).convert('RGB').save(f'{out}/icon-180.png')
