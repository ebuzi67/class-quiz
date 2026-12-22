// 반짝반짝 회로 공방: 글자 크기와 줄바꿈 계산
// 낱말 사이에서만 줄을 바꾸고, 자리에 꼭 맞는 글자 크기를 골라요. 글자 너비는 js/widths.js 표로 재요.
(function (root) {
  "use strict";
  const FONT = { title: "title", bold: "text-bold", extra: "text-extrabold" }, SAFE = 1.03;
  const width = (text, font) => { const t = root.Widths[FONT[font || "bold"]]; let n = 0; for (const c of text) n += t[c === "\u00a0" ? " " : c] || t["가"]; return n * SAFE; };
  // 너비 w(글자 크기의 몇 배)에 맞춘 줄들. 글 속의 줄바꿈(\n)은 그대로 지켜요.
  function lines(text, w, font) {
    const out = [], gap = width(" ", font);
    text.split("\n").forEach((part) => { let line = "", n = 0; part.split(" ").forEach((word) => { const m = width(word, font); if (line && n + gap + m > w) { out.push(line); line = word; n = m; } else { n += (line ? gap : 0) + m; line += (line ? " " : "") + word; } }); out.push(line); });
    return out;
  }
  // 자리(w, h)에 들어가는 가장 큰 글자 크기와 줄. 한 줄이 두 줄보다 조금 작으면 고르게 나눠요.
  function fit(text, w, h, o) {
    const { max = 40, min = 13, lh = 1.36, font = "bold" } = o || {}; let size = max, l = [];
    for (; ; size -= .5) { l = lines(text, w / size, font); if ((l.length * lh * size <= h && l.every((x) => width(x, font) * size <= w)) || size <= min) break; }
    if (l.length > 1) for (let t = w / size; t > w / size * .55; t -= .2) { const k = lines(text, t, font); if (k.length > l.length) break; l = k; } // 줄 길이를 비슷하게
    return { size, lines: l, ok: l.length * lh * size <= h + 1 && l.every((x) => width(x, font) * size <= w + 1) };
  }
  const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  // 글을 자리에 맞춰 넣어요. 자리가 모자라면 data-tight를 남겨서 검사가 찾아내요.
  function put(e, text, w, h, o) {
    const r = fit(text, w, h, o); e.innerHTML = r.lines.map((l) => `<span class="line">${esc(l)}</span>`).join("<br>"); e.style.fontSize = r.size + "px"; e.style.lineHeight = String((o && o.lh) || 1.36); e.dataset.text = text;
    if (!r.ok) e.dataset.tight = "1"; else delete e.dataset.tight; return r;
  }
  root.Type = { width, lines, fit, put };
})(window);
