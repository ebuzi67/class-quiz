// 포장지 무늬·봉인 스티커·선물 상자 미리보기·편지지 모양을 그려요.
// 같은 그림을 패널(스와치, 미리보기)과 3D(트리 밑 상자)에서 함께 써요.
import { WRAPS, RIBBONS, SEALS } from '../config/wrapping.js';

const cache = new Map();

/** 포장지 무늬를 캔버스에 그려요 (s: 한 변 픽셀, 이 그림이 반복돼요) */
export function drawWrap(ctx, s, wrap) {
  const { base, fg, kind } = wrap;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, s, s);
  ctx.fillStyle = fg;
  ctx.strokeStyle = fg;
  const u = s / 4;
  if (kind === 'solid') {
    ctx.globalAlpha = 0.35;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(u * (1 + i * 1.2), u * (1 + (i % 2) * 2), u * 0.22, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
  } else if (kind === 'dots') {
    for (const [x, y] of [[1, 1], [3, 1], [2, 2], [0, 2], [4, 2], [1, 3], [3, 3], [2, 0], [2, 4], [0, 0], [4, 0], [0, 4], [4, 4]]) {
      ctx.beginPath(); ctx.arc(x * u, y * u, u * 0.26, 0, 7); ctx.fill();
    }
  } else if (kind === 'stripes') {
    for (let i = 0; i < 4; i++) ctx.fillRect(i * u + u * 0.3, 0, u * 0.4, s);
  } else if (kind === 'diag') {
    ctx.lineWidth = u * 0.7;
    for (let i = -4; i < 8; i++) { ctx.beginPath(); ctx.moveTo(i * u * 2, 0); ctx.lineTo(i * u * 2 + s, s); ctx.stroke(); }
  } else if (kind === 'plaid') {
    ctx.globalAlpha = 0.55;
    ctx.fillRect(0, u * 1.2, s, u * 0.9); ctx.fillRect(u * 1.2, 0, u * 0.9, s);
    ctx.fillRect(0, u * 3.2, s, u * 0.35); ctx.fillRect(u * 3.2, 0, u * 0.35, s);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#E9C46A';
    ctx.fillRect(0, u * 2.6, s, u * 0.1); ctx.fillRect(u * 2.6, 0, u * 0.1, s);
  } else if (kind === 'gingham') {
    ctx.globalAlpha = 0.55;
    for (let i = 0; i < 4; i += 2) { ctx.fillRect(i * u, 0, u, s); ctx.fillRect(0, i * u, s, u); }
    ctx.globalAlpha = 1;
  } else if (kind === 'snow') {
    ctx.lineWidth = u * 0.12; ctx.lineCap = 'round';
    for (const [x, y, r] of [[1, 1, 0.55], [3, 2.6, 0.45], [1.6, 3.4, 0.3], [3.4, 0.6, 0.3]]) {
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3;
        ctx.beginPath(); ctx.moveTo(x * u, y * u); ctx.lineTo(x * u + Math.cos(a) * r * u, y * u + Math.sin(a) * r * u); ctx.stroke();
      }
    }
  } else if (kind === 'hearts') {
    for (const [x, y, r] of [[1, 1, 0.45], [3, 1.4, 0.35], [2, 3, 0.45], [0, 3.2, 0.3], [4, 3.2, 0.3]]) heart(ctx, x * u, y * u, r * u);
  } else if (kind === 'trees') {
    for (const [x, y] of [[1, 1.4], [3, 3.2], [3.2, 0.8], [0.9, 3.4]]) {
      ctx.beginPath(); ctx.moveTo(x * u, (y - 0.7) * u); ctx.lineTo((x + 0.5) * u, (y + 0.5) * u); ctx.lineTo((x - 0.5) * u, (y + 0.5) * u); ctx.fill();
    }
  } else if (kind === 'stars') {
    for (const [x, y, r] of [[1, 1, 0.45], [3, 2.2, 0.35], [1.6, 3.2, 0.3], [3.6, 0.4, 0.22]]) star(ctx, x * u, y * u, r * u);
  } else if (kind === 'shine') {
    const g = ctx.createLinearGradient(0, 0, s, s);
    g.addColorStop(0, '#C9952F'); g.addColorStop(0.45, '#F6D873'); g.addColorStop(0.55, '#FFF1BF'); g.addColorStop(1, '#D4A23C');
    ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#FFF8DD';
    for (const [x, y, r] of [[1, 1, 0.3], [3, 2.5, 0.25], [1.8, 3.4, 0.2]]) star(ctx, x * u, y * u, r * u);
  }
}

