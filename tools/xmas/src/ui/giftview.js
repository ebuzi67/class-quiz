// 받은 선물 열기 화면: 3D 상자(GiftOpenScene) + 화면 위 글자(안내, 선물 카드, 편지, 마니또 공개)
import { h } from './dom.js';
import { GIFTS } from '../config/gifts.js';
import { PAPERS, FONTS } from '../config/wrapping.js';
import { giftSvg } from './giftArt.js';
import { sealSvg, paperStyle } from './patterns.js';
import { sfx } from '../sound/sfx.js';
import { sparkle } from './countdown.js';
import { speak, canSpeak } from '../sound/speech.js';

const byId = (list, id) => list.find((x) => x.id === id) || list[0];

export class GiftViewer {
  /**
   * scene: GiftOpenScene, nameOf(sid), mode(): 'random'|'manito'|'choose', onClose(), onOpened(gid)
   * openedIds: Set (이미 연 선물: 다시 볼 때는 바로 열린 모습)
   */
  constructor({ scene, nameOf, mode, onClose, onOpened, openedIds }) {
    this.scene = scene;
    this.nameOf = nameOf;
    this.mode = mode;
    this.onClose = onClose;
    this.onOpened = onOpened;
    this.openedIds = openedIds || new Set();
    this.el = h('div.gv.ui.hidden');
    document.body.append(this.el);
    this.list = [];
    this.i = 0;
  }

  get isOpen() { return !this.el.classList.contains('hidden'); }

  /** list: [{ gid, gift: {wrap, ribbon, ...}, letter: {from, items, text, ...} | null }] */
  show(list, i = 0) {
    this.list = list;
    this.el.classList.remove('hidden');
    this.go(i);
  }

  close() {
    this.el.classList.add('hidden');
    this.el.replaceChildren();
    this.onClose?.();
  }

  go(i) {
    this.i = i;
    const it = this.list[i];
    if (!it) return this.close();
    this.scene.setBox(it.gift.wrap, it.gift.ribbon);
    this.render(false);
    // 이미 열었던 선물은 바로 열린 모습으로
    if (this.openedIds.has(it.gid)) setTimeout(() => this.tap(true), 50);
  }

  render(opened) {
    const it = this.list[this.i];
    const n = this.list.length;
    const kids = [
      h('div.gv-top', {}, h('div.eyebrow', {}, n > 1 ? `Gift ${this.i + 1} / ${n}` : 'My Gift'), h('h2', {}, opened ? '선물이 열렸어요!' : '나에게 온 선물이에요')),
      h('button.round.gv-close', { 'aria-label': '닫기', onclick: () => { sfx.click(); this.close(); } }, '✕'),
    ];
    if (!opened) kids.push(h('div.gv-hint', {}, '👆 상자를 톡! 눌러서 열어요'));
    if (opened) {
      const L = it.letter;
      if (L) {
        kids.push(h('div.gv-items', {}, (L.items || []).map((id, k) => h('div.gv-item', { style: { animationDelay: `${k * 0.15}s` }, html: giftSvg(id) + `<b>${GIFTS[id]?.name || '선물'}</b><small>${GIFTS[id]?.line || ''}</small>` }))));
        const paper = byId(PAPERS, L.paper), font = byId(FONTS, L.font);
        const from = L.from === 'teacher' ? '🎅 산타 선생님' : this.nameOf(L.from);
        kids.push(h('div.gv-letter', {},
          h('div.gv-from', {}, this.mode() === 'manito' && L.from !== 'teacher' ? ['나의 마니또는 ', h('b', {}, from), '!'] : ['보낸 친구: ', h('b', {}, from)]),
          h('div.letter-card', { style: { ...paperStyle(paper), fontFamily: font.css } },
            L.text || (L.drawing ? '' : '(편지 없이 마음만 담았어요)'),
            L.drawing ? h('img.drawing-img', { src: L.drawing, alt: '그림 편지' }) : null,
            h('div.from', {}, `— ${from}`),
            canSpeak() && L.text ? h('button.pill.read-letter', { onclick: () => speak(`${L.text}. ${from}가`) }, '🔊 읽어 주기') : null,
            L.seal && L.seal !== 'none' ? h('span.seal-on', { html: sealSvg(L.seal, 36) }) : null)));
      } else {
        kids.push(h('div.gv-letter', {}, h('div.letter-card', { style: { background: '#FBF6EC' } }, '이 선물의 편지는 선생님이 확인하고 있어요. 조금만 기다려 주세요!')));
      }
      kids.push(h('div.gv-nav', {},
        this.i > 0 ? h('button.btn-line', { onclick: () => { sfx.click(); this.go(this.i - 1); } }, '← 이전 선물') : null,
        this.i < n - 1
          ? h('button.cta', { style: { width: 'auto', padding: '0 22px' }, onclick: () => { sfx.click(); this.go(this.i + 1); } }, `다음 선물 열기 (${this.i + 2}/${n}) →`)
          : h('button.cta', { style: { width: 'auto', padding: '0 22px' }, onclick: () => { sfx.click(); this.close(); } }, '마을로 돌아가기')));
    }
    this.el.replaceChildren(...kids.filter(Boolean));
  }

  /** 상자를 눌렀을 때 */
  tap(instant = false) {
    const it = this.list[this.i];
    if (!it || !this.scene.box || this.scene.box.state !== 'idle') return;
    this.el.querySelector('.gv-hint')?.remove();
    sfx.pick();
    this.scene.open(() => {
      sfx.bell();
      const reveal = () => {
        this.render(true);
        if (!instant) sparkle({ count: 70 });
        this.openedIds.add(it.gid);
        this.onOpened?.(it.gid);
      };
      // 마니또: "나의 마니또는…?" 두구두구 → 이름 공개
      if (!instant && this.mode() === 'manito' && it.letter && it.letter.from !== 'teacher') {
        const m = h('div.manito', {}, h('div.q', {}, '나의 마니또는…?'), h('div.drum', {}, '🥁'));
        this.el.append(m);
        setTimeout(() => {
          m.replaceChildren(h('div.q', {}, '나의 마니또는'), h('div.who', {}, this.nameOf(it.letter.from)));
          sparkle({ count: 100 });
          sfx.stamp();
          setTimeout(() => { m.remove(); reveal(); }, 1800);
        }, 1800);
      } else reveal();
    });
    if (instant && this.scene.box) this.scene.box.t0 -= 5; // 다시 볼 때는 바로 열린 모습
  }
}
