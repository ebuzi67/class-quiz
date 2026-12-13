// 학생 화면(마을): 입장(코드·이름·색) → 3D 마을 + 친구들 실시간 + 가게 + 산타우체국 → 트리 아래 선물.
import * as THREE from 'three';
import './ui/fonts.css';
import './ui/tokens.css';
import './ui/base.css';
import './ui/components.css';
import './ui/entry.css';
import './ui/post.css';
import './ui/opening.css';
import { GiftOpenScene } from './world/giftopen.js';
import { GiftViewer } from './ui/giftview.js';
import { showCountdown } from './ui/countdown.js';
import { parseExtra } from './logic/filter.js';
import { LAYOUT, WARPS } from './config/layout.js';
import { createStage, CameraRig, FpsWatch } from './world/stage.js';
import { buildVillage } from './world/village.js';
import { createSnow } from './world/snow.js';
import { Snowman } from './world/character.js';
import { TapToWalk, Walker, KeyWalk } from './world/walk.js';
import { Hud } from './ui/hud.js';
import { ShopPanel } from './ui/shop.js';
import { showJoin } from './ui/join.js';
import { Others } from './world/others.js';
import { connect, isPractice } from './net/connect.js';
import * as net from './net/classroom.js';
import { PostPanel } from './ui/post.js';
import { buildPostOffice } from './world/postoffice.js';
import { h } from './ui/dom.js';
import { anySheetOpen } from './ui/sheet.js';
import { state, stamp, findOrnament, ornamentCount } from './state.js';
import { buildOrnaments } from './world/ornaments.js';
import { ORNAMENTS } from './config/ornaments.js';
import { PhotoPanel } from './ui/photo.js';
import { sfx } from './sound/sfx.js';

const params = new URLSearchParams(location.search);
// 나: 입장할 때 이름과 색이 정해져요. ?skip은 네트워크 없이 혼자 시험하는 모드(테스트용)
const SOLO = params.has('skip');
const ME = { name: params.get('name') || '은은한 눈송이', hat: '#9AA6C8', scarf: '#2F5DA8', sid: null, code: null };
let db = null;
const room = { roster: {}, looks: {}, meta: {}, gifts: {}, assign: null, mySent: {}, recv: {}, nudge: null };

document.documentElement.dataset.easy = state.settings.easy ? '1' : '0';

const stage = createStage(document.getElementById('scene'));
const { renderer, scene, camera } = stage;
const village = buildVillage(scene, { shadows: !stage.low });
const snow = createSnow(1600);
scene.add(snow.object);
// 숨은 오너먼트 7개 (찾은 것은 처음부터 트리에 걸려 있어요)
const orns = buildOrnaments(scene, village.tree, { found: state.ornaments || [] });

let me = new Snowman({ name: ME.name, hat: ME.hat, scarf: ME.scarf, shadow: !stage.low });
me.setPosition(LAYOUT.spawn.x, LAYOUT.spawn.z);
me.heading = 0; // 처음엔 화면(카메라) 쪽을 봐요
scene.add(me.group);
const walker = new Walker(me, village.colliders);
/** 입장해서 이름·색이 정해지면 내 눈사람을 새로 만들어요 */
function setMe(name, look) {
  Object.assign(ME, { name, hat: look.hat, scarf: look.scarf });
  const pos = me.group.position.clone();
  scene.remove(me.group);
  me = new Snowman({ name, hat: look.hat, scarf: look.scarf, shadow: !stage.low });
  me.setPosition(pos.x, pos.z);
  scene.add(me.group);
  walker.s = me;
  hud.setMe(ME);
}

// 같은 반 친구들
const others = new Others(scene, {
  shadows: false,
  onEmote: (sid, e, group) => place === 'village' && hud.bubble(e, () => screenOf(group, 2.9)),
});

const rig = new CameraRig(camera, scene);
rig.target.copy(me.group.position);

