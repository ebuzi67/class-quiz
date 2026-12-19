# 교실 학습 앱 모음 소개 아이콘 만들기 (민트→파랑 동그라미 다이얼)
# 사용법: python3 tools/intro/make_icons.py intro/icons
from PIL import Image, ImageDraw
import sys, math
out = sys.argv[1]
BG = (242, 248, 248, 255)
def grad(S):
    g = Image.new('RGBA', (S, S))
    px = g.load()
    a, b, c = (45, 212, 191), (20, 184, 166), (59, 130, 246)
    for y in range(S):
        for x in range(S):
            t = (x + y) / (2 * S)
            if t < .45: u = t / .45; col = [int(a[k] + (b[k] - a[k]) * u) for k in range(3)]
            else: u = (t - .45) / .55; col = [int(b[k] + (c[k] - b[k]) * u) for k in range(3)]
            px[x, y] = (*col, 255)
    return g
def icon(size, rounded=True):
    S = size * 2
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if rounded: d.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * .22), fill=BG)
    else: d.rectangle([0, 0, S, S], fill=BG)
    # 다이얼 위 작은 점 5개
    cx, cy, R = S / 2, S * .60, S * .33
    cols = [(139, 124, 246), (20, 184, 166), (255, 138, 101), (20, 184, 166), (139, 124, 246)]
    for k, ang in enumerate((-80, -40, 0, 40, 80)):
        r = math.radians(ang); x = cx + R * math.sin(r); y = cy - R * math.cos(r); rr = S * .055
        d.ellipse([x - rr, y - rr, x + rr, y + rr], fill=cols[k])
    # 가운데 그라데이션 동그라미
    r = S * .2
    mask = Image.new('L', (S, S), 0); ImageDraw.Draw(mask).ellipse([cx - r, cy - r, cx + r, cy + r], fill=255)
    im.paste(grad(S), (0, 0), mask)
    ri = r * .4
    d.ellipse([cx - ri, cy - ri, cx + ri, cy + ri], fill=(255, 255, 255, 255))
    return im.resize((size, size), Image.LANCZOS)
icon(192).save(f'{out}/icon-192.png')
icon(512).save(f'{out}/icon-512.png')
icon(180, rounded=False).convert('RGB').save(f'{out}/icon-180.png')
