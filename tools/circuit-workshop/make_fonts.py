# 반짝반짝 회로 공방 글꼴 만들기: 제목과 나무 푯말은 배민 연성체, 본문은 나눔스퀘어라운드 (둘 다 SIL Open Font License)
# 사용법: python3 tools/circuit-workshop/make_fonts.py <YeonSung_400Regular.ttf> <NanumSquareRoundB.ttf> <NanumSquareRoundEB.ttf>
#   원본: npm yeonsung(google/fonts 저장소), @kfonts/nanum-square-round 0.2.0 의 글꼴 파일 (pip install fonttools brotli)
# 화면 글자를 바꾸면 다시 돌려요. 앱에 쓰인 글자만 담고, 글자 너비 표(js/widths.js)도 함께 만들어요.
import sys, os, glob, json, re
from fontTools import subset
from fontTools.ttLib import TTFont
app = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../circuit-workshop"); out = os.path.join(app, "fonts"); os.makedirs(out, exist_ok=True)
used = {chr(c) for c in range(0x20, 0x7F)} | set("\u00a0·…“”‘’×→←↔°~")
for f in glob.glob(app + "/js/*.js") + [app + "/index.html"]:
    if not f.endswith("widths.js"): used.update(re.sub(r"(?m)(^|\s)//.*$", "", open(f, encoding="utf-8").read()))
used = {c for c in used if ord(c) >= 0x20}; widths = {}; bad = 0
for src, name, title in [(sys.argv[1], "title", "CircuitTitle"), (sys.argv[2], "text-bold", "CircuitTextBold"), (sys.argv[3], "text-extrabold", "CircuitTextExtraBold")]:
    o = subset.Options(); o.flavor = "woff2"; o.layout_features = ["*"]; o.name_IDs = ["*"]; o.name_languages = ["*"]; o.hinting = False
    font = subset.load_font(src, o); have = font.getBestCmap(); s = subset.Subsetter(o); s.populate(text="".join(used)); s.subset(font); em = font["head"].unitsPerEm
    for n in font["name"].names:  # 줄인 글꼴은 고친 글꼴이라 원래 이름을 쓰지 않아요(OFL). 저작권 표시는 그대로 둬요.
        if n.nameID in (1, 3, 4, 6, 16, 18, 21, 25): n.string = title
        elif n.nameID == 7: n.string = ""
    font["name"].names = [n for n in font["name"].names if n.nameID != 7]
    p = os.path.join(out, name + ".woff2"); subset.save_font(font, p, o); miss = sorted(c for c in used if ord(c) not in have); hangul = [c for c in miss if "가" <= c <= "힣"]; bad += len(hangul)
    print(name, os.path.getsize(p) // 1024, "KB", "빠진 글자:", "".join(miss) or "없음")
    t = TTFont(p); cm, hm = t.getBestCmap(), t["hmtx"]; w = {c: round(hm[cm[ord(c)]][0] / em, 3) for c in sorted(used) if ord(c) in cm}; common = max(set(v for c, v in w.items() if "가" <= c <= "힣"), key=[v for c, v in w.items() if "가" <= c <= "힣"].count)
    widths[name] = {"가": common, **{c: v for c, v in w.items() if abs(v - common) > .004 or not "가" <= c <= "힣"}}
    for n in t["name"].names:
        if n.nameID in (1, 4, 6, 16) and n.toUnicode() != title: bad += 1; print("이름이 남았어요", n.nameID, n.toUnicode())
open(os.path.join(app, "js/widths.js"), "w", encoding="utf-8").write("// 글꼴마다의 글자 너비(글자 크기의 몇 배). tools/circuit-workshop/make_fonts.py 가 만들어요. 직접 고치지 않아요.\nwindow.Widths = " + json.dumps(widths, ensure_ascii=False, separators=(",", ":")) + ";\n")
sys.exit(1 if bad else 0)
