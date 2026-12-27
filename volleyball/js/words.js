/* 화면의 말은 여기 한 곳에 모아요. 4학년이 아는 쉬운 말로 짧게. */
(function (VB) {
  'use strict';
  function bat(w) { var c = String(w).charCodeAt(String(w).length - 1); if (c >= 48 && c <= 57) return '013678'.indexOf(String.fromCharCode(c)) >= 0; return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 > 0; }
  function j(w, a, b) { return w + (bat(w) ? a : b); }       // j('솔', '이', '가') → 솔이
  var W = {
    j: j,
    title: ['팡팡', '배구단'],
    skill: { serve: '서브', rec: '받기', set: '올리기', atk: '때리기', block: '막기', dig: '빠른 공 받기' },
    real: { serve: '서브', rec: '리시브', set: '토스', atk: '스파이크', block: '블로킹', dig: '디그' },
    short: { serve: '공을 넘겨 시작해요', rec: '날아온 공을 받아요', set: '때리기 좋게 띄워요', atk: '뛰어올라 때려요', block: '네트 위에서 막아요', dig: '빠른 공을 살려요' },
    speed: { slow: '천천히', normal: '보통', real: '진짜처럼' },
    speedSub: { slow: '선수가 도와줘요', normal: '절반만 도와줘요', real: '내가 다 움직여요' },
    goal: { 11: '11점', 25: '25점' }, goalSub: { 11: '짧은 경기', 25: '진짜 경기처럼' },
    kind: { hard: '세게', deep: '깊게', tip: '살짝' },
    // 연습 시작할 때 볼 곳 하나
    look: { serve: '노란 표시가 과녁에 오면 손을 떼요', rec: '고리가 작아져 딱 맞을 때 공을 눌러요', set: '공이 이마 위로 올 때 공을 눌러요', atk: '먼저 점프! 고리가 맞으면 공을 눌러요', block: '상대가 뛰면 바로 다음에 점프!', dig: '때리는 팔을 보고 먼저 움직여요' },
    keys: { serve: ['스페이스를 누르고 있다가 떼요', '공 버튼을 누르고 있다가 떼요'], rec: ['← → 로 움직이고, 스페이스', '◀ ▶ 로 움직이고, 공 버튼'], set: ['스페이스', '공 버튼'], atk: ['↑ 점프, 스페이스로 때리기', '점프 버튼, 공 버튼'], block: ['↑ 점프', '점프 버튼'], dig: ['← → 로 움직이고, 스페이스', '◀ ▶ 로 움직이고, 공 버튼'] },
    // 끝나면 두 줄: 게임에서 익힌 것, 진짜 배구에서 중요한 것
    learned: {
      serve: ['힘을 맞춰 원하는 곳에 보내기', '손바닥 아래 두툼한 곳으로 치기'],
      rec: ['공이 올 자리로 먼저 가기', '엄지를 나란히 모아 팔로 받기'],
      set: ['공이 이마 위로 오는 때 맞추기', '눈높이보다 위에서 손끝으로 치기'],
      atk: ['뛰는 때와 치는 때 맞추기', '왼발, 오른발 왼발로 뛰어 들어가기'],
      block: ['상대가 뛴 다음에 뛰기', '손가락을 넓게 펴고 네트에 닿지 않기'],
      dig: ['팔을 보고 미리 움직이기', '무릎을 굽혀 몸을 낮추기']
    },
    learnedLeft: '오른발, 왼발 오른발로 뛰어 들어가기',
    coach: '몸으로 하는 자세는 체육관에서 어른이나 코치와 함께 배워요.',
    role: { 공격수: '공격수, 때려요', 세터: '세터, 올려요', 블로커: '블로커, 막아요', 수비수: '수비수, 받아요' },
    style: { 높이: '네트 위에서 강해요', 힘: '세게 때려요', 끈기: '끝까지 받아 내요', 꾀: '빈 곳을 잘 찾아요' },
    habit: { hard: '세게 때리는 것을 좋아해요', deep: '뒤쪽 깊은 곳을 노려요', tip: '살짝 넘기는 것을 좋아해요' },
    stat: { 힘: '힘', 높이: '높이', 수비: '받기', 눈치: '눈치' },
    pop: { perfect: '딱 맞았어요!', good: '좋아요!', early: '조금 일찍!', late: '조금 늦게!', far: '공이 멀어요!', nojump: '점프하고 쳐요!', miss: '놓쳤어요!', save: '친구가 살렸어요!', block: '막았어요!', touchBlock: '손에 맞았어요!', jump: '점프!', now: '지금!' }
  };

  // 맞대결에서 이어지지 않을 때: 무슨 일인지, 무엇을 하면 되는지
  W.net = {
    none: ['그 번호의 방이 없어요.', '번호를 다시 보고, 친구 화면에 방이 열려 있는지 봐요.'],
    full: ['이 방에는 벌써 두 명이 있어요.', '새 방을 만들어서 만나 봐요.'],
    ver: ['두 기기의 앱이 서로 달라요.', '두 기기 모두 앱을 닫았다가 다시 열어 봐요.'],
    link: ['방은 있는데 두 기기가 이어지지 않아요.', '두 기기를 같은 와이파이나 휴대폰 핫스팟에 이어 봐요.'],
    network: ['인터넷에 이어지지 않았어요.', '인터넷을 확인하고 다시 해 봐요.']
  };
  // 연습 한 번이 끝났을 때의 한 문장. 틀렸다는 말 대신 고칠 것 하나
  W.drill = function (skill, r) {
    if (r.good) {
      if (skill === 'atk') return r.kind === 'deep' ? '뒤쪽 깊은 곳에 떨어졌어요!' : r.kind === 'tip' ? '살짝 넘겨서 앞에 떨어뜨렸어요!' : '세게 잘 때렸어요!';
      return { serve: '과녁에 들어갔어요!', rec: '세터 머리 위로 잘 보냈어요!', set: '때리기 좋게 떴어요!', block: '네트 위에서 막았어요!', dig: '빠른 공을 살렸어요!' }[skill];
    }
    if (skill === 'serve') return r.short ? '힘이 조금 모자랐어요. 더 오래 눌러 봐요.' : r.long ? '너무 멀리 갔어요. 조금 일찍 떼 봐요.' : r.d < 0 ? '과녁보다 가까웠어요. 조금 더 오래 눌러요.' : '과녁보다 멀었어요. 조금 일찍 떼요.';
    if (skill === 'block') return r.err === null ? '상대가 뛰는 것을 보고 바로 점프해요.' : r.err < 0 ? '조금 일찍 뛰었어요. 상대가 뛴 다음에 뛰어요.' : '조금 늦게 뛰었어요. 상대가 뛰면 바로 뛰어요.';
    if (r.far) return r.far > 0 ? '공이 더 오른쪽이었어요. 오른쪽으로 가서 쳐요.' : '공이 더 왼쪽이었어요. 왼쪽으로 가서 쳐요.';
    if (r.nojump) return '먼저 점프하고, 공중에서 공을 쳐요.';
    if (r.none) return skill === 'atk' ? '고리가 노란 줄에 딱 맞을 때 공을 눌러요.' : '고리가 작아지면 공을 눌러요.';
    if (r.out) return '공이 선 밖으로 나갔어요. 딱 맞는 때를 노려 봐요.';
    if (r.net) return '공이 네트에 걸렸어요. 조금 일찍 쳐 봐요.';
    if (r.err < 0) return skill === 'atk' ? '조금 일찍 쳤어요. 공이 내려올 때까지 기다려요.' : '조금 일찍 눌렀어요. 공을 끝까지 봐요.';
    if (r.err > 0) return '조금 늦었어요. 고리가 맞는 순간 바로 눌러요.';
    return '아깝다! 한 번 더 해 봐요.';
  };

  // 점수가 난 까닭: 첫 줄은 무슨 일, 둘째 줄은 왜
  function who(p) { return p.info.no + '번 ' + p.info.name; }
  W.who = who;
  W.why = function (m, pt) {
    var h = pt.hit, p = pt.who, n = p ? who(p) : '', a = '', b = '', H = pt.hole, L = h && h.block, where = { back: '뒤쪽', front: '앞쪽', mid: '가운데' }[H.where];
    var emp = H.d > 1.7 ? where + '이 비어 있었어요.'.replace('이', where === '가운데' ? '가' : '이') : H.near ? H.near.info.name + (bat(H.near.info.name) ? '이' : '가') + ' 한 발 모자랐어요.' : '';
    switch (pt.why) {
      case 'kill': case 'tip': case 'free':
        a = pt.why === 'tip' ? j(n, '이', '가') + ' 살짝 넘겼어요!' : pt.why === 'free' ? j(n, '이', '가') + ' 넘긴 공이 떨어졌어요!' : j(n, '이', '가') + (h.kind === 'deep' ? ' 깊게 때렸어요!' : ' 세게 때렸어요!');
        b = (h.skill === 'atk' && h.kind !== 'tip' && L ? (L.jt < 0 ? '막는 선수가 뛰지 못했고, ' : L.jt < 0.24 ? '막는 선수가 늦게 뛰었고, ' : L.jt > 0.56 ? '막는 선수가 일찍 뛰었고, ' : '') : '') + emp; break;
      case 'forced': a = j(n, '이', '가') + (h.kind === 'tip' ? ' 살짝 넘겨 점수!' : h.kind === 'free' ? ' 넘긴 공이 점수!' : h.skill === 'block' ? ' 막은 공이 점수!' : ' 때린 공이 점수!'); b = '받은 공이 엉뚱한 곳으로 튀었어요.'; break;
      case 'ace': a = j(n, '이', '가') + ' 서브로 점수!'; b = m.last.shank ? '받은 공이 엉뚱한 곳으로 튀었어요.' : emp; break;
      case 'block': a = j(n, '이', '가') + ' 네트 위에서 막았어요!'; b = h.victim ? h.victim.info.name + '의 공이 손에 맞고 도로 떨어졌어요.' : ''; break;
      case 'atkOut': a = j(n, '이', '가') + (h.skill === 'over' ? ' 넘긴' : ' 때린') + ' 공이 선 밖으로 나갔어요.'; b = '선에 닿으면 들어온 공이에요.'; break;
      case 'atkNet': a = j(n, '이', '가') + ' 때린 공이 네트에 걸렸어요.'; b = ''; break;
      case 'serveOut': a = n + '의 서브가 선 밖으로 나갔어요.'; break;
      case 'serveNet': a = n + '의 서브가 네트에 걸렸어요.'; break;
      case 'blockOut': if (h.skill === 'atk') { a = j(who(h.p), '이', '가') + ' 때린 공이 손에 맞고 나갔어요!'; b = j(n, '이', '가') + ' 뻗은 손끝에 스쳤어요.'; break; } a = '막은 공이 선 밖으로 나갔어요.'; b = n + '의 손에 맞고 나갔어요.'; break;
      default: a = '공이 바닥에 떨어졌어요.'; b = emp;
    }
    return [a, b];
  };
  // 비디오 판독: 무엇을 보나요, 결과는, 판정은
  W.call = { ask: '비디오 판독 부탁해요!', line: '선에 닿았을까요?', touch: '손끝에 맞았을까요?', yesLine: '선에 닿았어요. 들어온 공!', noLine: '선 밖이에요. 나간 공!', yesTouch: '손끝에 스쳤어요!', noTouch: '손에 닿지 않았어요!' };
  W.callWhen = '아슬아슬하게 점수를 잃으면 비디오 판독 단추가 나와요';
  W.verdict = function (m, o) { var t = m.teams[o.team].name; return o.changed ? ['판정이 바뀌었어요!', j(t, '이', '가') + ' 점수를 얻어요. 판독 횟수는 그대로예요.'] : ['처음 판정이 맞아요!', j(t, '은', '는') + ' 이제 판독을 ' + (m.left[o.team] ? m.left[o.team] + '번 더 부를 수 있어요.' : '부를 수 없어요.')]; };
  // 작전 셋: 이름, 무엇을 잘하나, 고른 뒤 감독님 말(비는 곳)
  W.plan = [null, { n: '뒤 지키기', s: '깊은 공을 잘 받아요', c: '앞쪽이 비니까 짧은 공을 조심해요.' }, { n: '앞 지키기', s: '짧은 공을 잘 받아요', c: '뒤쪽이 비니까 깊은 공을 조심해요.' }, { n: '벽 세우기', s: '둘이 함께 뛰어 막아요', c: '살짝 넘어오는 공을 조심해요.' }];
  // 테크니컬 타임에 감독님이 해 주는 말. 이 경기에서 정말 나온 것만 말해요. at: 작전판에 그릴 자리
  W.coachTips = function (m, t) {
    var o = 1 - t, L = [], me = m.score[t], you = m.score[o], cnt = function (a) { var c = { back: 0, front: 0, mid: 0 }, n = 0, k; a.forEach(function (w) { c[w]++; n++; }); k = c.back >= c.front && c.back >= c.mid ? 'back' : c.front >= c.mid ? 'front' : 'mid'; return n > 1 && c[k] > 1 ? { k: k, n: c[k] } : null; };
    var th = cnt(m.spots[o]), us = cnt(m.spots[t]), a = m.aim[o], st = m.hu[t] && m.stats[t].atk, rec = m.coach(t);
    // 먼저 감독님이 권하는 작전과 그 까닭, 다음은 지난 작전이 어땠는지
    L.push([null, ['뒤쪽으로 오는 공이 많아요.', '뒤 지키기는 어때요?'], ['앞쪽으로 오는 공이 많아요.', '앞 지키기는 어때요?'], us && us.k === 'mid' || a.hard > 3 ? ['가운데로 오는 센 공이 많아요.', '벽 세우기는 어때요?'] : ['함께 막으면 든든해요.', '벽 세우기는 어때요?']][rec].concat({ side: 0, k: ['', 'back', 'front', 'mid'][rec] }));
    if (m.tac[t] && m.tacN[t]) L.push([W.plan[m.tac[t]].n + '로 ' + m.tacN[t] + '번 성공했어요!', '다들 정말 잘 움직였어요.']);
    else L.push(me > you ? ['잘하고 있어요!', '하던 대로 차근차근 해요.'] : ['괜찮아요, 아직 많이 남았어요!', '한 점씩 따라가 봐요.']);
    if (th) L.push({ back: ['상대 뒤쪽에 ' + th.n + '번 떨어졌어요.', '깊게 때려 뒤쪽을 노려요.'], front: ['상대 앞쪽에 ' + th.n + '번 떨어졌어요.', '살짝 넘겨 앞쪽을 노려요.'], mid: ['상대 가운데에 ' + th.n + '번 떨어졌어요.', '가운데로 세게 때려요.'] }[th.k].concat({ side: 1, k: th.k }));
    if (st && st[0] > 2 && st[2] + st[3] > 1) L.push(st[2] > st[3] ? ['때릴 때 조금 일찍 쳤어요.', '공이 내려올 때까지 기다려요.'] : ['때릴 때 조금 늦게 쳤어요.', '고리가 딱 맞을 때 바로 쳐요.']);
    [['물도 마시고 숨도 골라요.', '어깨에 힘을 빼면 더 잘돼요.'], ['공을 받으면 이름을 불러 줘요.', '서로 말하면 부딪히지 않아요.']].forEach(function (x) { if (L.length < 3) L.push(x); }); return L.slice(0, 3);
  };
  // 구경할 때 작전 한 줄
  W.tactic = function (m, e) {
    var t = m.teams[e.team].name;
    switch (e.kind) {
      case 'often': return j(t, '은', '는') + ' ' + { hard: '세게 때리기를 좋아해요', deep: '뒤쪽을 자주 노려요', tip: '살짝 넘기기를 자주 해요' }[e.aim] + ' (' + e.of + '번에 ' + e.n + '번)';
      case 'coverBack': return who(e.p) + ', 깊은 공을 받으러 뒤로 가요';
      case 'coverFront': return who(e.p) + ', 짧은 공을 받으러 앞으로 가요';
      case 'coverMid': return who(e.p) + ', 센 공을 받으러 가운데로 가요';
      case 'toBlock': return who(e.p) + ', 높은 공을 막으러 가요';
    }
    return '';
  };
  W.best = function (b) {
    if (!b) return ['끝까지 뛰었어요!', ''];
    var n = b.me ? '내가 ' : b.no + '번 ' + j(b.name, '이 ', '가 ');
    var a = b.skill === 'block' ? n + '네트 위에서 막은 순간!' : b.skill === 'serve' ? n + '서브로 점수를 낸 순간!' : n + { hard: '세게 때린', deep: '깊게 때린', tip: '살짝 넘긴', free: '공을 넘긴' }[b.kind || 'free'] + ' 순간!';
    return [a, b.last ? '이 공으로 경기가 끝났어요.' : b.rally >= 12 ? '공이 ' + b.rally + '번이나 오간 뒤였어요.' : b.score[0] + ' 대 ' + b.score[1] + '이 된 공이에요.'];
  };
  VB.W = W;
})(this.VB = this.VB || {});
