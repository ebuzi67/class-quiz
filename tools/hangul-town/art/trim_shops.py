"""가게 그림 네 장을 다듬는다: 차양 위 벽과 양옆 벽을 걷어 내고, 나무 간판을 차양 꼭대기에 얹는다. 새로 그리지 않고 있는 그림을 오려 옮긴다.
사용법: python3 tools/hangul-town/art/trim_shops.py <다듬기 전 가게 webp 폴더> [넣을 폴더]
build_art.py로 가게를 다시 만들면 그 결과(벽이 있는 그림)를 한 번만 다듬어요. 좌표는 원래 그림 크기(약 600px) 기준."""
import sys, os, numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
SRC = sys.argv[1]; OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../hangul-town/img/shops")
# top 차양 윗선, sign 간판 네모(x0 y0 x1 y1), jl jr 남길 왼쪽 오른쪽 기둥의 바깥선, objl objr 벽 앞에 놓인 물건의 윗선, floor 바닥이 시작되는 높이
P = {
  "veg": dict(top=92, sign=(150, 24, 482, 83), jl=118, jr=519, objl=[(0, 470), (40, 452), (48, 420), (60, 403), (100, 403), (107, 420), (125, 414)], objr=[(470, 372), (530, 366), (560, 366), (590, 380), (620, 400)], floor=535),
  "snack": dict(top=94, sign=(121, 24, 461, 85), jl=88, jr=500, low=(434, 518), cut=(521, 439, 579, 477), objl=[(0, 517), (100, 517)], objr=[(495, 384), (508, 382), (518, 384), (519, 398), (536, 398), (537, 517), (579, 517)], floor=540, step=[(13, 538), (39, 519), (88, 519), (88, 558), (13, 558)]),
  "paper": dict(top=94, sign=(120, 24, 460, 85), jl=88, jr=499, objl=[(0, 517), (100, 517)], objr=[(495, 374), (526, 376), (530, 400), (541, 505), (543, 517), (579, 517)], floor=540, step=[(13, 538), (39, 519), (88, 519), (88, 558), (13, 558)]),
  "flower": dict(top=93, sign=(147, 24, 488, 84), jl=113, jr=528, objl=[(0, 345), (30, 335), (70, 330), (78, 315), (110, 315), (125, 330)], objr=[(530, 312), (560, 312), (620, 335)], floor=530, step=[(146, 506), (276, 506), (264, 556), (146, 556)], sand=1),
}
SKY = 40  # 간판이 차양 위로 올라가는 높이
def follow(lum, y0, y1, x, r=6):
    """기둥의 검은 바깥선을 줄마다 찾아 따라간다 (손으로 그은 선이라 조금씩 흔들려요)"""
    w = lum[y0:y1, x - r:x + r + 1] + np.abs(np.arange(-r, r + 1)) * 3.0
    return np.interp(np.arange(lum.shape[0]), np.arange(y0, y1), nd.gaussian_filter1d(nd.median_filter((x - r + w.argmin(1)).astype(float), 15), 3))
