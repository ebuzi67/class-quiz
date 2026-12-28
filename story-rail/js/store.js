// 이야기 기찻길: 기록 두는 곳. 쓰면 먼저 이 기기에 적고(인터넷이 없어도 돼요), 우리 집과 이어져 있으면 Firebase로 올려요.
//  data    화면이 보는 기록 { guard, kids, books, stamps, draws, stations }
//  pending 아직 못 올린 것 { "books/아이/책": 값 또는 null(지움) }. 다 올라가면 비어요.
(function () {
  "use strict";
  const KEY = "story-rail.save.v1", PARTS = ["guard", "kids", "books", "stamps", "draws", "stations"];
  const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
  const fresh = () => ({ data: {}, pending: {}, me: "", mute: false, home: "", seen: {}, draft: null });
  let S = fresh(), ok = true; const subs = [];
  try { const o = obj(JSON.parse(localStorage.getItem(KEY) || "null")); S = Object.assign(fresh(), o); S.data = obj(S.data); S.pending = obj(S.pending); S.seen = obj(S.seen); } catch (e) { S = fresh(); }
  function write() { try { localStorage.setItem(KEY, JSON.stringify(S)); ok = true; } catch (e) { ok = false; } return ok; }
  const tell = (why) => subs.slice().forEach((f) => f(why));
  const split = (p) => p.split("/");
  function get(p) { let o = S.data; for (const k of split(p)) { if (o == null || typeof o !== "object") return undefined; o = o[k]; } return o; }
  function place(root, p, v) { // 값 넣기, null이면 지우고 빈 묶음도 치워요
    const ks = split(p), way = [root]; let o = root;
    for (const k of ks.slice(0, -1)) { if (v == null && (o[k] == null || typeof o[k] !== "object")) return; o[k] = obj(o[k]); o = o[k]; way.push(o); }
    if (v == null) { delete o[ks.at(-1)]; for (let i = way.length - 1; i > 0 && !Object.keys(way[i]).length; i--) delete way[i - 1][ks[i - 1]]; } else o[ks.at(-1)] = v;
  }
  function set(changes, why) { // { 자리: 값 } 여러 개를 한꺼번에
    for (const [p, raw] of Object.entries(changes)) {
      const v = raw == null ? null : JSON.parse(JSON.stringify(raw)); place(S.data, p, v);
      Object.keys(S.pending).forEach((q) => { if (q === p || q.startsWith(p + "/")) delete S.pending[q]; }); // 더 큰 묶음을 쓰면 그 안의 옛 것은 필요 없어요
      const up = Object.keys(S.pending).find((q) => p.startsWith(q + "/")); if (up) { if (S.pending[up] == null) S.pending[up] = {}; place(S.pending[up], p.slice(up.length + 1), v); } else S.pending[p] = v;
    }
    write(); tell(why || "local"); if (window.Cloud) window.Cloud.push();
  }
  // Firebase에서 온 것이 바탕, 아직 못 올린 것을 그 위에 얹어요. 그림(draws)은 볼 때만 따로 받아서 여기에 없어요.
  function base(cloud) {
    const d = {}, old = obj(S.data.draws); PARTS.forEach((k) => { if (cloud[k] != null) d[k] = JSON.parse(JSON.stringify(cloud[k])); });
    Object.entries(old).forEach(([k, o]) => Object.entries(obj(o)).forEach(([i, v]) => { if (obj(obj(d.books)[k])[i]) place(d, `draws/${k}/${i}`, v); }));
    Object.entries(S.pending).forEach(([p, v]) => place(d, p, v)); if (JSON.stringify(d) === JSON.stringify(S.data)) return;
    S.data = d; if (S.me && !obj(d.kids)[S.me]) S.me = ""; write(); tell("cloud");
  }
  function keepDraw(k, i, v) { place(S.data, `draws/${k}/${i}`, v); write(); tell("draw"); }
  function sent(done) { Object.entries(done).forEach(([p, v]) => { if (JSON.stringify(S.pending[p]) === JSON.stringify(v)) delete S.pending[p]; }); write(); tell("sent"); }
  const id = () => { const a = new Uint8Array(12); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach((_, i) => { a[i] = Math.random() * 256; }); return Date.now().toString(36) + [...a].map((x) => (x % 36).toString(36)).join("").slice(0, 8); };

  // ── 아이 한 명의 기찻길 ──
  const kids = () => Object.entries(obj(S.data.kids)).map(([k, v]) => ({ id: k, ...v })).sort((a, b) => a.at - b.at);
  const kid = (k) => { const v = get("kids/" + (k || S.me)); return v ? { id: k || S.me, ...v } : null; };
  function books(k) { // 다 읽은 책은 다 읽은 날 차례, 읽는 중인 책은 맨 뒤
    k = k || S.me; const b = obj(get("books/" + k)), s = obj(get("stamps/" + k));
    return Object.entries(b).map(([i, v]) => ({ id: i, ...v, cards: obj(v.cards), stamp: s[i] && s[i].mark ? s[i] : null, ask: (s[i] && s[i].ask) || "", coloured: !!(v.done && ((s[i] && s[i].mark) || auto())) })).sort((x, y) => (x.done || 9e15 + x.at) - (y.done || 9e15 + y.at) || (x.id < y.id ? -1 : 1));
  }
  const auto = () => obj(S.data.guard).auto === true;
  const stations = (k) => obj(get("stations/" + (k || S.me)));
  function waiting() { const out = []; if (auto()) return out; kids().forEach((k) => books(k.id).forEach((b) => { const s = obj(get(`stamps/${k.id}/${b.id}`)); if (b.done && !s.mark && (!s.ask || b.more)) out.push({ kid: k, book: b }); })); return out.sort((a, b) => a.book.done - b.book.done); }
  function dropKid(k) { const c = {}; ["kids", "books", "stamps", "draws", "stations"].forEach((p) => { if (get(`${p}/${k}`) !== undefined) c[`${p}/${k}`] = null; }); if (S.me === k) S.me = ""; set(c, "drop"); }
  function dropBook(k, b) { const c = {}; ["books", "stamps", "draws"].forEach((p) => { if (get(`${p}/${k}/${b}`) !== undefined) c[`${p}/${k}/${b}`] = null; }); set(c, "drop"); }
  function wipe() { const m = S.mute; S = fresh(); S.mute = m; write(); tell("wipe"); }
  const all = () => ({ app: "story-rail", v: 1, at: Date.now(), data: S.data });
  function clean(o) { // 보관 파일 불러오기: 모양이 맞는 것만 받아요
    o = obj(o); if (o.app !== "story-rail") return null; const d = obj(o.data), c = {}, T = (v, n) => typeof v === "string" ? v.slice(0, n) : "", ID = /^[a-z0-9]{6,24}$/, W = window.Words, num = (v) => (Number.isFinite(v) && v > 17e11 && v < 41e11 ? Math.floor(v) : Date.now());
    Object.entries(obj(d.kids)).forEach(([k, v]) => { v = obj(v); if (!ID.test(k) || !T(v.nick, 8)) return;
      c["kids/" + k] = { nick: T(v.nick, 8), band: [1, 2, 3].includes(v.band) ? v.band : 2, who: W.WHO.some((w) => w.id === v.who) ? v.who : W.WHO[0].id, at: num(v.at) };
      Object.entries(obj(obj(d.books)[k])).forEach(([i, b]) => { b = obj(b); if (!ID.test(i) || !T(b.title, 60)) return; const n = { title: T(b.title, 60), kind: b.kind === "fact" ? "fact" : "story", at: num(b.at) }; if (W.FEEL[b.feel]) n.feel = b.feel; if (T(b.mood, 20).trim()) n.mood = T(b.mood, 20).trim(); if (W.THING[b.thing]) n.thing = b.thing; if (W.QUEST[b.q]) n.q = b.q; [["text", 800], ["text2", 800], ["more", 400]].forEach(([p, m]) => { if (T(b[p], m)) n[p] = T(b[p], m); }); if (b.done) n.done = num(b.done);
        Object.entries(obj(b.cards)).forEach(([m, w]) => { if (/^[1-3]$/.test(m) && T(obj(w).text, 200)) { n.cards = n.cards || {}; n.cards[m] = { text: T(w.text, 200), at: num(w.at) }; if (Number.isInteger(w.page) && w.page > 0 && w.page < 10000) n.cards[m].page = w.page; } });
        c[`books/${k}/${i}`] = n; const s = obj(obj(obj(d.stamps)[k])[i]); if (s.at) { const m = { at: num(s.at), word: T(s.word, 200), ask: T(s.ask, 200) }; if (W.MARKS.some((x) => x.id === s.mark)) m.mark = s.mark; c[`stamps/${k}/${i}`] = m; }
        const g = obj(obj(d.draws)[k])[i]; if (typeof g === "string" && g.length <= 60000 && /^[0-9a-z,;:.|-]*$/.test(g)) c[`draws/${k}/${i}`] = g; });
      Object.entries(obj(obj(d.stations)[k])).forEach(([n, s]) => { s = obj(s); if (/^[1-9][0-9]{0,2}$/.test(n) && T(s.name, 12)) { const m = { name: T(s.name, 12), word: T(s.word, 120), at: num(s.at) }; if (ID.test(s.pick)) m.pick = s.pick; c[`stations/${k}/${n}`] = m; } }); });
    return Object.keys(c).length ? c : null;
  }
  // 이 기기에만 있던 기록을 처음 이을 때 모두 올릴 것으로 표시해요
  function pendAll() { const c = {}; ["kids", "books", "stamps", "draws", "stations"].forEach((p) => { if (p === "kids") Object.entries(obj(S.data.kids)).forEach(([k, v]) => { c["kids/" + k] = v; }); else Object.entries(obj(S.data[p])).forEach(([k, o]) => Object.entries(obj(o)).forEach(([i, v]) => { c[`${p}/${k}/${i}`] = v; })); }); if (S.data.guard) c.guard = S.data.guard; S.pending = c; write(); }
  window.Store = { get state() { return S; }, get ok() { return ok; }, get, set, base, sent, keepDraw, on: (f) => { subs.push(f); }, id, kids, kid, books, stations, auto, waiting, dropKid, dropBook, wipe, all, clean, pendAll, write, tell, pick(k) { S.me = k; write(); }, mute(v) { S.mute = v; write(); }, count: () => Object.keys(S.pending).length };
})();
