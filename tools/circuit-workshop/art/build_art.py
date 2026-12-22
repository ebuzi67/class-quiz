"""반짝반짝 회로 공방 그림 만들기 1/2: 제미나이로 그린 원본 장을 칸마다 잘라 투명 그림으로 만든다.
사용법: python3 tools/circuit-workshop/art/build_art.py <원본 폴더> [부품|물건|고물상|집|건물 ...]   (pip install pillow numpy scipy)
흰 바탕을 지우는 법은 글자 공방 마을의 tools/hangul-town/art/cut.py 를 그대로 빌려 쓴다."""
import sys, os, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.join(HERE, "../../.."); sys.path.insert(0, os.path.join(REPO, "tools/hangul-town/art"))
from cut import cut
OUT = os.path.join(REPO, "circuit-workshop/img/"); SRC = sys.argv[1] if len(sys.argv) > 1 else "."
def save(im, name, w=None, q=86):
    if w and im.width > w: im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    f = OUT + name + ".webp"; os.makedirs(os.path.dirname(f), exist_ok=True); im.save(f, quality=q, method=5); print(name, im.size, os.path.getsize(f) // 1024, "KB")
def cells(sheet, names, hole=None):
    im = Image.open(os.path.join(SRC, sheet)).convert("RGB"); s = im.width / 3; out = {}
    for i, n in enumerate(names):
        if n: x, y = (i % 3) * s, (i // 3) * s; out[n] = cut(im.crop((round(x) + 3, round(y) + 3, round(x + s) - 3, round(y + s) - 3)), n, hole_min=(hole or {}).get(n))
    return out
def arr(im): a = np.asarray(im.convert("RGBA")).astype(float); return a[..., :3], a[..., 3]
def img(rgb, al): return Image.fromarray(np.dstack([np.clip(rgb, 0, 255), np.clip(al, 0, 255)]).round().astype(np.uint8), "RGBA")

def do_parts():
    c = cells("1-parts.png", ["cell", "bulb", "barecell", "barebulb", "switch", "lever", "motor", "magnet", "clipend"], {"lever": 20, "magnet": 200})
    for n in ("bulb", "barebulb"):  # 꺼진 전구: 유리의 누런 빛을 빼서 켜졌을 때와 또렷이 달라 보이게
        rgb, al = arr(c[n]); h, w = al.shape; Y, X = np.mgrid[:h, :w]; top = np.clip((h * (.56 if n == "bulb" else .6) - Y) / (h * .06), 0, 1); mx, mn = rgb.max(2), rgb.min(2); k = (top * (mx > 150))[..., None]; g = rgb.mean(2, keepdims=True) * np.array([.86, .92, .98]); c[n] = img(rgb * (1 - k) + g * k, al)
    rgb, al = arr(c["motor"]); h, w = al.shape; Y, X = np.mgrid[:h, :w]; red = (rgb[..., 0] - rgb[..., 1:].max(2) > 38) & (al > 60) & (X < w * .56)
    fan = nd.binary_fill_holes(nd.binary_closing(red, iterations=3)); lab, n = nd.label(fan); fan = lab == 1 + int(np.argmax(nd.sum(fan, lab, range(1, n + 1)))); fan = nd.binary_dilation(fan, iterations=3) & (al > 20)
    ys, xs = np.where(fan); print("날개 자리(그림 너비·높이의 몇 배)", round(xs.min() / w, 3), round(xs.max() / w, 3), round(ys.min() / h, 3), round(ys.max() / h, 3)); soft = nd.gaussian_filter(fan.astype(float), .7); save(img(rgb, al * soft).crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)), "parts/fan", 240)
    # 날개가 가렸던 몸통은 가장 가까운 몸통 색으로 메운다
    body = (al > 200) & ~nd.binary_dilation(fan, iterations=2) & (X > w * .3); xx = np.where(body.any(0))[0]; idx = nd.distance_transform_edt(~body, return_distances=False, return_indices=True); hull = Image.new("L", (w, h)); by, bx = np.where(body & (X > w * .42)); d = ImageDraw.Draw(hull)
    d.ellipse((w * .315, h * .17, w * .56, h * .80), fill=255); hole = (np.asarray(hull) > 0) & fan; fill = np.dstack([nd.gaussian_filter(rgb[..., k][tuple(idx)], 5) for k in range(3)]); na = np.where(fan, 0, al); na = np.where(hole, 255, na); nr = np.where(hole[..., None], fill, rgb); lab, n = nd.label(na > 30); na = np.where(lab == 1 + int(np.argmax(nd.sum(na > 30, lab, range(1, n + 1)))), na, 0); c["motor"] = img(nr, na)
    for n, im in c.items(): save(im, "parts/" + n, 300, 88)
