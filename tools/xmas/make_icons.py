# 우리 반 눈꽃마을 앱 아이콘을 public/icons/에 만들어요.
# 실행: python3 tools/xmas/make_icons.py  (그다음 npm run publish-site)
# 밤하늘 위에 눈 덮인 전나무 트리, 금색 별, 아래에 빨간 선물 상자
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent / "public" / "icons"
S = 1024  # 크게 그린 뒤 줄여서 매끈하게


def draw():
    im = Image.new("RGB", (S, S), (27, 35, 66))
    d = ImageDraw.Draw(im)
    # 밤하늘 그라데이션
    for y in range(S):
        k = y / S
        d.line([(0, y), (S, y)], fill=(int(18 + 25 * k), int(24 + 26 * k), int(49 + 47 * k)))
    # 별빛
    for x, y, r in [(140, 160, 7), (300, 90, 5), (860, 140, 8), (760, 260, 5), (180, 380, 5), (900, 420, 6), (520, 70, 4)]:
        d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 244, 214))
    # 눈 언덕
    d.ellipse([-200, 760, 1224, 1300], fill=(232, 233, 243))
    cx = 512
    # 트리 4단 (위로 갈수록 좁게) + 단마다 눈 모자
    tiers = [(350, 330, 690), (290, 300, 560), (225, 270, 440), (160, 240, 330)]
    for i, (half, h, base) in enumerate(tiers):
        col = (30, 74, 64) if i % 2 == 0 else (36, 88, 74)
        d.polygon([(cx - half, base), (cx + half, base), (cx, base - h)], fill=col)
        sh = half * 0.42
        d.polygon([(cx - sh, base - h * 0.58), (cx + sh, base - h * 0.58), (cx, base - h)], fill=(243, 244, 250))
    # 줄기
    d.rectangle([cx - 40, 690, cx + 40, 790], fill=(107, 65, 41))
    # 장식 전구
    for x, y, c in [(420, 600, (255, 90, 78)), (600, 560, (255, 211, 92)), (470, 470, (111, 224, 138)), (580, 400, (92, 200, 255)), (450, 650, (255, 211, 92)), (650, 650, (255, 138, 216)), (520, 330, (255, 90, 78))]:
        d.ellipse([x - 16, y - 16, x + 16, y + 16], fill=c)
    # 금색 별
    import math
    pts = []
    for k in range(10):
        r = 78 if k % 2 == 0 else 34
        a = -math.pi / 2 + k * math.pi / 5
        pts.append((cx + math.cos(a) * r, 120 + math.sin(a) * r))
    d.polygon(pts, fill=(242, 210, 122))
    # 선물 상자 (빨강 + 금빛 리본)
    for (x, w, c, rb) in [(250, 190, (214, 59, 51), (242, 210, 122)), (600, 170, (46, 107, 69), (251, 246, 236))]:
        y = 760
        d.rounded_rectangle([x, y, x + w, y + w * 0.82], radius=14, fill=c)
        d.rectangle([x + w / 2 - 16, y, x + w / 2 + 16, y + w * 0.82], fill=rb)
        d.rectangle([x, y + w * 0.3, x + w, y + w * 0.3 + 26], fill=rb)
        d.ellipse([x + w / 2 - 60, y - 44, x + w / 2 - 4, y + 8], outline=rb, width=18)
        d.ellipse([x + w / 2 + 4, y - 44, x + w / 2 + 60, y + 8], outline=rb, width=18)
    return im


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    im = draw()
    for size in (512, 192, 180):
        im.resize((size, size), Image.LANCZOS).save(OUT / f"icon-{size}.png")
    print("아이콘을 만들었어요:", OUT)


if __name__ == "__main__":
    main()
