"""버튼과 바탕을 붓질로 그린다: 나무 푯말, 종이 쪽지, 장터 천막 띠, 조각보, 장터 거리, 나무 가판대, 깃발, 발자국.
사용법: python3 tools/market-map/art/paint_ui.py [sign|note|awning|cloth|street|counter|flag ...]"""
import sys, os, math, random, numpy as np
from PIL import Image
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "../../hangul-town/art"))
import paint_bg as B
from paint_bg import Pic, noise, hexc
import skia
OUT = os.path.join(HERE, "../../../market-map/img/ui"); os.makedirs(OUT, exist_ok=True)
INDIGO, MUST, MOSI = "#3d5c92", "#e8b84e", "#e9e6d6"
def arr(p, g=4.5):
    a = p.sf.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType)[..., :3].astype(float); n = np.random.default_rng(1).normal(0, 1, (p.h, p.w)); return np.clip(a + (nd.gaussian_filter(n, .8) * 2 + nd.gaussian_filter(n, (.6, 3)) * 1.6)[..., None] * g, 0, 255)
def keep(a, al, name, size=None, q=88, shadow=0):
    H, W = al.shape; im = Image.fromarray(np.dstack([a, np.clip(al, 0, 1) * 255]).astype(np.uint8), "RGBA")
    if shadow:
        s = nd.gaussian_filter(np.roll(np.roll(al, shadow, 0), shadow // 3, 1), shadow * .7) * .3; S = Image.fromarray(np.dstack([np.full((H, W, 3), (60, 52, 44)), s * 255]).astype(np.uint8), "RGBA"); S.alpha_composite(im); im = S
    if size: im = im.resize(size, Image.LANCZOS)
    im.save(f"{OUT}/{name}.webp", quality=q, method=5); print(name, im.size, os.path.getsize(f"{OUT}/{name}.webp") // 1024, "KB")
def plank(w, h, name, base, dark, line, seed, size, grainy=9):
    """가운데를 늘려 쓰는 나무 판자(css border-image). 못과 옹이는 귀퉁이 안쪽에만 둔다."""
    p = Pic(w, h, seed); X0, X1, Y0, Y1, lip = 22, w - 22, 20, h - 46, 24; wob = lambda s, a: noise(1, w, 90, s)[0] * a + noise(1, w, 28, s + 1)[0] * a * .3
    top, mid, bot = Y0 + wob(3, 7), Y1 + wob(5, 6), Y1 + lip + wob(5, 6); sd = noise(h, 1, 60, 9)[:, 0] * 7; L, R = X0 + sd[:, None], X1 - sd[::-1, None]; ins = (p.X > L) & (p.X < R); face, lp = ins & (p.Y > top) & (p.Y < mid), ins & (p.Y >= mid) & (p.Y < bot)
    g = np.sin((p.Y + noise(h, w, 420, 30) * 40) / 7.5) * .5 + nd.uniform_filter1d(noise(h, w, 16, 33), 120, axis=1) * 2.2; p.fill(np.ones((h, w), bool), hexc(base), 0); p.fill(p.Y < mid, np.clip(hexc(base) + g[..., None] * grainy + (1 - p.Y / h)[..., None] * 14, 0, 255), 0, soft=1, amp=.8); p.fill(p.Y >= mid, np.clip(hexc(dark) + g[..., None] * 7, 0, 255), 0, soft=1.4, amp=.7)
    p.paint(((40, 1), (18, 1), (9, .9)), 4); r = random.Random(seed); D = tuple(int(v) for v in hexc(line)); M = tuple(int(v) for v in hexc(dark))
    for y in np.arange(Y0 + 14, Y1 - 6, 15):
        x = X0 + r.uniform(0, 120)
        while x < X1 - 50: l = r.uniform(120, 340); p.pencil([(u, y + 3 * math.sin(u / 95 + y)) for u in np.arange(x, min(x + l, X1 - 10), 12)], M, 1.9, alpha=115, gaps=.05); x += l + r.uniform(20, 100)
    ln = lambda f, wd, al: p.pencil([(x, f[int(min(w - 1, x))]) for x in np.arange(X0 + 3, X1 - 2, 9)], D, wd, wob=1.4, gaps=0, alpha=al)
    for _ in range(2): ln(top + 2, 5, 235); ln(bot - 3, 5.5, 235); ln(mid, 3.4, 185)
    for f in (L[:, 0] + 2, R[:, 0] - 2):
        for _ in range(2): p.pencil([(f[int(y)], y) for y in np.arange(Y0 + 3, Y1 + lip, 9)], D, 5, wob=1.2, gaps=0, alpha=235)
    for x, y in ((X0 + 26, Y0 + 26), (X1 - 26, Y0 + 26), (X0 + 26, Y1 - 24), (X1 - 26, Y1 - 24)): p.c.drawCircle(x, y, 7, skia.Paint(Color=skia.Color(*D, 255), AntiAlias=True)); p.c.drawCircle(x - 2, y - 2, 2.6, skia.Paint(Color=skia.Color(210, 180, 140, 255), AntiAlias=True))
    keep(arr(p), nd.gaussian_filter((face | lp).astype(float), 1.1), name, size, shadow=8)
def do_sign():
    plank(640, 240, "sign", "#e2b174", "#a9713c", "#60402a", 21, (427, 160)); plank(640, 240, "sign_blue", "#47679f", "#2c4470", "#22304c", 25, (427, 160), 7)
def do_note():
    """종이 쪽지: 삐뚤빼뚤한 한지 가장자리와 색연필 테두리"""
    for name, base, rim, seed in (("note", "#f4f0df", "#8b7a5c", 7), ("note_on", "#f3cf74", "#8a6420", 8)):
        w, h = 520, 400; p = Pic(w, h, seed); n = (noise(h, w, 160, seed) + noise(h, w, 26, seed + 1) * .5)[..., None]; p.fill(np.ones((h, w), bool), np.clip(hexc(base) + n * 13, 0, 255), noise(h, w, 200, 3) * .6); p.paint(((40, 1), (18, 1), (9, .5)), 3)
        r = random.Random(seed)
        for _ in range(60): x, y, a = r.uniform(30, w - 30), r.uniform(30, h - 30), r.uniform(0, 3.1); L = r.uniform(5, 15); p.pencil([(x, y), (x + math.cos(a) * L, y + math.sin(a) * L)], tuple(int(v * .82) for v in hexc(base)), 1.3, alpha=90)
        e = np.minimum.reduce([p.X, p.Y, w - 1 - p.X, h - 1 - p.Y]); cr = 26; dx = np.maximum(cr + 14 - np.minimum(p.X, w - 1 - p.X), 0); dy = np.maximum(cr + 14 - np.minimum(p.Y, h - 1 - p.Y), 0); e = np.where((dx > 0) & (dy > 0), cr + 14 - np.hypot(dx, dy), e) + noise(h, w, 80, 71 + seed) * 7 + noise(h, w, 14, 72) * 3
        al = np.clip((e - 12) / 1.5, 0, 1); a = arr(p, 3.5); ln = np.clip(1 - np.abs(e - 15.5) / 2.3, 0, 1) * (.75 + noise(h, w, 18, 4) * .8); ln2 = np.clip(1 - np.abs(e - 23) / 1.1, 0, 1) * .35; k = np.clip(ln + ln2, 0, 1)[..., None]; keep(a * (1 - k) + hexc(rim) * k, al, name, (390, 300), shadow=7)
def do_awning():
    """장터 천막 띠: 옆으로 이어 붙이는 무늬(줄 네 개가 한 장)"""
    w, h = 800, 230; p = Pic(w, h, 9); st = (p.X // 100).astype(int) % 2; dr = np.sin(p.X / 100 * math.pi) ** 2
    ref = np.where(st[..., None] == 0, hexc(MUST), hexc(INDIGO)) + (1 - p.Y / h)[..., None] * 16 - ((1 - dr) * 22)[..., None]; p.ref = np.clip(ref, 0, 255); p.ang = np.full((h, w), 1.52); p.amp = np.ones((h, w)) * .8; p.paint(((36, 1), (17, 1), (9, .8)), 5)
    sc = 150 + 46 * np.sqrt(np.clip(1 - ((p.X % 100 - 50) / 51) ** 2, 0, 1)); D = (42, 39, 51)
    for k in range(9): p.pencil([(k * 100 + math.sin(y / 30) * 1.2, y) for y in range(-6, 158, 9)], D, 3, wob=.8, gaps=0, alpha=170)
    for _ in range(2): p.pencil([(x, sc[0][min(x, w - 1)] - 3) for x in range(0, w + 1, 5)], D, 4, wob=.6, gaps=0, alpha=225)
    for k in range(8): p.pencil([(k * 100 + 12 + t * 76, 147 + 3 * math.sin(t * 3.1)) for t in np.linspace(0, 1, 9)], D, 1.8, alpha=90)
    keep(arr(p), np.clip((sc - p.Y) / 1.5, 0, 1), "awning", (400, 115), shadow=6)
def do_cloth():
    """조각보: 모시 바탕에 쪽빛과 겨자 조각을 이은 상보"""
    w, h = 1600, 1200; p = Pic(w, h, 13); r = random.Random(5); xs, ys = [-10], [-10]
    while xs[-1] < w: xs.append(xs[-1] + r.randint(170, 330))
    while ys[-1] < h: ys.append(ys[-1] + r.randint(150, 290))
    pal = ["#d9d6c4", "#d2cfbd", "#cdd3d2", "#dcd7c0", "#c6cfd6", "#d8d2b6", "#b9c5d4", "#dccd9f"]; wx, wy = noise(h, w, 260, 3) * 16, noise(h, w, 260, 4) * 16; weave = (np.sin(p.X / 1.9) + np.sin(p.Y / 1.9))[..., None] * 2.2; seams = []
    for i in range(len(xs) - 1):
        for j in range(len(ys) - 1):
            x0, x1, y0, y1 = xs[i], xs[i + 1], ys[j], ys[j + 1]; cut = r.random(); c1, c2 = r.choice(pal), r.choice(pal); X, Y = p.X + wx, p.Y + wy; m = (X >= x0) & (X < x1) & (Y >= y0) & (Y < y1); p.fill(m, np.clip(hexc(c1) + weave, 0, 255), r.choice([0, 1.57]), soft=1, amp=.5)
            if cut < .35: s = x0 + (x1 - x0) * r.uniform(.35, .65); p.fill(m & (X > s), np.clip(hexc(c2) + weave, 0, 255), r.choice([0, 1.57]), soft=1, amp=.5); seams.append(("v", s, y0, y1))
            elif cut < .6: s = y0 + (y1 - y0) * r.uniform(.35, .65); p.fill(m & (Y > s), np.clip(hexc(c2) + weave, 0, 255), r.choice([0, 1.57]), soft=1, amp=.5); seams.append(("h", s, x0, x1))
    seams += [("v", x, 0, h) for x in xs] + [("h", y, 0, w) for y in ys]; p.paint(((50, 1), (22, 1)), 4); g = lambda f, x, y: f[int(np.clip(y, 0, h - 1)), int(np.clip(x, 0, w - 1))]
    for k, s, a, b in seams:
        pts = [((s - g(wx, s, t), t) if k == "v" else (t, s - g(wy, t, s))) for t in range(int(a), int(b), 12)]; p.pencil(pts, (120, 116, 108), 3, wob=.8, gaps=0, alpha=120)
        for q in range(0, len(pts) - 1, 2):
            (x, y) = pts[q]; o = (6, 3) if k == "v" else (3, 6); p.pencil([(x - o[0], y - o[1]), (x + o[0], y + o[1])], (92, 98, 122), 1.7, gaps=0, alpha=150)
    im = Image.fromarray(arr(p, 4).astype(np.uint8)); im = im.resize((1400, 1050), Image.LANCZOS); im.save(f"{OUT}/cloth.webp", quality=74, method=5); print("cloth", os.path.getsize(f"{OUT}/cloth.webp") // 1024, "KB")
def flags(p, x0, y0, x1, y1, sag, n, seed):
    r = random.Random(seed); P = lambda t: (x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + sag * 4 * t * (1 - t)); p.pencil([P(t) for t in np.linspace(0, 1, 60)], (74, 58, 46), 3.4, gaps=0, alpha=220)
    for i in range(n):
        t0, t1 = (i + .12) / n, (i + .88) / n; a, b = P(t0), P(t1); hh = (b[0] - a[0]) * 1.05; c = hexc([INDIGO, MUST, "#f3efe0", "#6f8f63"][i % 4]); sw = r.uniform(-9, 9); m = ((a[0] + b[0]) / 2 + sw, (a[1] + b[1]) / 2 + hh)
        for k in range(26):
            u = k / 25; q = [int(np.clip(v + r.gauss(0, 7) - 12 * abs(u - .5), 0, 255)) for v in c]; s = (a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u); e = (m[0] + (s[0] - m[0]) * .04, m[1]); f = 1 - abs(u - .5) * 2; e = (s[0] + (m[0] - s[0]) * f, s[1] + (m[1] - s[1]) * f); p.c.drawLine(*s, *e, skia.Paint(Color=skia.Color(*q, 245), StrokeWidth=(b[0] - a[0]) / 20, StrokeCap=skia.Paint.kRound_Cap, AntiAlias=True))
        p.pencil([a, m, b], (60, 50, 44), 2.4, wob=.9, gaps=0, alpha=210)
def do_street():
    """장터 거리: 이른 가을 아침 하늘, 먼 산, 마당, 만국기 대신 네 빛깔 깃발 줄"""
    w, h = 1800, 1150; p = Pic(w, h, 17); B.sky(p, 560, "#c9dbe0", "#f4ecd6"); B.hills(p, 600, [("#aebfc4", 190, 6, 280), ("#a9bba0", 120, 10, 180), ("#bdc58e", 60, 16, 140)]); B.meadow(p, 590, "#d2d79f", "#c0cb8b")
    prof = 720 + 12 * np.sin(p.X[0] / 260); m = p.Y > prof; n = noise(h, w, 150, 40)[..., None]; p.fill(p.Y > prof - 12, hexc("#b8a878"), 0, soft=2); p.fill(m, np.clip(hexc("#e3d2ae") + n * 26, 0, 255), 0, soft=2, amp=.7); p.paint(((60, 1), (28, 1), (13, .5)), 7); B.detail(p, 596, m, 420); flags(p, -20, 60, 920, 40, 60, 13, 3); flags(p, 880, 40, 1820, 70, 66, 13, 5)
    im = Image.fromarray(arr(p).astype(np.uint8)); im.save(f"{OUT}/street.webp", quality=78, method=5); print("street", os.path.getsize(f"{OUT}/street.webp") // 1024, "KB")
def do_counter():
    p = Pic(1600, 620, 11); y = 0; edges = []
    for k in range(4):
        n, g = noise(620, 1600, 500, 50 + k), nd.uniform_filter1d(noise(620, 1600, 26, 60 + k), 160, axis=1); p.fill((p.Y >= y) & (p.Y < y + 155), np.clip(hexc(["#cda673", "#c39a67", "#d1ab7a", "#c69d6a"][k]) + n[..., None] * 24 + g[..., None] * 90, 0, 255), np.sin(p.X / 260 + k * 2) * .035, soft=1, amp=.8); edges.append(y); y += 155
    p.paint(((46, 1), (20, 1), (9, .7)), 5)
    for e in edges[1:]: L = [(x, e + 1.5 * math.sin(x / 130 + e)) for x in range(-10, 1611, 14)]; p.pencil(L, (92, 64, 40), 4.2, alpha=170, gaps=.02); p.pencil([(x, v + 5) for x, v in L], (240, 218, 178), 2.4, alpha=110)
    for _ in range(34): x, v, l, b = p.r.uniform(0, 1600), p.r.uniform(0, 620), p.r.uniform(80, 300), p.r.gauss(0, 4); p.pencil([(x + i * 12, v + b * math.sin(i / 7)) for i in range(int(l / 12))], (130, 96, 60), 1.5, alpha=95)
    im = Image.fromarray(arr(p).astype(np.uint8)).resize((1300, 504), Image.LANCZOS); im.save(f"{OUT}/counter.webp", quality=76, method=5); print("counter", os.path.getsize(f"{OUT}/counter.webp") // 1024, "KB")
def do_flag():
    """깃발과 발자국(제미나이 그림이 오면 깃발은 바뀐다)"""
    w, h = 300, 380; p = Pic(w, h, 4); p.fill(np.ones((h, w), bool), hexc(INDIGO), .2); pole = (np.abs(p.X - 86 - (p.Y - 40) * .03) < 8) & (p.Y > 24) & (p.Y < 340); wv = 12 * np.sin((p.X - 86) / 34); cl = (p.X > 92) & (p.X < 262 - 26 * np.abs((p.Y - 105 - wv) / 66)) & (p.Y > 40 + wv) & (p.Y < 172 + wv); mound = ((p.X - 92) / 74) ** 2 + ((p.Y - 344) / 24) ** 2 < 1 + noise(h, w, 20, 5) * .3
    p.fill(cl, np.clip(hexc("#cf4f3f") + (np.cos((p.X - 86) / 34) * 20)[..., None], 0, 255), .2, soft=1); p.fill(pole, hexc("#a9773f"), 1.55, soft=.8); p.fill(mound, hexc("#a88a55"), .1, soft=1); p.paint(((22, 1), (11, 1), (6, .8)), 6); al = cl | pole | mound; e = al ^ nd.binary_erosion(al, iterations=3); a = arr(p); k = nd.gaussian_filter(e.astype(float), .7)[..., None] * .85
    keep(a * (1 - k) + np.array([70, 44, 34]) * k, nd.gaussian_filter(al.astype(float), .9), "flag", (150, 190), shadow=5)
if __name__ == "__main__":
    for n in sys.argv[1:] or ["sign", "note", "awning", "cloth", "street", "counter", "flag"]: globals()["do_" + n]()
