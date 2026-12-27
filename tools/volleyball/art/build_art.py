"""팡팡 배구단 그림 만들기: 제미나이로 그린 원본 장(초록 바탕)을 칸마다 잘라 투명 그림으로 만들어요.
사용법: python3 tools/volleyball/art/build_art.py <원본 폴더> [body heads hair gym props flags crowd rest]   (pip install pillow numpy scipy)
몸 조각은 관절 자리(위 끝, 아래 끝)를 숫자로 재서 volleyball/js/parts.js 에 적어요."""
import sys, os, json, numpy as np
from PIL import Image
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.join(HERE, "../../.."); OUT = os.path.join(REPO, "volleyball/img/")
SRC = sys.argv[1]; WANT = sys.argv[2:] or ["body", "heads", "hair", "gym", "props", "flags", "crowd", "rest"]
def load(n): return np.asarray(Image.open(os.path.join(SRC, n)).convert("RGB")).astype(float)
def key(a, c="g"):
    """바탕색을 지우고 가장자리에 밴 색을 뺀다. c: g 초록, m 자홍"""
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    if c == "g": k = g - np.maximum(r, b)
    else: k = np.minimum(r, b) - g
    al = 1 - np.clip((k - 14) / 120, 0, 1); al = np.where(k > 150, 0, al); o = a.copy()
    if c == "g": o[..., 1] = np.minimum(g, np.maximum(r, b) + 4)
    else: e = np.maximum(k, 0) * (al < .999); o[..., 0] = r - e; o[..., 2] = b - e
    f = np.clip(al, .15, 1)[..., None]; bg = np.array([0, 255, 0.]) if c == "g" else np.array([255, 0, 255.])
    un = (a - bg * (1 - f)) / f; mix = (al < .98)[..., None] & (al > .15)[..., None]
    if c == "g": un[..., 1] = np.minimum(un[..., 1], np.maximum(un[..., 0], un[..., 2]) + 4)
    o = np.where(mix, np.clip(un, 0, 255), o)
    if c == "g":  # 초록을 빼면서 가장자리에 도는 분홍빛도 걷어 내요
        e = nd.binary_dilation(al < .3, iterations=5); p = np.where(e, np.maximum(np.minimum(o[..., 0], o[..., 2]) - o[..., 1] - 4, 0), 0); o[..., 0] -= p; o[..., 2] -= p
    return np.dstack([o, al * 255])
def biggest(im, keep=1, near=0):
    al = im[..., 3] > 40; lab, n = nd.label(nd.binary_dilation(al, iterations=near) if near else al)
    if n == 0: return im
    sz = nd.sum(al, lab, range(1, n + 1)); keep = min(keep, n); ok = np.isin(lab, 1 + np.argsort(sz)[::-1][:keep]); im = im.copy(); im[..., 3] *= ok; return im
def trim(im, pad=2):
    ys, xs = np.where(im[..., 3] > 12); y0, y1, x0, x1 = max(0, ys.min() - pad), ys.max() + 1 + pad, max(0, xs.min() - pad), xs.max() + 1 + pad; return im[y0:y1, x0:x1]