def do_things():
    for n, im in cells("2-things.png", ["clip", "nail", "foil", "eraser", "straw", "chopstick", "steelcan", "alucan", "bottle"], {"clip": 60, "chopstick": 60}).items(): save(im, "things/" + n, 230)
def do_yard():
    c = cells("3-yard.png", ["crane", "nails", "pipe", "beam", "cart", "barmagnet", "lighthouse", "guide", "guide_happy"], {"crane": 60, "cart": 60, "guide": 80, "guide_happy": 80})
    for n in ("nails", "pipe", "beam", "cart", "barmagnet"): save(c[n], "things/" + n, 280)
    for n in ("guide", "guide_happy"): save(c[n], "people/" + n, 300)
    gantry(c["crane"])
def gantry(c):
    """팔이 하나인 기중기 그림에서 기둥과 가로대를 떼어, 전자석이 좌우로 오가는 넓은 틀을 만든다"""
    w, h = c.size; post = c.crop((0, 0, round(w * .255), h)); beam = c.crop((round(w * .46), round(h * .148), round(w * .78), round(h * .235))); W = 1240; k = 1.9; big = lambda im: im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); post, beam = big(post), big(beam)
    g = Image.new("RGBA", (W, post.height)); y = round(h * .148 * k); x = round(w * .12 * k); flip = False
    while x < W - w * .12 * k: b = beam.transpose(Image.FLIP_LEFT_RIGHT) if flip else beam; g.alpha_composite(b.crop((0, 0, min(b.width, W - x), b.height)), (x, y)); x += beam.width - 2; flip = not flip
    a = post.crop((round(w * .115 * k), 0, post.width, post.height)); g.alpha_composite(a, (0, 0)); m = a.transpose(Image.FLIP_LEFT_RIGHT); g.alpha_composite(m, (W - m.width, 0)); save(g, "yard/gantry", q=84)
    save(big(c.crop((round(w * .80), round(h * .09), w, round(h * .27)))), "yard/pulley")

