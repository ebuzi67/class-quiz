"""지도 바탕을 붓질로 그린다: 햇살마을 그림지도·기호 지도, 솔숲마을 높낮이 지도, 이웃 마을 지도, 빈 지도.
사용법: python3 tools/market-map/art/paint_maps.py [picture|symbol|height|region|blank ...]   (pip install skia-python scipy pillow numpy)
냇물·길·높이는 market-map/js/data.js 의 칸과 똑같아야 해서, 아래 숫자는 그 파일과 함께 고친다."""
import sys, os, math, random, numpy as np
from PIL import Image
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "../../hangul-town/art"))
from paint_bg import Pic, noise, hexc
import skia
OUT = os.path.join(HERE, "../../../market-map/img/map"); os.makedirs(OUT, exist_ok=True)
C, M, GW, GH = 180, 54, 7, 6; W, H = GW * C + 2 * M, GH * C + 2 * M          # 칸 180px, 종이 여백 54px
cx = lambda x: M + (x + .5) * C
cy = lambda y: M + (y + .5) * C
INK = (92, 74, 58)
def spline(P, n=500):
    from scipy.interpolate import CubicSpline
    P = np.array(P, float); t = np.linspace(0, 1, len(P)); tt = np.linspace(0, 1, n); return np.stack([CubicSpline(t, P[:, 0])(tt), CubicSpline(t, P[:, 1])(tt)], 1)
def band(p, P, seed):
    """길이나 냇물까지의 거리와 흐르는 방향"""
    Q = spline(P); G = np.gradient(Q, axis=0); d = np.full((p.h, p.w), 1e9); an = np.zeros((p.h, p.w))
    for i in range(0, 500, 2):
        q = np.hypot(p.X - Q[i, 0], p.Y - Q[i, 1]); m = q < d; d = np.where(m, q, d); an = np.where(m, math.atan2(G[i, 1], G[i, 0]), an)
    return d + noise(p.h, p.w, 70, seed) * 12, an, Q
def river(p, P, w=34, col="#8fbfd8"):
    d, an, Q = band(p, P, 31); n = noise(p.h, p.w, 60, 32)[..., None]
    p.fill(d < w + 10, hexc("#c9bf94"), an, soft=2); p.fill(d < w, np.clip(hexc(col) + n * 34, 0, 255), an, soft=1.5, amp=.8); p.fill(d < w * .35, np.clip(hexc("#a9d0e2") + n * 20, 0, 255), an, soft=5, amp=.7); return d, Q
def road(p, P, w=17, col="#eadcba", edge="#bda979"):
    d, an, Q = band(p, P, 41); p.fill(d < w + 5, hexc(edge), an, soft=1.6); p.fill(d < w, np.clip(hexc(col) + noise(p.h, p.w, 90, 42)[..., None] * 18, 0, 255), an, soft=1.4, amp=.6); return d
def wave(p, Q, seed=3):
    r = random.Random(seed)
    for i in range(20, 480, 26):
        x, y = Q[i]; 
        for _ in range(2):
            a, b = x + r.uniform(-16, 16), y + r.uniform(-10, 10); L = r.uniform(12, 22); p.pencil([(a + t * L, b + math.sin(t * 6.28) * 2.4) for t in np.linspace(0, 1, 7)], (74, 122, 158), 2, alpha=150)
def grid(p, alpha=95, col=(86, 72, 56)):
    r = p.r
    for x in range(GW + 1): dash(p, (M + x * C, M), (M + x * C, M + GH * C), alpha, col)
    for y in range(GH + 1): dash(p, (M, M + y * C), (M + GW * C, M + y * C), alpha, col)
def dash(p, a, b, alpha, col, on=15, off=11):
    L = math.hypot(b[0] - a[0], b[1] - a[1]); u = ((b[0] - a[0]) / L, (b[1] - a[1]) / L); t = 0
    while t < L: e = min(t + on, L); p.pencil([(a[0] + u[0] * t, a[1] + u[1] * t), (a[0] + u[0] * e, a[1] + u[1] * e)], col, 2.3, wob=1, gaps=0, alpha=alpha); t += on + off
