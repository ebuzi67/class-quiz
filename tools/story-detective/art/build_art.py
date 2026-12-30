"""이야기 탐정단 그림 만들기: 제미나이와 지피티로 그린 원본 장을 칸마다 잘라 투명 그림으로 만들고, 종이와 쪽지 같은 바탕을 색연필 결로 그려요.
사용법: python3 tools/story-detective/art/build_art.py <원본 폴더> [who koki prop scene face ui]   (pip install pillow numpy scipy)"""
import sys, os, numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, "../../../story-detective/img/"); SRC = sys.argv[1]; WANT = sys.argv[2:] or ["who", "koki", "prop", "scene", "face", "ui"]
def load(n): return np.asarray(Image.open(os.path.join(SRC, n)).convert("RGB")).astype(float)
def clear(im):
    """빗살 사이나 등불 손잡이 안쪽처럼 좁은 틈에 남은 자홍을 마저 빼요. 분홍이나 보라가 진짜 색인 그림에는 쓰지 않아요."""
    r, g, b = im[..., 0], im[..., 1], im[..., 2]; k = np.clip(np.minimum(r, b) - g, 0, 255); o = im.copy(); o[..., 3] *= np.clip(1 - (k - 30) / 130, 0, 1); x = np.maximum(k - 4, 0); o[..., 0] -= x; o[..., 2] -= x; return o
def key(a):
    """자홍 바탕을 지우고 연필 선 가장자리에 밴 자홍을 빼요."""
    r, g, b = a[..., 0], a[..., 1], a[..., 2]; k = np.minimum(r, b) - g; bg = np.array([255, 0, 255.]); al = 1 - np.clip((k - 60) / 165, 0, 1); near = nd.binary_dilation(k > 200, iterations=3); al = np.where(near, np.minimum(al, 1 - np.clip((k - 12) / 220, 0, 1)), al)
    f = np.clip(al, .12, 1)[..., None]; o = np.where((al < .995)[..., None], np.clip((a - bg * (1 - f)) / f, 0, 255), a); e = nd.binary_dilation(al < .5, iterations=3); x = np.where(e, np.maximum(np.minimum(o[..., 0], o[..., 2]) - o[..., 1] - 8, 0), 0); o[..., 0] -= x; o[..., 2] -= x
    return np.dstack([o, np.where(al < .06, 0, al) * 255])
def trim(im, pad=3): ys, xs = np.where(im[..., 3] > 14); H, W = im.shape[:2]; return im[max(0, ys.min() - pad):min(H, ys.max() + pad + 1), max(0, xs.min() - pad):min(W, xs.max() + pad + 1)]
def cells(n, cols, rows, names, grow=4, least=.012):
    """이어진 덩어리를 찾아 가운데가 놓인 칸의 것으로 나눠요. 오른쪽 아래의 별 표시는 어느 그림에도 넣지 않아요."""
    a = load(n); H, W = a.shape[:2]; k = key(a); s = W / 1152; al = k[..., 3] > 60; star = np.zeros_like(al); star[round(708 * s):round(780 * s), round(1003 * s):round(1066 * s)] = True
    lab, n = nd.label(nd.binary_dilation(al, iterations=grow)); sz = nd.sum(al, lab, range(1, n + 1)); cm = nd.center_of_mass(al, lab, range(1, n + 1)); inside = nd.sum(al & star, lab, range(1, n + 1)); own = {}
    for i, (z, (y, x)) in enumerate(zip(sz, cm)):
        if z and inside[i] / z < .6: own.setdefault(int(y * rows / H) * cols + int(x * cols / W), []).append((z, i + 1))
    out = {}
    for i, name in enumerate(names):
        if not name: continue
        if i not in own: print("빈 칸:", name); continue
        big = max(own[i])[0]; m = np.isin(lab, [j for z, j in own[i] if z > big * least]); q = k.copy(); q[..., 3] *= m; out[name] = trim(q if name in LILAC else clear(q))
    return out
def plain_tail(im):
    """너구리 꼬리에는 줄무늬가 없어요. 굵은 줄무늬만 고르게 펴고 연필 선과 털 결은 남겨요."""
    H, W = im.shape[:2]; Y, X = np.mgrid[:H, :W]; o = im[..., 3] > 60; rgb = im[..., :3]; m = o & (X > W * .67) & (Y > H * .5) & (Y < H * .92); lab, n = nd.label(m); sz = nd.sum(m, lab, range(1, n + 1)); m = lab == 1 + int(np.argmax(sz)); s = 3.2
    w = nd.gaussian_filter(m.astype(float), s) + 1e-6; g = rgb.mean(2); low = nd.gaussian_filter(np.where(m, g, 0), s) / w; ref = np.array([134, 112, 92.]); line = np.clip(g / np.maximum(low, 1), .35, 1.18); f = np.clip(nd.distance_transform_edt(m) / 3.5, 0, 1) * np.clip((X - W * .67) / (W * .05), 0, 1); im[..., :3] = rgb * (1 - f[..., None]) + ref * line[..., None] * f[..., None]; return im
