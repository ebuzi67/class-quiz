# 앱 아이콘 만들기: 밤 풍경 앞에서 켜진 전구. 사용법: python3 tools/circuit-workshop/make_icons.py <3x3 부품 원본 1-parts.png>   (pip install pillow numpy scipy)
import os, sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); APP = os.path.join(HERE, "../../circuit-workshop"); sys.path.insert(0, os.path.join(HERE, "../hangul-town/art")); from cut import cut
N = 1024; src = Image.open(sys.argv[1]).convert("RGB"); s = src.width / 3; bulb = cut(src.crop((3, round(s) + 3, round(s) - 3, round(s * 2) - 3)), "bulb"); h = 740; bulb = bulb.resize((round(bulb.width * h / bulb.height), h), Image.LANCZOS)
im = Image.open(os.path.join(APP, "img/ui/night.webp")).convert("RGB").crop((250, 0, 850, 600)).resize((N, N), Image.LANCZOS); a = np.asarray(im).astype(float); Y, X = np.mgrid[:N, :N]; cx, cy = N / 2, 361; d = np.hypot(X - cx, Y - cy)
for r, v in ((560, .55), (330, .5)): g = (np.clip(1 - d / r, 0, 1) ** 1.3 * v)[..., None]; a = a * (1 - g) + np.array([255, 208, 104]) * g
im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).convert("RGBA"); x0, y0 = round(cx - bulb.width / 2), 150
D = ImageDraw.Draw(im); r = bulb.width * .5
for k, w in ((1.3, 20), (1.62, 14)): D.ellipse((cx - r * k, y0 + h * .285 - r * k, cx + r * k, y0 + h * .285 + r * k), outline=(230, 174, 60, 255), width=w)
im.alpha_composite(bulb, (x0, y0)); b = np.asarray(im).astype(float); e = np.hypot((X - cx) / (bulb.width * .455), (Y - (y0 + h * .285)) / (h * .265)); g = (np.clip((1.02 - e) / .12, 0, 1) * (.62 + .25 * np.clip(1 - e, 0, 1)))[..., None]; lum = b[..., :3].mean(2, keepdims=True) / 255; b[..., :3] = b[..., :3] * (1 - g) + np.array([255, 226, 128]) * np.clip(lum * 1.12, 0, 1) * g + np.array([0, 0, 0]) * g
im = Image.fromarray(np.clip(b, 0, 255).astype(np.uint8), "RGBA"); D = ImageDraw.Draw(im)
D.rectangle((5, 5, N - 6, N - 6), outline=(42, 39, 51, 255), width=14); os.makedirs(os.path.join(APP, "icons"), exist_ok=True)
for n in (512, 192, 180): im.convert("RGB").resize((n, n), Image.LANCZOS).save(os.path.join(APP, f"icons/icon-{n}.png"), optimize=True)
