// 주인공 '털모자 동글이'
// - 놀이 데이터(createPlayerData, stepPlayer): 평범한 자바스크립트 값만 다뤄요.
// - 그림(createPlayerView, drawPlayer): 데이터를 보고 three.js로 그리기만 해요.
import * as THREE from 'three';
import { PLAYER, WORLD, TEAMS, DEFAULTS, COLORS, THROW, EMOTE_TIME, FONTS } from './config.js';
import { lambert, addOutline, makeShadow } from './look.js';
import { ICONS } from './icons.js';

// ---------- 놀이 데이터 ----------
export function createPlayerData(id, options = {}) {
  return {
    id,
    name: options.name ?? '동글이',
    team: options.team ?? DEFAULTS.team,
    hatColor: options.hatColor ?? DEFAULTS.hatColor,
    hatTop: options.hatTop ?? DEFAULTS.hatTop,
    x: options.x ?? 0,
    z: options.z ?? 7.5,    // 트리 남쪽에서 시작(트리와 별이 화면에 다 보이게)
    facing: options.facing ?? Math.PI, // 북쪽을 바라보고 시작
    moving: false,
    walkTime: 0,            // 걸은 시간(통통 튀는 박자)
    prevX: options.x ?? 0,  // 앞 계산 때 위치(부드럽게 그리기용)
    prevZ: options.z ?? 7.5,
    bricks: 0,              // 등에 진 눈벽돌 수(0~3)
    brickCharge: 0,         // 벽돌 만드는 중(0~1)
    ammo: THROW.maxAmmo,    // 남은 눈뭉치
    ammoTimer: 0,           // 다음 눈뭉치까지(초)
    snowHat: 0,             // 눈뭉치에 맞아 생긴 눈 모자 남은 시간(초)
    drawing: false,         // 그리기 켜짐
    drawWidth: 'thin',      // 선 굵기 'thin' / 'thick'
    drawTool: 'pen',        // 그림 눈밭 도구 'pen'(그리기) / 'eraser'(지우개)
    lineId: null,           // 지금 그리는 선
    emote: null,            // 감정 말풍선 { id, at(시각 ms) }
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

// 광장 밖으로 못 나가고, 가운데 트리를 뚫고 지나가지 못하게 해요.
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
  // 모자 꼭지 장식(방울·별·나뭇잎·눈꽃)
  const top = new THREE.Group();
  top.position.y = 1.52;
  body.add(top);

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

  // 머리 위 이름표와 감정 말풍선
  const nameTag = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false, transparent: true }));
  nameTag.renderOrder = 8;
  nameTag.position.y = 2.15;
  root.add(nameTag);
  const bubble = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false, transparent: true }));
  bubble.renderOrder = 9;
  bubble.position.y = 3.05;
  bubble.scale.set(1.1, 1.1, 1);
  bubble.visible = false;
  root.add(bubble);

  return {
    root, body, shadow, bricks, snowCap, scarfMat, hatMat, top, nameTag, bubble,
    team: data.team, hatColor: data.hatColor, hatTop: null, name: null, emoteKey: null,
  };
}

// 꼭지 장식 만들기
const flakeGeo = new THREE.BoxGeometry(0.34, 0.05, 0.05);
export function makeHatTop(id) {
  const g = new THREE.Group();
  if (id === 'star') {
    const shape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.08 : 0.19;
      const x = Math.cos(a) * r, y = Math.sin(a) * r;
      if (i) shape.lineTo(x, y); else shape.moveTo(x, y);
    }
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: false }), lambert('#FFC93C'));
    m.position.set(0, 0.06, -0.04);
    addOutline(m, 1.12);
    g.add(m);
  } else if (id === 'leaf') {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), lambert('#5CC98A'));
    m.scale.set(0.55, 1.2, 0.25);
    m.position.y = 0.1;
    m.rotation.z = -0.5;
    addOutline(m, 1.15);
    g.add(m);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.12, 5), lambert('#3E7D63'));
    g.add(stem);
  } else if (id === 'flake') {
    const mat = lambert('#9FD3F5');
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(flakeGeo, mat);
      m.rotation.z = (i * Math.PI) / 3;
      m.position.y = 0.1;
      g.add(m);
    }
  } else { // 방울
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), lambert('#FFFFFF'));
    addOutline(m, 1.1);
    g.add(m);
  }
  return g;
}

