// 3 별 이름표: 친구 목록, 동글이 캐릭터, 상 이름과 칭찬 한 줄
import { DONGLE, AWARDS, AWARD_PRAISES, PRAISE_ANY, LIMITS } from './config.js';
import { $, $$, esc, ask, toast, enableDragSort } from './ui.js';
import { current, update, newId, onStoreChange } from './store.js';
import { dongleSvg, randomLook } from './dongle.js';
import { newTheaterDialog } from './photos.js';
import { onScreenChange } from './router.js';

let root;
let selectedId = null;

export function friendsOf(t) {
  return [...t.friends].sort((a, b) => a.order - b.order);
}

export function isComplete(f) {
  return Boolean(f.nick.trim() && f.award.trim() && f.praise.trim());
}

const STAR = '<svg class="corner-star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5 14.9 8.6 21.5 9.4 16.6 13.9 17.9 20.5 12 17.2 6.1 20.5 7.4 13.9 2.5 9.4 9.1 8.6Z"/></svg>';

// 별 이름표 카드 (상영관 시상식에서도 써요)
export function starCardHtml(f, { tag = 'div', attrs = '' } = {}) {
  return `
    <${tag} class="star-card" ${attrs}>
      ${STAR.repeat(4)}
      <span class="star-award">${esc(f.award || '상 이름을 골라요')}</span>
      ${dongleSvg(f, { className: 'dongle star-dongle' })}
      <span class="star-nick">${esc(f.nick || '별명')}</span>
      <span class="star-praise">${esc(f.praise || '칭찬 한 줄을 적어요')}</span>
    </${tag}>`;
}

export function initStars() {
  root = $('#stars-root');
  root.addEventListener('click', onClick);
  root.addEventListener('input', onInput);
  // 상 이름을 다 쓰고 칸을 나오면, 칭찬 칸이 비어 있을 때만 예시를 채워요.
  root.addEventListener('change', (e) => {
    if (e.target.dataset?.field !== 'award' || !e.target.value.trim()) return;
    update((t) => {
      const f = t.friends.find((x) => x.id === selectedId);
      if (f && !f.praise.trim()) f.praise = firstPraise(t, f);
    });
  });
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches('[data-new-nick]')) {
      e.preventDefault();
      addOne();
    }
  });
  enableDragSort(root, (ids) => {
    update((t) => ids.forEach((id, i) => {
      const f = t.friends.find((x) => x.id === id);
      if (f) f.order = i;
    }));
  });
  onStoreChange(() => render());
  onScreenChange((id) => { if (id === 'stars') render(); });
  render();
}

