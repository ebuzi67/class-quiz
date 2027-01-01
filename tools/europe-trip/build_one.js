// 시험해 보는 한 장짜리 페이지: 코드, 글꼴, 나라 그림을 HTML 하나에 담아요
// 쓰는 법: node tools/europe-trip/build_one.js uk,fr out.html   (적은 나라만 갈 수 있게 열려요)
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '../../europe/trip'), rd = (f) => fs.readFileSync(path.join(R, f), 'utf8'), [, , L = 'uk', out = 'trip.html'] = process.argv, ids = L.split(',');
const font = (f) => `data:font/woff2;base64,${fs.readFileSync(path.join(R, 'fonts', f)).toString('base64')}`, safe = (s) => s.replace(/<\/script/g, '<\\/script');
let h = rd('index.html').replace(/<link [^>]+>\n/g, '').replace(', viewport-fit=cover', ''), css = rd('css/app.css').replace(/\.\.\/fonts\/([\w.]+)/g, (_, f) => font(f));
h = h.replace('<title>비행기로 떠나는 유럽 여행</title>', `$&\n<meta name="claude:search" content="비행기를 몰고 유럽 나라로 날아가 종이 팝업북 그림 거리에서 이야기를 찾고, 체험 놀이를 하고, 가방을 싸서 여권에 도장을 모으는 초등 학습 웹앱의 시험 페이지. 지도, 비행, 퀴즈, 인사말이 있어요. Paper pop-up book style Europe travel learning game for children with map, flying, mini games and passport stamps.">`).replace('</head>', () => `<style>\n${css}</style>\n</head>`);
h = h.replace(/<script src="([^"]+)"><\/script>/g, (_, f) => { let s = rd(f); if (f === 'js/main.js') s = `window.TRIP_ONE = 1; for (const k in NATION) { NATION[k].open = ${JSON.stringify(ids)}.includes(k) ? 1 : 0; delete NATION[k].more; }\n` + ids.map((i) => rd(`land/${i}-text.js`) + '\n' + rd(`land/${i}.js`)).join('\n') + '\n' + s; return `<script>\n${safe(s)}\n</script>`; });
fs.writeFileSync(out, h); console.log(out, Math.round(h.length / 1024) + 'KB');
