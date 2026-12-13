// 눈덩이 굴려 모둠 눈사람 쌓기
// - 놀이 데이터(앞부분): three.js 없이 평범한 값만 바꿔요.
//     눈덩이  { id, x, z, r, pusher, y, prevX, prevZ, spot, roll }
//     눈사람  state.snowmen[모둠] = [아래 공 반지름, ..., 맨 위 공 반지름]
//     새 눈 자리 { id, x, z, cooldown }
// - 그림(뒷부분): 데이터를 보고 three.js로 그리기만 해요.
import * as THREE from 'three';
import { SNOWBALL, FRESH_SNOW, SNOWMAN, TEAMS, WORLD, PLAYER, COLORS, FONTS } from './config.js';
import { zoneAt } from './world.js';
import { keepInside, pushOutOf } from './player.js';
import { lambert, addOutline, makeShadow } from './look.js';
import { createBag, releaseOnFigure } from './figure.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// ================= 놀이 데이터 =================

export function createSnowData() {
  const snowmen = {};
  for (const team in TEAMS) snowmen[team] = [];
  return {
    balls: [],
    nextBallId: 1,
    snowmen,
    spots: FRESH_SNOW.spots.map((s, i) => ({ id: i, x: s.x, z: s.z, cooldown: 0 })),
    figures: [],        // 광장 눈사람(figure.js)
    items: {},          // 소품 자리 → 주운 시각
    bag: createBag(),   // 내 가방(나만)
  };
}

// 눈덩이를 밀 때 걷는 속도 계수(0.4~1). helpers: 함께 미는 사람 수(지금은 늘 1명)
export function pushSpeed(r, helpers = 1) {
  if (helpers <= 1 && r > SNOWBALL.heavyRadius) return SNOWBALL.heavyAloneSpeed;
  const f = clamp(SNOWBALL.speedBase - r * SNOWBALL.speedPerRadius, SNOWBALL.speedMin, SNOWBALL.speedMax);
  return helpers > 1 ? Math.min(SNOWBALL.speedMax, f * SNOWBALL.togetherBoost) : f;
}

// 눈사람 키(cm) = 쌓인 눈덩이 지름의 합
export function snowmanHeightCm(radii) {
  return Math.round(radii.reduce((sum, r) => sum + r * 2, 0) * 100);
}

// 여기서 새 눈덩이를 만들 수 있나요?
export function canMakeSnow(x, z) {
  const zone = zoneAt(x, z);
  return !(zone && SNOWBALL.noSnowZones.includes(zone.id));
}

export function ballPushedBy(snow, playerId) {
  return snow.balls.find((b) => b.pusher === playerId) || null;
}

// 이어서 굴릴 수 있는 가까운 눈덩이
export function nearbyFreeBall(snow, p) {
  let best = null, bestGap = SNOWBALL.grabReach;
  for (const b of snow.balls) {
    if (b.pusher || b.roll) continue;
    const gap = Math.hypot(b.x - p.x, b.z - p.z) - b.r - PLAYER.radius;
    if (gap <= bestGap) { best = b; bestGap = gap; }
  }
  return best;
}

// 눈덩이가 내 모둠 받침 가까이(2m 안) 있나요?
export function nearMyBase(ball, team) {
  const base = SNOWMAN.bases[team];
  return !!base && Math.hypot(ball.x - base.x, ball.z - base.z) <= SNOWMAN.stackRange;
}

function frontDistance(r) { return PLAYER.radius + r + SNOWBALL.gap; }

// 눈덩이가 동글이 바로 앞에 올 자리를 계산해요. 벽에 막히면 동글이도 같이 멈춰요.
// (눈덩이 데이터는 바꾸지 않고 자리만 돌려줘요. 바꾸는 건 net이 해요.)
function frontSpot(r, p) {
  const fx = Math.sin(p.facing), fz = Math.cos(p.facing);
  const dist = frontDistance(r);
  let x = p.x + fx * dist, z = p.z + fz * dist;
  const d = Math.hypot(x, z);
  const maxR = WORLD.walkRadius - r;
  const minR = WORLD.tower.blockRadius + r;
  let moved = false;
  if (d > maxR) { x = x / d * maxR; z = z / d * maxR; moved = true; }
  else if (d < minR) {
    if (d < 0.0001) { x = 0; z = minR; } else { x = x / d * minR; z = z / d * minR; }
    moved = true;
  }
  if (moved) {
    p.x = x - fx * dist;
    p.z = z - fz * dist;
    keepInside(p);
  }
  return { x: round(x), z: round(z) };
}
const round = (v) => Math.round(v * 100) / 100;

