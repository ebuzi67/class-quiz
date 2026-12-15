// 화면 그림 한 벌(이모지 대신 SVG). 버튼·말풍선·배지에 같이 써요.
const S = 'stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"';
export const ICONS = {
  snowflake: `<svg viewBox="0 0 48 48"><g ${S} fill="none">
    <path d="M24 4v40M6.7 14l34.6 20M6.7 34l34.6-20"/>
    <path d="M18 7l6 5 6-5M18 41l6-5 6 5M5 21l8 2-3 7M43 27l-8-2 3-7M5 27l8-2-3-7M43 21l-8 2 3 7"/></g></svg>`,
  snowball: `<svg viewBox="0 0 48 48"><g ${S}>
    <circle cx="24" cy="26" r="15" fill="#fff"/>
    <path d="M16 22a9 9 0 0 1 9-6" fill="none"/>
    <path d="M6 44h36" fill="none"/></g></svg>`,
  pushing: `<svg viewBox="0 0 48 48"><g ${S}>
    <circle cx="28" cy="25" r="14" fill="#fff"/>
    <path d="M4 18h7M2 26h8M4 34h7" fill="none"/>
    <path d="M22 18a8 8 0 0 1 8-3" fill="none"/></g></svg>`,
  snowman: `<svg viewBox="0 0 48 48"><g ${S}>
    <circle cx="24" cy="34" r="10" fill="#fff"/>
    <circle cx="24" cy="17" r="7" fill="#fff"/>
    <path d="M16 11h16M19 11a5 5 0 0 1 10 0" fill="currentColor"/>
    <path d="M24 1v4M21 3l3-3 3 3" fill="none"/></g></svg>`,
  brick: `<svg viewBox="0 0 48 48"><g ${S}>
    <rect x="6" y="14" width="36" height="22" rx="5" fill="#fff"/>
    <path d="M6 25h36M20 14v11M30 25v11" fill="none"/></g></svg>`,
  igloo: `<svg viewBox="0 0 48 48"><g ${S}>
    <path d="M4 40a20 20 0 0 1 40 0z" fill="#fff"/>
    <path d="M18 40v-6a6 6 0 0 1 12 0v6" fill="currentColor"/>
    <path d="M8 30h32M13 21h22" fill="none"/></g></svg>`,
  throw: `<svg viewBox="0 0 48 48"><g ${S}>
    <circle cx="34" cy="14" r="8" fill="#fff"/>
    <path d="M6 42c6-14 14-22 22-26" fill="none" stroke-dasharray="3 6"/></g></svg>`,
  pencil: `<svg viewBox="0 0 48 48"><g ${S}>
    <path d="M10 38l4-12 20-20 8 8-20 20z" fill="#fff"/>
    <path d="M14 26l8 8M30 10l8 8" fill="none"/>
    <path d="M4 44c8 0 12-3 20-3" fill="none"/></g></svg>`,
  // 감정 말풍선
  wave: `<svg viewBox="0 0 48 48"><g ${S}>
    <path d="M14 26V12a3 3 0 0 1 6 0v10M20 22V8a3 3 0 0 1 6 0v14M26 22V10a3 3 0 0 1 6 0v14M32 24v-8a3 3 0 0 1 6 0v14c0 8-6 14-14 14-6 0-9-3-12-8l-5-8a3 3 0 0 1 5-3l2 3" fill="#FFD9B0"/>
    <path d="M6 12a10 10 0 0 1 4-6M40 6a10 10 0 0 1 4 6" fill="none"/></g></svg>`,
  smile: `<svg viewBox="0 0 48 48"><g ${S}>
    <circle cx="24" cy="24" r="19" fill="#FFC93C"/>
    <path d="M16 20v1M32 20v1" fill="none" stroke-width="5"/>
    <path d="M14 28c4 7 16 7 20 0" fill="none"/></g></svg>`,
  thumb: `<svg viewBox="0 0 48 48"><g ${S}>
    <path d="M14 22h-6v20h6zM14 22l8-14c3 0 5 2 4 6l-2 6h12a4 4 0 0 1 4 5l-3 13a4 4 0 0 1-4 4H14" fill="#FFD9B0"/></g></svg>`,
  flake: `<svg viewBox="0 0 48 48" color="#3D8BFD"><g ${S} fill="none">
    <path d="M24 4v40M6.7 14l34.6 20M6.7 34l34.6-20"/>
    <path d="M18 7l6 5 6-5M18 41l6-5 6 5M5 21l8 2-3 7M43 27l-8-2 3-7M5 27l8-2-3-7M43 21l-8 2 3 7"/></g></svg>`,
  face: `<svg viewBox="0 0 48 48"><g ${S}>
    <circle cx="24" cy="24" r="19" fill="#fff"/>
    <path d="M17 20v1M31 20v1" fill="none" stroke-width="5"/>
    <path d="M15 28c4 6 14 6 18 0" fill="none"/></g></svg>`,
  board: `<svg viewBox="0 0 48 48"><g ${S}>
    <rect x="5" y="8" width="38" height="26" rx="3" fill="#7FB89A"/>
    <path d="M12 16h14M12 23h9M17 34l-4 8M31 34l4 8"/><path d="M34 14l4 4" /></g></svg>`,
  menu: `<svg viewBox="0 0 48 48"><g ${S} fill="none"><path d="M10 14h28M10 24h28M10 34h28"/></g></svg>`,
  dice: `<svg viewBox="0 0 48 48"><g ${S}>
    <rect x="7" y="7" width="34" height="34" rx="8" fill="#fff"/>
    <circle cx="16" cy="16" r="2" fill="currentColor"/><circle cx="32" cy="16" r="2" fill="currentColor"/>
    <circle cx="24" cy="24" r="2" fill="currentColor"/><circle cx="16" cy="32" r="2" fill="currentColor"/>
    <circle cx="32" cy="32" r="2" fill="currentColor"/></g></svg>`,
  star: `<svg viewBox="0 0 48 48"><g ${S}><path d="M24 5l6 12 13 2-9 9 2 13-12-6-12 6 2-13-9-9 13-2z" fill="#FFC93C"/></g></svg>`,
  pompom: `<svg viewBox="0 0 48 48"><g ${S}><circle cx="24" cy="24" r="14" fill="#fff"/></g></svg>`,
  leaf: `<svg viewBox="0 0 48 48"><g ${S}><path d="M10 38C10 18 22 8 40 8c0 20-10 30-30 30zM10 38l18-18" fill="#5CC98A"/></g></svg>`,
  timer: `<svg viewBox="0 0 48 48"><g ${S}><circle cx="24" cy="27" r="16" fill="#fff"/><path d="M24 27V18M19 4h10" fill="none"/></g></svg>`,
  play: `<svg viewBox="0 0 48 48"><g ${S}><circle cx="24" cy="24" r="19" fill="#fff"/><path d="M19 15l14 9-14 9z" fill="currentColor"/></g></svg>`,
  friends: `<svg viewBox="0 0 48 48"><g ${S}>
    <circle cx="16" cy="18" r="7" fill="#fff"/><circle cx="32" cy="18" r="7" fill="#fff"/>
    <path d="M4 40c0-8 6-12 12-12s12 4 12 12M20 40c0-8 6-12 12-12s12 4 12 12" fill="#fff"/></g></svg>`,
  home: `<svg viewBox="0 0 48 48"><g ${S}><path d="M6 22L24 7l18 15M11 18v22h26V18" fill="#fff"/><path d="M20 40V28h8v12" fill="none"/></g></svg>`,
  stop: `<svg viewBox="0 0 48 48"><g ${S}><rect x="9" y="9" width="30" height="30" rx="6" fill="#fff"/><path d="M19 19v10M29 19v10" fill="none"/></g></svg>`,
  hand: `<svg viewBox="0 0 48 48"><g ${S}><rect x="6" y="12" width="36" height="26" rx="8" fill="#fff"/><path d="M14 25h20" fill="none"/></g></svg>`,
  sound: `<svg viewBox="0 0 48 48"><g ${S}><path d="M8 19h8l10-8v26l-10-8H8z" fill="#fff"/><path d="M32 18a8 8 0 0 1 0 12M36 13a14 14 0 0 1 0 22" fill="none"/></g></svg>`,
  mute: `<svg viewBox="0 0 48 48"><g ${S}><path d="M8 19h8l10-8v26l-10-8H8z" fill="#fff"/><path d="M33 19l9 10M42 19l-9 10" fill="none"/></g></svg>`,
  feather: `<svg viewBox="0 0 48 48"><g ${S}><path d="M38 8C22 8 12 20 12 36l6-6c10 0 20-8 20-22z" fill="#fff"/><path d="M8 40l14-14M18 30h9M24 22h8" fill="none"/></g></svg>`,
  medal: `<svg viewBox="0 0 48 48"><g ${S}><path d="M16 4l8 14 8-14" fill="none"/><circle cx="24" cy="30" r="13" fill="#FFC93C"/><path d="M24 23l2 5h5l-4 3 2 5-5-3-5 3 2-5-4-3h5z" fill="#fff"/></g></svg>`,
  // 가방·눈사람 꾸미기 소품
  bag: `<svg viewBox="0 0 48 48"><g ${S}>
    <path d="M17 15v-3a7 7 0 0 1 14 0v3" fill="none"/>
    <rect x="8" y="15" width="32" height="27" rx="8" fill="#E2B77E"/>
    <path d="M8 26h32" fill="none"/><rect x="20" y="23" width="8" height="7" rx="2" fill="#F2C14E"/></g></svg>`,
  carrot: `<svg viewBox="0 0 48 48"><g ${S}>
    <path d="M36 12L8 40l6-16 14-14z" fill="#FF9A3C"/>
    <path d="M34 14l8-8M36 12l9 1M34 14l-1-9" fill="none" stroke="#2F7D5B"/>
    <path d="M17 27l4 4M22 22l3 3" fill="none"/></g></svg>`,
  arms: `<svg viewBox="0 0 48 48"><g ${S} fill="none" stroke="#7A5638">
    <path d="M6 40L40 8M26 22l10 2M18 30l-2-9M34 14l6-1"/></g></svg>`,
  scarf: `<svg viewBox="0 0 48 48"><g ${S}>
    <path d="M6 16c10 6 26 6 36 0v10c-10 6-26 6-36 0z" fill="#D94B4B"/>
    <path d="M30 26v16h8V24" fill="#D94B4B"/><path d="M30 37h8" fill="none"/></g></svg>`,
  knit: `<svg viewBox="0 0 48 48"><g ${S}>
    <path d="M9 34a15 15 0 0 1 30 0z" fill="#3D8BFD"/>
    <rect x="7" y="32" width="34" height="8" rx="4" fill="#fff"/>
    <circle cx="24" cy="13" r="5" fill="#fff"/></g></svg>`,
  can: `<svg viewBox="0 0 48 48"><g ${S}>
    <path d="M12 14h24l-3 24H15z" fill="#D94B4B"/>
    <ellipse cx="24" cy="14" rx="12" ry="4" fill="#F2A0A0"/>
    <path d="M14 24h20" fill="none"/></g></svg>`,
  buttons: `<svg viewBox="0 0 48 48"><g ${S}>
    <circle cx="24" cy="10" r="5" fill="#283655"/><circle cx="24" cy="24" r="5" fill="#283655"/><circle cx="24" cy="38" r="5" fill="#283655"/></g></svg>`,
  takeOut: `<svg viewBox="0 0 48 48"><g ${S}>
    <circle cx="24" cy="34" r="9" fill="#fff"/>
    <path d="M24 20V4M16 11l8-8 8 8" fill="none"/></g></svg>`,
  eraser: `<svg viewBox="0 0 48 48"><g ${S}>
    <path d="M28 8l14 14-18 18H14L6 32z" fill="#FF7EB6"/>
    <path d="M17 19l14 14M14 40h28" fill="none"/></g></svg>`,
  undo: `<svg viewBox="0 0 48 48"><g ${S} fill="none">
    <path d="M14 10L6 18l8 8"/><path d="M6 18h22a12 12 0 0 1 0 24H16"/></g></svg>`,
  trash: `<svg viewBox="0 0 48 48"><g ${S}>
    <path d="M10 14h28l-3 28H13z" fill="#fff"/><path d="M6 14h36M18 14V7h12v7M20 22v13M28 22v13" fill="none"/></g></svg>`,
};
