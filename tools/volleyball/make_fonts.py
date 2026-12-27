# 팡팡 배구단 글꼴: 제목과 점수는 검은고딕, 나머지는 주아 (둘 다 SIL Open Font License). 화면 글자를 바꾸면 다시 돌려요.
# 아이가 이름을 직접 적기 때문에, 원본에 들어 있는 한글은 모두 넣어요(자주 쓰는 글자 2,350자가 모두 들어 있어요).
# 사용법: python3 tools/volleyball/make_fonts.py <BlackHanSans_400Regular.ttf> <Jua_400Regular.ttf>   (pip install fonttools brotli)
#   원본: npm @expo-google-fonts/black-han-sans, @expo-google-fonts/jua (구글 글꼴 저장소와 같은 파일)
import sys, os, glob, re, hashlib
from fontTools import subset
app = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../volleyball"); out = os.path.join(app, "fonts"); os.makedirs(out, exist_ok=True); bad = 0
used = {chr(c) for c in range(0x20, 0x7F)} | set("·…“”‘’×←→↑↓◀▶°~")
for f in glob.glob(app + "/js/*.js") + [app + "/index.html"]: used.update(re.sub(r"(?s)/\*.*?\*/", "", re.sub(r"(?m)(^|\s)//.*$", "", open(f, encoding="utf-8").read())))
used = {c for c in used if ord(c) >= 0x20}; typed = {chr(c) for c in list(range(0xAC00, 0xD7A4)) + list(range(0x3131, 0x3164))}; common = {c for c in typed if len(c.encode('euc_kr', 'ignore')) == 2}
for src, name, title in ((sys.argv[1], "title", "VBTitleSub"), (sys.argv[2], "text", "VBTextSub")):
    o = subset.Options(); o.flavor = "woff2"; o.layout_features = ["*"]; o.name_IDs = ["*"]; o.name_languages = ["*"]; o.hinting = False
    font = subset.load_font(src, o); have = font.getBestCmap(); s = subset.Subsetter(o); s.populate(text="".join(used | {c for c in typed if ord(c) in have})); s.subset(font)
    for n in font["name"].names:  # 줄인 글꼴은 고친 글꼴이라 원래 이름을 쓰지 않아요(OFL). 저작권 표시는 그대로 둬요.
        if n.nameID in (1, 3, 4, 6, 16, 18, 21, 25): n.string = title
    font["name"].names = [n for n in font["name"].names if n.nameID != 7]
    p = os.path.join(out, name + ".woff2"); subset.save_font(font, p, o)
    # 이름 뒤에 내용 표시를 붙이고 css도 고쳐요. 같은 이름으로 내용만 바꾸면 기기에 남은 옛 글꼴이 그대로 쓰여요
    q = os.path.join(out, "%s-%s.woff2" % (name, hashlib.sha256(open(p, "rb").read()).hexdigest()[:8])); [os.remove(x) for x in glob.glob(os.path.join(out, name + "-*.woff2"))]; os.replace(p, q); p = q
    css = os.path.join(app, "css/app.css"); s = open(css, encoding="utf-8").read(); open(css, "w", encoding="utf-8").write(re.sub(r"fonts/%s[-0-9a-f]*\.woff2" % name, "fonts/" + os.path.basename(p), s))
    miss = sorted(c for c in used | common if ord(c) not in have and ("가" <= c <= "힣" or c in "0123456789")); bad += len(miss); print(name, os.path.getsize(p) // 1024, "KB", "빠진 글자:", "".join(sorted(c for c in used | common if ord(c) not in have)) or "없음")
sys.exit(1 if bad else 0)