function progressHtml(list) {
  const done = list.filter(isComplete).length;
  const pct = list.length ? Math.round((done / list.length) * 100) : 0;
  return `
    <div class="star-progress" role="status">
      <span>이름표 완성 <b data-done>${done}</b>/<b>${list.length}</b>명</span>
      <span class="progress-bar"><span style="width:${pct}%"></span></span>
    </div>`;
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
  const list = friendsOf(t);
  if (!list.find((f) => f.id === selectedId)) selectedId = list[0]?.id ?? null;
  const sel = list.find((f) => f.id === selectedId);
  const full = list.length >= LIMITS.friends;

  root.innerHTML = `
    ${progressHtml(list)}
    <div class="stars-grid">
      <div class="card friends-panel">
        <h3 class="panel-title">친구 목록 <small>${list.length}/${LIMITS.friends}명</small></h3>
        <div class="add-row">
          <label class="sr-only" for="new-nick">친구 별명</label>
          <input id="new-nick" class="text-input" data-new-nick maxlength="${LIMITS.nick}" placeholder="실명 대신 별명이나 번호를 써도 돼요" ${full ? 'disabled' : ''}>
          <button type="button" class="btn btn-season" data-add-one ${full ? 'disabled' : ''}>추가</button>
        </div>
        <details class="bulk">
          <summary>여러 명 한꺼번에 넣기</summary>
          <p class="hint">한 줄에 한 명씩 붙여 넣어요. 실명 대신 별명이나 번호를 써도 돼요.</p>
          <textarea class="text-input bulk-input" data-bulk rows="5" placeholder="1번 하늘이&#10;2번 별돌이&#10;3번 민트"></textarea>
          <button type="button" class="btn btn-season" data-add-bulk ${full ? 'disabled' : ''}>차례로 넣기</button>
        </details>
        ${list.length ? `<ol class="friend-list">${list.map((f, i) => `
          <li class="friend-row${f.id === selectedId ? ' is-selected' : ''}" data-id="${f.id}">
            <span class="drag-handle" role="img" aria-label="끌어서 순서 바꾸기"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="6" r="1.8"/><circle cx="15" cy="6" r="1.8"/><circle cx="9" cy="12" r="1.8"/><circle cx="15" cy="12" r="1.8"/><circle cx="9" cy="18" r="1.8"/><circle cx="15" cy="18" r="1.8"/></svg></span>
            <button type="button" class="friend-pick" data-select="${f.id}" aria-pressed="${f.id === selectedId}">
              <span class="friend-num">${i + 1}</span>
              ${dongleSvg(f, { className: 'dongle dongle-mini' })}
              <span class="friend-nick" data-row-nick="${f.id}">${esc(f.nick || '별명 없음')}</span>
              <span class="friend-state${isComplete(f) ? ' is-done' : ''}" data-row-state="${f.id}">${isComplete(f) ? '완성' : '만드는 중'}</span>
            </button>
            <button type="button" class="btn-pill btn-pill-quiet" data-delete="${f.id}">지우기</button>
          </li>`).join('')}</ol>` : '<p class="empty-note">아직 친구가 없어요. 위에서 친구를 추가해요.</p>'}
      </div>
      <div class="card editor-panel">
        ${sel ? editorHtml(t, sel) : '<p class="empty-note">친구를 추가하면 여기에서 이름표를 만들어요.</p>'}
      </div>
    </div>
    ${list.length ? `
      <h3 class="gallery-title">우리반 별 이름표</h3>
      <div class="star-gallery">${list.map((f) => starCardHtml(f, { tag: 'button', attrs: `type="button" data-select="${f.id}" data-card="${f.id}"` })).join('')}</div>` : ''}`;
}

function duplicateOf(t, f) {
  if (!f.award.trim()) return [];
  return t.friends.filter((x) => x.id !== f.id && x.award.trim() === f.award.trim());
}

