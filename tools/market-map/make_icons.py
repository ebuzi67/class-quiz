# 앱 아이콘 만들기: 그림지도 위의 장터 가게와 빨간 깃발. 사용법: python3 tools/market-map/make_icons.py
import os
from PIL import Image, ImageFilter
app = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../market-map"); N = 1024
def pic(p, w):
    i = Image.open(os.path.join(app, "img", p + ".webp")).convert("RGBA"); i = i.crop(i.getbbox()); return i.resize((w, round(i.height * w / i.width)), Image.LANCZOS)
def lay(im, p, x, y):
    s = Image.new("RGBA", im.size); s.paste((42, 39, 51, 120), (x, y + 14), p.getchannel("A")); im.alpha_composite(s.filter(ImageFilter.GaussianBlur(12))); im.alpha_composite(p, (x, y))
m = Image.open(os.path.join(app, "img/map/haessal.webp")).convert("RGBA"); k = 1.62 * N / m.height; m = m.resize((round(m.width * k), round(m.height * k)), Image.LANCZOS)
x0, y0 = round(m.width * .30), round(m.height * .22); im = Image.new("RGBA", (N, N), "#9fc07a"); im.alpha_composite(m.crop((x0, y0, x0 + N, y0 + N)))
s = pic("places/stall", 880); lay(im, s, 30, N - s.height - 110); f = pic("ui/flag", 400); lay(im, f, N - 400 - 6, N - f.height - 24)
os.makedirs(os.path.join(app, "icons"), exist_ok=True)
for n in (512, 192, 180): im.convert("RGB").resize((n, n), Image.LANCZOS).save(os.path.join(app, f"icons/icon-{n}.png"), optimize=True)