function heart(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y + r);
  ctx.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.6, y - r * 1.4, x, y - r * 0.4);
  ctx.bezierCurveTo(x + r * 0.6, y - r * 1.4, x + r * 1.6, y - r * 0.2, x, y + r);
  ctx.fill();
}
function star(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 ? r * 0.45 : r, a = -Math.PI / 2 + (i * Math.PI) / 5;
    ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.fill();
}

/** 포장지 무늬 그림 주소(data URL). 스와치와 상자 미리보기에 써요 */
export function wrapURL(id, s = 64) {
  const key = id + s;
  if (!cache.has(key)) {
    const c = document.createElement('canvas');
    c.width = c.height = s;
    drawWrap(c.getContext('2d'), s, wrapById(id));
    cache.set(key, c.toDataURL());
  }
  return cache.get(key);
}

export const wrapById = (id) => WRAPS.find((w) => w.id === id) || WRAPS[0];
export const ribbonById = (id) => RIBBONS.find((r) => r.id === id) || RIBBONS[0];

/** 선물 상자 미리보기 SVG (포장지 무늬 + 리본 + 나비 리본) */
export function boxSvg(wrapId, ribbonId, { size = 120 } = {}) {
  const rb = ribbonById(ribbonId).color;
  const url = wrapURL(wrapId, 64);
  const pid = `p${wrapId}${Math.random().toString(36).slice(2, 6)}`;
  return `<svg viewBox="0 0 120 120" width="${size}" height="${size}" aria-hidden="true">
    <defs><pattern id="${pid}" width="28" height="28" patternUnits="userSpaceOnUse"><image href="${url}" width="28" height="28"/></pattern></defs>
    <ellipse cx="60" cy="110" rx="40" ry="5" fill="#000" opacity=".12"/>
    <rect x="22" y="44" width="76" height="64" rx="3" fill="url(#${pid})"/>
    <rect x="22" y="44" width="76" height="64" rx="3" fill="#000" opacity=".06"/>
    <rect x="17" y="32" width="86" height="18" rx="3" fill="url(#${pid})"/>
    <rect x="17" y="46" width="86" height="4" fill="#000" opacity=".12"/>
    <rect x="53" y="32" width="14" height="76" fill="${rb}"/>
    <rect x="17" y="36" width="86" height="0" fill="${rb}"/>
    <path d="M60 32c-8-14-26-16-26-6 0 7 14 8 26 6z" fill="${rb}"/><path d="M60 32c8-14 26-16 26-6 0 7-14 8-26 6z" fill="${rb}"/>
    <path d="M60 32c-8-14-26-16-26-6" fill="none" stroke="#000" stroke-opacity=".12" stroke-width="1.5"/>
    <path d="M57 34l-8 16M63 34l8 16" stroke="${rb}" stroke-width="5" stroke-linecap="round"/>
    <circle cx="60" cy="32" r="5" fill="${rb}" stroke="#000" stroke-opacity=".12"/>
  </svg>`;
}

