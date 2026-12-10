# 로봇 코비의 탈출 공장 그림 넣기: PNG → WebP
# 사용법: python3 tools/escape-factory/convert_assets.py <png가 있는 폴더>
#   폴더 안에 factory.png, kobi.png, room-order.png, room-pixel.png, room-loop.png, room-bug.png, key.png, (도전) vault.png, key2.png 를 두고 돌려요.
#   없는 그림은 건너뛰어요.
#   배경 그림(factory, room-*, vault)은 1536×1024로 맞추고, kobi·key·key2는 테두리와 이어진 흰 배경을 투명하게 바꿔요.
import sys, os
from collections import deque
from PIL import Image

src = sys.argv[1]
out = os.path.join(os.path.dirname(__file__), "../../escape-factory/assets")
BACKS = ["factory", "room-order", "room-pixel", "room-loop", "room-bug", "vault"]
CUTOUTS = ["kobi", "key", "key2"]

def cover(im, w=1536, h=1024):
    s = max(w / im.width, h / im.height)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    l, t = (im.width - w) // 2, (im.height - h) // 2
    return im.crop((l, t, l + w, t + h))

def white_to_clear(im, tol=28):
    # 가장자리에서 시작해 이어진 흰색만 지워요(로봇 눈 같은 안쪽 흰색은 남아요)
    im = im.convert("RGBA"); px = im.load(); W, H = im.size
    near = lambda p: p[3] > 0 and all(255 - c <= tol for c in p[:3])
    seen = bytearray(W * H); q = deque()
    for x in range(W): q.extend([(x, 0), (x, H - 1)])
    for y in range(H): q.extend([(0, y), (W - 1, y)])
    while q:
        x, y = q.popleft()
        if not (0 <= x < W and 0 <= y < H) or seen[y * W + x]: continue
        seen[y * W + x] = 1
        if not near(px[x, y]): continue
        px[x, y] = (255, 255, 255, 0)
        q.extend([(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)])
    bbox = im.getbbox()
    return im.crop(bbox) if bbox else im

for name in BACKS + CUTOUTS:
    p = os.path.join(src, name + ".png")
    if not os.path.exists(p): print("없음:", p); continue
    im = Image.open(p)
    if name in BACKS: im = cover(im.convert("RGB")); im.save(os.path.join(out, name + ".webp"), "WEBP", quality=82)
    else:
        im = white_to_clear(im)
        if max(im.size) > 768: im.thumbnail((768, 768), Image.LANCZOS)
        im.save(os.path.join(out, name + ".webp"), "WEBP", quality=88)
    print("만듦:", name + ".webp", im.size)
