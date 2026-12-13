// 광장 눈사람 만들기·꾸미기, 소품 줍기, 가방
// - 놀이 데이터(앞부분): three.js 없이 평범한 값만 바꿔요. 함께 쓰는 것은 꼭 net을 거쳐요.
//     광장 눈사람 snow.figures = [{ id, x, z, balls: [아래 공 반지름, …, 맨 위], deco: { nose, arms, neck, hat, buttons } }]
//     소품 자리   snow.items = { 자리번호: 주운 시각(ms) }   ← 20초 지나면 다시 생겨요
//     내 가방     snow.bag = { balls: [반지름…], items: ['carrot', …], sel: 고른 소품 번호 }  ← 나만 봐요
// - 그림(뒷부분): 데이터를 보고 three.js로 그리기만 해요.
import * as THREE from 'three';
import { FIGURE, DECO, ITEMS, BAG, POP, SNOWMAN, SNOWBALL, PLAYER, WORLD, COLORS } from './config.js';
import { zoneAt } from './world.js';
import { pushOutOf } from './player.js';
import { lambert, addOutline, makeShadow } from './look.js';

export function createBag() { return { balls: [], items: [], sel: null }; }

// ================= 놀이 데이터 =================

// 소품이 지금 놓여 있나요?(주운 지 20초가 지나면 다시 생겨요)
export function itemHere(snow, i, now) {
  const t = snow.items[i];
  return !t || now - t >= ITEMS.respawn * 1000;
}

// 내 동글이 가까이 놓인 소품 번호(없으면 -1)
export function nearItem(snow, p, now) {
  let best = -1, bestD = ITEMS.reach + PLAYER.radius;
  ITEMS.spots.forEach((s, i) => {
    if (!itemHere(snow, i, now)) return;
    const d = Math.hypot(s.x - p.x, s.z - p.z);
    if (d <= bestD) { best = i; bestD = d; }
  });
  return best;
}

// 가까이 있는 광장 눈사람(가장자리에서 reach 안)
export function nearFigure(snow, p, reach = FIGURE.decoReach) {
  let best = null, bestGap = reach;
  for (const f of snow.figures) {
    const gap = Math.hypot(f.x - p.x, f.z - p.z) - f.balls[0] - PLAYER.radius;
    if (gap <= bestGap) { best = f; bestGap = gap; }
  }
  return best;
}

// 꾸미기에 쓸 소품: 가방에서 고른 것, 안 골랐으면 맨 앞 것
export function bagItem(bag) {
  if (!bag.items.length) return null;
  const i = bag.sel !== null && bag.sel < bag.items.length ? bag.sel : 0;
  return { index: i, kind: bag.items[i] };
}

const freeSpot = (x, z) => !zoneAt(x, z); // 놀이 구역(눈사람 언덕 포함) 밖 빈 광장

// 들고 있는 눈덩이를 올릴 수 있는 광장 눈사람(맨 위보다 작을 때, 3개까지)
export function stackTarget(snow, ball) {
  for (const f of snow.figures) {
    if (f.balls.length >= FIGURE.maxBalls) continue;
    if (!(ball.r < f.balls[f.balls.length - 1])) continue;
    if (Math.hypot(f.x - ball.x, f.z - ball.z) <= f.balls[0] + ball.r + FIGURE.mergeGap) return f;
  }
  return null;
}

// 들고 있는 눈덩이와 합체할 수 있는 놓인 눈덩이(더 커야 아래로 가요)
export function mergeTarget(snow, ball) {
  if (snow.figures.length >= FIGURE.max || !freeSpot(ball.x, ball.z)) return null;
  for (const b of snow.balls) {
    if (b === ball || b.id === ball.id || b.pusher || b.roll || !(b.r > ball.r)) continue;
    if (!freeSpot(b.x, b.z)) continue;
    if (Math.hypot(b.x - ball.x, b.z - ball.z) - b.r - ball.r <= FIGURE.mergeGap) return b;
  }
  return null;
}

// 맨 위 꺼내기를 할 수 있는 곳: 내 모둠 눈사람(받침) 또는 광장 눈사람
export function popTarget(snow, p) {
  const base = SNOWMAN.bases[p.team];
  const stack = snow.snowmen[p.team] || [];
  if (base && stack.length) {
    const gap = Math.hypot(base.x - p.x, base.z - p.z) - Math.max(SNOWMAN.baseRadius, stack[0]) - PLAYER.radius;
    if (gap <= POP.reach) return { type: 'team', team: p.team };
  }
  const f = nearFigure(snow, p, POP.reach);
  return f ? { type: 'figure', fig: f } : null;
}

