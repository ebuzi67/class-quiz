// 화면 바꾸기: 주소 끝(#scenes 같은)을 보고 맞는 화면 하나만 보여 줘요.
// 새로고침해도 주소가 그대로라서 같은 화면이 나와요.
import { SCREENS, TEXT } from './config.js';

const listeners = new Set();
let currentId = null;

function idFromHash() {
  const id = decodeURIComponent(location.hash.replace(/^#/, ''));
  return SCREENS.some((s) => s.id === id) ? id : SCREENS[0].id;
}

function render(first) {
  const id = idFromHash();
  if (id === currentId) return;
  currentId = id;
  const screen = SCREENS.find((s) => s.id === id);

  document.querySelectorAll('section[data-screen]').forEach((sec) => {
    sec.hidden = sec.dataset.screen !== id;
  });
  document.querySelectorAll('[data-go]').forEach((link) => {
    if (link.closest('.menu') && link.dataset.go === id) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  document.documentElement.dataset.view = id;
  document.title = id === 'entrance' ? TEXT.appName : `${screen.title} · ${TEXT.appName}`;

  if (!first) {
    window.scrollTo(0, 0);
    const heading = document.querySelector(`[data-screen="${id}"] [data-heading]`);
    heading?.focus({ preventScroll: true });
  }
  listeners.forEach((fn) => fn(id));
}

export function initRouter() {
  window.addEventListener('hashchange', () => render(false));
  render(true);
}

export function go(id) {
  location.hash = id;
}

export function currentScreen() {
  return currentId;
}

export function onScreenChange(fn) {
  listeners.add(fn);
}
