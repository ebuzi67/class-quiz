// 연결 통로(친구들과, Firebase). net-local.js와 같은 모양이에요.
// 이번 단계는 '접속하고 서로 보이기'까지: 방 정보와 동글이(위치·모습·감정)만 함께 써요.
// 눈덩이·눈사람·이글루·과녁·선은 아직 기기마다 따로(net-local과 같아요). 다음 단계에서 함께 써요.
//
// 데이터 자리(눈꽃마을의 classes는 절대 읽거나 쓰지 않아요)
//   snowyard/rooms/{방코드}/info              만든 시각, 선생님 기기, 상태(lobby/play/paused/end), 끝 시각, 설정
//   snowyard/rooms/{방코드}/players/{기기번호} 별명, 모자 색, 장식, 모둠, x, z, 방향, 동작, 감정, 마지막 시각
//   snowyard/rooms/{방코드}/kicked/{기기번호}  선생님이 내보낸 기기
import { FIREBASE, ONLINE } from './config.js';
import { createLocalNet } from './net-local.js';

// ---------- Firebase 불러오기(친구들과 놀 때만, 한 번만) ----------
let fbPromise = null;
export function loadFirebase() {
  if (fbPromise) return fbPromise;
  fbPromise = (async () => {
    const [appMod, authMod, dbMod] = await Promise.all([
      import(`${ONLINE.sdk}/firebase-app.js`),
      import(`${ONLINE.sdk}/firebase-auth.js`),
      import(`${ONLINE.sdk}/firebase-database.js`),
    ]);
    const app = appMod.initializeApp(FIREBASE, 'snowyard');
    const auth = authMod.getAuth(app);
    const db = dbMod.getDatabase(app);
    // 시험용: 주소에 ?emu=1 이 있으면 내 컴퓨터의 에뮬레이터에 붙어요.
    if (new URLSearchParams(location.search).get('emu') === '1') {
      authMod.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
      dbMod.connectDatabaseEmulator(db, '127.0.0.1', 9000);
    }
    return { auth, db, a: authMod, d: dbMod };
  })();
  fbPromise.catch(() => { fbPromise = null; });
  return fbPromise;
}

// 익명 로그인(기기번호 = uid). 여러 번 불러도 한 번만 해요.
let signInPromise = null;
export function signIn(fb) {
  if (fb.auth.currentUser) return Promise.resolve(fb.auth.currentUser.uid);
  signInPromise ||= fb.a.signInAnonymously(fb.auth).then((c) => c.user.uid);
  signInPromise.catch(() => { signInPromise = null; });
  return signInPromise;
}

// 미리 준비: '친구들과 놀기'를 누르자마자 불러 두면 방 번호를 넣는 동안 준비가 끝나요.
export function warmUp() {
  loadFirebase().then(signIn).catch(() => { /* 나중에 check에서 다시 해요 */ });
}

export const roomPath = (code) => `${ONLINE.root}/${code}`;