// ── 가벼운 모드
let light = false;
function setLight(on) {
  light = on;
  snow.setCount(on ? 400 : 1400);
  renderer.shadowMap.enabled = !on && !stage.low;
  stage.moon.castShadow = !on && !stage.low;
  renderer.setPixelRatio(on ? 1 : Math.min(devicePixelRatio || 1, 1.5));
  stage.resize();
  scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; });
}
setLight(stage.low || state.settings.light);

// ── UI
const hud = new Hud({
  me: ME,
  onWarp: (k) => warp(k),
  onEmote: (e) => { hud.bubble(e, () => screenOf(me.group, 2.9)); emote = e; emoteCount++; lastSent = 0; },
  onAction: (k) => doAction(k),
  onSettings: (key, on) => {
    if (key === 'sound') sfx.setEnabled(on);
    if (key === 'easy') document.documentElement.dataset.easy = on ? '1' : '0';
    if (key === 'light') setLight(on);
  },
});
const shop = new ShopPanel({ onGoPost: () => enterPost() });
// 받을 수 있는 친구 목록 (나와 결석한 친구는 빼요)
function friends() {
  if (SOLO) return [['d1', '김하늘'], ['d2', '이바다'], ['d3', '박서준']].map(([sid, name]) => ({ sid, name }));
  return Object.entries(room.roster)
    .filter(([sid, r]) => sid !== ME.sid && !r.absent)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([sid, r]) => ({ sid, name: r.name, color: room.looks[sid]?.scarf }));
}
const nameOf = (sid) => room.roster[sid]?.name || friends().find((f) => f.sid === sid)?.name || '친구';
const post = new PostPanel({
  me: ME,
  extraWords: () => parseExtra(room.meta.extraWords),
  friends,
  onGoShop: () => { exitPost(); setTimeout(() => warp('shop'), 350); },
  onToast: (...a) => hud.toast(...a),
  rules: () => {
    if (SOLO) return { mode: 'choose', assigned: null, sendMax: 3, sentCount: state.sent.length, mySentTo: new Set(state.sent.map((g) => g.to)), recv: {}, cap: 3, nudge: null };
    const sentTo = new Set(Object.values(room.mySent).map((gid) => room.gifts[gid]?.to).filter(Boolean));
    return {
      mode: room.meta.mode || 'choose', assigned: room.assign, sendMax: room.meta.sendMax || 1,
      sentCount: Object.keys(room.mySent).length, mySentTo: sentTo, recv: room.recv, cap: room.meta.cap || 3, nudge: room.nudge?.friend || null,
      opened: room.meta.phase === 'opened' || room.meta.phase === 'counting',
    };
  },
  onSend: async (gift) => {
    if (SOLO || !db) { village.addGift({ ...gift, label: nameOf(gift.to) }); return { ok: true }; }
    return net.sendGift(db, ME.code, ME.sid, gift);
  },
});
post.onExit = () => exitPost('tree'); // 보낸 뒤에는 트리 앞으로 가서 내 선물 상자를 봐요

// 혼자 시험 모드에서는 이 기기에서 보낸 선물을 트리 아래에 놓아요
if (SOLO) for (const g of state.sent) village.addGift({ ...g, label: nameOf(g.to) }, { animate: false });

