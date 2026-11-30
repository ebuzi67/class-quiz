// 동시 접속 시험: 가짜 학생 25명(+결석 2명) × 세 가지 방식. "선물을 못 받은 아이 0명"을 확인해요.
// 실행: node e2e/bots.cjs <주소> ['&emu=1' | '&real=1']   (dev 서버가 켜져 있어야 해요)
const { chromium } = require('playwright');

const N = 25;            // 들어오는 학생
const ROSTER = 27;       // 명단 (2명은 오늘 결석)
const names = Array.from({ length: ROSTER }, (_, i) => `학생${String(i + 1).padStart(2, '0')}`);
const sid = (i) => `s${String(i + 1).padStart(2, '0')}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const [base, extra = '&emu=1'] = process.argv.slice(2);
  const only = process.env.MODES ? process.env.MODES.split(',') : ['random', 'manito', 'choose'];
  const browser = await chromium.launch();
  let fails = 0;
  const ok = (c, m) => { if (!c) fails++; console.log(c ? 'OK ' : 'FAIL', m); };
  const errors = [];

  async function botPage(tag) {
    const ctx = await browser.newContext();
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(`${tag}: ${e}`));
    await p.goto(`${base}e2e/bot.html?${extra.slice(1)}`);
    await p.evaluate(() => window.B.ready);
    return p;
  }

  // 한 번만 만들어 두고 방식마다 다시 써요 (각자 다른 로그인)
  const t0 = Date.now();
  const teacher = await botPage('선생님');
  const bots = await Promise.all(Array.from({ length: N }, (_, i) => botPage(sid(i))));
  console.log(`   가짜 학생 ${N}명 + 선생님 로그인: ${((Date.now() - t0) / 1000).toFixed(1)}초`);

  async function runMode(mode) {
    console.log(`\n── ${mode === 'random' ? '무작위' : mode === 'manito' ? '마니또' : '직접 선택'} ──`);
    const T = Date.now();
    // 1) 학급 만들기 + 결석 2명
    const code = await teacher.evaluate(async ({ mode, names }) => {
      const { net, db } = window.B;
      const roster = net.parseRoster(names.join('\n'));
      const c = await net.createClass(db, { name: `봇시험-${mode}`, grade: 5, easy: false, mode, sendMax: mode === 'choose' ? 2 : 1, cap: 3, roster, pin: '246810' });
      await net.setAbsent(db, c, 's26', true);
      await net.setAbsent(db, c, 's27', true);
      return c;
    }, { mode, names });
    // 2) 25명이 동시에 이름 고르기 + 돌아다니기
    const claimed = await Promise.all(bots.map((p, i) => p.evaluate(async ({ code, s }) => {
      const { net, db } = window.B;
      const okc = await net.claimName(db, code, s);
      await net.setLook(db, code, s, { hat: '#D63B33', scarf: '#2F5DA8' });
      window.B.walk(code, s);
      return okc;
    }, { code, s: sid(i) })));
    ok(claimed.every(Boolean), `25명이 동시에 이름을 골랐어요 (${claimed.filter(Boolean).length}/25)`);
    // 같은 이름을 다른 기기가 고르면 막혀요
    const dup = await teacher.evaluate(async (code) => window.B.net.claimName(window.B.db, code, 's03'), code);
    ok(dup === false, '이미 들어온 이름은 다른 기기가 못 골라요');

    const present = Array.from({ length: N }, (_, i) => sid(i)); // s01~s25
    let senders = present;
    if (mode !== 'choose') {
      // 3) 짝 정하기 → 그 뒤 s25가 조퇴(결석 처리) → 고리 다시 잇기
      const res = await teacher.evaluate(async ({ code, present }) => {
        const { net, db, logic } = window.B;
        let a = logic.makeCircle(present);
        const p1 = logic.checkAssignment(a, present);
        await net.writeAssign(db, code, a);
        await net.setAbsent(db, code, 's25', true);
        const r = logic.removeFromCircle(a, 's25', new Set());
        a = r.assign;
        await net.writeAssign(db, code, a);
        return { p1, p2: logic.checkAssignment(a, present.filter((s) => s !== 's25')), assign: a };
      }, { code, present });
      ok(!res.p1.length && !res.p2.length, '짝 정하기 → s25 조퇴 후에도 24명이 한 바퀴');
      senders = present.filter((s) => s !== 's25');
      bots[24].evaluate(() => window.B.stop());
      // 4) 24명이 거의 동시에 보내기
      const sent = await Promise.all(senders.map((s, i) => bots[i].evaluate(async ({ code, s }) => {
        const { net, db } = window.B;
        await new Promise((r) => setTimeout(r, Math.random() * 2500));
        const to = await db.get(`${net.cls(code)}/assign/${s}`);
        const r = await net.sendGift(db, code, s, window.B.gift(to, s));
        return { ok: r.ok, reason: r.reason, to };
      }, { code, s })));
      ok(sent.every((r) => r.ok), `24명 모두 보냈어요 (${sent.filter((r) => r.ok).length}/24)`);
      const again = await bots[0].evaluate(async (code) => { const { net, db } = window.B; const to = await db.get(`${net.cls(code)}/assign/s01`); return (await net.sendGift(db, code, 's01', window.B.gift(to, 's01'))).reason; }, code);
      ok(again === 'nomore', '한 명은 한 번만 보내요');
      const cheat = await bots[1].evaluate(async (code) => { const { net, db } = window.B; const mine = await db.get(`${net.cls(code)}/assign/s02`); const other = mine === 's05' ? 's06' : 's05'; return (await net.sendGift(db, code, 's02', window.B.gift(other, 's02'), { tries: 1 })).ok; }, code);
      ok(cheat === false, '정해진 짝이 아닌 친구에게는 못 보내요(서버가 거절)');
    } else {
      // 3) 직접 선택: 인기 친구(s01)에게 몰리게 → 상한 3, 동시에 보내도 넘지 않아요
      await teacher.evaluate(async (code) => { const { net, db } = window.B; await net.setAbsent(db, code, 's25', true); }, code);
      senders = present.filter((s) => s !== 's25');
      bots[24].evaluate(() => window.B.stop());
      const round1 = await Promise.all(senders.map((s, i) => bots[i].evaluate(async ({ code, s }) => {
        const { net, db, logic } = window.B;
        await new Promise((r) => setTimeout(r, Math.random() * 1500));
        const c = net.cls(code);
        for (let k = 0; k < 8; k++) {
          const [roster, recv, meta] = await Promise.all([db.get(`${c}/roster`), db.get(`${c}/recv`), db.get(`${c}/meta`)]);
          const friends = Object.keys(roster).filter((x) => x !== s && !roster[x].absent).map((x) => ({ sid: x, name: roster[x].name }));
          // 절반은 인기 친구에게, 나머지는 화면 맨 위 친구에게
          const list = logic.sortChooseList(friends, { recv: recv || {}, cap: meta.cap, seed: s }); // 학생 화면과 똑같이
          const pick = Math.random() < 0.5 && s !== 's01' ? 's01' : list[0].sid;
          const r = await net.sendGift(db, code, s, window.B.gift(pick, s));
          if (r.ok) return { ok: true, to: pick, tries: k + 1 };
          if (r.reason === 'nomore') return { ok: false, reason: 'nomore' };
        }
        return { ok: false, reason: 'gaveup' };
      }, { code, s })));
      ok(round1.every((r) => r.ok), `24명이 한 개씩 보냈어요 (${round1.filter((r) => r.ok).length}/24, 다시 고른 횟수 ${round1.reduce((a, r) => a + (r.tries || 0) - 1, 0)})`);
      // 4) 채워주기: 0개인 친구 → 덜 보낸 학생에게 알림 → 그 학생이 보내요 (최대 3바퀴)
      for (let round = 1; round <= 3; round++) {
        const plan = await teacher.evaluate(async ({ code }) => {
          const { net, db, logic } = window.B;
          const c = net.cls(code);
          const [roster, gifts, sentBy, meta] = await Promise.all([db.get(`${c}/roster`), db.get(`${c}/gifts`), db.get(`${c}/sentBy`), db.get(`${c}/meta`)]);
          const pres = Object.keys(roster).filter((s) => !roster[s].absent);
          const recv = {}; for (const g of Object.values(gifts || {})) recv[g.to] = (recv[g.to] || 0) + 1;
          const sentCount = {}, sentTo = {};
          for (const s of pres) { const gids = Object.values((sentBy || {})[s] || {}); sentCount[s] = gids.length; sentTo[s] = new Set(gids.map((g) => gifts[g]?.to)); }
          const zero = pres.filter((s) => !recv[s]);
          const out = [];
          const busy = new Set();
          for (const z of zero) {
            const h = logic.pickHelpers({ present: pres, zero: z, sentCount, sentTo, sendMax: meta.sendMax, max: 5 }).find((x) => !busy.has(x));
            if (!h) continue;
            busy.add(h);
            await net.sendNudges(db, code, [h], z);
            out.push([h, z]);
          }
          return { zero, out };
        }, { code });
        console.log(`   채워주기 ${round}바퀴: 0개 ${plan.zero.length}명 → 알림 ${plan.out.length}개`);
        if (!plan.zero.length) break;
        await Promise.all(plan.out.map(([h]) => bots[+h.slice(1) - 1].evaluate(async ({ code, h }) => {
          const { net, db } = window.B;
          const n = await db.get(`${net.cls(code)}/nudges/${h}`);
          return net.sendGift(db, code, h, window.B.gift(n.friend, h));
        }, { code, h })));
      }
    }
    // 5) 그래도 0개인 친구는 산타 선생님 선물
    const fin = await teacher.evaluate(async ({ code }) => {
      const { net, op, db } = window.B;
      const c = net.cls(code);
      let [roster, gifts] = await Promise.all([db.get(`${c}/roster`), db.get(`${c}/gifts`)]);
      const zero = op.zeroReceivers(roster, gifts);
      for (const z of zero) await net.sendTeacherGift(db, code, z, { items: ['star'], text: '고마웠어! — 산타 선생님' });
      [roster, gifts] = await Promise.all([db.get(`${c}/roster`), db.get(`${c}/gifts`)]);
      const recvNode = (await db.get(`${c}/recv`)) || {};
      const count = {}; for (const g of Object.values(gifts)) count[g.to] = (count[g.to] || 0) + 1;
      const meta = await db.get(`${c}/meta`);
      return { santa: zero.length, zeroAfter: op.zeroReceivers(roster, gifts), count, recvNode, total: Object.keys(gifts).length, cap: meta.cap, absentGot: ['s25', 's26', 's27'].filter((s) => count[s]) };
    }, { code });
    console.log(`   선물 ${fin.total}개, 산타 선생님 선물 ${fin.santa}개`);
    ok(fin.zeroAfter.length === 0, `못 받은 아이 0명 (출석 ${N - 1}명 모두 받음)`);
    ok(Object.keys(fin.count).every((s) => fin.count[s] === fin.recvNode[s]), '받은 수 카운터(recv)가 실제 선물 수와 같아요');
    ok(fin.absentGot.length === 0, '결석·조퇴한 친구에게 간 선물 없음');
    if (mode === 'choose') ok(Object.values(fin.count).every((n) => n <= fin.cap), `동시에 몰려도 상한(${fin.cap}개)을 넘은 친구 없음 (최대 ${Math.max(...Object.values(fin.count))}개)`);
    else ok(Object.values(fin.count).every((n) => n === 1) && fin.santa === 0, '모두 정확히 1개씩 받았어요(산타 선생님 선물 없이)');
    // 6) 열기 전에는 받은 편지를 못 읽어요 → 열기 → 모두 자기 편지를 읽어요
    const early = await bots[2].evaluate(async (code) => { const { net, db } = window.B; const gifts = await db.get(`${net.cls(code)}/gifts`); const mine = Object.keys(gifts).find((g) => gifts[g].to === 's03'); try { await db.get(`${net.cls(code)}/letters/${mine}`); return 'read'; } catch { return 'denied'; } }, code);
    ok(early === 'denied', '선물 열기 전에는 받은 편지를 못 읽어요');
    await teacher.evaluate(async (code) => window.B.op.startOpening(window.B.db, code), code);
    await sleep(6500);
    const reads = await Promise.all(senders.map((s, i) => bots[i].evaluate(async ({ code, s, mode }) => {
      const { net, db } = window.B;
      const c = net.cls(code);
      const gifts = await db.get(`${c}/gifts`);
      const mine = Object.keys(gifts).filter((g) => gifts[g].to === s);
      let good = 0;
      for (const g of mine) {
        const L = await db.get(`${c}/letters/${g}`);
        if (L && (L.from === 'teacher' || L.text === `${L.from}가 ${s}에게 보내는 편지`)) good++;
      }
      const late = await net.sendGift(db, code, s, window.B.gift(s === 's01' ? 's02' : 's01', s), { tries: 1 });
      return { n: mine.length, good, lateBlocked: !late.ok };
    }, { code, s, mode })));
    ok(reads.every((r) => r.n > 0 && r.good === r.n), `선물 열기 뒤 ${reads.length}명 모두 자기 편지를 읽었어요${mode === 'manito' ? '(보낸 사람 = 마니또 확인)' : ''}`);
    ok(reads.every((r) => r.lateBlocked), '열린 뒤에는 아무도 새 선물을 못 보내요');
    // 정리
    await Promise.all(bots.map((p) => p.evaluate(() => window.B.stop())));
    const w = await Promise.all(bots.map((p) => p.evaluate(() => ({ w: window.B.writes, e: window.B.writeErr }))));
    const W = w.reduce((a, x) => a + x.w, 0), E = w.reduce((a, x) => a + x.e, 0);
    ok(E === 0, `위치 보내기 ${W}번, 실패 ${E}번`);
    await teacher.evaluate(async (code) => window.B.db.remove(window.B.net.cls(code)), code);
    // 다음 방식을 위해 기기별 세션 기록을 비워요
    await Promise.all(bots.map((p) => p.evaluate(() => { window.B.writes = 0; window.B.writeErr = 0; })));
    console.log(`   걸린 시간 ${((Date.now() - T) / 1000).toFixed(1)}초`);
  }

  for (const m of only) await runMode(m);
  console.log(errors.length ? '\nERR\n' + errors.slice(0, 5).join('\n') : '');
  console.log(fails ? `\n${fails}개 실패` : '\n모두 통과');
  await browser.close();
  process.exit(fails ? 1 : 0);
})();
