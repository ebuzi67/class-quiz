// 연결 통로(혼자용). 놀이 코드는 함께 쓰는 데이터를 직접 바꾸지 않고 꼭 net을 거쳐요.
// 혼자 놀 때는 받은 것을 바로 돌려줘요. 다음 단계의 net-firebase.js도 똑같은 모양이에요.
//
//  방      connect(opts) · leave() · onRoom(cb) · pause() · resume() · end()
//  동글이  sendMe(data) · onPlayers(cb)              ← 다른 친구들만 받아요
//  눈덩이  ballCreate(ball) · ballMove(id, 바뀐것) · ballDrop(id, 바뀐것) · ballRemove(id) · onBalls(cb)
//  눈사람  snowmanAdd(모둠, 반지름) → Promise<true/false> (맨 위보다 작을 때만) · onSnowmen(cb)
//  이글루  iglooAdd(모둠, 개수=1) → Promise<true/false> (40개까지) · onIgloos(cb)
//  과녁    targetAdd(모둠, 점수) · onTargets(cb) · coopAdd(모둠, 초) · onCoop(cb) · onDone(cb)
//  눈뭉치  throwSnow(data) · onThrow(cb)
//  선      lineAdd(line) · lineUpdate(id, points) · lineEnd(id) · lineRemove(id) · clearLines() · onLines(cb)
//  눈사람 꺼내기  snowmanPop(모둠) → Promise<반지름|null>
//  광장 눈사람  figureCreate(id, data) → Promise<true/false> · figureAddBall(id, r) → Promise<true/false>
//              figurePop(id) → Promise<{ r, rest }|null> (rest: 공 하나만 남아 풀리면 { bottom, deco })
//              figureDeco(id, 자리, 소품) → Promise<{ ok, prev }> · onFigures(cb)
//  소품    itemTake(자리번호) → Promise<true/false> (20초에 한 번) · onItems(cb)
import { TEAMS, IGLOO, SNOWBALL, FIGURE, ITEMS } from './config.js';

const IGLOO_TOTAL = IGLOO.layers.reduce((a, b) => a + b, 0);
const copy = (v) => JSON.parse(JSON.stringify(v));
const perTeam = (value) => Object.fromEntries(Object.keys(TEAMS).map((t) => [t, value()]));