// ── 산타우체국 실내 (처음 들어갈 때 만들어요)
let place = 'village';
let office = null;
const fadeEl = h('div.fade');
document.body.append(fadeEl);
function fade(fn) {
  fadeEl.classList.add('on');
  setTimeout(() => { fn(); requestAnimationFrame(() => fadeEl.classList.remove('on')); }, 300);
}
function enterPost() {
  fade(() => {
    if (!office) office = buildPostOffice({ me: ME });
    office.fit(camera.aspect);
    place = 'post';
    tap.enabled = false;
    hud.setPlace('post');
    hud.setAction('wrap', state.basket.length ? '✉️ 포장 이어서 하기' : '🧺 선물 고르러 가기', true);
    hud.setSecondary('exit', '🚪 마을로 나가기');
    if (stamp('post')) setTimeout(() => hud.stampToast('post'), 600);
    setTimeout(() => {
      hud.bubble(state.basket.length ? '어서 오세요! 바로 포장해 드릴게요' : '먼저 가게에서 선물을 담아 오세요!', () => screenOf(office.santa.group, 3.2), 3200, 'talk');
      post.open(1);
    }, 450);
  });
}
function exitPost(to = 'post') {
  if (place !== 'post') return;
  post.sheet.close(true);
  fade(() => {
    place = 'village';
    tap.enabled = true;
    hud.setPlace('village');
    hud.setSecondary(null);
    warp(to);
    if (to === 'tree') me.heading = Math.PI;
  });
}

function warp(k) {
  const w = WARPS[k];
  walker.warp(w.x, w.z);
  me.heading = Math.PI; // 북쪽(장소 쪽)을 봐요
  if (k === 'post') me.heading = -Math.PI / 2;
  rig.target.copy(me.group.position);
  sfx.click();
}

function doAction(k) {
  if (k === 'shop') {
    if (stamp('shop')) hud.stampToast('shop');
    shop.open(nearShop()?.id);
  } else if (k === 'gopost') warp('post');
  else if (k === 'post') enterPost();
  else if (k === 'exit') exitPost();
  else if (k === 'mygift') openMyGifts();
  else if (k === 'wrap') {
    if (state.basket.length) post.open(post.step >= 1 && post.step <= 3 ? post.step : 1);
    else { exitPost(); setTimeout(() => warp('shop'), 350); }
  } else if (k === 'bell') {
    sfx.bell();
    village.ringBell?.();
    hud.bubble('🔔✨', () => screenOf(new THREE.Vector3(LAYOUT.bell.x, 0, LAYOUT.bell.z), 2.6), 1600);
    if (stamp('bell')) setTimeout(() => hud.stampToast('bell'), 500);
  } else if (k === 'photo') {
    takePhoto();
  }
}

// ── 포토존: 내 눈사람이 화면을 보고, 찰칵! 3D 화면을 찍어 액자 사진으로 보여 줘요
const photo = new PhotoPanel();
let snapWanted = null;
function takePhoto() {
  if (snapWanted) return;
  me.heading = 0;
  walker.goTo?.(me.group.position.x, me.group.position.z);
  hud.bubble('✌️', () => screenOf(me.group, 2.9), 1400);
  // 무대 가운데를 보도록 카메라를 잠깐 옮겨요(여러 명이 함께 찍혀요)
  rig.focus = new THREE.Vector3(LAYOUT.photo.x, 0, LAYOUT.photo.z - 1.2);
  setTimeout(() => {
    snapWanted = (url) => {
      setTimeout(() => { rig.focus = null; }, 600);
      photo.blink();
      const first = stamp('photo');
      setTimeout(() => {
        photo.show(url, {
          name: ME.name, className: room.meta.name || '',
          upload: db && ME.code && ME.sid ? (img) => net.uploadPhoto(db, ME.code, ME.sid, img) : null,
        });
        if (first) setTimeout(() => hud.stampToast('photo'), 700);
      }, 450);
    };
  }, 1000);
}

