// 카운트다운(5·4·3·2·1 → 선물 열기!)과 반짝이. 학생 화면·전자칠판이 함께 써요.
import { h } from './dom.js';
import { sfx } from '../sound/sfx.js';
import { COUNT_SECONDS } from '../net/opening.js';

let active = null;

/** seconds초 카운트다운을 띄워요. big: 전자칠판처럼 아주 크게 */
export function showCountdown({ seconds = COUNT_SECONDS, big = false, onDone } = {}) {
  if (active) return active;
  // "선물 열기!" 글꼴을 미리 받아 둬요(늦게 받아지면 다른 글꼴로 잠깐 보여요)
  document.fonts?.load("900 72px 'XmasVillageSans'", '선물 열기!').catch(() => {});
  const num = h('div.cd-num', {}, String(seconds));
  const el = h(`div.countdown${big ? '.big' : ''}`, {}, h('div.cd-label', {}, '🎁 선물 열기까지'), num);
  document.body.append(el);
  let n = seconds;
  sfx.click();
  const timer = setInterval(() => {
    n--;
    if (n > 0) {
      num.textContent = String(n);
      num.classList.remove('pop'); void num.offsetWidth; num.classList.add('pop');
      sfx.click();
    } else {
      clearInterval(timer);
      num.textContent = '선물 열기!';
      num.classList.add('go');
      sfx.bell();
      sparkle({ big });
      setTimeout(() => { el.classList.add('leave'); setTimeout(() => el.remove(), 600); active = null; onDone?.(); }, 1500);
    }
  }, 1000);
  active = { el, stop: () => { clearInterval(timer); el.remove(); active = null; } };
  return active;
}

/** 화면 가득 반짝이 (DOM 조각) */
export function sparkle({ big = false, count } = {}) {
  const box = h('div.sparkle');
  const n = count || (big ? 160 : 90);
  const cols = ['#FF5A4E', '#FFD35C', '#6FE08A', '#5CC8FF', '#FF8AD8', '#FFFFFF', '#F2D27A'];
  for (let i = 0; i < n; i++) {
    const s = h('i');
    s.style.left = `${Math.random() * 100}%`;
    s.style.background = cols[i % cols.length];
    s.style.animationDelay = `${Math.random() * 0.6}s`;
    s.style.animationDuration = `${2 + Math.random() * 1.8}s`;
    s.style.setProperty('--dx', `${(Math.random() - 0.5) * 200}px`);
    s.style.setProperty('--rot', `${Math.random() * 720}deg`);
    if (i % 5 === 0) { s.className = 'star'; s.textContent = '✦'; s.style.background = 'none'; s.style.color = cols[i % cols.length]; }
    box.append(s);
  }
  document.body.append(box);
  setTimeout(() => box.remove(), 4500);
}
