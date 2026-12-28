"""이야기 기찻길: 땅, 선로, 하늘 색연필 결을 짧은 색연필 선 수천 개로 그려요. 옆으로 이어 붙여도 이음매가 없어요.
사용법: python3 tools/story-rail/art/paint.py   (pip install pillow numpy scipy)"""
import os, math, random, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../story-rail/img/"); K = 2
def strokes(W, H, n, col, pos, length, width, ang, seed, wob=2.2):
    """색연필 선: 한 겹마다 조금씩 휘고 옅어요. 왼쪽 끝을 넘은 선은 오른쪽에서 이어져요."""
    rnd = random.Random(seed); acc = np.zeros((H * K, W * K, 4)); lay = Image.new("RGBA", (W * K, H * K)); d = ImageDraw.Draw(lay, "RGBA")
    for _ in range(n):
        x, y = pos(rnd); a = math.radians(rnd.gauss(ang, 6)); L = rnd.uniform(*length); c = col(rnd, x, y); w = rnd.uniform(*width) * K; pts = []
        for i in range(6): t = i / 5 - .5; pts.append((x + math.cos(a) * L * t + rnd.uniform(-wob, wob) * .4, y + math.sin(a) * L * t + rnd.uniform(-wob, wob) * .4))
        for s in (-W, 0, W):
            if min(p[0] for p in pts) + s < W and max(p[0] for p in pts) + s > 0: q = Image.new("RGBA", (1, 1)); d.line([((px + s) * K, py * K) for px, py in pts], fill=c, width=max(1, round(w)), joint="curve")
    return lay
def grain(im, seed, k=.35):
    a = np.asarray(im).astype(float); n = nd.gaussian_filter(np.random.default_rng(seed).normal(0, 1, a.shape[:2]), .9, mode="wrap"); n = n / n.std(); a[..., 3] *= np.clip(1 - k * np.clip(n, 0, 2) * .5, 0, 1); return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGBA")