// 가까이 있는 장소에 따라 하단 버튼이 바뀌어요
const dist = (x, z) => Math.hypot(me.group.position.x - x, me.group.position.z - z);
function nearShop() {
  return LAYOUT.shops.find((s) => dist(s.x, s.z + 3.6) < 3.6);
}
function updateAction() {
  const PO = LAYOUT.postOffice;
  if (room.meta.phase === 'opened' && myGifts().some(([gid]) => !openedIds.has(gid))) hud.setAction('mygift', `🧦 내 선물 열기 · ${myGifts().filter(([gid]) => !openedIds.has(gid)).length}개`, true);
  else if (nearShop()) hud.setAction('shop', '🧺 선물 고르러 가기');
  else if (dist(PO.x + PO.w / 2 + 1.2, PO.z) < 4) hud.setAction('post', '✉️ 우체국 들어가기', state.basket.length > 0);
  else if (dist(LAYOUT.bell.x, LAYOUT.bell.z) < 3) hud.setAction('bell', '🔔 종 울리기');
  else if (dist(LAYOUT.photo.x, LAYOUT.photo.z) < LAYOUT.photo.r + 0.4) hud.setAction('photo', '📸 포토존에서 사진 찍기');
  else if (state.basket.length) hud.setAction('gopost', `✉️ 포장하러 가기 · 선물 ${state.basket.length}개`, true);
  else hud.setAction('shop', '🧺 선물 고르러 가기');
}

// 3D 위치 → 화면 좌표
const v3 = new THREE.Vector3();
function screenOf(objOrVec, up = 0) {
  const cam = place === 'post' && office ? office.camera : place === 'gift' ? giftScene.camera : camera;
  if (objOrVec.isObject3D) objOrVec.getWorldPosition(v3); else v3.copy(objOrVec);
  v3.y += up;
  v3.project(cam);
  if (v3.z > 1) return null;
  const r = renderer.domElement.getBoundingClientRect();
  return { x: r.left + ((v3.x + 1) / 2) * r.width, y: r.top + ((1 - v3.y) / 2) * r.height };
}

// ── 탭해서 걷기
const marker = new THREE.Mesh(
  new THREE.RingGeometry(0.35, 0.5, 20).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0, depthWrite: false }),
);
scene.add(marker);
const tap = new TapToWalk({
  dom: renderer.domElement,
  camera,
  onTarget(x, z) {
    if (anySheetOpen()) return; // 패널이 열려 있으면 걷지 않아요
    hud.closePop();
    const p = walker.goTo(x, z);
    marker.position.set(p.x, 0.05, p.z);
    marker.material.opacity = 0.9;
    marker.scale.setScalar(1);
  },
});

// ── 키보드: 방향키·WASD로 걷기, 엔터·스페이스로 하단 가운데 버튼 누르기
// 입장 화면, 패널, 글쓰기 중에는 움직이지 않아요(글쓰기 중인지는 KeyWalk가 따로 봐요)
const canAct = () => entered && !anySheetOpen() && !document.querySelector('.entry');
const canMove = () => canAct() && place === 'village';
const keys = new KeyWalk({
  canMove,
  onAction: () => {
    if (place === 'gift' && !document.querySelector('.entry')) { viewer.tap(); return; }
    if (!canAct()) return;
    const btn = hud.actionBtn;
    if (btn && btn.offsetParent !== null) btn.click();
  },
});
tap.canDrag = () => canMove(); // 손가락으로 누른 채 끌면 그 방향으로 계속 걸어요
// 마우스 휠·두 손가락으로 마을을 가까이·멀리 봐요
tap.onZoom = (k) => { if (place === 'village' && !anySheetOpen()) rig.zoomBy(k); };

// 우체국 안에서는 "나가는 문"을 누르면 마을로 나가요
const ray = new THREE.Raycaster();
renderer.domElement.addEventListener('pointerup', (e) => {
  if (place === 'gift') { viewer.tap(); return; } // 선물 상자 아무 데나 눌러도 열려요
  if (place !== 'post' || !office) return;
  const r = renderer.domElement.getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), office.camera);
  if (ray.intersectObject(office.doorHit).length) exitPost();
});
window.addEventListener('resize', () => { office?.fit(camera.aspect); giftScene.fit(camera.aspect); });