def pil(im): return Image.fromarray(np.clip(im, 0, 255).round().astype(np.uint8), "RGBA")
def save(im, name, h=None, w=None, q=88):
    im = im if isinstance(im, Image.Image) else pil(im); k = (h / im.height if h else w / im.width if w else 1); k = min(k, 1.0)
    if k < 1: im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
    f = OUT + name + ".webp"; os.makedirs(os.path.dirname(f), exist_ok=True); im.save(f, quality=q, method=6, alpha_quality=95); print(name, im.size, os.path.getsize(f) // 1024, "KB"); return im
def cells(a, cols, rows, c="g", cuts=None):
    H, W = a.shape[:2]; k = key(a, c); out = []
    xs = [W * i / cols for i in range(cols + 1)]; ys = cuts or [H * j / rows for j in range(rows + 1)]
    for j in range(rows):
        for i in range(cols): out.append(k[round(ys[j]):round(ys[j + 1]), round(xs[i]):round(xs[i + 1])])
    return out
def unspark(a, box, al=.5):
    """제미나이 반짝이 표시(흰 별)를 걷어낸다: 별 자리만 둘레 색으로 메운다"""
    x0, y0, x1, y1 = box; s = a[y0:y1, x0:x1]; med = np.dstack([nd.median_filter(s[..., i], 41) for i in range(3)]); d = (s - med).mean(2); m = nd.binary_dilation(d > 9, iterations=3); idx = nd.distance_transform_edt(m, return_distances=False, return_indices=True)
    fill = np.dstack([nd.gaussian_filter(s[..., i][tuple(idx)], 3) for i in range(3)]); w = nd.gaussian_filter(m.astype(float), 1)[..., None]; a[y0:y1, x0:x1] = s * (1 - w) + fill * w

U = 4  # 인형의 1칸을 그림 점 4개로
# 조각마다: 1칸이 원본 몇 점인지의 거꾸로(칸/점), 위 관절(x, y), 아래 관절(x, y). 원본에서 잘라 낸 그림 속 자리예요.
JOINT = dict(torso=(.165, (78, 318), (62, 74)), arm=(.128, (52, 44), (46, 262)), fore=(.124, (32, 22), (56, 234)), open=(.098, (38, 66), (62, 200)), fist=(.098, (104, 128), (104, 230)),
             thigh=(.129, (70, 34), (68, 292)), shin=(.123, (52, 40), (30, 316)), shoe=(.108, (42, 16), (120, 150)), hand=(.098, (38, 64), (66, 180)))
def skinmask(im):
    r, g, b = im[..., 0], im[..., 1], im[..., 2]; m = (r - b > 34) & (r > 105) & (im[..., 3] > 60); m = nd.binary_closing(nd.binary_opening(m, iterations=1), iterations=4) & (im[..., 3] > 60)
    lab, n = nd.label(m); sz = nd.sum(m, lab, range(1, n + 1)) if n else []; return np.isin(lab, 1 + np.where(np.array(sz) > 400)[0])
def soft(m): return nd.gaussian_filter(m.astype(float), .8)
def unit(im, k): p = pil(im); return p.resize((max(1, round(p.width * k * U)), max(1, round(p.height * k * U))), Image.LANCZOS)
def body_skin(im, m): px = im[m & (im[..., 3] > 240)][:, :3]; return np.median(px[px.sum(1) > 480], axis=0)
def do_body():
    a = load("1-body.png"); names = ["torso", "arm", "fore", "open", "fist", "thigh", "shin", "shoe", "hand", "ball", "whistle", "trophy"]; meta = {}; P = {}
    for n, im in zip(names, cells(a, 4, 3)): P[n] = trim(biggest(im))
    # 몸통의 팔 구멍을 천으로 메워요
    t = P["torso"]; H, W = t.shape[:2]; Y, X = np.mgrid[:H, :W]; hole = nd.binary_dilation(((X - 53) / 37.) ** 2 + ((Y - 113) / 55.) ** 2 < 1, iterations=1); hole &= t[..., 3] > 200; ring = nd.binary_dilation(hole, iterations=5)
    base = np.array([232, 230, 226.]) + ((X - 60) / 90. * 14)[..., None]; n = nd.gaussian_filter(np.random.default_rng(3).normal(0, 1, (H, W)), 1.2) * 9; w = nd.gaussian_filter(ring.astype(float), 2.5)[..., None] * (t[..., 3:] > 200)
    t[..., :3] = t[..., :3] * (1 - w) + (base + n[..., None]) * w
    f = P["fist"]; f[:104, :, 3] = 0; f[104:128, :, 3] *= np.linspace(0, 1, 24)[:, None]
    # 이어지는 끝을 다듬어요: 살이 잘린 끝의 밝은 테를 깎고, 무릎과 팔꿈치에서 겹치는 자리를 둥글고 흐리게
    for n in ("arm", "fore", "thigh", "shin", "open", "hand"): q = P[n]; q[..., 3] = np.where(nd.binary_erosion(q[..., 3] > 128, iterations=2), q[..., 3], 0); q[..., 3] = nd.gaussian_filter(q[..., 3], .8)
    q = P["shin"]; q[:52, :, 3] *= np.clip((np.arange(52) - 34) / 16., 0, 1)[:, None]
    def rnd(q, cx, cy, r): YY, XX = np.mgrid[:q.shape[0], :q.shape[1]]; q[..., 3] *= np.where(YY > cy, np.clip((r - np.hypot(XX - cx, YY - cy)) / 5., 0, 1), 1)
    rnd(P["thigh"], 68, 290, 44); rnd(P["arm"], 46, 256, 33)
    q = P["fore"]; q[:26, :, 3] *= np.clip((np.arange(26) - 4) / 14., 0, 1)[:, None]
    for n in ("open", "hand"): q = P[n]; q[:58, :, 3] *= np.clip((np.arange(58) - 30) / 20., 0, 1)[:, None]
    med = np.mean([body_skin(P[n], skinmask(P[n])) for n in ("fore", "thigh", "hand")], axis=0); print("몸 살색", med)
    for n, (k, top, bot) in JOINT.items():
        im = P[n]; sk = skinmask(im) if n not in ("shoe",) else np.zeros(im.shape[:2], bool)
        if n == "torso": sk &= Y < 74
        layers = {}; s = soft(sk) * (im[..., 3] > 0)
        if sk.any(): l = im.copy(); l[..., :3] = np.clip(im[..., :3] / med * 232, 0, 255); l[..., 3] = im[..., 3] * np.clip(s * 1.6, 0, 1); layers["s"] = l
        if (~sk & (im[..., 3] > 60)).mean() > .06:
            l = im.copy(); l[..., 3] = im[..., 3] * np.clip((1 - s) * 1.6, 0, 1)
            if n in ("torso", "arm"): g = im[..., :3].mean(2, keepdims=True); l[..., :3] = np.clip(g * 1.035, 0, 255)
            layers["u"] = l
        if n == "shoe":
            g = im[..., :3].mean(2); sat = im[..., :3].max(2) - im[..., :3].min(2); H2, W2 = g.shape; Y2, X2 = np.mgrid[:H2, :W2]; st = (g > 135) & (g < 206) & (sat < 26) & (X2 > 74) & (X2 < 140) & (Y2 > 44) & (Y2 < 118); st = nd.binary_opening(st, iterations=2); lab, c = nd.label(st)
            if c: sz = nd.sum(st, lab, range(1, c + 1)); st = np.isin(lab, 1 + np.where(sz > 180)[0])
            l = im.copy(); l[..., :3] = 235; l[..., 3] = 255 * soft(nd.binary_dilation(st, iterations=1)); layers["c"] = l
        for q, l in layers.items(): save(unit(l, k), "body/" + n + "_" + q)
        meta[n] = dict(a=[round(top[0] * k, 2), round(top[1] * k, 2)], b=[round(bot[0] * k, 2), round(bot[1] * k, 2)], w=round(im.shape[1] * k, 2), h=round(im.shape[0] * k, 2), l="".join(layers))
    save(P["ball"], "ball", h=170); save(P["whistle"], "ui/whistle", h=120); save(P["trophy"], "ui/trophy", h=240)
    return meta
def do_heads():
    a = load("2-heads.png"); unsk = a[1160:1420, 1290:1420]; meta = []
    # 마지막 얼굴의 반짝이 표시: 같은 자리에 같은 얼굴을 그린 곱슬머리 아이의 코 둘레를 옮겨 덮어요
    x0, y0, x1, y1, dy = 1296, 1290, 1420, 1420, 735; s = a[y0:y1, x0:x1]; r = a[y0 - dy:y1 - dy, x0:x1]; Y, X = np.mgrid[y0:y1, x0:x1]; m = nd.gaussian_filter(((np.abs(X - 1357) / 47.) ** 1.3 + (np.abs(Y - 1353) / 52.) ** 1.3 < 1).astype(float), 5)[..., None]
    a[y0:y1, x0:x1] = s * (1 - m) + r * m
    k = 46 / 292.; cuts = [0, 398, 768 - 0, 1140, 1536]
    ks = cells(a, 4, 4, cuts=cuts)
    for i in range(8):
        r = i // 4 * 2; c = i % 4; calm, joy = trim(biggest(ks[r * 4 + c], 1, 3)), trim(biggest(ks[(r + 1) * 4 + c], 1, 3)); info = {}
        for nm, im in (("calm", calm), ("joy", joy)):
            sk = skinmask(im); H, W = sk.shape; low = np.where(sk.sum(1) > 30)[0].max(); xs = np.where(sk[max(0, low - 12)])[0]; nx, ny = (xs.min() + xs.max()) / 2, low
            save(unit(im, k), f"head/{i}_{nm}"); info[nm] = dict(a=[round(nx * k, 2), round(ny * k, 2)], w=round(W * k, 2), h=round(H * k, 2))
        face = calm[skinmask(calm) & (calm[..., 3] > 240)][:, :3]; face = np.median(face[face.sum(1) > 440], axis=0); info["skin"] = "#%02x%02x%02x" % tuple(int(min(255, v / .93)) for v in face); meta.append(info); print(i, info)
    return meta
def disk(r): y, x = np.mgrid[-r:r + 1, -r:r + 1]; return x * x + y * y <= r * r + .5
# 얼굴 옆으로 흘러내린 가는 머리카락 자리(두 배로 키운 얼굴 그림의 왼쪽, 위, 오른쪽, 아래)
WISP = {0: (388, 215, 420, 335), 1: (348, 215, 380, 335), 6: (352, 210, 380, 310)}
def hair_layer(i, nm):
    """얼굴 그림에서 머리카락만 골라 밝은 회색으로 바꾼다. 게임이 여기에 고른 색을 입혀 얼굴 위에 덮어요. 눈썹, 눈, 입, 머리띠, 머리끈은 빼요."""
    im = Image.open(OUT + f"head/{i}_{nm}.webp").convert("RGBA"); w, h = im.size; a = np.asarray(im.resize((w * 2, h * 2), Image.LANCZOS)).astype(float)
    r, g, b, al = [a[..., k] for k in range(4)]; lum = .3 * r + .59 * g + .11 * b; warm = r - b; H, W = lum.shape; Y, X = np.mgrid[:H, :W]; brown = i in (3, 7)
    band = (r - g > 62) & (r > 150) & (warm > 70) if i == 1 else (warm > 70) & (r > 150) & (X < W * .45) & (Y < H * .25) if i == 0 else np.zeros_like(lum, bool); band = nd.binary_dilation(band, iterations=2)
    m = ~((lum > 150) | ((lum > 118) & (warm > 62))) & ~band & (al > 90)
    if not brown: m |= (lum < 172) & (warm < 78) & (Y < H * .36) & ~band & (al > 90)  # 윤기
    core = nd.binary_opening(m, disk(5)); lab, n = nd.label(core); sz = nd.sum(core, lab, range(1, n + 1)); cen = nd.center_of_mass(core, lab, range(1, n + 1)); ok = []
    for k, (cy, cx) in enumerate(cen):
        if .34 * H < cy < .66 * H and .40 * W < cx < .97 * W and sz[k] < 3000: continue  # 눈썹과 눈동자
        if .66 * H <= cy and .45 * W < cx < .86 * W: continue  # 입
        if sz[k] > 150: ok.append(k + 1)
    core = nd.binary_closing(np.pad(np.isin(lab, ok), 12), disk(5))[12:-12, 12:-12] & ~band & (al > 40); gap = ~core & (al > 40) & ~band; lab, n = nd.label(gap); sz = nd.sum(gap, lab, range(1, n + 1)); core |= np.isin(lab, [k + 1 for k in range(n) if sz[k] < 900])
    grow = nd.binary_dilation(core, disk(1), iterations=5 if i in (0, 4) else 2 if i == 7 else 9, mask=m | core)
    if i in WISP: x0, y0, x1, y1 = WISP[i]; z = np.zeros_like(m); z[y0:y1, x0:x1] = 1; grow |= z & m
    grow = nd.binary_dilation(grow, iterations=1); inner = nd.binary_erosion(grow, iterations=4); A = nd.gaussian_filter(grow.astype(float), 1.1); sk = 160 if brown else np.median(lum[(lum > 150) & (warm > 40) & (al > 200)])
    A = np.where(inner, A, A * np.clip((sk * .93 - lum) / (sk * .25), 0, 1))  # 살과 닿는 가장자리는 어두운 만큼만
    if band.any(): A *= 1 - nd.gaussian_filter(band.astype(float), .8)
    t = np.clip(lum / np.median(lum[core]), 0, 3); v = np.where(t < 1, 205 * t ** .8, np.clip(205 * t ** .32, 0, 255)); d = 1 - v / 255; return np.dstack([v, v * (1 - .16 * d), v * (1 - .10 * d), np.clip(A, 0, 1) * al]), w  # 그늘은 살짝 따뜻하게
def do_hair():
    for i in range(8):
        for nm in ("calm", "joy"): l, w = hair_layer(i, nm); save(l, f"hair/{i}_{nm}", w=w, q=86)
# ---------- 체육관: 무대 좌표로 x -240~1520, y -242~890 ----------
VX0, VY0, VW, VH, FLOOR = -240, -242, 1760, 1132, 430
def proj(x, z, h=0):
    """view.js 의 VB.proj 와 같은 계산이에요. 하나를 고치면 둘 다 고쳐요."""
    k = 1.06 - .12 * z / 6.5; return 640 + x * (84.9 - 10.1 * z / 6.5) + (z - 3.25) * 7.5, 600 - 128 * z / 6.5 - h * 112 * k
def do_gym():
    from PIL import ImageDraw, ImageFilter
    a = load("3-gym.png"); a = a[4:-6, 8:-8].copy(); w = np.clip(np.minimum(np.arange(130), np.arange(130)[::-1]) / 24., 0, 1)[None, :, None]; a[660:800, 1355:1485] = a[660:800, 1355:1485] * (1 - w) + a[660:800, 1215:1345] * w  # 반짝이 자리는 옆 마루로 덮어요
    H, W = a.shape[:2]; k = VW / W; im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    fl = round(H * .6795); top = im.crop((0, 0, W, fl)).resize((VW, round(fl * k)), Image.LANCZOS); bot = im.crop((0, fl, W, H)).resize((VW, VY0 + VH - FLOOR), Image.LANCZOS)
    bg = Image.new("RGB", (VW, VH)); ty = FLOOR - VY0 - top.height; bg.paste(top, (0, ty))
    if ty > 0: bg.paste(top.crop((0, 0, VW, ty)).transpose(Image.FLIP_TOP_BOTTOM), (0, 0))
    bg.paste(bot, (0, FLOOR - VY0)); b = np.asarray(bg).astype(float)
    S = 3; rng = np.random.default_rng(7); wob = lambda n: nd.gaussian_filter1d(rng.normal(0, 1, n), 14) * 3.2
    def line_pts(p, q, n=160): t = np.linspace(0, 1, n); x = p[0] + (q[0] - p[0]) * t; y = p[1] + (q[1] - p[1]) * t; return x + wob(n) * .35, y + wob(n) * .35
    mask = Image.new("L", (VW * S, VH * S)); d = ImageDraw.Draw(mask); T = lambda p: ((p[0] - VX0) * S, (p[1] - VY0) * S)
    c = [proj(-6.5, 0), proj(6.5, 0), proj(6.5, 6.5), proj(-6.5, 6.5)]; pts = []
    for i in range(4): x, y = line_pts(c[i], c[(i + 1) % 4]); pts += [T(p) for p in zip(x, y)]
    d.polygon(pts, fill=255); court = np.asarray(mask.resize((VW, VH), Image.LANCZOS)).astype(float) / 255
    grain = nd.gaussian_filter(rng.normal(0, 1, (VH, VW)), (1, 7)); grain /= grain.std(); blot = nd.gaussian_filter(rng.normal(0, 1, (VH, VW)), 46); blot /= blot.std()
    paint = np.array([238, 138, 82.]) / 255; lum = b.mean(2, keepdims=True); flat = b * .30 + (lum * .35 + 214 * .65) * .70  # 햇빛 자국을 조금 눌러 공이 잘 보이게
    col = flat * paint * (1.14 + .018 * grain[..., None] + .022 * blot[..., None]); w = (court * .90)[..., None]; b = b * (1 - w) + np.clip(col, 0, 255) * w
    ln = Image.new("L", (VW * S, VH * S)); d = ImageDraw.Draw(ln)
    def stroke(p, q, wd): x, y = line_pts(p, q); d.line([T(z) for z in zip(x, y)], fill=255, width=round(wd * S), joint="curve")
    for i, wd in ((0, 6.5), (1, 5.5), (2, 4.6), (3, 5.5)): stroke(c[i], c[(i + 1) % 4], wd)
    for x in (-2.2, 2.2): stroke(proj(x, 0), proj(x, 6.5), 4.6)
    stroke(proj(0, 0), proj(0, 6.5), 5)
    l = np.asarray(ln.resize((VW, VH), Image.LANCZOS)).astype(float) / 255; l *= np.clip(.93 + .10 * grain, .55, 1); b = b * (1 - l[..., None]) + np.array([255, 250, 238.]) * l[..., None]
    out = Image.fromarray(np.clip(b, 0, 255).round().astype(np.uint8)); os.makedirs(OUT, exist_ok=True); out.save(OUT + "gym.webp", quality=84, method=6); print("gym", out.size, os.path.getsize(OUT + "gym.webp") // 1024, "KB")
def do_props():
    a = load("4-props.png"); xs = a.shape[1] / 4; cut = 800; k = key(a); g = lambda x0, y0, x1, y1, n=1, near=0: trim(biggest(k[y0:y1, x0:x1], n, near))
    post = g(100, 20, 300, 780, 1); post = post.copy(); cx = np.where(post[200, :, 3] > 100)[0]; post[:250, cx.max() + 26:, 3] = 0; post[430:480, cx.max() + 24:, 3] = 0; save(trim(biggest(post)), "post", h=640)
    save(g(420, 60, 830, 780), "ref_point", h=330); save(g(860, 60, 1100, 780), "ref_stand", h=330); save(g(1180, 400, 1560, 780), "stand", h=300)
    save(g(20, 860, 390, 1110), "ui/paper"); save(g(400, 860, 770, 1110), "ui/board"); save(g(800, 900, 1160, 1060), "ui/button")
    star = trim(biggest(k[860:1110, 1220:1520])); hw = star.shape[1] // 2; star[:, -hw:] = star[:, :hw][:, ::-1]  # 반짝이가 있는 오른쪽은 왼쪽 그림을 뒤집어 써요
    save(star, "ui/star", h=170)
    gray = star.copy(); gray[..., :3] = star[..., :3].mean(2, keepdims=True) * np.array([.86, .88, .95]) * .55 + 110; gray[..., 3] *= .55; save(gray, "ui/star_off", h=170)
    # 하얀 종이 단추: 노란 나무 단추를 종이색으로
    b = g(800, 900, 1160, 1060); l = b[..., :3].mean(2, keepdims=True); med = np.median(l[b[..., 3] > 240]); t = b.copy(); t[..., :3] = np.clip(np.array([253, 247, 234.]) * (l / med) ** .62, 0, 255); save(t, "ui/button_white")
    t = b.copy(); t[..., :3] = np.clip(np.array([72, 128, 220.]) * (l / med) ** .8, 0, 255); save(t, "ui/button_blue")
    from PIL import ImageDraw  # 둥근 단추
    for nm, src in (("yellow", b), ("white", None), ("blue", None)):
        t = np.asarray(Image.open(OUT + ("ui/button.webp" if nm == "yellow" else f"ui/button_{nm}.webp")).convert("RGB")).astype(float)[18:-18, 24:-24]; tex = np.asarray(Image.fromarray(t.astype(np.uint8)).resize((400, 400), Image.LANCZOS)).astype(float); Y, X = np.mgrid[:400, :400]; r = np.hypot(X - 199.5, Y - 199.5); n = nd.gaussian_filter1d(np.random.default_rng(2).normal(0, 1, 720), 14, mode="wrap") * 5; ang = ((np.degrees(np.arctan2(Y - 199.5, X - 199.5)) + 360) * 2 % 720).astype(int); R = 190 + n[ang]
        sh = np.clip((r - 158) / 26, 0, 1) * np.clip(((X - 199.5) + (Y - 199.5)) / 270, -1, 1); c = tex * (1 - .20 * sh[..., None]); ol = np.clip((r - (R - 9)) / 2.5, 0, 1)[..., None]; c = c * (1 - ol) + np.array([92, 66, 52.]) * ol; al = np.clip((R - r) / 1.6, 0, 1) * 255; save(np.dstack([c, al]), "ui/round_" + nm, h=230)
def do_flags():
    a = load("5-animals.png"); H, W = a.shape[:2]; k = key(a, "m"); lab, n = nd.label(nd.binary_dilation(k[..., 3] > 60, iterations=5)); sz = nd.sum(np.ones(lab.shape), lab, range(1, n + 1)); ok = [i + 1 for i in np.argsort(sz)[::-1][:24]]; cen = nd.center_of_mass(np.ones(lab.shape), lab, ok)
    cell = {}
    for i, (cy, cx) in zip(ok, cen): cell[int(cy / H * 4) * 6 + int(cx / W * 6)] = i
    print("동물", len(cell))
    for j in range(24): im = k.copy(); im[..., 3] *= lab == cell[j]; save(trim(im), f"animal/{j}", h=170)
def do_crowd():
    """관중: 저장소의 마을 사람들 그림을 작게, 살짝 흐리고 엷게. 공이 먼저 보이게요"""
    from PIL import ImageFilter
    A, M = os.path.join(REPO, "hangul-town/img/customers/"), os.path.join(REPO, "circuit-workshop/img/people/")
    L = [(A + n + ".webp", n) for n in ("girl", "boy", "woman", "father", "grandma")] + [(A + n + "_happy.webp", n + "_h") for n in ("girl", "boy", "woman", "father", "grandma")] + [(M + n + ".webp", n) for n in ("cook", "police", "nurse", "mailcarrier", "florist", "farmer", "librarian", "stationer", "busdriver", "firefighter")]
    for f, n in L:
        im = Image.open(f).convert("RGBA"); im = im.crop(im.getbbox()); h = 210; im = im.resize((round(im.width * h / im.height), h), Image.LANCZOS); x = np.asarray(im).astype(float); al = x[..., 3:] / 255; pre = np.dstack([nd.gaussian_filter(x[..., i] * al[..., 0], .7) for i in range(3)] + [nd.gaussian_filter(al[..., 0], .7)]); y = pre[..., :3] / np.maximum(pre[..., 3:], .01)
        y = y * .72 + np.array([222, 226, 226.]) * .28; save(np.dstack([y, pre[..., 3] * 255]), "crowd/" + n, q=80)
def do_rest():
    """비디오 판독과 테크니컬 타임: 감독, 심판 수신호, 쉬는 자리, 물통과 수건, 판독 화면"""
    a = load("6-coach.png"); q = Image.fromarray(a[782:822, 1380:1440].astype(np.uint8)).resize((60, 76), Image.LANCZOS); a[706:782, 1380:1440] = np.asarray(q)  # 바지 옆 반짝이는 아래쪽 바지로 덮어요
    ks = cells(a, 4, 2)
    for n, im in zip(("coach/talk", "coach/clap", "coach/fist", "coach/box", "ref_box", "ref_in", "ref_out", "ref_touch"), ks):
        save(trim(biggest(im)), n, h=400 if n[0] == "c" else 330)
    a = load("8-rest-props.png"); k = key(a); W3, H3 = 1568 / 3, 588
    k[960:1060, 1355:1450, 3] = np.where((np.mgrid[960:1060, 1355:1450][1] < 1441 - (np.mgrid[960:1060, 1355:1450][0] - 940) * .62), k[960:1060, 1355:1450, 3], 0)
    for i, (n, h) in enumerate((("ui/bottle", 260), ("ui/towel", 260), ("ui/tactic", 420), ("ui/tv", 420), ("ui/hands", 380), ("ui/cooler", 200))): c, r = i % 3, i // 3; save(trim(biggest(k[r * H3:(r + 1) * H3, round(c * W3):round((c + 1) * W3)], 2 if i == 4 else 1)), n, h=h)
    a = load("7-bench.png"); a = a[2:-2].copy(); q = a[690:790, 1230:1340].copy(); w = nd.gaussian_filter(np.pad(np.ones((60, 70)), ((20, 20), (20, 20))), 7)[..., None]; a[690:790, 1375:1485] = a[690:790, 1375:1485] * (1 - w) + q * w; im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).resize((1280, 720), Image.LANCZOS)  # 화면 x -240~1520, y -72~888. 모자란 가장자리는 거울처럼 이어요
    b = Image.new("RGB", (1760, 960)); f = im.transpose(Image.FLIP_LEFT_RIGHT); row = Image.new("RGB", (1760, 720)); row.paste(f.crop((1040, 0, 1280, 720)), (0, 0)); row.paste(im, (240, 0)); row.paste(f.crop((0, 0, 240, 720)), (1520, 0)); v = row.transpose(Image.FLIP_TOP_BOTTOM)
    b.paste(v.crop((0, 648, 1760, 720)), (0, 0)); b.paste(row, (0, 72)); b.paste(v.crop((0, 0, 1760, 168)), (0, 792)); b.save(OUT + "bench.webp", quality=84, method=6); print("bench", os.path.getsize(OUT + "bench.webp") // 1024, "KB")
    a = Image.open(os.path.join(SRC, "9-line.png")).convert("RGB").crop((180, 4, 1388, 684)).resize((960, 540), Image.LANCZOS); a.save(OUT + "line.webp", quality=84, method=6); x = np.asarray(a).astype(float).min(2).mean(0); on = np.where(x > 200)[0]; print("line", os.path.getsize(OUT + "line.webp") // 1024, "KB, 하얀 선", on.min(), on.max())
if __name__ == "__main__":
    PARTS = os.path.join(REPO, "volleyball/js/parts.js"); D = {}
    if os.path.exists(PARTS): D = json.loads(open(PARTS, encoding="utf-8").read().split("VB.PARTS = ")[1].split(";\n")[0])
    if "body" in WANT: D["body"] = do_body()
    if "heads" in WANT: D["heads"] = do_heads()
    if "hair" in WANT: do_hair()
    if "gym" in WANT: do_gym()
    if "props" in WANT: do_props()
    if "flags" in WANT: do_flags()
    if "crowd" in WANT: do_crowd()
    if "rest" in WANT: do_rest()
    open(PARTS, "w", encoding="utf-8").write("/* 그림 조각의 크기와 관절 자리. tools/volleyball/art/build_art.py 가 만들어요. 직접 고치지 않아요. */\n(function (VB) { VB.PARTS = " + json.dumps(D, separators=(",", ":")) + ";\n})(this.VB = this.VB || {});\n")
