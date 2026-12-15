// 보관함: 설정 파일 내보내기·불러오기, 이 기기에 기억하기, 극장 고르기·지우기
// 설정 파일(.json)에는 사진이 없어요. 사진 이름·크기·날짜와 글자만 들어 있어요.
import { TEXT, LIMITS } from './config.js';
import { $, esc, toast, ask } from './ui.js';
import { go } from './router.js';
import {
  APP_ID, DATA_VERSION, current, listTheaters, getTheater, selectTheater, putTheater, deleteTheater,
  markExported, needsExport, remembers, setRemember, onStoreChange, update,
} from './store.js';
import { canPickFolder, forgetFolder, library, linkScenes } from './folder.js';
import { openPhotos, refreshFolderLabels } from './photos.js';
import { onScreeningEnd } from './player.js';

const MAX_FILE = 5 * 1024 * 1024; // 설정 파일은 보통 수십 KB예요
const askedAfterScreening = new Set();
let root;

/* ---------- 내보내기 ---------- */
export function fileNameFor(t) {
  const name = (t.className || '우리반').replace(/[\\/:*?"<>|\s]+/g, '') || '우리반';
  return `사계절극장_설정_${name}.json`;
}

export function exportSettings() {
  const t = current();
  if (!t) {
    toast(TEXT.noTheater);
    return false;
  }
  markExported();
  const body = JSON.stringify({ app: APP_ID, version: DATA_VERSION, savedAt: new Date().toISOString(), theater: current() }, null, 2);
  const url = URL.createObjectURL(new Blob([body], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = fileNameFor(t);
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  toast(`'${a.download}' 파일로 내보냈어요. 사진 폴더와 함께 보관하세요.`, 5000);
  return true;
}

/* ---------- 불러오기 ---------- */
// 파일을 읽어 극장 모양으로 바꿔요. 문제가 있으면 쉬운 말이 담긴 오류를 던져요.
export async function readSettingsFile(file) {
  const fail = (msg) => { const e = new Error(msg); e.friendly = true; throw e; };
  if (!file) fail('파일을 고르지 않았어요.');
  if (file.size > MAX_FILE) fail('파일이 너무 커요. 사계절 극장 설정 파일은 보통 아주 작아요. ‘사계절극장_설정_…json’ 파일을 골라 주세요.');
  if (/\.(jpe?g|png|heic|mp4|mov|mp3|m4a)$/i.test(file.name)) fail('사진이나 영상, 음악 파일이에요. 설정 파일은 ‘사계절극장_설정_…json’처럼 생긴 파일이에요.');
  let raw;
  try {
    raw = JSON.parse(await file.text());
  } catch {
    fail('이 파일은 열 수 없어요. 망가졌거나 설정 파일이 아니에요. ‘사계절극장_설정_…json’ 파일을 골라 주세요.');
  }
  if (!raw || typeof raw !== 'object' || raw.app !== APP_ID) {
    fail('다른 앱에서 만든 파일 같아요. 사계절 극장의 보관함에서 내보낸 설정 파일을 골라 주세요.');
  }
  if (Number(raw.version) > DATA_VERSION) fail('더 새 버전의 사계절 극장에서 만든 파일이에요. 페이지를 새로 고친 뒤 다시 불러와 주세요.');
  if (!raw.theater || typeof raw.theater !== 'object') fail('설정 파일 안에 극장 정보가 없어요. 파일이 망가진 것 같아요.');
  return raw.theater;
}

export function pickSettingsFile() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json,application/json';
  input.hidden = true;
  document.body.append(input);
  input.addEventListener('change', async () => {
    const file = input.files?.[0];
    input.remove();
    if (file) await importSettings(file);
  }, { once: true });
  input.click();
}

export async function importSettings(file) {
  let theater;
  try {
    theater = await readSettingsFile(file);
  } catch (e) {
    await ask({
      title: '설정 파일을 불러오지 못했어요',
      body: `<p>${esc(e.friendly ? e.message : '알 수 없는 문제가 생겼어요. 다시 해 보세요.')}</p>`,
      buttons: [{ label: '알겠어요', value: 'ok', kind: 'season' }],
    });
    return null;
  }

  const same = getTheater(theater.id)
    || listTheaters().find((t) => t.className && t.className === theater.className && t.year === Number(theater.year));
  let asNew = false;
  if (same) {
    const choice = await ask({
      title: `‘${same.className || '이름 없는 반'}’ 극장이 이미 있어요`,
      body: `<p><b>덮어쓰기</b>: 지금 이 기기의 극장을 파일 내용으로 바꿔요.</p>
             <p><b>새로 만들기</b>: 지금 극장은 그대로 두고, 파일 내용으로 극장을 하나 더 만들어요.</p>`,
      buttons: [
        { label: '덮어쓰기', value: 'over', kind: 'season' },
        { label: '새로 만들기', value: 'new', kind: 'ghost-dark' },
        { label: '취소', cancel: true, kind: 'ghost-dark' },
      ],
    });
    if (!choice) return null;
    asNew = choice === 'new';
    if (!asNew) theater.id = same.id;
  }

  let t;
  try {
    t = putTheater({ ...theater, exportedAt: theater.updatedAt || new Date().toISOString() }, { asNew });
  } catch {
    await ask({
      title: '설정 파일을 불러오지 못했어요',
      body: '<p>파일 안의 극장 정보가 망가졌어요. 처음 내보낸 파일을 다시 골라 주세요.</p>',
      buttons: [{ label: '알겠어요', value: 'ok', kind: 'season' }],
    });
    return null;
  }

  const lib = library();
  const link = lib.loaded ? linkScenes(t) : null;
  const problems = link ? link.missing.length + link.renamed.length : 0;
  const choice = await ask({
    title: `‘${t.className || '이름 없는 반'}’ 극장을 불러왔어요`,
    body: `<p>장면 ${t.scenes.length}개 · 별 이름표 ${t.friends.length}명 · 배경음악 ${t.settings.music.length}곡</p>
      ${link
        ? (problems
          ? `<p class="dialog-warn">지금 열린 사진 폴더에서 찾지 못했거나 이름이 바뀐 사진이 ${problems}장 있어요. ‘장면 담기’에서 확인해 주세요.</p>`
          : '<p>지금 열린 사진 폴더의 사진과 모두 이어졌어요.</p>')
        : (canPickFolder
          ? '<p>설정 파일에는 사진이 없어요. 이 극장을 만들 때 쓴 <b>사진 폴더</b>를 열어 주세요.</p>'
          : '<p>설정 파일에는 사진이 없어요. 이 극장을 만들 때 쓴 사진 폴더의 <b>사진·영상·음악을 모두</b> 골라 주세요.</p>')}`,
    buttons: link
      ? [{ label: '장면 담기로 가기', value: 'scenes', kind: 'season' }, { label: '닫기', cancel: true, kind: 'ghost-dark' }]
      : [{ label: canPickFolder ? '사진 폴더 열기' : '사진 여러 장 고르기', value: 'folder', kind: 'season' }, { label: '나중에', cancel: true, kind: 'ghost-dark' }],
  });
  if (choice === 'folder') {
    if (await openPhotos(canPickFolder ? 'pick' : 'files')) go('scenes');
  } else if (choice === 'scenes') go('scenes');
  return t;
}

/* ---------- 지우기 ---------- */
export async function deleteFlow(id, { skipFirst = false } = {}) {
  const t = getTheater(id);
  if (!t) return false;
  const name = esc(t.className || '이름 없는 반');
  if (!skipFirst) {
    const first = await ask({
      title: `‘${t.className || '이름 없는 반'}’ 극장을 지울까요?`,
      body: `<p>장면 순서·자막·별 이름표·편지 같은 <b>설정</b>을 이 기기에서 지워요.</p>
             <p><b>사진 폴더의 사진과 영상은 지워지지 않아요.</b></p>`,
      buttons: [
        { label: '지우기', value: 'yes', kind: 'danger' },
        { label: '취소', cancel: true, kind: 'ghost-dark' },
      ],
    });
    if (first !== 'yes') return false;
  }
  const unsaved = needsExport(t);
  const second = await ask({
    title: '정말 지울까요?',
    body: `<p>‘${name}’ 극장은 되돌릴 수 없어요. 사진은 그대로 남아요.</p>
      ${unsaved ? '<p class="dialog-warn">아직 설정 파일로 내보내지 않은 바뀐 내용이 있어요. 나중에 다시 상영하려면 먼저 내보내 두세요.</p>' : ''}`,
    buttons: [
      { label: '네, 지울게요', value: 'yes', kind: 'danger' },
      ...(unsaved ? [{ label: '먼저 내보내기', value: 'export', kind: 'season' }] : []),
      { label: '취소', cancel: true, kind: 'ghost-dark' },
    ],
  });
  if (second === 'export') {
    if (current()?.id !== id) selectTheater(id);
    exportSettings();
    return false;
  }
  if (second !== 'yes') return false;
  deleteTheater(id);
  toast(`‘${t.className || '이름 없는 반'}’ 극장을 지웠어요. 사진은 그대로 있어요.`, 4500);
  return true;
}

// 상영이 끝까지 끝나면 한 번만 물어요.
async function afterScreening({ finished, theater }) {
  if (!finished || !theater || askedAfterScreening.has(theater.id) || !getTheater(theater.id)) return;
  askedAfterScreening.add(theater.id);
  const unsaved = needsExport(getTheater(theater.id));
  const choice = await ask({
    title: '상영이 끝났어요. 수고하셨어요!',
    body: `<p>이 기기에 ‘${esc(theater.className || '이름 없는 반')}’ 극장 설정을 남겨 둘까요?</p>
      <p>여러 사람이 쓰는 컴퓨터라면 지우는 게 안전해요. <b>사진은 지워지지 않아요.</b></p>
      ${unsaved ? '<p class="dialog-warn">내보내지 않은 바뀐 내용이 있어요. 지우기 전에 설정 파일을 내보내 두세요.</p>' : ''}`,
    buttons: [
      { label: '그대로 두기', value: 'keep', kind: 'season' },
      ...(unsaved ? [{ label: '설정 파일 내보내기', value: 'export', kind: 'ghost-dark' }] : []),
      { label: '이 극장 지우기', value: 'delete', kind: 'danger' },
    ],
  });
  if (choice === 'export') exportSettings();
  else if (choice === 'delete') await deleteFlow(theater.id, { skipFirst: true });
}

/* ---------- 이 기기에 기억하기 ---------- */
async function toggleRemember() {
  if (remembers()) {
    const ok = await ask({
      title: '이 기기에 기억하지 않을까요?',
      body: `<p>끄면 이 기기에 저장된 <b>극장 설정</b>과 <b>기억해 둔 사진 폴더</b>를 지워요. 사진은 지워지지 않아요.</p>
        <p>지금 창을 닫기 전까지는 계속 쓸 수 있어요. 창을 닫으면 사라지니 꼭 설정 파일을 내보내 두세요.</p>`,
      buttons: [
        { label: '끄기', value: 'off', kind: 'season' },
        { label: '취소', cancel: true, kind: 'ghost-dark' },
      ],
    });
    if (ok !== 'off') return;
    setRemember(false);
    await forgetFolder();
    refreshFolderLabels();
    toast('이제 이 기기에 기억하지 않아요. 창을 닫기 전에 설정 파일을 내보내 두세요.', 5000);
  } else {
    setRemember(true);
    toast('다시 이 기기에 기억해요.');
  }
}

/* ---------- 화면 ---------- */
function when(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getMonth() + 1}월 ${d.getDate()}일 ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function render() {
  if (!root) return;
  const t = current();
  const list = listTheaters();
  const on = remembers();
  root.innerHTML = `
    <div class="archive-grid">
      <section class="card archive-card">
        <h3 class="card-title">설정 파일</h3>
        ${t ? `
          <p class="archive-now"><b>${esc(t.className || '이름 없는 반')}</b> · ${t.year}학년도 · 장면 ${t.scenes.length}개 · 별 이름표 ${t.friends.length}명</p>
          <p class="archive-state ${needsExport(t) ? 'is-warn' : ''}">${needsExport(t)
            ? '아직 내보내지 않은 바뀐 내용이 있어요.'
            : (t.exportedAt ? `${when(t.exportedAt)}에 내보냈어요.` : '아직 바꾼 내용이 없어요.')}</p>
          <button type="button" class="btn btn-season btn-wide" data-arch="export">설정 파일 내보내기</button>
          <p class="archive-file">파일 이름: ${esc(fileNameFor(t))}</p>` : `<p>${esc(TEXT.noTheater)}</p>`}
        <p class="archive-advice">${esc(TEXT.exportAdvice)}</p>
        <button type="button" class="btn btn-ghost-dark btn-wide" data-arch="import">설정 파일 불러오기</button>
      </section>

      <section class="card archive-card">
        <h3 class="card-title">이 기기의 극장 <small>${list.length}개</small></h3>
        ${list.length ? `<ul class="theater-list">
          ${list.map((x) => `
            <li class="theater-row ${x.id === t?.id ? 'is-current' : ''}">
              <div class="theater-info">
                <b>${esc(x.className || '이름 없는 반')}</b>
                <small>${x.year}학년도 · 장면 ${x.scenes.length}개 · ${x.friends.length}명${x.id === t?.id ? ' · 지금 극장' : ''}</small>
              </div>
              <div class="theater-buttons">
                ${x.id === t?.id
                  ? '<button type="button" class="btn btn-ghost-dark" data-arch="rename">이름 바꾸기</button>'
                  : `<button type="button" class="btn btn-ghost-dark" data-arch="select" data-id="${esc(x.id)}">이 극장 열기</button>`}
                <button type="button" class="btn btn-danger-soft" data-arch="delete" data-id="${esc(x.id)}">이 극장 지우기</button>
              </div>
            </li>`).join('')}
        </ul>` : '<p>아직 만든 극장이 없어요.</p>'}
        <button type="button" class="btn btn-ghost-dark btn-wide" data-action="newTheater">새 극장 열기</button>
      </section>

      <section class="card archive-card archive-remember">
        <button type="button" class="switch-row" role="switch" data-arch="remember" aria-checked="${on}">
          <span class="program-label">이 기기에 기억하기</span><span class="switch" aria-hidden="true"><span></span></span>
        </button>
        <p>${on
          ? '극장 설정과 사진 폴더 위치를 이 기기에 기억해요. 다음에 열면 바로 이어서 할 수 있어요.'
          : '지금은 기억하지 않아요. 창을 닫으면 설정이 사라지니 꼭 설정 파일을 내보내 두세요.'}</p>
        <p class="archive-advice">학교 공용 컴퓨터나 여러 사람이 쓰는 기기에서는 이 스위치를 꺼 주세요.</p>
      </section>
    </div>`;
}

async function onClick(e) {
  const btn = e.target.closest('[data-arch]');
  if (!btn) return;
  const what = btn.dataset.arch;
  if (what === 'export') exportSettings();
  else if (what === 'import') pickSettingsFile();
  else if (what === 'remember') await toggleRemember();
  else if (what === 'select') {
    selectTheater(btn.dataset.id);
    toast(`‘${current()?.className || '이름 없는 반'}’ 극장을 열었어요.`);
  } else if (what === 'delete') await deleteFlow(btn.dataset.id);
  else if (what === 'rename') {
    const t = current();
    const res = await ask({
      title: '반 이름 바꾸기',
      fields: [
        { name: 'className', label: '반 이름', value: t.className, maxlength: LIMITS.className, required: true },
        { name: 'year', label: '학년도', type: 'number', value: t.year },
      ],
      buttons: [{ label: '바꾸기', value: 'ok', kind: 'season' }, { label: '취소', cancel: true, kind: 'ghost-dark' }],
    });
    if (res) {
      update((x) => {
        x.className = res.values.className.trim().slice(0, LIMITS.className) || x.className;
        x.year = Number(res.values.year) || x.year;
      });
    }
  }
}

export function initArchive() {
  root = $('#archive-root');
  root.addEventListener('click', onClick);
  onStoreChange(render);
  onScreeningEnd(afterScreening);
  render();
}