// 손을 뗀 눈덩이: 광장 눈사람에 올리거나, 놓인 눈덩이와 합체. 했으면 true
export function releaseOnFigure(snow, ball, net) {
  const f = stackTarget(snow, ball);
  if (f) {
    const { id, r } = ball;
    net.figureAddBall(f.id, r).then((ok) => { if (ok) net.ballRemove(id); });
    return true;
  }
  const under = mergeTarget(snow, ball);
  if (under) {
    const top = ball.id, bottom = under.id;
    net.figureCreate(bottom, { x: round(under.x), z: round(under.z), balls: [under.r, ball.r], deco: {} })
      .then((ok) => { if (ok) { net.ballRemove(top); net.ballRemove(bottom); } });
    return true;
  }
  return false;
}
const round = (v) => Math.round(v * 100) / 100;

// 1/60초마다: 소품 줍기·꾸미기(행동 버튼을 막 눌렀을 때), 맨 위 꺼내기(작은 버튼·B), 부딪히기
// 행동 버튼을 여기서 썼으면 p.holdUsed = true(손을 뗄 때까지 눈을 굴리지 않아요)
// say(글자): 내 머리 위에 짧은 말
export function stepFigures(state, p, input, net, now, say) {
  const snow = state.snow;
  const bag = snow.bag;
  for (const f of snow.figures) pushOutOf(p, f.x, f.z, f.balls[0]);
  if (!input.action) p.holdUsed = false;
  const pushing = snow.balls.some((b) => b.pusher === p.id);
  const inZone = state.zone === 'igloo' || state.zone === 'target' || state.zone === 'drawing';
  if (pushing || inZone) return;

  if (input.actionDown) {
    const i = nearItem(snow, p, now);
    if (i >= 0) {
      p.holdUsed = true;
      if (bag.items.length >= BAG.maxItems) { say('가방이 가득해요'); return; }
      const kind = ITEMS.spots[i].kind;
      snow.items[i] = now; // 내 화면에서는 바로 없어져요
      bag.items.push(kind);
      bag.sel = bag.items.length - 1;
      state.events.push({ type: 'pick', x: ITEMS.spots[i].x, z: ITEMS.spots[i].z });
      net.itemTake(i).then((ok) => {
        if (ok) return;
        const k = bag.items.lastIndexOf(kind); // 친구가 먼저 주웠어요
        if (k >= 0) bag.items.splice(k, 1);
        bag.sel = bag.items.length ? bag.items.length - 1 : null;
      });
      return;
    }
    const f = nearFigure(snow, p);
    const item = bagItem(bag);
    if (f && item) {
      p.holdUsed = true;
      const slot = DECO[item.kind].slot;
      if (f.deco?.[slot] === item.kind) { say('벌써 있어요'); return; }
      bag.items.splice(item.index, 1);
      bag.sel = bag.items.length ? Math.min(item.index, bag.items.length - 1) : null;
      state.events.push({ type: 'decorate', x: f.x, z: f.z, y: figureHeight(f.balls) });
      net.figureDeco(f.id, slot, item.kind).then((res) => {
        if (!res.ok) { bag.items.push(item.kind); return; }        // 눈사람이 없어졌어요
        if (res.prev && res.prev !== item.kind && bag.items.length < BAG.maxItems) bag.items.push(res.prev); // 전 것은 가방으로
      });
      return;
    }
  }

  if (input.alt) {
    const t = popTarget(snow, p);
    if (!t) return;
    if (bag.balls.length >= BAG.maxBalls) { say('가방에 눈덩이가 가득해요'); return; }
    if (t.type === 'team') {
      net.snowmanPop(t.team).then((r) => {
        if (r === null) return;
        bag.balls.push(r);
        state.events.push({ type: 'popBall', x: SNOWMAN.bases[t.team].x, z: SNOWMAN.bases[t.team].z });
      });
    } else {
      const f = t.fig;
      net.figurePop(f.id).then((res) => {
        if (!res) return;
        bag.balls.push(res.r);
        state.events.push({ type: 'popBall', x: f.x, z: f.z });
        if (!res.rest) return;
        // 공이 하나만 남으면 눈사람이 풀려서 그 자리에 눈덩이로, 소품은 내 가방으로
        net.ballCreate({ id: `${p.id}-${snow.nextBallId++}`, x: f.x, z: f.z, y: 0, r: res.rest.bottom, pusher: null, spot: null, roll: null });
        for (const k of Object.values(res.rest.deco || {})) if (DECO[k] && bag.items.length < BAG.maxItems) bag.items.push(k);
      });
    }
  }
}

