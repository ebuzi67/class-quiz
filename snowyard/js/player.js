// 주인공 '털모자 동글이'
// - 놀이 데이터(createPlayerData, stepPlayer): 평범한 자바스크립트 값만 다뤄요.
// - 그림(createPlayerView, drawPlayer): 데이터를 보고 three.js로 그리기만 해요.
import * as THREE from 'three';
import { PLAYER, WORLD, TEAMS, DEFAULTS, COLORS, THROW } from './config.js';
import { lambert, addOutline, makeShadow } from './look.js';

// ---------- 놀이 데이터 ----------
export function createPlayerData(id, options = {}) {
  return {
    id,
    name: options.name ?? '동글이',
    team: options.team ?? DEFAULTS.team,
    hatColor: options.hatColor ?? DEFAULTS.hatColor,
    hatTop: options.hatTop ?? DEFAULTS.hatTop,
    x: options.x ?? 0,
    z: options.z ?? 6,      // 시계탑 바로 남쪽에서 시작
    facing: options.facing ?? Math.PI, // 북쪽을 바라보고 시작
    moving: false,
    walkTime: 0,            // 걸은 시간(통통 튀는 박자)
    prevX: options.x ?? 0,  // 앞 계산 때 위치(부드럽게 그리기용)
    prevZ: options.z ?? 6,
    bricks: 0,              // 등에 진 눈벽돌 수(0~3)
    brickCharge: 0,         // 벽돌 만드는 중(0~1)
    ammo: THROW.maxAmmo,    // 남은 눈뭉치
    ammoTimer: 0,           // 다음 눈뭉치까지(초)
    snowHat: 0,             // 눈뭉치에 맞아 생긴 눈 모자 남은 시간(초)
    drawing: false,         // 그리기 켜짐
    drawWidth: 'thin',      // 선 굵기 'thin' / 'thick'
    lineId: null,           // 지금 그리는 선
  };
}

// 1/60초마다 한 번 불러요. speedMul: 눈덩이를 밀 때 느려지는 배수(0~1)
export function stepPlayer(p, input, dt, speedMul = 1) {
  p.prevX = p.x;
  p.prevZ = p.z;

  const mx = input.moveX, mz = input.moveZ;
  const amount = Math.hypot(mx, mz);
  p.moving = amount > 0.01;

  if (p.moving) {
    p.x += mx * PLAYER.speed * speedMul * dt;
    p.z += mz * PLAYER.speed * speedMul * dt;
    // 가는 방향을 부드럽게 바라봐요.
    const target = Math.atan2(mx, mz);
    let diff = target - p.facing;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    p.facing += diff * Math.min(1, PLAYER.turnSpeed * dt);
    p.walkTime += dt * Math.max(0.5, amount);
  } else {
    p.walkTime = 0;
  }

  keepInside(p);
}

// 둥근 물건(눈덩이·받침)을 뚫고 지나가지 못하게 밖으로 밀어내요.
export function pushOutOf(p, cx, cz, radius) {
  const dx = p.x - cx, dz = p.z - cz;
  const d = Math.hypot(dx, dz);
  const min = radius + PLAYER.radius;
  if (d >= min) return;
  if (d < 0.0001) { p.z = cz + min; return; }
  p.x = cx + dx / d * min;
  p.z = cz + dz / d * min;
}

// 광장 밖으로 못 나가고, 시계탑을 뚫고 지나가지 못하게 해요.
export function keepInside(p) {
  const d = Math.hypot(p.x, p.z);
  const maxR = WORLD.walkRadius - PLAYER.radius;
  if (d > maxR) {
    p.x = p.x / d * maxR;
    p.z = p.z / d * maxR;
  }
  const minR = WORLD.tower.blockRadius + PLAYER.radius;
  if (d < minR) {
    if (d < 0.0001) { p.z = minR; p.x = 0; }
    else { p.x = p.x / d * minR; p.z = p.z / d * minR; }
  }
}

// ---------- 그림 ----------
const brickGeo = new THREE.BoxGeometry(0.42, 0.22, 0.3);

