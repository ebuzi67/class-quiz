# 나율이 한자 카드 앱 아이콘 만들기
# 사용법 (class-quiz 폴더에서): python3 tools/hanja/make_icons.py
#   코발트 바탕 + 흰 카드 + 남색 「山」 (글꼴은 hanja/fonts/noto-serif-kr-900.woff2)
#   pip install pillow fonttools brotli 가 필요해요.
import io, os
from PIL import Image, ImageDraw, ImageFont
from fontTools.ttLib import TTFont

here = os.path.dirname(os.path.abspath(__file__))
app = os.path.normpath(os.path.join(here, "../../hanja"))
out = os.path.join(app, "icons")
os.makedirs(out, exist_ok=True)

COBALT, NAVY, SKY, ICE, WHITE = (47, 111, 237), (16, 48, 107), (169, 209, 255), (238, 245, 255), (255, 255, 255)

# woff2 글꼴을 Pillow가 읽을 수 있게 바꿔요
f = TTFont(os.path.join(app, "fonts/noto-serif-kr-900.woff2")); f.flavor = None
buf = io.BytesIO(); f.save(buf)

def icon(size, rounded=True):
    S = size * 4
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if rounded: d.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * .22), fill=COBALT)
    else: d.rectangle([0, 0, S, S], fill=COBALT)
    # 뒤에 살짝 비친 하늘색 카드 한 장 + 앞의 흰 카드
    cw, ch = S * .56, S * .68
    x0, y0 = (S - cw) / 2, (S - ch) / 2
    back = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(back).rounded_rectangle([x0, y0, x0 + cw, y0 + ch], radius=int(S * .07), fill=SKY)
    im.alpha_composite(back.rotate(-9, center=(S / 2, S / 2), resample=Image.BICUBIC))
    d.rounded_rectangle([x0, y0, x0 + cw, y0 + ch], radius=int(S * .07), fill=WHITE)
    # 카드 위쪽 그림 칸 (얼음색)
    m = cw * .09
    d.rounded_rectangle([x0 + m, y0 + m, x0 + cw - m, y0 + ch * .2], radius=int(S * .03), fill=ICE)
    # 큰 한자 山
    buf.seek(0)
    font = ImageFont.truetype(buf, int(S * .40))
    cx, cy = S / 2, y0 + ch * .6
    d.text((cx, cy), "山", font=font, fill=NAVY, anchor="mm")
    return im.resize((size, size), Image.LANCZOS)

icon(192).save(os.path.join(out, "icon-192.png"))
icon(512).save(os.path.join(out, "icon-512.png"))
icon(180, rounded=False).convert("RGB").save(os.path.join(out, "icon-180.png"))  # 아이폰·아이패드용 (모서리는 기기가 깎아요)
print("아이콘 3개를 만들었어요:", out)
