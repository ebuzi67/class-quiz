"""펑펑 눈마당 글꼴 만들기: python3 snowyard/tools/make_fonts.py

화면에 나오는 글자만 남겨서 작은 글꼴 파일(woff2)을 만들어요.
글자(안내 문구·별명 낱말 등)를 바꾸거나 더하면 이 스크립트를 다시 돌려요.
- 주아(Jua): 제목·버튼·팻말·이름표 (둥글고 귀여운 글꼴)
- 고운돋움(Gowun Dodum): 작은 안내 글
둘 다 SIL 오픈 폰트 라이선스(OFL)예요. 라이선스 글은 snowyard/fonts/에 같이 둬요.
필요한 것: pip install fonttools brotli (원본 글꼴은 Google Fonts 저장소에서 내려받아요)
"""
import pathlib
import tempfile
import urllib.request

from fontTools import subset

ROOT = pathlib.Path(__file__).resolve().parent.parent  # snowyard/
OUT = ROOT / 'fonts'
SOURCES = {
    'jua.woff2': 'https://raw.githubusercontent.com/google/fonts/main/ofl/jua/Jua-Regular.ttf',
    'gowun-dodum.woff2': 'https://raw.githubusercontent.com/google/fonts/main/ofl/gowundodum/GowunDodum-Regular.ttf',
}
LICENSES = {
    'OFL-Jua.txt': 'https://raw.githubusercontent.com/google/fonts/main/ofl/jua/OFL.txt',
    'OFL-GowunDodum.txt': 'https://raw.githubusercontent.com/google/fonts/main/ofl/gowundodum/OFL.txt',
}


def used_text():
    """snowyard 안 화면 파일(html·js)에 나오는 글자 모두 + 영문·숫자·기호"""
    chars = set(chr(c) for c in range(0x20, 0x7F))
    chars |= set('·…←→↑↓★☆♥※○●✓×')
    for path in list(ROOT.glob('*.html')) + list((ROOT / 'js').glob('*.js')):
        chars |= set(path.read_text(encoding='utf-8'))
    return ''.join(sorted(c for c in chars if c >= ' '))


def main():
    OUT.mkdir(exist_ok=True)
    text = used_text()
    with tempfile.TemporaryDirectory() as tmp:
        for name, url in SOURCES.items():
            src = pathlib.Path(tmp) / url.rsplit('/', 1)[1]
            urllib.request.urlretrieve(url, src)
            opts = subset.Options()
            opts.flavor = 'woff2'
            opts.layout_features = ['*']
            font = subset.load_font(str(src), opts)
            sub = subset.Subsetter(opts)
            sub.populate(text=text)
            sub.subset(font)
            subset.save_font(font, str(OUT / name), opts)
            print(name, (OUT / name).stat().st_size // 1024, 'KB')
    for name, url in LICENSES.items():
        urllib.request.urlretrieve(url, OUT / name)
    print(f'글자 {len(text)}개를 넣었어요.')


if __name__ == '__main__':
    main()
