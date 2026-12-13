// 연결 통로(친구들과, Firebase). net-local.js와 같은 모양이에요.
// 놀이 코드는 net만 보고, 여기서 Firebase에 쓰고 받아요.
//
// 데이터 자리(눈꽃마을의 classes는 절대 읽거나 쓰지 않아요) — snowyard/rooms/{방코드}/ 아래
//   info              만든 시각, 선생님 기기, 상태(lobby/play/paused/end/closed), 끝 시각, 설정, 결과(results)
//   players/{기기번호} 별명, 모자 색, 장식, 모둠, x, z, 방향, 동작, 감정, 눈 모자(snowAt), 마지막 시각
//   kicked/{기기번호}  선생님이 내보낸 기기
//   balls/{번호}       눈덩이 위치·크기·미는 사람(미는 사람만 1초에 5번까지 써요)
//   snowmen/{모둠}     눈사람 공 반지름 목록(트랜잭션: 맨 위보다 작아야 올라가요)
//   igloos/{모둠}      이글루 벽돌 수(트랜잭션: 40까지) · done/{모둠} 다 지은 시각
//   scores/{모둠}      과녁 점수(트랜잭션으로 더하기) · coop/{모둠} 함께 민 시간(초)
//   throws/{번호}      던진 눈뭉치(시작 위치·빠르기·던진 사람·시각, 3초 뒤 지워요)
//   strokes/{번호}     다 그린 그림 선(그리기를 끄거나 2초 멈추면 한 번에 저장)
//   figures/{번호}     광장 눈사람(자리·공 반지름 목록·소품), 트랜잭션으로 고쳐요
//   items/{자리번호}   소품을 주운 시각(20초 지나면 다시 생겨요)
import { FIREBASE, ONLINE, TEAMS, IGLOO, SNOWBALL, SNOWMAN, FIGURE, ITEMS, DECO_SLOTS } from './config.js';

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
  if (out.name && out.name.length > 16) out.name = out.name.slice(0, 16);
  if (me.snowAt) out.snowAt = me.snowAt;   // 친구 눈뭉치에 맞은 시각(눈 모자 3초)
  return out;
}
// 받은 친구를 놀이 데이터 모양으로
function fromRemote(v) {
  return {
    name: v.name, hatColor: v.hat, hatTop: v.top, team: v.team,
    x: v.x, z: v.z, facing: v.dir, moving: v.act === 'walk',
    emoteId: v.emote || null, emoteAt: v.emoteAt || 0, snowAt: v.snowAt || 0,
  };
}

const TEAM_IDS = Object.keys(TEAMS);
const IGLOO_TOTAL = IGLOO.layers.reduce((a, b) => a + b, 0);
const copy = (v) => JSON.parse(JSON.stringify(v));
const perTeam = (v, def) => Object.fromEntries(TEAM_IDS.map((t) => [t, v && v[t] != null ? v[t] : def()]));
// Firebase는 배열을 {0:…, 1:…}로 돌려줄 때가 있어요.
function toArray(v) {
  if (!v) return [];
  if (Array.isArray(v)) return v.filter((x) => x != null);
  return Object.keys(v).sort((a, b) => a - b).map((k) => v[k]);
}
// 눈덩이를 데이터 자리 모양으로(빈 값은 빼요)
function cleanBall(b) {
  const out = { x: r2(b.x), z: r2(b.z), r: Math.round(b.r * 1000) / 1000 };
  if (b.y) out.y = r2(b.y);
  if (b.pusher) out.pusher = b.pusher;
  if (b.spot !== null && b.spot !== undefined) out.spot = b.spot;
  if (b.roll) out.roll = b.roll;
  return out;
}

