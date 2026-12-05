// 함께 모드 연결
// 선생님 기기(전자칠판)가 "방장"이 되고, 학생 태블릿은 입장 코드(숫자 4개)로 방장에게 연결해요.
// village/js/net.js와 같은 방식이에요.
//   peer  : PeerJS(WebRTC). 가입 없이 기기끼리 바로 연결해요. 기본값.
//   local : 같은 브라우저의 다른 탭끼리(BroadcastChannel). 시험용이에요. 주소 뒤에 ?net=local
// 짝꿍끼리 주고받는 소식도 모두 방장을 거쳐서 가요.
"use strict";

const Net = (() => {
  const PREFIX = "escape-factory-";
  const PING = 4000;          // 학생이 "나 여기 있어요"를 보내는 간격
  const TIMEOUT = 15000;      // 이만큼 소식이 없으면 끊긴 것으로 봐요

  // ───────────── 전송: PeerJS ─────────────
  function wrapPeerConn(dc) {
    const conn = { id: dc.peer, send: (o) => { try { if (dc.open) dc.send(o); } catch (e) {} }, close: () => { try { dc.close(); } catch (e) {} }, onmessage: null, onclose: null, onopen: null };
    dc.on("data", (d) => conn.onmessage && conn.onmessage(d));
    dc.on("close", () => conn.onclose && conn.onclose());
    dc.on("error", () => conn.onclose && conn.onclose());
    dc.on("open", () => conn.onopen && conn.onopen());
    return conn;
  }
  const peerTransport = {
    host(code, h) {
      if (typeof Peer === "undefined") { h.onError("nolib"); return { close() {} }; }
      const peer = new Peer(PREFIX + code, { debug: 0 });
      peer.on("open", () => h.onReady());
      peer.on("connection", (dc) => { const c = wrapPeerConn(dc); dc.on("open", () => h.onConn(c)); });
      peer.on("error", (e) => h.onError(e.type || "error"));
      peer.on("disconnected", () => { try { peer.reconnect(); } catch (e) {} });
      return { close: () => peer.destroy() };
    },
    join(code, h) {
      if (typeof Peer === "undefined") { h.onError("nolib"); return { close() {} }; }
      const peer = new Peer({ debug: 0 });
      const timer = setTimeout(() => h.onError("timeout"), 12000);
      peer.on("open", () => {
        const dc = peer.connect(PREFIX + code, { reliable: true, serialization: "json" });
        const conn = wrapPeerConn(dc);
        conn.onopen = () => { clearTimeout(timer); h.onOpen(conn); };
      });
      peer.on("error", (e) => { clearTimeout(timer); h.onError(e.type || "error"); });
      return { close: () => { clearTimeout(timer); peer.destroy(); } };
    }
  };

  // ───────────── 전송: 같은 브라우저 탭끼리 (시험용) ─────────────
  const localTransport = {
    host(code, h) {
      const bc = new BroadcastChannel(PREFIX + code);
      const conns = new Map();
      bc.onmessage = (ev) => {
        const m = ev.data;
        if (m.to && m.to !== "host") return;
        if (m.t === "open") {
          const c = { id: m.from, send: (o) => bc.postMessage({ t: "d", to: m.from, d: o }), close: () => bc.postMessage({ t: "close", to: m.from }), onmessage: null, onclose: null };
          conns.set(m.from, c);
          bc.postMessage({ t: "opened", to: m.from });
          h.onConn(c);
        } else if (m.t === "d") { const c = conns.get(m.from); if (c && c.onmessage) c.onmessage(m.d); }
        else if (m.t === "close") { const c = conns.get(m.from); conns.delete(m.from); if (c && c.onclose) c.onclose(); }
      };
      setTimeout(() => h.onReady(), 50);
      return { close: () => { conns.forEach((c) => c.close()); bc.close(); } };
    },
    join(code, h) {
      const bc = new BroadcastChannel(PREFIX + code);
      const id = "L" + Math.random().toString(36).slice(2, 9);
      const conn = { id, send: (o) => bc.postMessage({ t: "d", from: id, to: "host", d: o }), close: () => { bc.postMessage({ t: "close", from: id, to: "host" }); bc.close(); }, onmessage: null, onclose: null };
      const timer = setTimeout(() => h.onError("peer-unavailable"), 3000);
      bc.onmessage = (ev) => {
        const m = ev.data;
        if (m.to !== id) return;
        if (m.t === "opened") { clearTimeout(timer); h.onOpen(conn); }
        else if (m.t === "d") conn.onmessage && conn.onmessage(m.d);
        else if (m.t === "close") conn.onclose && conn.onclose();
      };
      bc.postMessage({ t: "open", from: id, to: "host" });
      return { close: () => { clearTimeout(timer); conn.close(); } };
    }
  };

  const params = new URLSearchParams(location.search);
  const local = params.get("net") === "local";
  const transport = local ? localTransport : peerTransport;
  const newCode = () => String(1000 + Math.floor(Math.random() * 9000));

  // ═════════════ 방장(선생님) ═════════════
  // h = { onReady(code), onError(type), onMessage(cid, m), onLeave(cid) }
  const clients = new Map();   // cid → {conn, last}
  let hostHandle = null, sweepTimer = null;

  function host(code, h) {
    let tries = 0;
    const start = () => {
      hostHandle = transport.host(code, {
        onReady: () => h.onReady(code),
        onConn(conn) {
          let cid = null;
          conn.onmessage = (m) => {
            if (!m || !m.t) return;
            if (m.t === "hello") {
              cid = String(m.cid || conn.id).slice(0, 40);
              const old = clients.get(cid);
              if (old && old.conn !== conn) old.conn.close();
              clients.set(cid, { conn, last: Date.now() });
            }
            const c = cid && clients.get(cid);
            if (!c) return;
            c.last = Date.now();
            if (m.t !== "ping") h.onMessage(cid, m);
          };
          conn.onclose = () => { if (cid && clients.get(cid) && clients.get(cid).conn === conn) { clients.delete(cid); h.onLeave(cid); } };
        },
        onError(type) {
          if (type === "unavailable-id" && tries < 2) { tries++; hostHandle.close(); setTimeout(start, 2500); return; }
          if (type === "unavailable-id") { hostHandle.close(); code = newCode(); tries = 0; start(); return; }
          if (type === "peer-unavailable") return;
          h.onError(type);
        }
      });
    };
    start();
    clearInterval(sweepTimer);
    sweepTimer = setInterval(() => {
      const now = Date.now();
      clients.forEach((c, cid) => { if (now - c.last > TIMEOUT) { clients.delete(cid); c.conn.close(); h.onLeave(cid); } });
    }, 3000);
  }
  function sendTo(cid, m) { const c = clients.get(cid); if (c) c.conn.send(m); }
  function broadcast(m) { clients.forEach((c) => c.conn.send(m)); }
  const isOnline = (cid) => clients.has(cid);

  // ═════════════ 학생 ═════════════
  // h = { onMessage(m), onStatus("ok"|"lost") }
  let conn = null, joinHandle = null, joinCode = null, pingTimer = null, retryTimer = null, handlers = null, myCid = null;

  // 같은 기기는 다시 들어와도 같은 사람으로 봐요. 시험 모드에서는 탭마다 다른 사람이에요.
  function clientId() {
    if (myCid) return myCid;
    const st = local ? sessionStorage : localStorage;
    try { myCid = st.getItem("escape-factory-cid"); } catch (e) {}
    if (!myCid) { myCid = "s" + Math.random().toString(36).slice(2, 10); try { st.setItem("escape-factory-cid", myCid); } catch (e) {} }
    return myCid;
  }

  function connect(code, h, cb) {
    handlers = h; joinCode = code;
    if (joinHandle) joinHandle.close();
    let done = false;
    joinHandle = transport.join(code, {
      onOpen(c) { if (done) return; done = true; opened(c); cb(null); },
      onError(type) { if (done) { lost(); return; } done = true; cb(type); }
    });
  }
  function opened(c) {
    conn = c;
    conn.onmessage = (m) => m && m.t && handlers.onMessage(m);
    conn.onclose = lost;
    conn.send({ t: "hello", cid: clientId() });
    clearInterval(pingTimer);
    pingTimer = setInterval(() => conn && conn.send({ t: "ping" }), PING);
    handlers.onStatus("ok");
  }
  function lost() {
    if (!handlers) return;
    conn = null;
    clearInterval(pingTimer);
    handlers.onStatus("lost");
    clearTimeout(retryTimer);
    retryTimer = setTimeout(reconnect, 3000);
  }
  function reconnect() {
    if (!handlers || !joinCode) return;
    if (joinHandle) joinHandle.close();
    joinHandle = transport.join(joinCode, {
      onOpen: (c) => opened(c),
      onError: () => { clearTimeout(retryTimer); retryTimer = setTimeout(reconnect, 4000); }
    });
  }
  function send(m) { if (conn) conn.send(m); }
  function leave() {
    handlers = null; clearInterval(pingTimer); clearTimeout(retryTimer); clearInterval(sweepTimer);
    if (joinHandle) joinHandle.close(); if (hostHandle) hostHandle.close();
    joinHandle = hostHandle = conn = null; clients.clear();
  }

  return { host, sendTo, broadcast, isOnline, connect, send, leave, newCode, clientId, local };
})();