function editorHtml(t, f) {
  const dup = duplicateOf(t, f);
  const swatch = (i, b) => `<button type="button" class="swatch" data-look="body" data-value="${i}" aria-pressed="${f.body === i}" title="${b.name}" style="--sw:${b.color}"><span class="sr-only">${b.name}</span></button>`;
  const option = (kind, names) => names.map((name, i) => `
    <button type="button" class="look-option" data-look="${kind}" data-value="${i}" aria-pressed="${f[kind] === i}">
      ${dongleSvg({ ...f, [kind]: i }, { className: 'dongle dongle-option' })}<span>${name}</span>
    </button>`).join('');
  return `
    <div class="editor">
      <div class="editor-preview" data-preview>${starCardHtml(f)}</div>
      <div class="editor-fields">
        <label class="field"><span>별명</span>
          <input class="text-input" data-field="nick" maxlength="${LIMITS.nick}" value="${esc(f.nick)}" placeholder="실명 대신 별명이나 번호를 써도 돼요"></label>
        <div class="look-head">
          <h4>동글이 꾸미기</h4>
          <button type="button" class="btn btn-cream btn-random" data-random>아무거나</button>
        </div>
        <p class="look-label">몸 색</p>
        <div class="swatches">${DONGLE.bodies.map((b, i) => swatch(i, b)).join('')}</div>
        <p class="look-label">모자</p>
        <div class="look-options">${option('hat', DONGLE.hats)}</div>
        <p class="look-label">소품</p>
        <div class="look-options">${option('prop', DONGLE.props)}</div>
        <label class="field"><span>상 이름</span>
          <input class="text-input" data-field="award" maxlength="${LIMITS.award}" value="${esc(f.award)}" placeholder="아래에서 고르거나 직접 써요"></label>
        <p class="dup-note" data-dup ${dup.length ? '' : 'hidden'}>${dup.length ? `${esc(dup.map((d) => d.nick || '별명 없음').join(', '))}도 같은 상을 받아요. 괜찮다면 그대로 둬도 돼요.` : ''}</p>
        <details class="award-examples">
          <summary>상 이름 예시 30개에서 고르기</summary>
          <div class="award-chips">${AWARDS.map((a) => `<button type="button" class="award-chip${t.friends.some((x) => x.award === a) ? ' is-used' : ''}" data-award="${esc(a)}" aria-pressed="${f.award === a}">${esc(a)}</button>`).join('')}</div>
        </details>
        <div class="praise-field">
          <label class="field"><span>칭찬 한 줄 <small data-praise-count>${f.praise.length}/${LIMITS.praise}</small></span>
            <input class="text-input" data-field="praise" maxlength="${LIMITS.praise}" value="${esc(f.praise)}" placeholder="예: 친구가 속상할 때 먼저 다가와 줬어요"></label>
          <button type="button" class="btn btn-ghost-dark btn-next-praise" data-next-praise>다른 예시</button>
        </div>
        <p class="praise-hint">상을 고르면 빈 칭찬 칸에 예시가 들어가요. 마음대로 고쳐 써도 돼요.</p>
      </div>
    </div>`;
}

/* ---------- 칭찬 예시 ---------- */
// 예시 30개 중 하나면 그 상의 예시, 직접 쓴 상 이름이면 어느 상에나 어울리는 예시
export function praiseExamples(award = '') {
  return AWARD_PRAISES[award.trim()] || PRAISE_ANY;
}

// 같은 상을 받은 다른 친구가 쓰지 않은 예시를 먼저 골라요.
function firstPraise(t, f) {
  const list = praiseExamples(f.award);
  const used = new Set(t.friends.filter((x) => x.id !== f.id).map((x) => x.praise.trim()));
  return list.find((p) => !used.has(p)) || list[0];
}

function nextPraise(f) {
  const list = praiseExamples(f.award);
  const i = list.indexOf(f.praise.trim());
  return list[(i + 1) % list.length];
}

/* ---------- 고치기 ---------- */
function addFriends(nicks) {
  const t = current();
  if (!t) return 0;
  const room = LIMITS.friends - t.friends.length;
  const take = nicks.map((n) => n.trim().slice(0, LIMITS.nick)).filter(Boolean).slice(0, Math.max(0, room));
  if (!take.length) return 0;
  let lastId = null;
  update((th) => {
    let order = th.friends.length;
    for (const nick of take) {
      lastId = newId('f');
      th.friends.push({ id: lastId, order: order++, nick, ...randomLook(), award: '', praise: '' });
    }
  });
  if (take.length === 1) selectedId = lastId;
  render();
  if (nicks.filter((n) => n.trim()).length > take.length) toast(`친구는 ${LIMITS.friends}명까지 넣을 수 있어요.`);
  return take.length;
}

function addOne() {
  const input = $('[data-new-nick]', root);
  if (!input?.value.trim()) return toast('별명을 적어 주세요.');
  if (addFriends([input.value])) $('[data-new-nick]', root)?.focus();
}

function setLook(kind, value) {
  update((t) => {
    const f = t.friends.find((x) => x.id === selectedId);
    if (f) f[kind] = value;
  });
}

