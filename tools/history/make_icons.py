# 역사 탐험대 앱 아이콘을 history/icons/에 만들어요.
# 따뜻한 바탕에 빗살무늬 토기와 돋보기를 16x16 점으로 그린 뒤 크게 키워요.
# 실행: python3 tools/history/make_icons.py
from pathlib import Path
from PIL import Image

OUT = Path(__file__).resolve().parents[2] / "history" / "icons"

PIXELS = [
    "BBBBBBBBBBBBBBBB",
    "BBBBBBBBBBBBBBBB",
    "BBKKKKKKKKKBBBBB",
    "BBKPPPPPPPKBBBBB",
    "BBKPDPDPDPKBBBBB",
    "BBBKPDPDPKBGGGBB",
    "BBBKDPDPDKGWWWGB",
    "BBBBKPDPKGWWWWWG",
    "BBBBKDPDKGWWWWWG",
    "BBBBBKPKBGWWWWWG",
    "BBBBBKPKBBGWWWGB",
    "BBBBBBKBBBBGGGGB",
    "BBBBBBBBBBBBBBHB",
    "BBBBBBBBBBBBBBBH",
    "LLLLLLLLLLLLLLLL",
    "LLLLLLLLLLLLLLLL",
]
COLORS = {
    "B": (246, 237, 225), "K": (61, 51, 43), "P": (184, 134, 92), "D": (110, 69, 40),
    "G": (122, 90, 58), "W": (214, 236, 242), "H": (122, 90, 58), "L": (168, 201, 138),
}


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    small = Image.new("RGB", (16, 16))
    for y, row in enumerate(PIXELS):
        assert len(row) == 16, y
        for x, ch in enumerate(row):
            small.putpixel((x, y), COLORS[ch])
    for size in (192, 512, 180):
        small.resize((size, size), Image.NEAREST).save(OUT / f"icon-{size}.png")


if __name__ == "__main__":
    main()