def pil(im): return Image.fromarray(np.clip(im, 0, 255).round().astype(np.uint8), "RGBA")
def save(p, name, h=None, w=None, q=88):
    if not isinstance(p, Image.Image): p = pil(p)
    k = min(1, h / p.height if h else w / p.width if w else 1); p = p.resize((max(1, round(p.width * k)), max(1, round(p.height * k))), Image.LANCZOS) if k < 1 else p
    f = OUT + name + ".webp"; os.makedirs(os.path.dirname(f), exist_ok=True); p.save(f, quality=q, method=6, alpha_quality=92); print(name, p.size, os.path.getsize(f) // 1024, "KB")
LILAC = {"plate", "covered", "book1"}
SHEETS = {"who": [("1-case1.png", 3, 3, "bear_n bear_h fox_n fox_h racc_n racc_s racc_h - -"), ("2-case2.png", 3, 3, "turtle_n turtle_h otter_n otter_h duck_n duck_s gull_n gull_s -"), ("3-case3.png", 3, 3, "goat_n goat_s goat_h rabbit_n rabbit_s rabbit_h sqw_n sqw_h -"), ("5-props.png", 4, 3, "- - - - fawn - - - - - gull_h -")],
    "koki": [("4-koki.png", 4, 3, "hi point joy think - - - - - - - -")], "prop": [("4-koki.png", 4, 3, "- - - - - - - - mark1 mark2 mark3 -"), ("5-props.png", 4, 3, "- - bell boat - scarf book1 book2 book3 open - -"), ("14-tteok.png", 2, 2, "plate covered - -")]}
BOOK, MARK = (.26, .38, .87, .7), (.178, .36, .822, .675)  # 약과가 있던 자리(그림 너비와 높이의 몇 배)
def sheets(kind):
    for f, c, r, names in SHEETS[kind]:
        for n, im in cells(f, c, r, [None if x == "-" else x for x in names.split()]).items(): save(plain_tail(im) if n.startswith("racc") else im, f"{kind}/{n}", w=330 if f[:2] == "14" else None)
    if kind == "prop": put_tteok()
def put_tteok():
    """처음 그림의 책과 책갈피에는 약과가 있어요. 그 자리를 천과 같은 색으로 메우고 꿀떡 접시를 얹어요."""
    plate = Image.open(OUT + "prop/plate.webp").convert("RGBA")
    for n, box, w in (("book1", BOOK, .62), ("mark1", MARK, .7)):
        im = Image.open(OUT + f"prop/{n}.webp").convert("RGBA"); a = np.asarray(im).astype(float); x0, y0, x1, y1 = [round(v * s) for v, s in zip(box, (im.width, im.height) * 2)]; m = np.zeros(a.shape[:2], bool); m[y0:y1, x0:x1] = True; f = a[..., :3].copy(); up, dn = f[y0 - 6:y0, x0:x1].mean((0, 1)), f[y1:y1 + 6, x0:x1].mean((0, 1)); f[y0:y1, x0:x1] = up + (dn - up) * np.linspace(0, 1, y1 - y0)[:, None, None]
        g = np.random.default_rng(2).normal(0, 1, m.shape); g = nd.gaussian_filter(g, .8); f[m] += (g / g.std() * 3)[m][:, None]; a[..., :3] = f; im = pil(a); q = plate.resize((round(im.width * w), round(im.width * w * plate.height / plate.width)), Image.LANCZOS); im.alpha_composite(q, (round((x0 + x1 - q.width) / 2), round((y0 + y1 - q.height) / 2))); save(im, "prop/" + n, q=90)
SCENES = {"tteok_a": "6-rain.png", "tteok_b": "7-share.png", "bell_a": "8-fog.png", "bell_b": "9-morning.png", "scarf_a": "10-snow.png", "scarf_b": "11-snowman.png", "museum": "12-museum.png", "room": "13-room.png"}
def do_scene():
    for n, f in SCENES.items():
        p = os.path.join(SRC, f)
        if not os.path.exists(p): print("없음", f); continue
        a = Image.open(p).convert("RGB"); W, H = a.size; a = a.crop((round(W * .012), round(H * .012), round(W * .988), round(H * .988))); save(a, "scene/" + n, w=1600, q=80)
def do_told():
    """글과 그림이 어긋나지 않게, 글에 적힌 물건을 장면에 넣어요. _c는 물건이 있는 장면, 사건 1의 _d는 접시를 옮긴 뒤. _a는 물건이 없는 장면(마지막 장의 움직이는 그림도 여기서 시작해요)."""
    sc = lambda n: np.asarray(Image.open(OUT + f"scene/{n}.webp").convert("RGB")).astype(float); put = lambda n, a: save(Image.fromarray(np.clip(a, 0, 255).round().astype(np.uint8)), "scene/" + n, q=82)
    # 사건 2: 끝 장면에 달린 종을 같은 자리에 옮겨 달고 안개 낀 날의 빛깔로 낮춰요
    a, b = sc("bell_a"), sc("bell_b"); y0, y1, x0, x1 = 392, 530, 975, 1050; s = b[y0:y1, x0:x1]; Y, X = np.mgrid[y0:y1, x0:x1]; m = ((s[..., 0] - s[..., 2] > 14) | (s.mean(2) < 95)) & (np.abs(X - 1018) < np.where(Y < 419, 9, 34)); lab, n = nd.label(m); m = nd.binary_fill_holes(lab == 1 + int(np.argmax(nd.sum(m, lab, range(1, n + 1))))); al = nd.gaussian_filter(m.astype(float), .6)[..., None]; a[y0:y1, x0:x1] = a[y0:y1, x0:x1] * (1 - al) + s * np.array([.86, .88, .93]) * al; put("bell_c", a)
    # 사건 3: 목에 두른 목도리와 눈 위의 그림자. 사건 1: 평상 위의 접시, 마루 구석의 보자기 덮은 접시
    def lay(base, im, x, y, w, tone, blur, down, deep):
        im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS); q = np.asarray(im).astype(float); big = np.zeros(base.shape[:2]); H = q.shape[0]; big[y:y + H, x:x + w] = q[..., 3] / 255; sh = nd.gaussian_filter(np.roll(big, down, 0), blur)[..., None] * deep; o = base * (1 - sh * (1 - np.array([.45, .5, .62]))); al = big[..., None]; c = np.zeros_like(base); c[y:y + H, x:x + w] = q[..., :3] * np.array(tone); return o * (1 - al) + c * al
    worn = pil(trim(key(load("15-scarf.png")))); put("scarf_c", lay(sc("scarf_a"), worn, 243, 467, 120, (.93, 1.25, 1.25), 2.4, 4, .55))
    pic = lambda n: Image.open(OUT + f"prop/{n}.webp").convert("RGBA"); put("tteok_c", lay(sc("tteok_a"), pic("plate"), 262, 548, 180, (.93, .95, .96), 4, 6, .6)); put("tteok_d", lay(sc("tteok_a"), pic("covered"), 868, 484, 126, (.9, .9, .9), 3, 4, .6))
