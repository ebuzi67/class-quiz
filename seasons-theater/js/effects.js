// 날리는 효과: canvas 한 장에 계절마다 다른 것이 천천히 날려요.
// 봄 꽃잎, 여름 반딧불 빛 점, 가을 낙엽, 겨울 눈.
// 화면이 숨겨지거나(다른 탭·화면 꺼짐) 효과를 끄면 멈춰서 가벼워요.
import { EFFECTS, COLORS, SIZES } from './config.js';

const MAPLE = new Path2D('M0-12 3-5 9-8 7-2 12 0 6 3 8 8 2 6 0 12-2 6-8 8-6 3-12 0-7-2-9-8-3-5Z');
const FADE_SEC = SIZES.seasonFadeMs / 1000;

let canvas, ctx;
let W = 0, H = 0, scale = 1;
let parts = [];
let kind = 'petal';
let palette = null;
let enabled = true;
let running = false;
let raf = 0, last = 0, time = 0;
let cinema = false; // 상영 중: 사진을 가리지 않게 옅고 적게
const SEASON_KINDS = { petal: '#F4A7B9', leaf: '#E58A4E', snow: COLORS.cream };

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

function mix(hexA, hexB, t) {
  const a = parseInt(hexA.slice(1), 16), b = parseInt(hexB.slice(1), 16);
  const ch = (s) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return `rgb(${ch(16)}, ${ch(8)}, ${ch(0)})`;
}

function glowSprite(color) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, COLORS.cream);
  grad.addColorStop(0.18, color);
  grad.addColorStop(0.45, color.replace('rgb(', 'rgba(').replace(')', ', .35)'));
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return c;
}

function makePalette(seasonColor) {
  return {
    main: seasonColor,
    light: mix(seasonColor, COLORS.cream, 0.45),
    dark: mix(seasonColor, COLORS.navy, 0.3),
    gold: COLORS.gold,
    cream: COLORS.cream,
    glowSeason: glowSprite(mix(seasonColor, COLORS.gold, 0.35)),
    glowGold: glowSprite(mix(COLORS.gold, COLORS.cream, 0.2)),
  };
}

function targetCount() {
  const area = W * H;
  return Math.round(EFFECTS.count * (area < 500000 ? 0.7 : 1) * (cinema ? EFFECTS.cinemaFactor : 1));
}

// 새 조각 하나. anywhere가 true면 화면 아무 곳에서, 아니면 위쪽 바깥에서 시작해요.
function spawn(p, anywhere, k = kind) {
  p.kind = k;
  p.fixed = null;
  p.x = rand(0, W);
  p.y = anywhere ? rand(0, H) : rand(-60, -15);
  p.ph = rand(0, Math.PI * 2);
  p.rot = rand(0, Math.PI * 2);
  p.leaving = false;
  switch (k) {
    case 'petal':
      p.size = rand(5, 9) * scale; p.vy = rand(22, 44) * scale; p.sway = rand(14, 30) * scale;
      p.sw = rand(0.6, 1.3); p.vr = rand(-1.2, 1.2); p.flip = rand(1, 2.4);
      p.color = Math.random() < 0.7 ? 'main' : 'light';
      break;
    case 'leaf':
      p.size = rand(0.7, 1.15) * scale; p.vy = rand(30, 58) * scale; p.sway = rand(24, 46) * scale;
      p.sw = rand(0.5, 1); p.vr = rand(-1.6, 1.6); p.flip = rand(0.8, 1.8);
      p.color = pick(['main', 'main', 'gold', 'dark']);
      break;
    case 'snow':
      p.size = rand(1.4, 4) * scale; p.vy = rand(14, 36) * scale * (0.6 + p.size / (4 * scale));
      p.sway = rand(6, 18) * scale; p.sw = rand(0.3, 0.8);
      break;
    case 'firefly':
      if (!anywhere) p.y = rand(H * 0.25, H);
      else p.y = rand(H * 0.15, H);
      p.size = rand(10, 20) * scale; p.speed = rand(10, 24) * scale; p.dir = rand(0, Math.PI * 2);
      p.blink = rand(0.8, 1.8); p.glow = Math.random() < 0.6 ? 'glowSeason' : 'glowGold';
      break;
  }
  return p;
}

function fillParticles() {
  const n = targetCount();
  const normal = parts.filter((p) => !p.burst);
  while (normal.length < n) normal.push(Object.assign(spawn({}, true), { fade: 1 }));
  normal.length = n;
  parts = normal.concat(parts.filter((p) => p.burst));
}

function step(p, dt) {
  // 계절이 바뀌면 옛 조각은 1초 동안 사라지고, 새 조각이 1초 동안 나타나요.
  if (p.leaving) {
    p.fade -= dt / FADE_SEC;
    if (p.fade <= 0) { spawn(p, true); p.fade = 0; }
  } else if (p.fade < 1) {
    p.fade = Math.min(1, p.fade + dt / FADE_SEC);
  }

  if (p.kind === 'firefly') {
    p.dir += rand(-1.5, 1.5) * dt;
    p.x += Math.cos(p.dir) * p.speed * dt;
    p.y += Math.sin(p.dir) * p.speed * dt * 0.7 - 3 * scale * dt;
    if (p.x < -20) p.x = W + 20; else if (p.x > W + 20) p.x = -20;
    if (p.y < H * 0.1) p.dir = Math.abs(p.dir) % Math.PI; // 아래로 돌려요
    if (p.y > H + 20) p.y = H * 0.4;
    return;
  }
  p.y += p.vy * dt;
  p.x += Math.sin(time * p.sw + p.ph) * p.sway * dt + 6 * scale * dt;
  if (p.vr) p.rot += p.vr * dt;
  if (p.y > H + 30 || p.x > W + 40) {
    if (p.burst) { p.dead = true; return; }
    const f = p.fade, leaving = p.leaving;
    spawn(p, false);
    p.fade = leaving ? 0 : f;
  }
}