// 방 안의 놀이 데이터를 받아요(학생과 선생님 '전체 보기'가 같이 써요).
// emit: 받은 것을 놀이 데이터 모양으로 알려 줄 곳, me: 내 기기번호(선생님은 null)
function subscribeWorld(fb, base, me, mirror, emit, isMine) {
  const { d, db } = fb;
  const ref = (p) => d.ref(db, `${base}/${p}`);
  const offs = [];
  offs.push(d.onValue(ref('balls'), (snap) => {
    const remote = snap.val() || {};
    for (const id in remote) {
      const mineNow = mirror.balls.get(id);
      if (mineNow && isMine(mineNow)) continue;           // 내가 미는 눈덩이는 내 값이 먼저
      mirror.balls.set(id, { id, y: 0, pusher: null, spot: null, roll: null, ...remote[id] });
    }
    for (const [id, b] of mirror.balls) {
      if (!(id in remote) && !(isMine(b) && mirror.unsent.has(id))) mirror.balls.delete(id);
    }
    emit('balls', [...mirror.balls.values()].map(copy));
  }));
  offs.push(d.onValue(ref('snowmen'), (snap) => {
    const v = snap.val() || {};
    emit('snowmen', Object.fromEntries(TEAM_IDS.map((t) => [t, toArray(v[t])])));
  }));
  offs.push(d.onValue(ref('igloos'), (snap) => emit('igloos', perTeam(snap.val(), () => 0))));
  offs.push(d.onValue(ref('done'), (snap) => emit('done', snap.val() || {})));
  offs.push(d.onValue(ref('scores'), (snap) => emit('targets', perTeam(snap.val(), () => 0))));
  offs.push(d.onValue(ref('coop'), (snap) => emit('coop', perTeam(snap.val(), () => 0))));
  offs.push(d.onChildAdded(ref('throws'), (snap) => {
    const v = snap.val();
    if (!v || v.owner === me) return;                      // 내 것은 던질 때 바로 보여요
    if (typeof v.at === 'number' && Date.now() + mirror.offset - v.at > 3000) return; // 지난 것
    emit('throw', { ...v, id: snap.key });
  }));
  offs.push(d.onValue(ref('strokes'), (snap) => {
    mirror.strokes = snap.val() || {};
    emit('lines', mergeLines(mirror));
  }));
  offs.push(d.onValue(ref('figures'), (snap) => {
    const v = snap.val() || {};
    mirror.figures = Object.keys(v).map((id) => fromFigure(id, v[id]));
    emit('figures', mirror.figures.map(copy));
  }));
  offs.push(d.onValue(ref('items'), (snap) => emit('items', snap.val() || {})));
  offs.push(d.onValue(d.ref(db, '.info/serverTimeOffset'), (snap) => { mirror.offset = snap.val() || 0; }));
  return offs;
}

// 광장 눈사람: 받은 것 → 놀이 데이터 모양
function fromFigure(id, v) {
  const deco = {};
  for (const k of DECO_SLOTS) if (v.deco && v.deco[k]) deco[k] = v.deco[k];
  return { id, x: v.x, z: v.z, balls: toArray(v.balls), deco };
}

// 받은 그림 선 + 아직 저장 안 한 내 선
function mergeLines(mirror) {
  const out = [];
  for (const id in mirror.strokes) {
    if (mirror.myLines.has(id)) continue;
    const v = mirror.strokes[id];
    out.push({ id, owner: v.owner, width: v.width, points: toArray(v.points), time: v.at || Date.now() });
  }
  for (const l of mirror.myLines.values()) out.push(copy(l));
  return out;
}

function newMirror() {
  return {
    balls: new Map(), unsent: new Set(), lastWrite: new Map(), timers: new Map(),
    strokes: {}, myLines: new Map(), lineTouch: new Map(), offset: 0, figures: [],
  };
}

