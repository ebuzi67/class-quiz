"""배경 그림을 붓질로 그린다: 마을 들판(가로·세로), 거리, 나무 작업대, 작은 꾸밈.
사용법: python3 tools/hangul-town/art/paint_bg.py [town|town_tall|street|table|deco ...]   (pip install skia-python scipy pillow)
밑그림 색을 정한 뒤, 굵은 붓에서 가는 붓 순서로 수천 번 붓질해 과슈 그림처럼 만들고 색연필 선과 종이 결을 얹는다."""
import sys, os, math, random, numpy as np, skia
from PIL import Image, ImageFilter
from scipy import ndimage as nd
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../hangul-town/img")
def hexc(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)
def noise(h, w, s, seed, o=3):
    r = np.random.default_rng(seed); out = np.zeros((h, w)); amp = 1
    for k in range(o):
        g = r.random((max(2, int(h / s) + 3), max(2, int(w / s) + 3)))
        z = nd.zoom(g, (h / (g.shape[0] - 2), w / (g.shape[1] - 2)), order=3)[:h, :w]; out += (z - .5) * amp; amp *= .5; s /= 2.2
    return out
class Pic:
    def __init__(s, w, h, seed=3):
        s.w, s.h = w, h; s.ref = np.zeros((h, w, 3)); s.ang = np.zeros((h, w)); s.amp = np.ones((h, w)); s.r = random.Random(seed); s.lines = []
        s.Y, s.X = np.mgrid[:h, :w].astype(float)
    def fill(s, mask, col, ang=0, soft=1.2, amp=1):
        m = nd.gaussian_filter(np.asarray(mask, float), soft)[..., None]; s.ref = s.ref * (1 - m) + (col if isinstance(col, np.ndarray) and col.ndim == 3 else np.asarray(col, float)) * m
        s.ang = np.where(m[..., 0] > .5, ang, s.ang); s.amp = np.where(m[..., 0] > .5, amp, s.amp)
    def paint(s, sizes=((64, 1), (30, 1), (14, .55)), jit=7):
        sf = skia.Surface(s.w, s.h); c = sf.getCanvas(); c.clear(skia.Color(*[int(v) for v in s.ref.mean((0, 1))])); r = s.r
        blur = nd.gaussian_filter(s.ref, (18, 18, 0)); edge = np.abs(s.ref - blur).sum(2)
        for size, dens in sizes:
            step = size * .52; pts = [(x + r.uniform(-.5, .5) * step, y + r.uniform(-.5, .5) * step) for y in np.arange(0, s.h + step, step) for x in np.arange(0, s.w + step, step)]; r.shuffle(pts)
            for x, y in pts:
                xi, yi = min(max(int(x), 0), s.w - 1), min(max(int(y), 0), s.h - 1); e = edge[yi, xi]
                if size < 20 and e < 16 and r.random() > dens * .42: continue
                col = s.ref[yi, xi]; am = s.amp[yi, xi]; dv = r.gauss(0, jit) * am; dh = [r.gauss(0, jit * .45) * am for _ in range(3)]
                a = s.ang[yi, xi] + r.gauss(0, .13); L = size * r.uniform(1.0, 1.9) * (.6 if e > 30 else 1); bend = r.gauss(0, .16) * L; ca, sa = math.cos(a), math.sin(a)
                n = max(4, int(size / 2.6)); W = size * (.62 if e > 30 else .8)
                for k in range(n):
                    t = (k + .5) / n - .5; o = t * W; l1 = -L / 2 * r.uniform(.82, 1.05); l2 = L / 2 * r.uniform(.72, 1.08); bv = r.gauss(0, 3.4) * am - abs(t) * 5 * am
                    q = [min(255, max(0, int(v + dv + d + bv))) for v, d in zip(col, dh)]
                    P = lambda u, v: (x + u * ca - v * sa, y + u * sa + v * ca)
                    p = skia.Path(); p.moveTo(*P(l1, o)); p.quadTo(*P(0, o + bend), *P(l2, o))
                    c.drawPath(p, skia.Paint(Color=skia.Color(*q, int(r.uniform(120, 225))), Style=skia.Paint.kStroke_Style, StrokeWidth=W / n * r.uniform(1.1, 2.0), StrokeCap=skia.Paint.kRound_Cap, AntiAlias=True))
        s.c, s.sf = c, sf
    def pencil(s, pts, col, w=2.2, wob=1.3, gaps=.06, alpha=150):
        r = s.r; pts = [np.array(p, float) for p in pts]
        for i in range(len(pts) - 1):
            if r.random() < gaps: continue
            for _ in range(2):
                a, b = pts[i] + [r.gauss(0, wob * .5), r.gauss(0, wob * .5)], pts[i + 1] + [r.gauss(0, wob * .5), r.gauss(0, wob * .5)]
                s.c.drawLine(*a, *b, skia.Paint(Color=skia.Color(*col, int(alpha * r.uniform(.5, 1))), StrokeWidth=w * r.uniform(.5, 1.15), StrokeCap=skia.Paint.kRound_Cap, AntiAlias=True))
    def tuft(s, x, y, h, col, n=6):
        for _ in range(n):
            a = s.r.gauss(-math.pi / 2, .42); l = h * s.r.uniform(.5, 1.1); x0 = x + s.r.gauss(0, h * .28); p = skia.Path(); p.moveTo(x0, y); p.quadTo(x0 + math.cos(a) * l * .3, y - l * .6, x0 + math.cos(a) * l, y + math.sin(a) * l)
            q = [min(255, max(0, int(v + s.r.gauss(0, 9)))) for v in col]
            s.c.drawPath(p, skia.Paint(Color=skia.Color(*q, 210), Style=skia.Paint.kStroke_Style, StrokeWidth=s.r.uniform(1.4, 2.8), StrokeCap=skia.Paint.kRound_Cap, AntiAlias=True))
    def flower(s, x, y, r0, col):
        for k in range(5):
            a = k * 1.257 + s.r.random(); s.c.drawOval(skia.Rect.MakeXYWH(x + math.cos(a) * r0 - r0 * .62, y + math.sin(a) * r0 * .8 - r0 * .5, r0 * 1.24, r0), skia.Paint(Color=skia.Color(*[int(max(0, min(255, v + s.r.gauss(0, 8)))) for v in col], 235), AntiAlias=True))
        s.c.drawCircle(x, y, r0 * .42, skia.Paint(Color=skia.Color(222, 170, 60, 255), AntiAlias=True))
    def done(s, path, grain=5, q=82, size=None):
        a = s.sf.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType)[..., :3].astype(float)
        g = np.random.default_rng(1).normal(0, 1, (s.h, s.w)); g = nd.gaussian_filter(g, .8) * 2 + nd.gaussian_filter(g, (0.6, 3)) * 1.6
        im = Image.fromarray(np.clip(a + g[..., None] * grain, 0, 255).astype(np.uint8))
        if size: im = im.resize(size, Image.LANCZOS)
        os.makedirs(os.path.dirname(path), exist_ok=True); im.save(path, quality=q, method=4); print(os.path.basename(path), im.size, os.path.getsize(path) // 1024, "KB")
INK = (92, 74, 58)
def sky(p, y1, top="#bcd9ea", low="#eaf1ee"):
    t = np.clip(p.Y / y1, 0, 1)[..., None]; p.fill(p.Y < y1 + 60, hexc(top) * (1 - t) + hexc(low) * t, .02, amp=.7)
    r = random.Random(p.w + p.h); x = r.uniform(40, 200)
    while x < p.w:
        cy = r.uniform(.22, .62) * y1; W = r.uniform(120, 260); m = np.zeros((p.h, p.w)); X = np.clip(p.X, 0, p.w)
        for _ in range(9):
            u = r.gauss(0, .42); R = W * .3 * (1 - min(.75, abs(u) * .8)) * r.uniform(.75, 1.15); m = np.maximum(m, ((p.X - x - u * W) ** 2 + ((p.Y - cy + R * .25) * 1.25) ** 2 < R * R))
        m = m * (p.Y < cy + W * .09 + noise(p.h, p.w, 60, 8) * 14); sh = np.clip((p.Y - cy + W * .1) / (W * .3), 0, 1)[..., None]
        p.fill(m, hexc("#fcfcf8") * (1 - sh) + hexc("#e3e9ea") * sh, .03, soft=5, amp=.5); x += W * r.uniform(1.6, 2.8)
def hills(p, base, layers):
    for k, (col, hgt, seed, wl) in enumerate(layers):
        r = np.random.default_rng(seed); ph = r.random(4) * 6.28; x = p.X[0]; prof = base - hgt * (.62 + .24 * np.sin(x / wl + ph[0]) + .14 * np.sin(x / wl * 2.3 + ph[1]))
        slope = np.arctan(np.gradient(prof)); m = p.Y > prof[None, :]; sh = noise(p.h, p.w, 70, seed + 9)[..., None] * 26
        p.fill(m, np.clip(hexc(col) + sh, 0, 255), slope[None, :] * np.ones((p.h, 1)), soft=1.5); p.prof = [q for q in getattr(p, 'prof', [])] + [prof]
def ridge(p):
    for k, a in enumerate(p.prof):
        seg = []
        for i in range(0, p.w, 13):
            if all(a[i] < b[i] - 1 for b in p.prof[k + 1:]): seg.append((i, a[i]))
            else:
                if len(seg) > 1: p.lines.append((seg, INK, 1.7, 100))
                seg = []
        if len(seg) > 1: p.lines.append((seg, INK, 1.7, 100))
def meadow(p, y0, a="#c9dba9", b="#aecb8b", seed=2):
    t = np.clip((p.Y - y0) / (p.h - y0), 0, 1)[..., None]; n = (noise(p.h, p.w, 230, seed) + noise(p.h, p.w, 60, seed + 1) * .5)[..., None]
    p.fill(p.Y > y0, np.clip(hexc(a) * (1 - t) + hexc(b) * t + n * 30, 0, 255), noise(p.h, p.w, 300, seed + 4) * .5, soft=2)
def lane(p, pts, w):
    """점들을 잇는 모랫길. pts: (x, y), w: 폭 함수(y)"""
    P = np.array(pts, float); t = np.linspace(0, 1, len(P)); tt = np.linspace(0, 1, 500)
    from scipy.interpolate import CubicSpline
    C = np.stack([CubicSpline(t, P[:, 0])(tt), CubicSpline(t, P[:, 1])(tt)], 1); d = np.full((p.h, p.w), 1e9); wd = np.zeros((p.h, p.w)); an = np.zeros((p.h, p.w)); G = np.gradient(C, axis=0)
    for i in range(0, 500, 2):
        q = np.hypot(p.X - C[i, 0], (p.Y - C[i, 1]) * 1.6); m = q < d; d = np.where(m, q, d); wd = np.where(m, w(C[i, 1]), wd); an = np.where(m, math.atan2(G[i, 1], G[i, 0]), an)
    wob = noise(p.h, p.w, 46, 31) * 17; m = d + wob < wd; n = noise(p.h, p.w, 120, 33)[..., None]
    p.fill(d + wob < wd + 9, hexc("#b9b286"), an, soft=2); p.fill(m, np.clip(hexc("#ead9b6") + n * 26, 0, 255), an, soft=1.5, amp=.7)
    return m
def detail(p, y0, keep, n=520, seed=4):
    ridge(p); r = random.Random(seed)
    for pts, col, w, al in p.lines: p.pencil(pts, col, w, alpha=al)
    for _ in range(n):
        x, y = r.uniform(0, p.w), r.uniform(y0 + 6, p.h); k = .45 + .8 * (y - y0) / (p.h - y0)
        if keep[min(int(y), p.h - 1), min(int(x), p.w - 1)]: continue
        dk = r.random() < .5; p.tuft(x, y, 15 * k, (124, 158, 92) if dk else (150, 180, 112), r.randint(3, 7))
        if r.random() < .16:
            c = r.choice([(250, 248, 240), (242, 196, 205), (247, 219, 130), (178, 176, 222)])
            for _ in range(r.randint(1, 4)): p.flower(x + r.gauss(0, 14 * k), y - 13 * k + r.gauss(0, 5 * k), 3.6 * k, c)
def town(w, h, hor, lanes, name, conn):
    p = Pic(w, h); sky(p, hor); hills(p, hor + 14, [("#a9c6cd", 118, 3, 210), ("#9fc0b0", 82, 8, 150), ("#a5c494", 44, 12, 120)]); meadow(p, hor + 6)
    keep = np.zeros((h, w), bool)
    for L, wd in conn + lanes: keep |= lane(p, L, wd)
    p.paint(); detail(p, hor + 8, keep, int(w * h / 3600)); p.done(f"{OUT}/bg/{name}.webp", q=80)
def do_town(): town(1800, 1240, 235, [([(-40, 566), (420, 556), (900, 572), (1380, 558), (1850, 570)], lambda y: 34), ([(-40, 880), (450, 892), (950, 878), (1400, 892), (1850, 880)], lambda y: 44)], "town", [([(880, 560), (905, 640), (860, 760), (900, 890)], lambda y: 26 + (y - 560) * .04)])
def do_town_tall(): town(1240, 1800, 250, [([(-40, 560), (330, 552), (700, 566), (1290, 556)], lambda y: 30), ([(-40, 990), (400, 1002), (800, 988), (1290, 1000)], lambda y: 36), ([(-40, 1420), (360, 1432), (820, 1416), (1290, 1430)], lambda y: 42)], "town_tall", [([(610, 555), (640, 680), (590, 850), (620, 1000), (650, 1200), (610, 1425)], lambda y: 26)])
def do_street():
    p = Pic(1800, 1100, 7); sky(p, 560, "#c4deec", "#eef3ee"); hills(p, 585, [("#b4cdd2", 170, 5, 260), ("#aac8b8", 110, 9, 170), ("#b2ce9f", 58, 15, 130)]); meadow(p, 575, "#c7daa8", "#b9d197")
    prof = 690 + 10 * np.sin(p.X[0] / 240); m = p.Y > prof; n = noise(1100, 1800, 150, 40)[..., None]; p.fill(p.Y > prof - 10, hexc("#b9b286"), 0, soft=2); p.fill(m, np.clip(hexc("#eadcbd") + n * 24, 0, 255), 0, soft=2, amp=.7)
    p.paint(); detail(p, 580, m, 420); p.done(f"{OUT}/bg/street.webp", q=78)
def do_table():
    p = Pic(1800, 900, 11); r = np.random.default_rng(4); y = 0; edges = []
    for k in range(5):
        hgt = 180; n = noise(900, 1800, 500, 50 + k); g = noise(900, 1800, 26, 60 + k); g = nd.uniform_filter1d(g, 160, axis=1)
        p.fill((p.Y >= y) & (p.Y < y + hgt), np.clip(hexc(["#d8bd94", "#d0b288", "#dcc39b", "#cfb187", "#d6ba90"][k]) + n[..., None] * 24 + g[..., None] * 90, 0, 255), np.sin(p.X / 260 + k * 2) * .035, soft=1, amp=.8); edges.append(y); y += hgt
    p.paint(((46, 1), (20, 1), (9, .8)), 5)
    for e in edges[1:]:
        L = [(x, e + 1.5 * math.sin(x / 130 + e)) for x in range(-10, 1811, 14)]; p.pencil(L, (104, 76, 48), 4.2, alpha=170, gaps=.02); p.pencil([(x, yy + 5) for x, yy in L], (244, 226, 190), 2.4, alpha=110)
    for _ in range(46):
        x, yy, l = p.r.uniform(0, 1800), p.r.uniform(0, 900), p.r.uniform(80, 300); b = p.r.gauss(0, 4); p.pencil([(x + i * 12, yy + b * math.sin(i / 7)) for i in range(int(l / 12))], (142, 108, 70), 1.5, alpha=95)
    p.done(f"{OUT}/bg/table.webp", q=76, size=(1400, 700))
def do_deco():
    """이미 그린 꽃과 나무로 마을에 놓을 작은 꾸밈을 만든다."""
    import colorsys
    T = lambda n: Image.open(f"{OUT}/things/{n}.webp").convert("RGBA")
    def hue(im, f):
        a = np.asarray(im).astype(float) / 255; mx, mn = a[..., :3].max(2), a[..., :3].min(2); g = (a[..., 1] > a[..., 0] * 1.02) & (a[..., 1] > a[..., 2]); w = nd.gaussian_filter(g.astype(float), 1.2)[..., None]
        lum = a[..., :3] @ [.35, .5, .15]; o = f(lum[..., None]); out = a.copy(); out[..., :3] = np.clip(a[..., :3] * (1 - w) + o * w, 0, 1); return Image.fromarray((out * 255).astype(np.uint8), "RGBA")
    ramp = lambda d, m, l: (lambda t: np.where(t < .45, np.array(d) + (np.array(m) - np.array(d)) * (t / .45), np.array(m) + (np.array(l) - np.array(m)) * ((t - .45) / .45)))
    def put(im, name, s): im = im.copy(); im.thumbnail((s, s), Image.LANCZOS); os.makedirs(f"{OUT}/deco", exist_ok=True); im.save(f"{OUT}/deco/{name}.webp", quality=84, method=4)
    t = T("tree"); put(t, "tree", 260); put(hue(t, ramp((.5, .28, .03), (.88, .6, .12), (.99, .87, .45))), "tree_yellow", 260); put(hue(t, ramp((.62, .3, .38), (.92, .62, .68), (1, .9, .91))), "tree_pink", 260)
    def patch(srcs, name, seed, crop=1.0, W=420, H=230):
        r = random.Random(seed); C = Image.new("RGBA", (W, H)); items = []
        for i in range(9): items.append((r.uniform(20, W - 100), H - 34 + r.uniform(-34, 14), r.choice(srcs)))
        for x, y, n in sorted(items, key=lambda v: v[1]):
            f = T(n); f = f.crop((0, 0, f.width, int(f.height * crop))); k = r.uniform(105, 140) / f.height; f = f.resize((int(f.width * k), int(f.height * k)), Image.LANCZOS)
            if r.random() < .5: f = f.transpose(Image.FLIP_LEFT_RIGHT)
            C.alpha_composite(f, (int(max(0, min(W - f.width, x))), int(max(0, y - f.height))))
        sf = skia.Surface(W, H); p = Pic(W, H, seed); p.c = sf.getCanvas(); p.c.clear(0)
        for _ in range(120):
            x = r.uniform(18, W - 18); y = H - 8 - r.uniform(0, 30) * (1 - abs(x / W - .5) * 1.4); p.tuft(x, y, r.uniform(16, 30), r.choice([(110, 150, 80), (138, 172, 98), (92, 132, 72)]), 4)
        g = sf.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType, alphaType=skia.kUnpremul_AlphaType) if hasattr(skia, "kUnpremul_AlphaType") else sf.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType)
        C.alpha_composite(Image.fromarray(g, "RGBA")); put(C.crop(C.getbbox()), name, 300)
    patch(["tulip"], "tulips", 3); patch(["cosmos"], "cosmos", 5); patch(["bellflower"], "bells", 8, crop=.74); patch(["rose", "rose", "cosmos"], "roses", 9)
    for n in ("herb", "cactus"): put(T(n), n, 170)
    print("deco", len(os.listdir(f"{OUT}/deco")))
if __name__ == "__main__":
    for n in sys.argv[1:] or ["town", "town_tall", "street", "table", "deco"]: globals()["do_" + n]()