def save(im, name, q=84): im = im.resize((im.width // K, im.height // K), Image.LANCZOS); f = OUT + name + ".webp"; os.makedirs(os.path.dirname(f), exist_ok=True); im.save(f, quality=q, method=6); print(name, im.size, os.path.getsize(f) // 1024, "KB")
def ground():
    W, H = 900, 200; src = np.asarray(Image.open(OUT + "scenes/calm.webp").convert("RGBA")).astype(float); row = src[-10:, 400:1000, :3].reshape(-1, 3); base = np.median(row, 0); print("풀빛", base)
    for tag, B, deep, lite in (("", base, base * np.array([.80, .90, .72]), base * .45 + np.array([255, 255, 215]) * .55), ("_s", np.array([250, 250, 252.]), np.array([190, 194, 206.]), np.array([252, 252, 253.]))):
        solid = np.zeros((H * K, W * K, 4)); solid[..., :3] = B; y = np.arange(H * K) / K; solid[..., 3] = (255 * np.clip(1 - (y - 26) / 70, 0, 1) ** 1.2)[:, None]; im = Image.fromarray(solid.astype(np.uint8), "RGBA")
        def pos(r): return r.uniform(0, W), min(H - 14, abs(r.gauss(0, 62)))
        def col(r, x, yy): c = [B, deep, lite][r.choices([0, 1, 2], [5, 3, 2])[0]]; f = max(0, 1 - yy / (H - 10)); return tuple(int(v) for v in c) + (int(r.uniform(70, 150) * f ** .7),)
        im.alpha_composite(strokes(W, H, 3400 if not tag else 1500, col, pos, (26, 74), (1.6, 4.2), -24, 5)); save(grain(im, 3), "track/ground" + tag)
def rail():
    W, H, step = 480, 64, 40; rnd = random.Random(4)
    for tag, wood, wood2, steel, steel2 in (("", (196, 148, 104), (168, 120, 80), (150, 158, 176), (214, 220, 232)), ("_s", (246, 246, 249), (214, 217, 226), (238, 240, 245), (253, 253, 254))):
        L = [Image.new("RGBA", (W * K, H * K)) for _ in range(6)]; D = [ImageDraw.Draw(l) for l in L]; ink = (66, 70, 84, 255); r = random.Random(9)  # 면, 결, 선을 층으로 나눠 겹쳐요: 침목 셋, 레일 셋
        def hand(d, pts, w, c, n=2):  # 연필로 두 번 그은 선
            for j in range(n):
                q = []
                for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
                    m = max(2, int(math.hypot(x1 - x0, y1 - y0) / 9))
                    for i in range(m): t = i / m; q.append(((x0 + (x1 - x0) * t + r.uniform(-.5, .5)) * K, (y0 + (y1 - y0) * t + r.uniform(-.5, .5) + j * .7) * K))
                q.append((pts[-1][0] * K, pts[-1][1] * K)); d.line(q, fill=c[:3] + (c[3] if j == 0 else c[3] // 2,), width=round(w * K), joint="curve")
        for i in range(W // step):  # 침목
            x = i * step + 7; a, b = r.uniform(-1, 1), r.uniform(-1, 1); box = [(x + a, 25), (x + 24 + a, 24), (x + 27 + b, 53 + b), (x - 3 + b, 54)]; D[0].polygon([(p * K, q * K) for p, q in box], fill=wood + (255,))
            for _ in range(16): yy = r.uniform(27, 51); xx = r.uniform(x + 1, x + 16); D[1].line([(xx * K, yy * K), ((xx + r.uniform(5, 9)) * K, (yy - 1.5) * K)], fill=wood2 + (r.randint(60, 140),), width=K * 2)
            hand(D[2], box + [box[0]], 1.5, ink)
        for y, h in ((17, 9), (38, 11)):  # 레일 두 줄
            D[3].rectangle([0, y * K, W * K, (y + h) * K], fill=steel + (255,)); D[3].rectangle([0, (y + 1.5) * K, W * K, (y + h * .42) * K], fill=steel2 + (255,))
            for i in range(120): x = r.uniform(0, W - 14); D[4].line([(x * K, (y + h * .8) * K), ((x + r.uniform(6, 13)) * K, (y + h * .62) * K)], fill=ink[:3] + (r.randint(18, 48),), width=K)
            for yy in (y, y + h): hand(D[5], [(0, yy), (W, yy)], 1.7, ink)
        im = L[0]
        for l in L[1:]: im.alpha_composite(l)
        save(im, "track/rail" + tag, 88)
def hatch():
    W = H = 420; pos = lambda r: (r.uniform(0, W), r.uniform(0, H)); acc = Image.new("RGBA", (W * K, H * K))
    for s in range(3):
        l = strokes(W, H, 260, lambda r, x, y: (255, 255, 255, r.randint(26, 80)), pos, (60, 150), (2, 6), -32, 20 + s); acc.alpha_composite(l); acc = Image.fromarray(np.roll(np.asarray(acc), H * K // 3, 0))
    save(grain(acc, 8, .8), "track/hatch", 60)
def stars():
    W, H = 900, 420; im = Image.new("RGBA", (W * K, H * K)); d = ImageDraw.Draw(im, "RGBA"); r = random.Random(12)
    for i in range(46):
        x, y, s = r.uniform(14, W - 14), r.uniform(8, H - 10), r.choice([2.2, 3, 3.6, 6, 8]); c = (255, 240, 178, r.randint(170, 250)); pts = []
        if s < 5: d.line([((x - s) * K, y * K), ((x + s) * K, y * K)], fill=c, width=3); d.line([(x * K, (y - s) * K), (x * K, (y + s) * K)], fill=c, width=3); continue
        t0 = r.uniform(-.3, .3)
        for j in range(10): a = t0 - math.pi / 2 + j * math.pi / 5; q = s if j % 2 == 0 else s * .48; pts.append(((x + math.cos(a) * q) * K, (y + math.sin(a) * q) * K))
        d.polygon(pts, fill=c)
    save(im, "track/stars", 70)
import sys
for k in sys.argv[1:] or ["ground", "rail", "hatch", "stars"]: globals()[k]()