def paper(p, name, q=80):
    """종이 가장자리를 손으로 찢은 듯 고르지 않게 하고 얇은 그림자를 붙인다."""
    a = p.sf.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType)[..., :3].astype(float); g = np.random.default_rng(1).normal(0, 1, (p.h, p.w)); a = np.clip(a + (nd.gaussian_filter(g, .8) * 2 + nd.gaussian_filter(g, (.6, 3)) * 1.6)[..., None] * 4.5, 0, 255)
    e = np.minimum.reduce([p.X, p.Y, p.w - 1 - p.X, p.h - 1 - p.Y]) + noise(p.h, p.w, 90, 71) * 13 + noise(p.h, p.w, 16, 72) * 5; al = np.clip((e - 11) / 1.6, 0, 1); rim = np.clip(1 - (e - 11) / 34, 0, 1)[..., None]
    a = a * (1 - rim * .92) + np.array([238, 230, 206]) * rim * .92
    im = Image.fromarray(np.dstack([a, al * 255]).astype(np.uint8), "RGBA"); im.save(f"{OUT}/{name}.webp", quality=q, method=4); print(name, im.size, os.path.getsize(f"{OUT}/{name}.webp") // 1024, "KB")
RIVER = [(cx(4) + 26, -30), (cx(4) - 20, cy(.6)), (cx(4) + 22, cy(1.8)), (cx(4), cy(3)), (cx(4) - 24, cy(4.2)), (cx(4) + 14, cy(5.1)), (cx(4) - 10, H + 30)]
def meadow(p, a="#cfdca9", b="#b4cd8e", seed=2):
    t = (p.Y / p.h)[..., None]; n = (noise(p.h, p.w, 230, seed) + noise(p.h, p.w, 60, seed + 1) * .5)[..., None]; p.fill(np.ones((p.h, p.w), bool), np.clip(hexc(a) * (1 - t) + hexc(b) * t + n * 30, 0, 255), noise(p.h, p.w, 300, seed + 4) * .5)
def patches(p, cells, seed=5):
    """빈 칸에 조각조각 다른 풀빛과 갈아엎은 흙을 얹어 들판처럼 만든다."""
    r = random.Random(seed)
    for x, y in cells:
        ang = r.uniform(-.25, .25); c = r.choice(["#dfe0a6", "#c2d79a", "#d8d59c", "#bcd3a0", "#e2dcae"]); X = (p.X - cx(x)) * math.cos(ang) + (p.Y - cy(y)) * math.sin(ang); Y = -(p.X - cx(x)) * math.sin(ang) + (p.Y - cy(y)) * math.cos(ang)
        n = noise(p.h, p.w, 50, 60 + x * 7 + y) * 16; m = (np.abs(X) + n < r.uniform(56, 76)) & (np.abs(Y) + n < r.uniform(46, 64)); s = np.sin(Y / 5.2)[..., None] * 7; p.fill(m, np.clip(hexc(c) + s, 0, 255), ang, soft=4, amp=.6)
def grass(p, keep, n, seed=4, flowers=True):
    r = random.Random(seed)
    for _ in range(n):
        x, y = r.uniform(24, p.w - 24), r.uniform(24, p.h - 24)
        if keep[int(y), int(x)]: continue
        p.tuft(x, y, r.uniform(9, 15), r.choice([(124, 158, 92), (150, 180, 112), (138, 168, 96)]), r.randint(3, 6))
        if flowers and r.random() < .16:
            c = r.choice([(250, 248, 240), (242, 196, 205), (247, 219, 130), (178, 176, 222)])
            for _ in range(r.randint(1, 4)): p.flower(x + r.gauss(0, 12), y - 9 + r.gauss(0, 4), 2.9, c)
def roads(p, row, col, a, b): return np.minimum(road(p, [(-30, cy(row) + 10), (cx(1), cy(row) - 6), (cx(3), cy(row) + 6), (cx(5), cy(row) - 4), (W + 30, cy(row) + 8)]), road(p, [(cx(col) + 4, cy(a)), (cx(col) - 8, cy((a * 2 + b) / 3)), (cx(col) + 8, cy((a + b * 2) / 3)), (cx(col), cy(b))]))
def do_picture():
    p = Pic(W, H, 3); meadow(p); used = {(0, 0), (6, 0), (1, 1), (2, 1), (3, 1), (5, 1), (6, 2), (0, 3), (2, 3), (5, 3), (3, 4), (6, 4), (0, 5), (2, 5), (3, 5), (5, 5)}
    patches(p, [(x, y) for x in range(7) for y in range(6) if x != 4 and y != 3 and (x, y) not in used and (x + y) % 2 == 0]); r1, Q = river(p, RIVER); r2 = roads(p, 3, 2, 1, 5)
    p.paint(((56, 1), (26, 1), (12, .6)), 6); wave(p, Q); grass(p, (r1 < 46) | (r2 < 24), 420); grid(p); paper(p, "haessal")
def do_blank():
    p = Pic(W, H, 9); meadow(p, "#d6dfb0", "#bdd296", 12); patches(p, [(x, y) for x in range(7) for y in range(6) if y != 3 and x != 3 and (x * 3 + y * 5) % 4 == 0], 8); r2 = roads(p, 3, 3, 0, 5)
    p.paint(((56, 1), (26, 1), (12, .6)), 6); grass(p, r2 < 24, 460, 14); grid(p); paper(p, "blank")
def do_symbol():
    p = Pic(W, H, 5); n = (noise(H, W, 260, 2) + noise(H, W, 50, 3) * .4)[..., None]; p.fill(np.ones((H, W), bool), np.clip(hexc("#eee9d3") + n * 16, 0, 255), noise(H, W, 300, 6) * .4)
    for x, y, c in [(0, 0, "#cfdcb4"), (6, 2, "#cfdcb4"), (5, 5, "#dfe3b4"), (2, 5, "#e2e0b8"), (0, 5, "#e6dcb8"), (3, 5, "#e6dcb8"), (5, 1, "#d9e2bd")]:
        d = np.hypot((p.X - cx(x)) / 1.08, p.Y - cy(y)) + noise(H, W, 60, x * 9 + y) * 22; p.fill(d < 84, hexc(c), .1, soft=9, amp=.5)
    r1, Q = river(p, RIVER, 28, "#9cc4dc"); r2 = roads(p, 3, 2, 1, 5); p.paint(((56, 1), (26, 1), (12, .5)), 3.6)
    for off in (-19, 19):
        p.pencil([(x, cy(3) + off + 7 * math.sin(x / 210)) for x in range(20, W - 20, 14) if abs(x - cx(4)) > 52], (120, 98, 72), 2.4, alpha=170)
    grid(p, 125); paper(p, "haessal_symbol")
HIGH = ["1233321", "1223221", "0122210", "0011100", "0000000", "0000000"]
def do_height():
    p = Pic(W, H, 6); h = np.array([[int(c) for c in r] for r in HIGH], float); g = np.pad(h, 1, mode="edge"); yy = (p.Y - M) / C + .5; xx = (p.X - M) / C + .5
    z = nd.map_coordinates(g, [np.clip(yy, 0, GH + 1), np.clip(xx, 0, GW + 1)], order=1, mode="nearest"); z = nd.gaussian_filter(z, 13); z += noise(H, W, 120, 21) * .10
    lv = np.clip(np.round(z), 0, 3).astype(int); cols = ["#b9d08f", "#ead58a", "#cfa06a", "#9a6a4a"]; n = noise(H, W, 90, 22)[..., None]
    for y in range(GH):
        for x in range(GW):
            box = lv[int(cy(y) - 34):int(cy(y) + 34), int(cx(x) - 34):int(cx(x) + 34)]; assert (box == int(h[y, x])).mean() > .8, (x, y, h[y, x], np.bincount(box.ravel()))
    gy, gx = np.gradient(nd.gaussian_filter(z, 20)); ang = np.arctan2(gy, gx) + math.pi / 2; ref = np.stack([hexc(c) for c in cols])[lv] + n * 20
    p.ref = ref.astype(float); p.ang = np.where(np.hypot(gx, gy) > .0008, ang, .1); p.amp = np.ones((H, W)) * .7
    R = [(cx(4) + 10, cy(1.9)), (cx(4) - 18, cy(2.7)), (cx(4) + 14, cy(3.4)), (cx(4), cy(4)), (cx(4) - 16, cy(4.8)), (cx(4) + 8, H + 30)]; r1, Q = river(p, R, 24, "#8fbfd8"); r2 = roads(p, 4, 3, 1, 5); p.paint(((56, 1), (26, 1), (12, .6)), 5)
    # 높이가 같은 곳을 이은 선
    for k, w, a in ((.5, 3, 170), (1.5, 3, 190), (2.5, 3.2, 210), (1, 1.6, 90), (2, 1.6, 90)):
        e = (z > k) ^ nd.binary_erosion(z > k, iterations=1); lab, m = nd.label(e, np.ones((3, 3)))
        for i in range(1, m + 1):
            ys, xs = np.where(lab == i)
            if len(ys) < 60: continue
            pts = list(zip(xs.tolist(), ys.tolist())); idx = {q: 1 for q in pts}; cur = pts[0]; line = [cur]; del idx[cur]
            while idx:
                best = None
                for R0 in (1, 2, 3):
                    c = [(cur[0] + dx, cur[1] + dy) for dx in range(-R0, R0 + 1) for dy in range(-R0, R0 + 1) if (cur[0] + dx, cur[1] + dy) in idx]
                    if c: best = min(c, key=lambda q: (q[0] - cur[0]) ** 2 + (q[1] - cur[1]) ** 2); break
                if best is None:
                    p.pencil(line[::7], (96, 66, 44), w, wob=.8, gaps=0, alpha=a); cur = next(iter(idx)); line = [cur]; del idx[cur]; continue
                cur = best; line.append(cur); del idx[cur]
            p.pencil(line[::7], (96, 66, 44), w, wob=.8, gaps=0, alpha=a)
    wave(p, Q); grass(p, (r1 < 40) | (r2 < 24) | (lv > 0), 150, 8); grid(p, 120, (70, 56, 44)); paper(p, "solsup")
def do_region():
    w, h = 1500, 1080; p = Pic(w, h, 12); meadow(p, "#cddcab", "#bdd296", 22); n = noise(h, w, 140, 5)
    # 북쪽 산
    prof = 330 + 40 * np.sin(p.X[0] / 170) + 26 * np.sin(p.X[0] / 61 + 1)
    for k, (c, off, amp) in enumerate([("#c9cf96", 70, 1), ("#d9c184", 0, 1), ("#c39a68", -95, 1)]):
        m = (p.Y + n * 46 < prof + off - (np.abs(p.X - w * .52) / w) ** 2 * 520); p.fill(m, np.clip(hexc(c) + n[..., None] * 22, 0, 255), np.arctan(np.gradient(prof))[None, :] * np.ones((h, 1)), soft=2)
    # 동쪽 너른 들
    for i in range(7):
        for j in range(4):
            X, Y = 1010 + i * 82 + j * 14, 480 + j * 92; m = (np.abs(p.X - X) + n * 12 < 34) & (np.abs(p.Y - Y) + n * 12 < 38); p.fill(m, hexc(["#e6dd9c", "#c4d890", "#dccf94"][(i * 2 + j) % 3]), .05 * j, soft=3, amp=.6)
    # 서쪽 바다
    sea = p.X + n * 60 + 34 * np.sin(p.Y / 120) < 250; p.fill(p.X + n * 60 + 34 * np.sin(p.Y / 120) < 292, hexc("#ead9ae"), 1.5, soft=3); t = np.clip(p.X / 260, 0, 1)[..., None]; p.fill(sea, np.clip(hexc("#6fa9ca") * (1 - t) + hexc("#a5d0df") * t + n[..., None] * 20, 0, 255), .05, soft=3)
    d1, _, Q = band(p, [(840, 300), (800, 470), (870, 640), (800, 860), (840, 1110)], 31); p.fill(d1 < 20, hexc("#c9bf94"), 1.5, soft=2); p.fill(d1 < 14, hexc("#8fbfd8"), 1.5, soft=1.5)
    rd = [road(p, [(330, 560), (470, 640), (600, 700), (760, 740)], 10), road(p, [(760, 738), (738, 630), (720, 520), (770, 400), (750, 300)], 10), road(p, [(758, 740), (930, 720), (1080, 640), (1210, 590)], 10)]
    p.paint(((60, 1), (28, 1), (13, .6)), 6); r = random.Random(4)
    for _ in range(46):
        x, y = r.uniform(20, 215), r.uniform(40, h - 40); L = r.uniform(20, 38); p.pencil([(x + t * L, y + math.sin(t * 6.28) * 3) for t in np.linspace(0, 1, 9)], (56, 108, 146), 2.2, alpha=150)
    grass(p, sea | (p.X < 310) | (p.Y < 400) | (np.minimum.reduce([d1] + rd) < 22), 240, 6)
    T = Image.open(os.path.join(HERE, "../../../hangul-town/img/deco/tree.webp")).convert("RGBA"); arr = p.sf.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType); im = Image.fromarray(arr[..., :3]).convert("RGBA")
    for y in sorted(r.uniform(70, 330) for _ in range(34)):
        x = r.uniform(330, 1420); 
        if 560 < x < 960 and y > 60: continue
        k = r.randint(46, 74); im.alpha_composite(T.resize((k, k), Image.LANCZOS), (int(x - k / 2), int(y - k)))
    p.sf.getCanvas().drawImage(skia.Image.fromarray(np.asarray(im).copy(), colorType=skia.kRGBA_8888_ColorType), 0, 0); paper(p, "region")
if __name__ == "__main__":
    for n in sys.argv[1:] or ["picture", "symbol", "height", "region", "blank"]: globals()["do_" + n]()
