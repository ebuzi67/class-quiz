// 이글루 짓기 (이글루 마당, 동쪽)
// - 놀이 데이터: state.igloos[모둠] = 붙인 벽돌 수(0~40), 동글이 data.bricks(등에 진 벽돌), data.brickCharge
// - 그림: 데이터를 보고 모둠 터·벽돌·흐린 다음 자리·완성 불빛을 그려요.
import * as THREE from 'three';
import { IGLOO, TEAMS, COLORS } from './config.js';
import { lambert, makeShadow } from './look.js';
import { pushOutOf } from './player.js';

export const IGLOO_TOTAL = IGLOO.layers.reduce((a, b) => a + b, 0); // 40

// ================= 놀이 데이터 =================
export function createIglooData() {
  const igloos = {};
  for (const team in TEAMS) igloos[team] = 0;
  return igloos;
}

export function iglooPercent(count) {
  return Math.round((count / IGLOO_TOTAL) * 100);
}

// 내 모둠 터 가까이(터 가장자리에서 1.5m 안) 있나요?
export function nearMyPlot(p) {
  const plot = IGLOO.plots[p.team];
  return !!plot && Math.hypot(p.x - plot.x, p.z - plot.z) <= IGLOO.plotRadius + IGLOO.nearRange;
}

// 지금 벽돌을 붙일 수 있나요?
export function canPlaceBrick(state, p) {
  return p.bricks > 0 && nearMyPlot(p) && state.igloos[p.team] < IGLOO_TOTAL;
}

// 1/60초마다
export function stepIgloo(state, p, input, dt, zoneId, net) {
  // 지어진 이글루는 뚫고 지나가지 못해요.
  for (const team in IGLOO.plots) {
    if (state.igloos[team] > 0) {
      const plot = IGLOO.plots[team];
      pushOutOf(p, plot.x, plot.z, IGLOO.domeRadius * 0.95);
    }
  }

  if (zoneId !== 'igloo') { p.brickCharge = 0; return; }

  if (canPlaceBrick(state, p)) {
    p.brickCharge = 0;
    if (input.actionDown) {
      p.bricks -= 1;                      // 흐린 다음 자리에 착! (모둠 이글루는 net을 거쳐요)
      // 혼자 놀 때는 한 번에 2개씩(config.js IGLOO.soloPerPlace)
      net.iglooAdd(p.team, state.mode === 'solo' ? IGLOO.soloPerPlace : 1).then((ok) => {
        if (ok) state.events.push({ type: 'brick', team: p.team });
        else p.bricks += 1;               // 이미 다 지었으면 돌려받아요
      });
    }
    return;
  }

  // 마당 안에서 1초 꾹 = 벽돌 1개 (최대 3개)
  if (input.action && p.bricks < IGLOO.carryMax) {
    p.brickCharge += dt / IGLOO.makeTime;
    if (p.brickCharge >= 1) {
      p.bricks += 1;
      p.brickCharge = 0;
      state.events.push({ type: 'brickMade' });
    }
  } else {
    p.brickCharge = 0;
  }
}

// ================= 그림 =================

// 벽돌 자리 40개: 층마다 둥근 지붕 조각. 1층 정면 = 아치 입구, 3층 = 창문 2칸, 5층 = 꼭대기 뚜껑
function slotList() {
  const slots = [];
  const n = IGLOO.layers.length;
  const dTheta = (Math.PI / 2) / n;
  IGLOO.layers.forEach((count, layer) => {
    const thetaBottom = Math.PI / 2 - layer * dTheta;
    const thetaTop = thetaBottom - dTheta;
    for (let j = 0; j < count; j++) {
      const center = Math.PI / 2 + (j * Math.PI * 2) / count; // j=0 이 정면(남쪽, 카메라 쪽)
      let kind = 'brick';
      if (layer === 0 && j === 0) kind = 'arch';
      else if (layer === IGLOO.windowLayer && (j === 1 || j === count - 1)) kind = 'window';
      else if (layer === n - 1) kind = 'lid';
      slots.push({ layer, j, count, center, thetaTop, thetaBottom, kind });
    }
  });
  return slots;
}
const SLOTS = slotList();

function slotGeometry(slot) {
  const R = IGLOO.domeRadius;
  const lid = slot.kind === 'lid';
  const gapPhi = lid ? 0.02 : 0.06;
  const gapTheta = lid ? 0 : 0.035;
  const len = (Math.PI * 2) / slot.count;
  const tStart = lid ? 0 : slot.thetaTop + gapTheta / 2;
  const tLen = slot.thetaBottom - tStart - gapTheta / 2;
  return new THREE.SphereGeometry(R, Math.max(3, Math.round(24 / slot.count) + 2), 3,
    slot.center - len / 2 + gapPhi / 2, len - gapPhi, tStart, tLen);
}

function archGeometry() {
  // 반원 터널(입구). 원기둥의 위 절반을 눕혀서 남쪽으로 내밀어요.
  const g = new THREE.CylinderGeometry(0.62, 0.62, 1.0, 14, 1, true, Math.PI / 2, Math.PI);
  g.rotateX(Math.PI / 2);
  g.translate(0, 0, IGLOO.domeRadius - 0.15);
  return g;
}

function windowPose(slot) {
  const R = IGLOO.domeRadius * 1.01;
  const theta = (slot.thetaTop + slot.thetaBottom) / 2;
  const phi = slot.center;
  // three.js 공 좌표: x = -cos(phi) sin(theta), y = cos(theta), z = sin(phi) sin(theta)
  return new THREE.Vector3(-Math.cos(phi) * Math.sin(theta) * R, Math.cos(theta) * R, Math.sin(phi) * Math.sin(theta) * R);
}

