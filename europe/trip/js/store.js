// 여권 저장: 이 기기에만 남겨요. 이름은 받지 않고 별명만 골라요.
const Store = {
  key: 'europe-trip.save.v1', data: null, ok: true,
  blank: () => ({ v: 1, now: 0, sound: 1, books: [null, null, null, null] }),
  load() {
    let d = null; try { d = JSON.parse(localStorage.getItem(this.key)); } catch (e) { d = null; }
    const b = this.blank(); if (d && typeof d === 'object' && Array.isArray(d.books)) { b.sound = d.sound === 0 ? 0 : 1; b.now = [0, 1, 2, 3].includes(d.now) ? d.now : 0; b.books = [0, 1, 2, 3].map((i) => this.clean(d.books[i])); }
    this.data = b; return b;
  },
  clean(k) {
    if (!k || typeof k !== 'object') return null; const o = { kid: k.kid === 1 ? 1 : 0, nick: Number.isInteger(k.nick) && k.nick >= 0 && k.nick < NICKS.length ? k.nick : 0, at: typeof k.at === 'string' && ORDER.includes(k.at) ? k.at : null, last: null, land: {} };
    if (k.last && ORDER.includes(k.last[0])) o.last = [k.last[0], clamp(k.last[1] | 0, 0, 2)];
    for (const id of ORDER) { const a = k.land && k.land[id]; if (!a || typeof a !== 'object') continue; o.land[id] = { s: [0, 1, 2].map((i) => [0, 1, 2].map((j) => (a.s && a.s[i] && a.s[i][j] ? 1 : 0))), h: [0, 1, 2].map((i) => (a.h && a.h[i] ? 1 : 0)), g: clamp(a.g | 0, 0, 3), q: a.q ? 1 : 0, st: typeof a.st === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(a.st) ? a.st : null }; }
    return o;
  },
  save() { try { localStorage.setItem(this.key, JSON.stringify(this.data)); this.ok = true; } catch (e) { this.ok = false; } },
  book() { return this.data.books[this.data.now]; },
  land(id) { const b = this.book(); return (b.land[id] ||= { s: [[0, 0, 0], [0, 0, 0], [0, 0, 0]], h: [0, 0, 0], g: 0, q: 0, st: null }); },
  count: (L) => L.s.flat().reduce((a, b) => a + b, 0),
  ready: (L) => Store.count(L) === 9 && L.g > 0 && L.q > 0,
  stamps() { const b = this.book(); return b ? ORDER.filter((id) => b.land[id] && b.land[id].st).length : 0; },
  wipe(i) { this.data.books[i] = null; this.save(); },
};