export function createLocalNet() {
  const handlers = {};
  const on = (name) => (cb) => { (handlers[name] ||= []).push(cb); };
  const emit = (name, value) => { for (const cb of handlers[name] || []) cb(value); };

  let store = null;
  let pausedAt = 0;

  function fresh(opts = {}) {
    const now = Date.now();
    return {
      room: {
        code: null,
        createdAt: now,
        status: 'play',  // lobby / play / paused / end
        endAt: opts.duration ? now + opts.duration * 1000 : null,
        settings: { friendHit: false, draw: true, duration: opts.duration || 0, ...(opts.settings || {}) },
      },
      me: null,
      balls: [],
      snowmen: perTeam(() => []),
      igloos: perTeam(() => 0),
      targets: perTeam(() => 0),
      lines: [],
      figures: [],
      items: {},
    };
  }

  const sendBalls = () => emit('balls', copy(store.balls));
  const sendLines = () => emit('lines', copy(store.lines));
  const sendRoom = () => emit('room', copy(store.room));
  const sendFigures = () => emit('figures', copy(store.figures));

  return {
    kind: 'local',
    mode: 'solo',

    // ---------- 방 ----------
    async connect(opts = {}) {
      store = fresh(opts);
      sendRoom();
      emit('players', {});
      sendBalls();
      emit('snowmen', copy(store.snowmen));
      emit('igloos', copy(store.igloos));
      emit('targets', copy(store.targets));
      sendLines();
      sendFigures();
      emit('items', {});
      return { ok: true };
    },
    leave() { store = null; },
    onRoom: on('room'),
    pause() {
      if (!store || store.room.status !== 'play') return;
      store.room.status = 'paused';
      pausedAt = Date.now();
      store.room.pausedAt = pausedAt;
      sendRoom();
    },
    resume() {
      if (!store || store.room.status !== 'paused') return;
      if (store.room.endAt) store.room.endAt += Date.now() - pausedAt; // 멈춘 만큼 시간을 늘려요
      store.room.status = 'play';
      sendRoom();
    },
    end() {
      if (!store) return;
      store.room.status = 'end';
      sendRoom();
    },

    // ---------- 동글이 ----------
    sendMe(data) { if (store) store.me = data; },  // 혼자일 땐 보낼 친구가 없어요
    onPlayers: on('players'),

    // ---------- 눈덩이 ----------
    ballCreate(ball) {
      store.balls.push(copy(ball));
      while (store.balls.length > SNOWBALL.maxBalls) {
        const i = store.balls.findIndex((b) => !b.pusher);
        if (i < 0) break;
        store.balls.splice(i, 1);
      }
      sendBalls();
    },
    ballMove(id, patch) {
      const b = store.balls.find((x) => x.id === id);
      if (!b) return;
      Object.assign(b, copy(patch));
      sendBalls();
    },
    ballDrop(id, patch = {}) { this.ballMove(id, { ...patch, pusher: null }); },
    ballRemove(id) {
      const i = store.balls.findIndex((x) => x.id === id);
      if (i >= 0) { store.balls.splice(i, 1); sendBalls(); }
    },
    onBalls: on('balls'),

    // ---------- 눈사람 ----------
    async snowmanAdd(team, r) {
      const stack = store.snowmen[team];
      const top = stack[stack.length - 1];
      if (top !== undefined && !(r < top)) return false;
      stack.push(r);
      emit('snowmen', copy(store.snowmen));
      return true;
    },
    onSnowmen: on('snowmen'),
    async snowmanPop(team) {
      const stack = store?.snowmen[team];
      if (!stack || !stack.length) return null;
      const r = stack.pop();
      emit('snowmen', copy(store.snowmen));
      return r;
    },

    // ---------- 광장 눈사람 ----------
    async figureCreate(id, data) {
      if (!store || store.figures.length >= FIGURE.max || store.figures.some((f) => f.id === id)) return false;
      store.figures.push({ id, ...copy(data) });
      sendFigures();
      return true;
    },
    async figureAddBall(id, r) {
      const f = store?.figures.find((x) => x.id === id);
      if (!f || f.balls.length >= FIGURE.maxBalls || !(r < f.balls[f.balls.length - 1])) return false;
      f.balls.push(r);
      sendFigures();
      return true;
    },
    async figurePop(id) {
      const i = store ? store.figures.findIndex((x) => x.id === id) : -1;
      if (i < 0) return null;
      const f = store.figures[i];
      const r = f.balls.pop();
      let rest = null;
      if (f.balls.length <= 1) { rest = { bottom: f.balls[0], deco: f.deco || {} }; store.figures.splice(i, 1); }
      sendFigures();
      return { r, rest };
    },
    async figureDeco(id, slot, kind) {
      const f = store?.figures.find((x) => x.id === id);
      if (!f) return { ok: false, prev: null };
      f.deco ||= {};
      const prev = f.deco[slot] || null;
      f.deco[slot] = kind;
      sendFigures();
      return { ok: true, prev };
    },
    onFigures: on('figures'),

    // ---------- 소품 ----------
    async itemTake(i) {
      if (!store) return false;
      const now = Date.now();
      if (store.items[i] && now - store.items[i] < ITEMS.respawn * 1000) return false;
      store.items[i] = now;
      emit('items', copy(store.items));
      return true;
    },
    onItems: on('items'),

    // ---------- 이글루 ----------
    async iglooAdd(team, count = 1) {
      if (store.igloos[team] >= IGLOO_TOTAL) return false;
      store.igloos[team] = Math.min(IGLOO_TOTAL, store.igloos[team] + count);
      emit('igloos', copy(store.igloos));
      return true;
    },
    onIgloos: on('igloos'),

    // ---------- 과녁 ----------
    targetAdd(team, points) {
      store.targets[team] += points;
      emit('targets', copy(store.targets));
    },
    onTargets: on('targets'),
    coopAdd() {},           // 함께 밀기는 친구들과 놀 때만
    onCoop: on('coop'),
    onDone: on('done'),

    // ---------- 눈뭉치 ----------
    throwSnow(data) { emit('throw', copy(data)); },
    onThrow: on('throw'),

    // ---------- 선 ----------
    lineAdd(line) { store.lines.push(copy(line)); sendLines(); },
    lineUpdate(id, points) {
      const l = store.lines.find((x) => x.id === id);
      if (l) { l.points = points.slice(); sendLines(); }
    },
    lineRemove(id) {
      const i = store.lines.findIndex((x) => x.id === id);
      if (i >= 0) { store.lines.splice(i, 1); sendLines(); }
    },
    clearLines() { store.lines.length = 0; sendLines(); },
    lineEnd() {},           // 혼자일 땐 바로 저장돼 있어요
    onLines: on('lines'),
  };
}