// ── 선물 열기 ─────────────────────────────────────────────
// 선생님이 "선물 열기"를 누르면 meta.phase가 counting(5초) → opened 로 바뀌어요.
const giftScene = new GiftOpenScene();
giftScene.fit(camera.aspect);
const openedKey = () => `xmas-opened-${ME.code || 'solo'}-${ME.sid || ''}`;
const loadOpened = () => { try { return new Set(JSON.parse(localStorage.getItem(openedKey()) || '[]')); } catch { return new Set(); } };
let openedIds = new Set();
const viewer = new GiftViewer({
  scene: giftScene,
  nameOf: (sid) => nameOf(sid),
  mode: () => room.meta.mode || 'choose',
  openedIds,
  onOpened: (gid) => {
    openedIds.add(gid);
    try { localStorage.setItem(openedKey(), JSON.stringify([...openedIds])); } catch { /* */ }
    updateSock();
  },
  onClose: () => fade(() => { place = 'village'; tap.enabled = true; hud.root.classList.remove('hidden'); sockEl.classList.remove('hidden'); updateSock(); }),
});
const myGifts = () => Object.entries(room.gifts).filter(([, g]) => g.to === ME.sid).sort((a, b) => (a[1].at || 0) - (b[1].at || 0));
const sockEl = h('button.sock.ui.hidden', { 'aria-label': '내 선물 열기', onclick: () => openMyGifts() }, h('span.ic', {}, '🧦'), h('span.tx', {}, '내 선물'));
document.body.append(sockEl);
function updateSock() {
  const mine = myGifts();
  const show = room.meta.phase === 'opened' && entered && place !== 'gift';
  sockEl.classList.toggle('hidden', !show);
  if (!show) return;
  const left = mine.filter(([gid]) => !openedIds.has(gid)).length;
  sockEl.classList.toggle('done', left === 0);
  sockEl.querySelector('.tx').textContent = !mine.length ? '선물을 기다려요' : left ? `내 선물 ${left}개 열기` : `받은 선물 ${mine.length}개 다시 보기`;
}
async function openMyGifts() {
  const mine = myGifts();
  if (!mine.length) { hud.toast('🎁', '아직 받은 선물이 없어요', '선생님께 말씀드리면 금방 도와주실 거예요'); return; }
  sfx.click();
  // 편지는 "선물 열기" 뒤에만 읽을 수 있어요(보안 규칙). 선생님이 숨긴 편지는 못 읽어요.
  const list = await Promise.all(mine.map(async ([gid, g]) => {
    let letter = null;
    try { letter = db ? await db.get(`${net.cls(ME.code)}/letters/${gid}`) : null; } catch { letter = null; }
    return { gid, gift: g, letter };
  }));
  const start = Math.max(0, list.findIndex((x) => !openedIds.has(x.gid)));
  post.sheet.close(true);
  shop.sheet.close(true);
  fade(() => {
    place = 'gift';
    tap.enabled = false;
    document.activeElement?.blur?.(); // 양말 버튼에 남은 키보드 초점을 풀어야 엔터로 상자가 열려요
    hud.closePop();
    hud.root.classList.add('hidden');
    sockEl.classList.add('hidden');
    giftScene.fit(camera.aspect);
    viewer.show(list, start);
  });
}
let lastPhase = null;
function onPhase(phase) {
  if (phase === lastPhase) return;
  const was = lastPhase;
  lastPhase = phase;
  if (phase === 'counting' && was !== null && entered) showCountdown({});
  if (phase === 'opened') {
    if (was === 'counting' || was === 'play') setTimeout(() => hud.toast('🧦', '선물이 열렸어요!', '위쪽 반짝이는 양말을 눌러 내 선물을 열어요'), was === 'counting' ? 1800 : 0);
  }
  if (phase === 'play' && place === 'gift') viewer.close();
  updateSock();
}

