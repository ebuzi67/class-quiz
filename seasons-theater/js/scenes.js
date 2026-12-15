// 2 장면 담기: 봄·여름·가을·겨울 4칸, 칸을 누르면 그 계절 장면 목록
import { SEASONS, LIMITS, MEDIA } from './config.js';
import { $, $$, esc, toast, enableDragSort, formatTime } from './ui.js';
import { current, update, scenesOf, sceneFromItem, onStoreChange } from './store.js';
import { library, linkScenes, findItem, onLibraryChange } from './folder.js';
import { setSeason, seasonIcon, findSeason } from './season.js';
import { folderBarHtml, linkNoticesHtml, bindLinkNotices, fillThumbs, refreshFolderLabels, placeBySeason, newTheaterDialog } from './photos.js';
import { onScreenChange, currentScreen } from './router.js';

let openSeason = null; // null이면 4칸, 아니면 그 계절 목록
let root;

export function initScenes() {
  root = $('#scenes-root');
  bindLinkNotices(root, render);
  root.addEventListener('click', onClick);
  root.addEventListener('input', onInput);
  root.addEventListener('change', onInput);
  enableDragSort(root, (ids) => {
    update((t) => {
      ids.forEach((id, i) => {
        const s = t.scenes.find((x) => x.id === id);
        if (s) s.order = i;
      });
    });
  });
  onStoreChange(() => render());
  onLibraryChange(() => render());
  onScreenChange((id) => { if (id === 'scenes') render(); });
  render();
}

function visible() {
  return currentScreen() === 'scenes';
}

function render() {
  if (!root) return;
  const t = current();
  if (!t) {
    root.innerHTML = `
      <div class="card empty-card">
        <p>아직 극장이 없어요. 먼저 극장을 열어 주세요.</p>
        <button type="button" class="btn btn-season" data-new-theater>새 극장 열기</button>
      </div>`;
    return;
  }
  const link = linkScenes(t);
  const lib = library();
  const body = openSeason ? detailHtml(t, link, openSeason) : overviewHtml(t, link);
  root.innerHTML = `
    ${folderBarHtml()}
    ${!lib.loaded && t.scenes.length ? '<p class="notice notice-info">사진 폴더를 열면 미리보기가 보여요. 사진은 폴더에 그대로 있어요.</p>' : ''}
    ${linkNoticesHtml(link)}
    ${body}`;
  refreshFolderLabels(root);
  if (visible()) fillThumbs(root, rememberDuration);
}

function rememberDuration(item) {
  const t = current();
  if (!t) return;
  const scene = t.scenes.find((s) => s.kind === 'video' && s.name === item.name && s.size === item.size);
  if (scene && scene.duration !== item.duration) {
    update((th) => { th.scenes.find((s) => s.id === scene.id).duration = item.duration; }, { quiet: true });
  }
  $$(`[data-duration-for="${CSS.escape(item.key)}"]`, root).forEach((el) => { el.innerHTML = videoNote(item.duration); });
}

function videoNote(sec) {
  if (sec == null) return '영상';
  const long = sec > MEDIA.videoAdviceSec;
  return `영상 ${formatTime(sec)}${long ? ' · <span class="warn-text">1분이 넘어요. 1분 이하를 권장해요</span>' : ''}`;
}

function thumbBox(item, label = '') {
  if (!item && !library().loaded) return `<span class="thumb-box is-waiting"><span>폴더를 열면 보여요</span></span>`;
  if (!item) return `<span class="thumb-box is-missing"><span>찾을 수 없어요</span></span>`;
  return `<span class="thumb-box${item.kind === 'video' ? ' is-video' : ''}"><img data-thumb="${esc(item.key)}" alt="${esc(label || item.name)}"></span>`;
}

