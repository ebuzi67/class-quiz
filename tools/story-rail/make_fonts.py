# 이야기 기찻길 글꼴 만들기 (모두 SIL Open Font License): 제목과 단추 동글, 본문 나눔스퀘어라운드, 아이가 쓴 글 개구
# 사용법: python3 tools/story-rail/make_fonts.py <npm node_modules 폴더>   (npm @fontsource/dongle @fontsource/gaegu @kfonts/nanum-square-round, pip fonttools brotli)
# 책 제목과 글은 아이가 쓰므로, 자주 쓰는 한글 2,350자(KS X 1001)를 모두 넣어요.
import sys, os, glob
from fontTools import subset
here = os.path.dirname(os.path.abspath(__file__)); app = os.path.join(here, "../../story-rail"); N = sys.argv[1]; out = os.path.join(app, "fonts"); os.makedirs(out, exist_ok=True)
ks = {bytes([a, b]).decode("euc-kr") for a in range(0xB0, 0xC9) for b in range(0xA1, 0xFF)}
used = set().union(*[set(open(f, encoding="utf-8").read()) for f in glob.glob(app + "/js/*.js") + [app + "/index.html"]]); base = {chr(c) for c in range(0x20, 0x7F)} | {chr(c) for c in range(0x3131, 0x3164)} | set("·…“”‘’×『』「」～¿¡№℃") | {c for c in used if ord(c) > 0x20}
for src, name, fam in [(N + "/@fontsource/dongle/files/dongle-korean-700-normal.woff2", "title", "StoryRailTitle"), (N + "/@fontsource/gaegu/files/gaegu-korean-700-normal.woff2", "hand", "StoryRailHand"), (N + "/@kfonts/nanum-square-round/src/NanumSquareRoundB.ttf", "text", "StoryRailText")]:
    o = subset.Options(); o.flavor = "woff2"; o.layout_features = ["*"]; o.name_IDs = ["*"]; o.hinting = False; font = subset.load_font(src, o); s = subset.Subsetter(o); want = ks | base; s.populate(text="".join(want)); s.subset(font)
    for n in list(font["name"].names):  # 고친 글꼴은 원래 이름을 쓰지 않는 것이 OFL 약속이에요
        if n.nameID in (1, 4, 6, 16): n.string = fam
    have = set(font.getBestCmap()); subset.save_font(font, os.path.join(out, name + ".woff2"), o); print(name, os.path.getsize(os.path.join(out, name + ".woff2")) // 1024, "KB, 빠진 글자:", "".join(sorted(c for c in want if ord(c) not in have))[:60] or "없음")