function dashedCircleTexture(color) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.strokeStyle = color;
  g.lineWidth = 14;
  g.setLineDash([26, 18]);
  g.lineCap = 'round';
  g.beginPath(); g.arc(128, 128, 118, 0, Math.PI * 2); g.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createIglooView(scene) {
  const geos = SLOTS.map((s) => (s.kind === 'arch' ? archGeometry() : slotGeometry(s)));
  const brickMat = lambert(COLORS.body, { side: THREE.DoubleSide });
  const ghostMat = new THREE.MeshBasicMaterial({ color: COLORS.accent, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide });
  const paneMat = new THREE.MeshBasicMaterial({ color: '#9FD3F5' });
  const paneLitMat = new THREE.MeshBasicMaterial({ color: '#FFB257' });
  const frameMat = new THREE.MeshBasicMaterial({ color: COLORS.outline });

  const views = {};
  for (const team in IGLOO.plots) {
    const plot = IGLOO.plots[team];
    const root = new THREE.Group();
    root.position.set(plot.x, 0, plot.z);

    // 모둠 색 점선 원(지름 4m)
    const ring = new THREE.Mesh(new THREE.PlaneGeometry(IGLOO.plotRadius * 2, IGLOO.plotRadius * 2),
      new THREE.MeshBasicMaterial({ map: dashedCircleTexture(TEAMS[team].color), transparent: true, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.05;
    root.add(ring);
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.35, 20), lambert(TEAMS[team].color));
    dot.rotation.x = -Math.PI / 2;
    dot.position.set(0, 0.05, IGLOO.plotRadius + 0.6);
    root.add(dot);

    const shadow = makeShadow(IGLOO.domeRadius * 1.1);
    shadow.visible = false;
    root.add(shadow);

    // 벽돌 40개(처음엔 숨김)
    const bricks = SLOTS.map((slot, i) => {
      const m = new THREE.Mesh(geos[i], brickMat);
      m.visible = false;
      root.add(m);
      if (slot.kind === 'window') {
        const pos = windowPose(slot);
        const pane = new THREE.Mesh(new THREE.CircleGeometry(0.2, 16), paneMat);
        pane.position.copy(pos);
        pane.lookAt(pos.clone().multiplyScalar(2));
        const frame = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.27, 16), frameMat);
        frame.position.copy(pos).multiplyScalar(1.002);
        frame.lookAt(pos.clone().multiplyScalar(2));
        m.add(pane, frame);
        m.userData.pane = pane;
      }
      return m;
    });

    // 흐린 다음 자리
    const ghost = new THREE.Mesh(geos[0], ghostMat);
    ghost.visible = false;
    ghost.renderOrder = 3;
    root.add(ghost);

    // 완성: 안쪽 주황 불빛 + 반짝
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.7, 16, 12),
      new THREE.MeshBasicMaterial({ color: '#FF9A3C', transparent: true, opacity: 0.85 }));
    glow.position.y = 0.5;
    glow.visible = false;
    root.add(glow);
    const light = new THREE.PointLight('#FF9A3C', 0, 7, 1.5);
    light.position.y = 0.9;
    root.add(light);
    const sparkles = [];
    for (let i = 0; i < 5; i++) {
      const sp = new THREE.Mesh(new THREE.OctahedronGeometry(0.14), new THREE.MeshBasicMaterial({ color: '#FFE08A' }));
      sp.visible = false;
      root.add(sp);
      sparkles.push(sp);
    }

    scene.add(root);
    views[team] = { root, bricks, ghost, glow, light, sparkles, shadow, shown: -1, done: false, pop: 0 };
  }

  // myTeam: 내 모둠, showGhost: 흐린 다음 자리를 보일지
  function draw(state, myTeam, showGhost, elapsed, dt) {
    for (const team in views) {
      const v = views[team];
      const count = state.igloos[team];
      if (v.shown !== count) {
        if (count > v.shown && v.shown >= 0) v.pop = 1; // 착 붙는 느낌
        v.shown = count;
        v.bricks.forEach((m, i) => { m.visible = i < count; m.scale.setScalar(1); });
        v.shadow.visible = count > 0;
        const done = count >= IGLOO_TOTAL;
        v.done = done;
        v.glow.visible = done;
        v.light.intensity = done ? 6 : 0;
        v.sparkles.forEach((s) => { s.visible = done; });
        v.bricks.forEach((m) => { if (m.userData.pane) m.userData.pane.material = done ? paneLitMat : paneMat; });
      }
      if (v.pop > 0 && count > 0) {
        v.pop = Math.max(0, v.pop - dt * 5);
        v.bricks[count - 1].scale.setScalar(1 + v.pop * 0.08);
      }
      const ghostOn = showGhost && team === myTeam && count < IGLOO_TOTAL;
      v.ghost.visible = ghostOn;
      if (ghostOn) {
        v.ghost.geometry = geos[count];
        v.ghost.material.opacity = 0.3 + Math.sin(elapsed * 5) * 0.12;
      }
      if (v.done) {
        // 이글루 안 불빛이 천천히(약 4초에 한 번) 깜빡여요.
        const slow = 0.5 + 0.5 * Math.sin(elapsed * 1.6);
        v.light.intensity = 3.5 + slow * 3.5;
        v.glow.material.opacity = 0.55 + slow * 0.35;
        v.sparkles.forEach((s, k) => {
          const a = elapsed * 1.2 + (k * Math.PI * 2) / v.sparkles.length;
          s.position.set(Math.cos(a) * 2.1, 1.2 + Math.abs(Math.sin(elapsed * 2 + k)) * 1.4, Math.sin(a) * 2.1);
          s.rotation.y = elapsed * 3;
        });
      }
    }
  }

  return { draw };
}
