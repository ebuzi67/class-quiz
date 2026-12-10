// 화면 도우미: 요소 만들기, 카드 옮기기(끌기 또는 누르고→놓을 칸 누르기), 꽃가루
"use strict";

// h("div.cls#id", {attrs}, ...children)
function h(sel, attrs, ...kids) {
  const m = sel.match(/^([a-z0-9]+)?((?:[.#][\w-]+)*)$/i);
  const el = document.createElement(m[1] || "div");
  (m[2].match(/[.#][\w-]+/g) || []).forEach((p) => { if (p[0] === ".") el.classList.add(p.slice(1)); else el.id = p.slice(1); });
  if (attrs && (typeof attrs !== "object" || attrs instanceof Node || Array.isArray(attrs))) { kids.unshift(attrs); attrs = null; }
  for (const k in attrs || {}) {
    const v = attrs[k];
    if (v == null || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "style" && typeof v === "object") { for (const sk in v) { if (sk.startsWith("--")) el.style.setProperty(sk, v[sk]); else el.style[sk] = v[sk]; } }
    else if (k === "html") el.innerHTML = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  const add = (c) => { if (c == null || c === false) return; if (Array.isArray(c)) c.forEach(add); else el.append(c instanceof Node ? c : String(c)); };
  kids.forEach(add);
  return el;
}
// 열쇠 조각 4개: 조각 그림 하나를 돌려 붙이면 고리가 돼요 (왼쪽 위 → 오른쪽 위 → 왼쪽 아래 → 오른쪽 아래)
// img: "key"(기본 열쇠) 또는 "key2"(도전 열쇠)
function keyRing(n, cls, img) {
  img = img || "key";
  return h("div.keyring" + (img === "key2" ? ".k2" : "") + (cls || ""), { title: (img === "key2" ? "도전 열쇠 조각 " : "열쇠 조각 ") + n + "/4" }, [0, 1, 2, 3].map((i) => h("span.kq.q" + i + (i < n ? ".on" : ""), Art.img(img))));
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ───────────── 카드 옮기기 ─────────────
// 카드(data-card)를 끌어서 칸(data-slot)에 놓거나, 카드를 누른 다음 칸을 눌러요.
// 칸에 놓인 카드를 그냥 누르면 빼요.
const Picker = (() => {
  let picked = null;      // {value, el}
  let drag = null;        // {value, el, x, y, ghost}
  let onDrop = null, onTapSlot = null, root = null, onPick = null;

  function clear() {
    if (picked && picked.el) picked.el.classList.remove("picked");
    picked = null;
    if (root) root.classList.remove("picking");
  }
  function setPicked(value, el) {
    clear();
    picked = { value, el };
    el.classList.add("picked");
    root.classList.add("picking");
    Sound.pick();
    if (onPick) onPick(value);
  }
  function slotAt(x, y) {
    const el = document.elementFromPoint(x, y);
    return el && el.closest("[data-slot]");
  }

  function down(e) {
    const card = e.target.closest("[data-card]");
    if (!card || card.classList.contains("off") || !root || !root.contains(card)) return;
    e.preventDefault();
    drag = { value: card.dataset.card, el: card, x: e.clientX, y: e.clientY, ghost: null, id: e.pointerId };
  }
  function move(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.ghost && dx * dx + dy * dy > 144) {
      const r = drag.el.getBoundingClientRect();
      drag.ghost = drag.el.cloneNode(true);
      drag.ghost.classList.add("ghost");
      Object.assign(drag.ghost.style, { width: r.width + "px", height: r.height + "px" });
      document.body.append(drag.ghost);
      clear();
    }
    if (drag.ghost) {
      drag.ghost.style.transform = `translate(${e.clientX - drag.ghost.offsetWidth / 2}px, ${e.clientY - drag.ghost.offsetHeight / 2}px)`;
      document.querySelectorAll(".slot.over").forEach((s) => s.classList.remove("over"));
      const s = slotAt(e.clientX, e.clientY);
      if (s && root.contains(s)) s.classList.add("over");
    }
  }
  function up(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null;
    document.querySelectorAll(".slot.over").forEach((s) => s.classList.remove("over"));
    if (d.ghost) {
      d.ghost.remove();
      const s = slotAt(e.clientX, e.clientY);
      if (s && root.contains(s) && onDrop) onDrop(+s.dataset.slot, d.value);
    } else if (picked && picked.el === d.el) clear();
    else setPicked(d.value, d.el);
  }
  function click(e) {
    if (!root) return;
    const s = e.target.closest("[data-slot]");
    if (!s || !root.contains(s)) return;
    if (picked) { const v = picked.value; clear(); if (onDrop) onDrop(+s.dataset.slot, v); }
    else if (onTapSlot) onTapSlot(+s.dataset.slot);
  }
  addEventListener("pointerdown", down);
  addEventListener("pointermove", move);
  addEventListener("pointerup", up);
  addEventListener("pointercancel", () => { if (drag && drag.ghost) drag.ghost.remove(); drag = null; });
  addEventListener("click", click);

  // 한 번에 한 퍼즐만 카드를 받아요
  function attach(el, handlers) { clear(); root = el; onDrop = handlers.drop; onTapSlot = handlers.tapSlot; onPick = handlers.pick; }
  function detach(el) { if (root === el) { clear(); root = null; onDrop = onTapSlot = onPick = null; } }
  return { attach, detach, clear, get picked() { return picked && picked.value; } };
})();

// ───────────── 꽃가루 ─────────────
function confetti(n = 120, host = document.body) {
  const box = h("div.confetti");
  const cols = ["#e63946", "#ffd23f", "#3a86ff", "#43aa5b", "#ff8fc7", "#f4a261", "#8e5bd1"];
  for (let i = 0; i < n; i++) {
    const p = h("i");
    p.style.left = Math.random() * 100 + "%";
    p.style.background = cols[i % cols.length];
    p.style.animationDelay = Math.random() * 0.8 + "s";
    p.style.animationDuration = 2.2 + Math.random() * 1.8 + "s";
    p.style.setProperty("--dx", (Math.random() * 2 - 1) * 160 + "px");
    p.style.setProperty("--r", Math.random() * 720 + "deg");
    box.append(p);
  }
  host.append(box);
  setTimeout(() => box.remove(), 4800);
}

// 구슬 그림(SVG)
function beadSVG(id, size = 56) {
  const b = BEADS[id];
  const c = b.color, s = "#264653";
  let shape;
  if (b.shape === "circle") shape = `<circle cx="50" cy="50" r="40" fill="${c}" stroke="${s}" stroke-width="7"/><circle cx="36" cy="36" r="9" fill="#fff" opacity=".6"/>`;
  else if (b.shape === "square") shape = `<rect x="12" y="12" width="76" height="76" rx="12" fill="${c}" stroke="${s}" stroke-width="7"/>`;
  else if (b.shape === "triangle") shape = `<path d="M50 8 L93 88 L7 88 Z" fill="${c}" stroke="${s}" stroke-width="7" stroke-linejoin="round"/>`;
  else if (b.shape === "heart") shape = `<path d="M50 88 L14 52 A21 21 0 0 1 50 22 A21 21 0 0 1 86 52 Z" fill="${c}" stroke="${s}" stroke-width="7" stroke-linejoin="round"/>`;
  else shape = `<path d="M50 6 L62 37 L95 38 L69 58 L78 91 L50 72 L22 91 L31 58 L5 38 L38 37 Z" fill="${c}" stroke="${s}" stroke-width="6" stroke-linejoin="round"/>`;
  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-label="${b.name}">${shape}</svg>`;
}