const SEAL_ICON = {
  heart: '<path d="M16 23c-6-4-9-7-9-10.5C7 10 9 8 11.5 8c2 0 3.5 1.3 4.5 2.8C17 9.3 18.5 8 20.5 8 23 8 25 10 25 12.5 25 16 22 19 16 23z" fill="#FFE7E2"/>',
  tree: '<path d="M16 7l6 9h-3l4 6H9l4-6h-3z" fill="#E6F4E8"/><rect x="15" y="22" width="2" height="3" fill="#E6F4E8"/>',
  snow: '<g stroke="#EAF4FF" stroke-width="2" stroke-linecap="round"><path d="M16 7v18M8.2 11.5l15.6 9M8.2 20.5l15.6-9"/></g>',
  star: '<path d="M16 7l2.6 5.6 6 .7-4.5 4.1 1.2 6-5.3-3-5.3 3 1.2-6-4.5-4.1 6-.7z" fill="#FFF4D6"/>',
  cookie: '<circle cx="16" cy="11" r="3.5" fill="#F6E1C6"/><path d="M11 15h10l2 3-2 1-1 5h-3l-1-3-1 3h-3l-1-5-2-1z" fill="#F6E1C6"/>',
  bell: '<path d="M16 7c-4 0-6 3-6 7v4l-2 3h16l-2-3v-4c0-4-2-7-6-7z" fill="#FFE7E2"/><circle cx="16" cy="23.5" r="2" fill="#FFE7E2"/>',
};

/** 봉인 스티커(밀랍 도장 모양) SVG */
export function sealSvg(id, size = 32) {
  if (id === 'none') {
    return `<svg viewBox="0 0 32 32" width="${size}" height="${size}" aria-hidden="true"><circle cx="16" cy="16" r="13" fill="#F4EFE6" stroke="#D9CFC0" stroke-dasharray="3 3"/><path d="M11 11l10 10M21 11L11 21" stroke="#B9AE9E" stroke-width="2" stroke-linecap="round"/></svg>`;
  }
  const s = SEALS.find((x) => x.id === id) || SEALS[1];
  return `<svg viewBox="0 0 32 32" width="${size}" height="${size}" aria-hidden="true">
    <path d="M16 2l3 2.2 3.6-.4 1.5 3.3 3.3 1.5-.4 3.6L29 16l-2.2 3 .4 3.6-3.3 1.5-1.5 3.3-3.6-.4L16 29l-3-2.2-3.6.4-1.5-3.3-3.3-1.5.4-3.6L3 16l2.2-3-.4-3.6 3.3-1.5 1.5-3.3 3.6.4z" fill="${s.color}"/>
    <circle cx="16" cy="16" r="10.5" fill="none" stroke="#fff" stroke-opacity=".3"/>${SEAL_ICON[id] || ''}</svg>`;
}

/** 편지지 모양(CSS). 줄 노트 + 꾸밈 */
export function paperStyle(p, { lineGap = 28 } = {}) {
  const lines = p.deco === 'grid'
    ? `repeating-linear-gradient(0deg, ${p.line} 0 1px, transparent 1px ${lineGap / 2}px), repeating-linear-gradient(90deg, ${p.line} 0 1px, transparent 1px ${lineGap / 2}px)`
    : `repeating-linear-gradient(180deg, transparent 0 ${lineGap - 1}px, ${p.line} ${lineGap - 1}px ${lineGap}px)`;
  const deco = {
    airmail: `repeating-linear-gradient(135deg, #D63B33 0 8px, #fff 8px 16px, #3E6FC2 16px 24px, #fff 24px 32px)`,
    stars: `radial-gradient(circle at 12% 18%, #F2D27A 0 1.5px, transparent 2px), radial-gradient(circle at 82% 30%, #fff 0 1.2px, transparent 1.6px), radial-gradient(circle at 64% 82%, #F2D27A 0 1.4px, transparent 1.8px)`,
    snow: `radial-gradient(circle at 10% 15%, #fff 0 2.5px, transparent 3px), radial-gradient(circle at 88% 22%, #fff 0 2px, transparent 2.5px), radial-gradient(circle at 75% 85%, #fff 0 3px, transparent 3.5px)`,
    hearts: `radial-gradient(circle at 90% 12%, #F29BB2 0 3px, transparent 3.5px), radial-gradient(circle at 8% 88%, #F29BB2 0 3px, transparent 3.5px)`,
  }[p.deco];
  const style = { background: `${deco && p.deco !== 'airmail' ? deco + ', ' : ''}${lines}, ${p.bg}`, color: p.ink };
  if (p.deco === 'airmail') {
    style.border = '6px solid transparent';
    style.borderImage = `${deco} 8`;
  }
  return style;
}