function newBall(snow, p, net) {
  const at = frontSpot(SNOWBALL.startRadius, p);
  const id = `${p.id}-${snow.nextBallId++}`;
  net.ballCreate({ id, x: at.x, z: at.z, y: 0, r: SNOWBALL.startRadius, pusher: p.id, spot: null, roll: null });
  return snow.balls.find((b) => b.id === id) || null;
}

function grab(ball, p, net) {
  p.facing = Math.atan2(ball.x - p.x, ball.z - p.z); // 눈덩이 쪽을 바라봐요
  net.ballMove(ball.id, { pusher: p.id, ...frontSpot(ball.r, p) });
}

// 손을 뗐을 때: 내 받침 근처면 올리기(맨 위보다 작을 때만), 아니면 그 자리에 두기
function release(snow, ball, p, net) {
  net.ballDrop(ball.id, { x: ball.x, z: ball.z });
  if (!nearMyBase(ball, p.team)) { releaseOnFigure(snow, ball, net); return; } // 광장 눈사람에 올리기·합체
  const { id, r, spot } = ball;
  net.snowmanAdd(p.team, r).then((ok) => {
    if (ok) {                                   // 맨 위로 올라가요.
      net.ballRemove(id);
      if (spot !== null && snow.spots[spot]) snow.spots[spot].cooldown = FRESH_SNOW.respawn;
      return;
    }
    // 맨 위보다 크거나 같으면 올라갔다가 옆으로 굴러 내려와요.
    const b = snow.balls.find((x) => x.id === id);
    if (!b) return;
    const stack = snow.snowmen[p.team];
    const base = SNOWMAN.bases[p.team];
    let dx = b.x - base.x, dz = b.z - base.z;
    const len = Math.hypot(dx, dz);
    if (len < 0.01) { dx = 0; dz = 1; } else { dx /= len; dz /= len; }
    // 미는 사람 쪽이 아니라 옆(60도, 광장 바깥쪽)으로 굴러요.
    const a = (base.x < 0 ? -1 : 1) * Math.PI / 3;
    [dx, dz] = [dx * Math.cos(a) + dz * Math.sin(a), -dx * Math.sin(a) + dz * Math.cos(a)];
    const out = Math.max(SNOWMAN.baseRadius, stack[0] || 0) + b.r + 0.4;
    net.ballMove(id, {
      roll: {
        t: 0, by: p.id,
        fromX: base.x, fromZ: base.z, fromY: stackTopY(stack),
        toX: round(base.x + dx * out), toZ: round(base.z + dz * out),
      },
    });
  });
}

// 받침 바닥에서 눈사람 맨 위까지 높이(m)
export function stackTopY(radii) {
  let y = SNOWMAN.baseHeight;
  radii.forEach((r, i) => { y += r * 2 - (i > 0 ? r * SNOWMAN.sink : 0); });
  return y;
}

