// 우리반 사계절 극장 — 시작 파일
// config.js의 색·글자·숫자를 화면에 붙이고, 화면 바꾸기·계절·효과를 연결해요.
import { COLORS, FONTS, SIZES, SCREENS, SEASONS, TEXT } from './config.js';
import { initRouter, go } from './router.js';
import { initSeasons, onSeasonChange, seasonIcon } from './season.js';
import { initEffects, setEffectSeason, setEffectsEnabled, effectsEnabled } from './effects.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

function applyTheme() {
  const root = document.documentElement.style;
  root.setProperty('--navy', COLORS.navy);
  root.setProperty('--cream', COLORS.cream);
  root.setProperty('--gold', COLORS.gold);
  root.setProperty('--radius', `${SIZES.radius}px`);
  root.setProperty('--touch', `${SIZES.touch}px`);
  root.setProperty('--font-title', `'${FONTS.title.family}'`);
  root.setProperty('--font-body', `'${FONTS.body.family}'`);
  for (const font of Object.values(FONTS)) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = font.url;
    document.head.append(link);
  }
  $('meta[name="theme-color"]')?.setAttribute('content', COLORS.navy);
}

function fillText() {
  $$('[data-text]').forEach((el) => {
    const value = el.dataset.text.split('.').reduce((o, k) => (o ? o[k] : undefined), TEXT);
    if (typeof value === 'string') el.textContent = value;
  });
  $$('[data-screen-title]').forEach((el) => {
    el.textContent = SCREENS.find((s) => s.id === el.dataset.screenTitle)?.title ?? '';
  });
  $$('[data-screen-desc]').forEach((el) => {
    el.textContent = SCREENS.find((s) => s.id === el.dataset.screenDesc)?.desc ?? '';
  });
  $$('[data-screen-num]').forEach((el) => {
    el.textContent = SCREENS.find((s) => s.id === el.dataset.screenNum)?.num ?? '';
  });
}

function buildMenus() {
  const menu = $('#menu');
  menu.setAttribute('aria-label', TEXT.menuLabel);
  menu.innerHTML = SCREENS.map((s) =>
    `<a href="#${s.id}" data-go="${s.id}"><span class="menu-num">${s.num}</span>${s.title}</a>`).join('');

  $('#rooms').innerHTML = SCREENS.filter((s) => s.id !== 'entrance').map((s) =>
    `<a class="btn btn-room" href="#${s.id}" data-go="${s.id}"><span class="menu-num">${s.num}</span>${s.title}</a>`).join('');

  const seasonButtons = SEASONS.map((s) =>
    `<button type="button" class="btn btn-season-pick" data-set-season="${s.name}" aria-pressed="false">${seasonIcon(s.id)}<span>${s.name}</span></button>`).join('');
  $$('[data-season-picker]').forEach((el) => { el.innerHTML = seasonButtons; });

  // 상영관 계절 진행 표시
  $$('[data-season-track]').forEach((el) => {
    el.innerHTML = SEASONS.map((s, i) =>
      `<button type="button" class="track-step" data-set-season="${s.name}" data-order="${i}" aria-pressed="false"><span class="track-bar"></span><span class="track-name">${s.name}</span></button>`).join('');
  });

  // 장면 담기: 계절 칸 4개
  $$('[data-season-columns]').forEach((el) => {
    el.innerHTML = SEASONS.map((s) => `
      <div class="season-col">
        <button type="button" class="season-col-head" data-set-season="${s.name}" aria-pressed="false">${seasonIcon(s.id)}<span>${s.name}</span></button>
        <div class="slot slot-tall"><span>사진·영상 자리</span><small>${TEXT.empty}</small></div>
      </div>`).join('');
  });
}

function markTrack(season) {
  const index = SEASONS.findIndex((s) => s.id === season.id);
  $$('.track-step').forEach((el) => {
    el.classList.toggle('is-done', Number(el.dataset.order) <= index);
  });
}

let toastTimer = 0;
function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.classList.add('is-show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-show'), 2800);
}

function bindActions() {
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;
    if (action === 'newTheater') go('scenes');
    else toast(TEXT.soon[action] ?? TEXT.empty);
  });

  const fx = $('#fx-toggle');
  const paint = () => {
    const on = effectsEnabled();
    fx.textContent = on ? TEXT.fxOff : TEXT.fxOn;
    fx.setAttribute('aria-pressed', String(!on));
  };
  fx.addEventListener('click', () => { setEffectsEnabled(!effectsEnabled()); paint(); });
  paint();
}

// 길게 눌러 나오는 메뉴(복사·저장)를 막아요. 글자 입력 칸은 그대로 둬요.
function guardTouch() {
  document.addEventListener('contextmenu', (e) => {
    if (!e.target.closest('input, textarea, [contenteditable="true"]')) e.preventDefault();
  });
  document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });
}

applyTheme();
fillText();
buildMenus();
initEffects($('#effects'));
initSeasons();
onSeasonChange((s) => { setEffectSeason(s); markTrack(s); });
initRouter();
bindActions();
guardTouch();
document.documentElement.classList.add('is-ready');
