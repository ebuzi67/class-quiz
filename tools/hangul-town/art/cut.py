"""흰 바탕 그림에서 그림만 오려 투명 PNG로 만든다. (테두리에서 이어진 흰색만 지워 그림 속 흰색은 남긴다)"""
import sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
HOLES = {"pizza": 60, "grandma": 0}
def cut(im, name="", hole_min=None, keep_big=True):
    a = np.asarray(im.convert("RGB")).astype(np.float32)
    mn = a.min(2); sat = a.max(2) - mn
    white = (mn > 236) & (sat < 14)
    lab, n = nd.label(white)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bg = np.isin(lab, list(edge))
    h = HOLES.get(name, 0) if hole_min is None else hole_min
    if h:
        sz = nd.sum(white, lab, range(1, n + 1))
        bg |= np.isin(lab, [i + 1 for i, s in enumerate(sz) if s >= h])
    fg = ~bg
    # 다른 칸 그림 조각 지우기: 가장 큰 덩어리와 가까운 덩어리만 남긴다
    l2, n2 = nd.label(nd.binary_dilation(fg, iterations=2))
    if n2 > 1 and keep_big:
        H, W = fg.shape; sizes = nd.sum(fg, l2, range(1, n2 + 1)); main = int(np.argmax(sizes)) + 1
        for i in range(1, n2 + 1):
            if i == main: continue
            ys, xs = np.where(l2 == i)
            touches = ys.min() == 0 or xs.min() == 0 or ys.max() == H - 1 or xs.max() == W - 1
            if touches or sizes[i - 1] < 40: fg[l2 == i] = False
    d = nd.distance_transform_edt(fg)
    raw = np.clip((250 - mn) / 70.0, 0, 1)
    al = np.where(d >= 2.6, 1.0, np.where(fg, np.maximum(raw, np.clip((d - .6) / 2, 0, 1) * .85), 0))
    al = np.where(d < 1.3, al * .35, al)  # 가장자리에 남는 흰 띠를 줄인다
    A = al[..., None]
    rgb = np.where(A > .02, (a - (1 - A) * 255) / np.maximum(A, .02), a)
    out = np.dstack([np.clip(rgb, 0, 255), al * 255]).round().astype(np.uint8)
    img = Image.fromarray(out, "RGBA")
    ys, xs = np.where(al > .04)
    return img.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
if __name__ == "__main__":
    src, dst = sys.argv[1:3]
    n = src.rsplit("/", 1)[-1].split(".")[0]
    cut(Image.open(src), n).save(dst)
