"""햇살 유리창 공방의 배경과 버튼, 마을 불빛, 카드, 무늬 타일을 붓질로 그린다.
사용법: python3 tools/sun-window/art/paint.py [dusk|dusk_tall|warm|wall|glass|frame|disc|lamp|village|cards|tiles|copy ...]   (pip install skia-python scipy pillow numpy)
붓질하는 법은 글자 공방 마을의 tools/hangul-town/art/paint_bg.py 를 그대로 빌려 쓴다."""
import sys, os, math, random, numpy as np, skia
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageEnhance
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.join(HERE, "../../.."); sys.path.insert(0, os.path.join(REPO, "tools/hangul-town/art"))
import paint_bg as B
from paint_bg import Pic, noise, hexc
H = os.path.join(REPO, "hangul-town/img/"); SRC = os.path.join(HERE, "src/"); OUT = os.path.join(REPO, "math/sun-window/img/")
def arr(p, g=4.5):
    a = p.sf.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType)[..., :3].astype(float); n = np.random.default_rng(1).normal(0, 1, (p.h, p.w)); return np.clip(a + (nd.gaussian_filter(n, .8) * 2 + nd.gaussian_filter(n, (.6, 3)) * 1.6)[..., None] * g, 0, 255)
def save(im, name, size=None, q=82):
    if isinstance(im, np.ndarray): im = Image.fromarray(np.clip(im, 0, 255).astype(np.uint8))
    if size: im = im.resize(size, Image.LANCZOS)
    f = OUT + name + ".webp"; os.makedirs(os.path.dirname(f), exist_ok=True); im.save(f, quality=q, method=5); print(name, im.size, os.path.getsize(f) // 1024, "KB")
def rgba(a, al): return Image.fromarray(np.dstack([np.clip(a, 0, 255), np.clip(al, 0, 1) * 255]).astype(np.uint8), "RGBA")
def shade(im, off=6, al=.32):
    a = np.asarray(im.getchannel("A")).astype(float) / 255; s = nd.gaussian_filter(np.roll(np.roll(a, off, 0), off // 3, 1), off * .7) * al; o = rgba(np.full(a.shape + (3,), (42, 39, 51.)), s); o.alpha_composite(im); return o

# ── 해 질 무렵 마을 ──
WARM = False
def dusk(w, h, hor, name, lanes, seed=21):
    """해 질 무렵 풍경. WARM이면 같은 붓질을 금빛으로 한 번 더 그려, 창을 고칠수록 겹쳐 보인다"""
    p = Pic(w, h, seed); t = np.clip(p.Y / hor, 0, 1)[..., None]; top, mid, low = map(hexc, ("#9fc0d6", "#f7dfb4", "#ffcf87") if WARM else ("#6f86ad", "#b9bcc9", "#f0d6b0"))
    p.fill(p.Y < hor + 80, np.where(t < .55, top + (mid - top) * (t / .55), mid + (low - mid) * ((t - .55) / .45)), .02, amp=.8); r = random.Random(seed)
    for _ in range(max(4, w // 260)):  # 길게 누운 노을 구름
        cx, cy, L = r.uniform(0, w), r.uniform(.2, .86) * hor, r.uniform(150, 420); m = ((p.X - cx) / L) ** 2 + ((p.Y - cy - 8 * np.sin(p.X / 90)) / r.uniform(12, 24)) ** 2 < 1 + noise(h, w, 60, r.randint(1, 99)) * 1.1; p.fill(m, hexc(r.choice(["#fff1d2", "#ffe0ae", "#fdd3a0"] if WARM else ["#f3dcc0", "#e9c9b4", "#d3c9d2"])), .02, soft=5, amp=.6)
    B.hills(p, hor + 14, [(("#a9bfae", "#8c9dbb")[not WARM], 130, 6, 250), (("#a8bd8c", "#7e95a4")[not WARM], 84, 10, 170), (("#b3c47a", "#839a86")[not WARM], 44, 16, 130)]); B.meadow(p, hor + 4, *(("#cfd07c", "#b3c069") if WARM else ("#97a97f", "#7f9670"))); keep = np.zeros((h, w), bool)
    for L, wd in lanes:
        keep |= lane(p, L, wd)
    p.paint(); B.detail(p, hor + 8, keep, int(w * h / 5200))
    for _ in range(0 if WARM else int(w / 45)): x, y = r.uniform(0, w), r.uniform(0, hor * .42); p.c.drawCircle(x, y, r.uniform(1.2, 2.8), skia.Paint(Color=skia.Color(250, 240, 208, r.randint(120, 230)), AntiAlias=True))
    save(arr(p, 4), "ui/" + name + "_warm" * WARM, q=78)
def lane(p, L, wd):
    keep = B.hexc; B.hexc = lambda c: keep({"#ead9b6": "#f3dfae", "#b9b286": "#c3bd7c"}.get(c, c) if WARM else {"#ead9b6": "#cfbd9c", "#b9b286": "#8f9a78"}.get(c, c))
    try: return B.lane(p, L, wd)
    finally: B.hexc = keep
def do_dusk(): dusk(1800, 1150, 400, "dusk", [([(-40, 742), (420, 730), (900, 748), (1380, 734), (1850, 746)], lambda y: 44), ([(-40, 1040), (450, 1052), (950, 1036), (1400, 1052), (1850, 1040)], lambda y: 56), ([(900, 745), (930, 850), (880, 950), (920, 1040)], lambda y: 34)])
def do_dusk_tall(): dusk(1240, 1800, 480, "dusk_tall", [([(-40, 960), (330, 950), (700, 966), (1290, 954)], lambda y: 40), ([(-40, 1500), (400, 1512), (800, 1498), (1290, 1510)], lambda y: 48), ([(620, 955), (650, 1120), (590, 1300), (620, 1505)], lambda y: 32)], 22)

def do_warm():
    global WARM
    WARM = True; do_dusk(); do_dusk_tall(); WARM = False

# ── 공방 벽과 유리 ──
def do_wall():
    w, h = 1500, 1000; p = Pic(w, h, 5); n = (noise(h, w, 300, 3) + noise(h, w, 70, 4) * .5)[..., None]; x = np.clip((p.X + p.Y * .5) / (w + h * .5), 0, 1)[..., None]
    p.fill(np.ones((h, w), bool), np.clip(hexc("#e4dcc6") * (1 - x) + hexc("#d9cfb6") * x + n * 22, 0, 255), noise(h, w, 260, 9) * 1.2); p.paint(((70, 1), (30, 1), (13, .4)), 5); r = random.Random(3)
    for _ in range(26):  # 회벽의 잔금
        a, b, t = r.uniform(0, w), r.uniform(0, h), r.uniform(0, 6.3); pts = [(a, b)]
        for _ in range(r.randint(3, 8)): t += r.gauss(0, .5); pts.append((pts[-1][0] + math.cos(t) * 22, pts[-1][1] + math.sin(t) * 22))
        p.pencil(pts, (134, 118, 96), 1.4, alpha=70)
    a = arr(p, 4); ray = np.zeros((h, w))  # 창으로 드는 옅은 햇살
    for c, wd in ((180, 90), (420, 60), (560, 130), (900, 80), (1060, 150)): ray = np.maximum(ray, np.clip(1 - np.abs(p.X - c - (h - p.Y) * .55 + 120) / wd, 0, 1))
    ray = nd.gaussian_filter(ray, 22)[..., None] * .42; save(a * (1 - ray) + hexc("#fbf0cf") * ray, "ui/wall", q=76)
def do_glass():
    """맑은 유리: 위아래와 양옆을 알 수 없게 고르고 옅은 물빛"""
    w, h = 768, 640; p = Pic(w, h, 8); n = noise(h, w, 90, 5)[..., None]; p.fill(np.ones((h, w), bool), np.clip(hexc("#c9dbdc") + n * 18, 0, 255), noise(h, w, 120, 6) * 3); p.paint(((44, 1), (20, 1), (9, .3)), 5); r = random.Random(8)
    for _ in range(46): x, y, d = r.uniform(0, w), r.uniform(0, h), r.uniform(2, 6); p.c.drawCircle(x, y, d, skia.Paint(Color=skia.Color(246, 252, 250, 120), Style=skia.Paint.kStroke_Style, StrokeWidth=1.5, AntiAlias=True))
    save(arr(p, 3), "ui/glass", q=80)
def do_frame():
    """창틀(가운데를 늘려 쓰는 css border-image). 네 귀퉁이는 비스듬히 맞댄 나무"""
    w, h, t = 420, 360, 48; wood = Image.open(H + "bg/table.webp").convert("RGB"); a = np.asarray(wood.crop((60, 20, 60 + w, 20 + t * 2)).resize((w, t))).astype(float); b = np.asarray(wood.crop((300, 170, 300 + h, 170 + t * 2)).resize((h, t)).transpose(Image.ROTATE_90)).astype(float); o = np.zeros((h, w, 3)); Y, X = np.mgrid[:h, :w]
    top, left = np.zeros_like(o), np.zeros_like(o); top[:t] = a * .98; top[h - t:] = a[::-1] * .86; left[:, :t] = b * .93; left[:, w - t:] = b[:, ::-1] * .9; e = np.minimum(Y, h - 1 - Y) < np.minimum(X, w - 1 - X); o = np.where(e[..., None], top, left)
    d = np.minimum.reduce([X, Y, w - 1 - X, h - 1 - Y]).astype(float); wob = noise(h, w, 60, 4) * 2.2; ink = np.clip(1 - np.abs(d + wob - 3.4) / 2, 0, 1) * .9 + np.clip(1 - np.abs(d + wob * .6 - (t - 2.5)) / 2.6, 0, 1) + np.clip(1 - np.abs(d - t * .62 + wob) / 1.3, 0, 1) * .35
    diag = np.clip(1 - np.abs(np.minimum(Y, h - 1 - Y) - np.minimum(X, w - 1 - X)) / 1.5, 0, 1) * .65 * (d < t); lite = np.clip(1 - np.abs(d + wob - t * .7) / 2, 0, 1) * .4; o = o * (1 - lite[..., None]) + 250 * lite[..., None]; k = np.clip(ink + diag, 0, 1)[..., None]; o = o * (1 - k) + np.array([74, 50, 36]) * k
    save(rgba(o, (d < t) & (d > 1.2 - wob)), "ui/frame", q=88)
def do_disc():
    """화살표를 얹는 둥근 종이. 켜지면 겨자색"""
    for name, base, rim, seed in (("disc", "#f4f0df", "#2A2733", 3), ("disc_on", "#E6AE3C", "#2A2733", 4)):
        n = 240; p = Pic(n, n, seed); q = noise(n, n, 60, seed)[..., None]; p.fill(np.ones((n, n), bool), np.clip(hexc(base) + q * 20, 0, 255), noise(n, n, 90, 3) * 2); p.paint(((26, 1), (12, 1)), 4); th = np.arctan2(p.Y - 116, p.X - 116); R = np.hypot(p.X - 116, p.Y - 116) + 2.2 * np.sin(th * 5 + seed) + 1.6 * np.sin(th * 9)
        k = np.clip(1 - np.abs(R - 101) / 4, 0, 1)[..., None] * .92; a = arr(p, 3) * (1 - k) + hexc(rim) * k; save(shade(rgba(a, np.clip((105 - R) / 1.6, 0, 1)), 6), "ui/" + name, (150, 150), 88)
def do_lamp():
    """도움 등: 손잡이 달린 기름등. 켜지면 노란 불빛"""
    for name, on in (("lamp", False), ("lamp_on", True)):
        w, h = 300, 380; p = Pic(w, h, 6); cx = 150; ell = lambda x, y, a, b: ((p.X - x) / a) ** 2 + ((p.Y - y) / b) ** 2 < 1; glass = ell(cx, 205, 74, 88) & (p.Y > 128) & (p.Y < 280); cap = (np.abs(p.X - cx) < 34 + (p.Y - 84) * .75) & (p.Y > 84) & (p.Y < 132); knob = ell(cx, 78, 17, 15); base = (np.abs(p.X - cx) < 60 + (p.Y - 276) * .3) & (p.Y > 276) & (p.Y < 338); flame = (np.abs(p.X - cx) < 20 * np.sin(np.clip((p.Y - 178) / 78, 0, 1) * math.pi) ** .8) & (p.Y > 178) & (p.Y < 256)
        p.fill(np.ones((h, w), bool), hexc("#8a8f98"), .2); d = np.clip(np.hypot(p.X - cx, p.Y - 215) / 95, 0, 1)[..., None]; p.fill(glass, hexc("#fff2c0") * (1 - d) + hexc("#e6ae3c") * d if on else np.clip(hexc("#a9bcc4") + (1 - p.X / w)[..., None] * 34, 0, 255), 1.5, soft=1, amp=.6); met = np.clip(hexc("#b98142") + (np.cos((p.X - 110) / 28) * 24)[..., None], 0, 255)
        for m in (cap, base, knob): p.fill(m, met, 0, soft=1)
        if on: p.fill(flame, hexc("#fffbe6"), 1.5, soft=2, amp=.3)
        p.paint(((22, 1), (11, 1), (6, .8)), 5); al = glass | cap | knob | base; a = arr(p, 3); e = np.zeros((h, w), bool)
        for m in (glass, cap, knob, base): e |= m ^ nd.binary_erosion(m, iterations=4)
        ring = np.abs(np.hypot((p.X - cx) / 1.05, p.Y - 74) - 48) < 4.5; ring &= p.Y < 76; k = np.clip(nd.gaussian_filter((e | ring).astype(float), .8), 0, 1)[..., None] * .92; a = a * (1 - k) + hexc("#2A2733") * k; bars = (np.abs(np.abs(p.X - cx) - 40 * np.sin(np.clip((p.Y - 128) / 152, 0, 1) * math.pi) - 8) < 2.4) & glass; b = nd.gaussian_filter(bars.astype(float), .8)[..., None] * .7; a = a * (1 - b) + hexc("#5b4632") * b
        im = rgba(a, nd.gaussian_filter((al | ring).astype(float), .9))
        if on: g = np.clip(1 - np.hypot(p.X - cx, p.Y - 210) / 150, 0, 1) ** 1.6 * .75; halo = rgba(np.full((h, w, 3), (246, 205, 110.)), g); halo.alpha_composite(im); im = halo
        save(im, "ui/" + name, (150, 190), 88)

# ── 마을의 네 곳: 저녁 모습과, 창마다 켜지는 불빛 다섯 개 ──
Q = lambda x0, y0, x1, y1: [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
PLACE = {  # 그림, 불이 켜질 곳(그림 너비 1000으로 본 자리의 꼭짓점). 온실은 유리칸, 장터는 천막에 단 전등
    "library": (H + "places/library.webp", [Q(150, 150, 278, 346), Q(415, 150, 543, 346), Q(684, 150, 812, 346), Q(150, 500, 278, 710), Q(684, 500, 812, 710)]),
    "post": (H + "places/postoffice.webp", [Q(162, 424, 246, 616), Q(334, 448, 436, 608), Q(522, 424, 620, 600), Q(750, 428, 800, 622), Q(850, 430, 890, 610)]),
    "greenhouse": (H + "places/greenhouse.webp", [[(105, 308), (240, 300), (240, 582), (105, 556)], [(244, 300), (406, 286), (406, 600), (244, 582)], [(428, 274), (582, 284), (582, 594), (428, 600)], [(598, 290), (746, 302), (746, 736), (598, 740)], [(108, 288), (305, 98), (672, 28), (884, 264), (420, 260)]]),
    "market": (SRC + "stall.webp", [Q(x, 372, x + 62, 462) for x in (110, 285, 468, 650, 828)]),
}
def do_village():
    for name, (f, spots) in PLACE.items():
        im = Image.open(f).convert("RGBA"); W = 460; im = im.resize((W, round(im.height * W / im.width)), Image.LANCZOS); a = np.asarray(im).astype(float); rgb, al = a[..., :3], a[..., 3] / 255; h, w = al.shape; Y, X = np.mgrid[:h, :w]; pad = 24
        d = nd.distance_transform_edt(np.pad(al > .5, 1))[1:-1, 1:-1]; low = np.clip((Y / h - .8) / .08, 0, 1); al = al * (1 - low * (1 - np.clip((d - 1) / 12, 0, 1)))  # 땅의 테두리는 풀밭에 번지게
        lum = rgb.mean(2, keepdims=True); night = (rgb * .62 + lum * .38) * np.array([.56, .62, .82]) + np.array([10, 14, 30]); day = rgb.copy()
        if name == "market":  # 꺼진 전등 다섯 개를 줄에 매단다
            night_im = rgba(night, al); wire(night_im, spots, W, False); n2 = np.asarray(night_im).astype(float); night, al = n2[..., :3], n2[..., 3] / 255
        big = lambda im: (lambda o: (o.paste(im, (pad, pad)), o)[1])(Image.new("RGBA", (w + pad * 2, h + pad * 2)))
        save(big(rgba(night, al)), f"village/{name}", q=84); k = W / 1000; gold = day * np.array([1.04, .98, .84]) + np.array([10, 6, 0])  # 창을 고칠수록 위에 겹쳐 보일 금빛 건물
        if name == "market": g = rgba(gold, al); wire(g, spots, W, False); gold = np.asarray(g).astype(float)[..., :3]
        save(big(rgba(gold, al)), f"village/{name}_warm", q=84)
        for i, pts in enumerate(spots):
            x, y, ww, hh = [v * k for v in around(pts)]; cx, cy = x + ww / 2, y + hh / 2; yy, xx = np.mgrid[:h + pad * 2, :w + pad * 2]; xx, yy = xx - pad, yy - pad
            shape = Image.new("L", (w + pad * 2, h + pad * 2)); ImageDraw.Draw(shape).polygon([(a * k + pad, b * k + pad) for a, b in pts], fill=255); box = nd.gaussian_filter(np.asarray(shape) / 255., 1.1); halo = np.clip(1 - np.hypot((xx - cx) / (ww * .5 + 46), (yy - cy) / (hh * .5 + 46)), 0, 1) ** 1.5 * .62
            src = np.zeros((h + pad * 2, w + pad * 2, 3)); sa = np.zeros((h + pad * 2, w + pad * 2)); src[pad:-pad, pad:-pad] = day; sa[pad:-pad, pad:-pad] = al; warm = np.array([255, 214, 122.])
            if name == "market":
                B2 = Image.new("RGBA", (w + pad * 2, h + pad * 2)); L = Image.new("RGBA", (w, h)); wire(L, [spots[i]], W, True); B2.paste(L, (pad, pad)); g = rgba(np.full(src.shape, warm), halo * .95); g.alpha_composite(B2); save(g, f"village/{name}_{i + 1}", q=80); continue
            glow = src * .55 + warm * .45 + 18; wa = box * sa; oa = wa + halo * (1 - wa); col = np.where(oa[..., None] > .004, (glow * wa[..., None] + warm * (halo * (1 - wa))[..., None]) / np.maximum(oa, .004)[..., None], 0); save(rgba(col, oa), f"village/{name}_{i + 1}", q=80)
def around(pts): xs, ys = zip(*pts); return min(xs), min(ys), max(xs) - min(xs), max(ys) - min(ys)
def wire(im, spots, W, on):
    d = 4; k = W / 1000 * d; L = Image.new("RGBA", (im.width * d, im.height * d)); g = ImageDraw.Draw(L)
    for x, y, ww, hh in map(around, spots):
        cx, y0 = (x + ww / 2) * k, (y - 14) * k; r = ww * .42 * k; cy = y0 + 62 * k; g.line((cx, y0 - 26 * k, cx, cy - r), fill=(42, 39, 51, 255), width=int(5 * k)); g.rounded_rectangle((cx - r * .5, cy - r * 1.6, cx + r * .5, cy - r * .7), int(5 * k), fill=(92, 66, 46, 255), outline=(42, 39, 51, 255), width=int(4 * k))
        g.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(255, 238, 178, 255) if on else (126, 138, 160, 255), outline=(42, 39, 51, 255), width=int(4.5 * k)); g.ellipse((cx - r * .55, cy - r * .6, cx - r * .1, cy - r * .15), fill=(255, 255, 245, 230 if on else 110))
    im.alpha_composite(L.resize(im.size, Image.LANCZOS))

# ── 생활 속 움직임 카드 ──
def plate(w, h, seed, base): p = Pic(w, h, seed); n = noise(h, w, 160, seed)[..., None]; p.fill(np.ones((h, w), bool), np.clip(hexc(base) + n * 20, 0, 255), 0); return p
INK = (58, 46, 44)
def rect(p, x0, y0, x1, y1): return (p.X >= x0) & (p.X < x1) & (p.Y >= y0) & (p.Y < y1)
def box(p, x0, y0, x1, y1, w=4): 
    for _ in range(2):
        for a, b in (((x0, y0), (x1, y0)), ((x1, y0), (x1, y1)), ((x1, y1), (x0, y1)), ((x0, y1), (x0, y0))): n = 14; p.pencil([(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(n + 1)], INK, w, gaps=0, alpha=215)
def arrow(p, x0, y0, x1, y1):
    c = (47, 74, 122); a = math.atan2(y1 - y0, x1 - x0)
    for _ in range(3): p.pencil([(x0 + (x1 - x0) * i / 9, y0 + (y1 - y0) * i / 9) for i in range(10)], c, 11, gaps=0, alpha=250); [p.pencil([(x1, y1), (x1 - 34 * math.cos(a + s), y1 - 34 * math.sin(a + s))], c, 11, gaps=0, alpha=250) for s in (-.62, .62)]
def do_cards(): card_door(); card_shop(); card_wheel(); card_tiles()
def card_door():
    """한지 미닫이문: 왼쪽 문이 옆으로 밀린 모습"""
    w, h = 720, 480; p = plate(w, h, 31, "#d9cfb4"); wood = "#a9713c"; p.fill(rect(p, 0, 400, w, h), hexc("#c49a63"), 0); p.fill(rect(p, 90, 56, 630, 400), hexc("#5d6b78"), 1.5); doors = [(100, 372), (330, 602)]; lines = []
    p.fill(rect(p, 372, 66, 602, 392), hexc("#8fa7a0"), 1.5)
    for k, (x0, x1) in enumerate(((100, 338), (236, 474))):
        p.fill(rect(p, x0, 66, x1, 392), hexc(wood), 1.5, soft=1); p.fill(rect(p, x0 + 16, 82, x1 - 16, 318), hexc("#f6efdb" if k else "#e2d9c0"), 0, soft=1, amp=.5); p.fill(rect(p, x0 + 16, 332, x1 - 16, 378), hexc("#bd8449"), 0, soft=1)
    p.fill(rect(p, 70, 36, 650, 66), hexc("#8d5b31"), 0, soft=1); p.fill(rect(p, 70, 392, 650, 414), hexc("#8d5b31"), 0, soft=1); p.fill(rect(p, 70, 36, 98, 414), hexc("#9a6638"), 1.5, soft=1); p.fill(rect(p, 622, 36, 650, 414), hexc("#9a6638"), 1.5, soft=1); p.paint(((30, 1), (14, 1), (7, .8)), 5)
    for k, (x0, x1) in enumerate(((100, 338), (236, 474))):
        vis = (lambda x: x < 236) if k == 0 else (lambda x: True)
        for i in range(1, 5):
            x = x0 + 16 + (x1 - x0 - 32) * i / 5
            if vis(x): [p.pencil([(x, y) for y in range(82, 320, 14)], (139, 92, 48), 6, gaps=0, alpha=235) for _ in range(2)]
        for i in range(1, 6): y = 82 + 236 * i / 6; e = min(x1 - 16, 236) if k == 0 else x1 - 16; [p.pencil([(x, y) for x in np.arange(x0 + 16, e, 12)], (139, 92, 48), 6, gaps=0, alpha=235) for _ in range(2)]
    box(p, 236, 66, 474, 392); box(p, 252, 82, 458, 318, 3); box(p, 70, 36, 650, 414, 5); p.c.drawCircle(262, 240, 9, skia.Paint(Color=skia.Color(*INK, 255), AntiAlias=True)); arrow(p, 500, 230, 596, 230); save(arr(p), "cards/library", (480, 320), 84)
def card_shop():
    """유리문 글자: 밖에서 본 글자와 안에서 본 글자(왼쪽과 오른쪽이 바뀐다)"""
    w, h = 720, 480; p = plate(w, h, 32, "#c9b79a"); p.fill(rect(p, 0, 408, w, h), hexc("#b59a76"), 0)
    for x0 in (56, 384): p.fill(rect(p, x0, 40, x0 + 280, 418), hexc("#8a5a34"), 1.5, soft=1); p.fill(rect(p, x0 + 26, 66, x0 + 254, 300), hexc("#a9c6cf" if x0 < 100 else "#e9d9a8"), .8, soft=1, amp=.7); p.fill(rect(p, x0 + 26, 322, x0 + 254, 398), hexc("#9d6a3e"), 0, soft=1)
    p.paint(((30, 1), (14, 1), (7, .8)), 5)
    for x0 in (56, 384): box(p, x0, 40, x0 + 280, 418, 5); box(p, x0 + 26, 66, x0 + 254, 300, 4); box(p, x0 + 26, 322, x0 + 254, 398, 3); p.c.drawCircle(x0 + (258 if x0 < 100 else 22), 312, 9, skia.Paint(Color=skia.Color(222, 176, 78, 255), AntiAlias=True))
    for x0 in (56, 384): [p.pencil([(x0 + 40 + s + i * 9, 160 - i * 9 + s * .2) for i in range(9)], (255, 255, 255), 9, gaps=0, alpha=80) for s in (0, 26)]
    im = Image.fromarray(arr(p).astype(np.uint8)).convert("RGBA"); f = ImageFont.truetype(FONT, 92); T = Image.new("RGBA", (228, 234)); d = ImageDraw.Draw(T); d.text((114, 72), "꽃", font=f, fill=(47, 74, 122, 255), anchor="mm"); d.text((114, 166), "집", font=f, fill=(47, 74, 122, 255), anchor="mm")
    im.alpha_composite(T, (82, 66)); im.alpha_composite(T.transpose(Image.FLIP_LEFT_RIGHT), (410, 66)); save(im.convert("RGB"), "cards/post", (480, 320), 84)
def card_wheel():
    """바람개비: 날개 하나를 90도씩 돌려 네 개"""
    w, h = 720, 480; p = Pic(w, h, 33); B.sky(p, 300, "#a9cbdc", "#e6ece2"); B.hills(p, 330, [("#a9c6cd", 90, 3, 210), ("#a5c494", 40, 12, 120)]); B.meadow(p, 326); c = (360, 214); cols = ["#d8584a", "#e6ae3c", "#4f79ad", "#6f9a63"]
    stick = np.abs(p.X - c[0] - (p.Y - c[1]) * .02) < 7; p.fill(stick & (p.Y > c[1]) & (p.Y < 470), hexc("#a9773f"), 1.55, soft=.8); edges = []; x, y = p.X - c[0], p.Y - c[1]
    for k in range(4):
        u, v = [(x, y), (y, -x), (-x, -y), (-y, x)][k]; t = np.clip(-v / 168, 0, 1); m = (v < 0) & (v > -168) & (u > -4) & (u < 118 * np.sin(np.clip(t, 0, 1) * math.pi * .62)); fold = m & (u > 52 * t + 8); p.fill(m, hexc(cols[k]), .8 + k * 1.57, soft=1); p.fill(fold, np.clip(hexc(cols[k]) * .78, 0, 255), .8 + k * 1.57, soft=1); edges += [m, fold]
    p.paint(((26, 1), (12, 1), (6, .8)), 5); B.detail(p, 332, np.zeros((h, w), bool), 90); a = arr(p); e = np.zeros((h, w))
    for m in edges: e = np.maximum(e, m ^ nd.binary_erosion(m, iterations=3))
    k = nd.gaussian_filter(e.astype(float), .8)[..., None]; a = a * (1 - k) + np.array(INK) * k; R = np.hypot(x, y)[..., None]; a = np.where(R < 15, hexc("#f4f0df"), a); a = np.where(np.abs(R - 15) < 3, np.array(INK, float), a); save(a, "cards/greenhouse", (480, 320), 84)
def card_tiles():
    """타일 바닥: 잎 무늬 타일 하나를 뒤집어 가며 깐 바닥"""
    t = tile("leaf").resize((160, 160), Image.LANCZOS); im = Image.new("RGB", (720, 480)); 
    for j in range(4):
        for i in range(6):
            q = t
            if i % 2: q = q.transpose(Image.FLIP_LEFT_RIGHT)
            if j % 2: q = q.transpose(Image.FLIP_TOP_BOTTOM)
            im.paste(q, (i * 160 - 120, j * 160 - 80))
    save(im, "cards/market", (480, 320), 84)

# ── 내 무늬 창의 타일: 위아래와 양옆이 다르게 비스듬히 놓은 꽃과 잎 ──
TILE = {"leaf": ("things/leaf.webp", 0, 1.0, "#e6dfc3", (0, 0)), "rose": ("things/rose.webp", -28, 1.12, "#c9d6da", (0, 0)), "tulip": ("things/tulip.webp", 32, 1.06, "#dfd3b4", (0, 0)), "bell": ("things/bellflower.webp", -34, 1.16, "#d3dcc3", (0, 0))}
def tile(name):
    f, ang, k, base, off = TILE[name]; n = 320; p = Pic(n, n, 40 + len(name)); q = noise(n, n, 90, 7)[..., None]; p.fill(np.ones((n, n), bool), np.clip(hexc(base) + q * 22, 0, 255), .5); p.paint(((34, 1), (16, 1)), 4); im = Image.fromarray(arr(p, 3).astype(np.uint8)).convert("RGBA"); s = Image.open(H + f).convert("RGBA")
    if name == "bell": s = s.crop((0, 0, s.width, int(s.height * .74)))
    s = s.crop(s.getbbox()).rotate(ang, Image.BICUBIC, expand=True); s = s.crop(s.getbbox()); r = n * .86 * k / max(s.size); s = s.resize((round(s.width * r), round(s.height * r)), Image.LANCZOS); im.alpha_composite(shade(s, 4, .2), (max(0, (n - s.width) // 2 + off[0]), max(0, (n - s.height) // 2 + off[1])), ) if s.width <= n and s.height <= n else im.alpha_composite(s.crop(((s.width - min(n, s.width)) // 2, (s.height - min(n, s.height)) // 2, (s.width + min(n, s.width)) // 2, (s.height + min(n, s.height)) // 2)), (max(0, (n - s.width) // 2), max(0, (n - s.height) // 2)))
    return im.convert("RGB")
def do_tiles():
    for n in TILE: save(tile(n), "tiles/" + n, (240, 240), 86)
def do_copy():
    for n in ("note", "note_on", "sign"): save(Image.open(SRC + n + ".webp"), "ui/" + n, q=92)
    save(Image.open(H + "bg/table.webp").convert("RGB"), "ui/shelf", (1200, 600), 78)
    for n, f in (("grandpa", "people/stationer"), ("boy", "customers/boy_happy"), ("girl", "customers/girl_happy")): save(Image.open(H + f + ".webp"), "ui/" + n, q=86)
FONT = os.environ.get("SUN_FONT", "NanumSquareRoundEB.ttf")
if __name__ == "__main__":
    for n in sys.argv[1:] or ["dusk", "dusk_tall", "warm", "wall", "glass", "frame", "disc", "lamp", "village", "cards", "tiles", "copy"]: globals()["do_" + n]()
