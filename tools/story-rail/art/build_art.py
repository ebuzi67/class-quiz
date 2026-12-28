"""이야기 기찻길 그림 만들기: 제미나이로 그린 원본 장을 칸마다 잘라 투명 그림으로, 그리고 같은 그림의 '연필 밑그림' 한 벌(_s)을 더 만들어요.
사용법: python3 tools/story-rail/art/build_art.py <원본 폴더> [kids train things scenes station moods]   (pip install pillow numpy scipy)"""
import sys, os, numpy as np
from PIL import Image
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, "../../../story-rail/img/"); SRC = sys.argv[1]; WANT = sys.argv[2:] or ["kids", "train", "things", "scenes", "station", "moods"]
def load(n): return np.asarray(Image.open(os.path.join(SRC, n)).convert("RGB")).astype(float)
def key(a, c="g"):
    """바탕색(c: g 초록, m 자홍)을 지우고 연필 선 가장자리에 밴 색을 빼요. 민트색 옷은 남도록 넉넉히 재요."""
    r, g, b = a[..., 0], a[..., 1], a[..., 2]; k = (g - np.maximum(r, b)) if c == "g" else (np.minimum(r, b) - g); bg = np.array([0, 255, 0.]) if c == "g" else np.array([255, 0, 255.])
    lo, hi = (70, 235) if c == "g" else (60, 225); al = 1 - np.clip((k - lo) / (hi - lo), 0, 1); near = nd.binary_dilation(k > 200, iterations=3); al = np.where(near, np.minimum(al, 1 - np.clip((k - 12) / 220, 0, 1)), al)
    f = np.clip(al, .12, 1)[..., None]; o = np.where((al < .995)[..., None], np.clip((a - bg * (1 - f)) / f, 0, 255), a)
    e = nd.binary_dilation(al < .5, iterations=3)
    if c == "g": o[..., 1] = np.where(e, np.minimum(o[..., 1], np.maximum(o[..., 0], o[..., 2]) + 6), o[..., 1])
    else: x = np.where(e, np.maximum(np.minimum(o[..., 0], o[..., 2]) - o[..., 1] - 8, 0), 0); o[..., 0] -= x; o[..., 2] -= x
    return np.dstack([o, np.where(al < .06, 0, al) * 255])
def trim(im, pad=3): ys, xs = np.where(im[..., 3] > 14); H, W = im.shape[:2]; return im[max(0, ys.min() - pad):min(H, ys.max() + pad + 1), max(0, xs.min() - pad):min(W, xs.max() + pad + 1)]
def cells(a, cols, rows, names, c="g", grow=5, least=.012):
    """그림이 칸을 조금 넘어도 잘리지 않게, 이어진 덩어리를 찾아 가운데가 놓인 칸의 것으로 나눠요."""
    k = key(a, c); H, W = k.shape[:2]; al = k[..., 3] > 60; lab, n = nd.label(nd.binary_dilation(al, iterations=grow)); sz = nd.sum(al, lab, range(1, n + 1)); cm = nd.center_of_mass(al, lab, range(1, n + 1)); own = {}
    for i, (s, (y, x)) in enumerate(zip(sz, cm)): own.setdefault(int(y * rows / H) * cols + int(x * cols / W), []).append((s, i + 1))
    out = {}
    for i, name in enumerate(names):
        if not name: continue
        if i not in own: print("빈 칸:", name); continue
        big = max(own[i])[0]; m = np.isin(lab, [j for s, j in own[i] if s > big * least]); q = k.copy(); q[..., 3] *= m; out[name] = trim(q)
    return out
def pencil(im):
    """색칠한 그림에서 연필 밑그림을 뽑아요: 둘레보다 어두운 곳만 선으로 남기고, 그늘은 아주 옅게."""
    rgb, al = im[..., :3], im[..., 3] / 255; w = al[..., None]; g = (rgb * w + 255 * (1 - w)).mean(2); line = np.clip(g / np.maximum(nd.gaussian_filter(g, 7), 1), 0, 1); line = np.clip((line - .55) / .42, 0, 1) ** 1.15
    shade = 1 - (1 - g / 255) * .16; v = line * shade; ink, paper = np.array([74, 78, 92.]), np.array([254, 254, 255.]); return np.dstack([ink + (paper - ink) * v[..., None], im[..., 3]])
