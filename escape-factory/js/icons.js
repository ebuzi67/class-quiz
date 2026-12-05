// 아이콘 모음 — 그림(assets)처럼 진한 남색 외곽선 + 파스텔 채우기
// 모두 48×48 칸에 같은 선 두께(3.2)와 둥근 이음새로 그려요. 색은 css/app.css의 색 변수를 써요.
// Icon("home") → <svg …> 글자.   ANIMALS: 학생이 고르는 동물 얼굴.
"use strict";

const Icon = (() => {
  const N = "var(--navy)";
  const st = `stroke="${N}" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"`;
  const P = (d, fill = "none", extra = "") => `<path d="${d}" fill="${fill}" ${st} ${extra}/>`;
  const C = (cx, cy, r, fill = "none", extra = "") => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" ${st} ${extra}/>`;
  const R = (x, y, w, h, rx, fill = "none", extra = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${st} ${extra}/>`;
  const dot = (cx, cy, r = 2.2, fill = N) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/>`;
  const arrow = "M7 18.5 H25 V9 L42 24 L25 39 V29.5 H7 Z";

  const D = {
    home: P("M7 23 L24 8.5 L41 23") + P("M11 20 V39.5 H37 V20", "var(--butter)") + R(20, 27, 8, 12.5, 2, "var(--orange)"),
    sound: P("M8 19 H15 L25 10 V38 L15 29 H8 Z", "var(--sky)") + P("M31 18 Q35 24 31 30") + P("M36 13 Q43 24 36 35"),
    hint: P("M24 6 C15 6 10 13 11 20 C12 26 17 28 17 33 H31 C31 28 36 26 37 20 C38 13 33 6 24 6 Z", "var(--butter)") + R(17.5, 33, 13, 8, 3, "var(--steel)") + P("M21 21 Q24 25 27 21"),
    star: P("M24 5.5 L29.6 17.2 L42.4 18.8 L33 27.6 L35.4 40.4 L24 34.2 L12.6 40.4 L15 27.6 L5.6 18.8 L18.4 17.2 Z", "var(--butter)"),
    solo: C(24, 20, 11, "var(--peach)") + P("M13.5 17 Q16 8 24 8.5 Q32 8 34.5 17 Q28 14 24 12 Q19 15 13.5 17 Z", "var(--orange)") + dot(20, 21) + dot(28, 21) + P("M21 25.5 Q24 28 27 25.5") + P("M10 42 Q11 33 24 33 Q37 33 38 42", "var(--sky)"),
    team: C(16, 19, 8.5, "var(--peach)") + dot(13.5, 19.5, 1.8) + dot(18.5, 19.5, 1.8) + P("M5 40 Q6 30 16 30 Q22 30 24 33", "var(--sky)") +
          C(32, 19, 8.5, "var(--peach)") + dot(29.5, 19.5, 1.8) + dot(34.5, 19.5, 1.8) + P("M24 40 Q25 30 32 30 Q42 30 43 40 Z", "var(--butter)") + P("M7.5 15 Q10 9 16 9.5 Q22 9 24.5 14.5 Q19 13.5 16 12 Q12 14 7.5 15 Z", "var(--orange)") + P("M24 14 Q27 9 32 9.5 Q38 9.5 40.5 15 Q36 12 31 13 Q27 15 24 14 Z", "var(--lavender-deep)"),
    run: P("M15 9 L39 24 L15 39 Z", "var(--butter)"),
    reset: P("M37 25 A13 13 0 1 1 31 13.5") + P("M30 6 L32 14 L24 16", "none"),
    repeat: P("M10 22 V18 A6 6 0 0 1 16 12 H34") + P("M29 6.5 L35 12 L29 17.5") + P("M38 26 V30 A6 6 0 0 1 32 36 H14") + P("M19 30.5 L13 36 L19 41.5"),
    lock: P("M15 21 V15 A9 9 0 0 1 33 15 V21") + R(9, 21, 30, 21, 5, "var(--butter)") + C(24, 30, 3, N) + P("M24 32 V36"),
    unlock: P("M15 21 V14 A9 9 0 0 1 32 10") + R(9, 21, 30, 21, 5, "var(--butter)") + C(24, 30, 3, N) + P("M24 32 V36"),
    eraser: P("M7 31 L23 14 L39 29 L28 40 H15 Z", "var(--pink)") + P("M15 23 L31 37.5") + P("M28 40 H41"),
    clear: P("M7 31 L23 14 L39 29 L28 40 H15 Z", "var(--pink)") + P("M15 23 L31 37.5") + P("M33 9 L41 17 M41 9 L33 17"),
    factory: P("M6 41 V21 L16 15 V21 L26 15 V21 L36 15 V9 H42 V41 Z", "var(--lavender)") + R(12, 29, 7, 7, 1.5, "var(--sky)") + R(24, 29, 7, 12, 1.5, "var(--butter)"),
    key: C(16, 18, 9, "var(--butter)") + C(16, 18, 3) + P("M22.5 24.5 L39 41") + P("M33 35 L37 31 M29 31 L33 27"),
    help: P("M16 41 V20 A3 3 0 0 1 22 20 V12 A3 3 0 0 1 28 12 V20 V14 A3 3 0 0 1 34 14 V28 C34 36 30 41 24 41 Z", "var(--peach)") + P("M16 26 Q11 23 10 28 L16 36"),
    back: P("M41 18.5 H23 V9 L6 24 L23 39 V29.5 H41 Z", "var(--sky)"),
    timer: C(24, 26, 15, "var(--sky)") + P("M24 26 V18 M24 26 L30 30") + P("M20 6 H28 M24 6 V11"),
    snow: P("M24 6 V42 M8.5 15 L39.5 33 M8.5 33 L39.5 15") + P("M19 9 L24 13 L29 9 M19 39 L24 35 L29 39") + C(24, 24, 4.5, "var(--sky)"),
    plus: C(24, 24, 16, "var(--mint)") + P("M24 16 V32 M16 24 H32"),
    flag: P("M11 42 V7") + P("M11 9 H38 L33 17 L38 25 H11", "var(--butter)") + P("M18 9 V25 M25 9 V25 M11 17 H33", "none", 'stroke-width="2.4"'),
    print: R(13, 6, 22, 12, 2, "#fff") + R(6, 17, 36, 16, 4, "var(--steel)") + R(13, 27, 22, 15, 2, "#fff") + P("M18 33 H30 M18 37.5 H26"),
    check: C(24, 24, 17, "var(--mint)") + P("M15 24.5 L21.5 31 L33 18"),
    close: P("M13 13 L35 35 M35 13 L13 35"),
    door: R(11, 6, 26, 36, 3, "var(--orange)") + dot(31, 25, 2.6) + P("M6 42 H42"),
    play: P("M15 9 L39 24 L15 39 Z", "var(--butter)"),
    code: R(6, 12, 36, 24, 5, "var(--butter)") + P("M14 24 H16 M22 24 H24 M30 24 H32 M38 24 H38", "none", 'stroke-width="5"'),
    map: P("M6 11 L17 7 L31 11 L42 7 V37 L31 41 L17 37 L6 41 Z", "var(--sky)") + P("M17 7 V37 M31 11 V41") + C(36, 19, 2.2, N),
    wrench: P("M30 6 A9 9 0 0 0 23 18 L8 33 A4 4 0 0 0 15 40 L30 25 A9 9 0 0 0 42 18 L35 21 L29 19 L27 13 Z", "var(--steel)"),
    grid: R(7, 7, 34, 34, 4, "#fff") + P("M18.3 7 V41 M29.7 7 V41 M7 18.3 H41 M7 29.7 H41") + `<rect x="18.3" y="18.3" width="11.4" height="11.4" fill="var(--cherry)"/><rect x="7" y="29.7" width="11.3" height="11.3" fill="var(--sky-deep)"/>` + P("M18.3 7 V41 M29.7 7 V41 M7 18.3 H41 M7 29.7 H41") + R(7, 7, 34, 34, 4),
    route: P("M10 38 V26 H24 V12 H33") + P("M29 6.5 L36 12 L29 17.5") + C(10, 38, 3.5, "var(--butter)"),
    bug: P("M24 13 C32 13 36 20 36 28 C36 36 31 41 24 41 C17 41 12 36 12 28 C12 20 16 13 24 13 Z", "var(--cherry)") + P("M24 13 V41") + C(24, 12, 5.5, N) +
         dot(18, 24, 2.6) + dot(30, 31, 2.6) + dot(18.5, 34, 2.2) + dot(30, 21, 2.2) + P("M12 24 L6 21 M12 31 L6 33 M36 24 L42 21 M36 31 L42 33 M21 8 L18 4 M27 8 L30 4"),
    gear: P("M21 5 H27 L28 10 L32 12 L36.5 9 L40.5 13 L37.5 17.5 L39.3 21.5 L43 22 V28 L39.3 28.5 L37.5 32.5 L40.5 37 L36.5 41 L32 38 L28 40 L27 43 H21 L20 40 L16 38 L11.5 41 L7.5 37 L10.5 32.5 L8.7 28.5 L5 28 V22 L8.7 21.5 L10.5 17.5 L7.5 13 L11.5 9 L16 12 L20 10 Z", "var(--steel)") + C(24, 24, 6, "#fff"),
    brush: P("M30 6 L42 18 L25 31 L17 23 Z", "var(--sky)") + P("M17 23 C10 22 8 30 9 34 C8 37 6 39 5 41 C12 42 22 41 25 31 Z", "var(--cherry)"),
    people: "", // (예비)
    sparkle: P("M24 4 L28 20 L44 24 L28 28 L24 44 L20 28 L4 24 L20 20 Z", "var(--butter)")
  };
  // 화살표 카드: 같은 모양을 돌려서 쓰고, 방향마다 색이 달라요
  const ARROW = { R: [0, "var(--arrow-r)"], D: [90, "var(--arrow-d)"], L: [180, "var(--arrow-l)"], U: [270, "var(--arrow-u)"] };
  for (const k in ARROW) D["arrow" + k] = `<g transform="rotate(${ARROW[k][0]} 24 24)">${P(arrow, ARROW[k][1])}</g>`;

  return function Icon(name, cls) {
    return `<svg class="ic ic-${name}${cls ? " " + cls : ""}" viewBox="0 0 48 48" aria-hidden="true" focusable="false">${D[name] || ""}</svg>`;
  };
})();

// 동물 얼굴 (학생이 고르는 나)
const ANIMALS = (() => {
  const N = "var(--navy)";
  const st = `stroke="${N}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
  const C = (cx, cy, r, f) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${f}" ${st}/>`;
  const E = (cx, cy, rx, ry, f) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${f}" ${st}/>`;
  const P = (d, f = "none") => `<path d="${d}" fill="${f}" ${st}/>`;
  const eyes = (y = 25, dx = 6.5) => `<circle cx="${24 - dx}" cy="${y}" r="2.4" fill="${N}"/><circle cx="${24 + dx}" cy="${y}" r="2.4" fill="${N}"/>`;
  const smile = (y = 31) => P(`M20.5 ${y} Q24 ${y + 3.5} 27.5 ${y}`);
  const nose = (y = 28.5) => `<ellipse cx="24" cy="${y}" rx="2.6" ry="1.9" fill="${N}"/>`;
  const list = [
    { id: "dog", n: "강아지", f: P("M10 15 Q5 22 9 31 Q14 30 15 22 Z", "#c98e5a") + P("M38 15 Q43 22 39 31 Q34 30 33 22 Z", "#c98e5a") + C(24, 26, 14, "#f2cf9f") + eyes(24) + nose(29) + smile(32) },
    { id: "cat", n: "고양이", f: P("M11 21 L12 7 L22 14 Z", "#b9c0d8") + P("M37 21 L36 7 L26 14 Z", "#b9c0d8") + C(24, 26, 14, "#d9def0") + eyes(25) + `<path d="M22 29 L26 29 L24 31 Z" fill="var(--pink)" ${st}/>` + P("M10 29 H16 M10 33 L16 31.5 M38 29 H32 M38 33 L32 31.5") },
    { id: "rabbit", n: "토끼", f: E(17.5, 12, 4.5, 10, "#fff") + E(30.5, 12, 4.5, 10, "#fff") + C(24, 28, 13, "#fff") + eyes(27) + `<path d="M22 31 L26 31 L24 33 Z" fill="var(--pink)" ${st}/>` + `<circle cx="15.5" cy="32" r="2.6" fill="var(--pink)"/><circle cx="32.5" cy="32" r="2.6" fill="var(--pink)"/>` },
    { id: "bear", n: "곰", f: C(12.5, 14, 5.5, "#a8714a") + C(35.5, 14, 5.5, "#a8714a") + C(24, 26, 14, "#a8714a") + E(24, 31, 7, 5.5, "#e8c69d") + eyes(23) + nose(29.5) },
    { id: "panda", n: "판다", f: C(12.5, 14, 5.5, N) + C(35.5, 14, 5.5, N) + C(24, 26, 14, "#fff") + `<ellipse cx="17.5" cy="25" rx="4.2" ry="5" fill="${N}" transform="rotate(-25 17.5 25)"/><ellipse cx="30.5" cy="25" rx="4.2" ry="5" fill="${N}" transform="rotate(25 30.5 25)"/>` + `<circle cx="18" cy="24.5" r="1.4" fill="#fff"/><circle cx="30" cy="24.5" r="1.4" fill="#fff"/>` + nose(31) },
    { id: "fox", n: "여우", f: P("M10 20 L11 6 L21 13 Z", "var(--orange)") + P("M38 20 L37 6 L27 13 Z", "var(--orange)") + P("M10 20 Q10 12 24 12 Q38 12 38 20 Q38 34 24 40 Q10 34 10 20 Z", "var(--orange)") + P("M12 25 Q18 25 24 33 Q30 25 36 25 Q34 35 24 40 Q14 35 12 25 Z", "#fff") + eyes(22) + nose(34) },
    { id: "tiger", n: "호랑이", f: C(13, 14, 5, "#f6b04a") + C(35, 14, 5, "#f6b04a") + C(24, 26, 14, "#f6b04a") + P("M24 12 V17 M19 13 L20 17 M29 13 L28 17 M10.5 25 H15 M37.5 25 H33 M11 30 H15 M37 30 H33") + E(24, 31, 6.5, 5, "#fff") + eyes(23) + nose(29.5) },
    { id: "frog", n: "개구리", f: C(16, 14, 6.5, "var(--mint)") + C(32, 14, 6.5, "var(--mint)") + E(24, 28, 16, 12, "var(--mint)") + `<circle cx="16" cy="14" r="2.6" fill="${N}"/><circle cx="32" cy="14" r="2.6" fill="${N}"/>` + P("M15 29 Q24 37 33 29") + `<circle cx="13" cy="25" r="2.2" fill="var(--pink)"/><circle cx="35" cy="25" r="2.2" fill="var(--pink)"/>` },
    { id: "monkey", n: "원숭이", f: C(10, 26, 5.5, "#e8c69d") + C(38, 26, 5.5, "#e8c69d") + C(24, 25, 14, "#9a6a45") + P("M15 27 Q15 18 20.5 19.5 Q24 21 27.5 19.5 Q33 18 33 27 Q33 37 24 37 Q15 37 15 27 Z", "#e8c69d") + eyes(25, 4.5) + smile(31) },
    { id: "penguin", n: "펭귄", f: C(24, 25, 15, "#4b5c9e") + P("M14 26 Q14 15 20 16 Q24 17 24 20 Q24 17 28 16 Q34 15 34 26 Q34 37 24 37 Q14 37 14 26 Z", "#fff") + eyes(23, 4.5) + `<path d="M21 27.5 L27 27.5 L24 31.5 Z" fill="var(--butter)" ${st}/>` }
  ];
  list.forEach((a) => { a.svg = `<svg class="ani" viewBox="0 0 48 48" aria-hidden="true">${a.f}</svg>`; });
  const byId = {};
  list.forEach((a) => (byId[a.id] = a));
  return { list, get: (id) => byId[id] || list[0], svg: (id) => (byId[id] || list[0]).svg, name: (id) => (byId[id] || list[0]).n };
})();
