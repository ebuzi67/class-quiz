// 5 상영관: 전자칠판에서 반 전체가 함께 보는 전체화면 상영
// 사진·음악은 선생님 폴더에서 메모리로만 불러오고, 다음 장면 2개만 미리 불러와요. 지나간 것은 바로 풀어 줘요.
import { SEASONS, TIMING, MUSIC } from './config.js';
import { $, esc, toast, ask } from './ui.js';
import { recordStatus, resetCrashLevel, startRecording, stopRecording, downloadVideo, clearTemp } from './recorder.js';
import { current, scenesOf, onStoreChange } from './store.js';
import { library, linkScenes, linkMusic, openUrl, onLibraryChange } from './folder.js';
import { setSeason, getSeason, decorLayersHtml } from './season.js';
import { setCinema, burst } from './effects.js';
import { starCardHtml, friendsOf } from './stars.js';
import { letterLines, estimate, minutesText } from './ready.js';
import { dongleSvg } from './dongle.js';
import { folderBarHtml, refreshFolderLabels } from './photos.js';
import { onScreenChange } from './router.js';

const PRELOAD = 2; // 미리 불러올 다음 장면 수
const endListeners = new Set();
let root;
let P = null; // 상영 중인 상태

export function onScreeningEnd(fn) {
  endListeners.add(fn);
}

export function isPlaying() {
  return Boolean(P);
}

/* ---------- 상영 전 확인 화면 ---------- */
export function initScreening() {
  root = $('#screening-root');
  root.addEventListener('click', (e) => {
    if (e.target.closest('[data-start]')) startScreening();
    else if (e.target.closest('[data-start-record]')) recordFlow();
    else if (e.target.closest('[data-record-reset]')) { resetCrashLevel(); renderCheck(); toast('녹화 단추를 다시 켰어요.'); }
  });
  onStoreChange(() => renderCheck());
  onLibraryChange(() => renderCheck());
  onScreenChange((id) => { if (id === 'screening') renderCheck(); });
  renderCheck();
}

function renderCheck() {
  if (!root || P) return;
  const t = current();
  if (!t) {
    root.innerHTML = '<div class="card empty-card"><p>아직 극장이 없어요. 먼저 극장을 열어 주세요.</p><button type="button" class="btn btn-season" data-action="newTheater">새 극장 열기</button></div>';
    return;
  }
  const lib = library();
  const link = linkScenes(t);
  const playable = t.scenes.filter((s) => link.bySceneId.has(s.id)).length;
  const music = linkMusic(t.settings.music);
  const needFolder = !lib.loaded && (t.scenes.length > 0 || music.length > 0);
  const { total } = estimate(t);
  const row = (ok, text) => `<li class="${ok ? 'is-ok' : 'is-warn'}"><span class="check-dot" aria-hidden="true"></span>${text}</li>`;
  root.innerHTML = `
    <div class="screening-panel">
      <div class="card screening-check">
        <h3 class="card-title">상영 전에 확인해요</h3>
        <ul class="check-list">
          ${row(true, `극장: <b>${esc(t.className || '우리반')}</b> (${t.year}학년도)`)}
          ${row(lib.loaded, lib.loaded ? `사진 폴더: <b>${esc(lib.name)}</b>` : '사진 폴더를 아직 안 열었어요')}
          ${row(playable > 0 || !t.scenes.length, lib.loaded ? `장면 ${playable}개${link.missing.length + link.renamed.length ? ` (찾을 수 없는 사진 ${link.missing.length + link.renamed.length}장은 건너뛰어요)` : ''}` : `장면 ${t.scenes.length}개`)}
          ${row(true, `별 이름표 ${t.friends.length}명`)}
          ${row(!lib.loaded || music.every((m) => m.item), music.length ? `배경음악 ${music.length}곡${lib.loaded && music.some((m) => !m.item) ? ' (찾을 수 없는 곡은 건너뛰어요)' : ''}` : '배경음악 없음')}
          ${row(true, `총 상영 시간 <b>${minutesText(total)}</b>`)}
        </ul>
        ${needFolder ? `<p class="notice notice-warn"><b>사진 폴더를 먼저 열어 주세요.</b> 사진과 음악은 선생님 폴더에서 불러와요.</p>${folderBarHtml()}` : ''}
        <button type="button" class="btn btn-season btn-start" data-start ${needFolder ? 'disabled' : ''}>상영 시작</button>
        <p class="hint">전체화면으로 상영해요. 화면을 누르면 큰 단추(이전·일시정지·다음·나가기)가 나와요.<br>키보드: ← 이전, → 다음, 스페이스 일시정지, Esc 나가기</p>
        ${recordBoxHtml(needFolder, total)}
      </div>
    </div>`;
  refreshFolderLabels(root);
}

