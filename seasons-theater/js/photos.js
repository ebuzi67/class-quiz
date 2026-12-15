// 사진 폴더 열기 흐름과 "폴더 줄"(어느 화면에서나 같은 모양)
import { LIMITS, SEASONS } from './config.js';
import { $, esc, ask, toast } from './ui.js';
import { current, createTheater, guessYear, update, remembers, scenesOf, sceneFromItem } from './store.js';
import { canPickFolder, pickFolder, reopenFolder, savedFolder, forgetFolder, loadFromFiles, library, linkScenes, declineRename, thumb, findItem } from './folder.js';

/* ---------- 극장 ---------- */
export async function newTheaterDialog() {
  const res = await ask({
    title: '새 극장 열기',
    body: '<p>반 이름과 학년도를 적어 주세요. 나중에 보관함에서 바꿀 수 있어요.</p>',
    fields: [
      { name: 'className', label: '반 이름', placeholder: '예: 3학년 2반', maxlength: LIMITS.className, required: true },
      { name: 'year', label: '학년도', type: 'number', value: guessYear() },
    ],
    buttons: [
      { label: '극장 열기', value: 'ok', kind: 'season' },
      { label: '취소', cancel: true, kind: 'ghost-dark' },
    ],
  });
  if (!res) return null;
  return createTheater({ className: res.values.className, year: res.values.year });
}

export async function ensureTheater() {
  return current() || newTheaterDialog();
}

/* ---------- 사진 폴더 열기 ---------- */
// mode: 'auto'(기억한 폴더가 있으면 다시 열기) | 'pick'(다른 폴더 고르기) | 'files'(여러 장 고르기)
export async function openPhotos(mode = 'auto') {
  const t = await ensureTheater();
  if (!t) return false;
  if (!canPickFolder || mode === 'files') {
    $('#file-input').click();
    return false;
  }
  try {
    if (mode === 'auto' && remembers() && (await savedFolder())) await reopenFolder();
    else await pickFolder({ rememberIt: remembers() });
    afterLoad();
    return true;
  } catch (e) {
    if (e.name === 'AbortError') return false;
    if (e.name === 'NotAllowedError') toast('폴더를 보도록 허락해 주셔야 사진을 불러올 수 있어요.');
    else if (e.name === 'NotFoundError') {
      toast('기억해 둔 폴더를 찾을 수 없어요. 폴더를 다시 골라 주세요.');
      await forgetFolder();
    } else toast(`폴더를 열지 못했어요. (${e.message})`);
    return false;
  }
}

export function initFileInput(onLoaded) {
  const input = $('#file-input');
  input.addEventListener('change', () => {
    if (!input.files.length) return;
    loadFromFiles(input.files);
    input.value = '';
    afterLoad();
    onLoaded?.();
  });
}

// 처음 불러올 때(아직 장면이 하나도 없을 때)만 계절 폴더의 사진을 그 계절 칸에 자동으로 넣어요.
function afterLoad() {
  const lib = library();
  const count = (k) => lib.items.filter((i) => i.kind === k).length;
  let placed = 0;
  const t = current();
  if (t && t.scenes.length === 0) placed = placeBySeason();
  const parts = [`사진 ${count('photo')}장`, `영상 ${count('video')}개`, `음악 ${count('music')}곡`];
  toast(`'${lib.name}'에서 ${parts.join(', ')}을 불러왔어요.${placed ? ` 계절 폴더의 ${placed}개는 그 계절 칸에 넣었어요.` : ''}`, 4500);
}

// 아직 안 넣은 사진 중 폴더 이름으로 계절을 알 수 있는 것을 그 칸에 넣어요. season을 주면 그 계절만.
export function placeBySeason(season = null) {
  const t = current();
  if (!t) return 0;
  const { unplaced } = linkScenes(t);
  const picks = unplaced.filter((i) => i.season && (!season || i.season === season));
  if (!picks.length) return 0;
  update((th) => {
    for (const s of SEASONS) {
      let order = scenesOf(th, s.name).length;
      for (const item of picks.filter((i) => i.season === s.name)) th.scenes.push(sceneFromItem(item, s.name, order++));
    }
  });
  return picks.length;
}

