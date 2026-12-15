// 4 상영 준비: 배경음악, 한 장면 시간, 상영 순서, 선생님 편지, 총 상영 시간, 우리반 초대장
import { PROGRAM, TIMING, MUSIC, LIMITS, SEASONS } from './config.js';
import { $, esc, toast } from './ui.js';
import { current, update, scenesOf, onStoreChange } from './store.js';
import { library, itemsOf, linkScenes, linkMusic, openUrl, onLibraryChange } from './folder.js';
import { folderBarHtml, refreshFolderLabels, newTheaterDialog } from './photos.js';
import { onScreenChange } from './router.js';

let root;
let preview = null; // 미리 듣기: { audio, name, release }

/* ---------- 함께 쓰는 계산 ---------- */
// 편지를 한 줄씩: 줄바꿈으로 나누고, 너무 긴 줄은 문장으로 나눠요.
export function letterLines(text) {
  return String(text || '')
    .split(/\r?\n/)
    .flatMap((line) => (line.length > 40 ? line.split(/(?<=[.!?。…~])\s+/) : [line]))
    .map((l) => l.trim())
    .filter(Boolean);
}

function videoSeconds(scene, link) {
  const item = link.bySceneId.get(scene.id);
  return item?.duration ?? scene.duration ?? TIMING.unknownVideo;
}

// 총 상영 시간 = 장면 수 × 시간 + 영상 길이 + 시상식 한 명당 8초 (+ 카운트다운·제목·편지·크레딧)
export function estimate(t) {
  const p = t.settings.program;
  const link = linkScenes(t);
  const sec = t.settings.secondsPerScene;
  const parts = [];
  let unknown = false;
  const scenes = t.scenes;
  if (p.countdown) parts.push({ label: '개막', sec: TIMING.countdown + TIMING.opening });
  if (p.seasons && scenes.length) {
    let s = 0;
    for (const season of SEASONS) {
      const list = scenesOf(t, season.name);
      if (!list.length) continue;
      s += TIMING.seasonTitle;
      for (const sc of list) {
        if (sc.kind === 'video') {
          if (link.bySceneId.get(sc.id)?.duration == null && sc.duration == null) unknown = true;
          s += videoSeconds(sc, link);
        } else s += sec;
      }
    }
    parts.push({ label: `계절별 장면 ${scenes.length}개`, sec: s });
  }
  const laughs = scenes.filter((sc) => sc.laugh);
  if (p.laughs && laughs.length) {
    parts.push({ label: `웃음 장면 ${laughs.length}개`, sec: laughs.reduce((a, sc) => a + (sc.kind === 'video' ? Math.min(TIMING.laughVideoMax, videoSeconds(sc, link)) : TIMING.laugh), 0) });
  }
  if (p.awards && t.friends.length) parts.push({ label: `시상식 ${t.friends.length}명`, sec: t.friends.length * TIMING.award });
  const lines = letterLines(t.settings.letter);
  if (p.letter && lines.length) parts.push({ label: '선생님 편지', sec: lines.length * TIMING.letterLine + 4 });
  if (p.credits) parts.push({ label: '엔딩 크레딧', sec: TIMING.creditsBase + t.friends.length * TIMING.creditsPerFriend });
  const total = parts.reduce((a, x) => a + x.sec, 0);
  return { total, parts, unknown };
}

export function minutesText(sec) {
  if (sec < 60) return `약 ${Math.max(1, Math.round(sec))}초`;
  return `약 ${Math.round(sec / 60)}분`;
}

