// 이야기 탐정단: 놀이 순서와 저장. 화면은 그리지 않아요. 저장은 이 기기에만, 이름은 받지 않아요.
(function (root) {
  "use strict";
  const KEY = "story-detective.save.v1", CS = root.CASES.cases, R = root.Rules;
  const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {}), list = (v) => (Array.isArray(v) ? v : []);
  const fresh = () => ({ done: [], marks: [], now: {}, intro: false, guide: false, mute: false, teacher: { openAll: false, help: "normal" } });
  // 사건 하나의 진행. step: ask 물음, lead 물어볼 친구 찾기, end 마지막 장
  const begin = () => ({ step: "ask", round: 0, ok: [], leadOk: false, blanks: 0 });
  let data = fresh(), ok = true;
  function state(c, v) { // 저장된 진행 가운데 앞뒤가 맞는 것만 써요
    const s = begin(), n = c.rounds.length, all = c.rounds.flatMap((r) => r.claims.map((k) => k.id)); v = obj(v);
    s.ok = all.filter((id) => list(v.ok).includes(id)); s.round = Number.isInteger(v.round) && v.round >= 0 && v.round < n ? v.round : 0; s.step = ["ask", "lead", "end"].includes(v.step) ? v.step : "ask"; s.blanks = Number.isInteger(v.blanks) && v.blanks >= 0 && v.blanks < 3 ? v.blanks : 0; s.leadOk = v.leadOk === true;
    const found = (i) => s.ok.includes(c.rounds[i].claims.find((k) => k.kind === "false").id);
    for (let i = 0; i < s.round; i++) if (!found(i)) return begin();
    if (s.step === "end" && !c.rounds.every((r, i) => found(i))) return begin(); if (s.step === "lead" && (s.round === 0 || !c.rounds[s.round].lead)) return begin(); return s;
  }
  function clean(d) {
    const f = fresh(), t = obj(d.teacher), ids = CS.map((c) => c.id); f.done = ids.filter((x) => list(d.done).includes(x)); f.marks = f.done.filter((x) => list(d.marks).includes(x)); CS.forEach((c) => { if (obj(d.now)[c.id]) f.now[c.id] = state(c, d.now[c.id]); });
    f.intro = d.intro === true; f.guide = d.guide === true; f.mute = d.mute === true; f.teacher = { openAll: t.openAll === true, help: ["normal", "early", "off"].includes(t.help) ? t.help : "normal" }; return f;
  }
  try { data = clean(obj(JSON.parse(root.localStorage.getItem(KEY) || "null"))); root.localStorage.setItem(KEY + ".try", "1"); root.localStorage.removeItem(KEY + ".try"); } catch (e) { ok = false; }
  function write() { try { root.localStorage.setItem(KEY, JSON.stringify(data)); ok = true; } catch (e) { ok = false; } } // 저장이 막혀도 놀이는 돼요
  const Save = {
    get data() { return data; }, get ok() { return ok; }, write, isDone: (id) => data.done.includes(id), hasMark: (id) => data.marks.includes(id),
    open(i) { return i === 0 || data.teacher.openAll || data.done.includes(CS[i].id) || data.done.includes(CS[i - 1].id); }, all: () => data.done.length === CS.length,
    reset() { const { teacher, mute } = data; data = fresh(); data.teacher = teacher; data.mute = mute; write(); }, // 선생님 설정과 소리는 남겨요
  };

  // 사건 하나를 노는 동안의 상태. 들고 있는 문장(held), 고른 말(sel), 든 도장(seal)은 저장하지 않아요
  class Play {
    constructor(i, again) { this.i = i; this.c = CS[i]; if (again) delete data.now[this.c.id]; this.s = data.now[this.c.id] = data.now[this.c.id] || begin(); this.slots = R.slots(this.c); this.enter(); }
    enter() { this.held = []; this.sel = null; this.seal = null; this.miss = 0; this.help = data.teacher.help === "early" ? 1 : 0; this.para = 1; this.who = this.people[0]; this.last = null; }
    get r() { return this.c.rounds[this.s.round]; }
    get people() { return [...new Set(this.r.claims.map((k) => k.by))]; }
    get bad() { return this.r.claims.find((k) => k.kind === "false"); } // 글과 다른 말
    get found() { return this.s.ok.includes(this.bad.id); }
    get stamps() { return R.stamps(this.c, this.s.round); }
    get notes() { return this.c.rounds.flatMap((r) => r.claims).filter((k) => k.after && this.s.ok.includes(k.id)); } // 새로 알게 된 말
    get full() { return this.c.rounds.every((r) => r.claims.every((k) => this.s.ok.includes(k.id))); }
    claim(id) { return this.r.claims.find((k) => k.id === id); }
    keep() { data.now[this.c.id] = this.s; write(); }
    // 문장을 눌렀을 때: 들거나 내려놓아요. 말풍선을 먼저 골라 뒀으면 바로 붙여요
    pick(id) {
      if (this.s.step === "lead") return this.ask(id); this.seal = null; this.last = null;
      if (this.held.includes(id)) { this.held = this.held.filter((x) => x !== id); return { type: "drop" }; }
      this.held = this.held.length < this.slots ? [...this.held, id] : this.slots === 1 ? [id] : [this.held[1], id]; return this.sel ? this.put(this.sel) : { type: "hold" };
    }
    take(kind) { this.last = null; if (this.sel) { this.seal = kind; return this.put(this.sel); } this.seal = this.seal === kind ? null : kind; return { type: this.seal ? "hold" : "drop" }; }
    // 말풍선을 눌렀을 때: 든 것이 있으면 붙이고, 없으면 그 말을 골라 둬요
    tap(id) { this.last = null; if (this.s.ok.includes(id)) { this.sel = null; return { type: "already" }; } if (this.seal || this.held.length) return this.put(id); this.sel = this.sel === id ? null : id; return { type: this.sel ? "sel" : "drop" }; }
    put(id, sentence) { // sentence는 끌어다 놓은 문장
      if (sentence && !this.held.includes(sentence)) this.held = this.slots === 1 ? [sentence] : [...this.held, sentence].slice(-2);
      if (this.s.ok.includes(id)) { this.sel = null; return { type: "already" }; }
      const k = this.claim(id), v = this.seal && !sentence ? R.stamp(this.c, k, this.seal) : R.attach(this.c, k, this.held); this.sel = null; this.seal = null; this.last = v; v.claim = k;
      if (v.type === "fact" || v.type === "found") { this.miss = 0; this.s.ok.push(id); this.held = []; if (v.type === "found") this.help = 0; this.keep(); }
      else if (v.type === "half") { this.held = [v.keep]; this.sel = id; this.miss = 0; }
      else { this.miss++; v.wave = this.miss % 3 === 0; } return v;
    }
    hint() { const top = this.s.step === "lead" ? 2 : 3; this.last = null; this.help = Math.min(top, this.help + 1); if (this.s.step === "ask" && this.help === 2) { this.who = this.bad.by; } this.miss = 0; return this.help; }
    // 도움 3단계에서 남기는 문장들. 아직이면 null
    get left() { if (this.s.step === "lead") return this.help >= 2 && !this.s.leadOk ? [...this.r.lead.answer, ...Object.keys(this.r.lead.near)] : null; return this.help >= 3 && !this.found ? this.r.help[2] : null; }
    ask(id) { const v = R.lead(this.c, this.r.lead, id); this.last = v; this.held = [id]; if (v.type === "found") { this.s.leadOk = true; this.help = 0; this.keep(); } else { this.miss++; v.wave = this.miss % 3 === 0; } return v; }
    // '다음'을 눌렀을 때
    next() { const s = this.s; if (s.step === "ask") { if (!this.found) return; if (s.round + 1 < this.c.rounds.length) { s.round++; s.step = this.r.lead ? "lead" : "ask"; s.leadOk = false; } else { s.step = "end"; s.blanks = 0; } } else if (s.step === "lead") { if (!s.leadOk) return; s.step = "ask"; } this.enter(); this.keep(); }
    // 마지막 장에 카드를 놓았을 때
    card(text) { const b = this.c.ending.blanks[this.s.blanks]; if (text === b.answer) { this.s.blanks++; if (this.s.blanks === 3) this.finish(); else this.keep(); return { ok: true, end: this.s.blanks === 3 }; } return { ok: false, say: b.wrong.find((x) => x[0] === text)[1] }; }
    finish() { const id = this.c.id; if (!data.done.includes(id)) data.done.push(id); if (this.full && !data.marks.includes(id)) data.marks.push(id); delete data.now[id]; write(); }
  }
  // 카드 순서는 사건과 빈칸마다 정해져 있어요(맞는 카드가 늘 같은 자리에 오지 않게)
  const cards = (c, n) => { const b = c.ending.blanks[n], l = [b.answer, ...b.wrong.map((x) => x[0])], k = (CS.indexOf(c) * 2 + n + 1) % 3; return [...l.slice(k), ...l.slice(0, k)]; };
  root.Save = Save; root.Play = Play; root.Cards = cards;
})(typeof window !== "undefined" ? window : globalThis);
