"""원본 그림 묶음(3칸×3칸)에서 그림을 하나씩 오려 market-map/img 에 투명 webp로 넣는다.
사용법: python3 tools/market-map/art/build_art.py <원본 폴더(art-source)>   (pip install pillow numpy scipy)
원본은 저장소에 넣지 않는다. 글자 공방 마을에서 가져오는 그림은 hangul-town/img 에서 그대로 복사한다."""
import sys, os, shutil, numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, "../../.."); sys.path.insert(0, os.path.join(ROOT, "tools/hangul-town/art"))
from cut import cut
SRC, OUT, OLD = sys.argv[1], os.path.join(ROOT, "market-map/img"), os.path.join(ROOT, "hangul-town/img")
def split(im, r, c, gap=4):
    a = np.asarray(im.convert("RGB")).astype(int); fg = ~((a.min(2) > 238) & ((a.max(2) - a.min(2)) < 14)); fg = nd.uniform_filter(fg.astype(float), 5) > .45
    lab, n = nd.label(nd.binary_dilation(fg, iterations=gap)); com = nd.center_of_mass(np.ones_like(lab), lab, range(1, n + 1)); size = nd.sum(fg, lab, range(1, n + 1)); own = {}
    H, W = fg.shape
    for i, (y, x) in enumerate(com):
        if size[i] > 30: own.setdefault((min(r - 1, int(y * r / H)), min(c - 1, int(x * c / W))), []).append(i + 1)
    out = []
    for y in range(r):
        for x in range(c):
            m = np.isin(lab, own[(y, x)]); ys, xs = np.where(m); p = 5; box = (max(xs.min() - p, 0), max(ys.min() - p, 0), min(xs.max() + p, W), min(ys.max() + p, H))
            out.append(Image.fromarray(np.where(m[..., None], a, 255).astype(np.uint8)).crop(box))
    return out
def save(im, folder, name, size=(420, 420), hole=0, q=86):
    im = cut(im, name, hole_min=hole, keep_big=False); k = min(size[0] / im.width, size[1] / im.height, 1.25)
    if abs(k - 1) > .02: im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    r, g, b, al = im.split(); rgb = Image.merge("RGB", (r, g, b)).filter(ImageFilter.UnsharpMask(1.2, 35, 2)); im = Image.merge("RGBA", (*rgb.split(), al))
    os.makedirs(f"{OUT}/{folder}", exist_ok=True); im.save(f"{OUT}/{folder}/{name}.webp", quality=q, method=5)
def brown(im):
    """숲의 빨간 버섯은 독버섯처럼 보여서 갈색 버섯으로 바꾼다."""
    a = np.asarray(im.convert("RGB")).astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]; H = a.shape[0]
    red = (r > 120) & (r - g > 48) & (r - b > 40) & (np.mgrid[:H, :a.shape[1]][0] > H * .55); m = nd.gaussian_filter(nd.binary_dilation(red, iterations=2).astype(float), 1)[..., None]
    l = (a @ [.45, .4, .15])[..., None]; t = l / 150 * np.array([164, 116, 74]); return Image.fromarray(np.clip(a * (1 - m) + t * m, 0, 255).astype(np.uint8))
SHEETS = {
    "gpt/places": ("places", (460, 420), "school orchard paddy dairy henhouse mill stall forest bridge".split()),
    "gpt/ingredients": ("goods", (400, 400), "strawberry rice egg flour honey gim anchovy apple purse".split()),
    "gpt/menus": ("menus", (400, 400), "berrymilk hwachae milkporridge ricecake riceball jeon eggbread steamegg stirfry".split()),
}
HOLE = {"henhouse": 0, "stall": 400, "forest": 60, "dairy": 0}
for f, (folder, size, names) in SHEETS.items():
    p = f"{SRC}/{f}.png"
    if not os.path.exists(p): print("아직 없음", f); continue
    for n, im in zip(names, split(Image.open(p), 3, 3)): save(brown(im) if n == "forest" else im, folder, n, size, HOLE.get(n, 0))
def one(f, n):
    p = f"{SRC}/gemini/{f}.png"; k = 3 if f == "foods" else 2; return split(Image.open(p), k, k)[n] if os.path.exists(p) else None
def pole(im):
    """깃발은 넓은 흙더미를 잘라 깃대 밑동 둘레만 남긴다. 작은 칸 위에서도 깃발이 크게 보인다."""
    a = np.asarray(im.convert("RGB")).copy(); H, W = a.shape[:2]; y, x = np.mgrid[:H, :W]; cy, cx = H * .80, W * .40
    a[(y > H * .60) & (((x - cx) / (W * .19)) ** 2 + ((y - cy) / (H * .085)) ** 2 > 1) & ~((abs(x - cx - (y - cy) * .12) < W * .045) & (y < cy))] = 255; return Image.fromarray(a)
MORE = [("foods", i, "menus", n, (400, 400)) for i, n in enumerate("redporridge redbun corncheese gimbap yakgwa applepie".split())] + [("foods", 6, "places", "beehive", (460, 420)), ("foods", 8, "ui", "flag", (260, 260))] + [("towns", i, "towns", n, (560, 440)) for i, n in enumerate("haessal pado solsup neoreun".split())]
for f, i, folder, n, size in MORE:
    im = one(f, i)
    if im: save(pole(im) if n == "flag" else im, folder, n, size, {"flag": 60, "corncheese": 200, "haessal": 60, "beehive": 60}.get(n, 0))
COPY = {"goods": "milk peach carrot onion mushroom cheese corn redbean persimmon tomato".split(), "menus": {"mandu": "mandu", "noodles": "noodles", "hotteok": "hotteok", "pizza": "pizza"}}
for n in COPY["goods"]: shutil.copy(f"{OLD}/things/{n}.webp", f"{OUT}/goods/{n}.webp")
for n, o in COPY["menus"].items(): shutil.copy(f"{OLD}/things/{o}.webp", f"{OUT}/menus/{n}.webp")
for n in "library clinic postoffice firestation greenhouse farm cart".split(): shutil.copy(f"{OLD}/places/{n}.webp", f"{OUT}/places/{n}.webp")
os.makedirs(f"{OUT}/people", exist_ok=True)
for n in "boy girl father woman grandma".split():
    for s in ("", "_happy"): shutil.copy(f"{OLD}/customers/{n}{s}.webp", f"{OUT}/people/{n}{s}.webp")
for n in "mailcarrier librarian cleaner stationer nurse florist busdriver firefighter police".split(): shutil.copy(f"{OLD}/people/{n}.webp", f"{OUT}/people/{n}.webp")
# 꿀복숭아: 복숭아와 꿀단지를 함께 놓은 그림
o = lambda f, h: (lambda i: i.resize((round(i.width * h / i.height), h), Image.LANCZOS))(Image.open(f"{OUT}/goods/{f}.webp").convert("RGBA"))
C = Image.new("RGBA", (420, 400)); h, p1, p2 = o("honey", 300), o("peach", 210), o("peach", 190); C.alpha_composite(h, (70, 10)); C.alpha_composite(p2.transpose(Image.FLIP_LEFT_RIGHT), (10, 190)); C.alpha_composite(p1, (205, 180)); C.crop(C.getbbox()).save(f"{OUT}/menus/honeypeach.webp", quality=86, method=5)