// 가방에서 눈덩이 꺼내 놓기(내 앞에). 놓을 수 없으면 이유를 돌려줘요.
export function dropBagBall(state, p, index, net) {
  const snow = state.snow;
  const r = snow.bag.balls[index];
  if (r === undefined) return null;
  if (snow.balls.some((b) => b.pusher === p.id)) return '굴리던 눈덩이를 놓고 꺼내요';
  const dist = PLAYER.radius + r + 0.15;
  let x = p.x + Math.sin(p.facing) * dist, z = p.z + Math.cos(p.facing) * dist;
  const d = Math.hypot(x, z), maxR = WORLD.walkRadius - r, minR = WORLD.tower.blockRadius + r;
  if (d > maxR) { x = x / d * maxR; z = z / d * maxR; }
  if (d < minR) return '트리에서 조금 떨어져요';
  const zone = zoneAt(x, z);
  if (zone && SNOWBALL.noSnowZones.includes(zone.id)) return '여기서는 못 꺼내요';
  snow.bag.balls.splice(index, 1);
  net.ballCreate({ id: `${p.id}-${snow.nextBallId++}`, x: round(x), z: round(z), y: 0, r, pusher: null, spot: null, roll: null });
  state.events.push({ type: 'popBall', x, z });
  return '';
}

// 눈사람 공 쌓기: 바닥에서 각 공 가운데 높이
export function figureCenters(balls) {
  const out = [];
  let y = 0;
  balls.forEach((r, i) => {
    if (i > 0) y -= r * SNOWMAN.sink;
    out.push(y + r);
    y += r * 2;
  });
  return out;
}
export function figureHeight(balls) {
  const c = figureCenters(balls);
  return c.length ? c[c.length - 1] + balls[balls.length - 1] : 0;
}

// ================= 그림 =================

const ballGeo = new THREE.SphereGeometry(1, 14, 10);
const snowMat = lambert(COLORS.body);
const inkMat = new THREE.MeshBasicMaterial({ color: COLORS.eye });
const cheekMat = new THREE.MeshBasicMaterial({ color: '#F6A5B0' });
const carrotMat = lambert('#FF8A2A');
const woodMat = lambert('#7A5638');
const scarfMat = lambert(COLORS.xmasRed);
const knitMat = lambert('#3D8BFD');
const canMat = lambert('#C94848');
const canTopMat = lambert('#E9A3A3');
const ringMat = new THREE.MeshBasicMaterial({ color: COLORS.gold, transparent: true, opacity: 0.85, depthWrite: false });
const OUTLINE = 0.045;

// 소품 하나(크기 1 = 공 반지름 1). 땅에 놓인 소품도 같은 모양을 써요.
export function makeDeco(kind) {
  const g = new THREE.Group();
  if (kind === 'carrot') {
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.6, 10), carrotMat);
    c.rotation.x = Math.PI / 2;   // +z(앞)를 향해요
    c.position.z = 0.3;
    g.add(c);
  } else if (kind === 'arms') {
    for (const s of [-1, 1]) {
      const arm = new THREE.Group();
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 1.1, 6), woodMat);
      stick.position.y = 0.55;
      arm.add(stick);
      const twig = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.38, 5), woodMat);
      twig.position.set(0.1 * s, 0.85, 0);
      twig.rotation.z = -0.7 * s;
      arm.add(twig);
      arm.rotation.z = -s * 1.0;     // 옆으로 비스듬히 위로
      arm.position.x = s * 0.85;
      arm.userData.side = s;
      g.add(arm);
    }
  } else if (kind === 'scarf') {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.17, 8, 20), scarfMat);
    ring.rotation.x = Math.PI / 2;
    g.add(ring);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.62, 0.1), scarfMat);
    tail.position.set(0.32, -0.32, 0.62);
    tail.rotation.z = 0.15;
    g.add(tail);
  } else if (kind === 'knit') {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.82, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), knitMat);
    g.add(cap);
    const brim = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.13, 8, 22), snowMat);
    brim.rotation.x = Math.PI / 2;
    g.add(brim);
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), snowMat);
    pom.position.y = 0.92;
    g.add(pom);
  } else if (kind === 'can') {
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.52, 0.8, 16), canMat);
    can.position.y = 0.4;
    g.add(can);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.04, 16), canTopMat);
    top.position.y = 0.81;
    g.add(top);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.04, 6, 20), canTopMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.28;
    g.add(band);
  } else if (kind === 'buttons') {
    for (const [y, z] of [[0.38, 0.92], [0, 1], [-0.38, 0.92]]) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), inkMat);
      b.position.set(0, y, z);
      g.add(b);
    }
  }
  return g;
}

