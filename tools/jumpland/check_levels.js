/* 별사탕 점프랜드 스테이지 검사
   실행: node tools/jumpland/check_levels.js
   - 모든 스테이지에 시작(P)과 무지개 문(G)이 있는지
   - 줄 수(12줄)와 줄 길이가 맞는지
   - 별사탕 20~40개, 큰 별(S, s) 3개씩, 중간 깃발 1개
   - 새싹 모드·도전 모드 각각 콩이가 진짜 움직임 그대로(점프·중력·발판) 시작에서
     무지개 문까지 갈 수 있는지, 큰 별에 닿을 수 있는지 (가시 덤불은 밟지 않고)
   움직이는 발판은 지나가는 길 전체를 발판으로 보고 검사해요(타이밍은 무시). */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const dir = path.join(__dirname, '..', '..', 'jumpland', 'js');
const ctx = {
  console, Math, JSON,
  window: {}, document: {},
  Input: { left: false, right: false, jump: false },
  Sound: { play() {} },
  Sprites: {}
};
vm.createContext(ctx);
for (const f of ['config.js', 'levels.js', 'physics.js', 'player.js']) {
  vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), ctx, { filename: f });
}
const { CONFIG, LEVELS, parseLevel, Player, Platforms, Physics } = vm.runInContext(
  '({ CONFIG, LEVELS, parseLevel, Player, Platforms, Physics })', ctx);
const Input = ctx.Input;
const T = CONFIG.TILE;

let errors = 0;
function err(msg) { errors++; console.log('  ✗ ' + msg); }
function ok(msg) { console.log('  ✓ ' + msg); }

function overlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

// 움직이는 발판이 지나가는 길을 멈춘 발판으로 바꿔요.
function staticPlatforms(level) {
  const list = [];
  const dist = CONFIG.PLATFORM.range * T;
  for (const p of level.platforms) {
    if (p.axis === 'x') {
      list.push({ x: p.x, y: p.y, w: p.w + dist, h: 6, dx: 0, dy: 0 });
    } else {
      for (let d = 0; d <= dist; d += 8) list.push({ x: p.x, y: p.y - d, w: p.w, h: 6, dx: 0, dy: 0 });
    }
  }
  return list;
}

const ACTIONS = [];
for (const d of [-1, 1]) {
  for (const hold of [0, 5, 10, 16, 60]) {
    ACTIONS.push({ dir: d, hold, runup: false, delay: 0 });
    ACTIONS.push({ dir: d, hold, runup: true, delay: 0 });
  }
  ACTIONS.push({ dir: d, hold: 60, runup: false, delay: 12 }); // 제자리 점프 후 옆으로
  ACTIONS.push({ dir: d, hold: 60, runup: true, delay: 0, late: 30 }); // 점프 뒤 잠깐 멈췄다
}
ACTIONS.push({ dir: 0, hold: 60, runup: false, delay: 0 });

function explore(level) {
  Platforms.list = staticPlatforms(level);
  const p = new Player(level);
  const thorns = level.thorns.map(t => ({ x: t.x + 2, y: t.y + 8, w: 12, h: 8 }));
  const goal = level.goal ? { x: level.goal.x + 8, y: level.goal.y + 8, w: level.goal.w - 16, h: level.goal.h - 8 } : null;
  const bigs = level.bigStars.map(s => ({ x: s.x, y: s.y, w: 16, h: 15, got: false }));
  const stars = level.stars.map(s => ({ x: s.x + 2, y: s.y + 2, w: 12, h: 12, got: false }));
  let reachedGoal = false;
  let maxX = 0;

  const seen = new Set();
  const queue = [];
  function key(pl) { return Math.floor((pl.x + pl.width / 2) / T) + ',' + Math.floor((pl.y + pl.height) / T) + (pl.ride ? 'p' : ''); }

  // 시작 자리에서 땅에 내려앉기
  p.placeOnTile(level.start);
  Input.left = Input.right = Input.jump = false;
  for (let i = 0; i < 30; i++) p.update();
  queue.push({ x: p.x, y: p.y });
  seen.add(key(p));

  let guard = 0;
  while (queue.length && guard < 5000) {
    guard++;
    const node = queue.shift();
    for (const a of ACTIONS) {
      p.placeAt(node.x, node.y);
      Input.left = Input.right = Input.jump = false;
      p.update(); // 발밑 확인 (onGround 채우기)
      if (!p.onGround) continue;
      if (a.runup) p.vx = a.dir * p.maxSpeed;
      p.jumpWasDown = false;
      for (let t = 0; t < 80; t++) {
        const moving = t >= a.delay && !(a.late && t > 6 && t < a.late);
        Input.right = moving && a.dir > 0;
        Input.left = moving && a.dir < 0;
        Input.jump = a.hold > 0 && t < a.hold;
        const fell = p.update();
        if (fell) break;
        const box = { x: p.x, y: p.y, w: p.width, h: p.height };
        if (thorns.some(th => overlap(box, th))) break;   // 가시 덤불은 밟지 않기
        maxX = Math.max(maxX, p.x);
        if (goal && overlap(box, goal)) reachedGoal = true;
        for (const s of bigs) if (!s.got && overlap(box, s)) s.got = true;
        for (const s of stars) if (!s.got && overlap(box, s)) s.got = true;
        if (p.onGround && t > 0) {
          const k = key(p);
          if (!seen.has(k)) { seen.add(k); queue.push({ x: p.x, y: p.y }); }
        }
      }
    }
  }
  Input.left = Input.right = Input.jump = false;
  return { reachedGoal, bigs, stars, maxX, nodes: seen.size };
}

