# 우리반 찰칵 사진관 앱 아이콘 만들기
# 크림 바탕 + 남색 카메라 + 코랄 셔터 점. 실행: python3 photo-studio/tools/make_icons.py
from pathlib import Path
from PIL import Image, ImageDraw

INK = (38, 52, 79)
PAPER = (255, 248, 238)
CORAL = (255, 107, 91)
MINT = (93, 191, 168)
OUT = Path(__file__).resolve().parent.parent / 'icons'


def draw(size):
    s = 4  # 크게 그린 뒤 줄여서 가장자리를 부드럽게
    W = size * s
    img = Image.new('RGB', (W, W), PAPER)
    d = ImageDraw.Draw(img)
    cx = W / 2
    # 카메라 몸통 (둥근 아이콘에서도 잘리지 않게 가운데 70% 안에)
    bl, br, bt, bb = W * 0.17, W * 0.83, W * 0.33, W * 0.77
    # 위쪽 뷰파인더 혹
    d.rounded_rectangle([W * 0.36, W * 0.24, W * 0.6, W * 0.38], radius=W * 0.04, fill=INK)
    d.rounded_rectangle([bl, bt, br, bb], radius=W * 0.08, fill=INK)
    # 셔터 점 (코랄)
    r = W * 0.045
    sx, sy = W * 0.72, W * 0.27
    d.rounded_rectangle([sx - r * 1.4, sy - r * 0.2, sx + r * 1.4, bt + W * 0.02], radius=W * 0.02, fill=INK)
    d.ellipse([sx - r, sy - r, sx + r, sy + r], fill=CORAL)
    # 렌즈: 크림 고리 + 남색 + 민트 눈 + 작은 반짝
    ly = (bt + bb) / 2 + W * 0.01
    for rr, col in ((0.17, PAPER), (0.13, INK), (0.095, MINT), (0.05, INK)):
        R = W * rr
        d.ellipse([cx - R, ly - R, cx + R, ly + R], fill=col)
    g = W * 0.028
    d.ellipse([cx - W * 0.05 - g, ly - W * 0.05 - g, cx - W * 0.05 + g, ly - W * 0.05 + g], fill=PAPER)
    # 왼쪽 위 작은 플래시 창
    d.rounded_rectangle([W * 0.22, W * 0.38, W * 0.31, W * 0.44], radius=W * 0.015, fill=PAPER)
    return img.resize((size, size), Image.LANCZOS)


OUT.mkdir(exist_ok=True)
for n in (192, 512, 180):
    draw(n).save(OUT / f'icon-{n}.png', optimize=True)
    print('만들었어요:', OUT / f'icon-{n}.png')
