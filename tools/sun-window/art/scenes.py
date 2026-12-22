"""햇살 유리창 공방: 이미 있는 마을 그림을 겹쳐 유리창 장면 20장을 만든다.
사용법: python3 tools/sun-window/art/scenes.py   (pip install pillow numpy scipy)
그림은 hangul-town/img 와 tools/sun-window/art/src(장터 지도에서 옮겨 온 그림)에서 읽고, 결과는 math/sun-window/img/windows/ 에 둔다.
고치면 check_art.py 로 그림이 조각마다 달라 보이는지, 다시 끼웠을 때 원래 장면이 되는지 확인한다."""
import os, sys, json, subprocess, functools
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.join(HERE, "../../..")
H = os.path.join(REPO, "hangul-town/img/"); SRC = os.path.join(HERE, "src/"); OUT = os.path.join(REPO, "math/sun-window/img/windows")
CELL = 128
def puzzles():
    js = "const P=require('./math/sun-window/js/puzzles.js'),R=require('./math/sun-window/js/rules.js');console.log(JSON.stringify(P.PUZZLES.map(q=>({...q,...R.size(q),place:R.placeOf(q),clear:R.isClear(q)}))))"
    return {q["id"]: q for q in json.loads(subprocess.check_output(["node", "-e", js], cwd=REPO))}
P = puzzles()
FLIP = {"S": None, "LR": Image.FLIP_LEFT_RIGHT, "UD": Image.FLIP_TOP_BOTTOM, "R90": Image.ROTATE_270, "R180": Image.ROTATE_180, "R270": Image.ROTATE_90}
BACK = {"S": "S", "LR": "LR", "UD": "UD", "R90": "R270", "R180": "R180", "R270": "R90"}
move = lambda im, m: im if m == "S" else im.transpose(FLIP[m])

@functools.lru_cache(None)
def sprite(p):
    im = Image.open(H + p if "/" in p else SRC + p + ".webp").convert("RGBA")
    return clean(im, p)
