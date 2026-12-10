// 그림 불러오기
// assets/ 폴더의 그림(webp)을 먼저 써 보고, 없으면 여기서 코드로 그린 대체 그림을 보여 줘요.
// 그림 파일을 넣기만 하면 다음에 열 때부터 바로 그 그림이 보여요.
"use strict";

const Art = (() => {
  const W = 1536, H = 1024;
  const svg = (vb, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">${body}</svg>`;

  // ── 코비 로봇 (투명 배경) ──
  const kobi = svg("0 0 200 240", `
    <line x1="100" y1="34" x2="100" y2="12" stroke="#264653" stroke-width="7" stroke-linecap="round"/>
    <circle cx="100" cy="12" r="11" fill="#ff5d5d" stroke="#264653" stroke-width="5"/>
    <rect x="30" y="32" width="140" height="104" rx="34" fill="#7fd6c9" stroke="#264653" stroke-width="7"/>
    <rect x="48" y="52" width="104" height="62" rx="24" fill="#264653"/>
    <circle cx="78" cy="82" r="14" fill="#fff"/><circle cx="122" cy="82" r="14" fill="#fff"/>
    <circle cx="81" cy="85" r="7" fill="#264653"/><circle cx="125" cy="85" r="7" fill="#264653"/>
    <circle cx="76" cy="78" r="3" fill="#fff"/><circle cx="120" cy="78" r="3" fill="#fff"/>
    <path d="M86 102 Q100 112 114 102" stroke="#ffd23f" stroke-width="6" fill="none" stroke-linecap="round"/>
    <circle cx="40" cy="96" r="8" fill="#ff9fb2"/><circle cx="160" cy="96" r="8" fill="#ff9fb2"/>
    <rect x="58" y="138" width="84" height="66" rx="18" fill="#f4a261" stroke="#264653" stroke-width="7"/>
    <path d="M100 182 l-14 -13 a9 9 0 0 1 14 -10 a9 9 0 0 1 14 10 z" fill="#ff5d5d" stroke="#264653" stroke-width="3"/>
    <path d="M58 156 Q30 160 28 182" stroke="#264653" stroke-width="9" fill="none" stroke-linecap="round"/>
    <path d="M142 156 Q170 160 172 182" stroke="#264653" stroke-width="9" fill="none" stroke-linecap="round"/>
    <circle cx="28" cy="186" r="9" fill="#7fd6c9" stroke="#264653" stroke-width="5"/>
    <circle cx="172" cy="186" r="9" fill="#7fd6c9" stroke="#264653" stroke-width="5"/>
    <rect x="62" y="206" width="76" height="16" rx="8" fill="#264653"/>
    <circle cx="74" cy="224" r="13" fill="#555" stroke="#264653" stroke-width="5"/>
    <circle cx="126" cy="224" r="13" fill="#555" stroke="#264653" stroke-width="5"/>`);

  // ── 열쇠 조각 ──
  const key = svg("0 0 200 200", `
    <circle cx="66" cy="70" r="46" fill="#ffd23f" stroke="#7a4b00" stroke-width="9"/>
    <circle cx="66" cy="70" r="18" fill="#fff7d6" stroke="#7a4b00" stroke-width="7"/>
    <path d="M96 100 L170 174" stroke="#7a4b00" stroke-width="30" stroke-linecap="round"/>
    <path d="M96 100 L170 174" stroke="#ffd23f" stroke-width="15" stroke-linecap="round"/>
    <path d="M140 144 l18 -18 M156 160 l14 -14" stroke="#7a4b00" stroke-width="12" stroke-linecap="round"/>
    <circle cx="48" cy="50" r="8" fill="#fff" opacity=".8"/>`);

  // ── 도전 열쇠 조각(하늘색 수정) ──
  const key2 = key.replace(/#ffd23f/g, "#a7d6fa").replace(/#7a4b00/g, "#2d3a6e").replace(/#fff7d6/g, "#e9e3ff");

  // ── 2층 비밀 금고 (가운데 아래 둥근 금고 문, 네 귀퉁이에 기계) ──
  function vault() {
    const corner = (x, y, c) => `<rect x="${x}" y="${y}" width="300" height="190" rx="30" fill="${c}" stroke="#2d3a6e" stroke-width="10"/>`;
    return svg(`0 0 ${W} ${H}`, `
      <rect width="${W}" height="${H}" fill="#d9cff5"/>
      <g stroke="#c4b8ec" stroke-width="6">${[1, 2, 3, 4, 5, 6, 7].map((i) => `<line x1="${i * 192}" y1="0" x2="${i * 192}" y2="${H}"/>`).join("")}${[1, 2, 3, 4].map((i) => `<line x1="0" y1="${i * 205}" x2="${W}" y2="${i * 205}"/>`).join("")}</g>
      <rect x="430" y="40" width="680" height="150" rx="20" fill="#ffd95a" stroke="#2d3a6e" stroke-width="10"/>
      ${corner(60, 160, "#a7d6fa")}${corner(1170, 130, "#a7d6fa")}${corner(40, 560, "#ffd95a")}${corner(1190, 540, "#ffb3cf")}
      <circle cx="${W * 0.52}" cy="${H * 0.8}" r="200" fill="#b3bce2" stroke="#2d3a6e" stroke-width="14"/>
      <circle cx="${W * 0.52}" cy="${H * 0.8}" r="150" fill="#a7d6fa" stroke="#2d3a6e" stroke-width="10"/>
      ${[0, 1, 2, 3].map((i) => `<circle cx="${W * 0.52 - 105 + i * 70}" cy="${H * 0.82}" r="24" fill="#2d3a6e"/>`).join("")}`);
  }

  // 톱니바퀴
  function gear(cx, cy, r, fill, teeth = 8) {
    let d = "";
    for (let i = 0; i < teeth; i++) {
      const a = (i / teeth) * Math.PI * 2;
      d += `<rect x="${cx - r * 0.22}" y="${cy - r * 1.28}" width="${r * 0.44}" height="${r * 0.5}" rx="${r * 0.08}" fill="${fill}" transform="rotate(${(a * 180) / Math.PI} ${cx} ${cy})"/>`;
    }
    return d + `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/><circle cx="${cx}" cy="${cy}" r="${r * 0.38}" fill="#264653" opacity=".55"/>`;
  }

  // ── 공장 전체 ──
  function factory() {
    return svg(`0 0 ${W} ${H}`, `
      <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9ad6f0"/><stop offset="1" stop-color="#fff1c9"/></linearGradient></defs>
      <rect width="${W}" height="${H}" fill="url(#sky)"/>
      <circle cx="1350" cy="120" r="70" fill="#ffe28a"/>
      <g fill="#fff" opacity=".9"><ellipse cx="220" cy="120" rx="110" ry="36"/><ellipse cx="300" cy="100" rx="70" ry="40"/><ellipse cx="1050" cy="90" rx="100" ry="30"/></g>
      <rect x="120" y="120" width="70" height="230" fill="#7b8794" stroke="#264653" stroke-width="10"/>
      <rect x="1340" y="160" width="70" height="200" fill="#7b8794" stroke="#264653" stroke-width="10"/>
      <g fill="#e6e9ee" opacity=".85"><circle cx="160" cy="90" r="40"/><circle cx="200" cy="50" r="30"/><circle cx="1380" cy="130" r="34"/></g>
      <path d="M60 360 L260 250 L260 360 L460 250 L460 360 L660 250 L660 360 L876 250 L876 360 L1076 250 L1076 360 L1276 250 L1276 360 L1476 250 L1476 360 Z" fill="#f4a261" stroke="#264653" stroke-width="12" stroke-linejoin="round"/>
      <rect x="60" y="360" width="1416" height="470" fill="#ffe9b8" stroke="#264653" stroke-width="12"/>
      <rect x="60" y="360" width="1416" height="60" fill="#e9c46a" stroke="#264653" stroke-width="12"/>
      <rect x="638" y="250" width="260" height="300" rx="30" fill="#8d99ae" stroke="#264653" stroke-width="12"/>
      <rect x="668" y="290" width="200" height="240" rx="100" fill="#2b2d42"/>
      <rect x="690" y="330" width="156" height="200" rx="78" fill="#4a4e69"/>
      <circle cx="768" cy="430" r="40" fill="#ffd23f" stroke="#264653" stroke-width="8"/>
      <rect x="758" y="440" width="20" height="40" rx="6" fill="#264653"/>
      ${gear(330, 470, 50, "#7fb3d5")}${gear(1210, 470, 50, "#7fb3d5")}${gear(1100, 460, 32, "#a3c4bc", 7)}${gear(440, 460, 32, "#a3c4bc", 7)}
      <rect x="110" y="540" width="1316" height="270" rx="20" fill="#f6d79a" opacity=".6"/>
      <rect x="0" y="830" width="${W}" height="${H - 830}" fill="#a8d672"/>
      <rect x="0" y="830" width="${W}" height="24" fill="#7fb35a"/>
      <path d="M738 830 L798 830 L860 1024 L676 1024 Z" fill="#e0c9a6"/>`);
  }

  // ── 자물쇠 방 배경 ──
  function room(kind) {
    const T = {
      "room-order": { wall: "#ffd9c7", floor: "#f4a98f", accent: "#e76f51" },
      "room-pixel": { wall: "#cdeee8", floor: "#8fd1c4", accent: "#2a9d8f" },
      "room-loop": { wall: "#e7dcfa", floor: "#c0a6ee", accent: "#8e5bd1" },
      "room-bug": { wall: "#fff0bf", floor: "#f2cf6b", accent: "#e9a400" }
    }[kind];
    let deco = "";
    if (kind === "room-order") {
      deco = [270, 0, 90, 180, 0, 270].map((r, i) => `<path transform="translate(${150 + i * 230} ${170 + (i % 2) * 120}) rotate(${r}) scale(2.4)" d="M-17 -5.5 H1 V-15 L18 0 L1 15 V5.5 H-17 Z" fill="${T.accent}" opacity=".35"/>`).join("");
      deco += `<rect x="0" y="760" width="${W}" height="60" fill="#264653" opacity=".25"/>` + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<rect x="${i * 200 + 30}" y="700" width="120" height="70" rx="10" fill="#c98b5e" stroke="#264653" stroke-width="6"/>`).join("");
    } else if (kind === "room-pixel") {
      const cols = ["#e63946", "#ffd23f", "#3a86ff", "#43aa5b", "#ff8fc7"];
      for (let y = 0; y < 5; y++) for (let x = 0; x < 30; x++) if ((x * 7 + y * 3) % 5 < 2) deco += `<rect x="${x * 52}" y="${80 + y * 52}" width="46" height="46" rx="6" fill="${cols[(x + y) % 5]}" opacity=".35"/>`;
      deco += `<rect x="1180" y="420" width="260" height="300" rx="20" fill="#fff" stroke="#264653" stroke-width="10"/>` + [0, 1, 2].map((i) => `<rect x="${1215 + i * 70}" y="760" width="40" height="70" rx="8" fill="${cols[i]}" stroke="#264653" stroke-width="5"/>`).join("");
    } else if (kind === "room-loop") {
      deco = [0, 1, 2, 3, 4, 5, 6].map((i) => `<circle cx="${130 + i * 210}" cy="210" r="56" fill="none" stroke="${T.accent}" stroke-width="22" opacity=".3"/>`).join("");
      deco += `<rect x="0" y="690" width="${W}" height="90" fill="#4a4e69"/>` + [0, 1, 2, 3, 4, 5, 6].map((i) => `<circle cx="${180 + i * 196}" cy="735" r="34" fill="${["#e63946", "#3a86ff", "#ffd23f"][i % 3]}" stroke="#264653" stroke-width="6"/>`).join("");
    } else {
      deco = [[200, 220], [520, 160], [980, 240], [1320, 170]].map(([x, y]) => `
        <g transform="translate(${x} ${y})" opacity=".4"><ellipse cx="0" cy="0" rx="46" ry="56" fill="#e63946"/><line x1="0" y1="-56" x2="0" y2="56" stroke="#264653" stroke-width="8"/>
        <circle cx="-18" cy="-14" r="10" fill="#264653"/><circle cx="18" cy="18" r="10" fill="#264653"/>
        <path d="M-46 -20 l-30 -16 M46 -20 l30 -16 M-46 20 l-30 16 M46 20 l30 16" stroke="#264653" stroke-width="7"/></g>`).join("");
      deco += gear(1280, 640, 90, "#bfc7cf") + gear(1120, 720, 56, "#d5dbe1", 7);
    }
    return svg(`0 0 ${W} ${H}`, `
      <rect width="${W}" height="${H}" fill="${T.wall}"/>
      <rect y="${H * 0.78}" width="${W}" height="${H * 0.22}" fill="${T.floor}"/>
      <rect y="${H * 0.78}" width="${W}" height="14" fill="#264653" opacity=".25"/>
      <rect y="0" width="${W}" height="40" fill="${T.accent}" opacity=".5"/>${deco}`);
  }

  const MAKERS = {
    kobi: () => kobi, key: () => key, key2: () => key2, factory, vault,
    "room-order": () => room("room-order"), "room-pixel": () => room("room-pixel"),
    "room-loop": () => room("room-loop"), "room-bug": () => room("room-bug")
  };
  const fallbackCache = {};
  function fallback(name) {
    if (!fallbackCache[name]) fallbackCache[name] = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(MAKERS[name]());
    return fallbackCache[name];
  }

  // 진짜 그림이 있는지 한 번만 알아보고 기억해요
  const real = {};
  function check(name) {
    if (!real[name]) real[name] = new Promise((done) => {
      const im = new Image();
      im.onload = () => done("assets/" + name + ".webp");
      im.onerror = () => done(fallback(name));
      im.src = "assets/" + name + ".webp";
    });
    return real[name];
  }

  // <img> 만들기: 처음엔 대체 그림을 보여 주고, 진짜 그림이 있으면 바꿔 끼워요
  function img(name, cls) {
    const el = document.createElement("img");
    el.alt = ""; el.draggable = false;
    if (cls) el.className = cls;
    el.src = fallback(name);
    check(name).then((src) => { el.src = src; });
    return el;
  }
  // 배경 그림
  function bg(el, name) {
    el.style.backgroundImage = `url("${fallback(name)}")`;
    check(name).then((src) => { el.style.backgroundImage = `url("${src}")`; });
  }
  function preload() { return Promise.all(Object.keys(MAKERS).map(check)); }

  return { img, bg, preload, fallback };
})();