# 얼굴: 전신 그림에서 얼굴 가운데(그림 너비의 몇 배), 위쪽(그림 높이의 몇 배), 크기(그림 높이의 몇 배). 이름 갈피와 쪽지에 써요
FACES = {"bear": (.41, -.01, .55), "fox": (.5, -.01, .56), "racc": (.42, -.01, .56), "turtle": (.5, -.01, .46), "otter": (.42, -.01, .5), "duck": (.44, -.01, .52), "gull": (.36, -.01, .47), "goat": (.5, .06, .46), "rabbit": (.47, .17, .46), "sqw": (.355, .06, .47)}
def do_face():
    for k, (cx, y, sz) in FACES.items():
        im = Image.open(OUT + f"who/{k}_n.webp").convert("RGBA"); s = round(im.height * sz); sq = Image.new("RGBA", (s, s), (220, 234, 232, 255)); q = Image.new("RGBA", (s, s)); q.paste(im, (round(s / 2 - cx * im.width), round(-y * im.height))); sq.alpha_composite(q)
        m = Image.new("L", (s * 4, s * 4)); ImageDraw.Draw(m).ellipse((4, 4, s * 4 - 5, s * 4 - 5), fill=255); sq.putalpha(m.resize((s, s), Image.LANCZOS)); save(sq, "face/" + k, h=140, q=90)