// 1/60초마다: 내 동글이의 눈 놀이
// before: 이번 걸음 전 동글이 위치 {x, z}
// net: 함께 쓰는 데이터(눈덩이·눈사람)는 꼭 net을 거쳐 바꿔요.
export function stepSnow(snow, p, input, before, dt, net) {
  for (const b of snow.balls) { b.prevX = b.x; b.prevZ = b.z; } // 부드럽게 그리기용(그림 전용 값)

  let ball = ballPushedBy(snow, p.id);

  if (ball && !input.action) { release(snow, ball, p, net); ball = null; }

  if (!ball && input.action) {
    const near = canMakeSnow(p.x, p.z) ? nearbyFreeBall(snow, p) : null; // 다른 놀이 구역에선 안 잡아요
    if (near) { grab(near, p, net); ball = near; }
    else if (p.moving && canMakeSnow(p.x, p.z)) ball = newBall(snow, p, net);
  }

  // 동글이는 다른 눈덩이와 눈사람을 뚫고 지나가지 못해요.
  for (const b of snow.balls) if (b !== ball && !b.roll) pushOutOf(p, b.x, b.z, b.r);
  for (const team in SNOWMAN.bases) {
    const base = SNOWMAN.bases[team];
    pushOutOf(p, base.x, base.z, Math.max(SNOWMAN.baseRadius, snow.snowmen[team][0] || 0));
  }

  if (ball) {
    let at = frontSpot(ball.r, p);
    // 새 눈 자리 위인지 보고, 떠나면 그 자리는 30초 쉬어요.
    const spot = snow.spots.find((s) => s.cooldown <= 0 &&
      Math.hypot(at.x - s.x, at.z - s.z) <= FRESH_SNOW.radius);
    if (ball.spot !== null && (!spot || spot.id !== ball.spot) && snow.spots[ball.spot]) {
      snow.spots[ball.spot].cooldown = FRESH_SNOW.respawn;
    }
    // 막혀서 제자리걸음이면 안 커져요: 실제로 움직인 거리만 셈해요.
    const moved = Math.hypot(p.x - before.x, p.z - before.z);
    const boost = spot ? FRESH_SNOW.growBoost : 1;
    const r = Math.min(SNOWBALL.maxRadius, ball.r + moved * SNOWBALL.growPerMeter * boost);
    at = frontSpot(r, p); // 커진 만큼 다시 앞에
    net.ballMove(ball.id, { x: at.x, z: at.z, r: Math.round(r * 1000) / 1000, spot: spot ? spot.id : null });
  }

  // 눈사람에서 굴러 내려오는 눈덩이(굴린 사람이 움직여요)
  for (const b of snow.balls) {
    if (!b.roll || b.roll.by !== p.id) continue;
    const R = { ...b.roll };
    R.t = Math.min(1, R.t + dt / SNOWBALL.rollOffTime);
    const e = R.t * R.t * (3 - 2 * R.t);
    let x = R.fromX + (R.toX - R.fromX) * e;
    let z = R.fromZ + (R.toZ - R.fromZ) * e;
    const y = R.fromY * (1 - R.t * R.t); // 위에서 떨어지듯
    if (R.t >= 1) {
      const d = Math.hypot(x, z), maxR = WORLD.walkRadius - b.r;
      if (d > maxR) { x = x / d * maxR; z = z / d * maxR; }
      net.ballMove(b.id, { x: round(x), z: round(z), y: 0, roll: null });
    } else {
      net.ballMove(b.id, { x: round(x), z: round(z), y: Math.round(y * 100) / 100, roll: R });
    }
  }

  for (const s of snow.spots) if (s.cooldown > 0) s.cooldown = Math.max(0, s.cooldown - dt);
}

// net에서 받은 눈덩이 목록을 놀이 데이터에 옮겨요(부드럽게 그리기용 prevX/prevZ는 지켜요).
// meId를 주면(친구들과): 내가 움직이지 않는 눈덩이는 받은 자리를 목표(tx, tz, ty)로만 두고
// smoothBalls가 조금씩 따라가요(1초에 5번 오는 값이 뚝뚝 끊겨 보이지 않게).
const KEEP = new Set(['prevX', 'prevZ', 'tx', 'tz', 'ty']);
export function applyBalls(snow, list, meId = null) {
  const old = new Map(snow.balls.map((b) => [b.id, b]));
  snow.balls = list.map((b) => {
    const o = old.get(b.id);
    if (!o) return { ...b, prevX: b.x, prevZ: b.z };
    for (const k in o) if (!(k in b) && !KEEP.has(k)) delete o[k];
    const mine = meId && (b.pusher === meId || (b.roll && b.roll.by === meId));
    if (meId && !mine) {
      const { x, z, y, ...rest } = b;
      Object.assign(o, rest);
      o.tx = x; o.tz = z; o.ty = y || 0;
      return o;
    }
    delete o.tx; delete o.tz; delete o.ty;
    return Object.assign(o, b); // 같은 물건을 고쳐 써요(prevX/prevZ는 그대로)
  });
}

