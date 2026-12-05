# 로봇 코비의 탈출 공장 글꼴 만들기 (오프라인용, 자주 쓰는 한글만 남겨서 작게)
# 사용법: python3 tools/escape-factory/make_fonts.py <Jua-Regular.ttf> <GowunDodum-Regular.ttf>
#   글꼴 원본: https://github.com/google/fonts (ofl/jua, ofl/gowundodum), SIL Open Font License
#   pip install fonttools brotli 가 필요해요.
import sys, os, glob
from fontTools import subset

here = os.path.dirname(os.path.abspath(__file__))
app = os.path.join(here, "../../escape-factory")
out = os.path.join(app, "fonts")
os.makedirs(out, exist_ok=True)

# KS X 1001 한글 2350자 + 앱 글에 들어 있는 모든 글자
chars = set()
for hi in range(0xB0, 0xC9):
    for lo in range(0xA1, 0xFF):
        try: chars.add(bytes([hi, lo]).decode("euc-kr"))
        except UnicodeDecodeError: pass
for f in glob.glob(os.path.join(app, "**/*.js"), recursive=True) + glob.glob(os.path.join(app, "*.html")):
    if "/lib/" in f: continue
    chars.update(open(f, encoding="utf-8").read())
chars.update(chr(c) for c in range(0x20, 0x7F))
chars.update("·…–—‘’“”→←↑↓×%")
text = "".join(sorted(c for c in chars if ord(c) >= 0x20))

for src, name in [(sys.argv[1], "jua"), (sys.argv[2], "gowun-dodum")]:
    opts = subset.Options(); opts.flavor = "woff2"; opts.layout_features = ["*"]; opts.name_IDs = ["*"]
    font = subset.load_font(src, opts)
    s = subset.Subsetter(opts); s.populate(text=text); s.subset(font)
    dst = os.path.join(out, name + ".woff2")
    subset.save_font(font, dst, opts)
    print(name, os.path.getsize(dst) // 1024, "KB")
