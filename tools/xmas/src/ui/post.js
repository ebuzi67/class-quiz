// 우체국 패널: STEP 1 포장 → STEP 2 편지 → STEP 3 확인하고 우체통에 넣기 (ref4, ref5)
import { h } from './dom.js';
import { Sheet, sheetHead } from './sheet.js';
import { GIFTS } from '../config/gifts.js';
import { WRAPS, RIBBONS, PAPERS, FONTS, SEALS, LETTER_MAX } from '../config/wrapping.js';
import { giftSvg } from './giftArt.js';
import { boxSvg, wrapURL, sealSvg, paperStyle } from './patterns.js';
import { state, saveDraft, makeGift, commitSent, stampCount, ornamentCount } from '../state.js';
import { ORNAMENTS } from '../config/ornaments.js';
import { sortChooseList } from '../logic/assign.js';
import { PHRASE_GROUPS, fillName } from '../config/phrases.js';
import { findBad } from '../logic/filter.js';
import { drawPad } from './drawpad.js';
import { speak, canSpeak } from '../sound/speech.js';
import { sfx } from '../sound/sfx.js';

const byId = (list, id) => list.find((x) => x.id === id) || list[0];

export class PostPanel {
  /**
   * rules(): 지금 학급의 받는 친구 규칙
   *   { mode: 'random'|'manito'|'choose', assigned: sid|null, sendMax, sentCount, mySentTo: Set, recv: {}, cap, nudge: sid|null }
   * onSend(gift): 서버로 보내고 { ok, reason }을 돌려줘요
   */
  constructor({ me, friends, rules, onSend, onSent, onGoShop, onToast, extraWords }) {
    this.extraWords = extraWords || (() => []);
    this.me = me;
    this.rules = rules || (() => ({ mode: 'choose', assigned: null, sendMax: 3, sentCount: 0, mySentTo: new Set(), recv: {}, cap: 3, nudge: null }));
    this.onSend = onSend || (async () => ({ ok: true }));
    this.friends = friends || (() => []); // [{ sid, name, color, star }] 받을 수 있는 친구
    this.nameOf = (sid) => this.friends().find((f) => f.sid === sid)?.name || sid;
    this.onSent = onSent;
    this.onGoShop = onGoShop;
    this.onToast = onToast;
    this.sheet = new Sheet({ className: 'post' });
    this.step = 1;
  }

  /** 보낼 수 있는 선물이 남았는지 */
  left() {
    const r = this.rules();
    const max = r.mode === 'choose' ? r.sendMax : 1;
    return { max, used: r.sentCount, left: Math.max(0, max - r.sentCount) };
  }

  open(step = 1) {
    this.step = this.rules().opened ? 6 : !this.left().left ? 5 : state.basket.length ? step : 0;
    this.render();
    this.sheet.open();
  }

  go(step) {
    this.step = step;
    sfx.click();
    this.render();
    this.sheet.el.scrollTop = 0;
  }

  progress() {
    return h('div.progress', {}, [1, 2, 3].map((i) => h(`i${i <= this.step ? '.on' : ''}`)));
  }

  render() {
    const d = state.draft;
    let kids;
    if (this.step === 0) kids = this.emptyView();
    else if (this.step === 1) kids = this.wrapView(d);
    else if (this.step === 2) kids = this.letterView(d);
    else if (this.step === 3) kids = this.checkView(d);
    else if (this.step === 4) kids = this.doneView();
    else if (this.step === 6) kids = this.closedView();
    else kids = this.allSentView();
    this.sheet.set(...kids);
  }

  // 바구니가 비었을 때
  emptyView() {
    return [
      ...sheetHead('Santa Post Office', '산타우체국', null),
      h('div.empty-post', {}, h('div.big', {}, '🧺'), h('p', {}, '바구니가 비어 있어요.'), h('p.sub', {}, '먼저 가게에서 선물을 담아 오세요!')),
      h('button.cta', { onclick: () => { this.sheet.close(true); this.onGoShop?.(); } }, '🧺 선물 고르러 가기'),
    ];
  }

