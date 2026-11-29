// 가게 패널 (ref3): 가게 탭 3개, 선물 3×3, 고른 선물 설명, 점선 바구니, 빨간 버튼.
import { h } from './dom.js';
import { Sheet, sheetHead } from './sheet.js';
import { SHOPS, GIFTS } from '../config/gifts.js';
import { giftSvg } from './giftArt.js';
import { state, addToBasket, removeFromBasket, BASKET_MAX, onChange } from '../state.js';
import { sfx } from '../sound/sfx.js';

export class ShopPanel {
  constructor({ onGoPost } = {}) {
    this.onGoPost = onGoPost;
    this.sheet = new Sheet({ className: 'shop' });
    this.shopId = SHOPS[0].id;
    this.selected = null;
    onChange(() => this.sheet.isOpen && this.render());
  }

  open(shopId) {
    if (shopId) this.shopId = shopId;
    this.selected = null;
    this.render();
    this.sheet.open();
  }

  render() {
    const shop = SHOPS.find((s) => s.id === this.shopId);
    const full = state.basket.length >= BASKET_MAX;

    const tabs = h('div.pills', { role: 'tablist', style: { marginRight: '38px' } },
      SHOPS.map((s) => h('button.pill', {
        role: 'tab', 'aria-pressed': String(s.id === this.shopId),
        onclick: () => { this.shopId = s.id; this.selected = null; sfx.click(); this.render(); },
      }, h('span', {}, s.icon), s.tab)));

    const grid = h('div.grid3', {}, shop.gifts.map((g) => {
      const inBasket = state.basket.includes(g.id);
      return h(`button.card${this.selected === g.id ? '.sel' : ''}${inBasket ? '.in' : ''}`, {
        'aria-label': `${g.name}, ${g.line}${inBasket ? ', 바구니에 있음' : ''}`,
        onclick: () => { this.selected = this.selected === g.id ? null : g.id; sfx.click(); this.render(); },
      },
      g.pick ? h('span.badge', {}, '오늘의 추천') : null,
      inBasket ? h('span.check', {}, '✓') : null,
      h('span', { html: giftSvg(g.id) }),
      h('b', {}, g.name),
      h('small', {}, g.line));
    }));

    const sel = this.selected && GIFTS[this.selected];
    const desc = sel
      ? h('div.desc', {}, h('span', { html: giftSvg(sel.id) }), h('div', {}, h('b', {}, sel.name), h('span', {}, sel.desc)))
      : h('div.desc', {}, h('span', { style: { fontSize: '22px' } }, '🎁'), h('div', {}, h('b', {}, '마음에 드는 선물을 눌러 보세요'), h('span', {}, '누구에게 줄지 떠올리며 골라요.')));

    const slots = [];
    for (let i = 0; i < BASKET_MAX; i++) {
      const id = state.basket[i];
      slots.push(id
        ? h('button.slot.full', { 'aria-label': `${GIFTS[id].name} 빼기`, onclick: () => { removeFromBasket(id); sfx.click(); } },
          h('span', { html: giftSvg(id, { bg: false }) }), h('span.rm', {}, '✕'))
        : h('span.slot', {}, '+'));
    }
    const basket = h('div.basket', {}, slots,
      h('div.meta', {}, h('b', {}, `선물 바구니 ${state.basket.length}/${BASKET_MAX}`),
        h('span', {}, state.basket.length ? '선물을 누르면 바구니에서 빠져요' : '마음에 드는 선물을 눌러 담아요')));

    // 빨간 버튼: 고른 선물이 있으면 담기, 바구니에 있으면 우체국으로
    let label, disabled = false, action;
    if (sel && state.basket.includes(sel.id)) {
      label = '바구니에서 빼기';
      action = () => { removeFromBasket(sel.id); this.selected = null; };
    } else if (sel && !full) {
      label = `바구니에 담기 (${state.basket.length + 1}/${BASKET_MAX})`;
      action = () => { addToBasket(sel.id); sfx.pick(); this.selected = null; };
    } else if (sel && full) {
      label = '바구니가 가득 찼어요';
      disabled = true;
    } else if (state.basket.length) {
      label = `우체국으로 포장하러 가기 🎁 ${state.basket.length}개`;
      action = () => { this.sheet.close(true); this.onGoPost?.(); };
    } else {
      label = '선물을 골라 주세요';
      disabled = true;
    }
    const cta = h('button.cta', { disabled, onclick: () => action?.() }, label);

    this.sheet.set(
      tabs,
      ...sheetHead(shop.eyebrow, shop.title, shop.sub),
      grid, desc, basket, cta,
      h('button.ghost', { onclick: () => this.sheet.close() }, '닫기'),
    );
  }
}
