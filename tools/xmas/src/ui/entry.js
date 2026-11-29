// 입장 화면 (ref1): 위쪽 타이틀 + 아래쪽 크림색 카드.
// 마일스톤 5에서 카드가 "입장 코드 → 이름 고르기 → 색 고르기"로 바뀌어요.
import { h } from './dom.js';
import { avatarSvg } from './hud.js';
import { sfx } from '../sound/sfx.js';

export function showEntry({ me, onEnter }) {
  const el = h('div.entry.ui', {},
    h('div.head', {},
      h('div.eyebrow', {}, 'Snowflake Village · 2026'),
      h('h1', {}, '우리 반 눈꽃마을', h('span.spark', {}, '✦')),
      h('p', {}, '반 친구에게 선물을 골라 포장해서 보내는 마을')),
    h('div.card-in', {},
      h('div.eyebrow', {}, 'Welcome to our class'),
      h('div.lead', {}, '오늘 마을에서 쓸 내 이름'),
      h('div.name', {}, me.name, h('span.dot', { html: avatarSvg(me.hat, me.scarf).replace('width="34" height="34"', 'width="20" height="20"') })),
      h('div.status', {}, h('i'), '트리 아래에서 선물이 기다리고 있어요'),
      h('button.cta', { onclick: () => { sfx.click(); el.classList.add('leave'); setTimeout(() => el.remove(), 650); onEnter(); } }, '마을로 들어가기'),
      h('div.fine', {}, '로그인 없이 우리 반만 들어와요')));
  document.body.append(el);
  return el;
}
