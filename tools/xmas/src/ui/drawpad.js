// 손가락으로 그리는 그림 편지 칸. 그림은 작은 JPEG 글자(data URL)로 저장해요(학급 데이터 용량을 아끼려고).
import { h } from './dom.js';

const COLORS = ['#2A2420', '#D63B33', '#2E6B45', '#2F5DA8', '#F2A12E', '#D9649A'];
const W = 360, H = 200;
const MAX_CHARS = 58000; // 보안 규칙의 drawing 최대 길이(60000)보다 조금 작게

export function drawPad({ value = '', onChange }) {
  const cv = h('canvas.drawpad', { width: String(W), height: String(H), 'aria-label': '그림 편지 그리는 칸' });
  const ctx = cv.getContext('2d');
  let color = COLORS[0], size = 5, drawing = false, last = null, dirty = !!value;
  function clear() {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);
  }
  clear();
  if (value) {
    const img = new Image();
    img.onload = () => ctx.drawImage(img, 0, 0, W, H);
    img.src = value;
  }
  const pos = (e) => {
    const r = cv.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  };
  cv.addEventListener('pointerdown', (e) => {
    drawing = true; last = pos(e);
    try { cv.setPointerCapture(e.pointerId); } catch { /* */ }
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(last.x, last.y, size / 2, 0, 7); ctx.fill();
    e.preventDefault();
  });
  cv.addEventListener('pointermove', (e) => {
    if (!drawing) return;
    const p = pos(e);
    ctx.strokeStyle = color; ctx.lineWidth = size; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke();
    last = p;
    e.preventDefault();
  });
  const end = () => {
    if (!drawing) return;
    drawing = false;
    dirty = true;
    onChange?.(exportImage());
  };
  cv.addEventListener('pointerup', end);
  cv.addEventListener('pointercancel', end);

  function exportImage() {
    if (!dirty) return '';
    for (const q of [0.7, 0.55, 0.4, 0.3]) {
      const url = cv.toDataURL('image/jpeg', q);
      if (url.length <= MAX_CHARS) return url;
    }
    return '';
  }

  const colors = h('div.dp-colors', {}, COLORS.map((c, i) => h(`button.dp-color${i === 0 ? '.on' : ''}`, {
    style: { background: c }, 'aria-label': '펜 색',
    onclick: (e) => { color = c; e.currentTarget.parentElement.querySelectorAll('.dp-color').forEach((b) => b.classList.toggle('on', b === e.currentTarget)); },
  })));
  const sizes = h('div.dp-sizes', {}, [3, 6, 12].map((s) => h(`button.dp-size${s === 6 ? '.on' : ''}`, {
    'aria-label': `펜 굵기 ${s}`,
    onclick: (e) => { size = s; e.currentTarget.parentElement.querySelectorAll('.dp-size').forEach((b) => b.classList.toggle('on', b === e.currentTarget)); },
  }, h('i', { style: { width: `${s + 2}px`, height: `${s + 2}px` } }))));
  size = 6;
  const eraseAll = h('button.pill', { onclick: () => { clear(); dirty = false; onChange?.(''); } }, '🧽 다 지우기');
  return h('div.drawpad-wrap', {}, cv, h('div.dp-tools', {}, colors, sizes, eraseAll));
}
