/* 옛 버전을 쓰던 기기가 새 버전으로 바뀔 때를 흉내 내요: 옛 sw.js가 옛 파일을 저장해 둔 채로 새 버전이 올라온 첫 순간.
   node tools/volleyball/update_test.js [새 버전 커밋(없으면 지금 폴더)]   git 기록에서 예전에 내보낸 버전을 모두 꺼내 봐요. */
const fs = require('fs'), path = require('path'), vm = require('vm'), { execFileSync } = require('child_process'), top = path.join(__dirname, '../..'), git = (...a) => execFileSync('git', ['-C', top, ...a], { maxBuffer: 1 << 28 }), crypto = require('crypto');
let good = 0, bad = 0; const ok = (v, n) => { if (v) good++; else { bad++; console.log('✗', n); } }, sum = b => crypto.createHash('sha256').update(b).digest('hex').slice(0, 12), HOME = '/class-quiz/volleyball/', BASE = 'https://x.test' + HOME;
const tree = ref => { const m = new Map(); if (!ref) (function walk(d) { fs.readdirSync(path.join(top, 'volleyball', d), { withFileTypes: true }).forEach(e => { const p = path.posix.join(d, e.name); if (e.isDirectory()) walk(p); else m.set(p, fs.readFileSync(path.join(top, 'volleyball', p))); }); })(''); else for (const l of git('ls-tree', '-r', '--format=%(objectname) %(path)', ref, 'volleyball/').toString().trim().split('\n')) { const i = l.indexOf(' '); m.set(l.slice(i + 1).replace('volleyball/', ''), git('cat-file', 'blob', l.slice(0, i))); } return m; };
function device(world) { // 기기 하나: 저장소와 일꾼(sw.js)
  const caches = new Map(), d = { online: true }, key = r => { const u = new URL(typeof r === 'string' ? r : r.url, BASE); u.search = ''; return u.href; }, net = r => { if (!d.online) throw new Error('끊김'); const f = decodeURIComponent(new URL(key(r)).pathname.replace(HOME, '')) || 'index.html', b = world.now.get(f); return b ? new Response(b) : new Response('', { status: 404 }); };
  const open = n => { if (!caches.has(n)) caches.set(n, new Map()); const s = caches.get(n); return { addAll: async l => { for (const r of l) { const x = net(r); if (!x.ok) throw new Error('없는 파일 ' + key(r)); s.set(key(r), x); } }, match: async r => s.has(key(r)) ? s.get(key(r)).clone() : undefined, put: async (r, x) => { s.set(key(r), x); } }; };
  class Req { constructor(u, o = {}) { this.url = new URL(u, BASE).href; this.method = 'GET'; this.mode = o.mode || 'no-cors'; } }
  d.install = async () => { const on = {}, box = { URL, Response, Set, Object, Promise, String, Math, Request: Req, registration: { scope: BASE }, clients: { claim() { } }, skipWaiting() { }, addEventListener: (n, f) => { on[n] = f; }, caches: { open: async n => open(n), keys: async () => [...caches.keys()], delete: async k => caches.delete(k) }, fetch: async r => net(r) }; box.self = box; vm.createContext(box); vm.runInContext(world.now.get('sw.js').toString(), box); let w; on.install({ waitUntil: p => { w = p; } }); await w; on.activate({ waitUntil: p => { w = p; } }); await w; d.on = on; };
  d.get = async (u, o) => { let p = null; d.on.fetch({ request: new Req(u, o), respondWith: x => { p = x; } }); const r = p ? await p : net(u); return Buffer.from(await r.arrayBuffer()); };
  d.open = async () => { const html = (await d.get('./', { mode: 'navigate' })).toString(), css = (await d.get(html.match(/href="(css[^"]+)"/)[1])).toString(), got = new Map(); for (const m of css.matchAll(/url\(\.\.\/([^)]+)\)/g)) got.set(m[1], await d.get(m[1])); for (const m of html.matchAll(/src="(js[^"]+)"/g)) got.set(m[1], await d.get(m[1])); for (const f of world.now.keys()) if (/^img\/.*webp$/.test(f)) got.set(f, await d.get(f)); return got; };
  return d;
}
(async () => {
  const to = tree(process.argv[2]), refs = git('log', '--first-parent', '--format=%h', process.argv[2] ? process.argv[2] + '~1' : 'HEAD', '--', 'volleyball').toString().trim().split('\n').reverse();
  for (const ref of refs) {
    const from = tree(ref), world = { now: from }, d = device(world), v = from.get('sw.js').toString().match(/volleyball-v\d+/)[0]; await d.install(); await d.open(); world.now = to; // 새 버전이 올라왔어요
    const got = await d.open(), diff = [...got].filter(([f, b]) => !to.has(f) || sum(b) !== sum(to.get(f))).map(x => x[0]), font = diff.filter(f => /woff2$/.test(f)), pic = diff.filter(f => /webp$/.test(f)), code = diff.filter(f => /js$/.test(f));
    ok(!font.length, v + ' 옛 글꼴이 섞임 ' + font); ok(!code.length, v + ' 옛 계산이 섞임 ' + code); if (v !== 'volleyball-v1') ok(!pic.length, v + ' 옛 그림이 섞임 ' + pic);
    await d.install(); const next = await d.open(); ok([...next].every(([f, b]) => sum(b) === sum(to.get(f))), v + ' 다시 열면 모두 새것'); d.online = false; ok((await d.open()).size === got.size, v + '에서 바뀐 뒤 인터넷 없이');
    console.log(ref, v, '→', to.get('sw.js').toString().match(/volleyball-v\d+/)[0], '처음 열 때 옛것: 글꼴', font.length, '그림', pic.length, '계산', code.length);
  }
  console.log(`확인 ${good}개, 문제 ${bad}개`); process.exitCode = bad ? 1 : 0;
})().catch(e => { console.log(e.stack); process.exit(1); });
