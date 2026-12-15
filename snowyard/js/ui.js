// 화면 글자(HTML)와 행동 버튼
// actionHint가 '지금 할 일' 하나를 골라요. 버튼과 스페이스는 늘 같은 일을 해요.
import { ACTIONS, MODE_LABEL, TEAMS, IGLOO } from './config.js';
import { zoneAt } from './world.js';
import { ballPushedBy, nearbyFreeBall, nearMyBase, canMakeSnow, snowmanHeightCm } from './snowball.js';
import { canPlaceBrick, nearMyPlot, iglooPercent, IGLOO_TOTAL } from './igloo.js';
import { ICONS } from './icons.js';
import { stackTarget, mergeTarget, nearItem, nearFigure, bagItem, popTarget } from './figure.js';
import { DECO, BAG, ITEMS } from './config.js';
import { LOOK, STORAGE_KEY, BADGES, DEFAULT_BADGE, EMOTES } from './config.js';
import { badgeInfo } from './results.js';
import { sound } from './sound.js';
import { randomNickname, isValidNickname } from './nickname.js';
import { createPreview } from './player.js';

// ---------- 지금 할 일 고르기 (위에서부터 먼저 맞는 것 하나) ----------
// 새 경우를 더할 때: config.js ACTIONS에 글자를 넣고, 여기에 조건 한 줄을 더해요.
export function actionHint(state) {
  const me = state.players[state.me];
  const zone = state.zone;
  const ball = ballPushedBy(state.snow, me.id);
  if (ball && nearMyBase(ball, me.team)) return 'stack';
  if (ball && stackTarget(state.snow, ball)) return 'figureStack';
  if (ball && mergeTarget(state.snow, ball)) return 'merge';
  if (ball) return 'pushing';
  if (zone === 'igloo') {
    if (state.igloos[me.team] >= IGLOO_TOTAL && nearMyPlot(me)) return 'iglooDone';
    if (canPlaceBrick(state, me)) return 'brickPlace';
    if (me.bricks >= IGLOO.carryMax) return 'brickGo';
    return 'brickMake';
  }
  if (zone === 'target') return 'throw';
  if (zone === 'drawing') {
    if (state.room?.settings?.draw === false) return 'drawRest'; // 선생님이 그리기를 껐어요
    if (me.drawTool === 'eraser') return me.drawing ? 'eraseOff' : 'eraseOn';
    return me.drawing ? 'drawOff' : 'drawOn';
  }
  const now = Date.now() + (state.mode === 'online' ? state.clockOffset || 0 : 0);
  if (nearItem(state.snow, me, now) >= 0) return state.snow.bag.items.length >= BAG.maxItems ? 'bagFull' : 'pick';
  if (nearFigure(state.snow, me) && bagItem(state.snow.bag)) return 'decorate';
  if (nearbyFreeBall(state.snow, me)) return 'roll';
  if (canMakeSnow(me.x, me.z)) return 'roll';
  return 'explore';
}

// 도움말 속 {n} 같은 빈칸 채우기
function helpText(kind, state) {
  const me = state.players[state.me];
  let item = '';
  if (kind === 'pick') {
    const now = Date.now() + (state.mode === 'online' ? state.clockOffset || 0 : 0);
    const i = nearItem(state.snow, me, now);
    item = i >= 0 ? DECO[ITEMS.spots[i].kind].name : '';
  } else if (kind === 'decorate') {
    const it = bagItem(state.snow.bag);
    item = it ? DECO[it.kind].name : '';
  }
  return ACTIONS[kind].help.replace('{n}', me.ammo).replace('{item}', item);
}

// 맨 위 꺼내기 버튼을 보여 줄까요?(눈덩이를 굴리지 않고, 그림 눈밭 밖에서 눈사람 옆)
export function canPop(state) {
  const me = state.players[state.me];
  if (state.zone === 'drawing' || state.zone === 'igloo' || state.zone === 'target') return false;
  if (ballPushedBy(state.snow, me.id)) return false;
  return !!popTarget(state.snow, me);
}

