# 앱 아이콘 만들기: 마을 배경 + 가게 그림 + 자음·모음 조각. 사용법: python3 tools/hangul-town/make_icons.py
import os
from PIL import Image, ImageDraw, ImageFont
from fontTools.ttLib import TTFont
here = os.path.dirname(os.path.abspath(__file__)); app = os.path.join(here, "../../hangul-town"); N = 1024
f = TTFont(os.path.join(app, "fonts/nsr-extrabold.woff2")); f.flavor = None; ttf = "/tmp/hangul-town-icon.ttf"; f.save(ttf)
bg = Image.open(os.path.join(app, "img/bg/street.webp")).convert("RGBA"); k = 1.12 * N / bg.height
bg = bg.resize((round(bg.width * k), round(bg.height * k)), Image.LANCZOS); im = bg.crop((500, 60, 500 + N, 60 + N))
shop = Image.open(os.path.join(app, "img/shops/veg.webp")).convert("RGBA"); w = 900
shop = shop.resize((w, round(shop.height * w / shop.width)), Image.LANCZOS); im.alpha_composite(shop, ((N - w) // 2, 96))
def tile(cx, cy, s, color, ink, ch, rot):
    p = Image.new("RGBA", (N, N)); d = ImageDraw.Draw(p); x, y = cx - s // 2, cy - s // 2; r = s // 5
    d.rounded_rectangle((x, y + 22, x + s, y + s + 22), r, fill="#22303C"); d.rounded_rectangle((x, y, x + s, y + s), r, fill=color, outline="#22303C", width=15)
    font = ImageFont.truetype(ttf, round(s * .8)); b = d.textbbox((0, 0), ch, font=font); d.text((cx - (b[0] + b[2]) / 2, cy - (b[1] + b[3]) / 2), ch, font=font, fill=ink)
    im.alpha_composite(p.rotate(rot, center=(cx, cy), resample=Image.BICUBIC))
tile(302, 760, 390, "#2B6CB8", "#fff", "ㄱ", 5); tile(728, 752, 390, "#FFC93C", "#22303C", "ㅏ", -5)
os.makedirs(os.path.join(app, "icons"), exist_ok=True)
for n in (512, 192, 180): im.convert("RGB").resize((n, n), Image.LANCZOS).save(os.path.join(app, f"icons/icon-{n}.png"), optimize=True)