for name, p in P.items():
    im = Image.open(f"{SRC}/{name}.webp").convert("RGBA"); a = np.asarray(im).astype(np.float32); H, W = a.shape[:2]
    rgb, al = a[..., :3].copy(), a[..., 3] / 255; lum = rgb.mean(2); yy, xx = np.mgrid[:H, :W]
    plank = im.crop(p["sign"])
    # 그림 속에 뚫린 작은 구멍은 어두운 나무색으로 메운다
    lab, n = nd.label(al < .5); edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])))
    for i in range(1, n + 1):
        m = lab == i
        if i not in edge and name == "veg" and m.sum() < 400: m = nd.binary_dilation(m, iterations=1); rgb[m] = (112, 78, 46); al[m] = 1
    # 차양 아랫단: 세로줄마다 마지막 먹선(물결 모양)을 찾는다
    band = lum[186:211] < 128; ya = np.where(band.any(0), 210 - band[::-1].argmax(0), 186).astype(float); ya = nd.median_filter(ya, 9)
    jl, jr = follow(lum, 215, 330, p["jl"]), follow(lum, 215, 330, p["jr"])
    if "low" in p: jr = np.where(np.arange(H) > p["low"][0], p["low"][1], jr)
    left, right = xx < jl[:, None] - 1, xx > jr[:, None] + 1
    wall = (left | right) & (yy > ya[None, :] + 1)
    objl = np.interp(np.arange(W), *zip(*p["objl"])); objr = np.interp(np.arange(W), *zip(*p["objr"]))
    behind = (left & (yy < objl[None, :])) | (right & (yy < objr[None, :]))
    step = Image.new('1', (W, H)); ImageDraw.Draw(step).polygon(p.get('step', [(0, 0)] * 3), fill=1); step = np.asarray(step)  # 돌계단은 그대로 둔다
    hard = wall & behind & ~step
    if 'cut' in p: x0, y0, x1, y1 = p['cut']; hard[y0:y1, x0:x1] = True
    cream = (rgb.min(2) > 168) & (rgb[..., 0] - rgb[..., 2] > 10) & (rgb[..., 0] - rgb[..., 1] < 30) | (rgb.min(2) > 222) | (al < .1)
    lab, n = nd.label((cream & wall & ~step & (yy < p["floor"])) | hard); keep = set(np.unique(lab[hard])) - {0}
    gone = np.isin(lab, list(keep)) | (yy < p["top"] - 1)
    if name == "flower":  # 꽃과 줄기 사이로 보이던 흰 벽
        w = wall & (yy < 500) & (rgb.min(2) > 196) & (rgb[..., 0] >= rgb[..., 2] - 1) & (rgb.max(2) - rgb.min(2) < 50); lab, n = nd.label(w)
        for i in range(1, n + 1):
            m = lab == i; ring = nd.binary_dilation(m, iterations=2) & ~m
            if (rgb[ring][:, 0] - rgb[ring][:, 1]).mean() < 28: gone |= m  # 분홍 꽃잎의 밝은 곳은 남긴다
    if name == "veg":  # 당근 잎 사이로 보이던 벽
        g = nd.binary_dilation((rgb[..., 1] - rgb[..., 0] > 3) & (rgb[..., 1] - rgb[..., 2] > 12), iterations=2); gone |= right & (yy < 398) & (yy > 214) & (yy > ya[None, :] + 1) & ~g
    al = np.where(gone, 0, al)
    # 바닥: 종이 흰색은 지우고 그림자만 남긴다
    out = nd.binary_dilation(al < .1, iterations=2); light = (rgb.min(2) > 150) & (rgb.max(2) - rgb.min(2) < 46)
    if 'sand' in p: light |= (rgb.min(2) > 118) & (rgb[..., 0] - rgb[..., 2] < 80) & (rgb[..., 0] - rgb[..., 2] > 16) & (rgb[..., 0] > rgb[..., 1])
    if 'sand' in p: light &= rgb[..., 0] - rgb[..., 2] > 8  # 양동이의 회색은 건드리지 않는다
    light &= ~step
    lab, n = nd.label((light | (al < .1)) & (yy > p["floor"] - 8)); o = np.isin(lab, list(set(np.unique(lab[(al < .1) & (yy > p["floor"] - 8)])) - {0})) & (al >= .1)
    o = (nd.binary_closing(o, iterations=2) & (lum > 125) & (al >= .1) & ~step & (rgb.max(2) - rgb.min(2) < 80) & (rgb[..., 0] - rgb[..., 2] > (8 if 'sand' in p else -9))) | o
    sh = nd.gaussian_filter(np.where(o, np.clip((236 - lum) / 236 * 1.5, 0, .5), 0), 1.2); al = np.where(o, sh * al, al); rgb[o] = (84, 70, 52)
    # 가장자리: 흰 점을 옆의 먹선 색으로 덮고 살짝 부드럽게
    d = nd.distance_transform_edt(al > .05); dark = nd.minimum_filter(np.where(al > .3, lum, 999), 5)
    rim = (d > 0) & (d < 2.2) & (lum > dark + 40) & ~o & (dark < 170); mn = np.dstack([nd.minimum_filter(np.where(al > .3, rgb[..., c], 255), 3) for c in range(3)]); rgb[rim] = mn[rim]
    soft = nd.gaussian_filter(al, .7); al = np.where(o, al, np.minimum(al, np.clip(soft * 1.7 - .35, 0, 1)))
    lab, n = nd.label(al > .08); sz = nd.sum(al > .08, lab, range(1, n + 1)); al = np.where(np.isin(lab, [i + 1 for i, v in enumerate(sz) if v < 45]) & ~o, 0, al)  # 남은 부스러기
    # 간판을 차양 꼭대기에 얹는다
    K = 1.1; pw, ph = plank.width, plank.height; plank = plank.resize((round(pw * K), round(ph * K)), Image.LANCZOS); pw, ph = plank.size
    body = Image.fromarray(np.dstack([rgb, al * 255]).round().clip(0, 255).astype(np.uint8), "RGBA").crop((0, p["top"] - 1 - SKY - 2, W, H))
    cx = W / 2 if name in ("snack", "paper") else (jl[260] + jr[260]) / 2; aw = np.where(al[p["top"] + 60] > .5)[0]; cx = (aw.min() + aw.max()) / 2
    x0 = round(cx - pw / 2); y0 = 2
    s = Image.new("L", body.size, 0); ImageDraw.Draw(s).rectangle((x0 + 4, y0 + 8, x0 + pw + 3, y0 + ph + 5), fill=120); s = np.asarray(s.filter(ImageFilter.GaussianBlur(3))).astype(np.float32) / 255
    b = np.asarray(body).astype(np.float32).copy(); b[..., :3] *= (1 - s * (b[..., 3] > 0))[..., None]; body = Image.fromarray(b.astype(np.uint8), "RGBA")
    body.alpha_composite(plank, (x0, y0)); bb = body.getchannel("A").point(lambda v: 255 if v > 12 else 0).getbbox(); body = body.crop(bb)
    os.makedirs(OUT, exist_ok=True); body.save(f"{OUT}/{name}.webp", quality=90, method=5)
    print(name, body.size, "간판(가운데 x, 가운데 y, 너비, 높이) %.4f %.4f %.4f %.4f" % ((x0 - bb[0] + pw / 2) / body.width, (y0 - bb[1] + ph / 2) / body.height, pw / body.width, ph / body.height))