export function createUI() {
  const el = {
    status: document.getElementById('status'),
    scoreTeam: document.getElementById('score-team'),
    scoreSnowman: document.getElementById('score-snowman'),
    scoreIgloo: document.getElementById('score-igloo'),
    scoreTarget: document.getElementById('score-target'),
    scoreBox: document.getElementById('score'),
    zone: document.getElementById('zone-banner'),
    button: document.getElementById('action'),
    icon: document.getElementById('action-icon'),
    name: document.getElementById('action-name'),
    help: document.getElementById('action-help'),
    keyAction: document.getElementById('key-action'),
    keyExtra: document.getElementById('key-extra'),
    width: document.getElementById('width-btn'),
    widthName: document.getElementById('width-name'),
    charge: document.getElementById('charge'),
    timer: document.getElementById('timer'),
    timerText: document.getElementById('timer-text'),
    roomBanner: document.getElementById('room-banner'),
    pop: document.getElementById('pop-btn'),
    drawTools: document.getElementById('draw-tools'),
    undo: document.getElementById('draw-undo'),
    clear: document.getElementById('draw-clear'),
    bagCount: document.getElementById('bag-count'),
    bagPanel: document.getElementById('bag-panel'),
  };
  const shown = {};
  // 내 그림 모두 지우기는 두 번 눌러야 해요(실수로 지우지 않게)
  let clearTimer = 0;
  function resetClear() {
    clearTimeout(clearTimer);
    el.clear.classList.remove('sure');
    el.clear.querySelector('em').textContent = '내 그림 지우기';
  }
  el.clear.onclick = () => {
    if (!el.clear.classList.contains('sure')) {
      el.clear.classList.add('sure');
      el.clear.querySelector('em').textContent = '한 번 더 누르면 지워요';
      clearTimeout(clearTimer);
      clearTimer = setTimeout(resetClear, 3000);
      return;
    }
    resetClear();
    drawApp?.drawClear();
  };
  el.undo.onclick = () => drawApp?.drawUndo();
  const set = (key, value, fn) => { if (shown[key] !== value) { shown[key] = value; fn(value); } };

  // toScreen(x, y, z) → { x, y } 화면 좌표(동글이 머리 위 원을 띄울 때)
  function update(state, toScreen) {
    const me = state.players[state.me];

    // 오른쪽 위: '혼자 놀기' 또는 '우리 반 1234 · 12명' / '다시 연결 중'
    const on = state.online;
    const label = state.mode !== 'online' ? MODE_LABEL[state.mode]
      : on.conn === 'reconnecting' ? '다시 연결 중…' : `우리 반 ${on.code} · ${on.count}명`;
    set('mode', label, (v) => {
      el.status.textContent = v;
      el.status.classList.toggle('warn', v.startsWith('다시'));
    });

    // 친구들과: 선생님이 시작하기 전 · 잠깐 멈춤
    const wait = state.mode !== 'online' ? ''
      : state.room?.status === 'lobby' ? '선생님이 시작하면 놀 수 있어요'
        : state.room?.status === 'paused' ? '선생님을 봐요' : '';
    set('wait', wait, (v) => {
      el.roomBanner.textContent = v; el.roomBanner.hidden = !v;
      el.roomBanner.classList.toggle('big', v === '선생님을 봐요'); // 멈춤은 크게
    });

    // 5분 도전: 남은 시간
    const endAt = state.room?.endAt;
    set('timerOn', !!endAt, (v) => { el.timer.hidden = !v; });
    if (endAt) {
      const now = state.room.status === 'paused' ? state.room.pausedAt || Date.now() : Date.now() + (state.clockOffset || 0);
      const left = Math.max(0, Math.ceil((endAt - now) / 1000));
      set('timer', left, (v) => {
        el.timerText.textContent = `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`;
        el.timer.classList.toggle('hurry', v <= 30);
      });
    }

    // 점수판: 내 모둠의 눈사람 키·이글루 완성률·과녁 점수
    const team = TEAMS[me.team];
    set('team', me.team, () => {
      el.scoreTeam.textContent = `${team.name} 모둠`;
      el.scoreBox.style.setProperty('--team', team.color);
    });
    set('snowman', snowmanHeightCm(state.snow.snowmen[me.team]), (v) => { el.scoreSnowman.textContent = `${v}cm`; });
    set('igloo', iglooPercent(state.igloos[me.team]), (v) => { el.scoreIgloo.textContent = `${v}%`; });
    set('target', state.throwing.targetScores[me.team], (v) => { el.scoreTarget.textContent = `${v}점`; });

    set('zone', state.zone, () => {
      const z = zoneAt(me.x, me.z);
      el.zone.textContent = z ? `${z.name}에 왔어요!` : '';
      el.zone.classList.toggle('show', !!z);
    });

    const kind = state.action.kind;
    if (shown.kind !== kind) {
      const first = shown.kind === undefined;
      shown.kind = kind;
      const a = ACTIONS[kind];
      el.icon.innerHTML = ICONS[a.icon];
      el.name.textContent = a.name;
      el.name.classList.toggle('long', a.name.length > 5); // 긴 이름은 한 줄에 들어가게
      el.keyAction.textContent = a.name;
      el.button.dataset.kind = kind;
      if (!first) { // 바뀔 때 살짝 통!
        el.button.classList.remove('pop');
        void el.button.offsetWidth;
        el.button.classList.add('pop');
      }
    }
    set('help', helpText(kind, state), (v) => { el.help.textContent = v; });

    // 그림 눈밭에서만: 도구 버튼(가는 선·굵은 선·지우개), 되돌리기·내 그림 지우기, 키 도움말
    const inDraw = state.zone === 'drawing';
    set('inDraw', inDraw, (v) => {
      el.width.classList.toggle('show', v);
      el.keyExtra.textContent = v ? ' | B = 도구 · Z = 되돌리기' : '';
    });
    const canEdit = inDraw && state.room?.status === 'play' && state.room?.settings?.draw !== false;
    set('drawTools', canEdit, (v) => { el.drawTools.hidden = !v; if (!v) resetClear(); });
    const tool = me.drawTool === 'eraser' ? 'eraser' : me.drawWidth;
    set('width', tool, (v) => {
      el.width.dataset.width = v;
      el.widthName.textContent = v === 'thin' ? '가는 선' : v === 'thick' ? '굵은 선' : '지우개';
    });
    const mine = state.drawing.lines.filter((l) => l.owner === me.id).length;
    set('myLines', mine, (v) => { el.undo.disabled = el.clear.disabled = !v; if (!v) resetClear(); });

    // 눈사람 옆: 맨 위 꺼내기 버튼(터치)과 B 키 도움말
    const pop = !inDraw && state.room?.status === 'play' && canPop(state);
    set('pop', pop, (v) => {
      el.pop.classList.toggle('show', v);
      if (!inDraw) el.keyExtra.textContent = v ? ' | B = 맨 위 꺼내기' : '';
    });

    // 가방: 든 것 수, 열려 있으면 칸 다시 그리기
    const bag = state.snow.bag;
    const n = bag.items.length + bag.balls.length;
    set('bagN', n, (v) => { el.bagCount.textContent = v; el.bagCount.hidden = !v; });
    set('bag', `${bag.balls.join(',')}|${bag.items.join(',')}|${bag.sel}|${el.bagPanel.hidden}`, () => { if (!el.bagPanel.hidden) drawBag(bag); });

    // 벽돌 만드는 중: 동글이 머리 위에 차오르는 원
    const charging = me.brickCharge > 0;
    set('charging', charging, (v) => { el.charge.hidden = !v; });
    if (charging && toScreen) {
      const p = toScreen(me.x, 2.3, me.z);
      el.charge.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -50%)`;
      el.charge.style.setProperty('--p', `${Math.round(me.brickCharge * 360)}deg`);
    }
  }

  return { update };
}

// 가방 칸: 눈덩이(누르면 앞에 꺼내 놓기)와 소품(누르면 꾸밀 것으로 골라요)
let bagApp = null;
let drawApp = null; // 그림 되돌리기·지우기(main.js의 app)
function drawBag(bag) {
  const box = document.getElementById('bag-slots');
  const cells = [];
  bag.balls.forEach((r, i) => {
    cells.push(`<button type="button" class="bag-slot ball" data-ball="${i}" aria-label="눈덩이 꺼내 놓기">
      <i style="--s:${Math.round(22 + Math.min(1.5, r) * 24)}px"></i><span>${Math.round(r * 200)}cm<br>꺼내기</span></button>`);
  });
  for (let i = bag.balls.length; i < BAG.maxBalls; i++) cells.push('<div class="bag-slot empty ball"></div>');
  const sel = bag.items.length ? (bag.sel !== null && bag.sel < bag.items.length ? bag.sel : 0) : -1;
  bag.items.forEach((k, i) => {
    cells.push(`<button type="button" class="bag-slot item${i === sel ? ' on' : ''}" data-item="${i}" aria-label="${DECO[k].name}">
      ${ICONS[k]}<span>${DECO[k].name}</span></button>`);
  });
  for (let i = bag.items.length; i < BAG.maxItems; i++) cells.push('<div class="bag-slot empty"></div>');
  box.innerHTML = cells.join('');
  box.querySelectorAll('[data-ball]').forEach((b) => { b.onclick = () => bagApp?.bagDrop(+b.dataset.ball); });
  box.querySelectorAll('[data-item]').forEach((b) => { b.onclick = () => bagApp?.bagSelect(+b.dataset.item); });
}

// ================= 화면 흐름(첫 화면 → 동글이 고르기 → 놀이 → 결과) =================

// [data-icon="이름"] 자리에 SVG 그림을 넣어요.
export function fillIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((el) => {
    if (!el.dataset.filled) { el.insertAdjacentHTML('afterbegin', ICONS[el.dataset.icon] || ''); el.dataset.filled = '1'; }
  });
}

// ---------- 기기에 저장(localStorage 'snowyard-v1') ----------
export function loadSave() {
  try {
    const v = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (v && typeof v === 'object') return v;
  } catch (_) { /* 저장된 게 망가졌으면 새로 */ }
  return {};
}
export function writeSave(save) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(save)); } catch (_) { /* 저장 못 해도 놀 수는 있어요 */ }
}

// 결과 계산: 배지와 새 기록
export function makeResult(values, best = {}) {
  const keys = ['snowman', 'igloo', 'target'];
  const isNew = {};
  const nextBest = { ...best };
  for (const k of keys) {
    isNew[k] = values[k] > 0 && values[k] > (best[k] || 0);
    nextBest[k] = Math.max(values[k], best[k] || 0);
  }
  const badges = BADGES.filter((b) => b.check(values));
  return { values, best, nextBest, isNew, badges: badges.length ? badges : [DEFAULT_BADGE] };
}

const $ = (id) => document.getElementById(id);

// 결과 화면 눈송이 폭죽: 가운데 아래에서 펑 터져 올라갔다가 살랑살랑 내려와요.
export function snowConfetti(n = 36) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = document.createElement('div');
  box.className = 'confetti';
  box.setAttribute('aria-hidden', 'true');
  const colors = ['#FFFFFF', '#CFE6F7', '#F2C14E', '#F6CFD3'];
  for (let i = 0; i < n; i++) {
    const f = document.createElement('i');
    const a = (Math.random() - 0.5) * 1.6;        // 퍼지는 방향
    const up = 45 + Math.random() * 35;           // 얼마나 높이(vh)
    f.style.setProperty('--x', `${Math.sin(a) * (25 + Math.random() * 25)}vw`);
    f.style.setProperty('--up', `-${up}vh`);
    f.style.setProperty('--rot', `${(Math.random() - 0.5) * 720}deg`);
    f.style.setProperty('--d', `${2.6 + Math.random() * 1.6}s`);
    f.style.setProperty('--delay', `${Math.random() * 0.25}s`);
    f.style.setProperty('--s', `${18 + Math.random() * 22}px`);
    f.style.color = colors[i % colors.length];
    f.innerHTML = ICONS.snowflake;
    box.appendChild(f);
  }
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 5000);
}

// app: main.js가 주는 기능 { startSolo(mode), checkRoom(code), startOnline(code, team), stopGame(), leaveGame(),
//        pause(), resume(), setLook(look), emote(id) }
export function createScreens(app) {
  fillIcons();
  const save = loadSave();
  if (!save.look) save.look = {};
  if (!LOOK.hatColors.includes(save.look.hatColor)) save.look.hatColor = LOOK.hatColors[0];
  if (!LOOK.hatTops.some((t) => t.id === save.look.hatTop)) save.look.hatTop = LOOK.hatTops[0].id;
  if (!isValidNickname(save.name)) save.name = null;
  save.best ||= {};

  const preview = createPreview($('preview'));
  let afterLook = 'mode';   // 동글이 고르기 다음 화면
  let lastMode = 'free';
  let screen = 'title';

  // ---------- 화면 크기에 맞추기 ----------
  // 카드가 화면보다 크면 통째로 줄여서 한눈에 다 보이게 해요 (휴대폰 가로·세로 모두)
  const SCREEN_IDS = ['title', 'look', 'mode', 'room', 'team', 'notice', 'result', 'teamresult'];
  function fitScreen() {
    const box = [...SCREEN_IDS.map((id) => $(`screen-${id}`)), $('menu-panel')].find((s) => !s.hidden);
    if (!box) return;
    // 구석에 붙은 버튼(소리·선생님)은 빼고 가운데 카드만 재요
    const kids = [...box.children].filter((k) => !k.hidden && k.tagName !== 'SCRIPT' && !['fixed', 'absolute'].includes(getComputedStyle(k).position));
    if (!kids.length) return;
    const cs = getComputedStyle(box);
    const hasH = box.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    const hasW = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    // 화면에 실제로 그려진 크기(줌 포함)를 재서 넘치면 그만큼 줄여요. 가운데 정렬이라 위로 넘친 부분은 스크롤로 안 잡혀서 직접 재요
    const measure = () => {  // 여백까지 포함해서 맨 위~맨 아래, 맨 왼쪽~맨 오른쪽을 재요
      let t = Infinity, b = -Infinity, l = Infinity, r = -Infinity;
      for (const k of kids) {
        const q = k.getBoundingClientRect(), m = getComputedStyle(k);
        t = Math.min(t, q.top - (parseFloat(m.marginTop) || 0) * (parseFloat(k.style.zoom) || 1));
        b = Math.max(b, q.bottom + (parseFloat(m.marginBottom) || 0) * (parseFloat(k.style.zoom) || 1));
        l = Math.min(l, q.left); r = Math.max(r, q.right);
      }
      return [b - t, r - l];
    };
    let z = 1;
    // 스크롤되는 카드(결과·메뉴)도 길이를 다 재서 되도록 한 화면에 보여 줘요
    kids.forEach((k) => { k.style.zoom = ''; k.style.maxHeight = 'none'; });
    for (let i = 0; i < 4; i++) {
      const [h, w] = measure();
      const r = Math.min(hasH / h, hasW / w);
      if (r >= 0.995 && r <= 1.005) break;
      const nz = Math.max(0.45, Math.min(1, z * r));
      if (Math.abs(nz - z) < 0.002) break;
      z = nz;
      kids.forEach((k) => { k.style.zoom = z === 1 ? '' : z.toFixed(3); });
    }
    // 반올림으로 살짝 넘치면 한 번 더 조금 줄여요
    if (z < 1 && measure()[0] > hasH) { z = Math.max(0.45, z * 0.98); kids.forEach((k) => { k.style.zoom = z.toFixed(3); }); }
    // 줄여도 넘치는 아주 작은 화면이면 그 안에서 스크롤해요 (줌이 들어간 길이라 z로 나눠요)
    kids.forEach((k) => { k.style.maxHeight = z < 1 ? `${Math.floor(hasH / z)}px` : ''; });
  }
  let fitAsk = 0;
  const askFit = () => { cancelAnimationFrame(fitAsk); fitAsk = requestAnimationFrame(fitScreen); };
  addEventListener('resize', askFit);
  addEventListener('orientationchange', () => setTimeout(askFit, 200));
  if (window.visualViewport) visualViewport.addEventListener('resize', askFit);
  // 글자·버튼이 바뀌어 카드 크기가 달라져도 다시 맞춰요
  new MutationObserver(askFit).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'class'], characterData: true });
  document.fonts?.ready?.then(askFit);

  function show(name) {
    screen = name;
    document.body.dataset.screen = name;
    for (const id of ['title', 'look', 'mode', 'room', 'team', 'notice', 'result', 'teamresult']) $(`screen-${id}`).hidden = id !== name;
    $('menu-panel').hidden = name !== 'menu';
    if (name === 'look') preview.start(); else preview.stop();
    if (name !== 'play') { $('emote-panel').hidden = true; $('bag-panel').hidden = true; }
    askFit();
  }

  // ---------- 동글이 고르기 ----------
  const colorBox = $('hat-colors');
  LOOK.hatColors.forEach((c) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.style.background = c;
    b.dataset.color = c;
    b.setAttribute('aria-label', '모자 색');
    b.onclick = () => { save.look.hatColor = c; refreshLook(); };
    colorBox.appendChild(b);
  });
  const topBox = $('hat-tops');
  LOOK.hatTops.forEach((t) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.top = t.id;
    b.innerHTML = `<span data-icon="${t.id === 'flake' ? 'flake' : t.id}"></span>${t.name}`;
    b.onclick = () => { save.look.hatTop = t.id; refreshLook(); };
    topBox.appendChild(b);
  });
  fillIcons(topBox);

  function refreshLook() {
    colorBox.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.color === save.look.hatColor));
    topBox.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.top === save.look.hatTop));
    $('nickname').textContent = save.name;
    preview.set({ hatColor: save.look.hatColor, hatTop: save.look.hatTop });
  }
  $('btn-dice').onclick = () => {
    save.name = randomNickname();
    const d = $('btn-dice');
    d.classList.remove('roll'); void d.offsetWidth; d.classList.add('roll');
    refreshLook();
  };
  $('btn-look-done').onclick = () => {
    save.done = true;
    writeSave(save);
    app.setLook({ ...save.look, name: save.name });
    if (afterLook === 'play') { show('play'); app.resume(); } else if (afterLook === 'room') openRoom(); else show(afterLook);
  };
  function openLook(next) {
    afterLook = next;
    if (!save.name) save.name = randomNickname();
    refreshLook();
    show('look');
  }

  // ---------- 첫 화면 ----------
  $('btn-solo').onclick = () => {
    if (save.done) { app.setLook({ ...save.look, name: save.name }); show('mode'); } // 한 번 골랐으면 건너뛰어요
    else openLook('mode');
  };
  $('btn-mode-back').onclick = () => show('title');

  // ---------- 친구들과 놀기: 방 번호 → 모둠 → 광장 ----------
  let online = false;      // 지금 판이 친구들과인지
  let roomCode = '';
  let autoRoom = /^[0-9]{4}$/.test(new URLSearchParams(location.search).get('room') || '')
    ? new URLSearchParams(location.search).get('room') : null; // QR로 들어오면 자동으로 넣어요
  const ROOM_MSG = {
    nofound: '방 번호를 다시 확인해 주세요',
    full: '방이 꽉 찼어요',
    kicked: '이 방에는 다시 들어갈 수 없어요',
  };
  $('btn-online').onclick = () => {
    app.warmUp(); // Firebase를 미리 불러 둬요
    if (save.done) { app.setLook({ ...save.look, name: save.name }); openRoom(); }
    else openLook('room');
  };
  function drawDigits() {
    const cells = $('room-digits').querySelectorAll('b');
    cells.forEach((c, i) => { c.textContent = roomCode[i] || ''; c.classList.toggle('next', i === roomCode.length); });
    $('numpad').querySelector('.ok').disabled = roomCode.length !== 4;
  }
  function roomError(msg) {
    roomCode = '';
    show('room');
    drawDigits();
    $('room-msg').textContent = msg;
    const d = $('room-digits');
    d.classList.remove('shake'); void d.offsetWidth; d.classList.add('shake');
  }
  function openRoom() {
    roomCode = '';
    $('room-msg').textContent = '';
    show('room');
    drawDigits();
    if (autoRoom) { roomCode = autoRoom; autoRoom = null; drawDigits(); submitRoom(); }
  }
  $('numpad').querySelectorAll('button').forEach((b) => {
    b.onclick = () => {
      const n = b.dataset.n;
      if (n === 'del') roomCode = roomCode.slice(0, -1);
      else if (n === 'ok') { if (roomCode.length === 4) submitRoom(); return; }
      else if (roomCode.length < 4) roomCode += n;
      $('room-msg').textContent = '';
      drawDigits();
    };
  });
  addEventListener('keydown', (e) => {
    if (screen !== 'room') return;
    if (/^Digit[0-9]$|^Numpad[0-9]$/.test(e.code) && roomCode.length < 4) roomCode += e.code.slice(-1);
    else if (e.code === 'Backspace') roomCode = roomCode.slice(0, -1);
    else if ((e.code === 'Enter' || e.code === 'NumpadEnter') && roomCode.length === 4) { submitRoom(); return; }
    else return;
    $('room-msg').textContent = '';
    drawDigits();
  });
  $('btn-room-back').onclick = () => show('title');
  $('btn-team-back').onclick = () => openRoom();

  // 연결 중·안내 화면
  let retry = null;
  function notice({ title, text = '', spin = false, solo = false, again = null, home = false }) {
    $('notice-title').textContent = title;
    $('notice-text').textContent = text;
    $('notice-spin').hidden = !spin;
    $('notice-solo').hidden = !solo;
    $('notice-retry').hidden = !again;
    $('notice-home').hidden = !home;
    retry = again;
    show('notice');
  }
  const offline = (again) => notice({
    title: '학교 인터넷에서 연결이 안 돼요.', text: '혼자 놀기로 할까요?', solo: true, again, home: true,
  });
  $('notice-solo').onclick = () => show('mode');
  $('notice-retry').onclick = () => retry && retry();
  $('notice-home').onclick = () => { app.leaveGame(); show('title'); };
  function handleFail(r, again) {
    if (r.reason === 'offline') offline(again);
    else roomError(ROOM_MSG[r.reason] || ROOM_MSG.nofound);
  }

  async function submitRoom() {
    const code = roomCode;
    notice({ title: '방을 찾고 있어요…', spin: true });
    const r = await app.checkRoom(code);
    if (screen !== 'notice') return; // 그사이 다른 화면으로 갔어요
    if (!r.ok) { handleFail(r, () => { roomCode = code; submitRoom(); }); return; }
    roomCode = code;
    show('team');
  }
  const teamBox = $('team-buttons');
  for (const id in TEAMS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.team = id;
    b.style.setProperty('--team', TEAMS[id].color);
    b.innerHTML = `<i aria-hidden="true"></i>${TEAMS[id].name}`;
    b.onclick = () => joinTeam(id);
    teamBox.appendChild(b);
  }
  async function joinTeam(team) {
    const code = roomCode;
    notice({ title: '광장으로 들어가고 있어요…', spin: true });
    const r = await app.startOnline(code, team);
    if (screen !== 'notice') return;
    if (!r.ok) { handleFail(r, () => joinTeam(team)); return; }
    online = true;
    $('menu-stop').hidden = true;  // 친구들과 놀 때는 선생님이 끝내요
    show('play');
  }
  // 선생님이 내보냈거나 방이 닫혔을 때
  let homeTimer = null;
  function kicked(why) {
    online = false;
    app.leaveGame();
    notice(why === 'closed'
      ? { title: '오늘 눈마당은 여기까지!', text: '잠시 뒤 첫 화면으로 돌아가요.', home: true }
      : { title: '선생님이 방에서 내보냈어요', text: '첫 화면으로 돌아가요.', home: true });
    clearTimeout(homeTimer);
    if (why === 'closed') homeTimer = setTimeout(() => { if (screen === 'notice') show('title'); }, 4000);
  }
  const soloStart = (kind) => { online = false; $('menu-stop').hidden = false; lastMode = kind; show('play'); app.startSolo(kind); };
  $('btn-free').onclick = () => soloStart('free');
  $('btn-challenge').onclick = () => soloStart('challenge');

  // ---------- 메뉴(왼쪽 위, Esc) ----------
  function openMenu() { if (screen !== 'play') return; app.pause(); show('menu'); }
  function closeMenu() { show('play'); app.resume(); }
  $('menu-btn').onclick = openMenu;
  $('menu-resume').onclick = closeMenu;
  $('menu-look').onclick = () => openLook('play');
  $('menu-stop').onclick = () => { show('play'); app.resume(); app.stopGame(); };
  $('menu-home').onclick = () => { online = false; app.leaveGame(); show('title'); };
  function applyTouch() {
    const off = save.touch === 'off';
    document.body.classList.toggle('touch-off', off);
    if (save.touch === 'on') document.body.classList.add('touch');
    $('menu-touch-text').textContent = off ? '터치 버튼 켜기' : '터치 버튼 끄기';
  }
  $('menu-touch').onclick = () => {
    const visible = document.body.classList.contains('touch') && !document.body.classList.contains('touch-off');
    save.touch = visible ? 'off' : 'on';
    if (save.touch === 'on') document.body.classList.remove('touch-off');
    writeSave(save);
    applyTouch();
  };
  applyTouch();

  // ---------- 소리 켜고 끄기(첫 화면·메뉴), 기기에 저장 ----------
  function drawSound() {
    const on = sound.enabled;
    for (const id of ['title-sound', 'menu-sound']) {
      const b = $(id);
      b.querySelector('.ic').innerHTML = ICONS[on ? 'sound' : 'mute'];
      b.querySelector('em').textContent = id === 'title-sound' ? (on ? '소리 켜짐' : '소리 꺼짐') : (on ? '소리 끄기' : '소리 켜기');
      b.classList.toggle('off', !on);
    }
  }
  for (const id of ['title-sound', 'menu-sound']) {
    $(id).onclick = () => { sound.setEnabled(!sound.enabled); drawSound(); if (sound.enabled) sound.play('pop'); };
  }
  drawSound();

  // ---------- 가볍게 보기(느린 기기). 너무 느리면 저절로 켜져요 ----------
  function drawLight() { $('menu-light-text').textContent = app.light ? '가볍게 보기 끄기' : '가볍게 보기 켜기'; }
  $('menu-light').onclick = () => { app.setLight(!app.light, true); drawLight(); };
  drawLight();

  // ---------- 홈 화면에 추가 안내(처음 한 번만, 작게) ----------
  const INSTALL_KEY = 'snowyard-install-tip';
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  let tipSeen = true;
  try { tipSeen = !!localStorage.getItem(INSTALL_KEY); } catch (_) { /* 저장이 안 되면 안 띄워요 */ }
  if (!standalone && !tipSeen) {
    $('install-tip').hidden = false;
    try { localStorage.setItem(INSTALL_KEY, '1'); } catch (_) { /* 괜찮아요 */ }
    setTimeout(() => { $('install-tip').hidden = true; }, 12000);
  }
  $('install-ok').onclick = () => { $('install-tip').hidden = true; };

  // ---------- 감정 버튼(오른쪽 위, 키보드 1~4) ----------
  $('emote-btn').onclick = () => { $('emote-panel').hidden = !$('emote-panel').hidden; $('bag-panel').hidden = true; };
  // 가방(키보드 E)
  bagApp = app;
  drawApp = app;
  addEventListener('keydown', (e) => { if (e.code === 'KeyZ' && !e.repeat && screen === 'play') app.drawUndo(); });
  const toggleBag = () => {
    const p = $('bag-panel');
    p.hidden = !p.hidden;
    $('emote-panel').hidden = true;
    if (!p.hidden) drawBag(app.bag);
  };
  $('bag-btn').onclick = toggleBag;
  $('bag-close').onclick = () => { $('bag-panel').hidden = true; };
  addEventListener('keydown', (e) => { if (e.code === 'KeyE' && !e.repeat && screen === 'play') toggleBag(); });
  $('emote-panel').querySelectorAll('button').forEach((b) => {
    b.onclick = () => { app.emote(b.dataset.emote); $('emote-panel').hidden = true; };
  });
  addEventListener('keydown', (e) => {
    if (e.code === 'Escape') {
      e.preventDefault();
      if (screen === 'play') openMenu(); else if (screen === 'menu') closeMenu();
      return;
    }
    if (screen !== 'play' || e.repeat) return;
    const n = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code);
    if (n >= 0) app.emote(EMOTES[n].id);
  });

  // ---------- 결과 ----------
  function showResult(values, timeUp) {
    const r = makeResult(values, save.best);
    save.best = r.nextBest;
    writeSave(save);
    $('result-title').textContent = timeUp ? '시간 끝! 잘했어요' : '다 했어요! 잘했어요';
    const unit = { snowman: 'cm', igloo: '%', target: '점' };
    for (const el of document.querySelectorAll('.stat')) {
      const k = el.dataset.key;
      el.querySelector('b').textContent = `${r.values[k]}${unit[k]}`;
      el.querySelector('small').textContent = `최고 ${r.nextBest[k]}${unit[k]}`;
      el.classList.toggle('is-new', r.isNew[k]);
    }
    $('badges').innerHTML = r.badges.map((b, i) =>
      `<div class="badge" style="animation-delay:${0.2 + i * 0.15}s"><span data-icon="${b.icon}"></span>${b.name}</div>`).join('');
    fillIcons($('badges'));
    $('btn-again').hidden = online; // 친구들과 놀았으면 '첫 화면'만
    show('result');
    snowConfetti();
  }
  $('btn-again').onclick = () => { show('play'); app.startSolo(lastMode); };

  // 친구들과: 모둠 결과 크게. results = { teams: { 모둠: { snowman, igloo, target, coop, badges } } }
  // waiting: 아직 선생님 결과가 오지 않아 이 기기에서 먼저 계산한 것
  function showTeamResult(results, myTeam, waiting) {
    const teams = results?.teams || {};
    $('team-result-wait').hidden = !waiting;
    $('team-result-list').innerHTML = Object.keys(TEAMS).filter((t) => teams[t]).map((t, i) => {
      const v = teams[t];
      const badges = Object.values(v.badges || {}).map((id) => {
        const b = badgeInfo(id);
        return `<span class="badge"><span class="bi">${ICONS[b.icon] || ''}</span>${b.name}</span>`;
      }).join('');
      return `<div class="team-row${t === myTeam ? ' mine' : ''}" style="--team:${TEAMS[t].color};animation-delay:${0.1 + i * 0.12}s">
        <div class="team-name"><i></i>${TEAMS[t].name}${t === myTeam ? '<em>우리 모둠</em>' : ''}</div>
        <div class="team-nums"><span>${ICONS.snowman}<b>${v.snowman}cm</b></span><span>${ICONS.igloo}<b>${v.igloo}%</b></span><span>${ICONS.throw}<b>${v.target}점</b></span></div>
        <div class="team-badges">${badges}</div>
      </div>`;
    }).join('') || '<p class="hint">아직 기록이 없어요</p>';
    if (screen !== 'teamresult') { show('teamresult'); snowConfetti(); }
  }
  $('btn-teamresult-home').onclick = () => { online = false; app.leaveGame(); show('title'); };
  $('btn-result-home').onclick = () => { online = false; app.leaveGame(); show('title'); };

  show('title');
  return { show, showResult, showTeamResult, kicked, drawLight, get screen() { return screen; }, get online() { return online; }, save };
}