function draw(p) {
  const a = Math.max(0, Math.min(1, p.fade)) * (cinema && !p.burst ? EFFECTS.cinemaAlpha : 1);
  if (a <= 0) return;
  ctx.save();
  ctx.translate(p.x, p.y);
  switch (p.kind) {
    case 'petal': {
      ctx.globalAlpha = 0.85 * a;
      ctx.rotate(p.rot);
      ctx.scale(1, 0.25 + 0.75 * Math.abs(Math.cos(time * p.flip + p.ph)));
      const s = p.size;
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.quadraticCurveTo(s * 0.95, -s * 0.2, 0, s);
      ctx.quadraticCurveTo(-s * 0.95, -s * 0.2, 0, -s);
      ctx.fillStyle = p.fixed || palette[p.color];
      ctx.fill();
      ctx.globalAlpha = 0.45 * a;
      ctx.beginPath();
      ctx.ellipse(0, -s * 0.25, s * 0.18, s * 0.45, 0, 0, Math.PI * 2);
      ctx.fillStyle = palette.cream;
      ctx.fill();
      break;
    }
    case 'leaf': {
      ctx.globalAlpha = 0.9 * a;
      ctx.rotate(p.rot);
      ctx.scale(p.size * (0.35 + 0.65 * Math.abs(Math.cos(time * p.flip + p.ph))), p.size);
      ctx.fillStyle = p.fixed || palette[p.color];
      ctx.fill(MAPLE);
      ctx.strokeStyle = palette.dark;
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 15); ctx.stroke();
      break;
    }
    case 'snow': {
      ctx.globalAlpha = 0.8 * a;
      ctx.beginPath();
      ctx.arc(0, 0, p.size, 0, Math.PI * 2);
      ctx.fillStyle = palette.cream;
      ctx.fill();
      break;
    }
    case 'firefly': {
      const twinkle = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(time * p.blink * 2 + p.ph));
      ctx.globalAlpha = twinkle * a;
      ctx.globalCompositeOperation = 'lighter';
      const s = p.size;
      ctx.drawImage(palette[p.glow], -s, -s, s * 2, s * 2);
      break;
    }
  }
  ctx.restore();
}

function frame(now) {
  if (!running) return;
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  time += dt;
  ctx.clearRect(0, 0, W, H);
  for (const p of parts) { step(p, dt); draw(p); }
  if (parts.some((p) => p.dead)) parts = parts.filter((p) => !p.dead);
  raf = requestAnimationFrame(frame);
}

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, EFFECTS.maxPixelRatio);
  W = window.innerWidth;
  H = window.innerHeight;
  scale = Math.max(0.75, Math.min(2.2, Math.min(W, H) / 800));
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (palette) fillParticles();
}

function update() {
  const should = enabled && !document.hidden && palette;
  if (should && !running) {
    running = true;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  } else if (!should && running) {
    running = false;
    cancelAnimationFrame(raf);
  }
  if (!enabled) ctx.clearRect(0, 0, W, H);
  canvas.hidden = !enabled;
}

export function initEffects(cv) {
  canvas = cv;
  ctx = canvas.getContext('2d');
  const saved = localStorage.getItem(EFFECTS.storageKey);
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  enabled = saved ? saved === 'on' : !calm;
  resize();
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', update);
  update();
}

export function setEffectSeason(season) {
  kind = season.effect;
  palette = makePalette(season.color);
  if (running && parts.length) {
    parts.forEach((p) => { p.leaving = true; });
  } else {
    parts = [];
    fillParticles();
  }
  update();
}

export function setEffectsEnabled(on) {
  enabled = on;
  localStorage.setItem(EFFECTS.storageKey, on ? 'on' : 'off');
  update();
}

export function effectsEnabled() {
  return enabled;
}

// 상영 중에는 옅고 적게
export function setCinema(on) {
  cinema = on;
  if (palette) fillParticles();
}

// 꽃잎·잎·눈이 한꺼번에 날려요 (개막 때). 화면 밖으로 나가면 사라져요.
export function burst(count = 90) {
  if (!palette) return;
  const kinds = Object.keys(SEASON_KINDS);
  for (let i = 0; i < count; i++) {
    const k = kinds[i % kinds.length];
    const p = spawn({}, false, k);
    p.burst = true;
    p.fade = 1;
    p.y = rand(-H * 0.5, -10);
    p.vy *= 2.2;
    if (k !== 'snow') p.fixed = i % 6 === 1 ? COLORS.gold : SEASON_KINDS[k];
    parts.push(p);
  }
  update();
}
