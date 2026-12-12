// 화면 글자(HTML)와 행동 버튼
// actionHint가 '지금 할 일' 하나를 골라요. 버튼과 스페이스는 늘 같은 일을 해요.
import { ACTIONS, MODE_LABEL, TEAMS, IGLOO } from './config.js';
import { zoneAt } from './world.js';
import { ballPushedBy, nearbyFreeBall, nearMyBase, canMakeSnow, snowmanHeightCm } from './snowball.js';
import { canPlaceBrick, nearMyPlot, iglooPercent, IGLOO_TOTAL } from './igloo.js';

// ---------- 지금 할 일 고르기 (위에서부터 먼저 맞는 것 하나) ----------
// 새 경우를 더할 때: config.js ACTIONS에 글자를 넣고, 여기에 조건 한 줄을 더해요.
export function actionHint(state) {
  const me = state.players[state.me];
  const zone = state.zone;
  const ball = ballPushedBy(state.snow, me.id);
  if (ball && nearMyBase(ball, me.team)) return 'stack';
  if (ball) return 'pushing';
  if (zone === 'igloo') {
    if (state.igloos[me.team] >= IGLOO_TOTAL && nearMyPlot(me)) return 'iglooDone';
    if (canPlaceBrick(state, me)) return 'brickPlace';
    if (me.bricks >= IGLOO.carryMax) return 'brickGo';
    return 'brickMake';
  }
  if (zone === 'target') return 'throw';
  if (zone === 'drawing') return me.drawing ? 'drawOff' : 'drawOn';
  if (nearbyFreeBall(state.snow, me)) return 'roll';
  if (canMakeSnow(me.x, me.z)) return 'roll';
  return 'explore';
}

// 도움말 속 {n} 같은 빈칸 채우기
function helpText(kind, state) {
  const me = state.players[state.me];
  return ACTIONS[kind].help.replace('{n}', me.ammo);
}

// ---------- 버튼 그림 (이모지 대신 SVG) ----------
const S = 'stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"';
export const ICONS = {
  snowflake: `<svg viewBox="0 0 48 48"><g ${S} fill="none">
    <path d="M24 4v40M6.7 14l34.6 20M6.7 34l34.6-20"/>
    <path d="M18 7l6 5 6-5M18 41l6-5 6 5M5 21l8 2-3 7M43 27l-8-2 3-7M5 27l8-2-3-7M43 21l-8 2 3 7"/></g></svg>`,
  snowball: `<svg viewBox="0 0 48 48"><g ${S}>
    <circle cx="24" cy="26" r="15" fill="#fff"/>
    <path d="M16 22a9 9 0 0 1 9-6" fill="none"/>
    <path d="M6 44h36" fill="none"/></g></svg>`,
  pushing: `<svg viewBox="0 0 48 48"><g ${S}>
    <circle cx="28" cy="25" r="14" fill="#fff"/>
    <path d="M4 18h7M2 26h8M4 34h7" fill="none"/>
    <path d="M22 18a8 8 0 0 1 8-3" fill="none"/></g></svg>`,
  snowman: `<svg viewBox="0 0 48 48"><g ${S}>
    <circle cx="24" cy="34" r="10" fill="#fff"/>
    <circle cx="24" cy="17" r="7" fill="#fff"/>
    <path d="M16 11h16M19 11a5 5 0 0 1 10 0" fill="currentColor"/>
    <path d="M24 1v4M21 3l3-3 3 3" fill="none"/></g></svg>`,
  brick: `<svg viewBox="0 0 48 48"><g ${S}>
    <rect x="6" y="14" width="36" height="22" rx="5" fill="#fff"/>
    <path d="M6 25h36M20 14v11M30 25v11" fill="none"/></g></svg>`,
  igloo: `<svg viewBox="0 0 48 48"><g ${S}>
    <path d="M4 40a20 20 0 0 1 40 0z" fill="#fff"/>
    <path d="M18 40v-6a6 6 0 0 1 12 0v6" fill="currentColor"/>
    <path d="M8 30h32M13 21h22" fill="none"/></g></svg>`,
  throw: `<svg viewBox="0 0 48 48"><g ${S}>
    <circle cx="34" cy="14" r="8" fill="#fff"/>
    <path d="M6 42c6-14 14-22 22-26" fill="none" stroke-dasharray="3 6"/></g></svg>`,
  pencil: `<svg viewBox="0 0 48 48"><g ${S}>
    <path d="M10 38l4-12 20-20 8 8-20 20z" fill="#fff"/>
    <path d="M14 26l8 8M30 10l8 8" fill="none"/>
    <path d="M4 44c8 0 12-3 20-3" fill="none"/></g></svg>`,
};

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
  };
  const shown = {};
  const set = (key, value, fn) => { if (shown[key] !== value) { shown[key] = value; fn(value); } };

  // toScreen(x, y, z) → { x, y } 화면 좌표(동글이 머리 위 원을 띄울 때)
  function update(state, toScreen) {
    const me = state.players[state.me];

    set('mode', MODE_LABEL[state.mode], (v) => { el.status.textContent = v; });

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

    // 그림 눈밭에서만: 선 굵기 버튼(터치)과 B 키 도움말
    const inDraw = state.zone === 'drawing';
    set('inDraw', inDraw, (v) => {
      el.width.classList.toggle('show', v);
      el.keyExtra.textContent = v ? ' | B = 선 굵기' : '';
    });
    set('width', me.drawWidth, (v) => {
      el.width.dataset.width = v;
      el.widthName.textContent = v === 'thin' ? '가는 선' : '굵은 선';
    });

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
