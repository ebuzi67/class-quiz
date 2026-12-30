#!/usr/bin/env python3
"""이야기 탐정단 사건 검사.
사람이 적어 둔 답(story-detective/js/cases.js)과, 문장 뜻을 규칙으로 옮겨 일어날 수 있는 모든 경우를 세어 본 답을 견준다.
  python3 -I tools/story-detective/check_cases.py            검사
  python3 -I tools/story-detective/check_cases.py --planted  일부러 넣은 잘못을 찾아내는지 검사
문장이나 말의 뜻이 바뀌면 아래 MODEL도 함께 고쳐야 한다(글이 바뀌면 지문이 달라져 검사가 멈춘다)."""
import json, sys, copy, itertools, hashlib, os
HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, "../../story-detective/js/cases.js")

def worlds(vars_, rule):
    keys = list(vars_)
    return [w for v in itertools.product(*vars_.values()) if rule(w := dict(zip(keys, v)))]

L4 = ["부엌", "안방", "마당", "마루"]
def m1():
    V = dict(bear=L4, fox=L4, racc=L4, sq=["마당","마루"], gran=["안방","마당"], soup=[0,1], comb=[0,1], maker=["다람쥐","곰"], put=[0,1],
             mover=["bear","fox","racc","sq","gran"], dest=["마루","부엌","안방"], left=[0,1], motive=["젖","먹","시"], when=["비 전","비 올 때","비 뒤"])
    rule = lambda w: (w["when"] != "비 올 때" or w[w["mover"]] == "마당") and not (w["motive"] == "먹" and w["left"])   # 비 올 때 접시를 옮기려면 마당에 있어야 함
    S = dict(t1=None, t4=lambda w: w["put"] and w["when"]!="비 전", t8=lambda w: w["when"]!="비 뒤",
             t2=lambda w: w["maker"]=="다람쥐", t3=lambda w: w["put"], t5=lambda w: w["bear"]=="부엌" and w["soup"],
             t6=lambda w: w["fox"]=="안방" and w["gran"]=="안방" and w["comb"],
             t7=lambda w: w["racc"]=="마당" and all(w[x]!="마당" for x in ("bear","fox","sq","gran")),
             t9=lambda w: w["dest"]=="마루", t10=lambda w: w["left"])
    C = dict(a1=lambda w: w["bear"]=="부엌", a2=lambda w: w["soup"], a3=lambda w: w["fox"]=="안방", a4=lambda w: w["comb"],
             a5=lambda w: w["maker"]=="다람쥐", a6=lambda w: w["racc"]=="안방")
    A = dict(a6=lambda w: w["racc"]=="마당" and w["mover"]=="racc" and w["motive"]=="젖")
    E = [("motive","젖"),("mover","racc"),("dest","마루")]
    return V, rule, S, C, A, E
def m2():
    V = dict(sleep=[0,1], promise=[0,1], hat=[0,1], mail=[0,1], otter=["바다","등대","집"], duck=["빵집","등대"], gull=["전","뒤","안감"],
             found=[0,1], safe=[0,1], ringer=["거북","수달","오리","갈매기"], motive=["배","모자","거북"], result=["무사","길 잃음","부딪힘"])
    def rule(w):   # 종을 치려면 그때 등대 안에 깨어 있어야 함
        at = {"거북": not w["sleep"], "수달": w["otter"]=="등대", "오리": w["duck"]=="등대", "갈매기": w["gull"]=="뒤"}
        return at[w["ringer"]] and (not w["safe"] or w["result"]=="무사") and not (w["mail"] and w["gull"]=="안감")
    S = dict(b1=None, b6=None, b7=None, b2=lambda w: w["promise"], b3=lambda w: w["hat"], b4=lambda w: w["sleep"], b5=lambda w: w["mail"],
             b8=lambda w: w["otter"]=="바다", b9=lambda w: w["duck"]=="빵집", b10=lambda w: w["otter"]=="바다" and w["safe"],
             b11=lambda w: w["gull"]=="뒤", b12=lambda w: w["found"])
    C = dict(c1=lambda w: w["sleep"], c2=lambda w: w["promise"], c3=lambda w: w["otter"]=="바다", c4=None, c5=lambda w: w["duck"]=="빵집",
             c6=lambda w: w["otter"]=="등대", c7=lambda w: w["mail"], c8=lambda w: w["gull"]=="전", c9=None, c10=lambda w: w["found"])
    A = dict(c6=lambda w: True, c8=lambda w: w["ringer"]=="갈매기" and w["motive"]=="배")
    E = [("motive","배"),("ringer","갈매기"),("result","무사")]
    return V, rule, S, C, A, E