async function onClick(e) {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.newTheater !== undefined) return newTheaterDialog();
  if (b.dataset.addOne !== undefined) return addOne();
  if (b.dataset.addBulk !== undefined) {
    const lines = $('[data-bulk]', root).value.split(/\r?\n/);
    const n = addFriends(lines);
    if (n) toast(`친구 ${n}명을 넣었어요.`);
    else toast('넣을 이름이 없어요. 한 줄에 한 명씩 적어 주세요.');
    return;
  }
  if (b.dataset.select) {
    selectedId = b.dataset.select;
    render();
    // 이름표를 눌렀거나, 좁은 화면이라 고치는 칸이 목록 아래에 있으면 그곳으로 내려가요.
    if (b.dataset.card || window.matchMedia('(max-width: 1000px)').matches) {
      $('.editor-panel', root)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    return;
  }
  if (b.dataset.delete) {
    const f = current().friends.find((x) => x.id === b.dataset.delete);
    const ok = await ask({
      title: '이름표를 지울까요?',
      body: `<p><b>${esc(f?.nick || '별명 없음')}</b> 친구의 이름표를 지워요.</p>`,
      buttons: [{ label: '지우기', value: true, kind: 'season' }, { label: '그대로 두기', cancel: true, kind: 'ghost-dark' }],
    });
    if (ok) update((t) => {
      t.friends = t.friends.filter((x) => x.id !== b.dataset.delete);
      friendsOf(t).forEach((x, i) => { x.order = i; });
    });
    return;
  }
  if (b.dataset.look) return setLook(b.dataset.look, Number(b.dataset.value));
  if (b.dataset.random !== undefined) {
    update((t) => {
      const f = t.friends.find((x) => x.id === selectedId);
      if (f) Object.assign(f, randomLook());
    });
    return;
  }
  if (b.dataset.award) {
    update((t) => {
      const f = t.friends.find((x) => x.id === selectedId);
      if (!f) return;
      f.award = b.dataset.award;
      if (!f.praise.trim()) f.praise = firstPraise(t, f);
    });
    return;
  }
  if (b.dataset.nextPraise !== undefined) {
    update((t) => {
      const f = t.friends.find((x) => x.id === selectedId);
      if (f) f.praise = nextPraise(f);
    });
  }
}

// 글자를 쓰는 중에는 화면 전체를 다시 그리지 않고, 바뀐 곳만 고쳐요.
function onInput(e) {
  const input = e.target.closest('[data-field]');
  if (!input) return;
  const field = input.dataset.field;
  let f = null;
  const t = update((th) => {
    f = th.friends.find((x) => x.id === selectedId);
    if (f) f[field] = input.value.slice(0, LIMITS[field]);
  }, { quiet: true });
  if (!f) return;
  $('[data-preview]', root).innerHTML = starCardHtml(f);
  const card = $(`[data-card="${f.id}"]`, root);
  if (card) card.outerHTML = starCardHtml(f, { tag: 'button', attrs: `type="button" data-select="${f.id}" data-card="${f.id}"` });
  if (field === 'nick') $(`[data-row-nick="${f.id}"]`, root).textContent = f.nick || '별명 없음';
  if (field === 'praise') $('[data-praise-count]', root).textContent = `${f.praise.length}/${LIMITS.praise}`;
  if (field === 'award') {
    const dup = duplicateOf(t, f);
    const note = $('[data-dup]', root);
    note.hidden = !dup.length;
    note.textContent = dup.length ? `${dup.map((d) => d.nick || '별명 없음').join(', ')}도 같은 상을 받아요. 괜찮다면 그대로 둬도 돼요.` : '';
    $$('[data-award]', root).forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.award === f.award)));
  }
  const state = $(`[data-row-state="${f.id}"]`, root);
  state.textContent = isComplete(f) ? '완성' : '만드는 중';
  state.classList.toggle('is-done', isComplete(f));
  const list = friendsOf(t);
  $('.star-progress', root).outerHTML = progressHtml(list);
}
