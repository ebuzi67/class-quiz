/* 맞대결 방: 한 기기가 방을 열고(방장), 다른 기기가 방 번호로 들어와요. 둘만 들어올 수 있어요.
   연결 방법은 바꿔 끼울 수 있어요(발명가 마을, 로봇 코비의 탈출 공장과 같은 방식).
     peer : PeerJS(WebRTC). 가입 없이 기기끼리 바로 이어요. 처음 만날 때만 PeerJS 공개 서버를 거쳐요.
     local: 같은 브라우저의 다른 창끼리(BroadcastChannel). 시험용이에요. 주소 뒤에 ?net=local
   이름과 고른 것, 마스코트 그림(pal.js)은 친구 기기로만 가고 어디에도 저장하지 않아요. */
(function (VB) {
  'use strict';
  var PREFIX = 'pangpang-volleyball-', QUIET = 7000, LINK = 14000;

  // ---------- PeerJS ----------
  var loading = null;
  function lib() { // 맞대결을 할 때만 불러와요
    if (window.Peer) return Promise.resolve(); if (loading) return loading;
    return loading = new Promise(function (ok, no) { var s = document.createElement('script'); s.src = 'lib/peerjs.min.js'; s.onload = function () { if (window.Peer) ok(); else no(); }; s.onerror = no; document.head.appendChild(s); }).catch(function () { loading = null; throw 0; });
  }
  function wrap(dc) {
    var c = { send: function (o) { try { if (dc.open) dc.send(o); } catch (e) { } }, close: function () { try { dc.close(); } catch (e) { } }, onmessage: null, onclose: null }, shut = function () { if (c.onclose) c.onclose(); };
    dc.on('data', function (d) { if (c.onmessage) c.onmessage(d); }); dc.on('close', shut); dc.on('error', shut); return c;
  }
  var peer = {
    host: function (code, h) {
      var p = null, dead = false;
      lib().then(function () {
        if (dead) return; p = new window.Peer(PREFIX + code, { debug: 0 }); p.on('open', function () { h.ready(); }); p.on('connection', function (dc) { var c = wrap(dc); dc.on('open', function () { h.conn(c); }); });
        p.on('error', function (e) { if (!dead && e.type !== 'peer-unavailable') h.error(e.type || 'network'); }); p.on('disconnected', function () { setTimeout(function () { try { if (!dead && !p.destroyed && p.disconnected) p.reconnect(); } catch (e) { } }, 1500); });
      }, function () { h.error('network'); });
      return { close: function () { dead = true; if (p) p.destroy(); } };
    },
    join: function (code, h) {
      var p = null, dead = false, met = false, t = setTimeout(function () { fail(met ? 'link' : 'network'); }, LINK); function fail(w) { if (dead) return; clearTimeout(t); h.error(w); }
      lib().then(function () {
        if (dead) return; p = new window.Peer({ debug: 0 });
        p.on('open', function () { met = true; var dc = p.connect(PREFIX + code, { reliable: false, serialization: 'json' }), c = wrap(dc); dc.on('open', function () { clearTimeout(t); h.open(c); }); });
        p.on('error', function (e) { fail(e.type === 'peer-unavailable' ? 'none' : e.type === 'webrtc' ? 'link' : 'network'); });
      }, function () { fail('network'); });
      return { close: function () { dead = true; clearTimeout(t); if (p) p.destroy(); } };
    }
  };
  // ---------- 같은 브라우저 창끼리 ----------
  var local = {
    host: function (code, h) {
      var bc = new window.BroadcastChannel(PREFIX + code), all = {};
      bc.onmessage = function (ev) { var m = ev.data, c = all[m.from]; if (m.to !== 'host') return; if (m.k === 'open') { c = all[m.from] = { send: function (o) { bc.postMessage({ k: 'd', to: m.from, d: o }); }, close: function () { bc.postMessage({ k: 'close', to: m.from }); delete all[m.from]; } }; bc.postMessage({ k: 'opened', to: m.from }); h.conn(c); } else if (c && m.k === 'd') { if (c.onmessage) c.onmessage(m.d); } else if (c && m.k === 'close') { delete all[m.from]; if (c.onclose) c.onclose(); } };
      setTimeout(function () { h.ready(); }, 30); return { close: function () { for (var k in all) all[k].close(); bc.close(); } };
    },
    join: function (code, h) {
      var bc = new window.BroadcastChannel(PREFIX + code), id = 'L' + Math.random().toString(36).slice(2, 9), shut = false, t = setTimeout(function () { h.error('none'); }, 2500), c = { send: function (o) { if (!shut) bc.postMessage({ k: 'd', from: id, to: 'host', d: o }); }, close: function () { if (shut) return; bc.postMessage({ k: 'close', from: id, to: 'host' }); shut = true; bc.close(); } };
      bc.onmessage = function (ev) { var m = ev.data; if (m.to !== id) return; if (m.k === 'opened') { clearTimeout(t); h.open(c); } else if (m.k === 'd') { if (c.onmessage) c.onmessage(m.d); } else if (m.k === 'close' && c.onclose) c.onclose(); };
      bc.postMessage({ k: 'open', from: id, to: 'host' }); return { close: function () { clearTimeout(t); c.close(); } };
    }
  };
  var wire = /[?&]net=local\b/.test(String((window.location || {}).search || '')) ? local : peer;

  // ---------- 방 ----------
  /* st: off | open(방장이 기다려요) | wait(여는 중, 들어가는 중) | in(둘이 이어졌어요) | lost(끊겨서 다시 잇는 중) | err
     on: start(시작 소식), frame(버튼), pause(true/false), again, bye, back(방장: 친구가 돌아왔어요), sync(점수 맞추기) */
  var R = { st: 'off', role: null, code: '', err: '', friend: null, cfg: { goal: 11, speed: 'slow' }, playing: false, on: {} }, link = null, conn = null, heard = 0, timer = null, retry = null, tries = 0, cid = null, who = null, sent = '', gone = 0, seq = 0, seen = {}, early = null, tagged = '';
  R.use = function (w) { wire = w; };
  function now() { return Date.now(); }
  function ver() { return VB.Duel.print(); }
  // 새로 고침해도 같은 아이로 봐요. 창을 닫으면 잊어요
  function box(v) { try { if (v === undefined) return JSON.parse(window.sessionStorage.getItem('volleyball.room')); if (v === null) window.sessionStorage.removeItem('volleyball.room'); else window.sessionStorage.setItem('volleyball.room', JSON.stringify(v)); } catch (e) { } return null; }
  function mine() { if (!cid) { var o = box(); cid = (o && o.cid) || 'p' + Math.random().toString(36).slice(2, 12); } return cid; }
  R.note = function (keep) { box({ cid: mine(), role: R.role, code: R.code, who: who, cfg: R.cfg, playing: R.playing, keep: keep || null, at: now() }); };
  R.memo = function () { var o = box(); return o && o.playing && /^\d{6}$/.test(o.code) && now() - o.at < 20 * 60000 ? o : null; };
  // 빨리 가려고 차례를 지키지 않는 길로 보내요. 그래서 소식마다 번호를 붙여, 늦게 온 옛 소식은 버려요
  R.send = function (o) { if (!conn) return; if (o.t !== 'f') o.q = ++seq; conn.send(o); };
  function stale(m) { if (m.t === 'f' || m.t === 'hi') return false; if (!(m.q > 0) || m.q <= (seen[m.t] || 0)) return true; seen[m.t] = m.q; return false; }
  R.push = function () { var p = VB.Duel.mine(), s = JSON.stringify(p); if (R.st === 'in' && s !== sent) { sent = s; R.send({ t: 'me', p: p }); } if (R.st === 'in' && conn && tagged !== mark()) hi(); };
  // 1초마다 하는 인사. 내 마스코트 그림의 표를 붙여요
  function mark() { var g = VB.Pal.tag(); return g ? g.i : ''; }
  function hi() { tagged = mark(); conn.send({ t: 'hi', mk: VB.Pal.tag() }); }
  R.setup = function (c) { if (c.goal) R.cfg.goal = VB.Rules.goal(c.goal); if (VB.CFG.SPEED[c.speed]) R.cfg.speed = c.speed; if (R.role === 'host') R.send({ t: 'cfg', c: R.cfg }); };
  function call(n, a) { if (R.on[n]) R.on[n](a); }
  function set(st, err) { R.st = st; R.err = err || ''; }
  function beat() { clearInterval(timer); timer = setInterval(function () { if (R.role === 'host' && R.st === 'lost' && !R.playing && now() - gone > 15000) { R.friend = null; VB.Pal.clear(); who = null; set('open'); } if (!conn) return; // 경기 전에 말없이 나가면 자리를 비워요
    hi(); if (now() - heard > QUIET) drop(conn); }, 1000); }
  function drop(c) { if (!c || c !== conn) return; conn = null; c.onclose = null; c.close(); gone = now(); if (R.st !== 'in') return; set('lost'); call('lost'); if (R.role === 'guest') again(800); }
  function again(ms) { clearTimeout(retry); retry = setTimeout(function () { if (R.role === 'guest' && R.st === 'lost') enter(); }, ms); }
  function common(m) { // 두 쪽이 똑같이 받는 것
    if (m.t === 'hi') VB.Pal.hear(m.mk, R.send); else if (m.t === 'want') VB.Pal.give(m, R.send); else if (m.t === 'part') VB.Pal.take(m, R.send);
    else if (m.t === 'me') { var p = VB.Duel.clean(m.p); if (p) R.friend = p; } else if (m.t === 'f') call('frame', m); else if (m.t === 'pause') call('pause', !!m.on); else if (m.t === 'again') call('again'); else if (m.t === 'sync') call('sync');
    else if (m.t === 'bye') { var c = conn; conn = null; if (c) { c.onclose = null; c.close(); } R.friend = null; VB.Pal.clear(); var was = R.playing; R.playing = false; if (R.role === 'host') { who = null; set('open'); R.note(); } else { shut(); set('off'); box(null); } call('bye', was); }
  }
  // 방장
  R.make = function (o) {
    R.leave(true); R.role = 'host'; tries = 0; set('wait'); who = null; R.cfg = { goal: VB.Store.d.goal, speed: VB.Store.d.speed }; R.code = String(100000 + Math.floor(Math.random() * 900000)); if (o) { R.code = o.code; who = o.who; R.cfg = o.cfg; R.playing = true; } beat(); open(!!o);
  };
  function open(same) {
    link = wire.host(R.code, {
      ready: function () { tries = 0; if (R.st === 'wait') set(R.playing ? 'lost' : 'open'); },
      error: function (type) {
        if (type === 'unavailable-id') { link.close(); if (!same) R.code = String(100000 + Math.floor(Math.random() * 900000)); if (++tries > 12) { set('err', 'network'); return; } setTimeout(function () { if (R.role === 'host' && R.st === 'wait') open(same); }, same ? 2500 : 50); }
        else if (R.st === 'wait') { link.close(); set('err', 'network'); }
      },
      conn: function (c) {
        var known = false; c.onmessage = function (m) {
          if (!m || typeof m !== 'object') return; heard = c === conn ? now() : heard;
          if (m.t === 'hello' && !known) {
            var p = VB.Duel.clean(m.p), id = String(m.id || '').slice(0, 40), no = m.v !== ver() ? 'ver' : !p || !id || (conn && who !== id) ? 'full' : '';
            if (no) { c.send({ t: 'no', why: no }); setTimeout(c.close, 600); return; }
            known = true; var old = conn; conn = c; seen = {}; if (old) { old.onclose = null; old.close(); } heard = now(); if (who !== id) VB.Pal.clear(); who = id; R.friend = p; set('in'); sent = JSON.stringify(VB.Duel.mine()); c.send({ t: 'welcome', p: VB.Duel.mine(), c: R.cfg, run: R.playing }); hi(); if (R.playing) call('back'); else call('join'); R.note(R.keep); return;
          }
          if (c === conn && !stale(m)) common(m);
        }; c.onclose = function () { drop(c); };
      }
    });
  }
  // 들어가는 아이
  R.enter = function (code, back) { R.leave(true); R.role = 'guest'; R.code = code; R.playing = !!back; set(back ? 'lost' : 'wait'); beat(); enter(); };
  function enter() {
    if (link) link.close(); var L = link = wire.join(R.code, {
      open: function (c) {
        if (L !== link) { c.close(); return; } conn = c; seen = {}; early = null; heard = now();
        c.onmessage = function (m) {
          if (!m || typeof m !== 'object' || c !== conn) return; heard = now();
          if (m.t === 'welcome') { var p = VB.Duel.clean(m.p); if (!p) return; R.friend = p; if (m.c) R.setup(m.c); R.playing = !!m.run; set('in'); sent = JSON.stringify(VB.Duel.mine()); R.note(); hi(); call('join'); if (early) { m = early; early = null; call('start', m); } }
          else if (m.t === 'no') { var w = m.why === 'ver' ? 'ver' : 'full'; conn = null; shut(); set('err', w); call('fail'); }
          else if (stale(m)) return; else if (m.t === 'cfg' && m.c) R.setup(m.c); else if (m.t === 'start') { if (R.st === 'in') call('start', m); else early = m; } else common(m);
        }; c.onclose = function () { drop(c); };
        c.send({ t: 'hello', v: ver(), id: mine(), p: VB.Duel.mine() });
      },
      error: function (type) { if (L !== link) return; if (R.st === 'lost') { again(2500); return; } shut(); set('err', type); call('fail'); }
    });
  }
  function shut() { clearInterval(timer); clearTimeout(retry); if (link) link.close(); link = null; conn = null; }
  R.leave = function (quiet) { if (conn) { conn.onclose = null; R.send({ t: 'bye' }); } var L = link; link = null; conn = null; clearInterval(timer); clearTimeout(retry); if (L) setTimeout(function () { L.close(); }, 300); R.friend = null; VB.Pal.clear(); R.playing = false; R.keep = null; who = null; sent = ''; set('off'); if (!quiet) { R.role = null; box(null); } };
  VB.Room = R;
})(this.VB = this.VB || {});