/* ---------- 화면 ---------- */
export function initReady() {
  root = $('#ready-root');
  root.addEventListener('click', onClick);
  root.addEventListener('input', onInput);
  root.addEventListener('change', onInput);
  onStoreChange(() => render());
  onLibraryChange(() => render());
  onScreenChange((id) => {
    if (id === 'ready') render();
    else stopPreview();
  });
  render();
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
  const s = t.settings;
  root.innerHTML = `
    <div class="ready-grid">
      <section class="card ready-card ready-music" aria-labelledby="ready-music-title">${musicHtml(t)}</section>
      <section class="card ready-card" aria-labelledby="ready-time-title">
        <h3 id="ready-time-title" class="card-title">한 장면 시간</h3>
        <p class="hint">사진 한 장이 화면에 머무는 시간이에요. 영상은 끝까지 재생해요.</p>
        <div class="segmented" role="radiogroup" aria-label="한 장면 시간">
          ${TIMING.sceneChoices.map((n) => `<button type="button" role="radio" class="seg" data-seconds="${n}" aria-checked="${s.secondsPerScene === n}">${n}초${n === 6 ? ' <small>(기본)</small>' : ''}</button>`).join('')}
        </div>
        <h3 class="card-title card-title-gap">상영 순서</h3>
        <p class="hint">켠 것만 이 순서대로 상영해요.</p>
        <ol class="program-list">
          ${PROGRAM.map((p, i) => `
            <li><button type="button" class="switch-row" role="switch" data-program="${p.key}" aria-checked="${s.program[p.key]}">
              <span class="program-num">${i + 1}</span><span class="program-label">${p.label}</span><span class="switch" aria-hidden="true"><span></span></span>
            </button></li>`).join('')}
        </ol>
      </section>
      <section class="card ready-card ready-letter" aria-labelledby="ready-letter-title">
        <h3 id="ready-letter-title" class="card-title">선생님 편지</h3>
        <label class="field"><span class="sr-only">선생님 편지</span>
          <textarea class="text-input letter-input" data-letter maxlength="${LIMITS.letter}" rows="7" placeholder="한 줄씩 천천히 나와요. 줄을 바꾸면 다음 줄이 돼요.">${esc(s.letter)}</textarea></label>
        <p class="counter-line"><span data-letter-count>${s.letter.length}</span>/${LIMITS.letter}자</p>
        <p class="look-label">미리보기</p>
        <div class="letter-preview" data-letter-preview>${letterPreviewHtml(s.letter)}</div>
        <label class="field teacher-name-field"><span>크레딧에 나올 선생님 이름</span>
          <input class="text-input" data-teacher-name maxlength="${LIMITS.teacherName}" value="${esc(s.teacherName || '')}" placeholder="예: 김하늘 선생님" autocomplete="off"></label>
        <p class="counter-line">비워 두면 크레딧 마지막에 ‘담임 선생님’이 나와요.</p>
      </section>
    </div>
    <div class="total-bar" data-total>${totalHtml(t)}</div>
    ${inviteHtml(t)}`;
  refreshFolderLabels(root);
}

function musicHtml(t) {
  const lib = library();
  const chosen = t.settings.music;
  const linked = linkMusic(chosen);
  const missing = linked.filter((m) => !m.item);
  const music = itemsOf('music');
  const full = chosen.length >= MUSIC.max;
  const list = lib.loaded
    ? (music.length
      ? `<ul class="music-list">${music.map((m) => {
        const index = chosen.indexOf(m.name);
        const on = index >= 0;
        return `
          <li class="music-row${on ? ' is-on' : ''}">
            <button type="button" class="music-pick" data-music="${esc(m.name)}" aria-pressed="${on}" ${!on && full ? 'disabled' : ''}>
              <span class="music-order">${on ? index + 1 : ''}</span>
              <span class="music-name">${esc(m.name)}</span>
            </button>
            <button type="button" class="btn-pill" data-listen="${esc(m.key)}" aria-pressed="${preview?.name === m.name}">${preview?.name === m.name ? '멈추기' : '미리 듣기'}</button>
          </li>`;
      }).join('')}</ul>`
      : '<p class="empty-note">사진 폴더에 음악 파일(mp3, m4a)이 없어요. 폴더에 음악을 넣고 다시 열어 주세요.</p>')
    : `${chosen.length ? `<p>고른 음악: ${chosen.map((n) => `<b>${esc(n)}</b>`).join(', ')}</p>` : ''}
       <p class="hint">사진 폴더를 열면 폴더 안의 음악에서 고를 수 있어요.</p>
       ${folderBarHtml()}`;
  return `
    <h3 id="ready-music-title" class="card-title">배경음악 <small>${chosen.length}/${MUSIC.max}곡</small></h3>
    <p class="copyright-note">${MUSIC.copyright}</p>
    <p class="hint">사진 폴더 안의 음악에서 1~3곡을 골라요. 고른 순서대로 이어서 나와요. 설정에는 파일 이름만 저장해요.</p>
    ${lib.loaded && missing.length ? `<p class="notice notice-warn">음악을 찾을 수 없어요: ${missing.map((m) => esc(m.name)).join(', ')}. 사진 폴더에 그 음악이 있는지 봐 주세요. <button type="button" class="btn-pill" data-drop-missing>목록에서 빼기</button></p>` : ''}
    ${list}`;
}

function letterPreviewHtml(text) {
  const lines = letterLines(text);
  return lines.length ? lines.map((l) => `<p>${esc(l)}</p>`).join('') : '<p class="empty-note">편지를 쓰면 여기에 상영관 모습으로 보여요.</p>';
}