def m3():
    V = dict(goatput=[0,1], stop=[6,7,8,9], y6=[0,1], y7=[0,1], y8=[0,1], y9=[0,1], heard=[0,1], sq9=[0,1], glove=[0,1],
             thread=["빨강","초록"], hat=["초록만","빨강 섞임"], source=["목도리","모자","다른 것"], deer=[0,1], dream=[0,1],
             who=["토끼","다람쥐","염소"], motive=["추위","갖","녹"], did=["덮","걸","다시"])
    def rule(w):   # 초록 털실로만 짠 모자에서는 빨간 털실이 나올 수 없음
        return not (w["source"]=="모자" and w["thread"]=="빨강" and w["hat"]=="초록만")
    S = dict(s1=None, s2=lambda w: w["goatput"], s3=lambda w: w["hat"]=="초록만", s4=lambda w: w["stop"]==7, s5=lambda w: w["y8"],
             s6=lambda w: w["heard"], s7=lambda w: w["sq9"], s8=lambda w: w["did"]!="다시", s9=lambda w: w["glove"] and w["thread"]=="빨강",
             s10=lambda w: w["deer"], s11=lambda w: w["did"]=="덮")
    C = dict(d1=lambda w: w["goatput"], d2=lambda w: not any(w["y%d"%h] for h in (6,7,8,9) if h > w["stop"]), d3=lambda w: w["sq9"], d4=None,
             d5=lambda w: w["heard"], d6=lambda w: w["source"]=="모자", d7=lambda w: w["deer"], d8=lambda w: w["dream"])
    A = dict(d2=lambda w: w["y8"], d6=lambda w: w["source"]=="목도리" and w["who"]=="토끼" and w["motive"]=="추위" and w["did"]=="덮")
    E = [("motive","추위"),("who","토끼"),("did","덮")]
    return V, rule, S, C, A, E
MODEL = dict(tteok=m1, bell=m2, scarf=m3)
_cache = {}
def world_of(cid):
    if cid not in _cache:
        V, rule, S, C, A, E = MODEL[cid](); W = worlds(V, rule)
        bits = lambda f: int("0" + "".join("1" if f(w) else "0" for w in W), 2)
        allb = (1 << len(W)) - 1
        _cache[cid] = (len(W), allb, {k: (allb if f is None else bits(f)) for k, f in S.items()},
                       {k: (None if f is None else bits(f)) for k, f in C.items()}, {k: bits(f) for k, f in A.items()}, E,
                       {(k, v): bits(lambda w, k=k, v=v: w[k] == v) for k, _ in E for v in V[k]})
    return _cache[cid]
def fingerprint(d):
    t = "\n".join(x["id"]+x["s"] for c in d["cases"] for x in c["text"]+[k for r in c["rounds"] for k in r["claims"]])
    return hashlib.sha256(t.encode()).hexdigest()[:12]
HARD = ["증언","목격","용의","범인","거짓말","추론","근거","모순","진술","단서"]