function recordBoxHtml(needFolder, total) {
  const st = recordStatus();
  if (!st.ok && st.reason === 'crashed') {
    return `
      <div class="record-box">
        <p class="notice notice-warn">이 기기에서는 녹화하다 페이지가 멈춘 적이 있어서 녹화 단추를 꺼 두었어요. 상영은 그대로 할 수 있어요.
          영상으로 남기려면 컴퓨터의 화면 녹화를 써 주세요(윈도우: <b>Win + Alt + R</b>).</p>
        <button type="button" class="btn btn-ghost-dark" data-record-reset>녹화 단추 다시 켜기</button>
      </div>`;
  }
  if (!st.ok) return '';
  const p = st.profile;
  return `
    <div class="record-box">
      <button type="button" class="btn btn-ghost-dark btn-record" data-start-record ${needFolder ? 'disabled' : ''}><span class="rec-dot" aria-hidden="true"></span>녹화하며 상영</button>
      <p class="hint">상영하면서 이 화면과 소리를 영상 파일(webm, ${p.width}x${p.height})로 저장해요. 상영 시간만큼 걸려요(${minutesText(total)}).</p>
      ${st.safe ? '<p class="hint">지난번 녹화가 중간에 멈춰서, 이번에는 더 작은 크기로 안전하게 녹화해요.</p>' : ''}
      <p class="record-privacy">영상에는 아이들 사진과 별명이 그대로 들어가요. 학교 공용 폴더나 단톡방, 인터넷에 올리지 말고 USB나 내 드라이브에 보관하세요.</p>
    </div>`;
}

/* ---------- 상영 순서 만들기 ---------- */
function buildSteps(t, link) {
  const p = t.settings.program;
  const steps = [];
  if (p.countdown) steps.push({ kind: 'countdown' });
  steps.push({ kind: 'opening' });
  if (p.seasons) {
    for (const season of SEASONS) {
      const list = scenesOf(t, season.name).filter((sc) => link.bySceneId.has(sc.id));
      if (!list.length) continue;
      steps.push({ kind: 'seasonTitle', season, count: list.length });
      for (const sc of list) steps.push({ kind: 'scene', scene: sc, item: link.bySceneId.get(sc.id), season, sec: t.settings.secondsPerScene });
    }
  }
  if (p.laughs) {
    const laughs = SEASONS.flatMap((season) => scenesOf(t, season.name)
      .filter((sc) => sc.laugh && link.bySceneId.has(sc.id))
      .map((sc) => ({ kind: 'scene', scene: sc, item: link.bySceneId.get(sc.id), season, sec: TIMING.laugh, laugh: true })));
    if (laughs.length) steps.push({ kind: 'title', title: '웃음 장면 모음', sub: '우리반이 가장 많이 웃은 순간들', sec: 3.5 }, ...laughs);
  }
  const friends = friendsOf(t);
  if (p.awards && friends.length) {
    steps.push({ kind: 'title', title: '별 이름표 시상식', sub: '오늘의 주인공은 바로…', sec: 4 });
    for (const f of friends) steps.push({ kind: 'award', friend: f });
  }
  const lines = letterLines(t.settings.letter);
  if (p.letter && lines.length) steps.push({ kind: 'letter', lines });
  if (p.credits) steps.push({ kind: 'credits', friends, teacher: t.settings.teacherName?.trim() || '담임 선생님' });
  steps.push({ kind: 'end' });
  return steps;
}

