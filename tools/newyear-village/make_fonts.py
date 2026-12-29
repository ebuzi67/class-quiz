"""해 뜨는 한옥마을 글꼴 만들기: python3 tools/newyear-village/make_fonts.py [원본 글꼴 폴더]

원본(OFL, Google Fonts): SongMyung-Regular.ttf(제목·버튼), GowunBatang-Bold.ttf(작은 글씨).
아이들이 이름과 소원을 직접 쓰니까 자주 쓰는 한글 2,350자를 모두 넣고, 줄인 글꼴은 이름을 바꿔요(OFL 규칙).
파일 이름에 내용 표시(해시)를 붙여서, 예전에 저장된 글꼴이 잘못 쓰이지 않게 해요.
"""
import hashlib, pathlib, re, sys
from fontTools import subset
from fontTools.ttLib import TTFont

APP = pathlib.Path(__file__).resolve().parents[2] / 'newyear-village'
SRC = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '.')
OUT = APP / 'fonts'
ks = {bytes([a, b]).decode('euc-kr') for a in range(0xB0, 0xC9) for b in range(0xA1, 0xFF)}
text = set(map(chr, range(0x20, 0x7F))) | ks | set('…‘’“”~') | {chr(c) for c in range(0x3131, 0x3164)}
used = set()
for f in [APP / 'index.html', *(APP / 'js').glob('*.js')]:
    used |= {c for c in f.read_text('utf-8') if '가' <= c <= '힣'}
text |= used
css = []
for src, fam, base in [('SongMyung-Regular.ttf', 'HanokVillageTitle', 'title'), ('GowunBatang-Bold.ttf', 'HanokVillageText', 'text')]:
    f = TTFont(SRC / src)
    lack = sorted(c for c in used if ord(c) not in f.getBestCmap())
    if lack: print(src, '없는 글자:', ''.join(lack))
    o = subset.Options(); o.layout_features = ['kern']; o.name_IDs = ['*']; o.hinting = False
    s = subset.Subsetter(o); s.populate(text=''.join(text)); s.subset(f)
    for n in f['name'].names:
        if n.nameID in (1, 4, 6, 16): n.string = fam
        if n.nameID in (3,): n.string = fam + '-subset'
    f.flavor = 'woff2'; tmp = OUT / 'tmp.woff2'; OUT.mkdir(exist_ok=True); f.save(tmp)
    h = hashlib.sha256(tmp.read_bytes()).hexdigest()[:8]
    for old in OUT.glob(base + '-*.woff2'): old.unlink()
    tmp.rename(OUT / f'{base}-{h}.woff2'); css.append((fam, f'{base}-{h}.woff2')); print(fam, (OUT / f'{base}-{h}.woff2').stat().st_size // 1024, 'KB')
c = APP / 'css/app.css'
if c.exists():
    t = c.read_text('utf-8')
    for fam, name in css: t = re.sub(r"(fonts/)" + name.split('-')[0] + r"-[0-9a-z]+\.woff2", r"\g<1>" + name, t)
    c.write_text(t, 'utf-8')