  // STEP 1 포장
  wrapView(d) {
    const names = state.basket.map((id) => GIFTS[id]?.name).join(', ');
    const unlocked = stampCount() >= 4;
    const preview = h('div.box-preview', { html: boxSvg(d.wrap, d.ribbon, { size: 118 }) });
    const bump = () => { preview.innerHTML = boxSvg(state.draft.wrap, state.draft.ribbon, { size: 118 }); preview.classList.add('bump'); setTimeout(() => preview.classList.remove('bump'), 180); };

    const swatches = h('div.swatches', {}, WRAPS.map((w) => {
      const locked = w.special && !unlocked;
      return h(`button.swatch${d.wrap === w.id ? '.on' : ''}${locked ? '.locked' : ''}`, {
        'aria-label': `포장지 ${w.name}${locked ? ' (도장 4개를 모으면 열려요)' : ''}`,
        style: { backgroundImage: `url(${wrapURL(w.id, 64)})` },
        onclick: (e) => {
          if (locked) { this.onToast?.('🔒', '특별 포장지', '도장 4개를 모으면 반짝 금빛 포장지가 열려요'); return; }
          saveDraft({ wrap: w.id });
          sfx.click();
          e.currentTarget.parentElement.querySelectorAll('.swatch').forEach((b) => b.classList.toggle('on', b === e.currentTarget));
          bump();
        },
      });
    }));
    const allOrn = ornamentCount() >= ORNAMENTS.length;
    const ribbons = h('div.dots-row', {}, RIBBONS.map((r) => h(`button.dot-btn.sw${d.ribbon === r.id ? '.on' : ''}${r.special && !allOrn ? '.locked' : ''}`, {
      'aria-label': `리본 ${r.name}${r.special && !allOrn ? ' (숨은 오너먼트 7개를 찾으면 열려요)' : ''}`, style: { background: r.color },
      onclick: (e) => {
        if (r.special && !allOrn) { this.onToast?.('🔒', '특별 리본', `숨은 오너먼트 ${ORNAMENTS.length}개를 다 찾으면 보랏빛 반짝 리본이 열려요`); return; }
        saveDraft({ ribbon: r.id });
        sfx.click();
        e.currentTarget.parentElement.querySelectorAll('.dot-btn').forEach((b) => b.classList.toggle('on', b === e.currentTarget));
        bump();
      },
    })));
    return [
      ...sheetHead('Step 1 · Wrapping', '산타우체국', `상자에 담길 선물 · ${names}${this.left().max > 1 ? ` · 보낼 수 있는 선물 ${this.left().left}/${this.left().max}` : ''}`),
      this.progress(), preview,
      h('div.field-label', {}, '포장지'), swatches,
      h('div.field-label', {}, '리본'), ribbons,
      h('div', { style: { height: '12px' } }),
      h('button.cta', { onclick: () => this.go(2) }, '다음 · 편지 쓰기'),
    ];
  }