export function createFirebaseNet() {
  const handlers = {};
  const on = (name) => (cb) => { (handlers[name] ||= []).push(cb); };
  const emit = (name, value) => { for (const cb of handlers[name] || []) cb(value); };

  let fb = null, uid = null, code = null;
  let offs = [];
  let joined = false, leaving = false, connected = false;
  let lastSent = 0, lastKey = '', pending = null, sendTimer = null;
  let lastData = {}; // 마지막으로 보낸 내 동글이(달라진 칸만 보내려고)
  let room = null;
  let mirror = newMirror();
  let lineTimer = null;

  const isMine = (b) => !!uid && (b.pusher === uid || (b.roll && b.roll.by === uid));
  const path = (p) => fb.d.ref(fb.db, `${roomPath(code)}/${p}`);

  function cleanup() {
    offs.forEach((off) => off());
    offs = [];
    clearTimeout(sendTimer);
    clearInterval(lineTimer);
    for (const t of mirror.timers.values()) clearTimeout(t);
    pending = null;
    mirror = newMirror();
  }

  async function writeMe(me) {
    const { d } = fb;
    const meRef = d.ref(fb.db, `${roomPath(code)}/players/${uid}`);
    await d.onDisconnect(meRef).remove();     // 창을 닫거나 끊기면 내 기록을 지워요
    const data = toRemote(me);
    await d.set(meRef, { ...data, at: d.serverTimestamp() });
    lastData = data;
    lastKey = JSON.stringify(data);
  }

  // ---------- 눈덩이: 내 값을 먼저 바꾸고, 1초에 5번까지만 보내요 ----------
  const sendBalls = () => emit('balls', [...mirror.balls.values()].map(copy));
  function writeBall(id) {
    mirror.timers.delete(id);
    const b = mirror.balls.get(id);
    if (!b || !joined) return;
    mirror.lastWrite.set(id, Date.now());
    fb.d.set(path(`balls/${id}`), cleanBall(b))
      .then(() => mirror.unsent.delete(id))
      .catch(() => { mirror.unsent.delete(id); });
  }
  function scheduleBall(id, now = false) {
    const gap = 1000 / ONLINE.sendPerSec;
    const wait = now ? 0 : Math.max(0, (mirror.lastWrite.get(id) || 0) + gap - Date.now());
    if (mirror.timers.has(id)) {
      if (!now) return;
      clearTimeout(mirror.timers.get(id));
    }
    if (wait === 0) writeBall(id);
    else mirror.timers.set(id, setTimeout(() => writeBall(id), wait));
  }
  function patchBall(id, patch) {
    const b = mirror.balls.get(id);
    if (!b) return null;
    for (const k in patch) b[k] = patch[k] === undefined ? null : patch[k];
    return b;
  }

  // ---------- 그림 선: 다 그리면(끄거나 2초 멈추면) 한 번에 저장 ----------
  function saveLine(id) {
    const l = mirror.myLines.get(id);
    if (!l || !joined) return;
    mirror.myLines.delete(id);
    mirror.lineTouch.delete(id);
    mirror.strokes[id] = { owner: uid, width: l.width, points: l.points, at: l.time };
    fb.d.set(path(`strokes/${id}`), { owner: uid, width: l.width, points: l.points, at: fb.d.serverTimestamp() })
      .catch(() => {});
  }

  // ---------- 방 들어가기 전에 확인 ----------
  async function ready() {
    fb = await loadFirebase();
    uid = await signIn(fb);
  }

  const net = {
    kind: 'firebase',
    mode: 'online',
    get code() { return code; },
    get uid() { return uid; },
    get serverOffset() { return mirror.offset; },
    warmUp,

    // 방이 있는지만 먼저 살펴봐요(방 번호를 넣었을 때).
    // 결과: { ok:true, count } 또는 { ok:false, reason: 'offline' | 'nofound' | 'full' | 'kicked' }
    async check(roomCode) {
      try {
        await withTimeout(ready(), ONLINE.connectTimeout);
      } catch (_) {
        return { ok: false, reason: 'offline' };
      }
      const { d, db } = fb;
      const base = roomPath(roomCode);
      let info, players, kicked;
      try {
        info = await withTimeout(d.get(d.ref(db, `${base}/info`)), ONLINE.connectTimeout);
        const iv = info.val();
        if (!iv || iv.status === 'closed' || Date.now() - iv.createdAt > ONLINE.roomMaxAge) return { ok: false, reason: 'nofound' };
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

      cleanup();
      net.lastMe = opts.me;
      try { await writeMe(opts.me); } catch (_) { return { ok: false, reason: 'nofound' }; }
      joined = true;
      connected = true;
      lastKey = '';

      // 방 정보
      offs.push(d.onValue(d.ref(db, `${base}/info`), (snap) => {
        const v = snap.val();
        if (!v || v.status === 'closed') { // 방이 닫혔어요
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
          if (all[uid].team !== (net.lastMe && net.lastMe.team)) emit('team', all[uid].team); // 선생님이 모둠을 바꿨어요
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
      // 눈덩이·눈사람·이글루·점수·눈뭉치·그림
      offs.push(...subscribeWorld(fb, base, uid, mirror, emit, isMine));
      // 2초 멈춘 그림 선 저장
      lineTimer = setInterval(() => {
        const now = Date.now();
        for (const [id, t] of mirror.lineTouch) if (now - t >= 2000) saveLine(id);
      }, 500);
      emit('status', 'online');
      return { ok: true };
    },

    // 선생님 '전체 보기': 동글이로 들어가지 않고 보기만 해요.
    async watch(roomCode) {
      await ready();
      cleanup();
      code = roomCode;
      const base = roomPath(roomCode);
      const { d, db } = fb;
      offs.push(d.onValue(d.ref(db, `${base}/players`), (snap) => {
        const all = snap.val() || {};
        const others = {};
        for (const id in all) others[id] = fromRemote(all[id]);
        emit('players', others);
      }));
      offs.push(...subscribeWorld(fb, base, null, mirror, emit, () => false));
    },
    unwatch() { cleanup(); },

    leave() {
      leaving = true;
      for (const id of mirror.myLines.keys()) saveLine(id);
      joined = false;
      cleanup();
      if (fb && uid && code) {
        const meRef = fb.d.ref(fb.db, `${roomPath(code)}/players/${uid}`);
        fb.d.remove(meRef).catch(() => {});
        fb.d.onDisconnect(meRef).cancel().catch(() => {});
      }
    },
    onRoom: on('room'),
    onStatus: on('status'),   // 'online' / 'reconnecting'
    onKicked: on('kicked'),   // 'kicked' / 'closed'
    onCount: on('count'),     // 방 인원(나 포함)
    onTeam: on('team'),       // 선생님이 정해 준 모둠
    // 방 상태는 선생님 화면이 바꿔요(학생은 못 바꿔요).
    pause() {}, resume() {}, end() {},

    // 내 동글이: 움직이거나 바뀔 때만, 초당 최대 5번, 소수 둘째 자리.
    // 데이터 아끼기: 지난번과 달라진 칸만 보내요(걷는 중이면 보통 x, z 두 칸).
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
        const body = {};
        for (const k in pending) if (pending[k] !== lastData[k]) body[k] = pending[k];
        for (const k of ['emote', 'emoteAt', 'snowAt']) if (lastData[k] !== undefined && pending[k] === undefined) body[k] = null;
        lastKey = JSON.stringify(pending);
        lastData = pending;
        pending = null;
        lastSent = Date.now();
        if (!Object.keys(body).length) return;
        net.sentCount = (net.sentCount || 0) + 1;
        fb.d.update(fb.d.ref(fb.db, `${roomPath(code)}/players/${uid}`), body).catch(() => {});
      }, wait);
    },
    onPlayers: on('players'),

    // ---------- 눈덩이 ----------
    ballCreate(ball) {
      if (!joined) return;
      if (mirror.balls.size >= SNOWBALL.maxBalls) { // 넘으면 가장 오래된 놓인 눈덩이가 녹아요
        const old = [...mirror.balls.values()].find((b) => !b.pusher && !b.roll);
        if (!old) return;
        net.ballRemove(old.id);
      }
      mirror.balls.set(ball.id, { y: 0, spot: null, roll: null, ...copy(ball) });
      mirror.unsent.add(ball.id);
      sendBalls();
      scheduleBall(ball.id, true);
    },
    ballMove(id, patch) {
      const before = mirror.balls.get(id);
      if (!before) return;
      // 놓여 있는 눈덩이를 잡을 때: 두 명이 같이 잡지 않게 트랜잭션으로 차지해요.
      if (patch.pusher === uid && before.pusher !== uid) {
        const want = { ...patch };
        patchBall(id, patch);
        mirror.unsent.add(id);
        sendBalls();
        fb.d.runTransaction(path(`balls/${id}`), (cur) => {
          if (!cur || (cur.pusher && cur.pusher !== uid) || cur.roll) return undefined; // 이미 누가 잡았어요
          return cleanBall({ ...cur, ...want, pusher: uid });
        }).then((res) => {
          mirror.unsent.delete(id);
          if (!res.committed) { // 못 잡았으면 받은 값으로 되돌려요
            const v = res.snapshot.val();
            if (v) mirror.balls.set(id, { id, y: 0, pusher: null, spot: null, roll: null, ...v });
            else mirror.balls.delete(id);
            sendBalls();
          }
        }).catch(() => mirror.unsent.delete(id));
        return;
      }
      patchBall(id, patch);
      sendBalls();
      scheduleBall(id);
    },
    ballDrop(id, patch) {
      if (!patchBall(id, { ...patch, pusher: null })) return;
      sendBalls();
      scheduleBall(id, true);
    },
    ballRemove(id) {
      mirror.balls.delete(id);
      mirror.unsent.delete(id);
      if (mirror.timers.has(id)) { clearTimeout(mirror.timers.get(id)); mirror.timers.delete(id); }
      sendBalls();
      if (joined) fb.d.remove(path(`balls/${id}`)).catch(() => {});
    },
    onBalls: on('balls'),

    // ---------- 눈사람: 맨 위보다 작아야 올라가요(동시에 올려도 지켜지게 트랜잭션) ----------
    async snowmanAdd(team, r) {
      if (!joined) return false;
      try {
        const res = await fb.d.runTransaction(path(`snowmen/${team}`), (cur) => {
          const arr = toArray(cur);
          const top = arr[arr.length - 1];
          if (top !== undefined && !(r < top)) return undefined;
          if (arr.length >= SNOWMAN.maxBalls) return undefined;
          return [...arr, Math.round(r * 1000) / 1000];
        });
        return res.committed;
      } catch (_) { return false; }
    },
    onSnowmen: on('snowmen'),
    // 맨 위 공 꺼내기 → 꺼낸 반지름(없으면 null)
    async snowmanPop(team) {
      if (!joined) return null;
      let got = null;
      try {
        const res = await fb.d.runTransaction(path(`snowmen/${team}`), (cur) => {
          const arr = toArray(cur);
          got = arr.length ? arr[arr.length - 1] : null;
          if (!arr.length) return undefined;
          return arr.slice(0, -1);
        });
        return res.committed ? got : null;
      } catch (_) { return null; }
    },

    // ---------- 광장 눈사람: 여럿이 같이 만져도 꼬이지 않게 트랜잭션 ----------
    async figureCreate(id, data) {
      if (!joined || mirror.figures.length >= FIGURE.max) return false;
      try {
        const res = await fb.d.runTransaction(path(`figures/${id}`), (cur) => {
          if (cur) return undefined;
          return { x: r2(data.x), z: r2(data.z), balls: data.balls.map((r) => Math.round(r * 1000) / 1000), at: Date.now() + mirror.offset };
        });
        return res.committed;
      } catch (_) { return false; }
    },
    async figureAddBall(id, r) {
      if (!joined) return false;
      try {
        const res = await fb.d.runTransaction(path(`figures/${id}/balls`), (cur) => {
          const arr = toArray(cur);
          if (!arr.length || arr.length >= FIGURE.maxBalls || !(r < arr[arr.length - 1])) return undefined;
          return [...arr, Math.round(r * 1000) / 1000];
        });
        return res.committed;
      } catch (_) { return false; }
    },
    async figurePop(id) {
      if (!joined) return null;
      let out = null;
      try {
        const res = await fb.d.runTransaction(path(`figures/${id}`), (cur) => {
          out = null;
          if (!cur) return cur === null ? null : undefined; // 처음엔 null일 수 있어요(받은 값이 없을 때)
          const arr = toArray(cur.balls);
          if (arr.length < 2) return undefined;
          const r = arr[arr.length - 1];
          if (arr.length === 2) { out = { r, rest: { bottom: arr[0], deco: cur.deco || {} } }; return null; } // 풀려요
          out = { r, rest: null };
          return { ...cur, balls: arr.slice(0, -1) };
        });
        return res.committed ? out : null;
      } catch (_) { return null; }
    },
    async figureDeco(id, slot, kind) {
      if (!joined) return { ok: false, prev: null };
      let prev = null;
      try {
        const res = await fb.d.runTransaction(path(`figures/${id}`), (cur) => {
          prev = null;
          if (!cur) return cur === null ? null : undefined;
          prev = (cur.deco && cur.deco[slot]) || null;
          return { ...cur, deco: { ...(cur.deco || {}), [slot]: kind } };
        });
        const ok = res.committed && !!res.snapshot.val();
        return { ok, prev: ok ? prev : null };
      } catch (_) { return { ok: false, prev: null }; }
    },
    onFigures: on('figures'),

    // ---------- 소품: 20초에 한 번만 주울 수 있어요(트랜잭션) ----------
    async itemTake(i) {
      if (!joined) return false;
      try {
        const res = await fb.d.runTransaction(path(`items/${i}`), (cur) => {
          const now = Date.now() + mirror.offset;
          if (cur && now - cur < ITEMS.respawn * 1000) return undefined;
          return now;
        });
        return res.committed;
      } catch (_) { return false; }
    },
    onItems: on('items'),

    // ---------- 이글루: 40칸을 넘지 않게 트랜잭션 ----------
    async iglooAdd(team, count = 1) {
      if (!joined) return false;
      try {
        const res = await fb.d.runTransaction(path(`igloos/${team}`), (cur) => {
          const n = cur || 0;
          if (n >= IGLOO_TOTAL) return undefined;
          return Math.min(IGLOO_TOTAL, n + count);
        });
        if (res.committed && res.snapshot.val() >= IGLOO_TOTAL) {
          // 다 지은 시각(가장 먼저 완성 배지용). 이미 있으면 그대로 둬요.
          fb.d.runTransaction(path(`done/${team}`), (cur) => (cur ? undefined : Date.now() + mirror.offset)).catch(() => {});
        }
        return res.committed;
      } catch (_) { return false; }
    },
    onIgloos: on('igloos'),
    onDone: on('done'),

    // ---------- 과녁 점수·함께 민 시간: 트랜잭션으로 더하기 ----------
    targetAdd(team, points) {
      if (!joined) return;
      fb.d.runTransaction(path(`scores/${team}`), (cur) => (cur || 0) + points).catch(() => {});
    },
    onTargets: on('targets'),
    coopAdd(team, seconds) {
      if (!joined || !(seconds > 0)) return;
      const add = Math.round(seconds * 10) / 10;
      fb.d.runTransaction(path(`coop/${team}`), (cur) => Math.round(((cur || 0) + add) * 10) / 10).catch(() => {});
    },
    onCoop: on('coop'),

    // ---------- 눈뭉치: 내 화면엔 바로, 친구들에겐 기록으로(3초 뒤 지워요) ----------
    throwSnow(data) {
      emit('throw', copy(data));
      if (!joined) return;
      const id = data.id;
      const rec = {
        owner: uid, team: data.team,
        x: r2(data.x), y: r2(data.y), z: r2(data.z), vx: r2(data.vx), vy: r2(data.vy), vz: r2(data.vz),
        at: fb.d.serverTimestamp(),
      };
      fb.d.set(path(`throws/${id}`), rec).catch(() => {});
      setTimeout(() => { if (fb && code) fb.d.remove(path(`throws/${id}`)).catch(() => {}); }, 3000);
    },
    onThrow: on('throw'),

    // ---------- 그림 선 ----------
    lineAdd(line) {
      for (const id of [...mirror.myLines.keys()]) saveLine(id); // 새 선을 시작하면 앞 선은 다 그린 거예요
      mirror.myLines.set(line.id, copy(line));
      mirror.lineTouch.set(line.id, Date.now());
      emit('lines', mergeLines(mirror));
    },
    lineUpdate(id, points) {
      let l = mirror.myLines.get(id);
      if (!l) { // 저장한 뒤에 이어 그리면 다시 내 선으로
        const v = mirror.strokes[id];
        if (!v || v.owner !== uid) return;
        l = { id, owner: uid, width: v.width, points: toArray(v.points), time: v.at };
        mirror.myLines.set(id, l);
      }
      l.points = points.slice();
      mirror.lineTouch.set(id, Date.now());
      emit('lines', mergeLines(mirror));
    },
    lineEnd(id) { if (mirror.myLines.has(id)) saveLine(id); },
    lineRemove(id) {
      mirror.myLines.delete(id);
      mirror.lineTouch.delete(id);
      delete mirror.strokes[id];
      emit('lines', mergeLines(mirror));
      if (joined) fb.d.remove(path(`strokes/${id}`)).catch(() => {});
    },
    clearLines() { /* '눈 내리기'는 선생님 화면이 해요 */ },
    onLines: on('lines'),
  };
  return net;
}