function totalHtml(t) {
  const { total, parts, unknown } = estimate(t);
  return `
    <p class="total-main">총 상영 시간 <b>${minutesText(total)}</b></p>
    <p class="total-parts">${parts.map((p) => `${esc(p.label)} ${minutesText(p.sec)}`).join(' · ') || '켠 순서가 없어요'}</p>
    ${unknown ? '<p class="total-parts">영상 길이는 사진 폴더를 열면 더 정확해져요.</p>' : ''}`;
}

/* ---------- 초대장 ---------- */
function formatDate(value) {
  if (!value) return '';
  const d = new Date(`${value}T00:00:00`);
  if (Number.isNaN(d.getTime())) return value;
  return `${d.getMonth() + 1}월 ${d.getDate()}일 ${'일월화수목금토'[d.getDay()]}요일`;
}

function formatClock(value) {
  if (!value) return '';
  const [h, m] = value.split(':').map(Number);
  const half = h < 12 ? '오전' : '오후';
  const hh = h % 12 || 12;
  return `${half} ${hh}시${m ? ` ${m}분` : ''}`;
}

export function inviteSheetHtml(t) {
  const inv = t.settings.invite;
  const blossom = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${[0, 72, 144, 216, 288].map((r) => `<ellipse cy="-7" rx="5" ry="7" fill="#F4A7B9" transform="rotate(${r})"/>`).join('')}<circle r="3" fill="#F2C14E"/></g>`;
  const maple = 'M0-12 3-5 9-8 7-2 12 0 6 3 8 8 2 6 0 12-2 6-8 8-6 3-12 0-7-2-9-8-3-5Z';
  const flake = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" stroke="#9CC3E6" stroke-width="2.4" stroke-linecap="round">${[0, 60, 120].map((a) => `<line y1="-10" y2="10" transform="rotate(${a})"/>`).join('')}</g>`;
  const star = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0-10 2.9-3.9 9.5-3.1 4.6 1.4 5.9 8 0 4.7-5.9 8-4.6 1.4-9.5-3.1-2.9-3.9Z" fill="#F2C14E"/>`;
  const corners = `
    <svg class="inv-corner inv-tl" viewBox="0 0 120 120" aria-hidden="true">
      <path d="M0 18Q40 22 62 48T108 70" fill="none" stroke="#8C6A4F" stroke-width="5" stroke-linecap="round"/>
      ${blossom(30, 22, 1.2)}${blossom(62, 46, 1.4)}${blossom(92, 64, 1)}${blossom(14, 46, .8)}</svg>
    <svg class="inv-corner inv-tr" viewBox="0 0 120 120" aria-hidden="true">
      ${[0, 1, 2, 3].map((k) => `<path d="M10 ${22 + k * 16}q12-9 24 0t24 0 24 0 24 0" fill="none" stroke="${k % 2 ? '#9FD6EA' : '#4FB3D9'}" stroke-width="5" stroke-linecap="round"/>`).join('')}</svg>
    <svg class="inv-corner inv-bl" viewBox="0 0 120 120" aria-hidden="true">
      <path transform="translate(34 74) rotate(-20) scale(2)" d="${maple}" fill="#E58A4E"/>
      <path transform="translate(76 92) rotate(25) scale(1.5)" d="${maple}" fill="#F2C14E"/>
      <path transform="translate(20 104) rotate(60) scale(1.1)" d="${maple}" fill="#C9673A"/></svg>
    <svg class="inv-corner inv-br" viewBox="0 0 120 120" aria-hidden="true">
      ${flake(84, 40, 1.6)}${flake(50, 78, 1.2)}${flake(94, 92, 1)}${flake(62, 30, .8)}</svg>`;
  const rows = [
    ['날짜', formatDate(inv.date)],
    ['시간', formatClock(inv.time)],
    ['장소', inv.place],
  ];
  return `
    <article class="invite-sheet" aria-label="우리반 초대장">
      ${corners}
      <svg class="inv-stars" viewBox="0 0 210 297" aria-hidden="true">
        ${star(40, 120, .9)}${star(172, 128, .7)}${star(30, 200, .6)}${star(182, 210, 1)}${star(105, 22, .8)}${star(150, 268, .7)}${star(58, 270, .6)}
      </svg>
      <p class="inv-kicker">우리반 학년말 상영회에 초대합니다</p>
      <div class="inv-arch">
        <div class="inv-arch-inner">
          <p class="inv-class">${esc(t.className || '우리반')}</p>
          <h2 class="inv-title">우리반<br>사계절 극장</h2>
          <p class="inv-line">봄·여름·가을·겨울, 함께한 1년을<br>영화로 만나요</p>
        </div>
      </div>
      <dl class="inv-info">
        ${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v) || '<span class="inv-blank"></span>'}</dd></div>`).join('')}
      </dl>
      <p class="inv-foot">★ 따뜻한 박수와 웃음을 가지고 와 주세요 ★</p>
    </article>`;
}

function inviteHtml(t) {
  const inv = t.settings.invite;
  return `
    <section class="card invite-wrap" aria-labelledby="invite-title">
      <div class="invite-form">
        <h3 id="invite-title" class="card-title">우리반 초대장</h3>
        <p class="hint">적으면 바로 오른쪽 초대장에 나와요. A4 세로 한 장으로 인쇄돼요.</p>
        <label class="field"><span>반 이름</span><input class="text-input" data-class-name maxlength="${LIMITS.className}" value="${esc(t.className)}" placeholder="예: 3학년 2반"></label>
        <label class="field"><span>날짜</span><input class="text-input" type="date" data-invite="date" value="${esc(inv.date)}"></label>
        <label class="field"><span>시간</span><input class="text-input" type="time" data-invite="time" value="${esc(inv.time)}"></label>
        <label class="field"><span>장소</span><input class="text-input" data-invite="place" maxlength="${LIMITS.place}" value="${esc(inv.place)}" placeholder="예: 3학년 2반 교실"></label>
        <button type="button" class="btn btn-season" data-print>인쇄하기</button>
        <p class="hint">인쇄 창에서 용지는 A4, 방향은 세로, ‘배경 그래픽’을 켜 주세요. PDF로 저장해도 돼요.</p>
      </div>
      <div class="invite-preview" data-invite-preview>${inviteSheetHtml(t)}</div>
    </section>`;
}

/* ---------- 미리 듣기 ---------- */
function stopPreview() {
  if (!preview) return;
  preview.audio.pause();
  preview.audio.removeAttribute('src');
  preview.release();
  preview = null;
}

function togglePreview(key) {
  const item = library().items.find((i) => i.key === key);
  if (!item) return;
  const same = preview?.name === item.name;
  stopPreview();
  if (!same) {
    const { url, release } = openUrl(item);
    const audio = new Audio(url);
    audio.volume = MUSIC.volume;
    preview = { audio, name: item.name, release };
    audio.addEventListener('ended', () => { stopPreview(); render(); });
    audio.play().catch(() => {
      toast('이 음악을 재생할 수 없어요. MP3로 바꿔 주세요.');
      stopPreview();
      render();
    });
  }
  render();
}

/* ---------- 누르기·쓰기 ---------- */
function onClick(e) {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.newTheater !== undefined) return newTheaterDialog();
  if (b.dataset.music) {
    const name = b.dataset.music;
    update((t) => {
      const list = t.settings.music;
      const i = list.indexOf(name);
      if (i >= 0) list.splice(i, 1);
      else if (list.length < MUSIC.max) list.push(name);
    });
    return;
  }
  if (b.dataset.listen) return togglePreview(b.dataset.listen);
  if (b.dataset.dropMissing !== undefined) {
    const names = new Set(linkMusic(current().settings.music).filter((m) => !m.item).map((m) => m.name));
    update((t) => { t.settings.music = t.settings.music.filter((n) => !names.has(n)); });
    return;
  }
  if (b.dataset.seconds) {
    update((t) => { t.settings.secondsPerScene = Number(b.dataset.seconds); });
    return;
  }
  if (b.dataset.program) {
    update((t) => { t.settings.program[b.dataset.program] = !t.settings.program[b.dataset.program]; });
    return;
  }
  if (b.dataset.print !== undefined) {
    stopPreview();
    window.print();
  }
}

function onInput(e) {
  const el = e.target;
  if (el.matches('[data-letter]')) {
    const value = el.value.slice(0, LIMITS.letter);
    const t = update((th) => { th.settings.letter = value; }, { quiet: true });
    $('[data-letter-count]', root).textContent = value.length;
    $('[data-letter-preview]', root).innerHTML = letterPreviewHtml(value);
    $('[data-total]', root).innerHTML = totalHtml(t);
    return;
  }
  if (el.matches('[data-teacher-name]')) {
    update((th) => { th.settings.teacherName = el.value.slice(0, LIMITS.teacherName); }, { quiet: true });
    return;
  }
  if (el.matches('[data-invite]')) {
    const t = update((th) => { th.settings.invite[el.dataset.invite] = el.value.slice(0, LIMITS.place); }, { quiet: true });
    $('[data-invite-preview]', root).innerHTML = inviteSheetHtml(t);
    return;
  }
  if (el.matches('[data-class-name]')) {
    const t = update((th) => { th.className = el.value.slice(0, LIMITS.className); }, { quiet: true });
    $('[data-invite-preview]', root).innerHTML = inviteSheetHtml(t);
  }
}