  // STEP 2 편지
  letterView(d) {
    const paper = byId(PAPERS, d.paper), font = byId(FONTS, d.font);
    const ta = h('textarea.letter', {
      maxlength: String(LETTER_MAX), placeholder: '한 학기 동안 고마웠어! …', 'aria-label': '편지 내용',
      style: { ...paperStyle(paper), fontFamily: font.css },
    });
    ta.value = d.text;
    const count = h('div.count', {}, `${d.text.length}/${LETTER_MAX}`);
    ta.addEventListener('input', () => {
      saveDraft({ text: ta.value });
      count.textContent = `${ta.value.length}/${LETTER_MAX}`;
      count.classList.toggle('over', ta.value.length >= LETTER_MAX);
    });
    // 쉬운 모드(1~2학년): 문장 칩을 눌러서 편지를 만들어요. 다른 학년도 "문장 고르기"로 열 수 있어요
    const easy = document.documentElement.dataset.easy === '1';
    const toName = () => this.nameOf(state.draft.to) || '친구';
    const addPhrase = (p) => {
      const add = fillName(p, toName());
      const cur = ta.value.trimEnd();
      const next = (cur ? `${cur} ${add}` : add).slice(0, LETTER_MAX);
      ta.value = next;
      saveDraft({ text: next });
      ta.dispatchEvent(new Event('input'));
      sfx.click();
    };
    const chips = h('div.chips-box', {}, PHRASE_GROUPS.map((g) => h('div.chip-group', {}, h('b', {}, g.title),
      h('div.chip-row', {}, g.items.map((p) => h('button.chip', { onclick: () => addPhrase(p) }, fillName(p, '○○')))))));
    if (!easy) chips.classList.add('hidden');
    const chipToggle = h('button.pill', { 'aria-pressed': String(easy), onclick: (e) => { const on = chips.classList.toggle('hidden'); e.currentTarget.setAttribute('aria-pressed', String(!on)); } }, '💬 문장 고르기');
    const undo = h('button.pill', {
      onclick: () => {
        // 마지막 문장 하나 지우기
        const t = ta.value.trimEnd();
        // 끝 문장 부호(. ! ?) 앞쪽에서 가장 가까운 문장 부호까지 남겨요
        const body = t.replace(/[.!?]+$/, '');
        const cut = Math.max(body.lastIndexOf('.'), body.lastIndexOf('!'), body.lastIndexOf('?'));
        ta.value = cut >= 0 ? t.slice(0, cut + 1).trimEnd() : '';
        saveDraft({ text: ta.value }); ta.dispatchEvent(new Event('input'));
      },
    }, '↩ 한 문장 지우기');
    const readBtn = canSpeak() ? h('button.pill', { onclick: () => speak(ta.value || '아직 편지가 비어 있어요') }, '🔊 읽어 주기') : null;
    // 그림 편지 (선택)
    const pad = drawPad({ value: d.drawing || '', onChange: (url) => saveDraft({ drawing: url }, { now: true }) });
    const padBox = h('div', {}, pad);
    if (!d.drawing) padBox.classList.add('hidden');
    const padToggle = h('button.pill', { 'aria-pressed': String(!!d.drawing), onclick: (e) => { const off = padBox.classList.toggle('hidden'); e.currentTarget.setAttribute('aria-pressed', String(!off)); } }, '🖍 그림 편지');
    const badEl = h('div.bad-warn.hidden');
    const checkBad = () => {
      const bad = findBad(ta.value, this.extraWords());
      badEl.classList.toggle('hidden', !bad.length);
      badEl.textContent = bad.length ? `🙊 "${bad[0]}"(은)는 친구가 속상할 수 있는 말이에요. 고운 말로 바꿔 줄래요?` : '';
      return bad;
    };
    ta.addEventListener('input', checkBad);
    checkBad();
    const sealEl = h('span.seal-on', { html: d.seal === 'none' ? '' : sealSvg(d.seal, 34) });

    const papers = h('div.papers', {}, PAPERS.map((p) => h(`button.paper-thumb${d.paper === p.id ? '.on' : ''}`, {
      'aria-label': `편지지 ${p.name}`,
      onclick: (e) => {
        saveDraft({ paper: p.id }); sfx.click();
        e.currentTarget.parentElement.querySelectorAll('.paper-thumb').forEach((b) => b.classList.toggle('on', b === e.currentTarget));
        Object.assign(ta.style, { border: '', borderImage: '' }, paperStyle(p));
      },
    }, h('div.pv', { style: { ...paperStyle(p, { lineGap: 10 }), fontFamily: font.css } }, '친구야'), h('small', {}, p.name))));

    const fonts = h('div.pills', {}, FONTS.map((f) => h('button.pill', {
      'aria-pressed': String(d.font === f.id), style: { fontFamily: f.css },
      onclick: (e) => {
        saveDraft({ font: f.id }); sfx.click();
        e.currentTarget.parentElement.querySelectorAll('.pill').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget)));
        ta.style.fontFamily = f.css;
        papers.querySelectorAll('.pv').forEach((pv) => { pv.style.fontFamily = f.css; });
      },
    }, f.name)));

    const seals = h('div.dots-row', {}, SEALS.map((s) => h(`button.dot-btn${d.seal === s.id ? '.on' : ''}`, {
      'aria-label': `봉인 스티커 ${s.name}`, html: sealSvg(s.id, 30),
      onclick: (e) => {
        saveDraft({ seal: s.id }); sfx.click();
        e.currentTarget.parentElement.querySelectorAll('.dot-btn').forEach((b) => b.classList.toggle('on', b === e.currentTarget));
        sealEl.innerHTML = s.id === 'none' ? '' : sealSvg(s.id, 34);
      },
    })));

    // 받는 친구: 무작위·마니또는 선생님이 정해 준 짝, 직접 선택은 보호 장치가 있는 목록에서 골라요
    const to = this.recipientBox(d);

    return [
      ...sheetHead('Step 2 · Letter', '편지 한 장', '편지지와 글씨체를 골라 마음을 전해요'),
      this.progress(),
      h('div.field-label', {}, '편지지'), papers,
      h('div.field-label', {}, '글씨체'), fonts,
      h('div.field-label', {}, '봉인 스티커'), seals,
      h('div.field-label', {}, '받는 친구'), to,
      h('div.field-label', {}, '편지'), chips, h('div.letter-wrap', {}, ta, sealEl), count, badEl,
      h('div.letter-tools', {}, chipToggle, undo, padToggle, readBtn),
      padBox,
      h('div.field-label', {}, '보내는 사람'), h('input.text-input', { value: this.me.name, readonly: true, 'aria-label': '보내는 사람' }),
      h('div.two', {},
        h('button.btn-line', { onclick: () => this.go(1) }, '이전'),
        h('button.cta', {
          onclick: () => {
            const r = this.rules();
            if (r.mode !== 'choose' && !r.assigned) { to.scrollIntoView({ block: 'center' }); this.onToast?.('⏳', '선생님이 짝을 정하는 중이에요', '짝이 정해지면 바로 보낼 수 있어요'); return; }
            if (!this.friends().some((f) => f.sid === state.draft.to)) { to.scrollIntoView({ block: 'center' }); this.onToast?.('🎁', '받는 친구를 골라 주세요', '누구에게 보낼지 눌러 줘요'); return; }
            if (checkBad().length) { ta.focus(); this.onToast?.('🙊', '고운 말로 바꿔 줄래요?', '빨간 상자에 적힌 말을 지워 주세요'); return; }
            if (!state.draft.text.trim() && !state.draft.drawing) { this.onToast?.('✏️', '편지나 그림을 조금만 남겨 줄래요?', easy ? '아래 문장 칩을 눌러도 돼요' : '"💬 문장 고르기"를 눌러도 돼요'); return; }
            this.go(3);
          },
        }, '다음 · 확인하기')),
    ];
  }

  // STEP 3 확인하고 보내기
  checkView(d) {
    const paper = byId(PAPERS, d.paper), font = byId(FONTS, d.font);
    return [
      ...sheetHead('Step 3 · Send', '우체통에 넣기 전에', '받는 친구와 편지를 한 번 더 확인해요'),
      this.progress(),
      h('div.box-preview', { html: boxSvg(d.wrap, d.ribbon, { size: 96 }) }),
      h('div.item-chips', {}, state.basket.map((id) => h('span.item-chip', { html: giftSvg(id) + GIFTS[id].name }))),
      h('div.to-line', {}, h('span', {}, this.nameOf(d.to)), '에게 보내요'),
      h('div.letter-card', { style: { ...paperStyle(paper), fontFamily: font.css } },
        d.text.trim() || (d.drawing ? '' : '(편지 없이 선물만 보내요)'),
        d.drawing ? h('img.drawing-img', { src: d.drawing, alt: '그림 편지' }) : null,
        h('div.from', {}, `— ${this.me.name}`),
        d.seal !== 'none' ? h('span.seal-on', { html: sealSvg(d.seal, 36) }) : null),
      h('div.two', {},
        h('button.btn-line', { onclick: () => this.go(2) }, '이전'),
        h('button.cta', { onclick: () => this.send() }, '우체통에 넣기 📮')),
    ];
  }

  async send() {
    if (this.sending) return;
    this.sending = true;
    const btn = this.sheet.el.querySelector('.cta');
    if (btn) { btn.disabled = true; btn.textContent = '우체통에 넣는 중…'; }
    const gift = makeGift();
    let r;
    try { r = await this.onSend(gift); } catch (e) { r = { ok: false, reason: 'error' }; }
    this.sending = false;
    if (!r?.ok) {
      const msg = {
        full: ['🎁', '그 친구는 이미 선물이 많아요', '다른 친구를 골라 주세요. 아직 못 받은 친구가 맨 위에 있어요.'],
        nomore: ['📮', '보낼 수 있는 선물을 다 보냈어요', '친구들이 보낸 선물을 함께 기다려요'],
      }[r?.reason] || ['⚠️', '보내지 못했어요', '인터넷을 확인하고 다시 눌러 주세요'];
      this.onToast?.(...msg);
      if (r?.reason === 'full') saveDraft({ to: '' }, { now: true });
      this.go(r?.reason === 'nomore' ? 5 : r?.reason === 'full' ? 2 : 3);
      return;
    }
    commitSent(gift);
    sfx.stamp();
    this.lastGift = gift;
    this.step = 4;
    this.render();
    this.onSent?.(gift);
  }

  /** 받는 친구 칸 (모드별) */
  recipientBox(d) {
    const r = this.rules();
    if (r.mode !== 'choose') {
      if (!r.assigned) {
        return h('div.assigned.wait', {}, h('b', {}, '⏳ 선생님이 짝을 정하는 중이에요'), h('span', {}, '짝이 정해지면 여기에 이름이 나와요. 편지는 미리 써 둬도 돼요.'));
      }
      if (d.to !== r.assigned) saveDraft({ to: r.assigned });
      const f = this.friends().find((x) => x.sid === r.assigned);
      return h('div.assigned', {},
        h('b', {}, f?.color ? h('i', { style: { background: f.color } }) : null, `${f?.name || '친구'}에게 보내요`),
        h('span', {}, r.mode === 'manito' ? '🤫 마니또예요. 내가 보낸 건 "선물 열기" 때까지 비밀이에요.' : '선생님이 정해 준 짝이에요.'));
    }
    const list = sortChooseList(this.friends(), { recv: r.recv, cap: r.cap, mySentTo: r.mySentTo, nudge: r.nudge, seed: this.me.sid || this.me.name });
    const box = h('div.friend-grid', { role: 'radiogroup', 'aria-label': '받는 친구' }, list.map((f) => {
      const off = f.status === 'sent' || f.status === 'full';
      const tag = f.nudged ? '🙋 선생님 추천' : f.status === 'none' ? '⭐ 아직 선물이 없어요' : f.status === 'full' ? '이미 선물이 많아요 🎁' : f.status === 'sent' ? '✓ 이미 보냈어요' : `선물 ${f.n}개`;
      return h(`button.friend-btn${d.to === f.sid && !off ? '.on' : ''}${f.status === 'none' || f.nudged ? '.star' : ''}`, {
        role: 'radio', 'aria-checked': String(d.to === f.sid), 'data-sid': f.sid, disabled: off,
        onclick: (e) => {
          saveDraft({ to: f.sid }); sfx.click();
          box.querySelectorAll('.friend-btn').forEach((b) => { b.classList.toggle('on', b === e.currentTarget); b.setAttribute('aria-checked', String(b === e.currentTarget)); });
        },
      }, h('span.fn', {}, f.color ? h('i', { style: { background: f.color } }) : null, f.name), h('small', {}, tag));
    }));
    if (!list.length) box.append(h('p.sub', {}, '아직 친구 명단이 없어요.'));
    return box;
  }

  /** 선생님이 "선물 열기"를 한 뒤 */
  closedView() {
    return [
      ...sheetHead('Santa Post Office', '선물 열기가 시작됐어요', null),
      h('div.sent-done', {}, h('div.big', {}, '🧦'), h('p.sub', {}, '이제 새 선물은 보낼 수 없어요. 위쪽 반짝이는 양말을 눌러 내 선물을 열어 봐요!')),
      h('button.cta', { onclick: () => { this.sheet.close(true); this.onExit?.(); } }, '마을로 돌아가기'),
    ];
  }

  /** 보낼 수 있는 선물을 다 보냈을 때 */
  allSentView() {
    const { max } = this.left();
    return [
      ...sheetHead('Santa Post Office', '선물을 다 보냈어요', null),
      h('div.sent-done', {}, h('div.big', {}, '🎄'),
        h('p.sub', {}, max > 1 ? `보낼 수 있는 선물 ${max}개를 모두 보냈어요.` : '내 선물이 트리 아래에서 기다리고 있어요.'),
        h('p.sub', {}, '선생님이 "선물 열기"를 누르면 내 선물도 열 수 있어요.')),
      h('button.cta', { onclick: () => { this.sheet.close(true); this.onExit?.(); } }, '마을로 돌아가기'),
    ];
  }

  doneView() {
    const g = this.lastGift;
    return [
      h('div.sent-done', {},
        h('div.big', {}, '📮'),
        h('h2.title', {}, '선물을 보냈어요!'),
        h('p.sub', {}, `${g ? this.nameOf(g.to) : '친구'}에게 가는 선물이 트리 아래에서 기다려요. 선생님이 "선물 열기"를 누르면 열 수 있어요.`)),
      h('button.cta', { onclick: () => { this.sheet.close(true); this.onExit?.(); } }, '마을로 돌아가기'),
    ];
  }
}