// ── 실시간: 내 위치를 친구들에게 보내고(초당 약 6번, 움직일 때만), 친구들 소식을 받아요
let emote = '', emoteCount = 0, lastSent = 0, lastKey = '', heartbeat = 0;
function sendPresence(now) {
  if (!db || !ME.sid) return;
  const p = me.group.position;
  const key = `${p.x.toFixed(2)},${p.z.toFixed(2)},${me.heading.toFixed(2)},${place},${emoteCount}`;
  if (now - lastSent < 160) return;
  if (key === lastKey && now - heartbeat < 8000) return;
  lastSent = now;
  heartbeat = now;
  lastKey = key;
  net.setPresence(db, ME.code, ME.sid, {
    x: +p.x.toFixed(2), z: +p.z.toFixed(2), r: +me.heading.toFixed(2), p: place === 'post' ? 'p' : 'v', e: emote, et: emoteCount,
  }).catch(() => {});
}

function subscribeRoom() {
  const c = net.cls(ME.code);
  db.on(`${c}/roster`, (v) => { room.roster = v || {}; others.setRoster(room.roster); });
  db.on(`${c}/looks`, (v) => { room.looks = v || {}; others.setLooks(room.looks); });
  db.on(`${c}/meta`, (v) => {
    room.meta = v || {};
    onPhase(room.meta.phase || 'play');
    // 선생님이 쉬운 모드를 켜고 끄면 따라가요(학생이 메뉴에서 직접 바꿨으면 그 선택을 지켜요)
    let own = null;
    try { own = localStorage.getItem('xmas-easy-set'); } catch { /* */ }
    if (own == null) document.documentElement.dataset.easy = room.meta.easy ? '1' : '0';
  });
  db.on(`${c}/presence`, (v) => { others.sync(v); hud.setPeople(1 + others.count()); });
  db.on(`${c}/gifts`, (v) => { room.gifts = v || {}; village.syncGifts(room.gifts, nameOf); updateSock(); });
  db.on(`${c}/recv`, (v) => { room.recv = v || {}; });
  db.on(`${c}/sentBy/${ME.sid}`, (v) => { room.mySent = v || {}; });
  // 무작위·마니또: 선생님이 정해 준 짝
  db.on(`${c}/assign/${ME.sid}`, (v) => {
    const before = room.assign;
    room.assign = v || null;
    hud.setPartner(room.assign && room.meta.mode !== 'choose' ? nameOf(room.assign) : null, room.meta.mode === 'manito');
    if (room.assign && room.assign !== before) {
      const n = nameOf(room.assign);
      if (room.meta.mode === 'manito') hud.toast('🤫', `나의 마니또 상대는 ${n}예요`, '비밀이에요! "선물 열기" 때까지 아무에게도 말하지 마요');
      else hud.toast('🎁', `${n}에게 선물을 보내요`, '선생님이 짝을 정해 주었어요');
    }
  });
  // 직접 선택: 선생님의 "채워주기" 추천
  db.on(`${c}/nudges/${ME.sid}`, (v) => {
    const before = room.nudge?.at;
    room.nudge = v || null;
    if (v && v.at !== before && v.friend) hud.toast('🙋', `${nameOf(v.friend)}에게 아직 선물이 없어요`, '선물을 하나 더 보내 줄래요? 우체국에서 맨 위에 보여요');
  });
  db.onDisconnectRemove(`${c}/presence/${ME.sid}`);
  // 다시 연결되면 연결이 끊길 때 지우기를 다시 걸어요
  db.onConnected((on) => { if (on) db.onDisconnectRemove(`${c}/presence/${ME.sid}`); hud.setOnline?.(on); });
}