// 이름표 그림
function nameTexture(name, color) {
  const c = document.createElement('canvas');
  const g = c.getContext('2d');
  const font = `40px ${FONTS.round}`;
  g.font = font;
  const w = Math.ceil(g.measureText(name).width) + 56;
  c.width = w; c.height = 64;
  g.font = font;
  g.fillStyle = 'rgba(255,255,255,0.92)';
  g.strokeStyle = COLORS.ink;
  g.lineWidth = 4;
  g.beginPath(); g.roundRect(2, 2, w - 4, 60, 30); g.fill(); g.stroke();
  g.fillStyle = color;
  g.beginPath(); g.arc(26, 32, 9, 0, Math.PI * 2); g.fill();
  g.fillStyle = COLORS.ink;
  g.textBaseline = 'middle';
  g.fillText(name, 42, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return { tex, aspect: w / 64 };
}

// 감정 말풍선 그림(SVG 그림을 미리 불러 둬요)
const emoteImages = {};
for (const id of ['wave', 'smile', 'thumb', 'flake']) {
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
    ICONS[id].replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" ').replace(/currentColor/g, COLORS.ink));
  emoteImages[id] = img;
}
const bubbleTextures = {};
function bubbleTexture(id) {
  if (bubbleTextures[id]) return bubbleTextures[id];
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#FFFFFF'; g.strokeStyle = COLORS.ink; g.lineWidth = 6;
  g.beginPath(); g.arc(64, 58, 50, 0, Math.PI * 2); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(52, 104); g.lineTo(64, 124); g.lineTo(76, 104); g.fill();
  g.beginPath(); g.moveTo(52, 105); g.lineTo(64, 124); g.lineTo(76, 105); g.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const paint = () => { g.drawImage(emoteImages[id], 24, 18, 80, 80); tex.needsUpdate = true; };
  if (emoteImages[id].complete) paint(); else emoteImages[id].addEventListener('load', paint, { once: true });
  bubbleTextures[id] = tex;
  return tex;
}

// alpha: 앞 계산과 이번 계산 사이 어디쯤인지(0~1). 화면이 빨라도 부드럽게 보여요.
export function drawPlayer(view, data, alpha, now = Date.now()) {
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
  if (view.hatTop !== data.hatTop) {
    view.hatTop = data.hatTop;
    view.top.clear();
    view.top.add(makeHatTop(data.hatTop));
  }
  const tagKey = `${data.name}|${data.team}`;
  if (view.name !== tagKey) {
    view.name = tagKey;
    const { tex, aspect } = nameTexture(data.name, TEAMS[data.team].color);
    view.nameTag.material.map?.dispose();
    view.nameTag.material.map = tex;
    view.nameTag.material.needsUpdate = true;
    view.nameTag.scale.set(0.5 * aspect, 0.5, 1);
  }
  view.nameTag.visible = !data.hideName;

  // 감정 말풍선 2초
  const showEmote = data.emote && now - data.emote.at < EMOTE_TIME * 1000;
  view.bubble.visible = !!showEmote;
  if (showEmote) {
    if (view.emoteKey !== data.emote.id) {
      view.emoteKey = data.emote.id;
      view.bubble.material.map = bubbleTexture(data.emote.id);
      view.bubble.material.needsUpdate = true;
    }
    const t = (now - data.emote.at) / 1000;
    const s = 1.1 * Math.min(1, t * 6) * (1 + Math.max(0, 0.15 - t) );
    view.bubble.scale.set(s, s, 1);
  }
}

// ---------- 동글이 고르기 화면의 돌아가는 미리보기 ----------
export function createPreview(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#FFFFFF', '#B9CCE0', 1.9));
  const sun = new THREE.DirectionalLight('#FFFFFF', 1.35);
  sun.position.set(-3, 6, 5);
  scene.add(sun);
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  camera.position.set(0, 1.5, 4.6);
  camera.lookAt(0, 0.85, 0);
  const data = createPlayerData('preview', { x: 0, z: 0 });
  data.hideName = true;
  data.facing = 0;
  const view = createPlayerView(data);
  scene.add(view.root);
  let running = false;
  let last = 0;

  function loop(t) {
    if (!running) return;
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
    last = t;
    data.facing += dt * 0.9;             // 천천히 돌아요
    data.moving = true;
    data.walkTime += dt * 0.5;           // 살짝 통통
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * renderer.getPixelRatio())) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    drawPlayer(view, data, 1);
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  }

  return {
    set(look) { Object.assign(data, look); },
    start() { if (!running) { running = true; last = 0; requestAnimationFrame(loop); } },
    stop() { running = false; },
  };
}
