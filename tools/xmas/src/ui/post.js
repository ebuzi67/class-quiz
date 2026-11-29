// 우체국 패널: STEP 1 포장 → STEP 2 편지 → STEP 3 확인하고 우체통에 넣기 (ref4, ref5)
import { h } from './dom.js';
import { Sheet, sheetHead } from './sheet.js';
import { GIFTS } from '../config/gifts.js';
import { WRAPS, RIBBONS, PAPERS, FONTS, SEALS, LETTER_MAX } from '../config/wrapping.js';
import { giftSvg } from './giftArt.js';
import { boxSvg, wrapURL, sealSvg, paperStyle } from './patterns.js';
import { state, saveDraft, sendGift, stampCount } from '../state.js';
import { sfx } from '../sound/sfx.js';

const byId = (list, id) => list.find((x) => x.id === id) || list[0];

export class PostPanel {
  constructor({ me, friends, onSent, onGoShop, onToast }) {
    this.me = me;
    this.friends = friends || (() => []); // [{ sid, name, color, star }] 받을 수 있는 친구
    this.nameOf = (sid) => this.friends().find((f) => f.sid === sid)?.name || sid;
    this.onSent = onSent;
    this.onGoShop = onGoShop;
    this.onToast = onToast;
    this.sheet = new Sheet({ className: 'post' });
    this.step = 1;
  }

  open(step = 1) {
    this.step = state.basket.length ? step : 0;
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
    else kids = this.doneView();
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
    const ribbons = h('div.dots-row', {}, RIBBONS.map((r) => h(`button.dot-btn.sw${d.ribbon === r.id ? '.on' : ''}`, {
      'aria-label': `리본 ${r.name}`, style: { background: r.color },
      onclick: (e) => {
        saveDraft({ ribbon: r.id });
        sfx.click();
        e.currentTarget.parentElement.querySelectorAll('.dot-btn').forEach((b) => b.classList.toggle('on', b === e.currentTarget));
        bump();
      },
    })));
    return [
      ...sheetHead('Step 1 · Wrapping', '산타우체국', `상자에 담길 선물 · ${names}`),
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

    // 받는 친구: 반 친구 중에서 골라요 (마일스톤 6에서 무작위·마니또 배정과 보호 장치가 붙어요)
    const to = h('div.friend-grid', { role: 'radiogroup', 'aria-label': '받는 친구' }, this.friends().map((f) => h(`button.friend-btn${d.to === f.sid ? '.on' : ''}`, {
      role: 'radio', 'aria-checked': String(d.to === f.sid), 'data-sid': f.sid,
      onclick: (e) => {
        saveDraft({ to: f.sid }); sfx.click();
        to.querySelectorAll('.friend-btn').forEach((b) => { b.classList.toggle('on', b === e.currentTarget); b.setAttribute('aria-checked', String(b === e.currentTarget)); });
      },
    }, f.color ? h('i', { style: { background: f.color } }) : null, f.name)));
    if (!this.friends().length) to.append(h('p.sub', {}, '아직 친구 명단이 없어요.'));

    return [
      ...sheetHead('Step 2 · Letter', '편지 한 장', '편지지와 글씨체를 골라 마음을 전해요'),
      this.progress(),
      h('div.field-label', {}, '편지지'), papers,
      h('div.field-label', {}, '글씨체'), fonts,
      h('div.field-label', {}, '봉인 스티커'), seals,
      h('div.field-label', {}, '받는 친구'), to,
      h('div.field-label', {}, '편지'), h('div.letter-wrap', {}, ta, sealEl), count,
      h('div.field-label', {}, '보내는 사람'), h('input.text-input', { value: this.me.name, readonly: true, 'aria-label': '보내는 사람' }),
      h('div.two', {},
        h('button.btn-line', { onclick: () => this.go(1) }, '이전'),
        h('button.cta', {
          onclick: () => {
            if (!this.friends().some((f) => f.sid === state.draft.to)) { to.scrollIntoView({ block: 'center' }); this.onToast?.('🎁', '받는 친구를 골라 주세요', '누구에게 보낼지 눌러 줘요'); return; }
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
        d.text.trim() || '(편지 없이 선물만 보내요)',
        h('div.from', {}, `— ${this.me.name}`),
        d.seal !== 'none' ? h('span.seal-on', { html: sealSvg(d.seal, 36) }) : null),
      h('div.two', {},
        h('button.btn-line', { onclick: () => this.go(2) }, '이전'),
        h('button.cta', { onclick: () => this.send() }, '우체통에 넣기 📮')),
    ];
  }

  send() {
    const gift = sendGift();
    sfx.stamp();
    this.lastGift = gift;
    this.step = 4;
    this.render();
    this.onSent?.(gift);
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
