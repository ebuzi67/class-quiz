// "선물 열기" 전 확인 창 (선생님 화면·전자칠판이 함께 써요)
// 아직 선물이 없는 친구가 있으면 먼저 알려 주고, 산타 선생님 선물로 한 번에 채우고 열 수 있어요.
import { h } from './dom.js';
import { zeroReceivers, startOpening } from '../net/opening.js';
import { sendTeacherGift } from '../net/classroom.js';

export function askOpen({ db, code, roster, gifts, big = false }) {
  const zero = zeroReceivers(roster, gifts);
  const names = zero.map((s) => roster[s]?.name || s);
  const total = Object.keys(gifts || {}).length;
  return new Promise((resolve) => {
    const close = (v) => { o.remove(); resolve(v); };
    const go = async (btn, withSanta) => {
      btn.disabled = true;
      if (withSanta) {
        for (const s of zero) {
          const n = roster[s]?.name || '';
          await sendTeacherGift(db, code, s, { items: ['star'], text: `${n}아, 한 학기 동안 정말 고마웠어! 방학 동안 즐겁게 지내고 2학기에 웃으며 만나자. — 산타 선생님` });
        }
      }
      await startOpening(db, code);
      close(true);
    };
    const santaBtn = h('button.cta', { onclick: (e) => go(e.currentTarget, true) }, `🎅 ${zero.length}명에게 산타 선생님 선물 놓고 열기`);
    const openBtn = h(zero.length ? 'button.btn-line' : 'button.cta', { onclick: (e) => go(e.currentTarget, false) }, zero.length ? '그래도 지금 열기' : '🎁 지금 열기');
    const o = h(`div.ow-back${big ? '.big' : ''}`, { onclick: (e) => e.target === o && close(false) },
      h('div.ow-card', {},
        h('div.eyebrow', {}, 'Open the Gifts'),
        h('h2.title', {}, zero.length ? `잠깐! 아직 선물이 없는 친구가 ${zero.length}명 있어요` : '모두 선물을 받았어요!'),
        zero.length
          ? h('p.ow-names', {}, '🔴 ', names.join(', '))
          : h('p.sub', {}, `트리 아래 선물 ${total}개. 열면 모든 학생 화면에서 5초 카운트다운 뒤 선물이 열려요.`),
        zero.length ? h('p.sub', {}, '산타 선생님 선물(별 오너먼트 + 편지)을 놓아 주면 모두 하나씩은 받아요. 열면 새 선물은 더 보낼 수 없어요.') : null,
        h('div.ow-btns', {}, zero.length ? santaBtn : null, openBtn, h('button.ghost', { onclick: () => close(false) }, '취소'))));
    document.body.append(o);
  });
}
