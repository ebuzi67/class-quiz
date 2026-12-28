"""앱 아이콘: 앱 속 그림(하늘 결, 언덕, 선로, 아이가 탄 화차)을 모아 180, 192, 512 크기로. 사용법: python3 tools/story-rail/make_icons.py"""
import os
from PIL import Image, ImageDraw
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../story-rail"); g = lambda n: Image.open(f"{A}/img/{n}.webp").convert("RGBA"); N = 1024
im = Image.new("RGBA", (N, N)); d = ImageDraw.Draw(im); [d.line([(0, y), (N, y)], fill=tuple(round(a + (b - a) * min(1, y / 700)) for a, b in zip((150, 208, 246), (232, 246, 254))) + (255,)) for y in range(N)]
def put(p, w, x, y): p = p.resize((w, round(p.height * w / p.width)), Image.LANCZOS); im.paste(p, (x, y - p.height), p); return p
hat = g("track/hatch").resize((N, N)); im.paste(hat, (0, 0), hat); m = g("scenes/meh"); m = m.crop((0, 0, round(m.width * .58), m.height)); put(m, 1560, -300, 870); d.rectangle([0, 850, N, N], fill=(178, 214, 140, 255))
gr = g("track/ground").crop((0, 0, 900, 90)); put(gr, 1200, -60, 960); r = g("track/rail").crop((0, 0, 300, 64)); put(r, N + 20, -10, 930)
kid = g("kids/hana_joy"); put(kid.crop((0, 0, kid.width, round(kid.height * .7))), 640, 192, 600); w = g("train/wagon1"); wh = g("train/wheel"); put(w, 700, 162, 830); [put(wh, 180, x, 895) for x in (252, 592)]
os.makedirs(A + "/icons", exist_ok=True); im = im.convert("RGB"); [im.resize((s, s), Image.LANCZOS).quantize(256, method=Image.MEDIANCUT, dither=Image.FLOYDSTEINBERG).save(f"{A}/icons/icon-{s}.png", optimize=True) for s in (180, 192, 512)]