// 다른 스크립트에서 불러 쓸 때(require)는 검사만 빌려주고 바로 끝나요.
if (require.main !== module) { module.exports = { explore, parseLevel, LEVELS, CONFIG }; return; }

console.log('별사탕 점프랜드 스테이지 검사\n');
LEVELS.forEach((def, idx) => {
  console.log(`[${def.id}] ${def.name}`);
  const rows = def.map;
  if (rows.length !== 12) err(`줄 수가 12가 아니에요 (${rows.length}줄)`);
  const widths = new Set(rows.map(r => r.length));
  if (widths.size !== 1) err(`줄 길이가 달라요: ${[...widths].join(', ')}`);
  const all = rows.join('');
  const count = ch => all.split(ch).length - 1;
  const bad = all.replace(/[.#P*GFmnwSsb?^iv\-|MXk]/g, '');
  if (bad) err(`모르는 글자: ${[...new Set(bad)].join(' ')}`);
  if (count('P') !== 1) err(`P(시작)가 ${count('P')}개예요 (1개여야 해요)`);
  if (count('G') !== 1) err(`G(무지개 문)가 ${count('G')}개예요 (1개여야 해요)`);
  if (count('F') !== 1) err(`F(중간 깃발)가 ${count('F')}개예요 (1개여야 해요)`);
  if (count('S') !== 3) err(`S(도전 모드 큰 별)가 ${count('S')}개예요 (3개여야 해요)`);
  if (count('s') !== 3) err(`s(새싹 모드 큰 별)가 ${count('s')}개예요 (3개여야 해요)`);
  const nStars = count('*');
  if (nStars < 20 || nStars > 40) err(`별사탕이 ${nStars}개예요 (20~40개)`);
  const runSec = Math.round(rows[0].length * T / (CONFIG.PLAYER.maxSpeed * 60));
  console.log(`  길이 ${rows[0].length}칸 (그냥 달리면 약 ${runSec}초), 별사탕 ${nStars}개, 먼지뭉치 ${count('m')}+도전 ${count('M')} 달팽이 ${count('n')} 바람 새 ${count('w')} 도전 가시 ${count('X')} 도전 좁은 칸 ${count('k')}`);

  for (const mode of ['sprout', 'challenge']) {
    const name = CONFIG.MODES[mode].name;
    const level = parseLevel(def, mode);
    const r = explore(level);
    if (r.reachedGoal) ok(`${name}: 무지개 문까지 갈 수 있어요`);
    else err(`${name}: 무지개 문까지 못 가요 (가장 멀리 간 곳: ${Math.floor(r.maxX / T)}칸)`);
    const missBig = r.bigs.filter(s => !s.got);
    if (missBig.length) err(`${name}: 닿을 수 없는 큰 별 ${missBig.length}개 (${missBig.map(s => Math.floor(s.x / T) + '칸').join(', ')})`);
    const missStar = r.stars.filter(s => !s.got);
    if (missStar.length) err(`${name}: 닿을 수 없는 별사탕 ${missStar.length}개 (${missStar.map(s => Math.floor(s.x / T) + '칸').join(', ')})`);
  }
});
console.log(errors ? `\n문제 ${errors}개를 찾았어요.` : '\n모든 스테이지 통과!');
process.exit(errors ? 1 : 0);
