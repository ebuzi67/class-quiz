# 우리 동네 장터 지도 글꼴 만들기: 제목은 배민 연성체(장터 간판 글씨), 본문은 나눔스퀘어라운드 (둘 다 SIL Open Font License)
# 사용법: python3 tools/market-map/make_fonts.py <YeonSung_400Regular.ttf> <NanumSquareRoundB.ttf> <NanumSquareRoundEB.ttf>
#   원본: npm @expo-google-fonts/yeon-sung 0.4.1, @kfonts/nanum-square-round 0.2.0 (pip install fonttools brotli)
# 화면 글자를 바꾸면 다시 돌려요. 앱에 쓰인 글자만 담아서 작아요.
import sys, os, glob
from fontTools import subset
app = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../market-map"); out = os.path.join(app, "fonts"); os.makedirs(out, exist_ok=True)
used = {chr(c) for c in range(0x20, 0x7F)} | set("·…“”‘’×→←~")
for f in glob.glob(app + "/js/*.js") + [app + "/index.html"]: used.update(open(f, encoding="utf-8").read())
used = {c for c in used if ord(c) >= 0x20}
for src, name, title in [(sys.argv[1], "jangteo", "MarketMapTitle"), (sys.argv[2], "round-bold", "MarketMapBold"), (sys.argv[3], "round-extrabold", "MarketMapExtraBold")]:
    o = subset.Options(); o.flavor = "woff2"; o.layout_features = ["*"]; o.name_IDs = ["*"]; o.hinting = False; font = subset.load_font(src, o); have = set(font.getBestCmap()); s = subset.Subsetter(o); s.populate(text="".join(used)); s.subset(font)
    for n in font["name"].names:  # 고친 글꼴은 원래 이름을 쓰지 않아요(OFL). 저작권 표시는 그대로 둬요.
        if n.nameID in (1, 4, 6, 16): n.string = title
    p = os.path.join(out, name + ".woff2"); subset.save_font(font, p, o); print(name, os.path.getsize(p) // 1024, "KB", "빠진 글자:", "".join(sorted(c for c in used if ord(c) not in have)) or "없음")
