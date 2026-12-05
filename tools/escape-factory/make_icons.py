# 로봇 코비의 탈출 공장 아이콘 만들기
# 사용법: python3 tools/escape-factory/make_icons.py escape-factory/icons
from PIL import Image, ImageDraw
import sys
out = sys.argv[1]
INK = (38, 70, 83, 255)

def icon(size, rounded=True):
    S = size * 4
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    bg = (255, 210, 63, 255)
    if rounded: d.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * .22), fill=bg)
    else: d.rectangle([0, 0, S, S], fill=bg)
    u = S / 100
    # 톱니바퀴 뒤 배경
    import math
    cx, cy = 78 * u, 24 * u
    for i in range(8):
        a = i / 8 * math.tau
        x, y = cx + math.cos(a) * 12 * u, cy + math.sin(a) * 12 * u
        d.ellipse([x - 4 * u, y - 4 * u, x + 4 * u, y + 4 * u], fill=(244, 162, 97, 255))
    d.ellipse([cx - 11 * u, cy - 11 * u, cx + 11 * u, cy + 11 * u], fill=(244, 162, 97, 255))
    d.ellipse([cx - 4 * u, cy - 4 * u, cx + 4 * u, cy + 4 * u], fill=bg)
    # 안테나
    d.line([50 * u, 26 * u, 50 * u, 14 * u], fill=INK, width=int(4 * u))
    d.ellipse([44 * u, 8 * u, 56 * u, 20 * u], fill=(255, 93, 93, 255), outline=INK, width=int(3 * u))
    # 머리
    d.rounded_rectangle([18 * u, 26 * u, 82 * u, 80 * u], radius=int(16 * u), fill=(127, 214, 201, 255), outline=INK, width=int(4 * u))
    d.rounded_rectangle([27 * u, 36 * u, 73 * u, 68 * u], radius=int(11 * u), fill=INK)
    for ex in (39, 61):
        d.ellipse([(ex - 7) * u, 45 * u, (ex + 7) * u, 59 * u], fill=(255, 255, 255, 255))
        d.ellipse([(ex - 2) * u, 50 * u, (ex + 4) * u, 56 * u], fill=INK)
    d.arc([42 * u, 56 * u, 58 * u, 66 * u], 20, 160, fill=(255, 210, 63, 255), width=int(3 * u))
    # 열쇠
    d.ellipse([10 * u, 76 * u, 28 * u, 94 * u], fill=(255, 255, 255, 255), outline=INK, width=int(3 * u))
    d.rounded_rectangle([26 * u, 82 * u, 58 * u, 88 * u], radius=int(3 * u), fill=(255, 255, 255, 255), outline=INK, width=int(2 * u))
    d.rectangle([48 * u, 87 * u, 52 * u, 94 * u], fill=INK)
    return im.resize((size, size), Image.LANCZOS)

icon(192).save(f'{out}/icon-192.png')
icon(512).save(f'{out}/icon-512.png')
icon(180, rounded=False).convert("RGB").save(f'{out}/icon-180.png')
