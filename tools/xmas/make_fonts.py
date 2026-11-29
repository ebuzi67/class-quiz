"""글꼴을 필요한 글자만 남겨 작게 줄여(서브셋) public/fonts/에 woff2로 저장해요.

학교망에서 외부 글꼴 서버(CDN)가 막혀도 글자가 제대로 보이게, 글꼴 파일을 앱과 함께 올려요.
남기는 글자: 영문·숫자·문장부호, 자주 쓰는 한글 2,350자(KS X 1001), 낱자(ㄱ~ㅣ), 몇 가지 기호.
학생 이름과 편지에 들어가는 글자도 거의 다 들어가요. 없는 글자는 기기 글꼴로 보여요.

준비: pip install fonttools brotli
실행: python3 make_fonts.py <원본 글꼴 폴더>
원본 글꼴(모두 SIL Open Font License):
  GowunBatang-Regular.ttf, GowunBatang-Bold.ttf  (github.com/google/fonts ofl/gowunbatang)
  Gaegu-Regular.ttf  (ofl/gaegu)   HiMelody-Regular.ttf  (ofl/himelody)
  Pretendard-Regular.otf, Pretendard-SemiBold.otf, Pretendard-Bold.otf  (npm pretendard, dist/public/static)
"""
import sys
from pathlib import Path
from fontTools import subset

src = Path(sys.argv[1] if len(sys.argv) > 1 else '.')
out = Path(__file__).parent / 'public' / 'fonts'
out.mkdir(parents=True, exist_ok=True)

chars = set(chr(c) for c in range(0x20, 0x7F))
for hi in range(0xB0, 0xC9):           # KS X 1001 한글 2,350자
    for lo in range(0xA1, 0xFF):
        try:
            chars.add(bytes([hi, lo]).decode('euc-kr'))
        except UnicodeDecodeError:
            pass
chars.update(chr(c) for c in range(0x3131, 0x3164))   # ㄱ~ㅣ
chars.update('·…“”‘’「」『』〈〉《》※★☆♥♡♪♫→←↑↓○●◎◇◆□■△▲▽▼~！？、。°×÷')
text = ''.join(sorted(chars))

FONTS = {
    'GowunBatang-Regular.ttf': 'gowun-batang-400.woff2',
    'GowunBatang-Bold.ttf': 'gowun-batang-700.woff2',
    'Gaegu-Regular.ttf': 'gaegu-400.woff2',
    'HiMelody-Regular.ttf': 'hi-melody-400.woff2',
    'Pretendard-Regular.otf': 'pretendard-400.woff2',
    'Pretendard-SemiBold.otf': 'pretendard-600.woff2',
    'Pretendard-Bold.otf': 'pretendard-700.woff2',
}
for name, dest in FONTS.items():
    f = src / name
    if not f.exists():
        print('없음:', f)
        continue
    opts = subset.Options()
    opts.flavor = 'woff2'
    opts.layout_features = ['*']
    opts.name_IDs = ['*']
    opts.notdef_outline = True
    opts.hinting = False
    font = subset.load_font(str(f), opts)
    s = subset.Subsetter(opts)
    s.populate(text=text)
    s.subset(font)
    subset.save_font(font, str(out / dest), opts)
    print(f'{dest}: {(out / dest).stat().st_size // 1024} KB')
print('글자 수:', len(text))
