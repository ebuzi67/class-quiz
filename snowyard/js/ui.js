// 화면 글자(HTML)와 행동 버튼
// actionHint가 '지금 할 일' 하나를 골라요. 버튼과 스페이스는 늘 같은 일을 해요.
import { ACTIONS, MODE_LABEL, TEAMS } from './config.js';
import { zoneAt } from './world.js';
import { ballPushedBy, nearbyFreeBall, nearMyBase, canMakeSnow, snowmanHeightCm } from './snowball.js';

// ---------- 지금 할 일 고르기 (위에서부터 먼저 맞는 것 하나) ----------
// 새 경우를 더할 때: config.js ACTIONS에 글자를 넣고, 여기에 조건 한 줄을 더해요.
export function actionHint(state) {
  const me = state.players[state.me];
  const ball = ballPushedBy(state.snow, me.id);
  if (ball && nearMyBase(ball, me.team)) return 'stack';
  if (ball) return 'pushing';
  if (nearbyFreeBall(state.snow, me)) return 'roll';
  if (canMakeSnow(me.x, me.z)) return 'roll';
  return 'explore';
}

// ---------- 버튼 그림 (이모지 대신 SVG) ----------
const S = 'stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"';
const ICONS = {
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
};

export function createUI() {
  const el = {
    status: document.getElementById('status'),
    height: document.getElementById('team-height'),
    zone: document.getElementById('zone-banner'),
    button: document.getElementById('action'),
    icon: document.getElementById('action-icon'),
    name: document.getElementById('action-name'),
    help: document.getElementById('action-help'),
    keyAction: document.getElementById('key-action'),
  };
  const shown = {};

  function update(state) {
    const me = state.players[state.me];

    const mode = MODE_LABEL[state.mode];
    if (shown.mode !== mode) { shown.mode = mode; el.status.textContent = mode; }

    const team = TEAMS[me.team];
    const cm = snowmanHeightCm(state.snow.snowmen[me.team]);
    const heightText = `${team.name} 눈사람 ${cm}cm`;
    if (shown.height !== heightText) {
      shown.height = heightText;
      el.height.textContent = heightText;
      el.height.style.setProperty('--team', team.color);
    }

    if (shown.zone !== state.zone) {
      shown.zone = state.zone;
      const z = zoneAt(me.x, me.z);
      el.zone.textContent = z ? `${z.name}에 왔어요!` : '';
      el.zone.classList.toggle('show', !!z);
    }

    const kind = actionHint(state);
    if (shown.kind !== kind) {
      const first = shown.kind === undefined;
      shown.kind = kind;
      const a = ACTIONS[kind];
      el.icon.innerHTML = ICONS[a.icon];
      el.name.textContent = a.name;
      el.name.classList.toggle('long', a.name.length > 5); // 긴 이름은 한 줄에 들어가게
      el.help.textContent = a.help;
      el.keyAction.textContent = a.name;
      el.button.dataset.kind = kind;
      if (!first) { // 바뀔 때 살짝 통!
        el.button.classList.remove('pop');
        void el.button.offsetWidth;
        el.button.classList.add('pop');
      }
    }
  }

  return { update };
}