/* ---------- 4칸 ---------- */
function overviewHtml(t, link) {
  const cards = SEASONS.map((s) => {
    const list = scenesOf(t, s.name);
    const missing = list.filter((sc) => !link.bySceneId.has(sc.id)).length;
    const previews = list.slice(0, 4).map((sc) => thumbBox(link.bySceneId.get(sc.id), sc.name)).join('');
    const blanks = Array.from({ length: Math.max(0, 4 - list.length) }, () => '<span class="thumb-box is-blank"></span>').join('');
    return `
      <button type="button" class="season-card" data-open-season="${s.name}" style="--c:${s.color}">
        <span class="season-card-head">${seasonIcon(s.id)}<b>${s.name}</b><span class="season-count">장면 ${list.length}개</span></span>
        <span class="season-previews">${previews}${blanks}</span>
        ${library().loaded && missing ? `<span class="chip-warn">찾을 수 없는 사진 ${missing}장</span>` : ''}
      </button>`;
  }).join('');
  const suggest = link.unplaced.filter((i) => i.season).length;
  return `
    <div class="season-grid">${cards}</div>
    ${library().loaded ? `
      <div class="card unplaced-summary">
        <p><b>아직 안 넣은 사진 ${link.unplaced.length}장</b> · 계절 칸을 누르면 그 칸에 골라 넣을 수 있어요.</p>
        ${suggest ? `<button type="button" class="btn btn-season" data-place-all>폴더 이름대로 계절 칸에 넣기 (${suggest}장)</button>` : ''}
      </div>` : ''}`;
}

/* ---------- 한 계절 목록 ---------- */
function detailHtml(t, link, seasonName) {
  const s = findSeason(seasonName);
  const list = scenesOf(t, seasonName);
  const items = list.map((sc, i) => {
    const item = link.bySceneId.get(sc.id);
    const missing = library().loaded && !item;
    return `
      <li class="scene-item${missing ? ' is-missing' : ''}" data-id="${sc.id}">
        <span class="drag-handle" role="img" aria-label="끌어서 순서 바꾸기"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="6" r="1.8"/><circle cx="15" cy="6" r="1.8"/><circle cx="9" cy="12" r="1.8"/><circle cx="15" cy="12" r="1.8"/><circle cx="9" cy="18" r="1.8"/><circle cx="15" cy="18" r="1.8"/></svg></span>
        <span class="scene-num">${i + 1}</span>
        ${library().loaded ? thumbBox(item, sc.name) : '<span class="thumb-box is-blank"></span>'}
        <div class="scene-body">
          <p class="scene-name">${missing ? `<span class="warn-text">사진을 찾을 수 없어요(${esc(sc.name)})</span>` : esc(sc.name)}
            ${sc.kind === 'video' ? `<small class="video-note" ${item ? `data-duration-for="${esc(item.key)}"` : ''}>${videoNote(item?.duration ?? sc.duration)}</small>` : ''}</p>
          <label class="caption-row">
            <span class="sr-only">자막 한 줄</span>
            <input class="caption-input" data-caption="${sc.id}" maxlength="${LIMITS.caption}" placeholder="자막 한 줄 (${LIMITS.caption}자까지)" value="${esc(sc.caption)}">
            <span class="counter" data-counter="${sc.id}">${sc.caption.length}/${LIMITS.caption}</span>
          </label>
        </div>
        <div class="scene-tools">
          <button type="button" class="btn-pill${sc.laugh ? ' is-on' : ''}" data-laugh="${sc.id}" aria-pressed="${sc.laugh}">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 14q4 4 8 0" fill="none"/><circle cx="9" cy="10" r="1.2"/><circle cx="15" cy="10" r="1.2"/></svg>웃음 장면</button>
          <button type="button" class="btn-pill btn-pill-quiet" data-remove="${sc.id}">빼기</button>
        </div>
      </li>`;
  }).join('');

  const lib = library();
  const tray = link.unplaced
    .slice()
    .sort((a, b) => (b.season === seasonName) - (a.season === seasonName))
    .map((item) => `
      <button type="button" class="tray-item" data-add="${esc(item.key)}" title="${esc(item.path + item.name)}">
        ${thumbBox(item)}
        <span class="tray-name">${esc(item.name)}</span>
        ${item.season ? `<span class="tray-season">${item.season} 폴더</span>` : ''}
      </button>`).join('');
  const suggest = link.unplaced.filter((i) => i.season === seasonName).length;

  return `
    <div class="season-detail" style="--c:${s.color}">
      <div class="detail-head">
        <button type="button" class="btn btn-ghost" data-back>← 계절 4칸</button>
        <h3>${seasonIcon(s.id)} ${s.name} 장면 <span>${list.length}개</span></h3>
      </div>
      <div class="detail-grid">
        <div class="card">
          <p class="hint">손잡이를 끌어서 순서를 바꿔요. 영상은 1분 이하를 권장해요. ‘빼기’를 해도 사진 파일은 그대로예요.</p>
          ${list.length ? `<ol class="scene-list">${items}</ol>` : `<p class="empty-note">아직 ${s.name} 장면이 없어요. 오른쪽 ‘아직 안 넣은 사진’에서 골라 넣어요.</p>`}
        </div>
        <div class="card tray">
          <h4>아직 안 넣은 사진 <span>${link.unplaced.length}장</span></h4>
          ${lib.loaded ? `<p class="hint">누르면 ${s.name} 칸 맨 뒤에 들어가요.</p>` : '<p class="hint">사진 폴더를 열면 여기에 사진이 보여요.</p>'}
          ${suggest ? `<button type="button" class="btn btn-season" data-place-season="${seasonName}">${s.name} 폴더 사진 한꺼번에 넣기 (${suggest})</button>` : ''}
          <div class="tray-grid">${tray}</div>
        </div>
      </div>
    </div>`;
}