# ── 건물: 밤 모습과 불 켜진 모습 ──
Q = lambda x0, y0, x1, y1: (x0, y0, x1, y1)
PLACES, MARKET, SUN = "hangul-town/img/places/", "market-map/img/places/", "tools/sun-window/art/src/"
HOUSE = {  # 그림, 창 자리(그림 너비 1000으로 본 네모), 처마나 기둥에 매다는 등(x, y)
    "alley-1": (PLACES + "busstop", [Q(200, 120, 760, 330), Q(432, 352, 618, 465), Q(640, 352, 692, 430), Q(716, 355, 970, 452)], []),
    "alley-2": (PLACES + "postoffice", [Q(162, 424, 246, 616), Q(318, 448, 436, 560), Q(522, 424, 620, 600), Q(750, 428, 800, 622), Q(850, 430, 890, 610)], []),
    "alley-3": (PLACES + "library", [Q(150, 150, 278, 346), Q(415, 150, 543, 346), Q(700, 150, 828, 346), Q(150, 516, 278, 716), Q(700, 516, 828, 716), Q(408, 570, 590, 685)], []),
    "alley-4": (PLACES + "playground", [], [(300, 130), (560, 118), (706, 118), (852, 118)]),
    "alley-5": (PLACES + "clinic", [Q(168, 342, 352, 545), Q(662, 342, 846, 545), Q(442, 360, 572, 478)], []),
    "repair-1": (PLACES + "restaurant", [Q(505, 570, 800, 800), Q(257, 642, 385, 803)], []),
    "repair-2": (PLACES + "firestation", [Q(112, 592, 165, 748), Q(234, 592, 294, 748), Q(580, 372, 640, 438), Q(500, 520, 640, 610)], []),
    "repair-3": (PLACES + "policebox", [Q(138, 358, 232, 588), Q(370, 338, 512, 588), Q(730, 350, 888, 575), Q(570, 437, 688, 625), Q(604, 8, 706, 98)], []),
    "repair-4": (MARKET + "school", [Q(x, y, x + 76, y + 104) for x in (138, 250, 674, 786) for y in (336, 522)] + [Q(430, 368, 576, 440), Q(425, 585, 580, 662)], []),
    "repair-5": (SUN + "stall", [], [(140, 330), (316, 330), (500, 330), (682, 330), (860, 330)]),
    "hill-1": (PLACES + "greenhouse", [Q(105, 300, 240, 560), Q(244, 290, 406, 590), Q(428, 280, 582, 594), Q(598, 296, 746, 736), Q(150, 110, 860, 262)], []),
    "hill-2": (MARKET + "dairy", [Q(490, 92, 562, 172), Q(757, 262, 802, 326), Q(825, 262, 872, 326), Q(446, 246, 648, 405)], []),
    "hill-3": (MARKET + "henhouse", [Q(153, 235, 252, 340), Q(466, 225, 632, 405)], []),
    "hill-4": (MARKET + "mill", [Q(226, 360, 352, 458)], [(420, 316), (690, 316)]),
    "hill-5": ("lighthouse", [Q(395, 145, 585, 292), Q(462, 492, 516, 566), Q(462, 700, 516, 776)], []),
    "magnet": (PLACES + "recycle", [], [(290, 196), (430, 196), (570, 196), (710, 196)]),
}
def lamps(im, spots, k, on):
    d = 4; L = Image.new("RGBA", (im.width * d, im.height * d)); g = ImageDraw.Draw(L)
    for x, y in spots:
        cx, y0, r = x * k * d, y * k * d, 27 * k * d; cy = y0 + 64 * k * d; ink = (42, 39, 51, 255); lw = max(2, int(5 * k * d)); g.line((cx, y0 - 34 * k * d, cx, cy - r), fill=ink, width=lw); g.rounded_rectangle((cx - r * .5, cy - r * 1.6, cx + r * .5, cy - r * .7), int(5 * k * d), fill=(92, 66, 46, 255), outline=ink, width=lw)
        g.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(255, 238, 178, 255) if on else (126, 138, 160, 255), outline=ink, width=lw); g.ellipse((cx - r * .55, cy - r * .6, cx - r * .1, cy - r * .15), fill=(255, 255, 245, 230 if on else 110))
    im.alpha_composite(L.resize(im.size, Image.LANCZOS))
