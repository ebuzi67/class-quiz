# 나율이 한자 카드 글꼴 만들기 (인터넷 없이도 같은 글꼴이 보이게, 쓰는 글자만 남겨 작게)
#
# 사용법 (class-quiz 폴더에서):
#   python3 tools/hanja/make_fonts.py <Jua-Regular.ttf> <GowunDodum-Regular.ttf> <NotoSerifKR[wght].ttf>
#
#   글꼴 원본: https://github.com/google/fonts 의 ofl/jua, ofl/gowundodum, ofl/notoserifkr
#   (SIL Open Font License, 라이선스 글은 hanja/fonts/OFL-*.txt)
#   pip install fonttools brotli skia-pathops 가 필요해요.
#
# 한자 글꼴(Noto Serif KR)에는 앱에 나오는 한자만 들어가요.
# data/hanja-*.json 에 새 한자(예: 7급)를 넣으면 이 스크립트를 꼭 다시 돌려요.
import sys, os, glob
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

here = os.path.dirname(os.path.abspath(__file__))
app = os.path.normpath(os.path.join(here, "../../hanja"))
out = os.path.join(app, "fonts")
os.makedirs(out, exist_ok=True)

# 앱에 들어 있는 모든 글자 (화면, 퀴즈, 한자 데이터)
used = set()
files = glob.glob(os.path.join(app, "*.html")) + glob.glob(os.path.join(app, "*.js")) + glob.glob(os.path.join(app, "data/*.json"))
for f in files:
    used.update(open(f, encoding="utf-8").read())
basic = set(chr(c) for c in range(0x20, 0x7F)) | set("·…–—‘’“”→←×◀▶")

# 한글 글꼴: KS X 1001 한글 2350자 + 앱 글자 (글을 조금 고쳐도 다시 안 만들어도 되게)
korean = set()
for hi in range(0xB0, 0xC9):
    for lo in range(0xA1, 0xFF):
        try: korean.add(bytes([hi, lo]).decode("euc-kr"))
        except UnicodeDecodeError: pass
korean_text = "".join(sorted(c for c in (korean | used | basic) if ord(c) >= 0x20))

# 한자 글꼴: 앱에 나오는 한자 + 기본 글자
def is_han(c):
    o = ord(c)
    return 0x4E00 <= o <= 0x9FFF or 0x3400 <= o <= 0x4DBF or 0xF900 <= o <= 0xFAFF
han = sorted(c for c in used if is_han(c))
han_text = "".join(han) + "".join(sorted(basic))

def save(font, text, name):
    opts = subset.Options(); opts.flavor = "woff2"; opts.layout_features = ["*"]; opts.name_IDs = ["*"]
    s = subset.Subsetter(opts); s.populate(text=text); s.subset(font)
    dst = os.path.join(out, name + ".woff2")
    subset.save_font(font, dst, opts)
    print(f"  {name}.woff2  {os.path.getsize(dst) // 1024} KB")

jua, gowun, noto = sys.argv[1:4]
print(f"한글 {len(korean_text)}자, 한자 {len(han)}자로 만들어요.")
save(subset.load_font(jua, subset.Options()), korean_text, "jua")
save(subset.load_font(gowun, subset.Options()), korean_text, "gowun-dodum")
# Noto Serif KR은 굵기를 고를 수 있는 글꼴이라, 쓰는 굵기(900, 600)만 따로 꺼내요
for w in (900, 600):
    # 겹친 획을 하나로 합쳐요 (안 합치면 일부 화면에서 획이 비어 보여요)
    font = instancer.instantiateVariableFont(TTFont(noto), {"wght": w}, overlap=instancer.OverlapMode.REMOVE)
    save(font, han_text, f"noto-serif-kr-{w}")
