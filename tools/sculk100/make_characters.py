# '스컬크 100일 생존 로그' 기록자 캐릭터 그림을 만들어요.
# source/characters.webp 한 장에 5명이 카드 안에 그려져 있어요. 한 명씩 잘라서
# 카드 바탕(파란색)을 투명하게 지우고 sculk100/img/char-1.webp ~ char-5.webp로 저장해요.
# source/background.webp는 크기를 줄여 sculk100/img/bg.webp로 저장해요.
# 실행: python3 tools/sculk100/make_characters.py
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[1] / "sculk100" / "img"

# 카드 안쪽 영역 (왼쪽, 위, 오른쪽, 아래). 테두리 빛이 안 들어오게 조금 안쪽으로 잡았어요.
CARDS = [(40, 256, 332, 768), (375, 256, 660, 768), (702, 256, 984, 768), (1026, 256, 1308, 768), (1350, 256, 1634, 768)]
TOL = 22  # 카드 바탕색과 이만큼 가까우면 바탕으로 봐요 (크면 남색 바지까지 지워져요)


def cut(img, box):
    a = np.asarray(img.crop(box).convert("RGB")).astype(int)
    h, w, _ = a.shape
    # 가장자리 픽셀의 평균을 바탕색 기준으로 삼되, 위아래 그라데이션을 따라가도록 줄마다 따로 구해요
    # (맨 가장자리는 깎인 모서리의 테두리 빛이 섞여서, 조금 안쪽 픽셀의 중간값을 써요)
    ref = np.array([np.median(np.concatenate([a[y, 8:22], a[y, -22:-8]]), axis=0) for y in range(h)])
    near = np.sqrt(((a - ref[:, None, :]) ** 2).sum(axis=2)) < TOL
    # 네 모서리에 들어온 카드 테두리 빛(밝은 청록)도 바탕으로 봐요
    glow = (a[:, :, 1] > 110) & (a[:, :, 2] > 140) & (a[:, :, 0] < 150)
    corner = np.zeros((h, w), bool)
    corner[:30, :30] = corner[:30, -30:] = corner[-30:, :30] = corner[-30:, -30:] = True
    near |= glow & corner
    bg = np.zeros((h, w), bool)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if near[y, x]:
                bg[y, x] = True; q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if near[y, x] and not bg[y, x]:
                bg[y, x] = True; q.append((y, x))
    while q:  # 가장자리에서 이어진 바탕만 지워요 (옷 속 파란색은 남아요)
        y, x = q.popleft()
        for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
            if 0 <= ny < h and 0 <= nx < w and near[ny, nx] and not bg[ny, nx]:
                bg[ny, nx] = True; q.append((ny, nx))
    alpha = Image.fromarray(np.where(bg, 0, 255).astype("uint8"))
    alpha = alpha.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.8))
    out = img.crop(box).convert("RGBA")
    out.putalpha(alpha)
    return out.crop(out.getbbox())


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    src = Image.open(HERE / "source" / "characters.webp")
    for i, box in enumerate(CARDS, 1):
        c = cut(src, box)
        c.save(OUT / f"char-{i}.webp", quality=88, method=6)
        print(f"char-{i}.webp", c.size)
    bg = Image.open(HERE / "source" / "background.webp").convert("RGB")
    bg.resize((1280, round(1280 * bg.height / bg.width)), Image.LANCZOS).save(OUT / "bg.webp", quality=80, method=6)


if __name__ == "__main__":
    main()