def do_house():
    for name, (f, wins, bulbs) in HOUSE.items():
        im = cells("3-yard.png", [None] * 6 + ["lighthouse"])["lighthouse"] if f == "lighthouse" else Image.open(os.path.join(REPO, f + ".webp")).convert("RGBA"); W = 380; im = im.resize((W, round(im.height * W / im.width)), Image.LANCZOS); k = W / 1000; pad = 26; w, h = W + pad * 2, im.height + pad * 2
        P = Image.new("RGBA", (w, h)); P.paste(im, (pad, pad)); rgb, al = arr(P); al = al / 255; Y, X = np.mgrid[:h, :w]; X, Y = X - pad, Y - pad
        lum = rgb.mean(2, keepdims=True); night = (rgb * .58 + lum * .42) * np.array([.50, .57, .80]) + np.array([10, 14, 32]); n = img(night, al * 255); lamps(n, [(x + pad / k, y + pad / k) for x, y in bulbs], k, False); save(n, "house/" + name, q=82)
        spots = [(a, b, c, d, True) for a, b, c, d in wins] + [(x - 28, y + 36, x + 28, y + 92, False) for x, y in bulbs]; glow = np.zeros((h, w)); box = np.zeros((h, w)); wash = np.zeros((h, w))
        for a, b, c, d, win in spots:
            cx, cy, rx, ry = (a + c) / 2 * k, (b + d) / 2 * k, (c - a) / 2 * k, (d - b) / 2 * k; r = np.hypot((X - cx) / (rx + 34), (Y - cy) / (ry + 34)); glow = np.maximum(glow, np.clip(1 - r, 0, 1) ** 1.5 * .62); wash = np.maximum(wash, np.clip(1 - np.hypot(X - cx, Y - cy) / 190, 0, 1))
            if win: box = np.maximum(box, nd.gaussian_filter(((np.abs(X - cx) < rx) & (np.abs(Y - cy) < ry)).astype(float), 1.2))
        warm = np.array([255, 214, 122.]); m = (.30 + .55 * wash)[..., None]; lit = night * (1 - m) + (rgb * np.array([1.03, .96, .80]) + np.array([8, 4, 0])) * m; b = box[..., None]; lit = lit * (1 - b) + (rgb * .5 + warm * .5 + 22) * b; g = glow[..., None] * .8; lit = lit * (1 - g) + warm * g
        oa = al + glow * (1 - al); col = np.where(oa[..., None] > .004, (np.clip(lit, 0, 255) * al[..., None] + warm * (glow * (1 - al))[..., None]) / np.maximum(oa, .004)[..., None], 0); o = img(col, oa * 255); lamps(o, [(x + pad / k, y + pad / k) for x, y in bulbs], k, True); save(o, "house/" + name + "_on", q=82)
def do_more():
    """더 그린 장: 전자석이 쓰이는 곳 카드, 고물상 문과 수레, 단자와 가위"""
    c = cells("6-more.png", ["speaker", "train", "bare_after", "gate", "cargo", "basket", "terminal", "scissors", "torch"], {"gate": 90, "cargo": 90, "basket": 150, "scissors": 120, "speaker": 0})
    save(c["speaker"], "cards/speaker", 260); save(c["train"], "cards/train", 380); save(c["cargo"], "yard/cargo", 340); save(c["gate"], "yard/gate", 400); save(c["terminal"], "parts/terminal", 120, 90); save(c["scissors"], "ui/scissors", 170)
    save(Image.open(os.path.join(OUT, "parts/motor.webp")), "cards/motor"); m = Image.open(os.path.join(OUT, "parts/motor.webp")).convert("RGBA"); f = Image.open(os.path.join(OUT, "parts/fan.webp")).convert("RGBA"); m.alpha_composite(f, (0, 4)); save(m, "cards/motor"); save(cells("3-yard.png", ["crane"], {"crane": 60})["crane"], "cards/crane", 260)
    for n in ("cell", "barecell"):  # 위험한 지름길일 때 뜨거워진 전지
        rgb, al = arr(Image.open(os.path.join(OUT, f"parts/{n}.webp"))); g = rgb.mean(2, keepdims=True); save(img(rgb * .35 + (g * .75 + 30) * np.array([1.05, .42, .34]) * .75 + np.array([38, 0, 0]), al), f"parts/{n}_hot")
