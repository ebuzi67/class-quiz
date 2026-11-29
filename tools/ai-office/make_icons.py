# 나의 AI Office 앱 아이콘을 public/icons/에 만들어요.
# 16x16 점으로 헤드셋 낀 픽셀 직원을 그린 뒤 크게 키워요.
# 실행: python3 tools/ai-office/make_icons.py  (그다음 npm run publish-site)
from pathlib import Path
from PIL import Image

OUT = Path(__file__).resolve().parent / "public" / "icons"

PIXELS = [
    "................",
    "................",
    ".....HHHHHH.....",
    "....HHHHHHHH....",
    "...KHHHHHHHHK...",
    "...KHSSSSSSHK...",
    "...KSSESSESSK...",
    "....SSSSSSSS....",
    "....SSSPPSSS..y.",
    ".....SSSSSS..yYy",
    "....TTTTTTTT..y.",
    "...STTTAATTTS...",
    "...STTTTTTTTS...",
    "....TTTTTTTT....",
    ".....LL..LL.....",
    "................",
]
COLORS = {
    ".": (255, 230, 242), "H": (66, 40, 58), "K": (255, 95, 168), "S": (255, 220, 196),
    "E": (74, 43, 60), "P": (255, 143, 192), "T": (255, 143, 192), "A": (255, 243, 176),
    "L": (74, 43, 60), "y": (255, 243, 176), "Y": (255, 214, 90),
}

def draw(size: int, pad: float) -> Image.Image:
    img = Image.new("RGB", (size, size), COLORS["."])
    inner = int(size * (1 - 2 * pad))
    cell = inner // 16
    off = (size - cell * 16) // 2
    for y, row in enumerate(PIXELS):
        for x, ch in enumerate(row):
            if ch == ".":
                continue
            for dy in range(cell):
                for dx in range(cell):
                    img.putpixel((off + x * cell + dx, off + y * cell + dy), COLORS[ch])
    return img

OUT.mkdir(parents=True, exist_ok=True)
for size in (180, 192, 512):
    draw(size, 0.08).save(OUT / f"icon-{size}.png")
print("아이콘 저장:", OUT)
