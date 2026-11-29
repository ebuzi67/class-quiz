// 역사 탐험대 그림 모음
// 모든 그림은 이 파일에서 SVG로 직접 그렸어요. (외부 사진 없음)
// ART.items[id]() → 유물 그림, ART.person(look) → 사람 그림, ART.scene(art, color) → 이야기 장면
(function () {
  "use strict";
  const K = "#3d332b"; // 선 색
  const svg = (body, vb = "0 0 200 160") =>
    `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;
  const range = (n) => Array.from({ length: n }, (_, i) => i);
  const shadow = (cx = 100, w = 70, y = 148) => `<ellipse cx="${cx}" cy="${y}" rx="${w}" ry="7" fill="#000" opacity=".08"/>`;

  const items = {
    // ───── 1. 선사
    handaxe: () => svg(`${shadow(100, 50)}
      <path d="M100 16 C128 36 150 86 142 118 C134 144 66 144 58 118 C50 86 72 36 100 16Z" fill="#a39a8c" stroke="${K}" stroke-width="3"/>
      <path d="M100 16 L92 60 L70 74 M100 16 L112 58 L134 78 M92 60 L112 58 L108 96 L80 104 M108 96 L130 108 M70 74 L80 104 L66 120" fill="none" stroke="#6f675c" stroke-width="2.5"/>
      <path d="M78 122 C90 132 112 132 124 122" fill="none" stroke="#c7bfb2" stroke-width="5" opacity=".7"/>`),
    combpot: () => {
      let marks = "";
      range(5).forEach((r) => {
        const y = 42 + r * 18, half = 44 - r * 8;
        range(9).forEach((c) => {
          const x = 100 - half + (c * half * 2) / 8;
          if (x > 100 - half + 4 && x < 100 + half - 4) marks += `<path d="M${x - 4} ${y} l8 9" stroke="#6e4528" stroke-width="2.5"/>`;
        });
      });
      return svg(`${shadow(100, 40)}
        <path d="M52 30 L148 30 C150 74 128 122 100 150 C72 122 50 74 52 30Z" fill="#b8865c" stroke="${K}" stroke-width="3"/>
        <path d="M52 30 L148 30" stroke="${K}" stroke-width="5"/>${marks}`);
    },
    grinder: () => svg(`${shadow(100, 80, 140)}
      <path d="M20 112 C40 96 160 96 180 112 L176 128 C150 140 50 140 24 128Z" fill="#9d9486" stroke="${K}" stroke-width="3"/>
      <path d="M40 110 C70 120 130 120 160 110" fill="none" stroke="#7b7266" stroke-width="3"/>
      <rect x="56" y="80" width="88" height="26" rx="13" fill="#b4ab9d" stroke="${K}" stroke-width="3"/>
      <g fill="#e2c46a" stroke="#9a7a2a" stroke-width="1.5"><circle cx="40" cy="116" r="4"/><circle cx="160" cy="116" r="4"/><circle cx="150" cy="120" r="3.5"/><circle cx="50" cy="121" r="3.5"/></g>`),
    spindle: () => svg(`${shadow(100, 46)}
      <path d="M100 6 L100 152" stroke="#8a6440" stroke-width="7"/>
      <ellipse cx="100" cy="112" rx="44" ry="16" fill="#9a8f80" stroke="${K}" stroke-width="3"/>
      <ellipse cx="100" cy="108" rx="44" ry="16" fill="#b2a797" stroke="${K}" stroke-width="3"/>
      <ellipse cx="100" cy="108" rx="7" ry="3" fill="#5a5048"/>
      <path d="M100 30 C120 26 140 40 150 30 C160 22 170 26 178 18" fill="none" stroke="#d9c7a0" stroke-width="4"/>
      <path d="M96 30 C96 50 104 54 100 70" fill="none" stroke="#e8dcc0" stroke-width="10" opacity=".9"/>`),
    pithouse: () => svg(`${shadow(100, 86, 146)}
      <path d="M100 18 L178 132 L22 132Z" fill="#c9a96a" stroke="${K}" stroke-width="3"/>
      ${range(8).map((i) => `<path d="M100 18 L${34 + i * 19} 132" stroke="#a88a4e" stroke-width="2"/>`).join("")}
      <path d="M82 132 L100 92 L118 132Z" fill="#4e3a2a" stroke="${K}" stroke-width="3"/>
      <path d="M100 18 C96 8 106 4 102 -4" fill="none" stroke="#bbb" stroke-width="4" opacity=".7"/>
      <path d="M14 136 L186 136" stroke="#7a6a4a" stroke-width="4"/>`),
    makjip: () => svg(`${shadow(100, 80, 146)}
      <path d="M40 140 L100 30 L160 140" fill="none" stroke="#7a5a3a" stroke-width="6"/>
      <path d="M100 30 L92 140 M100 30 L120 140" stroke="#7a5a3a" stroke-width="4"/>
      <path d="M52 132 L100 42 L150 132Z" fill="#b38b62" stroke="${K}" stroke-width="3" opacity=".95"/>
      <path d="M70 120 C90 100 110 100 130 120" fill="none" stroke="#8e6a46" stroke-width="3"/>
      <path d="M86 140 L100 100 L114 140Z" fill="#4e3a2a"/>
      <g><path d="M150 140 l10 -18 l10 18Z" fill="#e8823a"/><path d="M155 140 l5 -10 l5 10Z" fill="#ffd25a"/></g>`),

    // ───── 2. 고조선·청동기
    dolmen: () => svg(`${shadow(100, 90, 148)}
      <path d="M8 148 L192 148" stroke="#7d9a62" stroke-width="6"/>
      <path d="M48 70 L60 146 L82 146 L76 70Z" fill="#9b9488" stroke="${K}" stroke-width="3"/>
      <path d="M124 70 L118 146 L140 146 L152 70Z" fill="#9b9488" stroke="${K}" stroke-width="3"/>
      <path d="M14 66 C30 40 170 34 188 60 C192 72 180 80 160 80 L36 82 C18 82 10 76 14 66Z" fill="#aaa397" stroke="${K}" stroke-width="3"/>
      <path d="M40 58 C80 50 130 48 168 56" fill="none" stroke="#c4bdb1" stroke-width="4"/>`),
    bipa: () => svg(`${shadow(100, 30, 150)}
      <path d="M100 8 C108 30 112 44 108 56 C122 66 124 84 112 96 C116 104 114 112 108 116 L92 116 C86 112 84 104 88 96 C76 84 78 66 92 56 C88 44 92 30 100 8Z" fill="#6f9b84" stroke="${K}" stroke-width="3"/>
      <path d="M100 14 L100 114" stroke="#456d58" stroke-width="3"/>
      <rect x="88" y="116" width="24" height="10" rx="3" fill="#5c7f6b" stroke="${K}" stroke-width="3"/>
      <rect x="94" y="126" width="12" height="22" rx="3" fill="#8a6440" stroke="${K}" stroke-width="3"/>`),
    bandal: () => svg(`${shadow(100, 70, 140)}
      <path d="M26 74 C40 40 160 40 174 74 Z" fill="#a49b8d" stroke="${K}" stroke-width="3"/>
      <path d="M26 74 L174 74" stroke="#d8d1c4" stroke-width="5"/>
      <circle cx="84" cy="58" r="6" fill="#fff" stroke="${K}" stroke-width="3"/>
      <circle cx="116" cy="58" r="6" fill="#fff" stroke="${K}" stroke-width="3"/>
      <path d="M84 58 C70 30 130 30 116 58" fill="none" stroke="#c99a52" stroke-width="4"/>
      <g stroke="#c9a33a" stroke-width="4"><path d="M60 140 L80 92"/><path d="M100 142 L100 92"/><path d="M140 140 L120 92"/></g>
      <g fill="#e7c25a"><ellipse cx="78" cy="96" rx="6" ry="11" transform="rotate(20 78 96)"/><ellipse cx="100" cy="94" rx="6" ry="11"/><ellipse cx="122" cy="96" rx="6" ry="11" transform="rotate(-20 122 96)"/></g>`),
    plainpot: () => svg(`${shadow(100, 46)}
      <path d="M66 24 L134 24 L136 36 C160 60 158 116 140 146 L60 146 C42 116 40 60 64 36Z" fill="#c09068" stroke="${K}" stroke-width="3"/>
      <path d="M62 30 L138 30" stroke="${K}" stroke-width="5"/>
      <path d="M70 60 C66 90 70 120 78 138" fill="none" stroke="#d9b08c" stroke-width="5" opacity=".7"/>`),
    mirror: () => svg(`${shadow(100, 56, 150)}
      <circle cx="100" cy="80" r="64" fill="#6e9884" stroke="${K}" stroke-width="3"/>
      <circle cx="100" cy="80" r="54" fill="none" stroke="#4a7462" stroke-width="2"/>
      ${range(12).map((i) => `<path d="M100 80 L${100 + 54 * Math.cos((i * Math.PI) / 6)} ${80 + 54 * Math.sin((i * Math.PI) / 6)}" stroke="#4a7462" stroke-width="1.5"/>`).join("")}
      ${range(4).map((i) => `<circle cx="100" cy="80" r="${18 + i * 9}" fill="none" stroke="#9cc2ae" stroke-width="1.5" stroke-dasharray="2 3"/>`).join("")}
      <rect x="80" y="70" width="12" height="16" rx="5" fill="#4a7462" stroke="${K}" stroke-width="2"/>
      <rect x="108" y="70" width="12" height="16" rx="5" fill="#4a7462" stroke="${K}" stroke-width="2"/>`),

    // ───── 3. 삼국과 가야
    mural: () => svg(`<rect x="8" y="10" width="184" height="140" rx="6" fill="#ead7b0" stroke="${K}" stroke-width="3"/>
      <path d="M8 120 C40 96 60 130 92 104 C120 82 150 116 192 92" fill="none" stroke="#9a6a4a" stroke-width="3"/>
      <path d="M8 138 C50 120 90 146 192 118" fill="none" stroke="#9a6a4a" stroke-width="3"/>
      <g fill="#7a3a2a" stroke="${K}" stroke-width="2">
        <path d="M44 84 C56 72 86 72 96 82 L104 74 L108 80 L100 90 L96 106 L90 106 L90 94 L60 94 L56 108 L50 108 L50 92 C44 92 40 90 44 84Z"/>
        <path d="M70 72 L76 56 L84 58 L80 74Z"/><circle cx="78" cy="52" r="5"/>
      </g>
      <path d="M68 50 C58 40 58 70 66 64" fill="none" stroke="${K}" stroke-width="2.5"/>
      <path d="M62 50 L40 40" stroke="${K}" stroke-width="2"/>
      <g fill="#b7652e" stroke="${K}" stroke-width="2"><path d="M140 60 C150 52 168 54 172 62 L176 58 L178 64 L172 70 L170 84 L166 84 L164 74 L148 74 L146 84 L142 84 L142 72 C136 70 136 64 140 60Z"/><path d="M172 58 L178 46 M176 60 L186 52" fill="none"/></g>
      <path d="M100 40 L134 56" stroke="${K}" stroke-width="2" stroke-dasharray="4 3"/>`),
    incense: () => svg(`${shadow(100, 40, 152)}
      <path d="M70 150 C70 130 130 130 130 150Z" fill="#b9953f" stroke="${K}" stroke-width="3"/>
      <path d="M86 132 C70 120 84 108 100 116 C116 108 130 120 114 132Z" fill="#c9a548" stroke="${K}" stroke-width="3"/>
      <path d="M62 96 C62 120 138 120 138 96Z" fill="#d6b350" stroke="${K}" stroke-width="3"/>
      <path d="M62 96 C64 70 76 56 100 50 C124 56 136 70 138 96Z" fill="#d9b85a" stroke="${K}" stroke-width="3"/>
      ${range(4).map((r) => range(5 - r).map((c) => `<path d="M${72 + r * 7 + c * 14} ${92 - r * 10} l7 -10 l7 10" fill="none" stroke="#9a7a2a" stroke-width="2"/>`).join("")).join("")}
      <path d="M100 50 L100 36" stroke="${K}" stroke-width="3"/>
      <path d="M86 36 C90 20 110 20 114 36 C120 26 128 30 124 40 L80 40 C74 30 82 26 86 36Z" fill="#e2c264" stroke="${K}" stroke-width="3"/>
      <path d="M100 18 C96 10 102 6 100 0" fill="none" stroke="#bbb" stroke-width="3"/>`),
    goldcrown: () => {
      const tree = (x) => `<path d="M${x} 112 L${x} 44 M${x} 92 L${x - 12} 82 L${x - 12} 70 M${x} 92 L${x + 12} 82 L${x + 12} 70 M${x} 70 L${x - 12} 60 L${x - 12} 50 M${x} 70 L${x + 12} 60 L${x + 12} 50" fill="none" stroke="#c99a1e" stroke-width="7"/>`;
      return svg(`${shadow(100, 70, 152)}
        ${tree(64)}${tree(100)}${tree(136)}
        <path d="M30 112 L30 70 C20 64 22 52 30 50 M30 84 C40 78 40 66 34 62" fill="none" stroke="#c99a1e" stroke-width="6"/>
        <path d="M170 112 L170 70 C180 64 178 52 170 50 M170 84 C160 78 160 66 166 62" fill="none" stroke="#c99a1e" stroke-width="6"/>
        <rect x="22" y="108" width="156" height="22" rx="4" fill="#e3b52e" stroke="${K}" stroke-width="3"/>
        ${range(9).map((i) => `<circle cx="${34 + i * 16.5}" cy="119" r="3.5" fill="#fff3b0"/>`).join("")}
        ${[64, 100, 136].map((x) => `<path d="M${x - 14} 76 c0 6 -2 8 -5 8" fill="none" stroke="#3f8a5a" stroke-width="5"/><path d="M${x + 14} 56 c0 6 2 8 5 8" fill="none" stroke="#3f8a5a" stroke-width="5"/>`).join("")}
        <path d="M40 130 L40 150 M160 130 L160 150" stroke="#c99a1e" stroke-width="5"/>
        <circle cx="40" cy="152" r="5" fill="#3f8a5a"/><circle cx="160" cy="152" r="5" fill="#3f8a5a"/>`);
    },
    ironingot: () => {
      const ingot = (x, y) => `<path d="M${x} ${y} L${x + 70} ${y} L${x + 84} ${y - 8} L${x + 84} ${y + 20} L${x + 70} ${y + 12} L${x} ${y + 12} L${x - 14} ${y + 20} L${x - 14} ${y - 8}Z" fill="#6b6460" stroke="${K}" stroke-width="3"/>`;
      return svg(`${shadow(100, 80, 148)}${ingot(40, 124)}${ingot(54, 102)}${ingot(34, 80)}${ingot(60, 58)}
        <path d="M46 84 L100 84 M66 62 L120 62" stroke="#8d8580" stroke-width="2"/>
        <path d="M150 30 l6 10 M164 24 l2 12 M176 34 l-6 8" stroke="#e8823a" stroke-width="3"/>`);
    },
    cheomseong: () => {
      let rows = "";
      range(14).forEach((i) => {
        const y = 138 - i * 7.5;
        const w = 36 - Math.sin((i / 13) * Math.PI * 0.9) * 2 - i * 1.3 + (i < 3 ? 4 : 0);
        rows += `<rect x="${100 - w}" y="${y}" width="${w * 2}" height="7" fill="${i % 2 ? "#cbb994" : "#d8c8a4"}" stroke="#8d7a58" stroke-width="1"/>`;
      });
      return svg(`${shadow(100, 60, 150)}
        <rect x="52" y="140" width="96" height="10" fill="#b9a780" stroke="${K}" stroke-width="2.5"/>
        ${rows}
        <rect x="90" y="80" width="20" height="18" fill="#3d332b"/>
        <path d="M74 36 L126 36 L126 30 L74 30Z M74 24 L126 24 L126 18 L74 18Z" fill="#b9a780" stroke="${K}" stroke-width="2.5"/>
        <path d="M80 36 L80 18 M120 36 L120 18" stroke="${K}" stroke-width="3"/>
        <g fill="#f3d36b"><circle cx="160" cy="24" r="3"/><circle cx="176" cy="44" r="2"/><circle cx="30" cy="30" r="2.5"/></g>`);
    },

    // ───── 4. 통일신라와 발해
    dabotap: () => svg(`${shadow(100, 70, 152)}
      <rect x="36" y="128" width="128" height="20" fill="#cfc6b6" stroke="${K}" stroke-width="3"/>
      <path d="M86 148 L86 128 L114 128 L114 148" fill="#bdb3a2" stroke="${K}" stroke-width="2"/>
      ${range(4).map((i) => `<path d="M88 ${146 - i * 5} L112 ${146 - i * 5}" stroke="#8d8372" stroke-width="2"/>`).join("")}
      <rect x="56" y="100" width="88" height="28" fill="#d9d1c2" stroke="${K}" stroke-width="3"/>
      ${[60, 84, 108, 132].map((x) => `<rect x="${x}" y="100" width="8" height="28" fill="#bfb5a4"/>`).join("")}
      <path d="M44 100 L156 100 L148 92 L52 92Z" fill="#cfc6b6" stroke="${K}" stroke-width="3"/>
      <path d="M66 92 L134 92 L134 76 L66 76Z" fill="#ddd5c6" stroke="${K}" stroke-width="2.5"/>
      ${[70, 86, 102, 118].map((x) => `<path d="M${x + 4} 92 L${x + 4} 76" stroke="#9d9382" stroke-width="2"/>`).join("")}
      <path d="M58 76 L142 76 L134 68 L66 68Z" fill="#cfc6b6" stroke="${K}" stroke-width="2.5"/>
      <path d="M76 68 L124 68 L118 52 L82 52Z" fill="#ddd5c6" stroke="${K}" stroke-width="2.5"/>
      <path d="M70 52 L130 52 L122 44 L78 44Z" fill="#cfc6b6" stroke="${K}" stroke-width="2.5"/>
      <rect x="94" y="30" width="12" height="14" fill="#ddd5c6" stroke="${K}" stroke-width="2"/>
      <path d="M100 30 L100 8" stroke="${K}" stroke-width="4"/><circle cx="100" cy="16" r="5" fill="#cfc6b6" stroke="${K}" stroke-width="2"/>`),
    seokguram: () => svg(`<path d="M10 150 L10 80 C10 20 190 20 190 80 L190 150Z" fill="#e6dccb" stroke="${K}" stroke-width="3"/>
      <path d="M24 150 L24 84 C24 36 176 36 176 84 L176 150Z" fill="#cbbfa9"/>
      ${range(5).map((i) => `<path d="M${30 + i * 4} ${80 - i * 8} C70 ${36 - i * 2} 130 ${36 - i * 2} ${170 - i * 4} ${80 - i * 8}" fill="none" stroke="#b6a98f" stroke-width="2"/>`).join("")}
      <ellipse cx="100" cy="66" rx="34" ry="34" fill="#f1e2b2" opacity=".6"/>
      <path d="M52 146 C52 120 70 108 100 108 C130 108 148 120 148 146Z" fill="#ece5d6" stroke="${K}" stroke-width="3"/>
      <path d="M70 106 C70 90 80 84 100 84 C120 84 130 90 130 106Z" fill="#ece5d6" stroke="${K}" stroke-width="3"/>
      <circle cx="100" cy="66" r="18" fill="#ece5d6" stroke="${K}" stroke-width="3"/>
      <circle cx="100" cy="48" r="9" fill="#ece5d6" stroke="${K}" stroke-width="3"/>
      <path d="M93 66 q3 2 6 0 M101 66 q3 2 6 0 M96 74 q4 2 8 0" fill="none" stroke="${K}" stroke-width="2"/>
      <path d="M86 130 C96 124 104 124 114 130" fill="none" stroke="${K}" stroke-width="2.5"/>`),
    bell: () => svg(`<path d="M90 8 C80 8 76 18 84 24 L116 24 C124 18 120 8 110 8Z" fill="#7a9a88" stroke="${K}" stroke-width="3"/>
      <path d="M100 24 L100 34" stroke="${K}" stroke-width="4"/>
      <path d="M62 36 L138 36 C144 60 146 100 162 140 L38 140 C54 100 56 60 62 36Z" fill="#6c8f7e" stroke="${K}" stroke-width="3"/>
      <path d="M58 52 L142 52 M50 122 L150 122" stroke="#4d6e5e" stroke-width="3"/>
      <circle cx="100" cy="98" r="14" fill="none" stroke="#a7c4b4" stroke-width="3"/>
      <path d="M100 84 L100 112 M86 98 L114 98" stroke="#a7c4b4" stroke-width="2"/>
      <path d="M64 70 C70 64 76 76 82 70 M118 70 C124 64 130 76 136 70" fill="none" stroke="#a7c4b4" stroke-width="2.5"/>
      <path d="M38 140 C60 148 140 148 162 140" fill="none" stroke="${K}" stroke-width="3"/>
      ${shadow(100, 70, 154)}`),
    villagedoc: () => svg(`<rect x="18" y="16" width="164" height="128" rx="4" fill="#efe4c8" stroke="${K}" stroke-width="3"/>
      ${range(9).map((i) => `<path d="M${36 + i * 16} 28 L${36 + i * 16} 132" stroke="#c8b78f" stroke-width="1.5"/>`).join("")}
      ${range(20).map((i) => `<path d="M${30 + (i % 9) * 16 + 2} ${36 + Math.floor(i / 9) * 26} l0 ${8 + (i % 3) * 4}" stroke="#5a4a3a" stroke-width="3"/>`).join("")}
      <g transform="translate(40 100)" fill="#7a5a3a"><circle cx="6" cy="4" r="4"/><rect x="2" y="9" width="8" height="12" rx="3"/></g>
      <g transform="translate(72 104)" fill="#8a6a4a"><rect x="0" y="4" width="22" height="10" rx="4"/><rect x="2" y="13" width="3" height="6"/><rect x="17" y="13" width="3" height="6"/><circle cx="23" cy="4" r="4"/></g>
      <g transform="translate(118 96)"><path d="M10 26 L10 14" stroke="#7a5a3a" stroke-width="3"/><circle cx="10" cy="10" r="9" fill="#6d9a5a"/></g>
      <g transform="translate(146 96)"><path d="M10 26 L10 14" stroke="#7a5a3a" stroke-width="3"/><circle cx="10" cy="10" r="9" fill="#5b8a4a"/></g>`),
    ondol: () => svg(`<rect x="10" y="20" width="180" height="56" fill="#f4ead6" stroke="${K}" stroke-width="2"/>
      <rect x="10" y="76" width="160" height="12" fill="#b9a78a" stroke="${K}" stroke-width="3"/>
      <rect x="10" y="88" width="160" height="34" fill="#8a7a64" stroke="${K}" stroke-width="3"/>
      ${[40, 76, 112, 148].map((x) => `<rect x="${x}" y="88" width="10" height="34" fill="#a99a82" stroke="${K}" stroke-width="2"/>`).join("")}
      <path d="M22 106 C50 98 70 112 100 104 C130 96 150 110 176 100" fill="none" stroke="#d0d0d0" stroke-width="4" stroke-dasharray="6 5"/>
      <rect x="170" y="40" width="20" height="82" fill="#a99a82" stroke="${K}" stroke-width="3"/>
      <path d="M180 36 C176 24 186 18 182 6" fill="none" stroke="#bbb" stroke-width="4"/>
      <rect x="0" y="96" width="22" height="26" fill="#3d332b"/>
      <path d="M4 120 l6 -14 l6 14Z" fill="#e8823a"/><path d="M7 120 l3 -7 l3 7Z" fill="#ffd25a"/>
      <path d="M10 122 L190 122 L190 142 L10 142Z" fill="#7a6a54"/>
      <text x="100" y="58" font-size="14" text-anchor="middle" fill="#8a6440" font-family="sans-serif">따뜻한 방바닥</text>`),
    ship: () => svg(`<path d="M0 132 C30 124 50 140 80 132 C110 124 130 140 160 132 C180 126 190 132 200 130 L200 160 L0 160Z" fill="#7fb3c9"/>
      <path d="M30 108 L170 108 L150 136 L46 136Z" fill="#9a6a3e" stroke="${K}" stroke-width="3"/>
      <path d="M96 108 L96 20 M140 108 L140 40" stroke="${K}" stroke-width="4"/>
      <path d="M96 24 C130 40 130 80 96 100Z" fill="#efe4c8" stroke="${K}" stroke-width="3"/>
      <path d="M140 44 C164 56 164 86 140 100Z" fill="#efe4c8" stroke="${K}" stroke-width="3"/>
      <path d="M96 24 C70 40 70 80 96 100Z" fill="#e6d8b4" stroke="${K}" stroke-width="3"/>
      <path d="M50 120 L150 120" stroke="#7a4e2a" stroke-width="2"/>`),

    // ───── 5. 고려
    celadon: () => svg(`${shadow(100, 40, 154)}
      <path d="M90 10 L110 10 L112 20 C150 30 160 56 150 90 C142 118 126 140 124 150 L76 150 C74 140 58 118 50 90 C40 56 50 30 88 20Z" fill="#8fbfad" stroke="${K}" stroke-width="3"/>
      <path d="M88 14 L112 14" stroke="${K}" stroke-width="4"/>
      ${[[72, 50], [124, 60], [90, 96], [130, 104], [70, 122]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13" fill="none" stroke="#f6f4ea" stroke-width="2.5"/>`).join("")}
      ${[[72, 50, 1], [124, 60, -1], [90, 96, 1], [130, 104, -1], [70, 122, 1]].map(([x, y, d]) => `<path d="M${x - 7 * d} ${y + 3} l${7 * d} -4 l${7 * d} 4 M${x} ${y - 1} l${-3 * d} -6" fill="none" stroke="#fff" stroke-width="2.5"/><circle cx="${x - 3 * d}" cy="${y - 7}" r="1.8" fill="${K}"/>`).join("")}
      ${[[100, 66], [60, 80], [140, 134], [104, 128]].map(([x, y]) => `<path d="M${x - 8} ${y} c2 -6 8 -6 8 0 c2 -5 8 -4 7 1" fill="none" stroke="#5a4a3a" stroke-width="2"/>`).join("")}`),
    tripitaka: () => svg(`${shadow(100, 86, 146)}
      <rect x="10" y="40" width="20" height="90" rx="3" fill="#7a5232" stroke="${K}" stroke-width="3"/>
      <rect x="170" y="40" width="20" height="90" rx="3" fill="#7a5232" stroke="${K}" stroke-width="3"/>
      <rect x="28" y="46" width="144" height="78" fill="#a5754a" stroke="${K}" stroke-width="3"/>
      <rect x="36" y="54" width="128" height="62" fill="#8a5e3a"/>
      ${range(14).map((c) => range(6).map((r) => `<rect x="${40 + c * 9}" y="${58 + r * 9.5}" width="5" height="6" fill="#2e2018" opacity=".85"/>`).join("")).join("")}`),
    janggyeong: () => svg(`<path d="M0 150 L200 150" stroke="#8a7a5a" stroke-width="6"/>
      <path d="M6 64 C40 52 160 52 194 64 L180 46 C150 36 50 36 20 46Z" fill="#5e5a58" stroke="${K}" stroke-width="3"/>
      ${range(12).map((i) => `<path d="M${26 + i * 13} 44 L${22 + i * 13} 62" stroke="#3e3a38" stroke-width="2"/>`).join("")}
      <rect x="20" y="64" width="160" height="82" fill="#e8dcc0" stroke="${K}" stroke-width="3"/>
      ${[20, 60, 100, 140, 180].map((x) => `<rect x="${x - 4}" y="64" width="8" height="82" fill="#9a6a3e"/>`).join("")}
      ${[40, 80, 120, 160].map((x) => `<rect x="${x - 10}" y="72" width="20" height="14" fill="#3d332b"/><path d="M${x - 10} 79 L${x + 10} 79 M${x} 72 L${x} 86" stroke="#9a6a3e" stroke-width="2"/><rect x="${x - 14}" y="114" width="28" height="22" fill="#3d332b"/><path d="M${x - 14} 125 L${x + 14} 125 M${x - 5} 114 L${x - 5} 136 M${x + 5} 114 L${x + 5} 136" stroke="#9a6a3e" stroke-width="2"/>`).join("")}
      <path d="M150 30 C160 26 170 34 180 28" fill="none" stroke="#7fb3c9" stroke-width="3"/><path d="M144 22 C154 18 164 26 174 20" fill="none" stroke="#7fb3c9" stroke-width="3"/>`),
    jikji: () => svg(`${shadow(100, 70, 150)}
      <rect x="44" y="14" width="112" height="132" rx="3" fill="#d9c79a" stroke="${K}" stroke-width="3"/>
      ${range(5).map((i) => `<circle cx="54" cy="${32 + i * 24}" r="2.5" fill="${K}"/><path d="M44 ${32 + i * 24} L54 ${32 + i * 24}" stroke="${K}" stroke-width="2"/>`).join("")}
      <rect x="120" y="22" width="26" height="80" fill="#f4ecd6" stroke="${K}" stroke-width="2"/>
      <text x="133" y="44" font-size="15" text-anchor="middle" fill="${K}" font-family="serif">直</text>
      <text x="133" y="64" font-size="15" text-anchor="middle" fill="${K}" font-family="serif">指</text>
      <rect x="70" y="40" width="40" height="88" fill="#f4ecd6" opacity=".55"/>
      ${range(4).map((c) => range(7).map((r) => `<rect x="${74 + c * 9}" y="${46 + r * 11}" width="6" height="7" fill="#3d332b" opacity=".75"/>`).join("")).join("")}`),
    byeokrando: () => items.ship(),

    // ───── 6. 조선 전기
    angbu: () => svg(`${shadow(100, 70, 152)}
      <path d="M58 150 L74 118 M142 150 L126 118 M100 150 L100 124" stroke="#6a5a3a" stroke-width="7"/>
      <path d="M34 64 C34 140 166 140 166 64Z" fill="#7a6a4a" stroke="${K}" stroke-width="3"/>
      <ellipse cx="100" cy="64" rx="66" ry="16" fill="#c9a95a" stroke="${K}" stroke-width="3"/>
      <ellipse cx="100" cy="66" rx="56" ry="11" fill="#f0e4c0"/>
      ${range(7).map((i) => `<path d="M${50 + i * 16.6} 60 C${56 + i * 14.6} 70 ${60 + i * 13} 74 ${64 + i * 12} 76" fill="none" stroke="#9a8a5a" stroke-width="1.5"/>`).join("")}
      <path d="M58 70 C80 64 120 64 142 70 M62 74 C84 70 116 70 138 74" fill="none" stroke="#9a8a5a" stroke-width="1.5"/>
      <path d="M100 66 L134 46" stroke="${K}" stroke-width="3"/>
      <path d="M100 68 L74 74" stroke="#3d332b" stroke-width="3" opacity=".5"/>
      <g transform="translate(40 26)" fill="#8a6440"><circle cx="0" cy="0" r="6"/><circle cx="-5" cy="-5" r="3"/><circle cx="5" cy="-5" r="3"/></g>
      <g transform="translate(160 26)" fill="#c9832a"><circle cx="0" cy="0" r="7"/><path d="M-4 -2 l-3 -6 M4 -2 l3 -6" stroke="#c9832a" stroke-width="3"/></g>`),
    rain: () => svg(`${shadow(100, 60, 152)}
      <rect x="54" y="112" width="92" height="38" fill="#c9c0b0" stroke="${K}" stroke-width="3"/>
      <rect x="62" y="120" width="76" height="22" fill="none" stroke="#9a9180" stroke-width="2"/>
      <rect x="74" y="34" width="52" height="78" fill="#6f8a8e" stroke="${K}" stroke-width="3"/>
      <ellipse cx="100" cy="34" rx="26" ry="7" fill="#4a6266" stroke="${K}" stroke-width="3"/>
      <path d="M74 60 L126 60 M74 86 L126 86" stroke="#4a6266" stroke-width="4"/>
      <g stroke="#6aa6c9" stroke-width="3"><path d="M84 4 l-3 10"/><path d="M104 0 l-3 10"/><path d="M120 8 l-3 10"/><path d="M94 16 l-3 10"/></g>
      <rect x="132" y="40" width="6" height="60" fill="#e8dcc0" stroke="${K}" stroke-width="2"/>
      ${range(6).map((i) => `<path d="M132 ${46 + i * 10} l4 0" stroke="${K}" stroke-width="1.5"/>`).join("")}`),
    jagyeok: () => svg(`${shadow(100, 84, 152)}
      <rect x="10" y="20" width="44" height="34" rx="4" fill="#9a8a6a" stroke="${K}" stroke-width="3"/>
      <rect x="40" y="58" width="40" height="30" rx="4" fill="#9a8a6a" stroke="${K}" stroke-width="3"/>
      <rect x="66" y="92" width="34" height="26" rx="4" fill="#9a8a6a" stroke="${K}" stroke-width="3"/>
      <path d="M50 52 L54 60 M76 86 L80 94" stroke="#6aa6c9" stroke-width="4"/>
      <rect x="104" y="40" width="22" height="108" fill="#8a7a5a" stroke="${K}" stroke-width="3"/>
      <path d="M100 112 L104 112" stroke="#6aa6c9" stroke-width="4"/>
      <rect x="112" y="46" width="6" height="40" fill="#e8dcc0"/>
      <rect x="132" y="30" width="58" height="118" fill="#b5463a" stroke="${K}" stroke-width="3"/>
      <path d="M132 50 L190 50" stroke="${K}" stroke-width="2"/>
      <circle cx="150" cy="70" r="9" fill="#e3b52e" stroke="${K}" stroke-width="2"/>
      <ellipse cx="172" cy="96" rx="11" ry="8" fill="#a8763e" stroke="${K}" stroke-width="2"/>
      <circle cx="152" cy="122" r="10" fill="#c9a548" stroke="${K}" stroke-width="2"/>
      <g fill="#f2d1b0" stroke="${K}" stroke-width="1.5"><circle cx="162" cy="62" r="4"/><circle cx="182" cy="86" r="4"/><circle cx="168" cy="114" r="4"/></g>`),
    hunmin: () => svg(`${shadow(100, 86, 150)}
      <path d="M100 30 C80 20 40 18 14 24 L14 140 C40 134 80 136 100 146Z" fill="#efe4c8" stroke="${K}" stroke-width="3"/>
      <path d="M100 30 C120 20 160 18 186 24 L186 140 C160 134 120 136 100 146Z" fill="#f6eed8" stroke="${K}" stroke-width="3"/>
      <path d="M100 30 L100 146" stroke="${K}" stroke-width="2"/>
      <text x="56" y="70" font-size="26" text-anchor="middle" fill="#3d332b" font-family="sans-serif" font-weight="700">ㄱ ㄴ</text>
      <text x="56" y="108" font-size="26" text-anchor="middle" fill="#3d332b" font-family="sans-serif" font-weight="700">ㅁ ㅅ</text>
      <text x="144" y="70" font-size="26" text-anchor="middle" fill="#3d332b" font-family="sans-serif" font-weight="700">ㅇ ·</text>
      <text x="144" y="108" font-size="26" text-anchor="middle" fill="#3d332b" font-family="sans-serif" font-weight="700">ㅡ ㅣ</text>
      ${range(3).map((i) => `<path d="M${120 + i * 18} 118 L${120 + i * 18} 132" stroke="#8a7a5a" stroke-width="3"/>`).join("")}`),
    samgang: () => svg(`${shadow(100, 70, 150)}
      <rect x="30" y="12" width="140" height="136" fill="#efe4c8" stroke="${K}" stroke-width="3"/>
      <rect x="40" y="22" width="120" height="76" fill="#f8f2e0" stroke="#8a7a5a" stroke-width="2"/>
      <path d="M48 80 C70 70 130 70 152 80" fill="none" stroke="#9aaa7a" stroke-width="3"/>
      <path d="M104 46 L130 36 L156 46 L156 76 L104 76Z" fill="#d9c79a" stroke="${K}" stroke-width="2"/>
      <g fill="#f2d1b0" stroke="${K}" stroke-width="2"><circle cx="76" cy="44" r="7"/><circle cx="120" cy="52" r="6"/></g>
      <path d="M68 52 L84 52 L88 78 L64 78Z" fill="#5f7aa0" stroke="${K}" stroke-width="2"/>
      <path d="M112 60 C118 58 128 62 130 74 L110 74Z" fill="#c9a96a" stroke="${K}" stroke-width="2"/>
      ${range(6).map((i) => `<path d="M${50 + i * 20} 108 L${50 + i * 20} 138" stroke="#5a4a3a" stroke-width="3"/>`).join("")}`),
    turtle: () => svg(`<path d="M0 136 C30 128 50 144 80 136 C110 128 130 144 160 136 C180 130 190 136 200 134 L200 160 L0 160Z" fill="#7fb3c9"/>
      <path d="M20 112 L176 112 L160 136 L36 136Z" fill="#8a5a32" stroke="${K}" stroke-width="3"/>
      <path d="M28 112 C40 70 156 70 170 112Z" fill="#6a6a52" stroke="${K}" stroke-width="3"/>
      <path d="M40 104 C60 80 140 80 160 104" fill="none" stroke="#4e4e3a" stroke-width="2"/>
      ${range(9).map((i) => `<path d="M${46 + i * 13} ${92 - Math.sin((i / 8) * Math.PI) * 10} l3 -8 l3 8" fill="#d9d1c2" stroke="${K}" stroke-width="1.5"/>`).join("")}
      <path d="M170 104 C178 96 190 96 194 104 C192 112 180 114 172 112Z" fill="#a5463a" stroke="${K}" stroke-width="3"/>
      <circle cx="186" cy="102" r="2.5" fill="#fff"/>
      <path d="M186 108 l8 2" stroke="#ffd25a" stroke-width="2"/>
      ${range(6).map((i) => `<path d="M${50 + i * 20} 128 L${42 + i * 20} 148" stroke="#6a4a2a" stroke-width="3"/>`).join("")}
      ${range(5).map((i) => `<rect x="${52 + i * 20}" y="116" width="8" height="8" fill="#3d332b"/>`).join("")}`),

    // ───── 7. 조선 후기
    hwaseong: () => svg(`<path d="M0 150 L200 150" stroke="#8a9a62" stroke-width="6"/>
      <rect x="8" y="82" width="184" height="66" fill="#cfc4ae" stroke="${K}" stroke-width="3"/>
      ${range(4).map((r) => range(12).map((c) => `<rect x="${8 + c * 16 + (r % 2) * 8}" y="${86 + r * 16}" width="16" height="16" fill="none" stroke="#a89c84" stroke-width="1"/>`).join("")).join("")}
      ${range(12).map((i) => `<rect x="${10 + i * 16}" y="72" width="10" height="10" fill="#8a7a64" stroke="${K}" stroke-width="2"/>`).join("")}
      <path d="M78 148 L78 112 C78 96 122 96 122 112 L122 148Z" fill="#3d332b"/>
      <rect x="62" y="54" width="76" height="20" fill="#b5463a" stroke="${K}" stroke-width="3"/>
      ${[68, 88, 108, 128].map((x) => `<rect x="${x}" y="58" width="8" height="12" fill="#4a7a6a"/>`).join("")}
      <path d="M44 56 C70 46 130 46 156 56 L146 40 C120 32 80 32 54 40Z" fill="#5e5a58" stroke="${K}" stroke-width="3"/>
      <path d="M54 40 C40 38 36 34 34 30 M146 40 C160 38 164 34 166 30" fill="none" stroke="${K}" stroke-width="3"/>`),
    geojung: () => svg(`${shadow(100, 80, 152)}
      <path d="M30 150 L64 24 M170 150 L136 24" stroke="#9a6a3e" stroke-width="8"/>
      <path d="M50 24 L150 24" stroke="#9a6a3e" stroke-width="10"/>
      ${[76, 100, 124].map((x) => `<circle cx="${x}" cy="40" r="9" fill="#c9a96a" stroke="${K}" stroke-width="3"/><path d="M${x} 24 L${x} 31" stroke="${K}" stroke-width="3"/>`).join("")}
      ${[88, 112].map((x) => `<circle cx="${x}" cy="76" r="8" fill="#c9a96a" stroke="${K}" stroke-width="3"/>`).join("")}
      <path d="M67 40 L80 76 M85 40 L96 76 M109 40 L104 76 M115 40 L120 76 M133 40 L150 90" fill="none" stroke="#7a5a3a" stroke-width="2.5"/>
      <path d="M150 90 L178 120" stroke="#7a5a3a" stroke-width="2.5"/>
      <circle cx="178" cy="124" r="7" fill="#9a6a3e" stroke="${K}" stroke-width="2"/>
      <path d="M100 84 L100 106" stroke="#7a5a3a" stroke-width="3"/>
      <rect x="70" y="106" width="60" height="34" rx="6" fill="#a39a8c" stroke="${K}" stroke-width="3"/>
      <path d="M78 116 L122 116" stroke="#7d7568" stroke-width="2"/>`),
    ssireum: () => {
      const man = (x, y, c, hat) => `<g transform="translate(${x} ${y})"><circle cx="0" cy="0" r="7" fill="#f2d1b0" stroke="${K}" stroke-width="2"/>${hat ? `<ellipse cx="0" cy="-5" rx="11" ry="2.5" fill="${K}"/><rect x="-4" y="-12" width="8" height="7" fill="${K}"/>` : `<path d="M-6 -4 C-4 -10 4 -10 6 -4" fill="${K}"/>`}<path d="M-8 8 L8 8 L10 22 L-10 22Z" fill="${c}" stroke="${K}" stroke-width="2"/></g>`;
      return svg(`<ellipse cx="100" cy="100" rx="96" ry="56" fill="#f1e6c8" stroke="#c9b88a" stroke-width="2"/>
        ${[[28, 64, 1], [48, 50, 1], [74, 40, 0], [126, 40, 1], [152, 50, 0], [172, 64, 1], [24, 120, 0], [176, 120, 1]].map(([x, y, h], i) => man(x, y, i % 2 ? "#e9e2d0" : "#cfd8c8", h)).join("")}
        <g transform="translate(100 96)">
          <path d="M-30 -10 C-20 -26 20 -26 30 -10 L22 22 L-22 22Z" fill="#f4ecd6" stroke="${K}" stroke-width="3"/>
          <circle cx="-16" cy="-24" r="10" fill="#f2d1b0" stroke="${K}" stroke-width="2.5"/>
          <circle cx="16" cy="-20" r="10" fill="#f2d1b0" stroke="${K}" stroke-width="2.5"/>
          <path d="M-24 22 L-30 46 M-8 22 L-6 46 M8 22 L10 46 M24 22 L30 44" stroke="${K}" stroke-width="5"/>
          <path d="M-22 4 L22 4" stroke="#c9a96a" stroke-width="4"/>
        </g>
        <g transform="translate(150 132)"><rect x="-10" y="-6" width="20" height="12" fill="#c9a96a" stroke="${K}" stroke-width="2"/></g>`);
    },
    daedong: () => svg(`${shadow(100, 90, 150)}
      ${range(5).map((i) => `<path d="M${14 + i * 36} ${20 + (i % 2) * 8} L${50 + i * 36} ${20 + ((i + 1) % 2) * 8} L${50 + i * 36} ${136 + ((i + 1) % 2) * 8} L${14 + i * 36} ${136 + (i % 2) * 8}Z" fill="${i % 2 ? "#efe4c8" : "#f6eed8"}" stroke="${K}" stroke-width="2.5"/>`).join("")}
      <path d="M40 30 C60 50 50 80 80 96 C100 108 110 130 140 138" fill="none" stroke="#6aa6c9" stroke-width="3"/>
      <path d="M120 30 C110 50 130 70 120 90" fill="none" stroke="#6aa6c9" stroke-width="3"/>
      ${range(9).map((i) => `<path d="M${30 + i * 16} ${60 + (i % 3) * 18} l6 -8 l6 8" fill="none" stroke="#6a8a4a" stroke-width="2.5"/>`).join("")}
      ${[[60, 50], [100, 110], [150, 70]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#b5463a"/>`).join("")}`),
    coin: () => svg(`${shadow(100, 60, 150)}
      <circle cx="100" cy="80" r="64" fill="#8a7a4a" stroke="${K}" stroke-width="3"/>
      <circle cx="100" cy="80" r="56" fill="none" stroke="#b5a46a" stroke-width="3"/>
      <rect x="84" y="64" width="32" height="32" fill="#f7f4ee" stroke="${K}" stroke-width="3"/>
      <text x="100" y="52" font-size="20" text-anchor="middle" fill="#e2d6a2" font-family="serif">常</text>
      <text x="100" y="124" font-size="20" text-anchor="middle" fill="#e2d6a2" font-family="serif">平</text>
      <text x="138" y="88" font-size="20" text-anchor="middle" fill="#e2d6a2" font-family="serif">通</text>
      <text x="62" y="88" font-size="20" text-anchor="middle" fill="#e2d6a2" font-family="serif">寶</text>`),

    // ───── 8. 개항과 일제강점기
    newspaper: () => svg(`${shadow(100, 80, 152)}
      <rect x="22" y="10" width="156" height="138" fill="#f2ead6" stroke="${K}" stroke-width="3"/>
      <rect x="32" y="20" width="136" height="30" fill="#e6dcc0"/>
      <text x="100" y="44" font-size="22" text-anchor="middle" fill="${K}" font-family="sans-serif" font-weight="700">독립신문</text>
      <path d="M32 56 L168 56" stroke="${K}" stroke-width="2"/>
      ${range(4).map((c) => range(7).map((r) => `<rect x="${36 + c * 34}" y="${64 + r * 11}" width="${18 + ((c + r) % 3) * 4}" height="5" fill="#6a5a4a" opacity=".7"/>`).join("")).join("")}`),
    declaration: () => svg(`${shadow(100, 80, 152)}
      <rect x="18" y="14" width="164" height="132" fill="#efe6cc" stroke="${K}" stroke-width="3"/>
      <text x="160" y="46" font-size="18" text-anchor="middle" fill="${K}" font-family="serif" font-weight="700">宣</text>
      <text x="160" y="70" font-size="18" text-anchor="middle" fill="${K}" font-family="serif" font-weight="700">言</text>
      <text x="160" y="94" font-size="18" text-anchor="middle" fill="${K}" font-family="serif" font-weight="700">書</text>
      ${range(12).map((i) => `<path d="M${140 - i * 10} 26 L${140 - i * 10} ${120 + (i % 3) * 6}" stroke="#4a3e34" stroke-width="3" stroke-dasharray="${5 + (i % 2) * 2} 3"/>`).join("")}`),
    taegeuk: () => {
      const bars = (pattern, cx, cy, rot) => `<g transform="translate(${cx} ${cy}) rotate(${rot})">${pattern.map((p, i) => p ? `<rect x="-12" y="${-10 + i * 8}" width="24" height="5" fill="${K}"/>` : `<rect x="-12" y="${-10 + i * 8}" width="10.5" height="5" fill="${K}"/><rect x="1.5" y="${-10 + i * 8}" width="10.5" height="5" fill="${K}"/>`).join("")}</g>`;
      return svg(`<rect x="10" y="20" width="180" height="120" fill="#fff" stroke="${K}" stroke-width="2"/>
        <circle cx="100" cy="80" r="30" fill="#2b56a3"/>
        <path d="M70 80 A30 30 0 0 1 130 80 A15 15 0 0 1 100 80 A15 15 0 0 0 70 80Z" fill="#c8313a"/>
        ${bars([1, 1, 1], 52, 46, -56)}${bars([0, 0, 0], 148, 114, -56)}${bars([0, 1, 0], 148, 46, 56)}${bars([1, 0, 1], 52, 114, 56)}`);
    },
    govt: () => svg(`<path d="M0 150 L200 150" stroke="#8a7a64" stroke-width="6"/>
      <rect x="30" y="34" width="140" height="114" fill="#b0705a" stroke="${K}" stroke-width="3"/>
      ${range(3).map((r) => range(4).map((c) => `<rect x="${44 + c * 32}" y="${48 + r * 30}" width="18" height="20" fill="#e8dcc0" stroke="${K}" stroke-width="2"/>`).join("")).join("")}
      <path d="M84 148 L84 120 C84 110 116 110 116 120 L116 148Z" fill="#3d332b"/>
      <path d="M24 34 L176 34 L170 24 L30 24Z" fill="#6a4a3a" stroke="${K}" stroke-width="3"/>
      <path d="M100 24 L100 4" stroke="${K}" stroke-width="2.5"/>
      <rect x="100" y="4" width="22" height="14" fill="#fff" stroke="${K}" stroke-width="1.5"/>
      <circle cx="111" cy="11" r="4" fill="#c8313a"/>`),
    rice: () => svg(`<path d="M0 138 C30 130 50 146 80 138 C110 130 130 146 160 138 C180 132 190 138 200 136 L200 160 L0 160Z" fill="#7fb3c9"/>
      <path d="M120 110 L196 110 L186 134 L128 134Z" fill="#555" stroke="${K}" stroke-width="3"/>
      <rect x="150" y="80" width="26" height="30" fill="#777" stroke="${K}" stroke-width="2"/>
      <path d="M158 80 L158 60" stroke="${K}" stroke-width="5"/><path d="M158 56 C150 46 162 40 156 30" fill="none" stroke="#bbb" stroke-width="4"/>
      <path d="M0 112 L118 112 L118 136 L0 136Z" fill="#8a7a64"/>
      ${[[10, 90], [40, 90], [70, 90], [24, 68], [54, 68], [84, 90], [38, 46]].map(([x, y]) => `<g transform="translate(${x} ${y})"><path d="M0 4 C0 -2 30 -2 30 4 L30 18 C30 24 0 24 0 18Z" fill="#d9c58c" stroke="${K}" stroke-width="2"/><path d="M4 4 L26 4 M4 18 L26 18" stroke="#a8945a" stroke-width="2"/></g>`).join("")}`),

    // ───── 9. 광복과 대한민국
    shack: () => svg(`<path d="M0 150 L200 150" stroke="#8a7a64" stroke-width="6"/>
      <path d="M14 74 L80 60 L80 148 L14 148Z" fill="#a08a6a" stroke="${K}" stroke-width="3"/>
      <path d="M8 76 L84 56 L86 66 L10 86Z" fill="#7a7a7a" stroke="${K}" stroke-width="3"/>
      ${range(5).map((i) => `<path d="M${22 + i * 12} ${84 - i * 2} L${22 + i * 12} 148" stroke="#7a6a4e" stroke-width="2"/>`).join("")}
      <rect x="36" y="104" width="22" height="44" fill="#4e3a2a"/>
      <path d="M90 84 L176 72 L180 148 L92 148Z" fill="#b59a72" stroke="${K}" stroke-width="3"/>
      <path d="M84 86 L182 66 L186 78 L88 98Z" fill="#8a8a8a" stroke="${K}" stroke-width="3"/>
      <rect x="104" y="100" width="34" height="20" fill="#d9c58c" stroke="${K}" stroke-width="2"/>
      <rect x="150" y="96" width="20" height="18" fill="#cfd8dc" stroke="${K}" stroke-width="2"/>
      <path d="M150 105 L170 105 M160 96 L160 114" stroke="${K}" stroke-width="1.5"/>
      <rect x="112" y="124" width="30" height="24" fill="#9a8466" stroke="${K}" stroke-width="2"/>`),
    family: () => svg(`<rect x="8" y="8" width="184" height="144" fill="#e9e4da" stroke="${K}" stroke-width="2"/>
      ${range(3).map((r) => range(3).map((c) => `<g transform="translate(${18 + c * 60} ${16 + r * 46})"><rect width="52" height="40" fill="#fffef6" stroke="${K}" stroke-width="2"/>${range(3).map((l) => `<rect x="6" y="${7 + l * 10}" width="${26 + ((r + c + l) % 3) * 6}" height="4" fill="#4a4a5a" opacity=".75"/>`).join("")}</g>`).join("")).join("")}
      <circle cx="160" cy="30" r="8" fill="#c8313a" opacity=".8"/>`),
    record518: () => svg(`${shadow(100, 86, 152)}
      <rect x="20" y="30" width="96" height="112" rx="3" fill="#e9e0c8" stroke="${K}" stroke-width="3" transform="rotate(-6 68 86)"/>
      <rect x="40" y="22" width="96" height="112" rx="3" fill="#f6f0de" stroke="${K}" stroke-width="3"/>
      ${range(8).map((i) => `<path d="M52 ${40 + i * 11} L${120 - (i % 3) * 10} ${40 + i * 11}" stroke="#6a5a4a" stroke-width="2.5"/>`).join("")}
      <rect x="124" y="84" width="64" height="44" rx="6" fill="#4a4a4a" stroke="${K}" stroke-width="3"/>
      <circle cx="156" cy="106" r="14" fill="#2a2a2a" stroke="#999" stroke-width="3"/>
      <rect x="132" y="78" width="16" height="8" fill="#4a4a4a" stroke="${K}" stroke-width="2"/>
      <g transform="translate(150 40)"><circle r="7" fill="#f2c94c"/>${range(5).map((i) => `<ellipse cx="${10 * Math.cos((i * 2 * Math.PI) / 5)}" cy="${10 * Math.sin((i * 2 * Math.PI) / 5)}" rx="6" ry="4" fill="#f5f0ff" stroke="#c9b8e0" transform="rotate(${i * 72} ${10 * Math.cos((i * 2 * Math.PI) / 5)} ${10 * Math.sin((i * 2 * Math.PI) / 5)})"/>`).join("")}</g>`),
    ballot: () => svg(`${shadow(100, 70, 152)}
      <path d="M40 60 L160 60 L160 146 L40 146Z" fill="#dfe8ef" stroke="${K}" stroke-width="3"/>
      <path d="M40 60 L64 40 L184 40 L160 60Z" fill="#c9d6e0" stroke="${K}" stroke-width="3"/>
      <path d="M160 60 L184 40 L184 126 L160 146Z" fill="#b9c6d0" stroke="${K}" stroke-width="3"/>
      <path d="M92 50 L136 50" stroke="${K}" stroke-width="5"/>
      <rect x="98" y="8" width="34" height="44" fill="#fff" stroke="${K}" stroke-width="2.5" transform="rotate(8 115 30)"/>
      <circle cx="115" cy="26" r="7" fill="none" stroke="#c8313a" stroke-width="3"/>
      <text x="100" y="112" font-size="22" text-anchor="middle" fill="#2b56a3" font-family="sans-serif" font-weight="700">투표함</text>`),
    highway: () => svg(`<rect x="0" y="0" width="200" height="160" fill="#dcecf3"/>
      <path d="M0 76 C40 50 70 70 100 58 C130 46 160 66 200 54 L200 160 L0 160Z" fill="#9cc48a"/>
      <path d="M86 70 L114 70 L190 160 L10 160Z" fill="#6a6a6a"/>
      <path d="M100 74 L100 84 M100 94 L100 108 M100 120 L100 140" stroke="#fff" stroke-width="3"/>
      <path d="M90 70 L24 160 M110 70 L176 160" stroke="#f2c94c" stroke-width="2"/>
      <g transform="translate(116 118)"><rect x="0" y="0" width="34" height="18" rx="5" fill="#c8313a" stroke="${K}" stroke-width="2"/><rect x="5" y="-9" width="22" height="11" rx="3" fill="#f2b8b8" stroke="${K}" stroke-width="2"/><circle cx="8" cy="18" r="5" fill="${K}"/><circle cx="26" cy="18" r="5" fill="${K}"/></g>
      <g transform="translate(70 94)"><rect x="0" y="0" width="22" height="12" rx="3" fill="#2b56a3" stroke="${K}" stroke-width="2"/><circle cx="5" cy="12" r="3" fill="${K}"/><circle cx="17" cy="12" r="3" fill="${K}"/></g>
      <rect x="150" y="34" width="44" height="22" fill="#2f7a4a" stroke="#fff" stroke-width="2"/>
      <text x="172" y="50" font-size="12" text-anchor="middle" fill="#fff" font-family="sans-serif">부산</text>`)
  };

  // ───── 사람 그림
  const LOOKS = {
    hunter: { cloth: "#8a6a4a", hat: "furhair" },
    gatherer: { cloth: "#9a7a5a", hat: "longhair" },
    farmer: { cloth: "#c9b48a", hat: "towel" },
    potter: { cloth: "#a8845a", hat: "longhair" },
    chief: { cloth: "#5f8a74", hat: "feather" },
    king: { cloth: "#b5463a", hat: "crown" },
    queen: { cloth: "#d07a8a", hat: "bun" },
    general: { cloth: "#6a6a7a", hat: "helmet" },
    smith: { cloth: "#6a5a4a", hat: "towel" },
    monk: { cloth: "#8a7a6a", hat: "bald" },
    noble: { cloth: "#7a8ab0", hat: "topknot" },
    scholar: { cloth: "#e8e2d2", hat: "gat" },
    official: { cloth: "#3f6a8a", hat: "samo" },
    merchant: { cloth: "#c9a96a", hat: "topknot" },
    worker: { cloth: "#5a7a9a", hat: "cap" },
    painter: { cloth: "#d9cfb8", hat: "gat" },
    student: { cloth: "#2d3a4a", hat: "schoolcap" },
    "student-girl": { cloth: "#f4f4f0", hat: "braid", skirt: "#2d3a4a" },
    modern: { cloth: "#3d3d46", hat: "short" }
  };

  function hatSvg(h) {
    switch (h) {
      case "crown": return `<path d="M42 30 L46 14 L54 24 L60 10 L66 24 L74 14 L78 30Z" fill="#e3b52e" stroke="${K}" stroke-width="2.5"/>`;
      case "gat": return `<ellipse cx="60" cy="30" rx="30" ry="5" fill="#2a2420"/><path d="M48 30 L50 14 L70 14 L72 30Z" fill="#2a2420"/>`;
      case "samo": return `<path d="M44 30 C44 14 76 14 76 30Z" fill="#2a2420"/><ellipse cx="38" cy="26" rx="8" ry="4" fill="#2a2420"/><ellipse cx="82" cy="26" rx="8" ry="4" fill="#2a2420"/>`;
      case "helmet": return `<path d="M40 36 C40 12 80 12 80 36Z" fill="#7a7a8a" stroke="${K}" stroke-width="2.5"/><path d="M60 14 L60 4" stroke="#b5463a" stroke-width="4"/>`;
      case "bald": return "";
      case "bun": return `<path d="M42 38 C40 20 80 20 78 38 C74 28 46 28 42 38Z" fill="#2a2420"/><circle cx="60" cy="18" r="8" fill="#2a2420"/>`;
      case "topknot": return `<path d="M42 36 C42 22 78 22 78 36 C72 30 48 30 42 36Z" fill="#2a2420"/><circle cx="60" cy="20" r="6" fill="#2a2420"/>`;
      case "towel": return `<path d="M40 34 C42 20 78 20 80 34Z" fill="#f4f0e6" stroke="${K}" stroke-width="2"/>`;
      case "feather": return `<path d="M42 34 C42 22 78 22 78 34Z" fill="#2a2420"/><path d="M64 24 C70 8 80 6 84 8 C78 14 72 20 66 26Z" fill="#c9a548" stroke="${K}" stroke-width="2"/>`;
      case "furhair": return `<path d="M38 40 C34 18 86 18 82 40 C78 30 42 30 38 40Z" fill="#3a2e24"/>`;
      case "longhair": return `<path d="M38 56 C30 18 90 18 82 56 C80 36 40 36 38 56Z" fill="#3a2e24"/>`;
      case "cap": return `<path d="M42 34 C42 18 78 18 78 34Z" fill="#5a7a9a" stroke="${K}" stroke-width="2"/><path d="M60 34 L88 34" stroke="${K}" stroke-width="4"/>`;
      case "schoolcap": return `<path d="M42 32 C42 18 78 18 78 32Z" fill="#2d3a4a" stroke="${K}" stroke-width="2"/><path d="M44 32 L82 34" stroke="${K}" stroke-width="5"/><circle cx="60" cy="22" r="3" fill="#e3b52e"/>`;
      case "braid": return `<path d="M40 40 C38 20 82 20 80 40 C76 30 44 30 40 40Z" fill="#2a2420"/><path d="M42 40 C38 56 40 70 36 80" fill="none" stroke="#2a2420" stroke-width="6"/><path d="M78 40 C82 56 80 70 84 80" fill="none" stroke="#2a2420" stroke-width="6"/>`;
      case "short": return `<path d="M42 36 C40 20 80 20 78 36 C70 28 50 28 42 36Z" fill="#2a2420"/>`;
      default: return "";
    }
  }

  function person(look) {
    const L = LOOKS[look] || LOOKS.modern;
    const legs = L.skirt
      ? `<path d="M40 112 L80 112 L88 148 L32 148Z" fill="${L.skirt}" stroke="${K}" stroke-width="2.5"/>`
      : `<path d="M46 112 L46 150 M74 112 L74 150" stroke="${K}" stroke-width="9"/>`;
    const body = `<path d="M38 60 C42 54 78 54 82 60 L90 116 L30 116Z" fill="${L.cloth}" stroke="${K}" stroke-width="2.5"/>`;
    const extra = look === "scholar" || look === "painter" ? `<path d="M60 60 L52 112" stroke="#b5a68a" stroke-width="2"/>`
      : look === "king" ? `<circle cx="60" cy="84" r="9" fill="#e3b52e" stroke="${K}" stroke-width="2"/>`
      : look === "general" ? `<path d="M30 70 L90 70 M30 90 L90 90" stroke="#4a4a5a" stroke-width="3"/>`
      : look === "hunter" ? `<path d="M30 76 L90 98" stroke="#6a4a2a" stroke-width="5"/>`
      : look === "student" || look === "modern" ? `<path d="M60 60 L60 112" stroke="#999" stroke-width="2"/><circle cx="60" cy="74" r="2" fill="#ccc"/><circle cx="60" cy="88" r="2" fill="#ccc"/>`
      : "";
    return svg(`<ellipse cx="60" cy="152" rx="34" ry="5" fill="#000" opacity=".08"/>${legs}${body}${extra}
      <circle cx="60" cy="40" r="18" fill="#f2d1b0" stroke="${K}" stroke-width="2.5"/>
      <circle cx="53" cy="40" r="2.2" fill="${K}"/><circle cx="67" cy="40" r="2.2" fill="${K}"/>
      <path d="M54 48 Q60 52 66 48" fill="none" stroke="${K}" stroke-width="2"/>
      ${look === "general" ? `<path d="M50 52 C54 58 66 58 70 52" fill="none" stroke="#2a2420" stroke-width="3"/>` : ""}
      ${hatSvg(L.hat)}`, "0 0 120 160");
  }

  // ───── 이야기 장면 배경
  const BG = {
    field: (c) => `<rect width="400" height="220" fill="#e6f1f5"/><circle cx="340" cy="44" r="22" fill="#f6d36a"/><path d="M0 150 C80 130 160 156 240 140 C300 128 360 146 400 136 L400 220 L0 220Z" fill="#a8c98a"/><path d="M0 180 C100 168 300 190 400 172 L400 220 L0 220Z" fill="#93b876"/>`,
    cave: () => `<rect width="400" height="220" fill="#6a5a4a"/><path d="M40 220 C40 60 360 60 360 220Z" fill="#e8dcc6"/><path d="M80 220 C90 110 310 110 320 220Z" fill="#d6c6a8"/><path d="M0 0 L400 0 L400 40 C300 70 100 70 0 40Z" fill="#54463a"/>`,
    river: () => `<rect width="400" height="220" fill="#e4f0f4"/><circle cx="60" cy="40" r="20" fill="#f6d36a"/><path d="M0 140 C100 120 300 140 400 124 L400 220 L0 220Z" fill="#b5cf92"/><path d="M0 186 C120 170 260 196 400 176 L400 206 C260 222 120 198 0 214Z" fill="#7fb3c9"/>`,
    mountain: () => `<rect width="400" height="220" fill="#e9eff3"/><path d="M0 160 L80 70 L150 140 L230 50 L320 150 L400 90 L400 220 L0 220Z" fill="#9fb59a"/><path d="M0 190 C120 176 260 196 400 180 L400 220 L0 220Z" fill="#8aa87a"/><path d="M214 68 L230 50 L246 70 L238 66 L230 72 L222 66Z" fill="#fff"/>`,
    village: () => `<rect width="400" height="220" fill="#eef3ee"/><path d="M0 160 C100 146 300 160 400 150 L400 220 L0 220Z" fill="#b8cf98"/>${[30, 330].map((x) => `<path d="M${x} 158 L${x + 20} 128 L${x + 60} 128 L${x + 80} 158Z" fill="#c9a96a"/><rect x="${x + 12}" y="158" width="56" height="26" fill="#e8dcc0"/>`).join("")}`,
    tomb: () => `<rect width="400" height="220" fill="#5a4a3e"/><rect x="20" y="20" width="360" height="190" fill="#e6d5b2"/><path d="M20 20 L200 0 L380 20" fill="none" stroke="#3d332b" stroke-width="4"/>`,
    sea: () => `<rect width="400" height="220" fill="#e2eff6"/><circle cx="330" cy="44" r="20" fill="#f6d36a"/><path d="M0 120 C60 112 120 128 200 118 C280 108 340 124 400 116 L400 220 L0 220Z" fill="#8fbfd6"/><path d="M0 176 C80 166 160 186 240 174 C320 162 360 178 400 170 L400 220 L0 220Z" fill="#7aaecb"/>`,
    palace: () => `<rect width="400" height="220" fill="#eef1f6"/><path d="M0 170 L400 170 L400 220 L0 220Z" fill="#d6cbb4"/><path d="M90 96 C150 80 250 80 310 96 L290 72 C240 60 160 60 110 72Z" fill="#5e5a58"/><rect x="120" y="96" width="160" height="74" fill="#b5463a"/>${[130, 170, 210, 250].map((x) => `<rect x="${x}" y="104" width="20" height="56" fill="#4a7a6a"/>`).join("")}`,
    temple: () => `<rect width="400" height="220" fill="#eef3ee"/><path d="M0 120 L120 60 L220 110 L320 50 L400 100 L400 220 L0 220Z" fill="#9fb59a"/><path d="M0 180 L400 180 L400 220 L0 220Z" fill="#d6cbb4"/>`,
    market: () => `<rect width="400" height="220" fill="#f4efe2"/><path d="M0 170 L400 170 L400 220 L0 220Z" fill="#d9c9a4"/>${[20, 150, 280].map((x) => `<path d="M${x} 110 L${x + 100} 110 L${x + 90} 90 L${x + 10} 90Z" fill="#c9a96a"/><path d="M${x + 6} 110 L${x + 6} 170 M${x + 94} 110 L${x + 94} 170" stroke="#7a5a3a" stroke-width="4"/>`).join("")}`,
    city: () => `<rect width="400" height="220" fill="#e8edf2"/>${[[10, 80], [70, 60], [140, 100], [300, 70], [350, 90]].map(([x, h]) => `<rect x="${x}" y="${170 - h}" width="50" height="${h}" fill="#b9c2cc"/>${range(Math.floor(h / 22)).map((r) => `<rect x="${x + 10}" y="${178 - h + r * 22}" width="10" height="10" fill="#eef3f7"/><rect x="${x + 30}" y="${178 - h + r * 22}" width="10" height="10" fill="#eef3f7"/>`).join("")}`).join("")}<path d="M0 170 L400 170 L400 220 L0 220Z" fill="#c9c2b4"/>`
  };

  function scene(art, color) {
    const bg = (BG[art.bg] || BG.field)(color);
    const its = art.items || [];
    const ppl = art.people || [];
    let out = bg;
    const total = its.length + ppl.length;
    const slotW = 400 / Math.max(total, 1);
    let i = 0;
    its.forEach((id) => {
      const w = Math.min(150, slotW * 0.95), h = w * 0.8;
      const x = slotW * i + (slotW - w) / 2;
      const inner = (items[id] ? items[id]() : "").replace("<svg ", `<svg x="${x}" y="${208 - h}" width="${w}" height="${h}" `);
      out += inner; i++;
    });
    ppl.forEach((look) => {
      const h = Math.min(130, 110 + (total < 3 ? 20 : 0)), w = h * 0.75;
      const x = slotW * i + (slotW - w) / 2;
      out += person(look).replace("<svg ", `<svg x="${x}" y="${212 - h}" width="${w}" height="${h}" `);
      i++;
    });
    return svg(`<rect width="400" height="220" fill="${color}" opacity=".08"/>${out}`, "0 0 400 220");
  }

  function item(id) { return items[id] ? items[id]() : svg(`<rect x="20" y="20" width="160" height="120" rx="12" fill="#eee"/><text x="100" y="88" text-anchor="middle" font-size="40">?</text>`); }
  function has(id) { return !!items[id]; }

  window.ART = { item, has, person, scene, looks: Object.keys(LOOKS) };
})();
