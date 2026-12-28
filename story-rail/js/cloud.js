// 이야기 기찻길: Firebase와 잇기. 설정이 비어 있으면(firebase-config.js가 null) 아무 일도 하지 않고 이 기기에만 저장해요.
// 들어오는 법: 보호자가 콘솔에서 만든 '우리 집 아이디'와 비밀번호. 그 아이디가 허락 목록 access/{번호}에 있어야 집 기록을 볼 수 있어요.
(function () {
  "use strict";
  const LIVE = ["guard", "kids", "books", "stamps", "stations"], TAIL = "@story-rail.home";
  let cfg = window.STORY_RAIL_FIREBASE || null, auth = null, db = null, home = "", state = "off", net = false, busy = false, again = false, trouble = "", refs = [], asked = {}, uid = "", chooser = null;
  const subs = [], go = (s) => { state = s; subs.slice().forEach((f) => f(s)); }, mail = (id) => (id.includes("@") ? id.trim() : id.trim().toLowerCase() + TAIL);
  const WHY = { "auth/invalid-credential": "아이디나 비밀번호가 달라요. 다시 확인해 주세요.", "auth/wrong-password": "비밀번호가 달라요.", "auth/user-not-found": "없는 아이디예요. 글자를 확인해 주세요.", "auth/invalid-email": "아이디는 영어와 숫자로 써 주세요.", "auth/too-many-requests": "여러 번 틀려서 잠깐 막혔어요. 조금 뒤에 다시 해 주세요.", "auth/network-request-failed": "인터넷이 이어지지 않아요.", "auth/user-disabled": "쓸 수 없게 막아 둔 아이디예요." };
  const why = (e) => WHY[e && e.code] || (e && /INVALID_LOGIN_CREDENTIALS/.test(e.message || "") ? WHY["auth/invalid-credential"] : "이어지지 않았어요. 인터넷을 확인하고 다시 해 주세요.");
  function start() {
    if (!cfg || !window.firebase || state !== "off") return; firebase.initializeApp(cfg); auth = firebase.auth(); db = firebase.database();
    if (cfg.emu) { auth.useEmulator("http://127.0.0.1:9099", { disableWarnings: true }); db.useEmulator("127.0.0.1", 9000); }
    db.ref(".info/connected").on("value", (s) => { net = s.val() === true; go(state); if (net) push(); }); go("check");
    auth.onAuthStateChanged((u) => { stop(); uid = u ? u.uid : ""; if (!u) return go("out"); allowed(); });
  }
  function stop() { refs.forEach((r) => r.off()); refs = []; home = ""; asked = {}; }
  async function allowed() { // 허락 목록에 있는지 보고, 있으면 그 집을 열어요
    const me = uid; if (Store.state.home) enter(Store.state.home, me); // 전에 들어온 집은 인터넷이 없어도 바로 열어 둬요
    try { const v = (await db.ref("access/" + me).get()).val(); if (me !== uid) return; if (!v) { stop(); return go("wait"); } if (v !== home) { stop(); await meet(v, me); } } catch (e) { if (me === uid && !home) { trouble = why(e); go("out"); } }
  }
  async function meet(h, me) { // 이 기기에 먼저 쓴 기록이 있으면 올릴지 물어봐요
    const S = Store.state, mine = Store.kids().length;
    if (S.home !== h && (mine || S.home)) { let up = false; if (!S.home && chooser) up = await chooser(mine); if (me !== uid) return; if (up) { const g = (await db.ref(`homes/${h}/guard`).get()).val(); if (g) delete S.data.guard; Store.pendAll(); } else { S.data = {}; S.pending = {}; S.me = ""; } }
    S.home = h; Store.write(); enter(h, me);
  }
  function enter(h, me) {
    if (home === h) return; home = h; const got = {}, seen = new Set();
    LIVE.forEach((k) => { const r = db.ref(`homes/${h}/${k}`); refs.push(r); r.on("value", (s) => { if (home !== h || me !== uid) return; got[k] = s.val(); seen.add(k); if (seen.size === LIVE.length) Store.base(got); }, () => { if (home === h && me === uid) { stop(); go("wait"); } }); });
    go("on"); push();
  }
  async function push() { // 못 올린 것 모아 올리기. 하나가 막히면 하나씩 올려 봐요
    if (state !== "on" || !home || !net) return; if (busy) { again = true; return; } const p = { ...Store.state.pending }; if (!Object.keys(p).length) { if (trouble) { trouble = ""; go(state); } return; }
    busy = true; again = false; const r = db.ref("homes/" + home); let left = 0;
    try { await r.update(p); Store.sent(p); } catch (e) { for (const [k, v] of Object.entries(p)) try { await r.child(k).set(v); Store.sent({ [k]: v }); } catch (e2) { left++; } }
    busy = false; trouble = left ? `올리지 못한 기록이 ${left}개 있어요.` : ""; go(state); if (again) push();
  }
  async function login(id, pw) { trouble = ""; try { go("check"); await auth.signInWithEmailAndPassword(mail(id), pw); return ""; } catch (e) { go("out"); return why(e); } }
  async function logout() { await auth.signOut(); Store.wipe(); }
  async function draw(k, i) { const p = `${k}/${i}`; if (state !== "on" || asked[p] || Store.get("draws/" + p)) return; asked[p] = 1; try { const v = (await db.ref(`homes/${home}/draws/${p}`).get()).val(); if (v) Store.keepDraw(k, i, v); } catch (e) { delete asked[p]; } }
  async function allDraws() { for (const k of Store.kids()) for (const b of Store.books(k.id)) if (b.thing === "draw") await draw(k.id, b.id); }
  async function erase() { // 우리 집 기록 모두 지우기: 서버부터 지우고, 지워진 것을 본 다음 기기도 비워요
    if (!cfg) { const m = Store.state.mute; Store.wipe(); Store.mute(m); return ""; } if (state !== "on" || !net) return "인터넷이 이어져 있을 때만 모두 지울 수 있어요.";
    const h = home; try { Store.state.pending = {}; await db.ref("homes/" + h).remove(); if ((await db.ref("homes/" + h).get()).exists()) return "다 지워지지 않았어요. 다시 해 주세요."; Store.wipe(); Store.state.home = h; Store.write(); return ""; } catch (e) { return why(e); }
  }
  const text = () => ({ off: "이 기기에만 저장해요", check: "우리 집을 찾는 중이에요", out: "아직 우리 집과 이어지지 않았어요", wait: "이 아이디는 아직 허락 목록에 없어요", on: trouble || (!net ? `인터넷이 끊겼어요. 이어지면 ${Store.count()}개를 올릴게요` : Store.count() ? "올리는 중이에요" : "우리 집 기록이 모두 올라갔어요") })[state];
  window.Cloud = { start, push, login, logout, draw, allDraws, erase, text, on: (f) => { subs.push(f); }, onChoose: (f) => { chooser = f; }, get ready() { return !!cfg; }, get state() { return state; }, get net() { return net; }, get uid() { return uid; }, use: (c) => { cfg = c; } };
})();
