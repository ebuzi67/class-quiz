/* 이름 적기. 캔버스에는 글을 적을 수 없어서, 적는 동안만 진짜 글 칸을 위에 띄워요(한글 조합과 태블릿 자판 때문이에요). */
(function (VB) {
  'use strict';
  var N = { on: false, MAX: { player: 8, team: 10 }, GAP: 300 }, done = null, max = 8, el = {}, at = 0;
  function early() { return Date.now() - at < N.GAP; } // 이름을 누른 손가락이 방금 뜬 단추까지 누르지 않게
  // 글자, 숫자, 문장부호, 빈칸만 남겨요. 보이지 않는 글자와 그림 글자는 빼요. 상대 기기에서 온 이름도 꼭 이것을 거쳐요.
  N.clean = function (s, n) {
    if (typeof s !== 'string') return ''; s = s.slice(0, 200); try { s = s.normalize('NFC'); } catch (e) { }
    s = s.replace(/[\u115F\u1160\u3164\uFFA0\u2800]/g, '').replace(/\s+/g, ' ').replace(/[^\p{L}\p{N}\p{P} ]/gu, '').replace(/ +/g, ' ').trim();
    return Array.from(s).slice(0, n || N.MAX.player).join('').trim();
  };
  function get(id) { return document.getElementById(id); }
  function bind() {
    if (el.box) return; el = { box: get('name'), title: get('name-title'), hint: get('name-hint'), input: get('name-input'), left: get('name-left'), reset: get('name-reset'), no: get('name-no') };
    el.box.addEventListener('submit', function (e) { e.preventDefault(); if (!early()) close(N.clean(el.input.value, max)); });
    el.no.addEventListener('click', function () { if (!early()) close(null); }); el.reset.addEventListener('click', function () { if (!early()) close(''); });
    el.input.addEventListener('input', count);
    el.box.addEventListener('keydown', function (e) { e.stopPropagation(); if ((e.key === 'Escape' || e.code === 'Escape') && !e.isComposing) close(null); });
  }
  function count() { var n = Array.from(N.clean(el.input.value, 99)).length; el.left.textContent = n > max ? max + '글자까지만 남아요' : n + ' / ' + max; }
  function close(v) { if (!N.on) return; N.on = false; el.input.blur(); el.box.style.display = 'none'; try { window.scrollTo(0, 0); } catch (e) { } var f = done; done = null; VB.App.size(); if (v !== null && f) f(v); }
  /* o: title, hint, value(지금 적어 둔 이름), base(비우면 나오는 이름), max, reset(되돌리는 단추의 글), done(새 이름, 비우면 '') */
  N.ask = function (o) {
    bind(); N.on = true; at = Date.now(); done = o.done; max = o.max; VB.Input.clear(); el.title.textContent = o.title; el.hint.textContent = o.hint; el.input.value = o.value || ''; el.input.placeholder = o.base || ''; el.reset.textContent = o.reset; el.reset.style.display = o.value ? '' : 'none';
    el.box.style.display = 'flex'; count(); el.input.focus(); if (el.input.select) el.input.select();
  };
  // 다른 종이(마스코트 고르기)가 떠 있는 동안에도 게임은 쉬어요. shut: 화면이 바뀔 때 그 종이를 닫는 일
  var other = null; N.hold = function (shut) { close(null); N.on = true; other = shut; }; N.free = function () { N.on = false; other = null; };
  N.close = function () { if (other) other(); else close(null); };
  VB.Names = N;
})(this.VB = this.VB || {});