export function createPlayerView(data) {
  const root = new THREE.Group();   // 바닥 위치·방향
  const body = new THREE.Group();   // 통통 튀는 부분
  root.add(body);

  // 흰 공 몸(바닥보다 밝은 크림빛 흰색 + 남색 테두리)
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.6, 20, 14), lambert(COLORS.body));
  ball.position.y = 0.6;
  body.add(ball);
  addOutline(ball, 1.07);

  // 까만 점 눈 두 개(앞쪽이 +z)
  const eyeGeo = new THREE.SphereGeometry(0.07, 10, 8);
  const eyeMat = new THREE.MeshBasicMaterial({ color: COLORS.eye });
  for (const sx of [-0.18, 0.18]) {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(sx, 0.8, 0.54);
    body.add(eye);
  }

  // 목도리(도넛) + 늘어진 끝
  const scarfMat = lambert(TEAMS[data.team].color);
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.11, 8, 24), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 0.42;
  body.add(scarf);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.36, 0.08), scarfMat);
  tail.position.set(0.22, 0.26, -0.58);
  tail.rotation.z = 0.2;
  body.add(tail);

  // 털모자(반구) + 테두리 + 꼭지 방울
  const hatMat = lambert(data.hatColor);
  const hat = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), hatMat);
  hat.position.y = 0.98;
  body.add(hat);
  addOutline(hat, 1.08);
  const brim = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.08, 8, 24), lambert('#FFFFFF'));
  brim.rotation.x = Math.PI / 2;
  brim.position.y = 0.98;
  body.add(brim);
  const pompom = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), lambert('#FFFFFF'));
  pompom.position.y = 1.52;
  body.add(pompom);

  // 등에 진 눈벽돌(최대 3개)
  const brickMat = lambert(COLORS.body);
  const bricks = [];
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Mesh(brickGeo, brickMat);
    b.position.set(0, 0.45 + i * 0.24, -0.72);
    b.rotation.y = (i - 1) * 0.12;
    addOutline(b, 1.1);
    b.visible = false;
    body.add(b);
    bricks.push(b);
  }

  // 눈뭉치에 맞으면 머리에 얹히는 눈 모자
  const snowCap = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), lambert(COLORS.snow));
  snowCap.position.y = 1.45;
  snowCap.scale.y = 0.6;
  snowCap.visible = false;
  body.add(snowCap);

  // 발밑 동그란 그림자(진짜 그림자 대신 바닥에 붙인 원)
  const shadow = makeShadow(0.62);
  root.add(shadow);

  return { root, body, shadow, bricks, snowCap, scarfMat, hatMat, team: data.team, hatColor: data.hatColor };
}

// alpha: 앞 계산과 이번 계산 사이 어디쯤인지(0~1). 화면이 빨라도 부드럽게 보여요.
export function drawPlayer(view, data, alpha) {
  view.root.position.set(
    data.prevX + (data.x - data.prevX) * alpha,
    0,
    data.prevZ + (data.z - data.prevZ) * alpha);
  view.root.rotation.y = data.facing;

  // 걸을 때 통통
  const bounce = data.moving
    ? Math.abs(Math.sin(data.walkTime * PLAYER.bounceRate)) * PLAYER.bounceHeight : 0;
  view.body.position.y = bounce;
  const squash = data.moving ? 1 - bounce * 0.25 : 1;
  view.body.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
  view.shadow.scale.setScalar(0.62 * (1 - bounce * 0.8));
  view.bricks.forEach((b, i) => { b.visible = i < data.bricks; });
  view.snowCap.visible = data.snowHat > 0;

  // 모둠·모자 색이 바뀌면 다시 칠하기
  if (view.team !== data.team) {
    view.team = data.team;
    view.scarfMat.color.set(TEAMS[data.team].color);
  }
  if (view.hatColor !== data.hatColor) {
    view.hatColor = data.hatColor;
    view.hatMat.color.set(data.hatColor);
  }
}
