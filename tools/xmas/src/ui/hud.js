// HUD: 마을 화면 모서리의 작은 버튼들 + 하단 가운데 주요 행동 버튼 + 알림 + 말풍선 + 메뉴/안내 시트.
import { h } from './dom.js';
import { Sheet, sheetHead } from './sheet.js';
import { state, save, stampCount, ornamentCount, onChange } from '../state.js';
import { ORNAMENTS } from '../config/ornaments.js';
import { WARPS } from '../config/layout.js';
import { sfx } from '../sound/sfx.js';
import { speak, canSpeak } from '../sound/speech.js';

// 지도 아이콘(기기마다 이모지 모양이 달라서 직접 그려요)
const MAP_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/></svg>`;

const MENU_ICON = `<svg viewBox="0 0 24 24" width="18" height="18" stroke="#fff" stroke-width="2" stroke-linecap="round"><path d="M5 7h14M5 12h14M5 17h14"/></svg>`;

export const EMOTES = ['👋', '👏', '💗', '🎄'];
const STAMP_INFO = {
  shop: ['🧺', '가게 구경'], post: ['✉️', '우체국 방문'], bell: ['🔔', '트리 앞 종 울리기'], photo: ['📸', '포토존'],
};

export function avatarSvg(hat = '#D63B33', scarf = '#2F5DA8') {
  return `<svg viewBox="0 0 34 34" width="34" height="34"><rect width="34" height="34" fill="#2A3466"/>
    <circle cx="17" cy="24" r="10" fill="#F4F5FB"/><path d="M8 18c0-7 4-11 9-11s9 4 9 11z" fill="${hat}"/><rect x="7" y="16" width="20" height="4" rx="2" fill="${hat}" opacity=".85"/>
    <circle cx="17" cy="6" r="2.6" fill="#fff"/><circle cx="14" cy="23" r="1.2" fill="#222"/><circle cx="20" cy="23" r="1.2" fill="#222"/><path d="M17 25l4 1-4 1z" fill="#F08A24"/>
    <rect x="9" y="31" width="16" height="4" fill="${scarf}"/></svg>`;
}

export class Hud {
  constructor({ me, onWarp, onEmote, onAction, onSettings }) {
    this.onWarp = onWarp;
    this.onEmote = onEmote;
    this.onAction = onAction;
    this.onSettings = onSettings;
    this.root = h('div.ui.hud-root.hidden');
    document.body.append(this.root);

    // 왼쪽 위: 내 캐릭터 + 도장 + 우리 반 접속 칩
    this.stampEl = h('span', {}, '도장 0/4');
    this.peopleEl = h('span', {}, '우리 반 · 1명');
    this.root.append(h('div.hud.tl', {},
      h('div.row', {},
        h('div.avatar', { html: avatarSvg(me.hat, me.scarf), title: me.name }),
        h('button.chip-dark', { onclick: () => this.openStamps(), 'aria-label': '도장 여권 보기' }, h('span', {}, '🔖'), this.stampEl),
        this.ornBtn = h('button.chip-dark.orn', { onclick: () => this.openOrnaments(), 'aria-label': '숨은 오너먼트 보기' }, h('span', {}, '✨'), this.ornEl = h('span', {}, `0/${ORNAMENTS.length}`))),
      h('span.chip-dark.chip-mini', {}, h('i'), this.peopleEl),
      this.partnerEl = h('span.chip-dark.chip-mini.partner.hidden')));

    // 오른쪽 위: 오늘의 순서(달력) + 메뉴
    this.root.append(h('div.hud.tr', {},
      h('button.round', { 'aria-label': '오늘의 순서', onclick: () => this.openGuide() }, '📅'),
      h('button.round', { 'aria-label': '메뉴', onclick: () => this.openMenu(), html: MENU_ICON })));

    // 왼쪽 아래: 바로가기
    this.root.append(h('div.hud.bl', {},
      h('button.round.lg', { 'aria-label': '바로가기', onclick: (e) => this.togglePop('warp', e.currentTarget) }, h('span', { html: MAP_ICON }), h('small', {}, '바로가기'))));
    // 오른쪽 아래: 감정 표현
    this.root.append(h('div.hud.br', {},
      h('button.round.lg', { 'aria-label': '감정 표현', onclick: (e) => this.togglePop('emo', e.currentTarget) }, '😊', h('small', {}, '표현'))));
    // 하단 가운데: 주요 행동 버튼 하나
    this.actionBtn = h('button.action', { onclick: () => { sfx.click(); this.onAction?.(this.actionKey); } });
    this.secondBtn = h('button.action.second.hidden', { onclick: () => { sfx.click(); this.onAction?.(this.secondKey); } });
    this.root.append(h('div.hud.bc', {}, h('div.row', {}, this.secondBtn, this.actionBtn)));

    this.toastEl = h('div.toast.ui', { role: 'status', 'aria-live': 'polite' });
    document.body.append(this.toastEl);

    this.menu = new Sheet();
    this.guide = new Sheet();
    this.stamps = new Sheet();
    this.orns = new Sheet();
    document.addEventListener('pointerdown', (e) => { if (this.pop && !this.pop.contains(e.target) && !e.target.closest('.hud')) this.closePop(); });
    onChange(() => this.refresh());
    this.refresh();
  }

  show() { this.root.classList.remove('hidden'); }

  setMe(me) {
    const av = this.root.querySelector('.avatar');
    av.innerHTML = avatarSvg(me.hat, me.scarf);
    av.title = me.name;
  }

  /** 연습 모드 표시 */
  setPractice(on) {
    this.practice = on;
    this.peopleEl.parentElement.classList.toggle('practice', !!on);
    this.peopleEl.parentElement.title = on ? '연습 모드: 이 기기 안에서만 함께 써요' : '';
  }

  /** 무작위·마니또 짝 이름 표시 (없으면 숨겨요) */
  setPartner(name, manito = false) {
    this.partnerEl.classList.toggle('hidden', !name);
    if (name) this.partnerEl.textContent = manito ? `🤫 마니또 → ${name}` : `🎁 ${name}에게`;
  }

  setOnline(on) {
    this.peopleEl.parentElement.classList.toggle('offline', !on);
  }

  refresh() {
    this.stampEl.textContent = `도장 ${stampCount()}/4`;
    const n = ornamentCount();
    this.ornEl.textContent = `오너먼트 ${n}/${ORNAMENTS.length}`;
    this.ornBtn.classList.toggle('done', n >= ORNAMENTS.length);
  }

  /** 오너먼트를 주웠을 때 */
  ornamentToast(id) {
    const o = ORNAMENTS.find((x) => x.id === id);
    const n = ornamentCount(), all = ORNAMENTS.length;
    this.ornBtn.classList.remove('pulse');
    void this.ornBtn.offsetWidth;
    this.ornBtn.classList.add('pulse');
    if (n >= all) {
      sfx.fanfare();
      this.toast('🎄', '오너먼트를 다 찾았어요!', '큰 트리가 반짝반짝 꾸며졌어요. 우체국에 보랏빛 반짝 리본이 열렸어요 ✨');
    } else {
      sfx.sparkle();
      this.toast('✨', `${o?.name || '오너먼트'}를 찾았어요 · ${n}/${all}`, '트리에 걸었어요! 마을 곳곳에 더 숨어 있어요');
    }
  }

  openOrnaments() {
    const found = new Set(state.ornaments || []);
    const n = found.size, all = ORNAMENTS.length;
    this.orns.set(
      ...sheetHead('Hidden Ornaments', '숨은 오너먼트 찾기', n >= all ? '모두 찾았어요! 큰 트리를 보러 가요 🎄' : `마을 곳곳에 반짝이는 오너먼트 ${all}개가 숨어 있어요. 가까이 걸어가면 주워요. 다 찾으면 특별 리본이 열려요.`),
      h('div.orn-grid', {}, ORNAMENTS.map((o) => {
        const got = found.has(o.id);
        return h(`div.orn-card${got ? '.got' : ''}`, {},
          h('span.orn-ball', { style: { background: got ? `radial-gradient(circle at 35% 30%, #fff 0 8%, ${o.color} 30%, ${o.color})` : '#E4DACB' } }, got ? '' : '?'),
          h('div', {}, h('b', {}, got ? o.name : '아직 못 찾았어요'), h('span', {}, got ? '트리에 걸었어요' : `힌트: ${o.hint}`)));
      })),
      h('button.cta', { onclick: () => this.orns.close() }, n >= all ? '좋아요' : '찾으러 가기'));
    this.orns.open();
  }

  setPeople(n) { this.peopleEl.textContent = `${this.practice ? '연습 · ' : '우리 반 · '}${n}명`; }

  /** 하단 가운데 버튼 바꾸기 (key: 어떤 행동인지, label: 글자) */
  setAction(key, label, red = false) {
    if (this.actionKey === key && this.actionBtn.textContent === label) return;
    this.actionKey = key;
    this.actionBtn.textContent = label;
    this.actionBtn.classList.toggle('red', red);
  }

  /** 주요 버튼 옆의 작은 버튼(예: 우체국에서 "마을로 나가기"). key가 없으면 숨겨요 */
  setSecondary(key, label) {
    this.secondKey = key;
    this.secondBtn.classList.toggle('hidden', !key);
    if (key) this.secondBtn.textContent = label;
  }

  /** 마을/우체국에 따라 모서리 버튼 보이기 */
  setPlace(place) {
    this.root.querySelector('.hud.bl').classList.toggle('hidden', place !== 'village');
    this.root.querySelector('.hud.br').classList.toggle('hidden', place !== 'village');
  }

  togglePop(kind, anchor) {
    if (this.pop?.dataset.kind === kind) return this.closePop();
    this.closePop();
    sfx.click();
    const r = anchor.getBoundingClientRect();
    let pop;
    if (kind === 'warp') {
      const icons = { shop: '🧺', post: '✉️', tree: '🎄', photo: '📸' };
      pop = h('div.pop.col.ui', { style: { left: `${r.left}px`, bottom: `${innerHeight - r.top + 8}px` } },
        Object.entries(WARPS).map(([k, w]) => h('button', { 'data-warp': k, onclick: () => { this.closePop(); this.onWarp?.(k); } }, icons[k], w.label)));
    } else {
      pop = h('div.pop.emo.ui', { style: { right: `${innerWidth - r.right}px`, bottom: `${innerHeight - r.top + 8}px` } },
        EMOTES.map((e) => h('button', { 'aria-label': `감정 표현 ${e}`, onclick: () => { this.closePop(); this.onEmote?.(e); } }, e)));
    }
    pop.dataset.kind = kind;
    this.pop = pop;
    document.body.append(pop);
  }

  closePop() {
    this.pop?.remove();
    this.pop = null;
  }

  toast(icon, title, text) {
    this.toastEl.replaceChildren(h('span.ic', {}, icon), h('div', {}, h('b', {}, title), h('span', {}, text)));
    this.toastEl.classList.add('show');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toastEl.classList.remove('show'), 2600);
  }

  stampToast(key) {
    sfx.stamp();
    const [ic, name] = STAMP_INFO[key];
    const n = stampCount();
    this.toast(ic, `도장을 받았어요 · ${n}/4`, n === 4 ? '도장을 다 모았어요! 특별 포장지가 열렸어요 ✨' : `${name} 도장이에요. 도장 여권에서 볼 수 있어요`);
  }

  openStamps() {
    this.stamps.set(
      ...sheetHead('Stamp Passport', '도장 여권', '마을 곳곳을 다니며 도장 4개를 모아요. 다 모으면 특별 포장지가 열려요.'),
      h('div.steps', {}, Object.entries(STAMP_INFO).map(([k, [ic, name]]) =>
        h('div.step', { style: { opacity: state.stamps[k] ? 1 : 0.55 } }, h('span.n', { style: { background: state.stamps[k] ? 'var(--accent-red)' : '#CDBB9C' } }, ic),
          h('div', {}, h('b', {}, name), h('span', {}, state.stamps[k] ? '도장 꾹! 받았어요' : '아직이에요'))))),
      h('button.cta', { onclick: () => this.stamps.close() }, '좋아요'));
    this.stamps.open();
  }

  openGuide(first = false) {
    this.guide.set(
      ...sheetHead(first ? 'Welcome' : "Today's Steps", first ? '눈꽃마을에 온 걸 환영해요' : '오늘의 순서', '이렇게 하면 반 친구에게 선물을 보낼 수 있어요.'),
      h('div.steps', {},
        h('div.step', {}, h('span.n', {}, '1'), h('div', {}, h('b', {}, '가게에서 선물 담기'), h('span', {}, '가게 3곳에서 마음에 드는 선물을 바구니에 담아요'))),
        h('div.step', {}, h('span.n', {}, '2'), h('div', {}, h('b', {}, '포장하고 편지 쓰기'), h('span', {}, '산타우체국에서 포장지를 고르고 편지를 써요'))),
        h('div.step', {}, h('span.n', {}, '3'), h('div', {}, h('b', {}, '우체통에 넣기'), h('span', {}, '선물이 트리 아래로 가요. 선생님이 열어 줄 때까지 기다려요')))),
      h('p.walk-tip', {}, '🚶 노트북은 방향키, 태블릿은 터치로 걸어요'),
      h('p.walk-tip', {}, `✨ 마을 곳곳에 숨은 오너먼트 ${ORNAMENTS.length}개를 찾아 트리를 꾸며 봐요`),
      canSpeak() ? h('button.ghost', { onclick: () => speak('눈꽃마을에 온 걸 환영해요. 하나, 가게에서 선물을 바구니에 담아요. 둘, 산타우체국에서 포장하고 편지를 써요. 셋, 우체통에 넣으면 선물이 트리 아래로 가요. 노트북은 방향키, 태블릿은 터치로 걸어요. 마을 곳곳에 숨은 오너먼트도 찾아 보세요.') }, '🔊 소리로 듣기') : null,
      h('button.cta', { onclick: () => { this.guide.close(); if (first) { state.guideSeen = true; save(); } } }, first ? '시작하기' : '알겠어요'));
    this.guide.open();
  }

  openMenu() {
    const row = (key, title, desc) => {
      const sw = h('button.switch', { role: 'switch', 'aria-checked': String(!!state.settings[key]), 'aria-label': title });
      sw.onclick = () => {
        state.settings[key] = !state.settings[key];
        if (key === 'easy') try { localStorage.setItem('xmas-easy-set', '1'); } catch { /* */ }
        sw.setAttribute('aria-checked', String(state.settings[key]));
        save();
        this.onSettings?.(key, state.settings[key]);
      };
      return h('div.menu-row', {}, h('div', {}, h('b', {}, title), h('small', {}, desc)), sw);
    };
    this.menu.set(
      ...sheetHead('Menu', '설정', null),
      row('sound', '소리', '오르골 배경음과 효과음 (기본은 꺼져 있어요)'),
      row('easy', '쉬운 모드', '글씨와 버튼을 크게 보여 줘요'),
      row('light', '가벼운 모드', '눈송이를 줄이고 그림자를 꺼서 느린 기기에서도 부드럽게'),
      h('div', { style: { height: '10px' } }),
      h('button.cta', { onclick: () => this.menu.close() }, '닫기'));
    this.menu.open();
  }

  /** 3D 위치 위에 말풍선 띄우기. project(): 화면 좌표 {x,y} 돌려주는 함수 */
  bubble(text, project, ms = 2200, cls = '') {
    const b = h(`div.bubble${cls ? '.' + cls : ''}`, {}, text);
    document.body.append(b);
    const t0 = performance.now();
    const tick = () => {
      const p = project();
      if (p) { b.style.left = `${p.x}px`; b.style.top = `${p.y}px`; }
      if (performance.now() - t0 < ms) requestAnimationFrame(tick);
      else b.remove();
    };
    tick();
  }
}