// 친구가 움직이는 눈덩이를 목표 자리로 부드럽게(그림 그릴 때마다)
export function smoothBalls(snow, meId, dt) {
  const k = 1 - Math.exp(-12 * dt);
  for (const b of snow.balls) {
    if (b.tx === undefined) continue;
    const dx = b.tx - b.x, dz = b.tz - b.z;
    if (dx * dx + dz * dz > 25) { b.x = b.tx; b.z = b.tz; } // 너무 멀면 바로
    else { b.x += dx * k; b.z += dz * k; }
    b.y = (b.y || 0) + ((b.ty || 0) - (b.y || 0)) * k;
    b.prevX = b.x; b.prevZ = b.z;
    if (Math.abs(dx) < 0.002 && Math.abs(dz) < 0.002) { b.x = b.tx; b.z = b.tz; }
  }
}

// ================= 그림 =================

const ballGeo = new THREE.SphereGeometry(1, 14, 10);
const snowMat = lambert(COLORS.body);
const OUTLINE = 0.045; // 테두리 두께(m)
function outlineFor(mesh, r) { mesh.children[0].scale.setScalar(1 + OUTLINE / r); }

function makeHat(color) {
  const g = new THREE.Group();
  const mat = lambert(color);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.8, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat);
  g.add(cap);
  const brim = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.12, 8, 24), snowMat);
  brim.rotation.x = Math.PI / 2;
  g.add(brim);
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), snowMat);
  pom.position.y = 0.95;
  g.add(pom);
  return g; // 크기 1 = 공 반지름 1에 맞춘 모자
}

function labelTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 112;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return { canvas, tex };
}

function paintLabel(label, teamId, cm) {
  const { canvas, tex } = label;
  const g = canvas.getContext('2d');
  g.clearRect(0, 0, canvas.width, canvas.height);
  g.fillStyle = '#FFFFFF';
  g.strokeStyle = COLORS.ink;
  g.lineWidth = 8;
  g.beginPath(); g.roundRect(6, 6, canvas.width - 12, canvas.height - 12, 28); g.fill(); g.stroke();
  g.fillStyle = TEAMS[teamId].color;
  g.beginPath(); g.arc(46, 56, 20, 0, Math.PI * 2); g.fill();
  g.fillStyle = COLORS.ink;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `54px ${FONTS.round}`;
  g.fillText(`${cm}cm`, 150, 60);
  tex.needsUpdate = true;
}

// 들고 있는 눈덩이가 내 모둠 받침 근처일 때: 올라갈 수 있으면 true, 너무 크면 false, 아니면 null
export function stackHint(snow, p) {
  const ball = ballPushedBy(snow, p.id);
  const base = SNOWMAN.bases[p.team];
  if (!ball || !base) return null;
  if (Math.hypot(ball.x - base.x, ball.z - base.z) > SNOWMAN.hintRange) return null;
  const stack = snow.snowmen[p.team] || [];
  const top = stack[stack.length - 1];
  return top === undefined || ball.r < top;
}