/* ---------- 폴더 줄 ---------- */
export function folderBarHtml() {
  const lib = library();
  const count = (k) => lib.items.filter((i) => i.kind === k).length;
  const status = lib.loaded
    ? `<b>${esc(lib.name)}</b> · 사진 ${count('photo')}장 · 영상 ${count('video')}개 · 음악 ${count('music')}곡`
    : '아직 안 열었어요';
  const buttons = canPickFolder
    ? `<button type="button" class="btn btn-season" data-photos="auto" data-reopen-label>사진 폴더 열기</button>
       <button type="button" class="btn btn-ghost" data-photos="pick" data-pick-label hidden>다른 폴더 열기</button>
       <button type="button" class="btn btn-ghost" data-photos="files">사진 여러 장 고르기</button>`
    : `<button type="button" class="btn btn-season" data-photos="files">사진 여러 장 고르기</button>`;
  const note = canPickFolder
    ? '사진은 선생님 폴더에 그대로 있어요. 앱은 사진을 저장하지 않고, 볼 때마다 폴더에서 불러와요.'
    : '이 브라우저(아이패드 등)는 폴더를 통째로 열 수 없어요. ‘사진 여러 장 고르기’로 사진·영상·음악을 한꺼번에 골라 주세요. 사진은 저장하지 않아요.';
  return `
    <div class="folder-bar">
      <div class="folder-status">
        <svg class="folder-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/></svg>
        <div><p class="folder-title">사진 폴더</p><p class="folder-text">${status}</p></div>
      </div>
      <div class="folder-buttons">${buttons}</div>
      <p class="folder-note">${note}</p>
    </div>`;
}

// 기억해 둔 폴더가 있으면 단추 글자를 '폴더 다시 열기'로 바꿔요.
export async function refreshFolderLabels(root = document) {
  const handle = remembers() && canPickFolder ? await savedFolder() : null;
  root.querySelectorAll('[data-reopen-label]').forEach((b) => {
    b.textContent = handle ? `폴더 다시 열기 (${handle.name})` : '사진 폴더 열기';
  });
  root.querySelectorAll('[data-pick-label]').forEach((b) => { b.hidden = !handle; });
  root.querySelectorAll('[data-action="openFolder"]').forEach((b) => {
    b.textContent = handle ? '폴더 다시 열기' : '사진 폴더 열기';
  });
}

/* ---------- 사진과 설정 잇기 알림 ---------- */
export function linkNoticesHtml(link) {
  const lib = library();
  let html = '';
  for (const { scene, item } of link.renamed) {
    html += `
      <div class="notice notice-ask" data-renamed="${scene.id}" data-key="${esc(item.key)}">
        <img class="notice-thumb" data-thumb="${esc(item.key)}" alt="">
        <p><b>이 사진인가요?</b><br>예전 이름 <span class="mono">${esc(scene.name)}</span> → 지금 이름 <span class="mono">${esc(item.name)}</span><br><small>크기와 수정한 날이 같아요.</small></p>
        <div class="notice-buttons">
          <button type="button" class="btn btn-season" data-rename-yes>네, 이어 주세요</button>
          <button type="button" class="btn btn-ghost-dark" data-rename-no>아니에요</button>
        </div>
      </div>`;
  }
  if (link.missing.length) {
    html += `
      <details class="notice notice-warn">
        <summary>사진을 찾을 수 없어요 <b>${link.missing.length}장</b> <small>(눌러서 이름 보기)</small></summary>
        <ul>${link.missing.map((s) => `<li>${esc(s.season)} · 사진을 찾을 수 없어요(${esc(s.name)})</li>`).join('')}</ul>
        <p><small>폴더에서 파일을 옮기거나 지웠는지 봐 주세요. 장면을 빼도 사진 파일은 그대로예요.</small></p>
      </details>`;
  }
  if (lib.unsupported.length) {
    html += `
      <details class="notice">
        <summary>쓰지 않는 파일 <b>${lib.unsupported.length}개</b> <small>(눌러서 이유 보기)</small></summary>
        <ul>${lib.unsupported.map((u) => `<li><span class="mono">${esc(u.path + u.name)}</span> — ${esc(u.reason)}</li>`).join('')}</ul>
      </details>`;
  }
  return html;
}

export function bindLinkNotices(root, rerender) {
  root.addEventListener('click', (e) => {
    const box = e.target.closest('[data-renamed]');
    if (!box) return;
    const sceneId = box.dataset.renamed;
    const item = findItem(box.dataset.key);
    if (e.target.closest('[data-rename-yes]') && item) {
      update((t) => {
        const scene = t.scenes.find((s) => s.id === sceneId);
        if (scene) Object.assign(scene, { name: item.name, path: item.path, size: item.size, lastModified: item.lastModified });
      });
      toast('사진을 다시 이었어요.');
    } else if (e.target.closest('[data-rename-no]') && item) {
      declineRename(sceneId, item.key);
      rerender();
    }
  });
}

// 그림 자리(img[data-thumb])에 메모리 미리보기를 채워요.
export function fillThumbs(root, onVideoDuration) {
  root.querySelectorAll('img[data-thumb]:not([src])').forEach((img) => {
    const item = findItem(img.dataset.thumb);
    if (!item) return;
    thumb(item).then((url) => {
      if (url) img.src = url;
      else img.closest('.thumb-box')?.classList.add('is-broken');
      if (item.kind === 'video' && item.duration != null) onVideoDuration?.(item);
    });
  });
}
