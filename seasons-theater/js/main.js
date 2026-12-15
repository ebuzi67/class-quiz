// 우리반 사계절 극장 — 시작 파일
// config.js의 색·글자·숫자를 화면에 붙이고, 화면 바꾸기·계절·효과·각 화면을 연결해요.
import { COLORS, FONTS, SIZES, SCREENS, SEASONS, TEXT } from './config.js';
import { $, $$, esc, toast } from './ui.js';
import { initRouter, go } from './router.js';
import { initSeasons, onSeasonChange, seasonIcon } from './season.js';
import { initEffects, setEffectSeason, setEffectsEnabled, effectsEnabled } from './effects.js';
import { current, onStoreChange, needsExport, remembers } from './store.js';
import { library, linkScenes, onLibraryChange } from './folder.js';
import { openPhotos, initFileInput, newTheaterDialog, refreshFolderLabels } from './photos.js';
import { initScenes } from './scenes.js';
import { initStars } from './stars.js';
import { initReady } from './ready.js';
import { initScreening } from './player.js';
import { initArchive, pickSettingsFile } from './archive.js';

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

}

/* ---------- 입구 알림 ---------- */
function renderEntranceNotes() {
  const box = $('#entrance-notes');
  const t = current();
  const off = remembers() ? [] : ['<a class="note-info" href="#archive">이 기기에 기억하지 않는 중이에요. 창을 닫기 전에 설정 파일을 내보내 두세요.</a>'];
  if (!t) {
    box.innerHTML = off.join('');
    return;
  }
  const notes = [...off, `<p class="note-theater"><b>${esc(t.className || '이름 없는 반')}</b> · ${t.year}학년도 극장 · 장면 ${t.scenes.length}개</p>`];
  const lib = library();
  if (lib.loaded) {
    const link = linkScenes(t);
    if (link.missing.length) notes.push(`<a class="note-warn" href="#scenes">사진을 찾을 수 없어요 ${link.missing.length}장 → 장면 담기에서 보기</a>`);
    if (link.renamed.length) notes.push(`<a class="note-warn" href="#scenes">이름이 바뀐 것 같은 사진 ${link.renamed.length}장 → 확인하기</a>`);
  } else if (t.scenes.length) {
    notes.push('<p class="note-info">사진 폴더를 열면 사진이 보여요.</p>');
  }
  if (needsExport(t)) notes.push('<a class="note-warn" href="#archive">설정 파일을 내보내 두세요 → 보관함</a>');
  box.innerHTML = notes.join('');
}

function bindActions() {
  document.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-action], [data-photos]');
    if (!btn) return;
    if (btn.dataset.photos) {
      if (await openPhotos(btn.dataset.photos)) go('scenes');
      return;
    }
    const action = btn.dataset.action;
    if (action === 'newTheater') {
      const t = await newTheaterDialog();
      if (t) {
        toast(`'${t.className}' 극장을 열었어요. 이제 사진 폴더를 열어 장면을 담아요.`);
        go('scenes');
      }
    } else if (action === 'continue') {
      if (current()) go('scenes');
      else toast(TEXT.noTheater);
    } else if (action === 'openFolder') {
      if (await openPhotos('auto')) go('scenes');
    } else if (action === 'loadSettings') pickSettingsFile();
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
onSeasonChange((s) => setEffectSeason(s));
initRouter();
bindActions();
guardTouch();
initFileInput(() => go('scenes'));
initScenes();
initStars();
initReady();
initScreening();
initArchive();
onStoreChange(renderEntranceNotes);
onLibraryChange(renderEntranceNotes);
renderEntranceNotes();
refreshFolderLabels();
document.documentElement.classList.add('is-ready');

// 설치(PWA)와 오프라인: 이 앱 폴더 파일만 저장해 둬요.
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('오프라인 준비를 못 했어요', e)));
}