/* ---------- 멈출 수 있는 타이머 ---------- */
function later(ms, fn) {
  const tm = { fn, remaining: ms, id: 0, start: 0 };
  P.timers.push(tm);
  if (!P.paused) arm(tm);
  return tm;
}
function arm(tm) {
  tm.start = performance.now();
  tm.id = setTimeout(() => {
    if (!P) return;
    P.timers = P.timers.filter((x) => x !== tm);
    tm.fn();
  }, Math.max(0, tm.remaining));
}
function pauseTimers() {
  for (const tm of P.timers) {
    clearTimeout(tm.id);
    tm.remaining -= performance.now() - tm.start;
  }
}
function clearTimers() {
  for (const tm of P.timers) clearTimeout(tm.id);
  P.timers = [];
}

/* ---------- 배경음악: 차례로, 바뀔 때 부드럽게 ---------- */
class Music {
  constructor(items) {
    this.items = items;
    this.index = -1;
    this.cur = null;
    this.ducked = false;
    this.failed = 0;
  }
  level() { return this.ducked ? MUSIC.duckVolume : MUSIC.volume; }
  start() { if (this.items.length && !this.cur) this.play(0); }
  play(i) {
    if (!this.items.length || this.failed >= this.items.length) return;
    this.index = i % this.items.length;
    const { url, release } = openUrl(this.items[this.index]);
    const audio = new Audio(url);
    audio.volume = 0;
    const track = { audio, release, fading: false, dropped: false };
    audio.addEventListener('timeupdate', () => {
      if (!track.fading && audio.duration && audio.duration - audio.currentTime < MUSIC.fadeSec) this.next();
    });
    audio.addEventListener('ended', () => this.drop(track));
    audio.addEventListener('error', () => {
      this.failed++;
      this.drop(track);
      if (this.cur === null) this.next();
    });
    if (this.cur) this.fadeOut(this.cur, MUSIC.fadeSec * 1000);
    this.cur = track;
    audio.play().then(() => { this.failed = 0; }).catch(() => {});
    if (P?.paused) audio.pause();
    this.ramp(audio, this.level(), MUSIC.fadeSec * 1000);
  }
  next() { this.play(this.index + 1); }
  ramp(audio, to, ms) {
    clearInterval(audio.rampId);
    const from = audio.volume;
    const t0 = performance.now();
    audio.rampId = setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / ms);
      audio.volume = Math.max(0, Math.min(1, from + (to - from) * k));
      if (k >= 1) clearInterval(audio.rampId);
    }, 50);
  }
  fadeOut(track, ms) {
    track.fading = true;
    if (this.cur === track) this.cur = null;
    this.ramp(track.audio, 0, ms);
    setTimeout(() => this.drop(track), ms + 100);
  }
  drop(track) {
    if (track.dropped) return;
    track.dropped = true;
    clearInterval(track.audio.rampId);
    track.audio.pause();
    track.audio.removeAttribute('src');
    track.audio.load();
    track.release();
    if (this.cur === track) this.cur = null;
  }
  duck(on) {
    this.ducked = on;
    if (this.cur) this.ramp(this.cur.audio, this.level(), 700);
  }
  pause() { this.cur?.audio.pause(); }
  resume() { this.cur?.audio.play().catch(() => {}); }
  stop(ms = 1500) { if (this.cur) this.fadeOut(this.cur, ms); }
}

