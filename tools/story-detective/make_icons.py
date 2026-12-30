# 앱 아이콘 만들기: 달밤 하늘 앞의 콕이. 사용법: python3 tools/story-detective/make_icons.py <그림 원본 폴더>   (pip install pillow numpy scipy)
import os, sys
from PIL import Image, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); APP = os.path.join(HERE, "../../story-detective"); N = 1024
sys.argv = [sys.argv[0], sys.argv[1], "-"]; src = open(os.path.join(HERE, "art/build_art.py"), encoding="utf-8").read(); src = src[:src.rindex("for k in WANT")]; g = {"__file__": os.path.join(HERE, "art/build_art.py")}; exec(compile(src, "build_art", "exec"), g)
koki = g["pil"](g["cells"]("4-koki.png", 4, 3, ["hi"] + [None] * 11)["hi"]); k = 930 / koki.height; koki = koki.resize((round(koki.width * k), 930), Image.LANCZOS)
sky = Image.open(os.path.join(APP, "img/scene/museum.webp")).convert("RGB").crop((566, 0, 846, 280)).resize((N, N), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1)).convert("RGBA")
x, y = (N - koki.width) // 2 + 6, 128; a = koki.getchannel("A"); rim = Image.new("RGBA", (N, N)); m = Image.new("L", (N, N)); m.paste(a, (x, y)); m = m.filter(ImageFilter.MaxFilter(25)).filter(ImageFilter.GaussianBlur(3)); rim.paste((244, 248, 247, 255), (0, 0), m); sky.alpha_composite(rim); sky.alpha_composite(koki, (x, y)); os.makedirs(os.path.join(APP, "icons"), exist_ok=True)
for n in (512, 192, 180): sky.convert("RGB").resize((n, n), Image.LANCZOS).save(os.path.join(APP, f"icons/icon-{n}.png"), optimize=True)
