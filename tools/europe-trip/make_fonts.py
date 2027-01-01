# 글꼴 줄이기: 앱이 쓰는 글자만 남기고 이름을 바꿔요 (SIL OFL 1.1의 이름 규칙)
# 쓰는 법: python3 tools/europe-trip/make_fonts.py <Jua와 GowunDodum ttf가 있는 폴더>   (pip: fonttools brotli)
import glob, os, sys
from fontTools import subset
from fontTools.ttLib import TTFont
here = os.path.dirname(os.path.abspath(__file__)); app = os.path.join(here, '../../europe/trip')
text = ''.join(open(f, encoding='utf8').read() for d in ('js/*.js', 'land/*.js', 'index.html') for f in glob.glob(os.path.join(app, d)) if 'mapdata' not in f)
chars = set(text) | set(map(chr, range(32, 127))) | set('·…“”‘’→←×÷°~₩€£àâäæçèéêëìíîïñòóôöøœùúûüßåÅÄÖÜÉÈÀÇØÆ')
os.makedirs(os.path.join(app, 'fonts'), exist_ok=True)
for key, name, out in (('jua', 'TripTitle', 'title'), ('gowun', 'TripText', 'text')):
    src = next(f for f in glob.glob(sys.argv[1] + '/*') if key in os.path.basename(f).lower())
    f = TTFont(src); have = f.getBestCmap(); lost = sorted(c for c in chars if ord(c) > 32 and ord(c) not in have)
    o = subset.Options(); o.layout_features = ['kern', 'liga']; o.hinting = False; o.flavor = 'woff2'; o.name_IDs = ['*']; o.notdef_outline = True
    s = subset.Subsetter(o); s.populate(unicodes=[ord(c) for c in chars]); s.subset(f)
    for n in list(f['name'].names):
        if n.nameID in (1, 3, 4, 6, 16, 18, 21): f['name'].setName(name, n.nameID, n.platformID, n.platEncID, n.langID)
        elif n.nameID == 7: f['name'].removeNames(nameID=7)
    f.flavor = 'woff2'; p = os.path.join(app, 'fonts', out + '.woff2'); f.save(p); print(name, os.path.getsize(p), '없는 글자:', ''.join(lost))
