# 글자 공방 마을 글꼴 만들기: 본문과 놀이는 나눔스퀘어라운드, 시작 화면 제목과 단추와 가게 간판은 배민 연성체 (둘 다 SIL Open Font License)
# 사용법: python3 tools/hangul-town/make_fonts.py <NanumSquareRoundB.ttf> <NanumSquareRoundEB.ttf> <yeon-sung-korean-400-normal.woff2>
#   원본: npm @kfonts/nanum-square-round 0.2.0 의 src/, npm @fontsource/yeon-sung 5.3.1 의 files/ (pip install fonttools brotli)
#   앞의 두 개 자리에 - 를 넣으면 그 글꼴은 그대로 두고 건너뛰어요.
# 아이가 조각으로 만들 수 있는 글자(기본 모음 10개 × 첫소리 19개 × 홑받침)를 모두 넣어, 없는 글자도 화면에 나온다.
import sys, os, glob, re
from fontTools import subset
here = os.path.dirname(os.path.abspath(__file__)); app = os.path.join(here, "../../hangul-town")
out = os.path.join(app, "fonts"); os.makedirs(out, exist_ok=True)
JUNG = [0, 2, 4, 6, 8, 12, 13, 17, 18, 20]                 # ㅏㅑㅓㅕㅗㅛㅜㅠㅡㅣ
JONG = [0, 1, 2, 4, 7, 8, 16, 17, 19, 20, 21, 22, 23, 24, 25, 26, 27]  # 홑받침과 ㄲㅆ
built = {chr(0xAC00 + (c * 21 + v) * 28 + t) for c in range(19) for v in JUNG for t in JONG}
jamo = {chr(c) for c in range(0x3131, 0x3164)}
used = set()
for f in glob.glob(os.path.join(app, "js/*.js")) + glob.glob(os.path.join(app, "*.html")) + glob.glob(os.path.join(app, "css/*.css")):
    used.update(open(f, encoding="utf-8").read())
base = {chr(c) for c in range(0x20, 0x7F)} | set("·…“”‘’×→←↑↓")
used = {c for c in used | base if ord(c) >= 0x20}
SIGN = set("글자 공방 마을시작하기") | set("".join(re.findall(r'id: "\w+", name: "([^"]+)", stages', open(os.path.join(app, "js/words.js"), encoding="utf-8").read())))
for src, name, text in [(sys.argv[1], "nsr-bold", used | jamo), (sys.argv[2], "nsr-extrabold", used | jamo | built), (sys.argv[3], "sign", SIGN)]:
    if src == "-": continue
    o = subset.Options(); o.flavor = "woff2"; o.layout_features = ["*"]; o.name_IDs = ["*"]; o.hinting = False
    font = subset.load_font(src, o); s = subset.Subsetter(o); s.populate(text="".join(text)); s.subset(font)
    for n in list(font["name"].names):  # 고친 글꼴은 원래 이름을 쓰지 않는 것이 OFL 약속이에요. 저작권 표시(0, 13, 14번)는 그대로 둬요.
        if n.nameID in (1, 4, 6, 16): n.string = "HangulTown" + name.split("-")[-1].capitalize()
    have = set(font.getBestCmap()); miss = [c for c in text if ord(c) not in have]
    subset.save_font(font, os.path.join(out, name + ".woff2"), o)
    print(name, os.path.getsize(os.path.join(out, name + ".woff2")) // 1024, "KB", len(text), "글자, 빠진 글자:", "".join(miss) or "없음")