def pil(im): return Image.fromarray(np.clip(im, 0, 255).round().astype(np.uint8), "RGBA")
def save(im, name, h=None, w=None, q=86, s=True):
    for tag, a in (("", im),) + ((("_s", pencil(im)),) if s else ()):
        p = pil(a); k = min(1, h / p.height if h else w / p.width if w else 1); p = p.resize((max(1, round(p.width * k)), max(1, round(p.height * k))), Image.LANCZOS) if k < 1 else p
        f = OUT + name + tag + ".webp"; os.makedirs(os.path.dirname(f), exist_ok=True); p.save(f, quality=q if not tag else 74, method=6, alpha_quality=92); print(name + tag, p.size, os.path.getsize(f) // 1024, "KB")
WHO = ["hana", "bori", "nabi", "solm"]
def do_kids():
    for n, im in cells(load("1-kids.png"), 4, 3, [f"{w}_{p}" for p in ("hi", "joy", "read") for w in WHO]).items():
        m = np.maximum(im[..., 0], im[..., 2]); lim = np.where(n.startswith("solm") & (m > 105), 255, m + 3); im[..., 1] = np.minimum(im[..., 1], lim); save(im, "kids/" + n, s=False, q=90)  # 머리카락에 밴 초록 빼기
def do_train():
    c = cells(load("2-train.png"), 4, 3, ["engine", "wagon1", "wagon2", "wheel", "dudi_hi", "dudi_joy", "dudi_think", "dudi_stamp", "puff", None, "sign"])
    if "puff" in c: q = c["puff"]; m = q[..., :3].max(2); q[..., :3] = np.clip(np.dstack([m * .985, m * .995, m * 1.01]), 0, 255)  # 연기와 구름에 밴 초록 빼기
    for n, im in c.items(): save(im, ("train/" if n in ("engine", "wagon1", "wagon2", "wheel", "puff") else "dudi/" if n.startswith("dudi") else "track/") + n, s=n == "sign", q=90)
THINGS = [("3-ride.png", "ship bike balloon rocket submarine bus carriage sled plane skate broom paperboat"), ("4-animal.png", "dog cat rabbit bear fox tiger bird whale turtle bee dino dragon"), ("5-food.png", "apple bread cake ricecake riceball cookie soup carrot berry candy milk noodle"), ("6-magic.png", "key letter map hat umbrella clock chest star flower wand lens crown")]
def do_things():
    for f, names in THINGS:
        if not os.path.exists(os.path.join(SRC, f)): print("없음", f); continue
        for n, im in cells(load(f), 4, 3, names.split(), "m").items(): save(im, "things/" + n, q=86)
SCENES = {"calm": "7-calm.png", "fun": "8-fun.png", "warm": "9-warm.png", "dream": "10-dream.png", "sad": "11-sad.png", "meh": "12-meh.png"}
def do_scenes():
    for n, f in SCENES.items():
        if not os.path.exists(os.path.join(SRC, f)): print("없음", f); continue
        a = load(f)[:-6]; H, W = a.shape[:2]; mn = a.min(2); sat = a.max(2) - mn; lab, m = nd.label((mn > 240) & (sat < 12)); top = set(np.unique(lab[:3])) - {0}; sky = np.isin(lab, list(top))
        d = nd.distance_transform_edt(~sky); al = np.clip(d / 2.2, 0, 1); al = np.where(d < 4, np.minimum(al, np.clip((252 - mn) / 40, 0, 1) + (d > 2.2) * .75), al); al = np.clip(al, 0, 1)
        im = np.dstack([a, al * 255]); fade = np.clip(np.arange(W) / (W * .13), 0, 1); fade = fade * fade * (3 - 2 * fade); y0 = np.where((im[..., 3] > 30).any(1))[0].min(); im = im[max(0, y0 - 4):]
        for tag, q in (("", im), ("_s", pencil(im))): q = q.copy(); q[..., 3] *= fade; p = pil(q); g = OUT + f"scenes/{n}{tag}.webp"; os.makedirs(os.path.dirname(g), exist_ok=True); p.save(g, quality=80 if not tag else 66, method=6, alpha_quality=88); print(n + tag, p.size, "위쪽 자른 줄", y0, os.path.getsize(g) // 1024, "KB")
        t = Image.fromarray(a.astype(np.uint8)); t = t.crop((round(W * .2), round(H * .12), round(W * .8), round(H * .97))).resize((360, round(360 * .85 * H / (W * .6))), Image.LANCZOS); t.save(OUT + f"scenes/{n}_t.webp", quality=80, method=6)
def do_station():
    if not os.path.exists(os.path.join(SRC, "13-station.png")): print("없음 13-station.png"); return
    for n, im in cells(load("13-station.png"), 4, 2, ["station1", "station2", "station3", "station4", "book", "postcard", "flower", "pencil"], "m").items(): n != "pencil" and save(im, "track/" + n, s=n == "postcard", q=88)
MOODS = "fun funny moved full tears warm thanks calm dream curious wow brave scary upset meh write"
def do_moods():  # 두디의 표정 열여섯 (느낌 고르기). 네모 칸 가운데에 같은 크기로 놓아요
    for n, im in cells(load("14-moods.png"), 4, 4, MOODS.split(), least=.0004).items(): save(im, "moods/" + n, h=200, s=False, q=88)
for k in WANT: {"kids": do_kids, "train": do_train, "things": do_things, "scenes": do_scenes, "station": do_station, "moods": do_moods}[k]()
