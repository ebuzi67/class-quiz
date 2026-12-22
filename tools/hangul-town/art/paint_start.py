"""시작 단추 그림: 가게 간판과 같은 나무 판자를 붓으로 그리고, 위쪽 두 귀퉁이 뒤에 꽃을 꽂는다.
글자는 그림에 넣지 않고 화면(css .start)에서 얹는다. 사용법: python3 tools/hangul-town/art/paint_start.py"""
import math, random
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from paint_bg import Pic, noise, hexc, OUT
W, H = 1140, 450                                   # 다 그린 뒤 760×300으로 줄인다
X0, X1, Y0, Y1, LIP = 50, 1090, 100, 386, 34        # 판자 윗면과 아래 두께
r = random.Random(12)
p = Pic(W, H, 21); wob = lambda s, a: noise(1, W, 90, s)[0] * a + noise(1, W, 30, s + 1)[0] * a * .25
top, mid, bot = Y0 + wob(3, 11), Y1 + wob(5, 9), Y1 + LIP + wob(5, 9)
side = noise(H, 1, 70, 9)[:, 0] * 9 if H else 0
left, right = X0 + side[:, None], X1 - side[::-1, None]
inside = (p.X > left) & (p.X < right); face = inside & (p.Y > top) & (p.Y < mid); lip = inside & (p.Y >= mid) & (p.Y < bot)
# 나뭇결: 옹이 두 개를 돌아 흐르게
kn = [(215, 300, 95, 28), (930, 185, 90, 26)]; flow = np.zeros((H, W))
for kx, ky, kw, kh in kn: flow += np.sign(p.Y - ky + .01) * 26 * np.exp(-((p.X - kx) / kw) ** 2) * np.exp(-np.abs(p.Y - ky) / 70)
grain = np.sin((p.Y - flow + noise(H, W, 420, 30) * 40) / 7.5) * .5 + nd.uniform_filter1d(noise(H, W, 16, 33), 120, axis=1) * 2.2
light = 1 - (p.Y - Y0) / (Y1 - Y0)
wood = hexc("#e2b174") + grain[..., None] * 9 + noise(H, W, 260, 35)[..., None] * 26 + light[..., None] * 12
p.fill(np.ones((H, W), bool), hexc("#d9a566"), 0); p.fill(p.Y < mid, np.clip(wood, 0, 255), .0, soft=1, amp=.8); p.fill(p.Y >= mid, np.clip(hexc("#a9713c") + grain[..., None] * 8, 0, 255), .0, soft=1.5, amp=.7)
p.paint(((40, 1), (18, 1), (9, .9)), 4)
DARK = (96, 62, 34)
for y in np.arange(Y0 + 16, Y1 - 6, 15):            # 색연필 나뭇결
    x = r.uniform(X0, X0 + 160)
    while x < X1 - 60:
        l = r.uniform(150, 420); pts = []
        for u in np.arange(x, min(x + l, X1 - 12), 12):
            f = sum((1 if y > ky else -1) * 24 * math.exp(-((u - kx) / kw) ** 2) * math.exp(-abs(y - ky) / 70) for kx, ky, kw, kh in kn); pts.append((u, y + f + 3 * math.sin(u / 95 + y)))
        p.pencil(pts, (150, 98, 52), 2.0, alpha=120, gaps=.05); x += l + r.uniform(20, 120)
for kx, ky, kw, kh in kn:
    for s in (.42, .24): p.pencil([(kx + math.cos(a) * kw * s, ky + math.sin(a) * kh * s) for a in np.linspace(0, 6.4, 34)], (138, 88, 46), 2.2, alpha=150, gaps=.03)
line = lambda xs, f, w, al=235: p.pencil([(x, f[int(min(W - 1, x))]) for x in xs], DARK, w, wob=1.6, gaps=.0, alpha=al)
xs = np.arange(X0 + 2, X1 - 1, 9)
for _ in range(2): line(xs, top + 2, 6); line(xs, bot - 3, 6.5); line(xs, mid, 4, 190)
for f in (left[:, 0] + 2, right[:, 0] - 2):
    for _ in range(2): p.pencil([(f[int(y)], y) for y in np.arange(Y0 + 2, Y1 + LIP, 9)], DARK, 6, wob=1.4, gaps=0, alpha=235)
import skia
for x, y in ((X0 + 40, Y0 + 40), (X1 - 40, Y0 + 38), (X0 + 42, Y1 - 36), (X1 - 40, Y1 - 38)):
    p.c.drawCircle(x, y, 10, skia.Paint(Color=skia.Color(84, 56, 34, 255), AntiAlias=True)); p.c.drawCircle(x - 2.5, y - 3, 4, skia.Paint(Color=skia.Color(176, 132, 88, 255), AntiAlias=True))
a = p.sf.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType)[..., :3].astype(float)
g = np.random.default_rng(1).normal(0, 1, (H, W)); a = np.clip(a + (nd.gaussian_filter(g, .8) * 2 + nd.gaussian_filter(g, (.6, 3)) * 1.6)[..., None] * 5, 0, 255)
al = nd.gaussian_filter((face | lip).astype(float), 1.1)
sh = nd.gaussian_filter(np.roll(np.roll((face | lip).astype(float), 13, 0), 5, 1), 9) * .34     # 종이에 비치는 그림자
C = Image.fromarray(np.dstack([np.full((H, W, 3), (74, 66, 52)), sh * 255]).astype(np.uint8), "RGBA")
def flower(name, h, x, y, rot, flip=False):               # 꽃 한 송이씩, 줄기는 판자 뒤로 숨긴다
    f = Image.open(f"{OUT}/things/{name}.webp").convert("RGBA"); f = f.resize((round(f.width * h / f.height), h), Image.LANCZOS)
    f = (f.transpose(Image.FLIP_LEFT_RIGHT) if flip else f).rotate(rot, Image.BICUBIC, expand=True); C.alpha_composite(f, (x, y))
flower("cosmos", 190, 66, 14, 10); flower("cosmos", 165, 178, 36, -8, True); flower("tulip", 190, 838, 22, 8); flower("tulip", 205, 934, 6, -8, True)
C.alpha_composite(Image.fromarray(np.dstack([a, al * 255]).astype(np.uint8), "RGBA"))
C = C.resize((760, 300), Image.LANCZOS); C.save(f"{OUT}/deco/start.webp", quality=88, method=6)
import os; print("start.webp", C.size, os.path.getsize(f"{OUT}/deco/start.webp") // 1024, "KB")