// ── 입장 화면 → 마을
let entered = false;
function enter() {
  entered = true;
  setTimeout(() => updateSock(), 0);
  tap.enabled = true;
  rig.setView('follow');
  hud.show();
  if (state.settings.sound) sfx.setEnabled(true);
  if (!state.guideSeen) setTimeout(() => hud.openGuide(true), 900);
}
if (SOLO) {
  rig.setView('follow', true);
  enter();
} else {
  rig.setView('overview', true);
  tap.enabled = false;
  connect().then((d) => {
    db = d;
    hud.setPractice(isPractice());
    showJoin({
      db,
      practice: isPractice(),
      initialCode: (params.get('c') || '').replace(/\D/g, '').slice(0, 4) || null,
      onJoined: ({ code, sid, name, look, info }) => {
        Object.assign(ME, { code, sid });
        for (const g of loadOpened()) openedIds.add(g);
        room.roster = info.roster;
        room.meta = info.meta;
        others.mySid = sid;
        setMe(name, look);
        if (info.meta.easy && localStorage.getItem('xmas-easy-set') == null) document.documentElement.dataset.easy = '1';
        subscribeRoom();
        enter();
      },
    });
  }).catch((e) => {
    console.error(e);
    document.body.append(h('div.entry.ui', {}, h('div.card-in', {}, h('div.eyebrow', {}, 'Connection'), h('div.lead', {}, '마을에 연결하지 못했어요. 인터넷을 확인하고 새로고침해 주세요.'), h('button.cta', { onclick: () => location.reload() }, '새로고침'))));
  });
}
if (params.get('view') === 'overview') rig.setView('overview', true);

const fpsEl = document.getElementById('fps');
const fps = new FpsWatch(() => {
  if (params.has('quality') || light) return; // 품질을 직접 정했으면 자동으로 바꾸지 않아요
  setLight(true);
  hud.toast('🍃', '가벼운 모드로 바꿨어요', '이 기기에서 더 부드럽게 움직이도록 눈송이를 줄였어요');
});

const clock = new THREE.Clock();
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;
  // 걷는 방향: 키보드 > 끌기 > 탭한 목표
  const steer = canMove() ? (keys.dir() || tap.drag) : null;
  if (!canMove()) keys.clear();
  walker.update(dt, steer);
  me.update(dt);
  others.update(dt);
  if (entered) sendPresence(performance.now());
  rig.target.copy(me.group.position);
  rig.update(dt);
  village.update(t);
  const boost = orns.update(t); // 오너먼트를 다 찾으면 꼭대기 별이 더 밝아져요
  village.starLight.intensity = 6 + boost * 10;
  village.star.scale.setScalar(1 + boost * 0.3 + boost * Math.sin(t * 3) * 0.06);
  if (marker.material.opacity > 0) {
    marker.material.opacity = Math.max(0, marker.material.opacity - dt * 1.4);
    marker.scale.multiplyScalar(1 + dt * 0.6);
  }
  if (place === 'gift') {
    giftScene.update(t, dt);
    renderer.render(giftScene.scene, giftScene.camera);
  } else if (place === 'post' && office) {
    office.update(t, dt);
    renderer.render(office.scene, office.camera);
  } else {
    if (entered) {
      updateAction();
      // 숨은 오너먼트 줍기
      const got = orns.check(me.group.position.x, me.group.position.z);
      if (got && findOrnament(got)) {
        hud.ornamentToast(got);
        if (ornamentCount() >= ORNAMENTS.length) orns.celebrate(true);
      }
    }
    snow.update(t, rig.look, renderer.domElement.height / renderer.getPixelRatio());
    renderer.render(scene, camera);
    // 사진은 그린 바로 뒤에 찍어야 화면이 비어 있지 않아요
    if (snapWanted) { const f = snapWanted; snapWanted = null; try { f(renderer.domElement.toDataURL('image/jpeg', 0.92)); } catch (e) { console.error(e); } }
  }
  fps.tick(dt);
  if (fpsEl) fpsEl.textContent = `${fps.fps.toFixed(0)} fps · ${renderer.info.render.calls} draws`;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// 테스트용으로 밖에서 볼 수 있게
window.__xmas = { orns, photo, takePhoto, openMyGifts, viewer, giftScene, get me() { return me; }, walker, keys, tap, rig, renderer, village, scene, hud, shop, post, state, others, room, ME, enterPost, exitPost, get db() { return db; }, get place() { return place; } };