/* ---------- 사진·영상 미리 불러오기 ---------- */
function preload() {
  const want = new Set();
  const step = P.steps[P.i];
  if (step?.kind === 'scene') want.add(P.i);
  let ahead = 0;
  for (let j = P.i + 1; j < P.steps.length && ahead < PRELOAD; j++) {
    if (P.steps[j].kind === 'scene') {
      want.add(j);
      ahead++;
    }
  }
  for (const [j, m] of P.media) {
    if (!want.has(j)) {
      m.release();
      P.media.delete(j);
    }
  }
  for (const j of want) {
    if (P.media.has(j)) continue;
    const s = P.steps[j];
    const { url, release } = openUrl(s.item);
    const entry = { url, release };
    if (s.item.kind === 'photo') {
      const img = new Image();
      img.src = url;
      entry.ready = img.decode().catch(() => {});
    }
    P.media.set(j, entry);
  }
}

/* ---------- 화면 층 바꾸기 (부드럽게 겹쳐 바뀌어요) ---------- */
function layer(html, cls = '') {
  const stage = P.stage;
  for (const old of stage.querySelectorAll('.pl-layer:not(.is-leaving)')) {
    old.classList.add('is-leaving');
    setTimeout(() => old.remove(), 900);
  }
  const el = document.createElement('div');
  el.className = `pl-layer ${cls}`;
  el.innerHTML = html;
  stage.append(el);
  return el;
}

function archHtml(inner) {
  return `
    <div class="pl-arch"><div class="arch-wrap">
      <div class="decor">${decorLayersHtml()}</div>
      <div class="arch-screen"><div class="arch-inner pl-arch-inner">${inner}</div></div>
    </div></div>`;
}