function withTimeout(promise, ms) {
  return Promise.race([promise, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);
}

const r2 = (v) => Math.round(v * 100) / 100;
// 방향은 -π~π 로 맞춰서 보내요.
const wrap = (a) => r2(Math.atan2(Math.sin(a), Math.cos(a)));

// 내 동글이를 데이터 자리 모양으로
function toRemote(me) {
  const out = {
    name: me.name, hat: me.hatColor, top: me.hatTop, team: me.team,
    x: r2(me.x), z: r2(me.z), dir: wrap(me.facing), act: me.moving ? 'walk' : 'idle',
  };
  if (me.emote) { out.emote = me.emote.id; out.emoteAt = me.emote.at; }
  return out;
}
// 받은 친구를 놀이 데이터 모양으로
function fromRemote(v) {
  return {
    name: v.name, hatColor: v.hat, hatTop: v.top, team: v.team,
    x: v.x, z: v.z, facing: v.dir, moving: v.act === 'walk',
    emoteId: v.emote || null, emoteAt: v.emoteAt || 0,
  };
}

export function createFirebaseNet() {
  const local = createLocalNet();       // 아직 함께 쓰지 않는 놀이 데이터는 기기마다
  const handlers = {};
  const on = (name) => (cb) => { (handlers[name] ||= []).push(cb); };
  const emit = (name, value) => { for (const cb of handlers[name] || []) cb(value); };

  let fb = null, uid = null, code = null;
  let offs = [];
  let joined = false, leaving = false, connected = false;
  let lastSent = 0, lastKey = '', pending = null, sendTimer = null;
  let room = null;

  function cleanup() {
    offs.forEach((off) => off());
    offs = [];
    clearTimeout(sendTimer);
    pending = null;
  }

  async function writeMe(me) {
    const { d } = fb;
    const meRef = d.ref(fb.db, `${roomPath(code)}/players/${uid}`);
    await d.onDisconnect(meRef).remove();     // 창을 닫거나 끊기면 내 기록을 지워요
    await d.set(meRef, { ...toRemote(me), at: d.serverTimestamp() });
  }

  const net = {
    kind: 'firebase',
    mode: 'online',
    get code() { return code; },
    get uid() { return uid; },
    warmUp,

    // 방이 있는지만 먼저 살펴봐요(방 번호를 넣었을 때).
    // 결과: { ok:true, count } 또는 { ok:false, reason: 'offline' | 'nofound' | 'full' | 'kicked' }
    async check(roomCode) {
      try {
        await withTimeout((async () => {
          fb = await loadFirebase();
          uid = await signIn(fb);
        })(), ONLINE.connectTimeout);
      } catch (_) {
        return { ok: false, reason: 'offline' };
      }
      const { d, db } = fb;
      const base = roomPath(roomCode);
      let info, players, kicked;
      try {
        info = await withTimeout(d.get(d.ref(db, `${base}/info`)), ONLINE.connectTimeout);
        const iv = info.val();
        if (!iv || iv.status === 'end' || Date.now() - iv.createdAt > ONLINE.roomMaxAge) return { ok: false, reason: 'nofound' };
        [players, kicked] = await withTimeout(Promise.all([
          d.get(d.ref(db, `${base}/players`)),
          d.get(d.ref(db, `${base}/kicked/${uid}`)),
        ]), ONLINE.connectTimeout);
      } catch (e) {
        return { ok: false, reason: e.message === 'timeout' ? 'offline' : 'nofound' }; // 규칙에 막히면 없는 방이에요
      }
      if (kicked.val()) return { ok: false, reason: 'kicked' };
      const count = Object.keys(players.val() || {}).filter((id) => id !== uid).length;
      if (count >= ONLINE.maxPlayers) return { ok: false, reason: 'full' };
      return { ok: true, count };
    },

    // opts: { code, me(내 동글이 데이터) } → check와 같은 결과
    async connect(opts) {
      leaving = false;
      code = opts.code;
      const checked = await net.check(code);
      if (!checked.ok) return checked;
      const { d, db } = fb;
      const base = roomPath(code);

      local.connect({});                  // 기기마다 쓰는 놀이 데이터 시작
      net.lastMe = opts.me;
      try { await writeMe(opts.me); } catch (_) { return { ok: false, reason: 'nofound' }; }
      joined = true;
      connected = true;
      lastKey = '';

      // 방 정보
      offs.push(d.onValue(d.ref(db, `${base}/info`), (snap) => {
        const v = snap.val();
        if (!v) { // 방이 닫혔어요
          if (joined && !leaving) { joined = false; cleanup(); emit('kicked', 'closed'); }
          return;
        }
        room = { code, ...v, settings: { ...ONLINE.defaultSettings, ...(v.settings || {}) } };
        emit('room', room);
      }));
      // 친구들
      offs.push(d.onValue(d.ref(db, `${base}/players`), async (snap) => {
        const all = snap.val() || {};
        const others = {};
        for (const id in all) if (id !== uid) others[id] = fromRemote(all[id]);
        emit('players', others);
        emit('count', Object.keys(all).length);
        if (all[uid]) {
          if (all[uid].team !== opts.me.team) emit('team', all[uid].team); // 선생님이 모둠을 바꿨어요
        } else if (joined && connected && !leaving) {
          // 내 기록이 없어졌어요: 선생님이 내보냈는지 확인
          const k = await d.get(d.ref(db, `${base}/kicked/${uid}`)).catch(() => null);
          if (k && k.val()) { joined = false; cleanup(); emit('kicked', 'kicked'); }
          else if (joined && net.lastMe) writeMe(net.lastMe).catch(() => {}); // 끊겼다 돌아와서 지워졌으면 다시 써요
        }
      }));
      // 연결 상태(끊기면 '다시 연결 중', 다시 붙으면 내 기록을 다시 써요)
      offs.push(d.onValue(d.ref(db, '.info/connected'), (snap) => {
        const now = !!snap.val();
        if (now === connected) return;
        connected = now;
        emit('status', now ? 'online' : 'reconnecting');
        if (now && joined && !leaving && net.lastMe) writeMe(net.lastMe).catch(() => {});
      }));
      emit('status', 'online');
      return { ok: true };
    },

    leave() {
      leaving = true;
      joined = false;
      cleanup();
      if (fb && uid && code) {
        const meRef = fb.d.ref(fb.db, `${roomPath(code)}/players/${uid}`);
        fb.d.remove(meRef).catch(() => {});
        fb.d.onDisconnect(meRef).cancel().catch(() => {});
      }
      local.leave();
    },
    onRoom: on('room'),
    onStatus: on('status'),   // 'online' / 'reconnecting'
    onKicked: on('kicked'),   // 'kicked' / 'closed'
    onCount: on('count'),     // 방 인원(나 포함)
    onTeam: on('team'),       // 선생님이 정해 준 모둠
    // 방 상태는 선생님 화면이 바꿔요(학생은 못 바꿔요).
    pause() {}, resume() {}, end() {},

    // 내 동글이: 움직이거나 바뀔 때만, 초당 최대 5번, 소수 둘째 자리
    sendMe(me) {
      net.lastMe = me;
      if (!joined || !connected) return;
      const data = toRemote(me);
      const key = JSON.stringify(data);
      if (key === lastKey) return;
      pending = data;
      const gap = 1000 / ONLINE.sendPerSec;
      const wait = Math.max(0, lastSent + gap - Date.now());
      if (sendTimer) return;
      sendTimer = setTimeout(() => {
        sendTimer = null;
        if (!pending || !joined) return;
        const { d } = fb;
        const body = { ...pending, at: d.serverTimestamp() };
        if (!pending.emote) { body.emote = null; body.emoteAt = null; }
        lastKey = JSON.stringify(pending);
        pending = null;
        lastSent = Date.now();
        d.update(d.ref(fb.db, `${roomPath(code)}/players/${uid}`), body).catch(() => {});
      }, wait);
    },
    onPlayers: on('players'),

    // ---------- 아직은 기기마다(net-local과 똑같이) ----------
    ballCreate: (b) => local.ballCreate(b),
    ballMove: (id, p) => local.ballMove(id, p),
    ballDrop: (id, p) => local.ballDrop(id, p),
    ballRemove: (id) => local.ballRemove(id),
    onBalls: (cb) => local.onBalls(cb),
    snowmanAdd: (t, r) => local.snowmanAdd(t, r),
    onSnowmen: (cb) => local.onSnowmen(cb),
    iglooAdd: (t, n) => local.iglooAdd(t, n),
    onIgloos: (cb) => local.onIgloos(cb),
    targetAdd: (t, p) => local.targetAdd(t, p),
    onTargets: (cb) => local.onTargets(cb),
    throwSnow: (data) => local.throwSnow(data),
    onThrow: (cb) => local.onThrow(cb),
    lineAdd: (l) => local.lineAdd(l),
    lineUpdate: (id, pts) => local.lineUpdate(id, pts),
    lineRemove: (id) => local.lineRemove(id),
    clearLines: () => local.clearLines(),
    onLines: (cb) => local.onLines(cb),
  };
  return net;
}