def do_home():
    """전기 약속 여덟 곳: 고치기 전과 고친 뒤. 흰 바탕을 따뜻한 종이색으로 바꾼다"""
    ids = ["lamp", "plug", "fridge", "cooler", "wet", "pull", "strip", "bare"]
    def cell(f, i): im = Image.open(os.path.join(SRC, f)).convert("RGB"); s = im.width / 3; x, y = (i % 3) * s, (i // 3) * s; return im.crop((round(x + s * .02), round(y + s * .02), round(x + s * .98), round(y + s * .98))).resize((330, 330), Image.LANCZOS)
    for i, n in enumerate(ids):
        for tag, (f, k) in (("", ("5-home-after.png", 8) if n == "bare" else ("4-home-before.png", i)), ("_ok", ("6-more.png", 2) if n == "bare" else ("5-home-after.png", i))):
            a = np.asarray(cell(f, k)).astype(float); save(Image.fromarray((np.clip(a / 252, 0, 1) * np.array([252, 246, 230])).astype(np.uint8)), "home/" + n + tag, q=80)
def do_copy():
    """마을 앱들에서 다시 쓰는 그림과, 거기서 만든 밤 풍경"""
    U = os.path.join(REPO, "math/sun-window/img/ui/"); cp = lambda f, name, w=None, q=84: save(Image.open(os.path.join(REPO, f)).convert("RGBA") if Image.open(os.path.join(REPO, f)).mode != "RGB" else Image.open(os.path.join(REPO, f)), name, w, q)
    for n in ("note", "note_on", "sign", "disc", "disc_on", "lamp", "lamp_on"): im = Image.open(U + n + ".webp"); save(im, "ui/" + n, q=90)
    for n in ("busdriver", "mailcarrier", "librarian", "nurse", "cook", "firefighter", "police", "stationer", "florist", "farmer", "cleaner"): cp(f"hangul-town/img/people/{n}.webp", "people/" + n, 190)
    for n in ("boy", "woman", "grandma", "father", "girl"): cp(f"hangul-town/img/customers/{n}.webp", "people/" + n, 190)
    t = Image.open(os.path.join(REPO, "hangul-town/img/bg/table.webp")).convert("RGB"); save(t.resize((1200, round(t.height * 1200 / t.width))), "ui/table", q=70)
    for n in ("dusk", "dusk_tall"):
        im = Image.open(U + n + ".webp").convert("RGB"); w, h = im.size; k = 1400 / w if w > h else 1000 / w; im = im.resize((round(w * k), round(h * k)), Image.LANCZOS); a = np.asarray(im).astype(float); h, w = a.shape[:2]; Y, X = np.mgrid[:h, :w]; lum = a.mean(2, keepdims=True)
        n2 = (a * .5 + lum * .5) * np.array([.36, .43, .68]) + np.array([8, 12, 34]); n2 *= (1 - .22 * np.clip(1 - Y / (h * .3), 0, 1))[..., None]; rng = np.random.default_rng(7); sky = h * (.30 if w > h else .24)
        for _ in range(70):  # 비가 갠 밤하늘의 별
            x, y, r, v = rng.uniform(0, w), rng.uniform(0, sky), rng.uniform(.8, 2.1), rng.uniform(.35, .95); d = np.hypot(X[max(0, int(y) - 7):int(y) + 8, max(0, int(x) - 7):int(x) + 8] - x, Y[max(0, int(y) - 7):int(y) + 8, max(0, int(x) - 7):int(x) + 8] - y); m = (np.clip(1 - (d - r) / 1.4, 0, 1) * v)[..., None]; s = (slice(max(0, int(y) - 7), int(y) + 8), slice(max(0, int(x) - 7), int(x) + 8)); n2[s] = n2[s] * (1 - m) + np.array([246, 238, 206]) * m
        save(Image.fromarray(np.clip(n2, 0, 255).astype(np.uint8)), "ui/" + n.replace("dusk", "night"), q=74); wm = Image.open(U + n + "_warm.webp").convert("RGB"); save(wm.resize((w, h), Image.LANCZOS), "ui/" + n.replace("dusk", "morning"), q=72)
if __name__ == "__main__":
    todo = {"부품": do_parts, "물건": do_things, "고물상": do_yard, "건물": do_house, "더": do_more, "집": do_home, "가져오기": do_copy}
    for k in sys.argv[2:] or todo: todo[k]()