def paper(w, h, r, col, line, seed, wob=1.6, grain=5, edge=2.2, double=False, shade=None):
    """가장자리가 손으로 자른 듯 흔들리는 종이. 두 배로 그려 줄여요."""
    K = 2; W, H = w * K, h * K; rng = np.random.default_rng(seed); Y, X = np.mgrid[:H, :W].astype(float); n = lambda s: (lambda z: z / z.std())(nd.gaussian_filter(rng.normal(0, 1, (H, W)), s)); m = 5 * K
    dx = np.maximum(np.abs(X - W / 2) - (W / 2 - m - r * K), 0); dy = np.maximum(np.abs(Y - H / 2) - (H / 2 - m - r * K), 0); d = np.hypot(dx, dy) - r * K + n(16) * wob * K * .8 + n(3) * .5; al = np.clip(.5 - d, 0, 1)
    c = np.ones((H, W, 3)) * np.array(col, float); fib = nd.gaussian_filter(rng.normal(0, 1, (H, W)), (1.2, 7)); fib /= fib.std(); c += (n(1.1) * grain * .55 + fib * grain * .5 + n(30) * grain * .5)[..., None]
    if shade is not None: t = np.clip(1 + (d + 16 * K) / (16 * K), 0, 1)[..., None] ** 2 * .5; c = c * (1 - t) + np.array(shade, float) * t
    ink = np.array(line, float); press = np.clip(.78 + n(5) * .16, .3, 1); L = np.clip(1 - np.abs(d + edge * K * .6) / (edge * K * .62), 0, 1) ** .8 * press
    if double: L = np.maximum(L, np.clip(1 - np.abs(d + 5.2 * K + n(12) * .8 * K) / (.8 * K), 0, 1) * press * .5)
    c = c * (1 - L[..., None]) + ink * L[..., None]; return Image.fromarray(np.dstack([np.clip(c, 0, 255), al * 255]).astype(np.uint8), "RGBA").resize((w, h), Image.LANCZOS)
def do_ui():
    TEAL, INK = (23, 71, 77), (58, 66, 74); save(paper(220, 200, 20, (244, 248, 247), (36, 60, 66), 3, double=True), "ui/panel", q=90); save(paper(200, 120, 13, (255, 255, 255), (104, 138, 140), 5, wob=1.2, grain=2.5, edge=1.8), "ui/slip", q=92); save(paper(200, 120, 13, (252, 226, 196), (226, 128, 44), 6, wob=1.2, grain=4, edge=2.4), "ui/slip_on", q=92)
    save(paper(200, 120, 13, (212, 232, 229), (66, 124, 126), 7, wob=1.3, grain=4, edge=1.8), "ui/know", q=92); save(paper(200, 120, 14, TEAL, (12, 44, 49), 8, wob=1.2, grain=5, edge=1.8), "ui/teal", q=92); save(paper(200, 120, 14, (244, 248, 247), (36, 60, 66), 9, wob=1.2, grain=4, edge=2), "ui/key", q=92); save(paper(200, 120, 14, (221, 235, 232), (126, 160, 160), 10, wob=1.2, grain=4, edge=1.5), "ui/tab", q=92)
    save(paper(260, 160, 18, (15, 53, 59), (8, 34, 39), 11, wob=1.5, grain=5, edge=1.8), "ui/tray", q=92); save(paper(132, 132, 60, (244, 248, 247), (36, 60, 66), 12, wob=1.4, grain=4, edge=2.2), "ui/round", q=92)
    W = H = 420; rng = np.random.default_rng(4); a = np.ones((H, W, 3)) * np.array(TEAL, float); f = nd.gaussian_filter(rng.normal(0, 1, (H, W)), (1, 9), mode="wrap"); g = nd.gaussian_filter(rng.normal(0, 1, (H, W)), 1.1, mode="wrap"); b = nd.gaussian_filter(rng.normal(0, 1, (H, W)), 40, mode="wrap"); a += (f / f.std() * 2.4 + g / g.std() * 2 + b / b.std() * 3)[..., None]; save(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)), "ui/desk", q=80)
    # 안개: 구름 결을 여러 크기로 겹친 옅은 띠
    W, H = 800, 380; rng = np.random.default_rng(9); z = sum(nd.gaussian_filter(rng.normal(0, 1, (H, W)), (s * .5, s)) / nd.gaussian_filter(rng.normal(0, 1, (H, W)), (s * .5, s)).std() * s for s in (12, 28, 60)); z = (z - z.min()) / (z.max() - z.min()); Y, X = np.mgrid[:H, :W]; e = np.clip(1 - ((X / W - .5) / .5) ** 2, 0, 1) * np.clip(1 - ((Y / H - .5) / .5) ** 2, 0, 1); al = np.clip(z * 1.5 - .15, 0, 1) * np.sqrt(e); save(Image.fromarray(np.dstack([np.full((H, W), 222), np.full((H, W), 233), np.full((H, W), 236), al * 235]).astype(np.uint8), "RGBA"), "ui/fog", q=70)
for k in WANT: {"who": lambda: sheets("who"), "koki": lambda: sheets("koki"), "prop": lambda: sheets("prop"), "scene": lambda: (do_scene(), do_told()), "face": do_face, "ui": do_ui}[k]()
