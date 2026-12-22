"""유리창 그림 검사.  python3 tools/sun-window/art/check_art.py [모아 볼 그림을 둘 폴더]
1) 모양이 그대로인 그림 창 조각 9개: 다른 움직임을 하면 그림이 조각 넓이의 15% 넘게 달라지는지
2) 뒤집거나 돌리는 조각: 하늘만 있는 밋밋한 조각이 없는지, 뒤집거나 돌리면 그림이 달라지는지
3) 처음 모양의 그림 조각을 움직여 다시 끼우면 20장 모두 원래 장면과 똑같은지, 일부러 뒤집으면 잡아내는지"""
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scenes import P, scene, cells, move, BACK, OUT
S = 64; USE = {"library": [], "post": ["LR", "UD"], "greenhouse": ["R90", "R180", "R270"], "market": ["LR", "UD", "R90", "R180", "R270"]}
LOOK = {"post-1 C", "post-2 C", "post-3 C", "greenhouse-1 B", "greenhouse-2 B", "market-1 D", "market-2 D", "market-3 D", "market-4 E"}
PIC = {p: scene(p, S) for p in P}; bad = 0
def fail(*a):
    global bad; bad += 1; print("문제:", *a)
def cut(pic, cs):
    m = Image.new("L", pic.size); d = ImageDraw.Draw(m)
    for x, y in cs: d.rectangle((x * S, y * S, x * S + S - 1, y * S + S - 1), fill=255)
    o = Image.new("RGBA", pic.size); o.paste(pic, (0, 0), m); return o.crop(m.getbbox())
def differ(a, b):
    """달라진 곳이 조각 넓이의 몇 %인지(살짝 흐리게 해서 견줘요)"""
    f = lambda i: np.asarray(i.convert("RGB").filter(ImageFilter.GaussianBlur(3))).astype(int); m = np.asarray(a)[..., 3] > 0
    return (np.abs(f(a) - f(b)).max(2)[m] > 28).mean()
same = lambda a, b: a.size == b.size and (np.asarray(a)[..., 3] == np.asarray(b)[..., 3]).all()
found, sheet = set(), []
for pid, q in P.items():
    for k, mv in q["moves"].items():
        a = cut(PIC[pid], cells(q, k)); twins = [m for m in USE[q["place"]["id"]] if mv == "S" and same(a, move(a, m))]
        if twins and not q["clear"]:
            found.add(f"{pid} {k}"); low = min((differ(a, move(a, m)), m) for m in twins); print(f"그림을 봐야 하는 조각 {pid} {k}: 가장 덜 달라지는 움직임 {low[1]} {low[0]:.0%}"); sheet.append((pid, k, a, [(m, move(a, m)) for m in twins]))
            if low[0] < .15: fail(pid, k, "그림 차이가 작아요", low)
        if mv != "S" and not q["clear"]:
            sd = np.asarray(a.convert("L"))[np.asarray(a)[..., 3] > 0].std()
            if sd < 24: fail(pid, k, "그림이 밋밋해요", round(float(sd), 1))
if found != LOOK: fail("그림을 봐야 하는 조각 목록이 달라요", found ^ LOOK)
def rebuild(pid, wrong=None):
    q = P[pid]; out = PIC[pid].convert("RGBA"); d = ImageDraw.Draw(out)
    for k in q["moves"]:
        for x, y in cells(q, k): d.rectangle((x * S, y * S, x * S + S - 1, y * S + S - 1), fill=(255, 0, 255, 255))
    for k, mv in q["moves"].items():
        cs = cells(q, k); start = move(cut(PIC[pid], cs), BACK[mv]); b = move(start, wrong[1] if wrong and wrong[0] == k else mv); out.alpha_composite(b, (min(x for x, _ in cs) * S, min(y for _, y in cs) * S))
    return (np.asarray(out.convert("RGB")) == np.asarray(PIC[pid])).all()
for pid in P:
    if not rebuild(pid): fail(pid, "다시 끼운 그림이 원래 장면과 달라요")
caught = sum(not rebuild(p.split()[0], (p.split()[1], "UD" if p.startswith("post") or p.startswith("market") else "R180")) for p in LOOK); print(f"다시 끼우기 {len(P)}장, 일부러 다르게 끼운 {len(LOOK)}개 가운데 잡아낸 것 {caught}개")
if caught != len(LOOK): fail("다르게 끼운 것을 놓쳤어요")
if len(sys.argv) > 1:
    T = 128; im = Image.new("RGB", (6 * (T * 4 + 20), 0 + 9 * (T + 60)), (233, 230, 214)); y = 10
    for pid, k, a, l in sheet:
        x = 10
        for m, b in [("S", a)] + l: b = b.copy(); b.thumbnail((T * 4, T + 40)); im.paste(b, (x, y), b); ImageDraw.Draw(im).text((x, y - 9), f"{pid} {k} {m}", fill=(42, 39, 51)); x += T * 4 + 20 if b.width > 300 else b.width + 40
        y += T + 60
    im.save(sys.argv[1] + "/그림을_봐야_하는_조각_9개.png")
print("그림의 문제", bad, "개"); sys.exit(bool(bad))