def check(d, stats=None):
    bad = []
    say = lambda *a: bad.append(" ".join(map(str, a)))
    for c in d["cases"]:
        n, allb, S, C, A, E, EV = world_of(c["id"]); ids = [t["id"] for t in c["text"]]; p = {t["id"]: t["p"] for t in c["text"]}
        if set(ids) != set(S): say(c["id"], "문장과 규칙이 어긋남")
        full = allb
        for i in ids: full &= S.get(i, allb)
        if not full: say(c["id"], "글끼리 서로 어긋남")
        known = full; pairs = 0
        for r_i, r in enumerate(c["rounds"], 1):
            falses = [k for k in r["claims"] if k["kind"] == "false"]
            if len(falses) != 1: say(c["id"], r_i, "글과 다른 말이 하나가 아님:", len(falses))
            for k in r["claims"]:
                f = C[k["id"]]
                if f is None: real = "opinion"
                elif not known & ~f & allb: real = "fact"
                elif not known & f: real = "false"
                else: real = "absent"
                if real != k["kind"]: say(c["id"], k["id"], "종류가 다름: 적어 둔 것", k["kind"], "/ 세어 본 것", real)
                need = set()
                if f is not None:
                    for size in (1, 2):
                        for combo in itertools.combinations(ids, size):
                            pairs += 1
                            if any(set(m) <= set(combo) for m in need): continue
                            b = allb
                            for i in combo: b &= S[i]
                            if b and (not b & ~f & allb or not b & f): need.add(frozenset(combo))
                hand = {frozenset(e) for e in k["evidence"]}
                if need != hand: say(c["id"], k["id"], "맞댈 문장이 다름: 적어 둔 것", sorted(map(sorted, hand)), "/ 세어 본 것", sorted(map(sorted, need)))
                if k["kind"] == "false":
                    if not k.get("after") or not k.get("caught"): say(k["id"], "들킨 뒤의 말이 없음")
                    if any(len(e) == 2 for e in k["evidence"]):
                        for e in k["evidence"]:
                            for i in e:
                                if i not in k.get("half", {}): say(k["id"], i, "하나만 맞댔을 때의 말이 없음")
                    h = r["help"]
                    if len(h) != 3: say(c["id"], r_i, "도움이 세 단계가 아님")
                    elif not any(set(e) <= set(h[2]) for e in k["evidence"]): say(c["id"], r_i, "마지막 도움에 맞는 문장이 없음")
                    elif len(h[2]) != max(len(e) for e in k["evidence"]) + 1: say(c["id"], r_i, "마지막 도움의 문장 수가 다름")
                    elif len({p.get(i) for i in h[2]}) > 2: say(c["id"], r_i, "마지막 도움이 세 문단에 흩어짐")
                if len(k["s"]) > 26: say(k["id"], "말이 너무 김", len(k["s"]))
            # 다른 인물 말끼리만 견주어서는 어느 말이 다른지 하나로 정할 수 없어야 함(글을 읽어야 풀림)
            facts = [k for k in r["claims"] if C[k["id"]] is not None]
            could = 0
            for k in facts:
                b = allb & ~C[k["id"]]
                for o in facts:
                    if o is not k: b &= C[o["id"]]
                could += bool(b)
            if could < 2: say(c["id"], r_i, "글을 읽지 않아도 답이 하나로 정해짐")
            if stats is not None: stats.append((c["title"], r_i, len(ids)*len(r["claims"]), could, len(facts)))
            for k in falses: known &= A.get(k["id"], allb)
        if not known: say(c["id"], "들킨 뒤의 말이 글과 어긋남")
        for (key, val), b in zip(E, c["ending"]["blanks"]):
            left = [v for (kk, v), bits in EV.items() if kk == key and bits & known]
            if left != [val]: say(c["id"], b["label"], "마지막 장 답이 하나가 아님", left)
            if len(b["wrong"]) != 2 or any(len(x) != 2 or not x[1] for x in b["wrong"]): say(c["id"], b["label"], "틀린 카드나 까닭이 모자람")
            for x in b["wrong"]:
                if "말은 없어요" in x[1] or "말에도 없어요" in x[1]: say(c["id"], b["label"], "글에 없다는 까닭만으로 틀렸다고 함:", x[0])
        for r_i, r in enumerate(c["rounds"], 1):
            L = r.get("lead")
            if r_i > 1 and not L: say(c["id"], r_i, "누구에게 물어볼지 찾는 물음이 없음")
            if L and (not L["found"] or not L["answer"] or not set(L["answer"]) | set(L["near"]) <= set(ids) or set(L["answer"]) & set(L["near"])): say(c["id"], r_i, "찾는 물음의 문장이 잘못됨")
        if len(c["words"]) > 6: say(c["id"], "낱말이 너무 많음")
        for q in (1, 2, 3):
            if len([w for w in c["words"] if w["p"] == q]) not in (1, 2, 3): say(c["id"], q, "문단에 낱말 풀이가 없거나 너무 많음")
        for w in c["words"]:
            if not any(w["w"] in t["s"] for t in c["text"] if t["p"] == w["p"]): say(c["id"], w["w"], "그 문단에 없는 낱말")
            if len(w["m"]) > 24: say(c["id"], w["w"], "풀이가 너무 김")
        for t in c["text"]:
            if len(t["s"]) > 36: say(t["id"], "문장이 너무 김", len(t["s"]))
        cnt = [sum(t["p"] == q for t in c["text"]) for q in (1, 2, 3)]
        if max(cnt) > 5 or min(cnt) < 3: say(c["id"], "문단 길이", cnt)
        shown = json.dumps([c["text"], c["rounds"], c["ending"]], ensure_ascii=False)
        for h in HARD:
            if h in shown: say(c["id"], "어려운 말이나 쓰지 않기로 한 말:", h)
        if stats is not None: stats.append((c["title"], "경우의 수", n, "살펴본 맞대기", pairs))
    return bad

