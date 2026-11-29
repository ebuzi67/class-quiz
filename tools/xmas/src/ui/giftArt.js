// 선물 27가지의 간단한 SVG 그림 (64×64). 이모지 대신 써서 기기마다 똑같이 보여요.
const R = '#D63B33', R2 = '#A8322C', G = '#3A7D41', G2 = '#2B5E32', Y = '#F2C14E', Y2 = '#D9A33A';
const B = '#4C7FC0', B2 = '#35609A', P = '#F29BB2', W = '#FFFFFF', K = '#2A2420', BR = '#8A5A3B', BR2 = '#6B4129';
const CR = '#F6EEDF', O = '#F08A24', PU = '#8B6CC1';

const ART = {
  // ── 털실 가게
  mittens: `<path d="M14 30c0-9 5-15 11-15s9 5 9 12v15H16z" fill="${R}"/><path d="M12 22c-3 1-4 6-1 9l4 3 2-8z" fill="${R}"/><rect x="15" y="40" width="20" height="8" rx="3" fill="${W}"/>
    <path d="M32 33c0-8 5-13 10-13s9 5 9 12v14H33z" fill="${G}"/><path d="M51 26c3 1 4 5 1 8l-3 3-2-7z" fill="${G}"/><rect x="32" y="44" width="20" height="8" rx="3" fill="${W}"/>
    <circle cx="25" cy="27" r="2" fill="${W}"/><circle cx="42" cy="31" r="2" fill="${W}"/>`,
  scarf: `<path d="M12 18h38c4 0 4 9 0 9H12z" fill="${R}"/><path d="M20 18h5v9h-5zM32 18h5v9h-5zM44 18h4v9h-4z" fill="${W}"/>
    <path d="M36 25h10v26H36z" fill="${R}"/><path d="M36 31h10v5H36zM36 42h10v4H36z" fill="${W}"/><path d="M36 51v5M39 51v5M42 51v5M45 51v5" stroke="${R2}" stroke-width="2"/>`,
  beanie: `<path d="M14 40c0-14 8-24 18-24s18 10 18 24z" fill="${B}"/><path d="M22 20v20M32 16v24M42 20v20" stroke="${B2}" stroke-width="2.5"/>
    <rect x="11" y="38" width="42" height="10" rx="5" fill="${W}"/><circle cx="32" cy="14" r="7" fill="${W}"/>`,
  socks: `<path d="M18 12h12v24c0 4 2 6 6 7l4 1c4 1 5 8 0 9H22c-4 0-6-3-6-7V12z" fill="${PU}"/><rect x="18" y="12" width="12" height="6" fill="${W}"/>
    <path d="M18 24h12M18 30h12" stroke="${W}" stroke-width="2.5" opacity=".7"/><path d="M34 14h11v22c0 4 2 5 5 6" stroke="${P}" stroke-width="11" fill="none" stroke-linecap="round"/>`,
  blanket: `<path d="M12 20h40v26H12z" fill="${R}"/><path d="M12 28h40M12 38h40" stroke="${R2}" stroke-width="4"/><path d="M22 20v26M38 20v26" stroke="${Y}" stroke-width="3"/>
    <path d="M12 46h40" stroke="${W}" stroke-width="3" stroke-dasharray="2 3"/><path d="M40 20c6 0 12 4 12 10" fill="${R2}" opacity=".5"/>`,
  earmuffs: `<path d="M17 36c0-14 7-22 15-22s15 8 15 22" stroke="${K}" stroke-width="4" fill="none"/><circle cx="17" cy="38" r="9" fill="${P}"/><circle cx="47" cy="38" r="9" fill="${P}"/>
    <circle cx="17" cy="38" r="4" fill="${W}" opacity=".6"/><circle cx="47" cy="38" r="4" fill="${W}" opacity=".6"/>`,
  sweater: `<path d="M20 14l-10 8 4 12 6-3v21h24V31l6 3 4-12-10-8c-2 4-6 6-12 6s-10-2-12-6z" fill="${G}"/>
    <path d="M20 31h24" stroke="${W}" stroke-width="2" stroke-dasharray="3 2"/><circle cx="32" cy="40" r="5" fill="${BR}"/><circle cx="32" cy="42" r="2" fill="${R}"/>
    <path d="M28 35l-3-4M36 35l3-4" stroke="${BR2}" stroke-width="2"/><path d="M14 22h3M47 22h3" stroke="${W}" stroke-width="2"/>`,
  knitsnowman: `<circle cx="32" cy="42" r="13" fill="${W}" stroke="#DADCEB" stroke-width="2"/><circle cx="32" cy="23" r="9" fill="${W}" stroke="#DADCEB" stroke-width="2"/>
    <path d="M23 18c1-6 5-9 9-9s8 3 9 9z" fill="${R}"/><circle cx="32" cy="8" r="3" fill="${W}"/><rect x="22" y="30" width="20" height="5" rx="2.5" fill="${G}"/>
    <circle cx="29" cy="23" r="1.4" fill="${K}"/><circle cx="35" cy="23" r="1.4" fill="${K}"/><path d="M32 25l5 1-5 1z" fill="${O}"/>`,
  pencilcase: `<rect x="10" y="22" width="44" height="22" rx="10" fill="${Y}"/><path d="M14 28h36M14 34h36M14 40h36" stroke="${Y2}" stroke-width="2" stroke-dasharray="3 2"/>
    <rect x="12" y="20" width="40" height="5" rx="2.5" fill="${BR}"/><circle cx="48" cy="22" r="3" fill="${R}"/>`,

  // ── 과자 굽는 집
  gingerbread: `<circle cx="32" cy="17" r="9" fill="#C27A3E"/><path d="M20 28h24l8 7-4 4-6-4 2 18h-8l-2-10-2 10h-8l2-18-6 4-4-4z" fill="#C27A3E"/>
    <circle cx="29" cy="16" r="1.4" fill="${K}"/><circle cx="35" cy="16" r="1.4" fill="${K}"/><path d="M28 20c2 2 6 2 8 0" stroke="${W}" stroke-width="1.6" fill="none"/>
    <circle cx="32" cy="32" r="1.8" fill="${R}"/><circle cx="32" cy="38" r="1.8" fill="${G}"/><path d="M22 31h4M38 31h4" stroke="${W}" stroke-width="1.6"/>`,
  cocoa: `<path d="M16 24h28l-3 26H19z" fill="${R}"/><path d="M44 30h4c4 0 4 10 0 10h-5" stroke="${R}" stroke-width="4" fill="none"/><ellipse cx="30" cy="24" rx="14" ry="3.5" fill="#6B3E26"/>
    <rect x="23" y="20" width="6" height="5" rx="1.5" fill="${W}"/><rect x="31" y="19" width="6" height="5" rx="1.5" fill="${W}"/>
    <path d="M24 14c0-3 3-3 3-6M32 14c0-3 3-3 3-6" stroke="#C9CCE0" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M19 36h22" stroke="${W}" stroke-width="2.5"/>`,
  candycane: `<path d="M38 54V22c0-6-4-10-9-10s-9 4-9 10v3" stroke="${W}" stroke-width="9" fill="none" stroke-linecap="round"/>
    <path d="M38 54V22c0-6-4-10-9-10s-9 4-9 10v3" stroke="${R}" stroke-width="9" fill="none" stroke-linecap="round" stroke-dasharray="5 5"/>
    <path d="M44 14l3 3M47 10l-1 4" stroke="${G}" stroke-width="2.5" stroke-linecap="round"/>`,
  cake: `<path d="M12 34h40v16H12z" fill="#F7E2CE"/><path d="M12 34c0-6 9-10 20-10s20 4 20 10" fill="${W}"/><path d="M12 40h40" stroke="${P}" stroke-width="3"/>
    <path d="M12 34c3 4 5 4 8 0s5 4 8 0 5 4 8 0 5 4 8 0 5 4 8 0" fill="${W}"/>
    <path d="M22 22c-3-1-4-6 0-6s3 5 0 6z" fill="${R}"/><path d="M32 20c-3-1-4-6 0-6s3 5 0 6z" fill="${R}"/><path d="M42 22c-3-1-4-6 0-6s3 5 0 6z" fill="${R}"/>
    <path d="M21 16l1-3M31 14l1-3M41 16l1-3" stroke="${G}" stroke-width="2"/>`,
  bungeoppang: `<path d="M10 40c8-14 30-16 38-6l8-6v20l-8-6c-8 10-30 8-38-2z" fill="#D9963F"/><circle cx="20" cy="38" r="2" fill="${K}"/>
    <path d="M28 33c2 3 2 7 0 10M34 32c2 4 2 9 0 12M40 33c2 3 2 7 0 10" stroke="#B5762E" stroke-width="2" fill="none"/><path d="M14 44c3 2 6 2 9 1" stroke="#B5762E" stroke-width="2" fill="none"/>`,
  tangerines: `<path d="M10 36h44l-5 16H15z" fill="${BR}"/><path d="M12 42h40M14 48h36" stroke="${BR2}" stroke-width="2"/>
    <circle cx="22" cy="31" r="8" fill="${O}"/><circle cx="36" cy="29" r="9" fill="#F59A35"/><circle cx="46" cy="33" r="6" fill="${O}"/>
    <path d="M36 20l3-4M36 20c3 0 5 1 6 3" stroke="${G}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`,
  macarons: `<rect x="8" y="26" width="48" height="24" rx="5" fill="${W}" stroke="${CR}" stroke-width="2"/>
    <g><ellipse cx="18" cy="38" rx="7" ry="8" fill="${P}"/><path d="M11 38h14" stroke="${W}" stroke-width="2"/></g>
    <g><ellipse cx="32" cy="38" rx="7" ry="8" fill="#9ED3A6"/><path d="M25 38h14" stroke="${W}" stroke-width="2"/></g>
    <g><ellipse cx="46" cy="38" rx="7" ry="8" fill="${Y}"/><path d="M39 38h14" stroke="${W}" stroke-width="2"/></g><path d="M26 22h12l-6 4z" fill="${R}"/>`,
  sweetpotato: `<path d="M12 40c0-10 10-16 22-16s20 6 18 14-12 12-22 12-18-2-18-10z" fill="#8E4A63"/><path d="M30 26c8 0 18 4 18 12" stroke="#B0607D" stroke-width="3" fill="none"/>
    <path d="M24 32c4-2 10-2 14 0v8c-4 3-10 3-14 0z" fill="${Y}"/><path d="M26 18c0-3 3-3 3-6M34 18c0-3 3-3 3-6" stroke="#C9CCE0" stroke-width="2" fill="none" stroke-linecap="round"/>`,
  hotteok: `<ellipse cx="32" cy="38" rx="22" ry="12" fill="#D08A3A"/><ellipse cx="32" cy="35" rx="20" ry="9" fill="#E3A24E"/>
    <path d="M30 34c-3 4-2 9 2 12s4 4 2 6" stroke="#7A3E1C" stroke-width="3.5" fill="none" stroke-linecap="round"/><circle cx="24" cy="33" r="1.4" fill="#F5D59A"/><circle cx="40" cy="36" r="1.4" fill="#F5D59A"/>`,

  // ── 장난감 가게
  snowglobe: `<path d="M18 46h28l3 8H15z" fill="${BR}"/><circle cx="32" cy="28" r="18" fill="#CFE4F7"/><path d="M18 36c4 4 9 6 14 6s10-2 14-6c-3-4-8-6-14-6s-11 2-14 6z" fill="${W}"/>
    <path d="M32 18l6 12H26z" fill="${G}"/><path d="M32 23l5 9h-10z" fill="${G2}"/><circle cx="24" cy="20" r="1.4" fill="${W}"/><circle cx="40" cy="24" r="1.4" fill="${W}"/><circle cx="28" cy="14" r="1.2" fill="${W}"/>
    <path d="M22 16c2-3 5-5 8-5" stroke="${W}" stroke-width="2" fill="none" opacity=".8"/>`,
  musicbox: `<rect x="12" y="30" width="40" height="20" rx="3" fill="${R}"/><rect x="12" y="30" width="40" height="5" fill="${R2}"/><circle cx="32" cy="42" r="4" fill="${Y}"/>
    <path d="M14 30l6-14h24l6 14" fill="${Y}"/><path d="M27 12v-4M32 10V6M37 12V8" stroke="${Y2}" stroke-width="2"/><path d="M28 20l3-3 3 3M34 24l2-2" stroke="${R}" stroke-width="2" fill="none"/>
    <path d="M52 40h5v-3" stroke="${K}" stroke-width="2" fill="none"/>`,
  train: `<rect x="10" y="26" width="22" height="18" rx="2" fill="${R}"/><rect x="14" y="18" width="12" height="9" fill="${R2}"/><rect x="32" y="32" width="18" height="12" rx="2" fill="${B}"/>
    <rect x="16" y="30" width="9" height="7" rx="1" fill="#CFE4F7"/><rect x="26" y="14" width="5" height="12" fill="${K}"/>
    <circle cx="16" cy="47" r="4.5" fill="${K}"/><circle cx="28" cy="47" r="4.5" fill="${K}"/><circle cx="38" cy="47" r="4" fill="${K}"/><circle cx="46" cy="47" r="4" fill="${K}"/><path d="M50 40h4" stroke="${BR}" stroke-width="3"/>`,
  star: `<path d="M32 8l7 15 16 2-12 11 3 16-14-8-14 8 3-16L9 25l16-2z" fill="${Y}"/><path d="M32 8l7 15 16 2-12 11 3 16-14-8z" fill="${Y2}" opacity=".45"/>
    <path d="M32 2v5" stroke="${R}" stroke-width="2"/><circle cx="32" cy="4" r="2.5" fill="none" stroke="${R}" stroke-width="1.6"/>`,
  bear: `<circle cx="20" cy="16" r="6" fill="#B57F50"/><circle cx="44" cy="16" r="6" fill="#B57F50"/><circle cx="32" cy="24" r="13" fill="#C48D5C"/>
    <ellipse cx="32" cy="46" rx="14" ry="12" fill="#C48D5C"/><ellipse cx="32" cy="28" rx="6" ry="4.5" fill="#E8C49C"/><circle cx="27" cy="22" r="1.6" fill="${K}"/><circle cx="37" cy="22" r="1.6" fill="${K}"/>
    <circle cx="32" cy="27" r="1.8" fill="${K}"/><path d="M24 36l8 4 8-4-2 6-6-3-6 3z" fill="${R}"/><ellipse cx="32" cy="48" rx="7" ry="6" fill="#E8C49C"/>`,
  camera: `<rect x="10" y="22" width="44" height="28" rx="5" fill="${BR}"/><rect x="10" y="22" width="44" height="7" rx="3" fill="#E9DFCF"/><rect x="16" y="17" width="10" height="6" rx="2" fill="${K}"/>
    <circle cx="34" cy="37" r="10" fill="${K}"/><circle cx="34" cy="37" r="6" fill="#4F5A7A"/><circle cx="31" cy="34" r="2" fill="${W}" opacity=".7"/><rect x="45" y="25" width="5" height="3" rx="1" fill="${R}"/>`,
  sled: `<path d="M8 44h40c6 0 8-4 8-8" stroke="${K}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M16 44v-6M40 44v-6" stroke="${K}" stroke-width="3"/>
    <path d="M10 30h38l-2 8H12z" fill="${R}"/><path d="M14 30h4v8h-4zM24 30h4v8h-4zM34 30h4v8h-4z" fill="${R2}"/><path d="M48 30c4-4 6-8 4-12" stroke="${Y2}" stroke-width="2" fill="none"/>`,
  pencil: `<path d="M18 50l4-14 22-22 6 6-22 22z" fill="${PU}"/><path d="M18 50l4-14 6 6z" fill="#F2D6A8"/><path d="M18 50l1.5-5 3.5 3.5z" fill="${K}"/>
    <path d="M40 18l6 6" stroke="${W}" stroke-width="2"/><path d="M50 6l2 5 5 1-4 3 1 5-4-3-5 2 2-5-3-4 5 0z" fill="${Y}"/><circle cx="30" cy="34" r="1.4" fill="${W}"/><circle cx="35" cy="28" r="1.2" fill="${W}"/>`,
  bracelet: `<ellipse cx="32" cy="34" rx="18" ry="14" fill="none" stroke="#CDBB9C" stroke-width="1.5"/>
    ${[R, Y, G, B, P, PU, O, R, Y, G, B, P].map((c, i) => { const a = (i / 12) * Math.PI * 2; return `<circle cx="${(32 + Math.cos(a) * 18).toFixed(1)}" cy="${(34 + Math.sin(a) * 14).toFixed(1)}" r="4.2" fill="${c}"/>`; }).join('')}
    <path d="M28 33l4 4 4-4c1.5-1.5 0-4-2-4-1 0-2 1-2 1s-1-1-2-1c-2 0-3.5 2.5-2 4z" fill="${R}"/>`,
};

/** 선물 그림 SVG 문자열. 바탕에 연한 동그라미를 깔아요. */
export function giftSvg(id, { bg = true } = {}) {
  const body = ART[id] || `<rect x="16" y="22" width="32" height="28" rx="3" fill="${R}"/><path d="M32 22v28M16 34h32" stroke="${Y}" stroke-width="4"/>`;
  return `<svg class="art" viewBox="0 0 64 64" aria-hidden="true">${bg ? `<circle cx="32" cy="34" r="27" fill="${CR}"/>` : ''}${body}</svg>`;
}

export const ART_IDS = Object.keys(ART);