// 광장 눈사람 하나를 그려요(공 + 얼굴 + 소품)
function buildFigure(f) {
  const root = new THREE.Group();
  const balls = f.balls;
  const centers = figureCenters(balls);
  balls.forEach((r, i) => {
    const m = new THREE.Mesh(ballGeo, snowMat);
    const line = addOutline(m);
    line.scale.setScalar(1 + OUTLINE / r);
    m.scale.setScalar(r);
    m.position.y = centers[i];
    m.rotation.y = i * 1.3;
    root.add(m);
  });
  const n = balls.length;
  const top = balls[n - 1], topY = centers[n - 1];
  // 얼굴(늘 있어요): 눈 두 개, 볼, 입 점 세 개 — 앞(+z, 카메라 쪽)을 봐요
  const face = new THREE.Group();
  face.position.y = topY;
  face.scale.setScalar(top);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), inkMat);
    eye.position.set(s * 0.32, 0.22, 0.92);
    face.add(eye);
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), cheekMat);
    cheek.scale.set(1, 0.6, 0.4);
    cheek.position.set(s * 0.56, -0.02, 0.83);
    face.add(cheek);
  }
  for (const a of [-0.22, 0, 0.22]) {
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 4), inkMat);
    dot.position.set(Math.sin(a) * 0.95, -0.3 + Math.abs(a) * 0.35, Math.cos(a) * 0.9);
    face.add(dot);
  }
  root.add(face);
  // 소품
  const deco = f.deco || {};
  const body = n >= 2 ? n - 2 : 0;           // 팔·단추는 머리 바로 아래 공에
  const bodyR = balls[body], bodyY = centers[body];
  if (deco.nose) {
    const g = makeDeco(deco.nose);
    g.scale.setScalar(top); g.position.set(0, topY - top * 0.02, top * 0.88);
    root.add(g);
  }
  if (deco.hat) {
    const g = makeDeco(deco.hat);
    g.scale.setScalar(top);
    g.position.y = topY + top * (deco.hat === 'can' ? 0.62 : 0.5);
    if (deco.hat === 'can') g.rotation.z = 0.12;
    root.add(g);
  }
  if (deco.neck && n >= 2) {
    const g = makeDeco(deco.neck);
    g.scale.setScalar(top);
    g.position.y = topY - top * 0.86;
    root.add(g);
  }
  if (deco.arms) {
    const g = makeDeco(deco.arms);
    g.scale.setScalar(bodyR);
    g.position.y = bodyY + bodyR * 0.15;
    root.add(g);
  }
  if (deco.buttons && n >= 2) {
    const g = makeDeco(deco.buttons);
    g.scale.setScalar(bodyR);
    g.position.y = bodyY;
    root.add(g);
  }
  const shadow = makeShadow(balls[0] * 0.95);
  root.add(shadow);
  root.position.set(f.x, 0, f.z);
  return root;
}

const figKey = (f) => `${f.x},${f.z}|${f.balls.join(',')}|${['nose', 'arms', 'neck', 'hat', 'buttons'].map((k) => f.deco?.[k] || '').join(',')}`;

// now(): 소품이 다시 생겼는지 볼 때 쓰는 시각(친구들과는 서버 시계)
export function createFigureView(scene, snow, fx, now = () => Date.now()) {
  const views = new Map();
  // 땅에 놓인 소품: 금색 고리 위에서 둥실둥실 돌아요
  const itemViews = ITEMS.spots.map((s) => {
    const g = new THREE.Group();
    g.position.set(s.x, 0, s.z);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.56, 28), ringMat.clone());
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.05;
    g.add(ring);
    const item = makeDeco(s.kind);
    const holder = new THREE.Group();
    holder.add(item);
    if (s.kind === 'carrot') { item.rotation.y = 0; item.position.z = -0.3; }
    if (s.kind === 'buttons') item.position.z = -1;
    if (s.kind === 'arms') item.scale.setScalar(0.6);
    else if (s.kind === 'buttons') item.scale.setScalar(1.4);
    else item.scale.setScalar(s.kind === 'carrot' ? 1.2 : 0.5);
    g.add(holder);
    scene.add(g);
    return { g, holder, ring };
  });
  const popped = new Set(); // 처음 그릴 때는 별을 안 터뜨려요

  function draw(elapsed) {
    const alive = new Set();
    for (const f of snow.figures) {
      alive.add(f.id);
      const key = figKey(f);
      let v = views.get(f.id);
      if (v && v.key === key) continue;
      if (v) scene.remove(v.root);
      const root = buildFigure(f);
      scene.add(root);
      if (fx && popped.has(f.id)) fx.stars(f.x, figureHeight(f.balls), f.z + 0.3, 8);
      popped.add(f.id);
      views.set(f.id, { root, key });
    }
    for (const [id, v] of views) if (!alive.has(id)) { scene.remove(v.root); views.delete(id); popped.delete(id); }
    const t = now();
    ITEMS.spots.forEach((s, i) => {
      const v = itemViews[i];
      const on = itemHere(snow, i, t);
      v.g.visible = on;
      if (!on) return;
      v.holder.position.y = 0.55 + Math.sin(elapsed * 2.2 + i) * 0.12;
      v.holder.rotation.y = elapsed * 1.2 + i;
      v.ring.material.opacity = 0.6 + Math.sin(elapsed * 4 + i) * 0.25;
    });
  }
  return { draw };
}