def planted(d):
    def cl(x, i): return next(k for c in x["cases"] for r in c["rounds"] for k in r["claims"] if k["id"] == i)
    P = {
     "글과 다른 말을 맞는 말로 적음": lambda x: cl(x,"a6").update(kind="fact"),
     "맞댈 문장을 잘못 적음": lambda x: cl(x,"a6").update(evidence=[["t6"]]),
     "두 문장이 필요한데 하나만 적음": lambda x: cl(x,"d2").update(evidence=[["s5"]]),
     "맞는 문장 하나를 빠뜨림": lambda x: cl(x,"c6").update(evidence=[["b8"]]),
     "생각을 사실로 적음": lambda x: cl(x,"c4").update(kind="fact", evidence=[["b7"]]),
     "글에 없는 말을 사실로 적음": lambda x: cl(x,"d8").update(kind="fact", evidence=[["s7"]]),
     "글과 다른 말이 두 개": lambda x: cl(x,"a3").update(kind="false", after="x", caught="x"),
     "마지막 도움에 정답이 없음": lambda x: x["cases"][0]["rounds"][0]["help"].__setitem__(2, ["t5","t6"]),
     "하나만 맞댔을 때의 말이 빠짐": lambda x: cl(x,"d6").pop("half"),
     "들킨 뒤의 말이 빠짐": lambda x: cl(x,"c8").pop("after"),
     "틀린 카드의 까닭이 빠짐": lambda x: x["cases"][1]["ending"]["blanks"][0]["wrong"].pop(),
     "문장이 너무 김": lambda x: x["cases"][2]["text"][0].update(s="가"*40),
     "문장 하나를 지움": lambda x: x["cases"][0]["text"].pop(6),
     "쓰지 않기로 한 말": lambda x: cl(x,"a6").update(caught="너구리가 범인이에요!"),
    }
    P.update({
     "글에 없다는 까닭만으로 틀린 카드": lambda x: x["cases"][0]["ending"]["blanks"][0]["wrong"][1].__setitem__(1, "그런 말은 글에도 인물의 말에도 없어요."),
     "토끼 모자에 빨간 털실이 섞임(증거가 약해짐)": lambda x: cl(x,"d6").update(evidence=[["s9"]]),
     "찾는 물음의 답이 없는 문장": lambda x: x["cases"][1]["rounds"][1]["lead"].update(answer=["b99"]),
     "글에 없는 낱말 풀이": lambda x: x["cases"][2]["words"][0].update(w="바다"),
    })
    miss = 0
    for name, f in P.items():
        x = copy.deepcopy(d); f(x); b = check(x); miss += not b
        print(("찾음  " if b else "못 찾음"), name, "→", b[0] if b else "")
    print(f"일부러 넣은 잘못 {len(P)}가지 가운데 {len(P)-miss}가지를 찾음"); return miss
SEEN = "f949bc78a349"
if __name__ == "__main__":
    t = open(DATA, encoding="utf8").read(); d = json.loads(t[t.index("window.CASES = ") + 15:].rstrip().rstrip(";"))
    if "--planted" in sys.argv: sys.exit(planted(d))
    st = []; b = check(d, st)
    if fingerprint(d) != SEEN: b.append(f"글이 바뀜: 규칙(MODEL)을 다시 읽어 보고 SEEN을 {fingerprint(d)} 로 고치기")
    for s in st: print(*s)
    print("문제", len(b)); [print(" -", x) for x in b]; sys.exit(bool(b))