def clean(im, p):
    """오려 낸 그림 안쪽에 남은 흰 바탕을 지우고, 건물 아래 땅의 밝은 테두리는 배경에 번지게 한다.
    흰 카드나 닭은 건드리지 않게 이름을 적은 그림, 적은 곳만."""
    a = np.asarray(im).astype(float).copy(); h, w = a.shape[:2]; Y, X = np.mgrid[:h, :w] / np.array([h, w]).reshape(2, 1, 1)
    if p in WHITE:
        area, (x0, y0, x1, y1) = WHITE[p]; low, spread = a[..., :3].min(2), np.ptp(a[..., :3], axis=2)
        white = (low > 222) & (spread < 22) & (a[..., 3] > 40) & (X > x0) & (X < x1) & (Y > y0) & (Y < y1); lab, n = nd.label(white); size = nd.sum(white, lab, range(1, n + 1))
        big = np.isin(lab, [i + 1 for i, v in enumerate(size) if v > area]); big = nd.binary_dilation(big, iterations=2) & (low > 190); a[..., 3] *= 1 - np.clip(nd.gaussian_filter(big.astype(float), .7) * 1.3, 0, 1)
    if p in GROUND:
        solid = np.pad(a[..., 3] > 128, 1); d = nd.distance_transform_edt(solid)[1:-1, 1:-1]; soft = np.clip((d - 1) / 11, 0, 1); k = np.clip((Y - GROUND[p]) / .06, 0, 1); a[..., 3] *= 1 - k * (1 - soft)
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGBA")
WHITE = {"places/cart.webp": (60, (0, .5, 1, 1)), "orchard": (14, (.2, .1, .9, .6)), "henhouse": (8, (.42, .2, 1, .42)), "bridge": (30, (0, 0, 1, 1))}
GROUND = {"dairy": .84, "orchard": .8, "henhouse": .86, "stall": .84, "mill": .86, "bridge": .86, "school": .9, "places/postoffice.webp": .93, "places/busstop.webp": .86, "places/firestation.webp": .9, "places/playground.webp": .84, "places/greenhouse.webp": .9, "places/cart.webp": .9}
SKY = ("bg/street.webp", (.05, 0, .95, .86)); GRASS = ("bg/town.webp", (0, 0, .42, .42)); WOOD = ("bg/table.webp", (0, 0, 1, 1))
# 장면: (배경과 자를 곳, [(그림, 가운데 x, 바닥 y, 너비)]) 모두 0~1 비율
SC = {
    "library-1": (GRASS, [("deco/tree.webp", .62, .93, .72), ("customers/boy.webp", .2, .97, .17)]),
    "library-2": (GRASS, [("bridge", .5, .98, .95)]),
    "library-3": (SKY, [("places/playground.webp", .55, .86, .86), ("customers/girl_happy.webp", .15, .98, .26)]),
    "library-4": (GRASS, [("school", .52, .95, .9)]),
    "library-5": (GRASS, [("deco/tree_yellow.webp", .36, .92, .68), ("things/fallenleaf.webp", .8, .98, .36)]),
    "post-1": (SKY, [("places/postoffice.webp", .6, .93, .62), ("people/mailcarrier.webp", .17, .98, .2)]),
    "post-2": (SKY, [("places/busstop.webp", .5, .95, .86)]),
    "post-3": (WOOD, [("things/bouquet.webp", .40, .95, .44), ("things/card.webp", .80, .92, .44)]),
    "post-4": (SKY, [("places/firestation.webp", .6, .96, .64), ("people/firefighter.webp", .15, .98, .24)]),
    "post-5": (GRASS, [("mill", .52, .95, .84)]),
    "greenhouse-1": (GRASS, [("things/tulip.webp", .3, .99, .46), ("things/tulip.webp", .78, 1.02, .36)]),
    "greenhouse-2": (WOOD, [("things/cactus.webp", .3, .97, .33), ("things/herb.webp", .72, .97, .42)]),
    "greenhouse-3": (SKY, [("things/rose.webp", .3, 1.0, .5), ("deco/roses.webp", .74, .98, .56)]),
    "greenhouse-4": (GRASS, [("deco/bells.webp", .5, .99, 1.0), ("things/ball.webp", .12, .97, .14)]),
    "greenhouse-5": (GRASS, [("places/greenhouse.webp", .57, .95, .68), ("people/florist.webp", .13, .98, .19)]),
    "market-1": (SKY, [("places/cart.webp", .56, .93, .78), ("people/farmer.webp", .14, .98, .25)]),
    "market-2": (GRASS, [("dairy", .52, .96, .94)]),
    "market-3": (GRASS, [("orchard", .46, .88, .84), ("apple", .8, .98, .32)]),
    "market-4": (GRASS, [("henhouse", .5, .92, .92), ("egg", .17, .98, .26)]),
    "market-5": (SKY, [("stall", .55, .9, .76), ("customers/grandma_happy.webp", .16, .98, .27)]),
}
def scene(pid, s=CELL):
    q = P[pid]; W, HH = q["W"] * s, q["H"] * s; (bg, box), items = SC[pid]
    b = Image.open(H + bg).convert("RGB"); w, h = b.size; b = b.crop((int(box[0] * w), int(box[1] * h), int(box[2] * w), int(box[3] * h))); w, h = b.size; r = W / HH
    if w / h > r: n = int(h * r); b = b.crop(((w - n) // 2, 0, (w - n) // 2 + n, h))
    else: b = b.crop((0, 0, w, min(h, int(w / r))))
    im = b.resize((W, HH), Image.LANCZOS).convert("RGBA")
    for p, cx, by, ww in items:
        c = sprite(p); k = min(ww * W / c.width, HH * .97 / c.height); c = c.resize((round(c.width * k), round(c.height * k)), Image.LANCZOS)
        if k > 1.15: c.putalpha(c.getchannel("A")); rgb = c.convert("RGB").filter(ImageFilter.UnsharpMask(1.6, 70, 2)); rgb.putalpha(c.getchannel("A")); c = rgb
        im.alpha_composite(c, (max(0, int(cx * W - c.width / 2)), max(0, int(by * HH - c.height)))) if cx * W + c.width / 2 <= W + c.width else None
    return im.convert("RGB")
def cells(q, key): return [(x, y) for y, r in enumerate(q["answer"]) for x, k in enumerate(r) if k == key]
if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True); total = 0
    for pid in sys.argv[1:] or P:
        f = f"{OUT}/{pid}.webp"; scene(pid).save(f, quality=84, method=6); total += os.path.getsize(f)
    print("장면", len(sys.argv[1:] or P), "장", total // 1024, "KB")