/* ---------- 장면별 보여 주기 ---------- */
const show = {
  countdown() {
    const el = layer('<div class="pl-count" aria-live="off"></div><p class="pl-tip" hidden>화면을 한 번 눌러 주세요</p>', 'pl-center');
    const num = $('.pl-count', el);
    let n = TIMING.countdown;
    const tick = () => {
      num.textContent = n;
      num.classList.remove('is-tick');
      void num.offsetWidth;
      num.classList.add('is-tick');
      if (n === 0) {
        P.onTap = () => next();
        if (P.rec) later(1200, next); // 녹화할 때는 저절로 시작해요
        else $('.pl-tip', el).hidden = false;
        return;
      }
      n--;
      later(1000, tick);
    };
    tick();
  },

  opening() {
    const t = P.theater;
    const title = `${t.className || '우리반'} 사계절 극장`;
    const el = layer(`
      ${archHtml(`<p class="pl-open-title">${esc(title)}</p>`)}
      <div class="pl-lamps">${'<span class="lamp"></span>'.repeat(5)}</div>`, 'pl-center pl-opening');
    const lamps = el.querySelectorAll('.lamp');
    lamps.forEach((lamp, k) => later(250 + k * 220, () => lamp.classList.add('is-on')));
    later(1400, () => {
      el.classList.add('is-lit');
      burst(110);
      P.music.start();
    });
    later(TIMING.opening * 1000 + 1400, () => next());
  },

  seasonTitle(step) {
    setSeason(step.season.name);
    layer(archHtml(`<p class="pl-season-name">${step.season.name}</p><p class="pl-season-line">${esc(step.season.line)}</p>`), 'pl-center');
    later(TIMING.seasonTitle * 1000, () => next());
  },

  title(step) {
    layer(`<div class="pl-title-card"><p class="pl-title">${esc(step.title)}</p><p class="pl-sub">${esc(step.sub)}</p></div>`, 'pl-center');
    later(step.sec * 1000, () => next());
  },

  scene(step) {
    if (getSeason()?.id !== step.season.id) setSeason(step.season.name);
    const media = P.media.get(P.i);
    const caption = step.scene.caption ? `<p class="pl-caption">${esc(step.scene.caption)}</p>` : '';
    const badge = step.laugh ? '<span class="pl-badge">웃음 장면</span>' : '';
    if (step.item.kind === 'video') {
      const el = layer(`<div class="pl-media"><video class="pl-video" playsinline preload="auto"></video></div>${caption}${badge}`, 'pl-scene');
      const video = $('video', el);
      video.src = media.url;
      P.video = video;
      P.music.duck(true);
      const done = () => { if (P?.video === video) next(); };
      video.addEventListener('ended', done);
      video.addEventListener('error', () => {
        layer('<div class="pl-title-card"><p class="pl-sub">이 영상은 이 브라우저에서 재생할 수 없어요. MP4로 바꿔 주세요.</p></div>', 'pl-center');
        later(2500, () => next());
      });
      if (step.laugh) later(TIMING.laughVideoMax * 1000, done);
      if (!P.paused) video.play().catch(() => { video.muted = true; video.play().catch(() => {}); });
      P.cleanup = () => {
        video.pause();
        video.removeAttribute('src');
        video.load();
        if (P) { P.video = null; P.music.duck(false); }
      };
      return;
    }
    const kb = `kb-${P.i % 4}`;
    layer(`<div class="pl-media"><img class="pl-photo ${kb}" src="${media.url}" alt="" style="animation-duration:${step.sec + 1}s"></div>${caption}${badge}`, 'pl-scene');
    later(step.sec * 1000, () => next());
  },

  award(step) {
    const el = layer(`
      <div class="award-flip" role="button" aria-label="카드 열기">
        <div class="award-inner">
          <div class="award-back"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5 14.9 8.6 21.5 9.4 16.6 13.9 17.9 20.5 12 17.2 6.1 20.5 7.4 13.9 2.5 9.4 9.1 8.6Z"/></svg><p>누가 받을까요?</p></div>
          <div class="award-front">${starCardHtml(step.friend)}</div>
        </div>
        <div class="dust"></div>
      </div>
      <p class="pl-tip">카드를 눌러 열어요</p>`, 'pl-center pl-award');
    let open = false;
    const flip = () => {
      if (open) return;
      open = true;
      el.classList.add('is-open');
      $('.pl-tip', el).textContent = '다시 누르면 다음 친구';
      stardust($('.dust', el));
    };
    P.onTap = () => (open ? next() : flip());
    if (P.rec) { // 녹화할 때는 카드가 저절로 열리고 넘어가요
      $('.pl-tip', el).hidden = true;
      later(1800, flip);
      later(TIMING.award * 1000, () => next());
    }
  },

  letter(step) {
    const el = layer(`<div class="pl-letter"><p class="pl-letter-head">선생님 편지</p><div class="pl-letter-lines"></div></div>`, 'pl-center');
    const box = $('.pl-letter-lines', el);
    step.lines.forEach((line, k) => later(800 + k * TIMING.letterLine * 1000, () => {
      const p = document.createElement('p');
      p.textContent = line;
      box.append(p);
      while (box.children.length > 6) box.firstElementChild.remove();
    }));
    later(800 + step.lines.length * TIMING.letterLine * 1000 + 3500, () => next());
  },

  credits(step) {
    const n = step.friends.length;
    const dur = TIMING.creditsBase + n * TIMING.creditsPerFriend;
    const roll = Math.max(8, dur - 5);
    const el = layer(`
      <div class="pl-credits">
        <div class="pl-roll" style="animation-duration:${roll}s">
          <p class="pl-roll-head">함께 만든 사람들</p>
          ${step.friends.map((f) => `<div class="pl-roll-item">${dongleSvg(f, { className: 'dongle pl-roll-dongle' })}<span>${esc(f.nick)}</span></div>`).join('')}
          <p class="pl-roll-head pl-roll-teacher">${esc(step.teacher)}</p>
        </div>
        <p class="pl-thanks">고마워, 우리반!</p>
      </div>`, 'pl-credits-layer');
    SEASONS.forEach((s, k) => later((roll / 4) * k * 1000, () => setSeason(s.name)));
    later(roll * 1000, () => el.classList.add('is-thanks'));
    later(dur * 1000, () => next());
  },

  end() {
    P.finished = true;
    P.music.stop(3000);
    layer(`
      <div class="pl-title-card">
        <p class="pl-title">고마워, 우리반!</p>
        <p class="pl-sub">${esc(P.theater.className || '우리반')}의 사계절 극장이 끝났어요</p>
        ${P.rec ? '' : `<div class="pl-end-buttons">
          <button type="button" class="pl-btn" data-pl="restart">처음부터 다시</button>
          <button type="button" class="pl-btn" data-pl="exit">나가기</button>
        </div>`}
      </div>`, 'pl-center');
    if (P.rec) later(5000, () => exitScreening()); // 녹화는 마지막 인사 뒤에 저절로 끝나요
  },
};

