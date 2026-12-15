// 동글이 캐릭터: 얼굴 사진 대신 친구마다 고르는 동글동글한 SVG 캐릭터
// 몸 색 6가지 × 모자 6가지 × 소품 6가지. 고른 번호만 설정에 저장해요.
import { DONGLE, COLORS } from './config.js';

const NAVY = COLORS.navy;
const CREAM = COLORS.cream;
const GOLD = COLORS.gold;
const PINK = '#F4A7B9';
const LEAF = '#7DBE6E';

const HATS = [
  // 꽃핀
  `<g transform="translate(82 36)">${[0, 72, 144, 216, 288].map((r) => `<ellipse cy="-7" rx="5.5" ry="7.5" fill="${PINK}" stroke="${NAVY}" stroke-width="2" transform="rotate(${r})"/>`).join('')}<circle r="4.5" fill="${GOLD}" stroke="${NAVY}" stroke-width="2"/></g>`,
  // 밀짚모자
  `<ellipse cx="60" cy="38" rx="50" ry="10" fill="#EBCB82" stroke="${NAVY}" stroke-width="3"/><path d="M38 38Q38 12 60 12T82 38Z" fill="#EBCB82" stroke="${NAVY}" stroke-width="3"/><path d="M39 33Q60 39 81 33L82 28Q60 34 38 28Z" fill="#4FB3D9"/>`,
  // 베레모
  `<path d="M26 40Q24 18 58 16Q94 15 92 34Q90 42 60 42Q32 43 26 40Z" fill="#E58A4E" stroke="${NAVY}" stroke-width="3"/><path d="M58 16q2-7 7-8" fill="none" stroke="${NAVY}" stroke-width="3" stroke-linecap="round"/>`,
  // 털모자
  `<path d="M24 44Q24 8 60 8T96 44Z" fill="#9CC3E6" stroke="${NAVY}" stroke-width="3"/><path d="M42 14v28M60 10v32M78 14v28" stroke="${CREAM}" stroke-width="3" opacity=".8"/><rect x="20" y="38" width="80" height="12" rx="6" fill="${CREAM}" stroke="${NAVY}" stroke-width="3"/><circle cx="60" cy="7" r="7" fill="${CREAM}" stroke="${NAVY}" stroke-width="3"/>`,
  // 왕관
  `<path d="M34 42L30 16L46 28L60 10L74 28L90 16L86 42Z" fill="${GOLD}" stroke="${NAVY}" stroke-width="3" stroke-linejoin="round"/><circle cx="60" cy="33" r="4" fill="${PINK}" stroke="${NAVY}" stroke-width="1.5"/><circle cx="44" cy="35" r="3" fill="#4FB3D9"/><circle cx="76" cy="35" r="3" fill="#4FB3D9"/>`,
  '', // 없음
];

const PROPS = [
  // 리본 (목 앞)
  `<g transform="translate(60 98)"><path d="M0 0L-16-9V9Z" fill="${PINK}" stroke="${NAVY}" stroke-width="2.5" stroke-linejoin="round"/><path d="M0 0L16-9V9Z" fill="${PINK}" stroke="${NAVY}" stroke-width="2.5" stroke-linejoin="round"/><circle r="4.5" fill="${PINK}" stroke="${NAVY}" stroke-width="2.5"/></g>`,
  // 목도리
  `<path d="M24 88Q60 104 96 88L98 98Q60 114 22 98Z" fill="#E58A4E" stroke="${NAVY}" stroke-width="3" stroke-linejoin="round"/><path d="M78 100l2 20h12l-4-22" fill="#E58A4E" stroke="${NAVY}" stroke-width="3" stroke-linejoin="round"/><path d="M82 108h8M83 114h8" stroke="${CREAM}" stroke-width="2.5"/>`,
  // 선글라스
  `<g fill="${NAVY}"><rect x="32" y="58" width="24" height="16" rx="7"/><rect x="64" y="58" width="24" height="16" rx="7"/></g><path d="M56 64h8" stroke="${NAVY}" stroke-width="3"/><path d="M36 62l6 0M68 62l6 0" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".7"/>`,
  // 나뭇잎 (머리 위)
  `<g transform="translate(60 33) rotate(-20)"><path d="M0 4Q-16-6 0-26Q16-6 0 4Z" fill="${LEAF}" stroke="${NAVY}" stroke-width="2.5"/><path d="M0 4V-20" stroke="${NAVY}" stroke-width="2"/></g>`,
  // 별 (손에 든 별)
  `<path d="M104 72l4.5 9 10 1.5-7.2 7 1.7 10-9-4.7-9 4.7 1.7-10-7.2-7 10-1.5Z" fill="${GOLD}" stroke="${NAVY}" stroke-width="2.5" stroke-linejoin="round"/><path d="M92 92l8-6" stroke="${NAVY}" stroke-width="3" stroke-linecap="round"/>`,
  '', // 없음
];

function pick(list, i, fallback) {
  return Number.isInteger(i) && i >= 0 && i < list.length ? i : fallback;
}

// 동글이 그림 SVG 글자. friend: { body, hat, prop }
export function dongleSvg(friend = {}, { className = 'dongle', label = '' } = {}) {
  const body = DONGLE.bodies[pick(DONGLE.bodies, friend.body, 0)].color;
  const hat = HATS[pick(HATS, friend.hat, 5)];
  const prop = PROPS[pick(PROPS, friend.prop, 5)];
  const sunglasses = pick(PROPS, friend.prop, 5) === 2;
  const eyes = sunglasses ? '' : `
    <ellipse cx="46" cy="66" rx="5" ry="6.5" fill="${NAVY}"/><ellipse cx="74" cy="66" rx="5" ry="6.5" fill="${NAVY}"/>
    <circle cx="47.8" cy="63.6" r="1.8" fill="#fff"/><circle cx="75.8" cy="63.6" r="1.8" fill="#fff"/>`;
  return `<svg class="${className}" viewBox="0 0 120 120" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>
    <ellipse cx="42" cy="110" rx="11" ry="6" fill="${body}" stroke="${NAVY}" stroke-width="3"/>
    <ellipse cx="78" cy="110" rx="11" ry="6" fill="${body}" stroke="${NAVY}" stroke-width="3"/>
    <path d="M60 30C88 30 102 50 102 72C102 96 84 108 60 108C36 108 18 96 18 72C18 50 32 30 60 30Z" fill="${body}" stroke="${NAVY}" stroke-width="3.5"/>
    <ellipse cx="44" cy="46" rx="10" ry="5" fill="#fff" opacity=".35" transform="rotate(-20 44 46)"/>
    ${eyes}
    <ellipse cx="36" cy="80" rx="7" ry="4.5" fill="${PINK}" opacity=".75"/><ellipse cx="84" cy="80" rx="7" ry="4.5" fill="${PINK}" opacity=".75"/>
    <path d="M52 81Q60 89 68 81" fill="none" stroke="${NAVY}" stroke-width="3" stroke-linecap="round"/>
    ${prop}${hat}
  </svg>`;
}

export function randomLook() {
  const r = (n) => Math.floor(Math.random() * n);
  return { body: r(DONGLE.bodies.length), hat: r(DONGLE.hats.length), prop: r(DONGLE.props.length) };
}