export function createSnowView(scene, snow, fx) {
  // 새 눈 자리(반짝이)
  const spotViews = snow.spots.map((s) => {
    const g = new THREE.Group();
    g.position.set(s.x, 0.04, s.z);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(FRESH_SNOW.radius, 32),
      new THREE.MeshBasicMaterial({ color: '#BFE6FF', transparent: true, opacity: 0.5, depthWrite: false }));
    disc.rotation.x = -Math.PI / 2;
    g.add(disc);
    const sparkles = [];
    for (let i = 0; i < 4; i++) {
      const sp = new THREE.Mesh(new THREE.OctahedronGeometry(0.16),
        new THREE.MeshBasicMaterial({ color: '#FFFFFF' }));
      const a = (i / 4) * Math.PI * 2;
      sp.position.set(Math.cos(a) * 0.8, 0.3, Math.sin(a) * 0.8);
      g.add(sp); sparkles.push(sp);
    }
    scene.add(g);
    return { g, disc, sparkles };
  });

  // 모둠 받침 + 눈사람
  const snowmanViews = {};
  for (const team in SNOWMAN.bases) {
    const b = SNOWMAN.bases[team];
    const root = new THREE.Group();
    root.position.set(b.x, 0, b.z);
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(SNOWMAN.baseRadius, SNOWMAN.baseRadius + 0.1, SNOWMAN.baseHeight, 20),
      lambert(TEAMS[team].color));
    base.position.y = SNOWMAN.baseHeight / 2;
    root.add(base);
    // 나무 테두리
    const rim = new THREE.Mesh(new THREE.TorusGeometry(SNOWMAN.baseRadius + 0.02, 0.07, 6, 28), lambert(COLORS.fence));
    rim.rotation.x = Math.PI / 2;
    rim.position.y = SNOWMAN.baseHeight;
    root.add(rim);
    const balls = new THREE.Group();
    root.add(balls);
    const hat = makeHat(TEAMS[team].color);
    hat.visible = false;
    root.add(hat);
    const label = labelTexture();
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: label.tex, depthTest: false }));
    sprite.scale.set(1.9, 0.83, 1);
    sprite.renderOrder = 5;
    root.add(sprite);
    scene.add(root);
    const shadow = makeShadow(SNOWMAN.baseRadius * 1.15);
    root.add(shadow);
    // 받침 테두리 빛: 올라갈 수 있으면 초록, 너무 크면 빨강
    const glow = new THREE.Mesh(
      new THREE.RingGeometry(SNOWMAN.baseRadius + 0.1, SNOWMAN.baseRadius + 0.6, 40),
      new THREE.MeshBasicMaterial({ color: COLORS.xmasGreen, transparent: true, opacity: 0.9, depthWrite: false }));
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = 0.05;
    glow.visible = false;
    root.add(glow);
    snowmanViews[team] = { root, balls, hat, sprite, label, shadow, glow, rim, key: null, count: null };
  }

  const ballViews = new Map();

  function drawSnowman(team, radii) {
    const v = snowmanViews[team];
    const key = radii.join(',');
    if (v.key === key) return;
    v.key = key;
    v.balls.clear();
    v.bounce = null;
    let y = SNOWMAN.baseHeight, centerY = 0;
    radii.forEach((r, i) => {
      if (i > 0) y -= r * SNOWMAN.sink;
      centerY = y + r;
      const m = new THREE.Mesh(ballGeo, snowMat);
      addOutline(m);
      outlineFor(m, r);
      m.scale.setScalar(r);
      m.position.y = centerY;
      m.rotation.y = i * 1.3;
      v.balls.add(m);
      y += r * 2;
    });
    const top = radii[radii.length - 1];
    v.hat.visible = top !== undefined;
    if (top !== undefined) {
      v.hat.scale.setScalar(top);
      v.hat.position.y = centerY + top * 0.6; // 모자는 늘 맨 위 공에
    }
    v.shadow.scale.setScalar(Math.max(SNOWMAN.baseRadius, radii[0] || 0) * 1.15);
    const topY = top !== undefined ? centerY + top * 1.6 : SNOWMAN.baseHeight;
    v.sprite.position.y = topY + 0.8;
    paintLabel(v.label, team, snowmanHeightCm(radii));
    // 한 층 올라가면 별이 반짝, '+1층'이 톡(처음 그릴 때는 빼고)
    if (v.count !== null && radii.length > v.count && fx) {
      fx.stars(v.root.position.x, topY - 0.3, v.root.position.z + 0.4, 9);
      fx.pop('+1층', v.root.position.x, topY, v.root.position.z);
      // 새 공이 위에서 '통' 떨어져 살짝 찌그러졌다 돌아와요.
      const m = v.balls.children[v.balls.children.length - 1];
      v.bounce = { t: 0, mesh: m, y: m.position.y, r: top, hatY: v.hat.position.y };
    }
    v.count = radii.length;
  }

  // hint: { team, ok } 받침 테두리 빛(없으면 null)
  let lastElapsed = null;
  const BOUNCE = 0.55; // 통 튀는 시간(초)
  function bounceSnowman(v, dt) {
    const b = v.bounce;
    b.t += dt;
    const p = Math.min(1, b.t / BOUNCE);
    let dy = 0, sq = 0;
    if (p < 0.35) dy = (1 - p / 0.35) ** 2 * b.r * 1.4;                   // 위에서 떨어지고
    else sq = Math.sin(Math.PI * (p - 0.35) / 0.65) * (1 - p) * 0.55;     // 찌그러졌다 돌아와요
    b.mesh.position.y = b.y + dy - sq * b.r * 0.5;
    b.mesh.scale.set(b.r * (1 + sq * 0.5), b.r * (1 - sq), b.r * (1 + sq * 0.5));
    v.hat.position.y = b.hatY + dy - sq * b.r;
    if (p >= 1) { b.mesh.position.y = b.y; b.mesh.scale.setScalar(b.r); v.hat.position.y = b.hatY; v.bounce = null; }
  }

  function draw(alpha, elapsed, hint = null) {
    const dt = lastElapsed === null ? 0 : Math.min(0.1, elapsed - lastElapsed);
    lastElapsed = elapsed;
    for (const team in snowmanViews) {
      const v = snowmanViews[team];
      const on = !!hint && hint.team === team;
      v.glow.visible = on;
      // 나무 테두리도 같은 색으로 칠해요(멀리서도 잘 보이게)
      v.rim.material.color.set(on ? (hint.ok ? COLORS.xmasGreen : COLORS.xmasRed) : COLORS.fence);
      if (on) {
        v.glow.material.color.set(hint.ok ? COLORS.xmasGreen : COLORS.xmasRed);
        v.glow.material.opacity = 0.75 + Math.sin(elapsed * 6) * 0.2;
      }
    }
    // 새 눈 자리
    snow.spots.forEach((s, i) => {
      const v = spotViews[i];
      const on = s.cooldown <= 0;
      v.g.visible = on;
      if (!on) return;
      v.disc.material.opacity = 0.35 + Math.sin(elapsed * 3 + i) * 0.15;
      v.sparkles.forEach((sp, k) => {
        sp.rotation.y = elapsed * 2 + k;
        sp.position.y = 0.3 + Math.abs(Math.sin(elapsed * 2.5 + k * 1.7 + i)) * 0.5;
      });
    });

    for (const team in snowmanViews) {
      drawSnowman(team, snow.snowmen[team]);
      if (snowmanViews[team].bounce) bounceSnowman(snowmanViews[team], dt);
    }

    // 굴러다니는 눈덩이
    const alive = new Set();
    for (const b of snow.balls) {
      alive.add(b.id);
      let v = ballViews.get(b.id);
      if (!v) {
        const mesh = new THREE.Mesh(ballGeo, snowMat);
        addOutline(mesh);
        const shadow = makeShadow(1);
        scene.add(mesh, shadow);
        v = { mesh, shadow, lastX: b.x, lastZ: b.z };
        ballViews.set(b.id, v);
      }
      const x = b.roll ? b.x : b.prevX + (b.x - b.prevX) * alpha;
      const z = b.roll ? b.z : b.prevZ + (b.z - b.prevZ) * alpha;
      // 굴러간 만큼 공을 돌려요.
      const dx = x - v.lastX, dz = z - v.lastZ;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.0001) {
        const axis = new THREE.Vector3(dz, 0, -dx).normalize();
        v.mesh.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(axis, dist / b.r));
      }
      v.lastX = x; v.lastZ = z;
      v.mesh.scale.setScalar(b.r);
      outlineFor(v.mesh, b.r);
      v.mesh.position.set(x, b.r + (b.y || 0), z);
      v.shadow.scale.setScalar(b.r * 0.95);
      v.shadow.position.set(x, 0.035, z);
      v.mesh.visible = v.shadow.visible = true;
    }
    for (const [id, v] of ballViews) {
      if (!alive.has(id)) { scene.remove(v.mesh, v.shadow); ballViews.delete(id); }
    }
  }

  return { draw };
}