function stardust(box) {
  const colors = ['#F2C14E', '#FFF8EE', '#F8D77E'];
  box.innerHTML = Array.from({ length: 46 }, (_, k) => {
    const a = (k / 46) * Math.PI * 2;
    const r = 30 + Math.random() * 30;
    return `<span style="--dx:${(Math.cos(a) * r).toFixed(1)}vmin;--dy:${(Math.sin(a) * r).toFixed(1)}vmin;--c:${colors[k % 3]};animation-delay:${(Math.random() * 0.25).toFixed(2)}s"></span>`;
  }).join('');
}

/* ---------- 움직이기 ---------- */
function go(i) {
  if (!P) return;
  const target = Math.max(0, Math.min(P.steps.length - 1, i));
  P.cleanup?.();
  P.cleanup = null;
  P.onTap = null;
  clearTimers();
  P.i = target;
  P.progress.style.width = `${(target / Math.max(1, P.steps.length - 1)) * 100}%`;
  preload();
  const step = P.steps[target];
  P.el.dataset.step = step.kind;
  P.el.dataset.index = String(target);
  P.el.dataset.name = step.item?.name || step.friend?.nick || '';
  const run = () => { if (P && P.i === target) show[step.kind](step); };
  const media = P.media.get(target);
  if (media?.ready) media.ready.then(run);
  else run();
}

function next() { go(P.i + 1); }
function prev() {
  // 계절 제목처럼 금방 지나가는 장면은 건너뛰고 한 장면 앞으로
  go(P.i - 1);
}

function setPaused(on) {
  if (!P || P.paused === on) return;
  P.paused = on;
  P.el.classList.toggle('is-paused', on);
  const btn = P.el.querySelector('[data-pl="pause"] span');
  if (btn) btn.textContent = on ? '다시 보기' : '일시정지';
  if (on) {
    pauseTimers();
    P.video?.pause();
    P.music.pause();
    showControls(true);
  } else {
    P.timers.forEach(arm);
    P.video?.play().catch(() => {});
    P.music.resume();
    showControls();
  }
}

function showControls(stay = false) {
  const c = P.controls;
  c.hidden = false;
  P.el.classList.add('show-controls');
  clearTimeout(P.controlsTimer);
  if (!stay && !P.paused) {
    P.controlsTimer = setTimeout(() => {
      if (!P) return;
      c.hidden = true;
      P.el.classList.remove('show-controls');
    }, 3000);
  }
}

