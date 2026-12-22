"""아직 안 그린 그림 자리에 넣는 임시 그림. 있는 그림을 겹쳐 만들고 '임시' 딱지를 붙인다. 진짜 그림이 생기면 build_art.py가 덮어쓴다.
사용법: python3 tools/market-map/art/stand_ins.py <굵은 한글 글꼴.ttf>"""
import os, sys
from PIL import Image, ImageDraw, ImageFont
I = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../market-map/img")
FONT = sys.argv[1]


def pic(p, h):
    a = Image.open(f"{I}/{p}.webp").convert("RGBA")
    return a.resize((round(a.width * h / a.height), h), Image.LANCZOS)


def mark(c, name):
    d = ImageDraw.Draw(c)
    f = ImageFont.truetype(FONT, 46)
    d.rounded_rectangle((8, c.height - 66, 116, c.height - 8), 14, fill=(47, 74, 122, 235))
    d.text((22, c.height - 63), "임시", font=f, fill="white")
    os.makedirs(os.path.dirname(f"{I}/{name}.webp"), exist_ok=True)
    c.save(f"{I}/{name}.webp", quality=84)
    print("임시", name)


def put(c, im, x, y):
    c.alpha_composite(im.crop((0, 0, min(im.width, c.width - x), min(im.height, c.height - y))), (x, y))


MENUS = [("redporridge", "redbean", "rice"), ("redbun", "redbean", "flour"), ("corncheese", "corn", "cheese"), ("gimbap", "gim", "rice"), ("yakgwa", "honey", "flour"), ("applepie", "apple", "flour")]
for name, a, b in MENUS:
    if os.path.exists(f"{I}/menus/{name}.webp"):
        continue
    c = Image.new("RGBA", (420, 380))
    put(c, pic(f"goods/{b}", 240), 160, 10)
    put(c, pic(f"goods/{a}", 250), 0, 100)
    mark(c, "menus/" + name)
if not os.path.exists(f"{I}/places/beehive.webp"):
    c = Image.new("RGBA", (420, 380))
    put(c, pic("goods/honey", 330), 60, 20)
    mark(c, "places/beehive")
TOWNS = {
    "haessal": [("places/school", 200, 0, 20), ("places/stall", 210, 210, 60)],
    "pado": [("places/clinic", 200, 20, 30), ("goods/anchovy", 130, 210, 150)],
    "solsup": [("places/forest", 230, 0, 10), ("places/mill", 180, 200, 90)],
    "neoreun": [("places/orchard", 210, 0, 40), ("goods/apple", 150, 260, 110)],
}
for name, parts in TOWNS.items():
    if os.path.exists(f"{I}/towns/{name}.webp"):
        continue
    c = Image.new("RGBA", (460, 290))
    for p, h, x, y in parts:
        put(c, pic(p, h), x, y)
    mark(c, "towns/" + name)
