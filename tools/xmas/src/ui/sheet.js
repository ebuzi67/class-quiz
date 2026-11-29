// 하단 시트: 아래에서 위로 미끄러져 올라오는 크림색 패널. 한 번에 하나만 열려요.
import { h } from './dom.js';
import { sfx } from '../sound/sfx.js';

let current = null;

export class Sheet {
  constructor({ className = '', onClose } = {}) {
    this.onClose = onClose;
    this.body = h('div.sheet-body');
    this.el = h(`div.sheet${className ? '.' + className : ''}`, { role: 'dialog', 'aria-modal': 'false' },
      h('div.handle'),
      h('button.x', { 'aria-label': '닫기', onclick: () => this.close() }, '✕'),
      this.body);
    this.wrap = h('div.sheet-wrap.ui', {}, this.el);
    document.body.append(this.wrap);
    this.isOpen = false;
  }

  open() {
    if (current && current !== this) current.close(true);
    current = this;
    this.isOpen = true;
    this.wrap.classList.remove('hidden');
    requestAnimationFrame(() => requestAnimationFrame(() => this.el.classList.add('open')));
    document.body.classList.add('sheet-open');
    sfx.open();
  }

  close(silent = false) {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.el.classList.remove('open');
    if (current === this) current = null;
    if (!current) document.body.classList.remove('sheet-open');
    if (!silent) sfx.click();
    this.onClose?.();
  }

  set(...kids) {
    this.body.replaceChildren(...kids.flat().filter(Boolean));
  }
}

export const anySheetOpen = () => !!current;

/** 섹션 머리: 영문 라벨 + 명조 제목 + 회색 설명 */
export function sheetHead(eyebrow, title, sub) {
  return [h('div.eyebrow', {}, eyebrow), h('h2.title', {}, title), sub ? h('p.sub', {}, sub) : null];
}