/* ---------- 누르기 ---------- */
function onClick(e) {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.newTheater !== undefined) return newTheaterDialog();
  if (b.dataset.openSeason) {
    openSeason = b.dataset.openSeason;
    setSeason(openSeason);
    render();
    root.scrollIntoView({ block: 'start' });
    return;
  }
  if (b.dataset.back !== undefined) {
    openSeason = null;
    render();
    return;
  }
  if (b.dataset.placeAll !== undefined) {
    const n = placeBySeason();
    toast(`${n}장을 폴더 이름대로 넣었어요.`);
    return;
  }
  if (b.dataset.placeSeason) {
    const n = placeBySeason(b.dataset.placeSeason);
    toast(`${n}장을 넣었어요.`);
    return;
  }
  if (b.dataset.add) {
    const item = findItem(b.dataset.add);
    if (!item || !openSeason) return;
    update((t) => t.scenes.push(sceneFromItem(item, openSeason, scenesOf(t, openSeason).length)));
    return;
  }
  if (b.dataset.laugh) {
    update((t) => {
      const s = t.scenes.find((x) => x.id === b.dataset.laugh);
      if (s) s.laugh = !s.laugh;
    });
    return;
  }
  if (b.dataset.remove) {
    update((t) => {
      const s = t.scenes.find((x) => x.id === b.dataset.remove);
      t.scenes = t.scenes.filter((x) => x.id !== b.dataset.remove);
      if (s) scenesOf(t, s.season).forEach((x, i) => { x.order = i; });
    });
    toast('장면에서 뺐어요. 사진 파일은 폴더에 그대로 있어요.');
  }
}

function onInput(e) {
  const input = e.target.closest('[data-caption]');
  if (!input) return;
  const id = input.dataset.caption;
  const value = input.value.slice(0, LIMITS.caption);
  update((t) => {
    const s = t.scenes.find((x) => x.id === id);
    if (s) s.caption = value;
  }, { quiet: true });
  const counter = $(`[data-counter="${id}"]`, root);
  if (counter) counter.textContent = `${value.length}/${LIMITS.caption}`;
}
