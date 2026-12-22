"""원본 그림 묶음에서 그림을 하나씩 오려 hangul-town/img 에 webp로 넣는다.
사용법: python3 tools/hangul-town/art/build_art.py <원본 폴더(art-source)> [이름 ...]
원본은 저장소에 넣지 않는다(README의 그림 출처 참고).
가게 네 장은 다시 만든 뒤 trim_shops.py로 벽을 걷어 내고 간판을 차양 위로 옮긴다."""
import sys, os, numpy as np
from PIL import Image, ImageFilter, ImageDraw
from scipy import ndimage as nd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cut import cut
SRC = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../hangul-town/img")
def stitch(a, b, full=1024):
    A = Image.open(f"{SRC}/gemini/{a}.png").convert("RGB"); B = Image.open(f"{SRC}/gemini/{b}.png").convert("RGB")
    im = Image.new("RGB", (full, full), "white"); im.paste(B, (0, full - B.height)); im.paste(A.crop((0, 0, A.width, A.height - 4)), (0, 0)); return im
def split(im, centers, names, gap=5):
    """이어진 덩어리를 가장 가까운 칸 중심에 나눠 담는다."""
    a = np.asarray(im.convert("RGB")).astype(int)
    fg = ~((a.min(2) > 240) & ((a.max(2) - a.min(2)) < 12))
    fg = nd.binary_opening(fg, iterations=1) | (nd.uniform_filter(fg.astype(float), 5) > .5)
    lab, n = nd.label(nd.binary_dilation(fg, iterations=gap))
    com = nd.center_of_mass(np.ones_like(lab), lab, range(1, n + 1)); size = nd.sum(fg, lab, range(1, n + 1))
    own = {}
    for i, (cy, cx) in enumerate(com):
        if size[i] < 12: continue
        k = min(range(len(centers)), key=lambda j: (centers[j][0] - cx) ** 2 + (centers[j][1] - cy) ** 2); own.setdefault(k, []).append(i + 1)
    out = {}
    for k, ids in own.items():
        if k >= len(names) or not names[k]: continue
        m = np.isin(lab, ids); ys, xs = np.where(m); p = 6
        box = (max(xs.min() - p, 0), max(ys.min() - p, 0), min(xs.max() + p, im.width), min(ys.max() + p, im.height))
        b = np.where(m[..., None], a, 255).astype(np.uint8); out[names[k]] = Image.fromarray(b).crop(box)
    return out
grid = lambda r, c, w=1024, h=1024: [((x + .5) * w / c, (y + .5) * h / r) for y in range(r) for x in range(c)]
ONLY = set(sys.argv[2:])
def save(im, folder, name, size, sharp=60, hole=0, q=86, big=False):
    if ONLY and name not in ONLY: return
    im = cut(im, name, hole_min=hole, keep_big=big)
    k = min(size[0] / im.width, size[1] / im.height, 1.35)
    if abs(k - 1) > .02: im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    if sharp: r, g, b, al = im.split(); rgb = Image.merge("RGB", (r, g, b)).filter(ImageFilter.UnsharpMask(1.4, sharp, 2)); im = Image.merge("RGBA", (*rgb.split(), al))
    os.makedirs(f"{OUT}/{folder}", exist_ok=True); im.save(f"{OUT}/{folder}/{name}.webp", quality=q, method=4)
T = (420, 420)
HOLE = {"chocolate": 0, "pencil": 0, "paper": 0, "robot": 60, "brush": 0, "orchid": 40, "bellflower": 30, "cosmos": 30, "tree": 30, "tulip": 30, "bouquet": 30, "herb": 30, "rose": 30, "recorder": 0}
for f in sorted(os.listdir(f"{SRC}/canva")):
    n = f[:-4]
    if n in ("shop_flower", "grandma"): continue
    save(Image.open(f"{SRC}/canva/{f}"), "things", n, T, 40, {"pizza": 60, "grape": 40, "carrot": 25}.get(n, 0), big=True)
for sheet, names in {"s1": "chocolate plate ice noodles ruler card recorder sticker _".split(), "s2": "glue pencil paper brush ddakji robot magnifier ball _".split(),
                     "s3": "tree herb bellflower cosmos rose orchid tulip bouquet _".split()}.items():
    for n, im in split(stitch(sheet + "_top", sheet + "_bot"), grid(3, 3), [x if x != "_" else "" for x in names]).items(): save(im, "things", n, T, 60, HOLE.get(n, 0))
for n, im in split(stitch("places2_top", "places2_bot"), grid(3, 3), "policebox greenhouse postoffice firestation shovel cactus leaf fallenleaf".split()).items():
    save(im, "things" if n in ("shovel", "cactus", "leaf", "fallenleaf") else "places", n, T, 60)
for n, im in split(stitch("places1_top", "places1_bot"), grid(3, 3), "cart farm busstop restaurant recycle clinic playground library".split()).items(): save(im, "places", n, T, 60, {"recycle": 200, "playground": 60, "farm": 60}.get(n, 0))
for n, im in split(stitch("shops_top", "shops_bot"), grid(2, 2), "veg snack paper".split()).items(): save(im, "shops", n, (620, 600), 50)
save(Image.open(f"{SRC}/canva/shop_flower.png"), "shops", "flower", (620, 600), 40)
C = Image.open(f"{SRC}/gemini/customers.png").convert("RGB")
for n, im in split(C, grid(2, 5, C.width, C.height), "boy woman father girl grandma_happy boy_happy woman_happy father_happy girl_happy".split()).items(): save(im, "customers", n, (420, 440), 60)
save(Image.open(f"{SRC}/canva/grandma.png"), "customers", "grandma", (420, 440), 40)
for sheet, names in (("people1", "greengrocer farmer busdriver cook cleaner nurse"), ("people2", "stationer librarian police florist mailcarrier firefighter")):
    P = Image.open(f"{SRC}/gemini/{sheet}.png").convert("RGB")
    cx = [135, 335, 505, 690, 890, 1060] if sheet == "people1" else [122, 290, 450, 632, 806, 1000]
    if sheet == "people1":  # 빗자루가 간호사 신발에 닿아 있어 따로 떼고, 가려진 신발 앞코를 그려 넣는다
        a = np.asarray(P).copy(); yy, xx = np.mgrid[:P.height, :P.width]
        edge = np.where(yy < 627, 965 + np.clip(yy - 520, 0, 107) * .27, 994 + (yy - 627) * .55)
        N = a.copy(); N[xx < edge] = 255; a[xx >= edge] = 255
        N = Image.fromarray(N); d = ImageDraw.Draw(N)
        toe = [(1003, 624), (997, 630), (993, 637), (993, 645), (997, 651), (1004, 654), (1012, 654), (1014, 640)]
        d.polygon(toe, fill=(94, 96, 102)); d.line(toe[:-1], fill=(48, 44, 44), width=2)
        save(split(N, [(1060, 380)], ["nurse"], gap=1)["nurse"], "people", "nurse", (420, 560), 40); P = Image.fromarray(a); cx = cx[:5]
    for n, im in split(P, [(x, 380) for x in cx], names.split(), gap=1).items(): save(im, "people", n, (420, 560), 40)
tot = 0
for d, _, fs in os.walk(OUT):
    s = sum(os.path.getsize(os.path.join(d, f)) for f in fs); tot += s; print(os.path.basename(d), len(fs), s // 1024, "KB")
print("모두", tot // 1024, "KB")
