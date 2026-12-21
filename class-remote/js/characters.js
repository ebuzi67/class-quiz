/* 캐릭터 8마리 — 이모지 대신 SVG 그림으로 그려요. */
window.CR = window.CR || {};
(function () {
  var LIST = [
    { id: 'cat',     name: '고양이', face: '#ffb36b', inner: '#ffe1c2' },
    { id: 'dog',     name: '강아지', face: '#d9a273', inner: '#f3dcc4' },
    { id: 'rabbit',  name: '토끼',   face: '#f4f1ee', inner: '#ffc9d6' },
    { id: 'bear',    name: '곰',     face: '#a8734d', inner: '#e3c2a2' },
    { id: 'fox',     name: '여우',   face: '#f08a3c', inner: '#fff4ea' },
    { id: 'penguin', name: '펭귄',   face: '#34465e', inner: '#ffffff' },
    { id: 'frog',    name: '개구리', face: '#7cc96a', inner: '#c9efb8' },
    { id: 'chick',   name: '병아리', face: '#ffd84d', inner: '#fff1a8' }
  ];
  var BY = {};
  LIST.forEach(function (c) { BY[c.id] = c; });

  function ears(c) {
    var f = c.face, i = c.inner;
    switch (c.id) {
      case 'cat':
      case 'fox':
        return '<path d="M18 40 L24 10 L44 30 Z" fill="' + f + '"/><path d="M82 40 L76 10 L56 30 Z" fill="' + f + '"/>' +
               '<path d="M24 34 L27 19 L37 29 Z" fill="' + (c.id === 'fox' ? '#3b2a20' : i) + '"/><path d="M76 34 L73 19 L63 29 Z" fill="' + (c.id === 'fox' ? '#3b2a20' : i) + '"/>';
      case 'dog':
        return '<ellipse cx="20" cy="46" rx="11" ry="20" fill="#9c6b45" transform="rotate(18 20 46)"/>' +
               '<ellipse cx="80" cy="46" rx="11" ry="20" fill="#9c6b45" transform="rotate(-18 80 46)"/>';
      case 'rabbit':
        return '<ellipse cx="36" cy="24" rx="9" ry="20" fill="' + f + '"/><ellipse cx="64" cy="24" rx="9" ry="20" fill="' + f + '"/>' +
               '<ellipse cx="36" cy="26" rx="4.5" ry="14" fill="' + i + '"/><ellipse cx="64" cy="26" rx="4.5" ry="14" fill="' + i + '"/>';
      case 'bear':
        return '<circle cx="24" cy="26" r="12" fill="' + f + '"/><circle cx="76" cy="26" r="12" fill="' + f + '"/>' +
               '<circle cx="24" cy="26" r="6" fill="' + i + '"/><circle cx="76" cy="26" r="6" fill="' + i + '"/>';
      case 'frog':
        return '<circle cx="30" cy="28" r="14" fill="' + f + '"/><circle cx="70" cy="28" r="14" fill="' + f + '"/>';
      case 'chick':
        return '<path d="M46 14 Q50 2 54 14 Q58 6 58 18" fill="none" stroke="#f0b400" stroke-width="4" stroke-linecap="round"/>';
      default:
        return '';
    }
  }

  function eyes(c) {
    if (c.id === 'frog') {
      return '<circle cx="30" cy="28" r="7" fill="#fff"/><circle cx="70" cy="28" r="7" fill="#fff"/>' +
             '<circle cx="31" cy="29" r="3.6" fill="#22313f"/><circle cx="69" cy="29" r="3.6" fill="#22313f"/>';
    }
    return '<circle cx="38" cy="54" r="4.6" fill="#22313f"/><circle cx="62" cy="54" r="4.6" fill="#22313f"/>' +
           '<circle cx="39.6" cy="52.4" r="1.5" fill="#fff"/><circle cx="63.6" cy="52.4" r="1.5" fill="#fff"/>';
  }

  function mouth(c) {
    if (c.id === 'chick' || c.id === 'penguin') {
      return '<path d="M44 63 L56 63 L50 71 Z" fill="#ff9f1c"/>';
    }
    var nose = c.id === 'rabbit' ? '#ff8fab' : '#3b2a20';
    return '<ellipse cx="50" cy="63" rx="4" ry="3" fill="' + nose + '"/>' +
           '<path d="M43 68 Q50 74 57 68" fill="none" stroke="#3b2a20" stroke-width="2.4" stroke-linecap="round"/>';
  }

  function svg(id, label) {
    var c = BY[id] || LIST[0];
    var face;
    if (c.id === 'penguin') {
      face = '<circle cx="50" cy="56" r="34" fill="' + c.face + '"/><ellipse cx="50" cy="62" rx="24" ry="25" fill="' + c.inner + '"/>';
    } else if (c.id === 'fox') {
      face = '<circle cx="50" cy="56" r="33" fill="' + c.face + '"/><path d="M22 60 Q50 96 78 60 Q64 70 50 70 Q36 70 22 60 Z" fill="' + c.inner + '"/>';
    } else {
      face = '<circle cx="50" cy="56" r="33" fill="' + c.face + '"/><ellipse cx="50" cy="66" rx="15" ry="11" fill="' + c.inner + '"/>';
    }
    var cheeks = '<circle cx="28" cy="64" r="5" fill="#ff8fab" opacity=".45"/><circle cx="72" cy="64" r="5" fill="#ff8fab" opacity=".45"/>';
    return '<svg class="char-svg" viewBox="0 0 100 100" role="img" aria-label="' + (label || c.name) + '">' +
      ears(c) + face + cheeks + eyes(c) + mouth(c) + '</svg>';
  }

  CR.chars = { list: LIST, byId: BY, svg: svg };
})();
