# 앱 아이콘 만들기: 햇살이 비치는 장미 유리창. 사용법: python3 tools/sun-window/make_icons.py   (pip install pillow numpy scipy)
import os, sys
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "art")); from scenes import scene, P, cells
APP = os.path.join(HERE, "../../math/sun-window"); N = 1024; F = 118; G = N - F * 2
q = P["greenhouse-3"]; s = 262; pic = scene("greenhouse-3", s).crop((0, 0, s * 3, s * 3 + 0)); im = Image.open(os.path.join(APP, "img/ui/shelf.webp")).convert("RGB").crop((0, 0, 560, 560)).resize((N, N), Image.LANCZOS).convert("RGBA"); pic = pic.resize((G, G), Image.LANCZOS).convert("RGBA")
ray = Image.new("L", (G, G)); d = ImageDraw.Draw(ray); [d.polygon([(a, 0), (a + w, 0), (a + w - 330, G), (a - 330, G)], fill=v) for a, w, v in ((420, 130, 92), (600, 46, 110), (930, 150, 70))]; pic.paste((255, 248, 220, 255), (0, 0), ray.filter(ImageFilter.GaussianBlur(5)))
d = ImageDraw.Draw(pic); k = G / 3; INK = (42, 39, 51, 255)
def line(pts, w=22): d.line([(x * k, y * k) for x, y in pts], fill=INK, width=w, joint="curve"); [d.ellipse((x * k - w * .75, y * k - w * .75, x * k + w * .75, y * k + w * .75), fill=INK) for x, y in pts]
line([(0, 1), (1, 1), (1, 2), (3, 2)]); line([(1, 1), (1, 0)]); line([(2, 2), (2, 3)])
im.paste(pic, (F, F)); d = ImageDraw.Draw(im); d.rectangle((F - 9, F - 9, F + G + 8, F + G + 8), outline=INK, width=20); d.rectangle((6, 6, N - 7, N - 7), outline=(74, 50, 36, 255), width=16)
for a, b in (((0, 0), (F, F)), ((N, 0), (N - F, F)), ((0, N), (F, N - F)), ((N, N), (N - F, N - F))): d.line((a, b), fill=(74, 50, 36, 255), width=8)
os.makedirs(os.path.join(APP, "icons"), exist_ok=True)
for n in (512, 192, 180): im.convert("RGB").resize((n, n), Image.LANCZOS).save(os.path.join(APP, f"icons/icon-{n}.png"), optimize=True)
