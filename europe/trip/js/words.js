// 나라 자료와 화면의 말. 나라마다의 이야기와 퀴즈는 land/<나라>-text.js 에 있어요.
const ORDER = ['uk', 'fr', 'es', 'it', 'hu', 'at', 'cz', 'de', 'dk', 'no'];
// open: 지금 갈 수 있는 나라. hi: 비행기 안에서 배우는 인사. more: 3D로 더 걸을 수 있는 앱
const NATION = {
  uk: { ko: '영국', city: '런던', la: 51.507, lo: -.128, col: '#cf5a42', open: 1, hi: ['Hello!', '헬로', '안녕!'], lang: 'en-GB', more: 'london' },
  fr: { ko: '프랑스', city: '파리', la: 48.857, lo: 2.352, col: '#e3b566', open: 1, hi: ['Bonjour !', '봉주르', '안녕하세요!'], lang: 'fr-FR', more: 'paris' },
  es: { ko: '스페인', city: '마드리드', la: 40.417, lo: -3.703, col: '#d98a5f', open: 1, hi: ['¡Hola!', '올라', '안녕!'], lang: 'es-ES', more: 'spain' },
  it: { ko: '이탈리아', city: '로마', la: 41.9, lo: 12.49, col: '#8fb573', open: 1, hi: ['Buongiorno!', '본조르노', '안녕하세요!'], lang: 'it-IT', more: 'rome' },
  hu: { ko: '헝가리', city: '부다페스트', la: 47.498, lo: 19.04, col: '#c98a8a', open: 1, hi: ['Jó napot!', '요 나폿', '안녕하세요!'], lang: 'hu-HU', more: 'hungary' },
  at: { ko: '오스트리아', city: '빈', la: 48.208, lo: 16.373, col: '#dba6a0', open: 1, hi: ['Grüß Gott!', '그뤼스 고트', '안녕하세요!'], lang: 'de-AT', more: 'austria' },
  cz: { ko: '체코', city: '프라하', la: 50.088, lo: 14.42, col: '#a8a7c4', open: 1, hi: ['Dobrý den!', '도브리 덴', '안녕하세요!'], lang: 'cs-CZ', more: 'czech' },
  de: { ko: '독일', city: '베를린', la: 52.52, lo: 13.405, col: '#7fae9b', open: 1, hi: ['Guten Tag!', '구텐 탁', '안녕하세요!'], lang: 'de-DE', more: 'germany' },
  dk: { ko: '덴마크', city: '코펜하겐', la: 55.676, lo: 12.568, col: '#cf8f6d', open: 1, hi: ['Hej!', '하이', '안녕!'], lang: 'da-DK' },
  no: { ko: '노르웨이', city: '오슬로', la: 59.913, lo: 10.752, col: '#b3bf7c', open: 1, hi: ['Hei!', '하이', '안녕!'], lang: 'nb-NO' },
};
const HOME = { ko: '대한민국', city: '인천', la: 37.46, lo: 126.44 };
const NICKS = ['구름이', '햇살이', '바람이', '별님이', '도토리', '솜사탕', '반짝이', '꼬마곰', '콩콩이', '노을이', '무지개', '나침반'];
const WIND = ['북쪽', '북동쪽', '동쪽', '남동쪽', '남쪽', '남서쪽', '서쪽', '북서쪽'];
// 두 도시 사이의 곧은 거리(km)와 나침반 방향
const routeOf = (a, b) => { const r = Math.PI / 180, dl = (b.lo - a.lo) * r, p1 = a.la * r, p2 = b.la * r, h = Math.sin((p2 - p1) / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2, km = 2 * 6371 * Math.asin(Math.sqrt(h)), ps = Math.log(Math.tan(Math.PI / 4 + p2 / 2) / Math.tan(Math.PI / 4 + p1 / 2)), d = (Math.atan2(dl, ps) / r + 360) % 360; return { km: km > 1000 ? Math.round(km / 50) * 50 : Math.round(km / 10) * 10, deg: d, way: WIND[Math.round(d / 45) % 8] }; };
const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xAC00, f = c >= 0 && c < 11172 ? c % 28 : 0; return w + (a === '으로' ? (f && f !== 8 ? '으로' : '로') : f ? a : b); };
const TEXT = {};