const ICONS = {
  prev: '<path d="M15 5 8 12l7 7" fill="none"/>',
  pause: '<path d="M8 5v14M16 5v14" fill="none"/>',
  next: '<path d="M9 5l7 7-7 7" fill="none"/>',
  exit: '<path d="M6 6l12 12M18 6 6 18" fill="none"/>',
};
const icon = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[k]}</svg>`;

/* ---------- 시작과 끝 ---------- */
/* ---------- 녹화하며 상영 ---------- */
async function recordFlow() {
  if (!current() || P) return;
  const ok = await ask({
    title: '녹화하며 상영할까요?',
    body: `<ol class="record-steps">
        <li>다음에 나오는 창에서 <b>사계절 극장이 열린 탭(또는 창)</b>을 고르고, <b>오디오도 공유</b>가 켜져 있는지 봐 주세요.</li>
        <li>녹화하는 동안에는 시상식 카드도 저절로 넘어가요. 화면을 누르지 않아도 돼요.</li>
        <li>끝나면 영상 파일(webm)이 내려받기 폴더에 저장돼요. 크롬·엣지로 열면 바로 볼 수 있어요.</li>
      </ol>
      <p>더 크게 녹화하려면 먼저 <b>F11</b>을 눌러 브라우저를 전체화면으로 해 두세요.</p>
      <p class="dialog-warn">영상에는 아이들 사진과 별명이 들어가요. 학교 공용 폴더나 단톡방, 인터넷에 올리지 마세요.</p>`,
    buttons: [
      { label: '녹화 시작', value: 'go', kind: 'season' },
      { label: '취소', cancel: true, kind: 'ghost-dark' },
    ],
  });
  if (ok !== 'go') return;
  let rec;
  try {
    rec = await startRecording({ onProblem: (msg) => { if (P) toast(msg, 5000); } });
  } catch {
    rec = { error: 'fail' };
  }
  if (rec.error) {
    const msg = {
      cancel: '녹화를 취소했어요.',
      crashed: '이 기기에서는 녹화 단추를 꺼 두었어요. 컴퓨터의 화면 녹화(Win + Alt + R)를 써 주세요.',
    }[rec.error] || '녹화를 시작하지 못했어요. 공유 창에서 사계절 극장 탭(또는 창)을 골랐는지 보고 다시 눌러 주세요. 그래도 안 되면 그냥 상영하거나 컴퓨터의 화면 녹화(Win + Alt + R)를 써 주세요.';
    toast(msg, 5000);
    renderCheck();
    return;
  }
  if (!rec.hasAudio) toast('소리 없이 녹화돼요. 소리도 넣으려면 ‘오디오도 공유’를 켜고 다시 해 주세요.', 6000);
  startScreening({ rec });
}

async function finishRecording(state) {
  const { rec, finished, theater } = state;
  const blob = await stopRecording(rec);
  if (!blob) {
    toast('녹화된 영상이 없어요.', 4000);
    clearTemp();
    return;
  }
  const whole = finished && !rec.cutShort && !rec.failed;
  if (!whole) {
    const keep = await ask({
      title: '녹화한 부분까지 저장할까요?',
      body: '<p>상영이 끝나기 전에 녹화가 멈췄어요. 지금까지 녹화한 부분만 영상 파일로 저장할 수 있어요.</p>',
      buttons: [
        { label: '저장하기', value: 'save', kind: 'season' },
        { label: '버리기', cancel: true, kind: 'ghost-dark' },
      ],
    });
    if (keep !== 'save') {
      clearTemp();
      return;
    }
  }
  const file = downloadVideo(blob, theater.className);
  toast(`‘${file}’ 영상을 내려받았어요. 아이들 사진이 들어 있으니 USB나 내 드라이브에 보관하세요.`, 7000);
}

export async function startScreening({ rec = null } = {}) {
  const t = current();
  if (!t || P) {
    if (rec) stopRecording(rec);
    return;
  }
  const link = linkScenes(t);
  const steps = buildSteps(t, link);
  const musicItems = linkMusic(t.settings.music).map((m) => m.item).filter(Boolean);

  // 전체화면은 누른 순간에 바로 요청해야 해요.
  // 녹화할 때는 전체화면을 쓰지 않아요(녹화 중에 화면 크기가 바뀌지 않게).
  const fs = rec ? null : document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {});

  const bg = document.createElement('div');
  bg.className = 'player-bg';
  const el = document.createElement('div');
  el.className = rec ? 'player is-recording' : 'player';
  el.setAttribute('role', 'region');
  el.setAttribute('aria-label', '상영관');
  el.innerHTML = `
    <div class="pl-stage"></div>
    <div class="pl-progress" aria-hidden="true"><span></span></div>
    <div class="pl-controls" hidden>
      <button type="button" class="pl-btn" data-pl="prev">${icon('prev')}<span>이전</span></button>
      <button type="button" class="pl-btn" data-pl="pause">${icon('pause')}<span>일시정지</span></button>
      <button type="button" class="pl-btn" data-pl="next">${icon('next')}<span>다음</span></button>
      <button type="button" class="pl-btn" data-pl="exit">${icon('exit')}<span>나가기</span></button>
    </div>
    <p class="pl-hint">화면을 누르면 단추가 나와요</p>`;
  document.body.append(bg, el);
  document.documentElement.classList.add('is-playing');
  setCinema(true);

  P = {
    theater: t, steps, i: -1, paused: false, timers: [], media: new Map(),
    music: new Music(musicItems), el, bg,
    stage: $('.pl-stage', el), progress: $('.pl-progress span', el), controls: $('.pl-controls', el),
    onTap: null, cleanup: null, video: null, finished: false, wake: null, controlsTimer: 0,
    seasonBefore: getSeason()?.name, rec,
  };

  el.addEventListener('click', onPlayerClick);
  document.addEventListener('keydown', onKey);
  document.addEventListener('fullscreenchange', onFullscreen);
  document.addEventListener('visibilitychange', onVisible);
  requestWake();
  setTimeout(() => $('.pl-hint', el)?.classList.add('is-gone'), 4000);
  await fs;
  go(0);
}

async function requestWake() {
  try {
    if (P && 'wakeLock' in navigator && document.visibilityState === 'visible') P.wake = await navigator.wakeLock.request('screen');
  } catch { /* 화면 꺼짐 막기를 못 해도 상영은 계속해요 */ }
}

function onVisible() {
  if (P && document.visibilityState === 'visible') requestWake();
}

function onFullscreen() {
  // Esc로 전체화면이 풀리면 상영도 나가요.
  if (P && !document.fullscreenElement && P.wasFullscreen) exitScreening();
  if (P && document.fullscreenElement) P.wasFullscreen = true;
}

function onPlayerClick(e) {
  if (!P) return;
  const b = e.target.closest('[data-pl]');
  if (b) {
    e.stopPropagation();
    const a = b.dataset.pl;
    if (a === 'prev') prev();
    else if (a === 'next') next();
    else if (a === 'pause') setPaused(!P.paused);
    else if (a === 'exit') exitScreening();
    else if (a === 'restart') go(0);
    if (a !== 'exit' && P) showControls(P.paused);
    return;
  }
  showControls();
  if (P.paused) return;
  P.onTap?.();
}

function onKey(e) {
  if (!P) return;
  if (e.key === 'ArrowRight') { e.preventDefault(); P.onTap ? P.onTap() : next(); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
  else if (e.key === ' ' || e.code === 'Space') { e.preventDefault(); setPaused(!P.paused); }
  else if (e.key === 'Escape') { e.preventDefault(); exitScreening(); }
}

export function exitScreening() {
  if (!P) return;
  const state = P;
  P.cleanup?.();
  clearTimers();
  for (const m of state.media.values()) m.release();
  state.media.clear();
  state.music.stop(400);
  clearTimeout(state.controlsTimer);
  state.wake?.release().catch(() => {});
  document.removeEventListener('keydown', onKey);
  document.removeEventListener('fullscreenchange', onFullscreen);
  document.removeEventListener('visibilitychange', onVisible);
  P = null;
  state.el.remove();
  state.bg.remove();
  document.documentElement.classList.remove('is-playing');
  setCinema(false);
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  renderCheck();
  // 녹화했으면 영상 저장을 먼저 끝내고, 그다음 '극장을 지울까요?'를 물어요(창이 겹치지 않게).
  const after = state.rec ? finishRecording(state).catch(() => {}) : Promise.resolve();
  after.then(() => endListeners.forEach((fn) => fn({ finished: state.finished, theater: state.theater })));
  if (state.finished && !state.rec) toast('상영이 끝났어요. 수고하셨어요!');
}
