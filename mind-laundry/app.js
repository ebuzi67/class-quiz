// 마음 빨래방 (1차)
// 모든 기록은 이 기기의 localStorage에만 저장해요. 바깥으로는 아무것도 보내지 않아요.
"use strict";

const STORE = "mindLaundry.v1";
// 확인용: 주소 끝에 ?speed=10 을 붙이면 세탁·건조가 10배 빨라져요.
const SPEED = Math.max(1, Number(new URLSearchParams(location.search).get("speed")) || 1);

const $ = (sel, el = document) => el.querySelector(sel);
const app = $("#app");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const EMO = Object.fromEntries(EMOTIONS.map((e) => [e.id, e]));
const DET = Object.fromEntries(DETERGENTS.map((d) => [d.id, d]));
const COURSE = Object.fromEntries(COURSES.map((c) => [c.id, c]));
const STEP_NAMES = ["빨랫감", "세제", "세탁", "건조", "개기", "확인증"];

/* ───────────── 저장 ───────────── */

function freshDb() {
  return {
    v: 1,
    settings: { bigText: false, sound: false, calm: false },
    profiles: DEFAULT_PROFILES.map((p) => ({ ...p })),
    // vault[프로필] = { locked: false, data } 또는 { locked: true, salt, iv, ct } (잠긴 보관함은 그림 비밀번호로 암호화)
    vault: {},
    // 2차: 가족 우편함과 오늘의 상태 (보관함 밖에 있어서 잠겨 있어도 편지를 받을 수 있어요)
    mail: [],
    status: {}
  };
}

// 마지막으로 읽거나 쓴 저장 내용. 다른 창(같은 기기의 다른 탭, 홈 화면 앱)이 바꿨는지 알아보는 데 써요.
let lastRaw = null;

function loadDb() {
  try {
    const raw = localStorage.getItem(STORE);
    lastRaw = raw;
    const d = JSON.parse(raw);
    if (d && d.v === 1 && Array.isArray(d.profiles)) {
      const base = freshDb();
      return normalizeDb(d);
    }
  } catch (e) { /* 망가진 기록은 새로 시작 */ }
  return freshDb();
}

function normalizeDb(d) {
  const base = freshDb();
  return {
    ...base, ...d,
    settings: { ...base.settings, ...d.settings },
    vault: d.vault && typeof d.vault === "object" ? d.vault : {},
    mail: Array.isArray(d.mail) ? d.mail : [],
    status: d.status && typeof d.status === "object" ? d.status : {}
  };
}

let db = loadDb();
function saveDb() {
  try {
    const now = localStorage.getItem(STORE);
    if (now && lastRaw !== null && now !== lastRaw) mergeOther(now);
    const raw = JSON.stringify(db);
    localStorage.setItem(STORE, raw);
    lastRaw = raw;
  } catch (e) { toast("저장 공간이 부족해요."); }
}

// 다른 창이 그사이에 저장했으면, 지금 들어와 있는 사람 것 말고는 그쪽 기록을 살려요.
function mergeOther(raw) {
  let o;
  try { o = normalizeDb(JSON.parse(raw)); } catch (e) { return; }
  Object.keys(o.vault).forEach((pid) => { if (pid !== cur.pid) db.vault[pid] = o.vault[pid]; });
  const mine = new Map(db.mail.map((m) => [m.id, m]));
  o.mail.forEach((m) => {
    const a = mine.get(m.id);
    if (!a) { db.mail.push(m); return; }
    a.read = a.read || m.read;
    if (!a.drink && m.drink) { a.drink = m.drink; a.drinkAt = m.drinkAt; }
    a.drinkSeen = a.drinkSeen || m.drinkSeen;
  });
  Object.keys(o.status).forEach((pid) => { if (pid !== cur.pid) db.status[pid] = o.status[pid]; });
}

const emptyPriv = () => ({ receipts: [], no: 0, session: null, diary: [], diaryDraft: null });

// 지금 들어와 있는 사람
let cur = { pid: null, key: null, salt: null, priv: null };
// 화면 상태 (저장하지 않는 것들)
let ui = { screen: "who", modal: null, say: null, tmp: {} };

/* ───────────── 그림 비밀번호 암호화 ───────────── */
// 그림 순서로 열쇠를 만들어 보관함 내용을 잠가요. 열쇠는 어디에도 저장하지 않아요.

const te = new TextEncoder();
const td = new TextDecoder();
function toB64(buf) {
  const bytes = new Uint8Array(buf);
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
const fromB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function makeKey(seq, salt) {
  const base = await crypto.subtle.importKey("raw", te.encode("mind-laundry:" + seq.join("-")), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 200000, hash: "SHA-256" },
    base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]
  );
}

async function openVault(v, seq) {
  const salt = fromB64(v.salt);
  const key = await makeKey(seq, salt);
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromB64(v.iv) }, key, fromB64(v.ct));
  return { key, salt, data: JSON.parse(td.decode(plain)) };
}

// 저장은 차례대로 해요 (암호화가 끝나기 전에 다음 저장이 끼어들지 않게)
let saveChain = Promise.resolve();
function savePriv() {
  if (!cur.pid) return saveChain;
  const pid = cur.pid, key = cur.key, salt = cur.salt;
  const json = JSON.stringify(cur.priv);
  saveChain = saveChain.then(async () => {
    if (key) {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, te.encode(json));
      db.vault[pid] = { locked: true, salt: toB64(salt), iv: toB64(iv), ct: toB64(ct) };
    } else {
      db.vault[pid] = { locked: false, data: JSON.parse(json) };
    }
    saveDb();
  }).catch(() => toast("저장하지 못했어요."));
  return saveChain;
}

/* ───────────── 도우미 ───────────── */

const profile = (id) => db.profiles.find((p) => p.id === id);
const me = () => profile(cur.pid);
const sess = () => cur.priv && cur.priv.session;

function hasBatchim(word) {
  const c = word.charCodeAt(word.length - 1);
  if (c < 0xac00 || c > 0xd7a3) return false;
  return (c - 0xac00) % 28 !== 0;
}
function appName() {
  const kid = db.profiles.find((p) => p.kid) || db.profiles[0];
  const n = (kid.name || "우리").trim();
  return `${n}${hasBatchim(n) ? "이네" : "네"} 마음 빨래방`;
}

function actText(act) {
  if (typeof act === "string") return act;
  return me() && me().kid ? act.kid : act.adult;
}

function fmtDate(t) {
  const d = new Date(t);
  const days = "일월화수목금토";
  const h = d.getHours();
  const ampm = h < 12 ? "오전" : "오후";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")} (${days[d.getDay()]}) ${ampm} ${h12}:${String(d.getMinutes()).padStart(2, "0")}`;
}
const fmtNo = (n) => "No." + String(n).padStart(4, "0");
const fmtTime = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const f = (v) => Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt);
  return "#" + [f(r), f(g), f(b)].map((v) => v.toString(16).padStart(2, "0")).join("");
}

const dayKey = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const todayCount = () => cur.priv.receipts.filter((r) => dayKey(r.at) === dayKey(Date.now())).length;
// 조사: 엄마가 / 나율이가, 코코아를 / 이불이
const ga = (n) => n + (hasBatchim(n) ? "이가" : "가");
const eul = (w) => w + (hasBatchim(w) ? "을" : "를");
const iga = (w) => w + (hasBatchim(w) ? "이" : "가");
const ege = (n) => n + (hasBatchim(n) ? "이에게" : "에게");
const careText = (c) => (typeof c === "string" ? c : me() && me().kid ? c.kid : c.adult);
const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// 최근 7일 중 큰 얼룩의 무거운 마음을 맡긴 날 수
function heavyDays(extra) {
  const keys = new Set();
  for (let i = 0; i < 7; i++) keys.add(dayKey(Date.now() - i * 864e5));
  const days = new Set();
  [...cur.priv.receipts, ...(extra ? [extra] : [])].forEach((r) => {
    const k = dayKey(r.at);
    if (keys.has(k) && r.items.some((it) => EMO[it.id] && EMO[it.id].group === "heavy" && it.size === 3)) days.add(k);
  });
  return days.size;
}

// 가족 우편함
const inboxOf = (pid) => db.mail.filter((m) => m.to === pid);
const unreadOf = (pid) => inboxOf(pid).filter((m) => !m.read).length;
const drinkNews = (pid) => db.mail.filter((m) => m.from === pid && m.drink && !m.drinkSeen);
const DRINK = Object.fromEntries(DRINKS.map((d) => [d.id, d]));
const TAG = Object.fromEntries(MAIL_TAGS.map((t) => [t.id, t]));
const STATUS = Object.fromEntries(STATUSES.map((t) => [t.id, t]));
const statusOf = (pid) => { const st = db.status[pid]; return st && st.d === dayKey(Date.now()) && STATUS[st.s] ? st.s : null; };
const pname = (pid) => (profile(pid) ? profile(pid).name : "누군가");

let toastTimer = 0;
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.hidden = true), 2400);
}

// 세제 (여러 개). 예전 기록은 det 하나만 있어요.
const detsOf = (x) => (Array.isArray(x.dets) && x.dets.length ? x.dets : x.det ? [x.det] : []).filter((id) => DET[id]);
function waterOf(ids) {
  if (!ids.length) return "rgba(220,235,255,.4)";
  if (ids.length === 1) return DET[ids[0]].water;
  return `linear-gradient(90deg, ${ids.map((id) => DET[id].water).join(", ")})`;
}
const actsOf = (ids) => ids.flatMap((id) => DET[id].acts);
const detNames = (ids) => ids.map((id) => DET[id].name).join(" · ");
const detMoods = (ids) => ids.map((id) => DET[id].mood).join(", ");

const isKeepOnly = (items) => items.length > 0 && items.every((it) => EMO[it.id].group === "keep");
const hasKeep = (items) => items.some((it) => EMO[it.id].group === "keep");
function courseTitle(items) {
  if (isKeepOnly(items)) return "향기 입히기";
  if (hasKeep(items)) return "세탁 + 향기 입히기";
  return "세탁";
}

/* ───────────── 소리 (Web Audio, 기본 꺼짐) ───────────── */

const Sound = {
  ctx: null,
  water: null,
  get on() { return db.settings.sound; },
  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === "suspended") this.ctx.resume();
    return this.ctx;
  },
  tone(freq, start, dur, vol = 0.12, type = "sine", glide = 0) {
    const c = this.ensure();
    if (!c) return;
    const t = c.currentTime + start;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (glide) o.frequency.exponentialRampToValueAtTime(freq * glide, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + dur + 0.05);
  },
  pop() { if (this.on) this.tone(480, 0, 0.14, 0.1, "sine", 1.8); },
  chime() {
    if (!this.on) return;
    [659, 880, 1047].forEach((f, i) => this.tone(f, i * 0.14, 0.6, 0.07, "triangle"));
  },
  setWater(want) {
    want = want && this.on;
    if (want && !this.water) {
      const c = this.ensure();
      if (!c) return;
      const len = c.sampleRate * 2;
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; data[i] = last * 3.5; }
      const src = c.createBufferSource();
      src.buffer = buf; src.loop = true;
      const filt = c.createBiquadFilter();
      filt.type = "lowpass"; filt.frequency.value = 700;
      const g = c.createGain();
      g.gain.value = 0.0001;
      g.gain.exponentialRampToValueAtTime(0.18, c.currentTime + 1.2);
      const lfo = c.createOscillator(), lfoGain = c.createGain();
      lfo.frequency.value = 0.25; lfoGain.gain.value = 0.07;
      lfo.connect(lfoGain).connect(g.gain);
      src.connect(filt).connect(g).connect(c.destination);
      src.start(); lfo.start();
      this.water = { src, lfo, g };
    } else if (!want && this.water) {
      const { src, lfo, g } = this.water;
      const c = this.ctx;
      g.gain.cancelScheduledValues(c.currentTime);
      g.gain.setValueAtTime(g.gain.value, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.6);
      src.stop(c.currentTime + 0.7); lfo.stop(c.currentTime + 0.7);
      this.water = null;
    }
  }
};

/* ───────────── 그림: 몽이와 빨랫감 ───────────── */

function mongSVG(cls = "") {
  return `<svg class="mong ${cls}" viewBox="0 0 120 110" aria-hidden="true">
    <path d="M60 10 C79 10 91 24 91 38 C105 40 113 52 111 66 C109 84 94 96 76 96 H44 C25 96 9 84 9 66 C9 51 18 40 30 38 C30 23 42 10 60 10 Z" fill="#DCEBFF" stroke="#A9D4FF" stroke-width="3"/>
    <ellipse cx="44" cy="30" rx="9" ry="5" fill="#fff" opacity=".8" transform="rotate(-20 44 30)"/>
    <ellipse class="eye" cx="46" cy="60" rx="4.5" ry="6" fill="#3D6FB8"/>
    <ellipse class="eye" cx="74" cy="60" rx="4.5" ry="6" fill="#3D6FB8"/>
    <circle cx="47.5" cy="57.5" r="1.6" fill="#fff"/><circle cx="75.5" cy="57.5" r="1.6" fill="#fff"/>
    <ellipse cx="36" cy="72" rx="7" ry="4" fill="#F8BFD0" opacity=".8"/>
    <ellipse cx="84" cy="72" rx="7" ry="4" fill="#F8BFD0" opacity=".8"/>
    <path d="M53 72 Q60 79 67 72" fill="none" stroke="#3D6FB8" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
}

function mongSays(text, cls = "") {
  return `<div class="mong-say ${cls}">${mongSVG()}<p class="bubble" aria-live="polite">${esc(text)}</p></div>`;
}

const P = (d, fill, stroke, w = 2.5) => `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round"/>`;
const L = (d, stroke, w = 2, extra = "") => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const star4 = (x, y, r, fill) => `<path d="M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r} Z" fill="${fill}"/>`;
const SWEATER = "M33 17 L44 13 Q50 20 56 13 L67 17 L83 29 L91 72 L80 75 L71 43 L70 85 Q50 89 30 85 L29 43 L20 75 L9 72 L17 29 Z";
const SHIRT = "M34 18 L44 13 Q50 20 56 13 L66 18 L86 31 L78 45 L69 39 L69 85 Q50 89 31 85 L31 39 L22 45 L14 31 Z";

const SHAPES = {
  shirt: (c, d) => P(SHIRT, c, d) + L("M44 13 Q50 23 56 13", d),
  sock: (c, d) => P("M40 10 H62 V54 Q62 60 67 63 L82 71 Q91 77 86 86 Q80 94 70 89 L44 77 Q35 72 37 61 L40 52 Z", c, d) + L("M40 21 H62", d) + L("M40 26 H62", d, 1.5, 'opacity=".5"'),
  sweater: (c, d) => P(SWEATER, c, d) + L("M30 79 Q50 83 70 79", d, 1.5) + L("M44 13 Q50 22 56 13", d),
  blanket: (c, d, l) => P("M13 26 Q13 17 22 17 H78 Q87 17 87 26 V70 Q87 80 77 80 H23 Q13 80 13 70 Z", c, d) + L("M13 40 H87 M13 58 H87", d, 1.5, 'stroke-dasharray="4 4" opacity=".55"') + P("M87 62 L71 80 H77 Q87 80 87 70 Z", l, d, 2),
  hanky: (c, d) => P("M20 22 Q20 18 24 18 H76 Q80 18 80 22 V76 Q80 80 76 80 H24 Q20 80 20 76 Z", c, d) + `<rect x="27" y="25" width="46" height="48" rx="3" fill="none" stroke="${d}" stroke-width="1.5" stroke-dasharray="3 3"/>`,
  mitten: (c, d, l) => P("M34 34 Q34 15 50 15 Q66 15 66 34 V44 Q73 38 78 44 Q83 52 73 59 L66 64 V78 H34 Z", c, d) + P("M31 76 H69 V88 Q50 91 31 88 Z", l, d, 2),
  apron: (c, d, l) => L("M40 17 Q50 5 60 17", d, 2) + P("M39 16 H61 V31 Q72 31 78 37 L72 86 Q50 90 28 86 L22 37 Q28 31 39 31 Z", c, d) + P("M40 55 H60 V67 Q50 70 40 67 Z", l, d, 2) + L("M22 40 L8 45 M78 40 L92 45", d, 2),
  umbrella: (c, d) => L("M50 48 V80 Q50 88 42 88 Q36 88 36 82", d, 3) + P("M11 50 Q13 18 50 15 Q87 18 89 50 Q81 44 73 50 Q65 44 57 50 Q50 45 43 50 Q35 44 27 50 Q19 44 11 50 Z", c, d) + L("M50 15 Q38 30 43 49 M50 15 Q62 30 57 49", d, 1.5, 'opacity=".6"'),
  pajama: (c, d) => P(SWEATER, c, d) + L("M50 20 V85", d, 1.5) + [36, 52, 68].map((y) => `<circle cx="55" cy="${y}" r="2.4" fill="${d}"/>`).join(""),
  skirt: (c, d, l) => P("M31 22 H69 L85 80 Q50 90 15 80 Z", c, d) + P("M30 16 H70 V27 H30 Z", l, d, 2) + L("M42 30 L36 82 M58 30 L64 82", d, 1.5, 'opacity=".45"'),
  mirror: (c, d, l, clean) => L("M38 93 L50 81 L62 93", d, 3) + `<ellipse cx="50" cy="44" rx="31" ry="37" fill="${c}" stroke="${d}" stroke-width="3"/><ellipse cx="50" cy="44" rx="23" ry="29" fill="#F4FAFF" stroke="${d}" stroke-width="1.5"/>`
    + `<g transform="translate(29 25) scale(.42)">${P(SHIRT, clean ? c : "#F2B8A2", clean ? d : "#C98C77", 4)}</g>`
    + (clean ? "" : L("M33 22 L40 30", "#fff", 3, 'opacity=".9"')),
  dress: (c, d, l) => P("M40 12 Q50 18 60 12 L63 32 L81 84 Q50 93 19 84 L37 32 Z", c, d) + P("M50 34 L39 28 V40 Z", l, d, 2) + P("M50 34 L61 28 V40 Z", l, d, 2) + `<circle cx="50" cy="34" r="3" fill="${d}"/>`,
  blob: (c, d, l, clean) => P("M50 16 C67 14 83 27 80 45 C87 60 75 81 56 80 C42 87 21 77 22 60 C13 45 25 25 40 26 C42 19 46 16 50 16 Z", c, d)
    + `<text x="51" y="61" text-anchor="middle" font-size="28" font-family="Jua, sans-serif" fill="${d}" opacity="${clean ? 0.35 : 1}">?</text>`
};

const DECOS = {
  wrinkle: (c, d, clean) => clean ? "" : L("M38 48 l6 -4 l6 4 l6 -4 l6 4 M36 66 l6 4 l6 -4 l6 4 l6 -4 l6 4", d, 1.8),
  drops: (c, d, clean) => clean ? "" : ["M24 40 q-4 6 0 8 q4 -2 0 -8z", "M78 30 q-4 6 0 8 q4 -2 0 -8z", "M30 70 q-4 6 0 8 q4 -2 0 -8z"].map((p) => P(p, "#8EC0F2", "#5E95D6", 1.2)).join(""),
  tangle: (c, d, clean) => clean ? L("M36 52 H64", d, 1.5, 'opacity=".4"') : L("M30 52 c10 -14 22 14 30 0 s 14 -12 10 6 s -24 10 -30 -4 s 14 -16 24 -6 c6 4 4 12 -2 14", d, 2),
  heavy: (c, d, clean) => clean ? "" : `<text x="70" y="14" font-size="14" font-family="Jua, sans-serif" fill="${d}">Zz</text>`,
  hearts: (c, d) => ["M34 44", "M58 30", "M64 54"].map((m) => `<path d="${m} c-3 -4 -9 -1 -6 4 l6 6 l6 -6 c3 -5 -3 -8 -6 -4z" fill="#F4A3BC"/>`).join(""),
  smoke: (c, d, clean) => clean ? "" : `<ellipse cx="44" cy="46" rx="7" ry="5" fill="rgba(80,80,95,.28)"/><ellipse cx="60" cy="74" rx="9" ry="5" fill="rgba(80,80,95,.25)"/><ellipse cx="34" cy="70" rx="5" ry="4" fill="rgba(80,80,95,.22)"/>`,
  rain: (c, d, clean) => clean ? `<circle cx="84" cy="14" r="7" fill="#FFE08A"/>` : L("M22 4 l-3 7 M40 2 l-3 7 M62 2 l-3 7 M80 4 l-3 7", "#6FA8F5", 2),
  moon: (c, d, clean) => `<path d="M30 52 a7 7 0 1 0 8 -9 a6 6 0 1 1 -8 9z" fill="#FFF3B8"/>` + star4(40, 66, 3, "#FFF3B8") + (clean ? "" : DECOS.drops(c, d, false)),
  inside: (c, d, clean) => clean ? "" : L("M34 22 L34 84 M66 22 L66 84", d, 1.5, 'stroke-dasharray="3 3"') + P("M56 20 h9 v9 h-9z", "#fff", d, 1.5),
  rip: (c, d, clean) => clean
    ? L("M60 60 V80", d, 1.5, 'stroke-dasharray="3 2"') + L("M57 64 l6 2 M57 70 l6 2 M57 76 l6 2", d, 1.3)
    : P("M57 60 l6 6 l-5 6 l6 6 l-2 6 l-6 0 l-4 -6 l5 -6 l-5 -6z", "#F4FAFF", d, 1.5),
  buttons: (c, d, clean) => L("M50 20 V86", d, 1.5) + (clean
    ? [34, 48, 62, 76].map((y) => `<circle cx="54" cy="${y}" r="2.6" fill="#fff" stroke="${d}" stroke-width="1.2"/>`).join("")
    : [[54, 36], [46, 50], [54, 64], [46, 78]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#fff" stroke="${d}" stroke-width="1.2"/>`).join("")),
  stars: (c, d) => [36, 52, 68].map((y) => star4(50, y, 4.5, "#fff")).join(""),
  tight: (c, d, clean) => clean ? "" : L("M4 50 h7 m-3 -4 l3 4 l-3 4 M96 50 h-7 m3 -4 l-3 4 l3 4", d, 2),
  hole: (c, d, clean) => clean
    ? P("M42 46 h16 v14 h-16z", shade(c, 0.4), d, 1.5) + L("M44 44 v-3 M50 44 v-3 M56 44 v-3 M44 62 v3 M50 62 v3 M56 62 v3", d, 1.3)
    : `<ellipse cx="50" cy="53" rx="7" ry="6" fill="#F4FAFF" stroke="${d}" stroke-width="1.5"/>`,
  droop: (c, d, clean) => L(clean ? "M43 52 q7 6 14 0" : "M43 56 q7 -6 14 0", d, 2),
  shake: (c, d, clean) => clean ? "" : L("M8 34 l-4 4 l4 4 M8 50 l-4 4 l4 4 M92 34 l4 4 l-4 4 M92 50 l4 4 l-4 4", d, 1.8),
  loose: (c, d, clean) => clean
    ? `<circle cx="44" cy="31" r="4" fill="${shade(c, 0.4)}" stroke="${d}" stroke-width="1.5"/><circle cx="56" cy="31" r="4" fill="${shade(c, 0.4)}" stroke="${d}" stroke-width="1.5"/>`
    : L("M22 42 Q12 60 18 80 M78 42 Q88 60 82 80", d, 1.8, 'stroke-dasharray="3 3"'),
  sun: (c, d) => `<circle cx="38" cy="52" r="6" fill="#FFD66B"/>` + L("M38 41 v-3 M38 63 v3 M27 52 h-3 M49 52 h3", "#FFD66B", 2),
  flowers: () => [[40, 50], [60, 62], [47, 72]].map(([x, y]) =>
    [[0, -3.5], [3.5, 0], [0, 3.5], [-3.5, 0]].map(([dx, dy]) => `<circle cx="${x + dx}" cy="${y + dy}" r="2.8" fill="#fff"/>`).join("") + `<circle cx="${x}" cy="${y}" r="2.2" fill="#FFD66B"/>`).join(""),
  breeze: () => L("M28 40 q8 -6 16 0 t16 0 t12 0 M30 56 q8 -6 16 0 t16 0", "#fff", 2.5),
  rainbow: () => L("M22 47 Q50 20 78 47", "#F5A7A7", 3) + L("M28 48 Q50 27 72 48", "#FFE08A", 3) + L("M34 48 Q50 34 66 48", "#9ED8C3", 3)
};

const STAIN_SPOTS = [[58, 60], [41, 46], [63, 38]];
function clothSVG(emo, { dirty = false, size = 2, cls = "" } = {}) {
  const c = emo.color, d = shade(c, -0.32), l = shade(c, 0.45);
  const clean = !dirty;
  let s = SHAPES[emo.shape](c, d, l, clean);
  if (emo.deco && DECOS[emo.deco]) s += DECOS[emo.deco](c, d, clean);
  if (emo.group === "heavy" && dirty) {
    for (let i = 0; i < size; i++) {
      const [x, y] = STAIN_SPOTS[i], r = 3 + size * 2.2;
      s += `<path d="M${x - r} ${y} q${r * 0.2} ${-r} ${r} ${-r * 0.9} q${r} ${-r * 0.1} ${r} ${r * 0.8} q${-r * 0.1} ${r} ${-r} ${r * 1.1} q${-r} ${0} ${-r} ${-r}z" fill="rgba(70,80,115,.3)"/>`;
    }
  } else if (emo.group === "keep") {
    const spots = [[78, 18, 6], [20, 24, 5], [84, 62, 5]];
    for (let i = 0; i < size; i++) s += star4(...spots[i], "#FFD66B");
  } else if (clean) {
    s += star4(80, 20, 6, "#fff") + star4(22, 70, 4, "#fff");
  }
  return `<svg class="cloth-svg ${cls}" viewBox="0 0 100 100" aria-hidden="true">${s}</svg>`;
}

function bottleSVG(det) {
  return `<svg class="bottle" viewBox="0 0 80 100" aria-hidden="true">
    <rect x="30" y="6" width="20" height="12" rx="4" fill="${det.label}"/>
    <path d="M26 18 H54 Q58 18 58 24 V30 Q70 34 70 48 V86 Q70 94 62 94 H18 Q10 94 10 86 V48 Q10 34 22 30 V24 Q22 18 26 18 Z" fill="#fff" stroke="${det.label}" stroke-width="3"/>
    <path d="M13 58 H67 V86 Q67 91 62 91 H18 Q13 91 13 86 Z" fill="${det.water}"/>
    <rect x="22" y="44" width="36" height="22" rx="8" fill="${det.label}" opacity=".85"/>
    <circle cx="20" cy="40" r="3" fill="#fff" opacity=".8"/>
  </svg>`;
}

function canSVG(d, cls = "") {
  return `<svg class="can ${cls}" viewBox="0 0 60 90" aria-hidden="true">
    <rect x="10" y="12" width="40" height="70" rx="10" fill="${d.color}" stroke="${d.band}" stroke-width="2.5"/>
    <ellipse cx="30" cy="13" rx="18" ry="5" fill="#E6EDF5" stroke="${d.band}" stroke-width="2"/>
    <path d="M24 12 h12" stroke="${d.band}" stroke-width="2.5" stroke-linecap="round"/>
    <rect x="11" y="38" width="38" height="24" fill="${d.band}" opacity=".85"/>
    <text x="30" y="56" font-size="15" text-anchor="middle">${d.icon}</text>
    <rect x="16" y="20" width="5" height="54" rx="2.5" fill="#fff" opacity=".45"/>
  </svg>`;
}

// 카카오톡·네이버·인스타그램 같은 앱 안에서 열린 창 (기록이 따로 저장돼요)
const IN_APP = (() => {
  const ua = navigator.userAgent;
  if (/KAKAOTALK/i.test(ua)) return "카카오톡";
  if (/NAVER\(inapp/i.test(ua)) return "네이버 앱";
  if (/Instagram/i.test(ua)) return "인스타그램";
  if (/FBAN|FBAV/i.test(ua)) return "페이스북";
  if (/\bLine\//i.test(ua)) return "라인";
  if (/DaumApps/i.test(ua)) return "다음 앱";
  return "";
})();

/* ───────────── 화면 그리기 ───────────── */

let lastKey = "", lastModal = "";
function render() {
  document.documentElement.classList.toggle("big-text", !!db.settings.bigText);
  document.documentElement.classList.toggle("calm", !!db.settings.calm);
  document.title = appName();
  const key = ui.screen + ":" + (sess() ? sess().step : "");
  const y = window.scrollY;
  // 들어올 때 움직임(확인증 인쇄, 팝업 등장)은 처음 한 번만 보여 줘요. 버튼을 누를 때마다 깜빡이지 않게요.
  document.documentElement.classList.toggle("settled", key === lastKey);
  const modalKey = ui.modal ? ui.modal.type : "";
  app.innerHTML = view() + (ui.modal ? modalView(modalKey !== lastModal) : "");
  window.scrollTo(0, key === lastKey ? y : 0);
  lastKey = key;
  lastModal = modalKey;
  if (ui.screen === "flow" && sess() && sess().step === 4) bindFold();
  const s = sess();
  Sound.setWater(ui.screen === "flow" && s && ((s.step === 2 && s.washAt && remain(s) > 0)));
  const focus = $("[data-autofocus]");
  if (focus) focus.focus({ preventScroll: true });
}

function view() {
  switch (ui.screen) {
    case "who": return whoView();
    case "unlock": return unlockView();
    case "forgot": return forgotView();
    case "home": return homeView();
    case "flow": return flowView();
    case "finish": return finishView();
    case "archive": return archiveView();
    case "setlock": return setLockView();
    case "settings": return settingsView();
    case "inbox": return inboxView();
    case "letter": return letterView();
    case "diary": return diaryView();
    case "diaryEdit": return diaryEditView();
  }
  return "";
}

function topBar(inner = "", left = "") {
  return `<header class="top">
    <div class="top-left">${left || `<span class="brand">${esc(appName())}</span>`}</div>
    <div class="top-mid">${inner}</div>
    <div class="top-right"></div>
  </header>`;
}

function meChip() {
  const p = me();
  return `<button class="chip" data-act="home" aria-label="${esc(p.name)}의 첫 화면으로"><span class="ani">${p.animal}</span>${esc(p.name)}</button>`;
}

/* 누가 왔어요? */
function whoView() {
  return topBar("", `<span class="brand">${esc(appName())}</span>`).replace('<div class="top-right"></div>', `<div class="top-right"><button class="icon-btn" data-act="settings" aria-label="설정">⚙️</button></div>`) + `
  <main class="who">
    ${mongSays("안녕! 누가 왔어요?", "center")}
    <div class="profiles">
      ${db.profiles.map((p) => {
        const v = db.vault[p.id];
        const st = statusOf(p.id), n = unreadOf(p.id);
        let badge = v && v.locked ? `<span class="badge">🔒 잠금</span>` : v && v.data && v.data.session ? `<span class="badge blue">빨래 중</span>` : "";
        if (n) badge += `<span class="badge letter">💌 새 편지 ${n}</span>`;
        return `<button class="profile" data-act="pick" data-id="${p.id}">
          <span class="ani">${p.animal}</span><b class="name-tag ${st || ""}">${esc(p.name)}</b>
          ${st ? `<span class="st-text ${st}">${STATUS[st].icon} ${STATUS[st].text}</span>` : ""}
          <span class="badges">${badge}</span>
        </button>`;
      }).join("")}
    </div>
    ${IN_APP ? `<div class="warn-card">⚠️ 지금은 <b>${IN_APP}</b> 안에서 열렸어요. 여기서 한 기록은 크롬·사파리와 <b>따로</b> 저장돼서, 다음에 다른 곳에서 열면 안 보일 수 있어요.<br>오른쪽 위 메뉴에서 <b>"다른 브라우저로 열기"</b>를 누르고, 홈 화면에 앱으로 설치해서 써 주세요.</div>` : ""}
    <p class="note">기록은 이 기기에만 저장돼요. 인터넷으로 보내지 않아요.</p>
  </main>`;
}

/* 그림 비밀번호 열기 */
function picPad(seq, act) {
  return `<div class="dots4" aria-label="${seq.length}개 눌렀어요">${[0, 1, 2, 3].map((i) => `<span class="${i < seq.length ? "on" : ""}"></span>`).join("")}</div>
  <div class="picpad">
    ${PICTURES.map((p) => `<button class="pic" data-act="${act}" data-id="${p.id}" aria-label="${p.name}"><span>${p.icon}</span><small>${p.name}</small></button>`).join("")}
  </div>`;
}

function unlockView() {
  const p = profile(ui.tmp.unlockPid);
  const t = ui.tmp;
  return topBar() + `
  <main class="narrow center ${t.wrong ? "shake" : ""}">
    <div class="who-big"><span class="ani">${p.animal}</span><b>${esc(p.name)}</b></div>
    ${mongSays(t.busy ? "열어 보는 중이야…" : t.wrong ? "음, 다시 해 볼까?" : "그림 비밀번호를 순서대로 눌러 줘.", "center")}
    ${picPad(t.seq, "unlockPic")}
    <div class="row">
      <button class="soft" data-act="who">← 돌아가기</button>
      <button class="soft" data-act="forgot">잊어버렸어요</button>
    </div>
  </main>`;
}

function forgotView() {
  const p = profile(ui.tmp.unlockPid);
  const sure = ui.tmp.forgotSure;
  return topBar() + `
  <main class="narrow center">
    ${mongSays("괜찮아, 잊어버릴 수도 있지.", "center")}
    <div class="card text">
      <p>그림 비밀번호는 <b>${esc(p.name)}</b>만 알아요. 아무도 대신 열 수 없어요.</p>
      <p>기억나지 않으면 보관함을 비우고 새로 시작할 수 있어요. 지금까지의 확인증과 하던 빨래가 <b>모두 사라지고, 되돌릴 수 없어요.</b></p>
    </div>
    <button class="big" data-act="unlockBack">다시 눌러 볼게요</button>
    <button class="soft danger ${sure ? "sure" : ""}" data-act="wipeLocked">${sure ? "정말 비울까요? 한 번 더 누르면 비워져요" : "보관함 비우고 새로 시작"}</button>
  </main>`;
}

/* 프로필 첫 화면 */
function homeView() {
  const p = me(), s = sess();
  const n = cur.priv.receipts.length;
  const tc = todayCount(), unread = unreadOf(p.id), mails = inboxOf(p.id).length;
  const st = statusOf(p.id);
  const say = s ? `어서 와, ${p.name}! 하던 빨래가 기다리고 있어.`
    : tc >= 3 ? careText(CARE.many)
    : tc >= 1 ? CARE.again
    : `어서 와, ${p.name}! 오늘 마음은 어땠어?`;
  const news = drinkNews(p.id).map((m) => {
    const d = DRINK[m.drink];
    return `<div class="drink-note">${canSVG(d)}<span><b>${esc(ga(pname(m.to)))} ${eul(d.name)} 건넸어요</b><small>${fmtNo(m.receipt.no)} 확인증을 보고</small></span>
      <button class="soft small" data-act="drinkSeen" data-id="${m.id}">고마워 🤍</button></div>`;
  }).join("");
  return topBar("", meChip()).replace('<div class="top-right"></div>', `<div class="top-right"><button class="soft small" data-act="who">다른 사람</button></div>`) + `
  <main class="narrow center home">
    ${mongSays(say, "center big-mong")}
    ${news}
    <button class="big" data-act="${s ? "resume" : "start"}" data-autofocus>${s ? `이어서 하기 · ${STEP_NAMES[s.step]}` : tc ? "한 번 더 하기" : "빨래 시작하기"}</button>
    <div class="row wrap">
      ${unread ? `<button class="soft letter-new" data-act="inbox">💌 새 편지 ${unread}</button>` : mails ? `<button class="soft" data-act="inbox">📮 우편함</button>` : ""}
      <button class="soft" data-act="archive">📒 보관함${n ? ` (${n})` : ""}</button>
      <button class="soft" data-act="diary">📔 마음 수첩</button>
      ${s ? `<button class="soft" data-act="restart">처음부터 다시</button>` : ""}
    </div>
    <section class="status-card">
      <span class="label">오늘 내 이름표</span>
      <div class="status-pick" role="group" aria-label="오늘 내 상태">
        ${STATUSES.map((t) => `<button class="toggle st-${t.id} ${st === t.id ? "on" : ""}" data-act="setStatus" data-id="${t.id}" aria-pressed="${st === t.id}">${t.icon} ${t.text}</button>`).join("")}
        <button class="toggle ${st ? "" : "on"}" data-act="setStatus" data-id="" aria-pressed="${!st}">표시 안 함</button>
      </div>
      <small>"누가 왔어요?" 화면에서 가족이 볼 수 있어요. 오늘 하루만 보여요.</small>
    </section>
  </main>`;
}

/* 진행 표시 */
function stepDots(step) {
  return `<ol class="steps" aria-label="${step + 1}단계 ${STEP_NAMES[step]}">${STEP_NAMES.map((n, i) =>
    `<li class="${i < step ? "done" : i === step ? "now" : ""}"><span class="dot"></span><small>${n}</small></li>`).join("")}</ol>`;
}

function flowView() {
  const s = sess();
  const body = [basketView, detergentView, washView, dryView, foldView, receiptView][s.step]();
  return topBar(stepDots(s.step), meChip()) + body;
}

/* ① 빨랫감 */
function emoCard(e) {
  const s = sess();
  const inBasket = s.items.find((it) => it.id === e.id);
  return `<button class="emo ${inBasket ? "chosen" : ""}" data-act="emo" data-id="${e.id}" style="--c:${e.color}" aria-pressed="${!!inBasket}">
    ${clothSVG(e, { dirty: true, size: inBasket ? inBasket.size : 1 })}
    <span class="emo-text"><b>${esc(e.name)}</b><span class="cloth-name">${esc(e.cloth)}</span><small>${esc(e.example)}</small></span>
    ${inBasket ? `<span class="check" aria-hidden="true">✓</span>` : ""}
  </button>`;
}

function basketView() {
  const s = sess();
  const say = ui.say || (s.items.length >= 3 ? GUIDE.basketFull : GUIDE.basket);
  return `<main class="flow two">
    <section class="pick">
      <h2>무거운 마음</h2>
      <div class="emo-grid">${EMOTIONS.filter((e) => e.group === "heavy").map(emoCard).join("")}</div>
      <h2>아끼는 마음 <small>좋은 마음도 맡길 수 있어요</small></h2>
      <div class="emo-grid">${EMOTIONS.filter((e) => e.group === "keep").map(emoCard).join("")}</div>
    </section>
    <aside class="side">
      ${mongSays(say)}
      <div class="basket">
        <div class="basket-title">빨래 바구니 <small>${s.items.length}/3</small></div>
        <div class="slots">
          ${[0, 1, 2].map((i) => {
            const it = s.items[i];
            if (!it) return `<div class="slot empty"></div>`;
            const e = EMO[it.id];
            return `<button class="slot" data-act="unbasket" data-id="${it.id}" aria-label="${esc(e.name)} 빼기">
              ${clothSVG(e, { dirty: true, size: it.size })}<b>${esc(e.name)}</b><small>${SIZES[e.group][it.size - 1]}</small><span class="x" aria-hidden="true">×</span>
            </button>`;
          }).join("")}
        </div>
      </div>
      <button class="big" data-act="toStep" data-step="1" ${s.items.length ? "" : "disabled"}>세제 고르러 가기 →</button>
    </aside>
  </main>`;
}

/* ② 세제 */
function detergentView() {
  const s = sess();
  const ids = detsOf(s);
  const det = ids.length > 0;
  return `<main class="flow two">
    <section>
      ${mongSays(ui.say || GUIDE.detergent)}
      <div class="det-grid">
        ${DETERGENTS.map((d) => {
          const on = ids.includes(d.id);
          return `<button class="det ${on ? "chosen" : ""}" data-act="det" data-id="${d.id}" aria-pressed="${on}">
          ${bottleSVG(d)}<b>${d.name}</b><small>${d.mood}</small>${on ? `<span class="check" aria-hidden="true">${ids.indexOf(d.id) + 1}</span>` : ""}
        </button>`;
        }).join("")}
      </div>
      ${det ? `<div class="act-card">
        <span class="label">돌아가서 해 볼 작은 일</span>
        <b>${esc(actText(s.act))}</b>
        <button class="soft small" data-act="reAct">🔄 다른 걸로</button>
      </div>` : ""}
    </section>
    <aside class="side">
      <div class="mini-window" style="--water:${waterOf(ids)}"><div class="mini-water"></div></div>
      <p class="side-note">${det ? `${detNames(ids)} <small>(${ids.length}/3)</small><br>${detMoods(ids)}` : "세제를 고르면 물 색이 바뀌어요. 3개까지 섞을 수 있어요."}</p>
      <button class="big" data-act="toStep" data-step="2" ${det ? "" : "disabled"}>코스 고르러 가기 →</button>
      <button class="soft" data-act="toStep" data-step="0">← 빨랫감 다시 보기</button>
    </aside>
  </main>`;
}

/* ③ 코스 · 세탁 */
function remain(s) {
  const c = COURSE[s.course];
  if (s.step === 2 && s.washAt) return Math.max(0, (s.washAt + (c.wash * 1000) / SPEED - Date.now()) / 1000 * SPEED);
  if (s.step === 3 && s.dryAt) return Math.max(0, (s.dryAt + (c.dry * 1000) / SPEED - Date.now()) / 1000 * SPEED);
  return 0;
}

function machine(mode, s, done) {
  const ids = detsOf(s);
  const keepOnly = isKeepOnly(s.items);
  // 세제가 여러 개면 물이 여러 색으로 섞이고, 물결 위는 하얀 거품이에요.
  const wave = ids.length === 1 ? DET[ids[0]].water : "rgba(255,255,255,.8)";
  const items = s.items.map((it, i) => `<div class="tumble" style="--i:${i};--n:${s.items.length}">${clothSVG(EMO[it.id], { dirty: mode === "wash" && !done, size: it.size })}</div>`).join("");
  const bubbles = Array.from({ length: 10 }, (_, i) => `<span style="--x:${8 + ((i * 37) % 84)}%;--d:${2.4 + (i % 4) * 0.7}s;--w:${8 + (i % 3) * 6}px;--delay:${(i * 0.45).toFixed(2)}s"></span>`).join("");
  return `<div class="machine ${mode} ${done ? "done" : ""} ${keepOnly ? "scent" : ""}" style="--water:${mode === "wash" ? waterOf(ids) : "transparent"};--wave:${wave}">
    <div class="panel">
      <span class="knob"></span>
      <span class="screen" data-remain>${done ? "끝!" : fmtTime(remain(s))}</span>
      <span class="lamp"></span>
    </div>
    <div class="door"><div class="glass">
      <div class="water"><svg class="wave" viewBox="0 0 200 20" preserveAspectRatio="none"><path d="M0 10 Q25 0 50 10 T100 10 T150 10 T200 10 V20 H0 Z"/></svg></div>
      <div class="drum">${items}</div>
      <div class="bubbles">${bubbles}</div>
      <div class="shine"></div>
    </div></div>
  </div>`;
}

function waitExtras(s) {
  const memoOpen = ui.tmp.memoOpen ?? !!s.memo;
  return `<div class="wait-pick" role="group" aria-label="기다리는 동안">
      <button class="toggle ${memoOpen ? "" : "on"}" data-act="memo" data-open="0">☁️ 화면 보며 쉬기</button>
      <button class="toggle ${memoOpen ? "on" : ""}" data-act="memo" data-open="1">✏️ 마음 한 줄 남기기</button>
    </div>
    ${memoOpen ? `<label class="memo"><span>나만 보는 한 줄 (안 써도 돼요)</span>
      <textarea data-input="memo" maxlength="60" rows="2" placeholder="떠오르는 말을 적어도 되고, 비워 둬도 돼요.">${esc(s.memo)}</textarea></label>` : ""}`;
}

function washView() {
  const s = sess();
  const title = courseTitle(s.items);
  if (!s.washAt) {
    return `<main class="flow two">
      <section>
        ${mongSays(GUIDE.course)}
        <div class="course-grid">
          ${COURSES.map((c) => `<button class="course ${s.course === c.id ? "chosen" : ""}" data-act="course" data-id="${c.id}" aria-pressed="${s.course === c.id}">
            <b>${c.name}</b><small>${c.desc.replace("세탁", title === "향기 입히기" ? "향기" : "세탁")}</small>
          </button>`).join("")}
        </div>
      </section>
      <aside class="side">
        <p class="side-note">오늘은 <b>${title}</b> 코스예요.</p>
        <button class="big" data-act="startWash" ${s.course ? "" : "disabled"}>${title} 시작!</button>
        <button class="soft" data-act="toStep" data-step="1">← 세제 다시 고르기</button>
      </aside>
    </main>`;
  }
  const r = remain(s), done = r <= 0;
  const say = done ? GUIDE.washed : isKeepOnly(s.items) ? GUIDE.scenting : GUIDE.washing;
  return `<main class="flow wait">
    <div class="wait-main">
      ${machine("wash", s, done)}
      <div class="wait-side">
        ${mongSays(say)}
        ${waitExtras(s)}
        <button class="big" data-act="toDry" ${done ? "" : "disabled"}>${done ? "건조기로 옮기기 →" : `${title} 중… <span data-remain>${fmtTime(r)}</span>`}</button>
      </div>
    </div>
  </main>`;
}

/* ④ 건조 */
function dryView() {
  const s = sess();
  const r = remain(s), done = r <= 0;
  return `<main class="flow wait">
    <div class="wait-main">
      ${machine("dry", s, done)}
      <div class="wait-side">
        ${mongSays(done ? GUIDE.dried : GUIDE.drying)}
        ${waitExtras(s)}
        <button class="big" data-act="toFold" ${done ? "" : "disabled"}>${done ? "개러 가기 →" : `말리는 중… <span data-remain>${fmtTime(r)}</span>`}</button>
      </div>
    </div>
  </main>`;
}

/* ⑤ 개기 */
function foldedSquare(e, tilt = 0, cls = "") {
  return `<div class="folded ${cls}" style="--c:${e.color};--d:${shade(e.color, -0.18)};--tilt:${tilt}deg">${clothSVG(e, { dirty: false, size: 1 })}</div>`;
}

function foldView() {
  const s = sess();
  const tilts = s.tilts || [];
  const allDone = s.folded >= s.items.length;
  const stack = s.items.slice(0, s.folded).map((it, i) => foldedSquare(EMO[it.id], tilts[i] || 0)).reverse().join("");
  if (allDone) {
    return `<main class="flow two">
      <section class="table done-table">
        ${mongSays(GUIDE.folded)}
        <div class="stack big-stack">${stack}</div>
      </section>
      <aside class="side">
        <p class="side-note">${s.items.map((it) => esc(EMO[it.id].after)).join(", ")}</p>
        <button class="big" data-act="toReceipt" data-autofocus>확인증 받기 →</button>
      </aside>
    </main>`;
  }
  const it = s.items[s.folded], e = EMO[it.id];
  const st = ui.tmp.foldStage || 0;
  const c = e.color, back = shade(c, -0.1);
  let cloth;
  if (st === 0) {
    cloth = `<div class="cloth st0" tabindex="0" role="button" aria-label="${esc(e.after)} 반으로 접기" style="--c:${c};--b:${back}">
      <div class="half"></div>
      <div class="flap"><div class="face front"></div><div class="face back"></div></div>
      <div class="guide v"></div><div class="hand h-right" aria-hidden="true">👉</div>
    </div>`;
  } else if (st === 1) {
    cloth = `<div class="cloth st1" tabindex="0" role="button" aria-label="${esc(e.after)} 한 번 더 접기" style="--c:${c};--b:${back}">
      <div class="half"></div>
      <div class="flap"><div class="face front"></div><div class="face back"></div></div>
      <div class="guide h"></div><div class="hand h-down" aria-hidden="true">👇</div>
    </div>`;
  } else {
    cloth = foldedSquare(e, ui.tmp.tilt || 0, "pop");
  }
  const hint = st === 0 ? "왼쪽을 오른쪽으로 끌어서 접어요" : st === 1 ? "위쪽을 아래로 끌어서 접어요" : "네모나게 개었어요!";
  return `<main class="flow two">
    <section class="table">
      ${mongSays(GUIDE.fold)}
      <div class="fold-name"><b>${esc(e.after)}</b> <small>${s.folded + 1} / ${s.items.length}</small></div>
      <div class="fold-area">${cloth}</div>
      <p class="hint">${hint}<br><small>두 번 톡톡 눌러도 접혀요</small></p>
    </section>
    <aside class="side">
      <div class="stack">${stack || `<p class="side-note">갠 빨래가 여기 쌓여요</p>`}</div>
      <button class="big" disabled>다 개면 확인증이 나와요</button>
    </aside>
  </main>`;
}

function bindFold() {
  const cloth = $(".cloth");
  if (!cloth) return;
  const flap = $(".flap", cloth);
  const st = ui.tmp.foldStage || 0;
  const axis = st === 0 ? "Y" : "X";
  const sign = st === 0 ? 1 : -1;
  let start = null, prog = 0, moved = false, lastTap = 0, finished = false;
  const set = (p) => { flap.style.transform = `rotate${axis}(${sign * p * 180}deg)`; };
  const complete = () => {
    if (finished) return;
    finished = true;
    flap.style.transition = "";
    set(1);
    $(".hand", cloth)?.remove();
    Sound.pop();
    setTimeout(() => foldNext(), 420);
  };
  cloth.addEventListener("pointerdown", (ev) => {
    if (finished) return;
    start = { x: ev.clientX, y: ev.clientY };
    moved = false;
    cloth.setPointerCapture(ev.pointerId);
    flap.style.transition = "none";
  });
  cloth.addEventListener("pointermove", (ev) => {
    if (!start || finished) return;
    const d = st === 0 ? ev.clientX - start.x : ev.clientY - start.y;
    if (Math.abs(ev.clientX - start.x) + Math.abs(ev.clientY - start.y) > 8) moved = true;
    const full = st === 0 ? cloth.clientWidth : cloth.clientHeight;
    prog = clamp(d / full, 0, 1);
    set(prog);
  });
  const up = () => {
    if (!start || finished) return;
    start = null;
    flap.style.transition = "";
    if (moved) {
      if (prog > 0.2) complete();
      else { prog = 0; set(0); }
      return;
    }
    const now = Date.now();
    if (now - lastTap < 450) complete();
    lastTap = now;
  };
  cloth.addEventListener("pointerup", up);
  cloth.addEventListener("pointercancel", up);
  cloth.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); complete(); }
  });
}

function foldNext() {
  const s = sess();
  if (!s || s.step !== 4) return;
  const st = ui.tmp.foldStage || 0;
  if (st < 1) { ui.tmp.foldStage = st + 1; render(); return; }
  ui.tmp.foldStage = 2;
  ui.tmp.tilt = Math.round((Math.random() * 10 - 5) * 10) / 10;
  render();
  setTimeout(() => {
    const s2 = sess();
    if (!s2 || s2.step !== 4) return;
    s2.tilts = s2.tilts || [];
    s2.tilts[s2.folded] = ui.tmp.tilt;
    s2.folded += 1;
    ui.tmp.foldStage = 0;
    if (s2.folded >= s2.items.length) Sound.chime();
    savePriv();
    render();
  }, 750);
}

/* ⑥ 확인증 */
function receiptCard(r, { showMemo = true } = {}) {
  const ids = detsOf(r), course = COURSE[r.course];
  return `<article class="receipt" aria-label="마음 확인증 ${fmtNo(r.no)}">
    <header>
      ${mongSVG("tiny")}
      <div><b class="r-title">마음 확인증</b><span class="r-shop">${esc(appName())}</span></div>
    </header>
    <div class="r-meta"><span>${fmtDate(r.at)}</span><span>${fmtNo(r.no)}</span></div>
    <div class="r-who">${esc(r.who || "")}님이 맡긴 빨래</div>
    <hr>
    <ul class="r-items">
      ${r.items.map((it) => {
        const e = EMO[it.id];
        return `<li>${clothSVG(e, { dirty: false, size: it.size })}
          <span class="r-line"><span class="r-from">${esc(e.cloth)}</span><span class="r-arrow">→</span><b>${esc(e.after)}</b>
          <small>${esc(e.name)} · ${SIZES[e.group][it.size - 1]} <span class="size-dots">${"●".repeat(it.size)}${"○".repeat(3 - it.size)}</span></small></span>
        </li>`;
      }).join("")}
    </ul>
    <hr>
    <dl class="r-info">
      <dt>세제</dt><dd>${detNames(ids)} <small>(${detMoods(ids)})</small></dd>
      <dt>코스</dt><dd>${course.name} <small>${esc(courseTitle(r.items))}</small></dd>
      <dt>오늘의 작은 일</dt><dd><b>${esc(r.act)}</b></dd>
    </dl>
    <hr>
    <div class="r-words ${r.stamp ? "has-stamp" : ""}"><span>빨래방지기 몽이의 한마디</span><p>“${esc(r.words)}”</p>
      ${r.stamp ? `<div class="stamp" aria-label="${esc(r.stamp)} 도장"><span>${esc(r.stamp)}</span></div>` : ""}</div>
    ${showMemo && r.memo ? `<div class="r-memo"><span>나만 보는 한 줄</span><p>${esc(r.memo)}</p></div>` : ""}
    <div class="r-thanks">또 만나요 ☁</div>
  </article>`;
}

function sentBox(r) {
  if (!r.sent || !r.sent.length) return "";
  return `<ul class="sent-box">${r.sent.map((x) => {
    const m = db.mail.find((mm) => mm.id === x.id);
    const d = m && m.drink && DRINK[m.drink];
    return `<li>💌 <b>${esc(ege(pname(x.to)))}</b> 보냈어요${x.tag && TAG[x.tag] ? ` <small>${TAG[x.tag].icon} ${TAG[x.tag].text}</small>` : ""}
      ${d ? `<span class="got">${canSVG(d, "tiny")} ${esc(ga(pname(x.to)))} ${eul(d.name)} 건넸어요</span>` : ""}</li>`;
  }).join("")}</ul>`;
}

function makeReceipt() {
  const s = sess();
  const e = EMO[pick(s.items).id];
  const words = Math.random() < 0.2 ? pick(WORDS.common) : pick(WORDS[e.id] || WORDS.common);
  const nth = cur.priv.receipts.length + 1;
  return {
    no: cur.priv.no + 1,
    at: Date.now(),
    who: me().name,
    items: s.items.map((it) => ({ ...it })),
    dets: detsOf(s),
    act: actText(s.act),
    course: s.course,
    words,
    stamp: STAMPS[nth] || "",
    memo: (s.memo || "").trim(),
    sent: []
  };
}

// 확인증은 나오는 순간 보관함에 저장해요. "다 했어요"를 누르지 않고 앱을 닫아도 기록이 남아요.
function sessionReceipt() {
  const s = sess();
  if (!s) return null;
  const list = cur.priv.receipts;
  if (s.receipt && !s.receiptNo) { // 예전 방식(확인증을 빨래 안에만 들고 있던 것)
    if (!list.some((x) => x.no === s.receipt.no)) { list.push(s.receipt); cur.priv.no = Math.max(cur.priv.no, s.receipt.no); }
    s.receiptNo = s.receipt.no;
    delete s.receipt;
    savePriv();
  }
  let r = s.receiptNo && list.find((x) => x.no === s.receiptNo);
  if (!r) {
    r = makeReceipt();
    list.push(r);
    cur.priv.no = r.no;
    s.receiptNo = r.no;
    savePriv();
  }
  return r;
}

function receiptView() {
  const r = sessionReceipt();
  const care = heavyDays() >= 5 ? `<div class="care-note">${mongSVG("tiny")}<p>${careText(CARE.heavy)}</p></div>` : "";
  return `<main class="flow two receipt-step">
    <section class="center">${receiptCard(r)}${care}</section>
    <aside class="side">
      ${mongSays(GUIDE.receipt)}
      <p class="saved-note">📒 보관함에 저장했어요</p>
      ${sentBox(r)}
      <button class="big" data-act="keep" data-autofocus>다 했어요</button>
      <button class="soft" data-act="openSend" data-where="session">💌 가족에게 보내기</button>
      <button class="soft" data-act="saveImage" data-where="session">🖼️ 이미지로 저장</button>
    </aside>
  </main>`;
}

/* 마무리 */
function finishView() {
  const act = ui.tmp.finishAct || "";
  const say = todayCount() > 3 ? careText(CARE.many) : CARE.done;
  return topBar("", meChip()) + `
  <main class="narrow center finish">
    ${mongSays(say, "center big-mong")}
    <div class="act-card big-act">
      <span class="label">오늘은 여기까지! 작은 일 하나 하러 가 볼까?</span>
      <b>${esc(act)}</b>
      <small>화면을 끄고 해 봐요</small>
    </div>
    <button class="big" data-act="bye" data-autofocus>다녀올게요 👋</button>
    <button class="soft" data-act="archive">📒 보관함 보기</button>
  </main>`;
}

/* 보관함 */
function archiveView() {
  const list = cur.priv.receipts;
  const v = db.vault[cur.pid];
  const locked = !!cur.key;
  const tab = ui.tmp.archTab || "list";
  const tabs = `<div class="tabs" role="tablist">
      <button class="tab ${tab === "list" ? "on" : ""}" role="tab" aria-selected="${tab === "list"}" data-act="archTab" data-id="list">🧾 확인증</button>
      <button class="tab ${tab === "cal" ? "on" : ""}" role="tab" aria-selected="${tab === "cal"}" data-act="archTab" data-id="cal">📅 마음 달력</button>
    </div>`;
  if (tab === "cal") {
    return topBar("<b class='top-title'>📒 보관함</b>", meChip()) + `<main class="narrow archive">${tabs}${calendarView()}
      <div class="row"><button class="big" data-act="home">← 돌아가기</button></div></main>`;
  }
  return topBar("<b class='top-title'>📒 보관함</b>", meChip()) + `
  <main class="narrow archive">
    ${tabs}
    ${list.length ? `<div class="r-list">
      ${list.map((r, i) => ({ r, i })).reverse().map(({ r, i }) => `<button class="r-mini" data-act="openReceipt" data-i="${i}">
        <span class="r-mini-top"><b>${fmtNo(r.no)}</b>${r.stamp ? `<span class="mini-stamp">${esc(r.stamp)}</span>` : ""}</span>
        <span class="r-mini-icons">${r.items.map((it) => clothSVG(EMO[it.id], { dirty: false, size: it.size })).join("")}</span>
        <small>${fmtDate(r.at)}</small>${r.sent && r.sent.length ? `<small class="mini-sent">💌 ${r.sent.map((x) => esc(pname(x.to))).join(", ")}</small>` : ""}
        <span class="r-mini-names">${r.items.map((it) => esc(EMO[it.id].name)).join(" · ")}</span>
      </button>`).join("")}
    </div>` : `${mongSays("아직 확인증이 없어. 빨래를 하면 여기 모여.", "center")}`}

    <section class="card lock-card">
      ${locked ? `<h3>🔒 그림 비밀번호로 잠겨 있어요</h3>
        <p>이 프로필에 들어올 때 그림 비밀번호를 눌러야 해요. 엄마 아빠도 열 수 없어요.</p>
        <div class="row"><button class="soft" data-act="setlock">비밀번호 바꾸기</button><button class="soft" data-act="unlockRemove">잠금 풀기</button></div>`
      : `<h3>🔓 보관함 잠그기</h3>
        <p>그림 4개를 순서대로 눌러 비밀번호를 만들어요. 잠그면 ${esc(me().name)}만 열 수 있어요. 잊어버리면 보관함을 비우고 새로 시작해야 해요.</p>
        <div class="row"><button class="soft" data-act="setlock">그림 비밀번호 만들기</button></div>`}
    </section>
    <div class="row"><button class="big" data-act="home">← 돌아가기</button></div>
  </main>`;
}

/* 마음 달력 */
const shortCloth = (e) => e.cloth.split(" ").pop();
function calendarView() {
  const now = new Date();
  const cm = ui.tmp.calMonth || { y: now.getFullYear(), m: now.getMonth() };
  const { y, m } = cm;
  const startDay = new Date(y, m, 1).getDay();
  const days = new Date(y, m + 1, 0).getDate();
  const byDay = {}, counts = {};
  cur.priv.receipts.forEach((r) => {
    const d = new Date(r.at);
    if (d.getFullYear() !== y || d.getMonth() !== m) return;
    const list = (byDay[d.getDate()] = byDay[d.getDate()] || []);
    r.items.forEach((it) => {
      if (!EMO[it.id]) return;
      list.push(it.id);
      counts[it.id] = (counts[it.id] || 0) + 1;
    });
  });
  const diaryDays = new Set((cur.priv.diary || []).filter((e) => { const d = new Date(e.at); return d.getFullYear() === y && d.getMonth() === m; }).map((e) => new Date(e.at).getDate()));
  const isThis = y === now.getFullYear() && m === now.getMonth();
  const cells = [];
  for (let i = 0; i < startDay; i++) cells.push(`<div class="cal-day blank"></div>`);
  for (let d = 1; d <= days; d++) {
    const ids = byDay[d] || [];
    const shown = ids.slice(0, 6);
    cells.push(`<div class="cal-day ${isThis && d === now.getDate() ? "today" : ""}" ${ids.length ? `aria-label="${d}일: ${ids.map((id) => EMO[id].name).join(", ")}"` : ""}>
      <span class="num">${d}${diaryDays.has(d) ? `<span class="pen" title="마음 수첩">✏️</span>` : ""}</span>
      <span class="drops">${shown.map((id) => `<i style="--c:${EMO[id].color}"></i>`).join("")}${ids.length > 6 ? "<em>+</em>" : ""}</span>
    </div>`);
  }
  // 부드러운 요약 한 줄 (평가나 점수 없이)
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const when = isThis ? "이번 달엔" : `${m + 1}월엔`;
  let summary;
  if (!sorted.length) summary = isThis ? "이번 달은 아직 조용하네." : `${m + 1}월엔 맡긴 빨래가 없었어.`;
  else {
    const max = sorted[0][1];
    const top = sorted.filter(([, c]) => c === max).slice(0, 2).map(([id]) => `${EMO[id].name} ${shortCloth(EMO[id])}`);
    const last = top.pop();
    const names = (top.length ? top[0] + ", " : "") + iga(last);
    summary = max >= 2 ? `${when} ${names} 자주 왔네.` : `${when} ${names} 다녀갔네.`;
  }
  const legend = sorted.map(([id]) => `<span><i style="--c:${EMO[id].color}"></i>${esc(EMO[id].name)}</span>`).join("");
  return `<section class="card cal">
    <div class="cal-nav">
      <button class="icon-btn" data-act="calMove" data-d="-1" aria-label="지난달">‹</button>
      <b>${y}년 ${m + 1}월</b>
      <button class="icon-btn" data-act="calMove" data-d="1" aria-label="다음 달" ${isThis ? "disabled" : ""}>›</button>
    </div>
    <div class="cal-grid">
      ${"일월화수목금토".split("").map((w) => `<div class="cal-w">${w}</div>`).join("")}
      ${cells.join("")}
    </div>
    ${legend ? `<div class="cal-legend">${legend}</div>` : ""}
  </section>
  ${mongSays(summary, "center")}`;
}

/* 우편함 */
function inboxView() {
  const list = inboxOf(cur.pid).slice().reverse();
  return topBar("<b class='top-title'>📮 우편함</b>", meChip()) + `
  <main class="narrow inbox">
    ${list.length ? `<div class="letters">${list.map((m) => {
      const d = m.drink && DRINK[m.drink];
      return `<button class="letter ${m.read ? "" : "new"}" data-act="openLetter" data-id="${m.id}">
        <span class="env" aria-hidden="true">${m.read ? "✉️" : "💌"}</span>
        <span class="letter-text"><b>${esc(ga(pname(m.from)))} 보낸 마음 편지</b>
          <small>${fmtDate(m.at)} · ${fmtNo(m.receipt.no)}</small>
          ${m.tag && TAG[m.tag] ? `<span class="tag-chip ${m.tag}">${TAG[m.tag].icon} ${TAG[m.tag].text}</span>` : ""}
        </span>
        ${d ? canSVG(d, "tiny") : m.read ? "" : `<span class="new-dot">새 편지</span>`}
      </button>`;
    }).join("")}</div>` : mongSays("아직 편지가 없어.", "center")}
    <div class="row"><button class="big" data-act="home">← 돌아가기</button></div>
  </main>`;
}

function letterView() {
  const m = db.mail.find((mm) => mm.id === ui.tmp.letterId);
  if (!m) return inboxView();
  const tag = m.tag && TAG[m.tag];
  const d = m.drink && DRINK[m.drink];
  const say = m.tag === "talk" ? "말 걸어 달래. 가서 한마디 건네 볼까?" : m.tag === "know" ? "알고만 있어 달래. 마음 잘 받았어." : "마음 편지가 왔어.";
  return topBar("<b class='top-title'>💌 마음 편지</b>", meChip()) + `
  <main class="flow two letter-view">
    <section class="center">
      <div class="from-line">${esc(ga(pname(m.from)))} 보낸 마음 편지</div>
      ${tag ? `<div class="tag-banner ${m.tag}">${tag.icon} ${tag.text}</div>` : ""}
      ${receiptCard(m.receipt, { showMemo: false })}
    </section>
    <aside class="side">
      ${mongSays(say)}
      ${d ? `<div class="given">${canSVG(d)}<b>${eul(d.name)} 건넸어요</b></div>`
        : `<p class="side-note">글을 안 써도 돼. 음료 하나 건네 볼까?</p>
          <div class="cans">${DRINKS.map((x) => `<button class="can-btn" data-act="giveDrink" data-id="${x.id}">${canSVG(x)}<span>${x.name}</span></button>`).join("")}</div>`}
      <button class="big" data-act="inbox">← 우편함으로</button>
    </aside>
  </main>`;
}

/* 마음 수첩 (빨래와 따로, 마음을 적어 두는 곳) */
const DIARY_Q = [
  { k: "what", q: "오늘 어떤 일이 있었어?", ph: "생각나는 대로 적어도 돼." },
  { k: "feel", q: "그때 내 마음은 어땠어?", ph: "한 단어만 적어도 괜찮아." },
  { k: "say", q: "나에게 해 주고 싶은 말", ph: "친구한테 말하듯이 다정하게." }
];

function emoSticker(id) {
  const e = EMO[id];
  return e ? `<span class="sticker" style="--c:${e.color}"><i></i>${esc(e.name)}</span>` : "";
}

function diaryView() {
  const list = (cur.priv.diary || []).slice().reverse();
  const locked = !!cur.key;
  return topBar("<b class='top-title'>📔 마음 수첩</b>", meChip()) + `
  <main class="narrow diary">
    ${mongSays(list.length ? "지금까지 적은 마음들이야." : "빨래랑 따로, 마음을 적어 두는 수첩이야. 짧게 써도 돼.", "center")}
    <button class="big" data-act="diaryNew" data-autofocus>✏️ ${cur.priv.diaryDraft && !cur.priv.diaryDraft.id ? "쓰던 쪽 이어 쓰기" : "새로 쓰기"}</button>
    <p class="note">${locked ? "🔒 보관함이 잠겨 있어서 수첩도 나만 볼 수 있어요." : "보관함을 그림 비밀번호로 잠그면 수첩도 같이 잠겨요."}</p>
    <div class="pages">
      ${list.map((e) => `<article class="page">
        <header><b>${fmtDate(e.at)}</b>
          <span class="page-btns"><button class="soft small" data-act="diaryEdit" data-id="${e.id}">고치기</button><button class="soft small danger" data-act="diaryDel" data-id="${e.id}">지우기</button></span>
        </header>
        ${e.emos && e.emos.length ? `<div class="stickers">${e.emos.map(emoSticker).join("")}</div>` : ""}
        ${DIARY_Q.filter((q) => e[q.k]).map((q) => `<p class="q">${q.q}</p><p class="a">${esc(e[q.k])}</p>`).join("")}
      </article>`).join("")}
    </div>
    <div class="row"><button class="soft" data-act="home">← 돌아가기</button></div>
  </main>`;
}

function diaryEditView() {
  const d = cur.priv.diaryDraft;
  if (!d) return diaryView();
  const chips = (group) => EMOTIONS.filter((e) => e.group === group).map((e) => {
    const on = d.emos.includes(e.id);
    return `<button class="emo-chip ${on ? "on" : ""}" style="--c:${e.color}" data-act="diaryEmo" data-id="${e.id}" aria-pressed="${on}"><i></i>${esc(e.name)}</button>`;
  }).join("");
  return topBar(`<b class='top-title'>📔 ${d.id ? "수첩 고치기" : "새로 쓰기"}</b>`, meChip()) + `
  <main class="narrow diary-edit">
    <section class="page paper">
      <header><b>${fmtDate(d.at || Date.now())}</b></header>
      <p class="q">오늘의 마음 스티커 <small>(3개까지, 안 붙여도 돼요)</small></p>
      <div class="chips"><span class="chip-label">무거운 마음</span>${chips("heavy")}</div>
      <div class="chips"><span class="chip-label">아끼는 마음</span>${chips("keep")}</div>
      ${DIARY_Q.map((q) => `<label class="q-block"><span class="q">${q.q}</span>
        <textarea data-input="diary" data-k="${q.k}" maxlength="300" rows="3" placeholder="${q.ph}">${esc(d[q.k] || "")}</textarea></label>`).join("")}
      <p class="note left">다 비워 둬도 괜찮아요. 쓰고 싶은 것만 써요.</p>
    </section>
    <button class="big" data-act="diarySave">수첩에 넣기</button>
    <div class="row"><button class="soft" data-act="diaryCancel">${d.id ? "고치지 않을래" : "나중에 쓸래"}</button></div>
  </main>`;
}

/* 그림 비밀번호 만들기 */
function setLockView() {
  const t = ui.tmp;
  const msg = t.lockMsg || (t.lockFirst ? "한 번 더 똑같이 눌러 줘." : "그림 4개를 순서대로 눌러 줘. 같은 그림을 또 눌러도 돼.");
  return topBar("<b class='top-title'>그림 비밀번호</b>", meChip()) + `
  <main class="narrow center">
    ${mongSays(msg, "center")}
    ${picPad(t.lockSeq, "lockPic")}
    <p class="note">비밀번호는 이 기기 어디에도 그대로 적어 두지 않아요. 잊으면 아무도 열 수 없어요.</p>
    <button class="soft" data-act="archive">← 그만두기</button>
  </main>`;
}

/* 설정 */
function settingsView() {
  const st = db.settings;
  const toggle = (k, label, desc) => `<label class="switch-row"><span><b>${label}</b><small>${desc}</small></span>
    <input type="checkbox" data-setting="${k}" ${st[k] ? "checked" : ""}><span class="switch" aria-hidden="true"></span></label>`;
  return topBar("<b class='top-title'>⚙️ 설정</b>") + `
  <main class="narrow settings">
    <section class="card">
      <h3>가족 프로필</h3>
      ${db.profiles.map((p) => `<div class="prof-row">
        <button class="ani-btn" data-act="cycleAnimal" data-id="${p.id}" aria-label="${esc(p.name)} 동물 바꾸기">${p.animal}</button>
        <input type="text" maxlength="6" value="${esc(p.name)}" data-input="name" data-id="${p.id}" aria-label="이름">
        ${p.kid ? `<small class="tag">아이</small>` : ""}
      </div>`).join("")}
      <p class="note left">동물을 누르면 다른 동물로 바뀌어요.</p>
    </section>
    <section class="card">
      <h3>화면과 소리</h3>
      ${toggle("bigText", "글씨 크게", "모든 글씨를 조금 더 크게 보여 줘요")}
      ${toggle("sound", "소리", "물소리와 퐁 소리 (기본은 꺼짐)")}
      ${toggle("calm", "움직임 줄이기", "구름, 거품, 세탁기 움직임을 줄여요")}
    </section>
    <section class="card">
      <h3>기록 지우기</h3>
      <p>지우면 그 사람의 확인증, 하던 빨래, 받은 편지, 그림 비밀번호가 모두 사라져요. 되돌릴 수 없어요.</p>
      <div class="row wrap">${db.profiles.map((p) => `<button class="soft danger" data-act="askWipe" data-id="${p.id}">${p.animal} ${esc(p.name)} 기록 지우기</button>`).join("")}</div>
    </section>
    <section class="card">
      <h3>이 기기에 저장된 기록</h3>
      <ul class="store-list">${db.profiles.map((p) => {
        const v = db.vault[p.id];
        const txt = !v ? "아직 없어요" : v.locked ? "🔒 잠겨 있어요" : `확인증 ${(v.data.receipts || []).length}장 · 수첩 ${(v.data.diary || []).length}쪽`;
        return `<li><span>${p.animal} ${esc(p.name)}</span><b>${txt}</b></li>`;
      }).join("")}</ul>
      <p class="note left">기록은 앱을 연 곳마다 따로 저장돼요. 카카오톡 안 창, 크롬, 홈 화면 앱(아이폰은 사파리와 홈 화면 앱도)이 서로 달라요. <b>늘 같은 곳(홈 화면 앱 추천)에서 열어 주세요.</b></p>
    </section>
    <section class="card">
      <h3>기기 바꾸기</h3>
      <p>모든 기록을 파일 하나로 내보내고, 새 기기에서 가져올 수 있어요. 잠긴 보관함은 잠긴 채로 옮겨져서 같은 그림 비밀번호로 열어요.</p>
      <div class="row wrap">
        <button class="soft" data-act="export">📤 내보내기</button>
        <label class="soft file-btn">📥 가져오기<input type="file" accept="application/json,.json" data-input="import" class="vh"></label>
      </div>
    </section>
    <p class="note">모든 기록은 이 기기에만 저장돼요. 인터넷으로 아무것도 보내지 않아요.</p>
    <div class="row"><button class="big" data-act="who">← 돌아가기</button></div>
  </main>`;
}

/* 팝업 */
function modalView(fresh) {
  const m = ui.modal;
  let inner = "";
  if (m.type === "size") {
    const e = EMO[m.id];
    const q = e.group === "keep" ? "이 마음은 얼마나 커?" : "얼룩이 얼마나 커?";
    inner = `<h3>${esc(e.name)} · ${esc(e.cloth)}</h3>
      ${e.id === "unknown" ? `<p class="soft-text">${GUIDE.unknown}</p>` : ""}
      <p>${q}</p>
      <div class="size-grid">${[1, 2, 3].map((n) => `<button class="size" data-act="size" data-n="${n}">
        ${clothSVG(e, { dirty: true, size: n })}<b>${SIZES[e.group][n - 1]}</b></button>`).join("")}</div>
      <button class="soft" data-act="closeModal">안 넣을래</button>`;
  } else if (m.type === "receipt") {
    const r = cur.priv.receipts[m.i];
    inner = receiptCard(r) + sentBox(r) + `<div class="row wrap">
        <button class="soft" data-act="openSend" data-where="archive" data-i="${m.i}">💌 가족에게 보내기</button>
        <button class="soft" data-act="saveImage" data-where="archive" data-i="${m.i}">🖼️ 이미지로 저장</button>
      </div><button class="big" data-act="closeModal">닫기</button>`;
  } else if (m.type === "send") {
    const r = sendTarget();
    const already = new Set((r.sent || []).map((x) => x.to));
    const others = db.profiles.filter((p) => p.id !== cur.pid);
    inner = `<h3>누구에게 보낼까?</h3>
      <div class="send-to">${others.map((p) => `<button class="pick-who ${m.to.includes(p.id) ? "on" : ""}" data-act="sendTo" data-id="${p.id}" aria-pressed="${m.to.includes(p.id)}" ${already.has(p.id) ? "disabled" : ""}>
        <span class="ani">${p.animal}</span><b>${esc(p.name)}</b>${already.has(p.id) ? "<small>보냈어요</small>" : ""}</button>`).join("")}</div>
      <p>같이 붙일 말 <small>(안 붙여도 돼요)</small></p>
      <div class="tag-pick">${MAIL_TAGS.map((t) => `<button class="toggle ${m.tag === t.id ? "on" : ""}" data-act="sendTag" data-id="${t.id}" aria-pressed="${m.tag === t.id}">${t.icon} ${t.text}</button>`).join("")}</div>
      <p class="note">'나만 보는 한 줄'은 보내지 않아요.</p>
      <div class="row"><button class="soft" data-act="closeSend">안 보낼래</button>
      <button class="big inline" data-act="sendGo" ${m.to.length ? "" : "disabled"}>보내기</button></div>`;
  } else if (m.type === "confirm") {
    inner = `<p class="confirm-text">${m.text}</p>
      <div class="row"><button class="soft" data-act="closeModal">아니요</button>
      <button class="soft danger ${m.sure ? "sure" : ""}" data-act="confirmYes">${m.sure ? "정말요? 한 번 더 누르면 실행돼요" : m.yes}</button></div>`;
  }
  return `<div class="modal-back ${fresh ? "enter" : ""}" data-act="closeModalBack"><div class="modal m-${m.type}" role="dialog" aria-modal="true">${inner}</div></div>`;
}

/* ───────────── 이미지로 저장 (그림판에 직접 그려요, 바깥으로 보내지 않아요) ───────────── */

function svgImage(svg, size) {
  return new Promise((res) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => res(null);
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg.replace("<svg ", `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" `));
  });
}

function wrapText(ctx, text, maxW) {
  const words = String(text).split(" ");
  const lines = [];
  let line = "";
  words.forEach((w) => {
    const t = line ? line + " " + w : w;
    if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t;
  });
  if (line) lines.push(line);
  return lines;
}

async function receiptPNG(r) {
  try { await document.fonts.ready; } catch (e) { /* 글꼴이 없어도 그려요 */ }
  const W = 760, X = 70, RW = W - X * 2, P = 40;
  const TITLE = "Jua, 'Gowun Dodum', sans-serif", BODY = "'Gowun Dodum', sans-serif";
  const imgs = await Promise.all(r.items.map((it) => svgImage(clothSVG(EMO[it.id], { dirty: false, size: it.size }), 96)));
  const mong = await svgImage(mongSVG(), 110);
  const ids = detsOf(r), course = COURSE[r.course];
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");

  // 그리기 (draw가 false면 높이만 재요)
  const layout = (draw) => {
    let y = 70;
    const L = X + P, R = X + RW - P, w = R - L;
    const text = (t, x, yy, font, color, align = "left") => { if (!draw) return; ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.fillText(t, x, yy); };
    const dash = () => { if (draw) { ctx.save(); ctx.setLineDash([8, 8]); ctx.strokeStyle = "#E3D9C4"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(R, y); ctx.stroke(); ctx.restore(); } y += 30; };
    if (draw && mong) ctx.drawImage(mong, W / 2 - 150, y - 6, 88, 80);
    text("마음 확인증", W / 2 - 50, y + 40, `40px ${TITLE}`, "#3D6FB8");
    text(appName(), W / 2 - 50, y + 72, `22px ${BODY}`, "#6B7890");
    y += 120;
    text(fmtDate(r.at), L, y, `22px ${BODY}`, "#6B7890");
    text(fmtNo(r.no), R, y, `22px ${BODY}`, "#6B7890", "right");
    y += 34;
    text(`${r.who || ""}님이 맡긴 빨래`, L, y, `22px ${BODY}`, "#6B7890");
    y += 26; dash();
    r.items.forEach((it, i) => {
      const e = EMO[it.id];
      if (draw && imgs[i]) ctx.drawImage(imgs[i], L, y - 8, 76, 76);
      text(`${e.cloth} →`, L + 92, y + 22, `22px ${BODY}`, "#8A93A6");
      text(e.after, L + 92, y + 52, `28px ${TITLE}`, "#3D6FB8");
      text(`${e.name} · ${SIZES[e.group][it.size - 1]}`, L + 92, y + 80, `20px ${BODY}`, "#6B7890");
      if (draw) for (let k = 0; k < 3; k++) {
        ctx.beginPath(); ctx.arc(R - 50 + k * 22, y + 74, 7, 0, Math.PI * 2);
        ctx.fillStyle = k < it.size ? "#6FA8F5" : "#fff"; ctx.fill();
        ctx.strokeStyle = "#6FA8F5"; ctx.lineWidth = 2; ctx.stroke();
      }
      y += 104;
    });
    dash();
    const row = (k, v, font) => {
      text(k, L, y + 6, `22px ${BODY}`, "#6B7890");
      ctx.font = font;
      const lines = wrapText(ctx, v, w - 190);
      lines.forEach((ln, i) => text(ln, L + 190, y + 6 + i * 36, font, "#2F3A4F"));
      y += 22 + lines.length * 36;
    };
    row("세제", `${detNames(ids)} (${detMoods(ids)})`, `24px ${BODY}`);
    row("코스", `${course.name} · ${courseTitle(r.items)}`, `24px ${BODY}`);
    row("오늘의 작은 일", r.act, `28px ${TITLE}`);
    y += 4; dash();
    text("빨래방지기 몽이의 한마디", L, y + 6, `20px ${BODY}`, "#6B7890");
    y += 46;
    ctx.font = `30px ${TITLE}`;
    wrapText(ctx, `“${r.words}”`, w - (r.stamp ? 140 : 0)).forEach((ln) => { text(ln, L, y, `30px ${TITLE}`, "#3D6FB8"); y += 42; });
    if (r.stamp && draw) {
      const sy = y - 70;
      ctx.save(); ctx.translate(R - 60, sy); ctx.rotate(-0.25);
      ctx.strokeStyle = "#E88AA6"; ctx.fillStyle = "rgba(255,240,245,.6)"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 0, 58, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 50, 0, Math.PI * 2); ctx.stroke();
      ctx.font = `22px ${TITLE}`; ctx.fillStyle = "#E88AA6"; ctx.textAlign = "center";
      wrapText(ctx, r.stamp, 86).forEach((ln, i, a) => ctx.fillText(ln, 0, 8 + (i - (a.length - 1) / 2) * 26));
      ctx.restore();
    }
    y += 20;
    text("또 만나요 ☁", W / 2, y, `22px ${BODY}`, "#6B7890", "center");
    return y + 50;
  };

  const H = layout(false) + 40;
  canvas.width = W; canvas.height = H;
  ctx.fillStyle = "#EEF5FF"; ctx.fillRect(0, 0, W, H);
  // 영수증 종이 (아래는 동글동글)
  const top = 40, bottom = H - 40;
  ctx.save();
  ctx.shadowColor = "rgba(61,111,184,.18)"; ctx.shadowBlur = 30; ctx.shadowOffsetY = 10;
  ctx.fillStyle = "#FFFBF3";
  ctx.beginPath();
  ctx.moveTo(X, top + 10); ctx.quadraticCurveTo(X, top, X + 10, top); ctx.lineTo(X + RW - 10, top); ctx.quadraticCurveTo(X + RW, top, X + RW, top + 10);
  ctx.lineTo(X + RW, bottom);
  for (let x = X + RW; x > X; x -= 20) ctx.arc(x - 10, bottom, 10, 0, Math.PI, false);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  layout(true);
  return new Promise((res) => canvas.toBlob(res, "image/png"));
}

async function saveImage(r) {
  toast("이미지를 만드는 중이에요…");
  const blob = await receiptPNG(r);
  if (!blob) { toast("이미지를 만들지 못했어요."); return; }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `mind-receipt-${String(r.no).padStart(4, "0")}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  toast("이미지로 저장했어요");
}

// 보내기 팝업이 어떤 확인증을 보내는지
function sendTarget() {
  const m = ui.modal;
  return m.where === "archive" ? cur.priv.receipts[m.i] : sessionReceipt();
}

function receiptFor(d) {
  return d.where === "archive" ? cur.priv.receipts[Number(d.i)] : sessionReceipt();
}

/* ───────────── 동작 ───────────── */

function newSession() {
  return { step: 0, items: [], det: null, act: null, course: null, memo: "", washAt: null, dryAt: null, folded: 0, tilts: [], receipt: null, startedAt: Date.now(), dets: [] };
}

function enterProfile(pid, priv, key = null, salt = null) {
  cur = { pid, key, salt, priv: { ...emptyPriv(), ...priv } };
  ui.say = null;
  ui.tmp = {};
  ui.screen = "home";
  render();
}

function leaveProfile() {
  flushMemo();
  cur = { pid: null, key: null, salt: null, priv: null };
  ui = { screen: "who", modal: null, say: null, tmp: {} };
  render();
}

let memoTimer = 0;
function flushMemo() {
  if (memoTimer) { clearTimeout(memoTimer); memoTimer = 0; savePriv(); }
}

const ACTIONS = {
  who: () => leaveProfile(),
  settings: () => { ui.screen = "settings"; render(); },
  pick: ({ id }) => {
    const v = db.vault[id];
    if (v && v.locked) {
      ui.tmp = { unlockPid: id, seq: [] };
      ui.screen = "unlock";
      render();
    } else enterProfile(id, (v && v.data) || emptyPriv());
  },
  unlockPic: async ({ id }) => {
    const t = ui.tmp;
    if (t.busy || t.seq.length >= 4) return;
    t.seq.push(id);
    t.wrong = false;
    if (t.seq.length < 4) { render(); return; }
    t.busy = true;
    render();
    try {
      const opened = await openVault(db.vault[t.unlockPid], t.seq);
      enterProfile(t.unlockPid, opened.data, opened.key, opened.salt);
    } catch (e) {
      ui.tmp = { unlockPid: t.unlockPid, seq: [], wrong: true };
      render();
    }
  },
  forgot: () => { ui.tmp.forgotSure = false; ui.screen = "forgot"; render(); },
  unlockBack: () => { ui.tmp = { unlockPid: ui.tmp.unlockPid, seq: [] }; ui.screen = "unlock"; render(); },
  wipeLocked: () => {
    if (!ui.tmp.forgotSure) { ui.tmp.forgotSure = true; render(); return; }
    const pid = ui.tmp.unlockPid;
    db.vault[pid] = { locked: false, data: emptyPriv() };
    saveDb();
    toast("보관함을 비웠어요. 새로 시작해요!");
    enterProfile(pid, emptyPriv());
  },
  home: () => { flushMemo(); ui.modal = null; ui.say = null; ui.screen = "home"; render(); },
  start: () => { cur.priv.session = newSession(); savePriv(); ui.say = null; ui.screen = "flow"; render(); },
  resume: () => { ui.say = null; ui.tmp = {}; ui.screen = "flow"; render(); },
  restart: () => {
    ui.modal = { type: "confirm", text: "하던 빨래를 그만두고 처음부터 다시 할까요?", yes: "처음부터 다시", run: () => { cur.priv.session = null; savePriv(); ACTIONS.start(); } };
    render();
  },
  emo: ({ id }) => {
    const s = sess();
    const i = s.items.findIndex((it) => it.id === id);
    if (i >= 0) { s.items.splice(i, 1); ui.say = null; savePriv(); render(); return; }
    if (s.items.length >= 3) { ui.say = "바구니가 꽉 찼어. 하나를 빼면 다른 걸 넣을 수 있어."; render(); return; }
    ui.modal = { type: "size", id };
    render();
  },
  size: ({ n }) => {
    const s = sess(), id = ui.modal.id;
    s.items.push({ id, size: Number(n) });
    ui.modal = null;
    ui.say = id === "unknown" ? GUIDE.unknown : EMO[id].group === "keep" ? GUIDE.keep : null;
    Sound.pop();
    savePriv();
    render();
  },
  unbasket: ({ id }) => { const s = sess(); s.items = s.items.filter((it) => it.id !== id); ui.say = null; savePriv(); render(); },
  toStep: ({ step }) => {
    const s = sess();
    s.step = Number(step);
    ui.say = null;
    savePriv();
    render();
  },
  det: ({ id }) => {
    const s = sess();
    let ids = detsOf(s);
    ui.say = null;
    if (ids.includes(id)) ids = ids.filter((x) => x !== id);
    else if (ids.length >= 3) { ui.say = GUIDE.detergentFull; render(); return; }
    else ids = [...ids, id];
    s.dets = ids;
    s.det = ids[0] || null;
    // 작은 일은 고른 세제들 중에서 하나. 지금 것이 아직 들어 있으면 그대로 둬요.
    const acts = actsOf(ids);
    if (!acts.length) s.act = null;
    else if (!s.act || !acts.some((a) => actText(a) === actText(s.act))) s.act = pick(acts);
    Sound.pop();
    savePriv();
    render();
  },
  reAct: () => {
    const s = sess(), acts = actsOf(detsOf(s));
    if (acts.length > 1) {
      let a;
      do { a = pick(acts); } while (actText(a) === actText(s.act));
      s.act = a;
    }
    savePriv();
    render();
  },
  course: ({ id }) => { sess().course = id; Sound.pop(); savePriv(); render(); },
  startWash: () => { const s = sess(); s.washAt = Date.now(); ui.tmp.memoOpen = undefined; savePriv(); render(); },
  toDry: () => { const s = sess(); s.step = 3; s.dryAt = Date.now(); savePriv(); render(); },
  toFold: () => { const s = sess(); s.step = 4; s.folded = 0; s.tilts = []; ui.tmp.foldStage = 0; savePriv(); render(); },
  toReceipt: () => { const s = sess(); s.step = 5; savePriv(); render(); },
  memo: ({ open }) => { ui.tmp.memoOpen = open === "1"; render(); if (open === "1") $("textarea[data-input=memo]")?.focus(); },
  keep: () => {
    const r = sessionReceipt();
    ui.tmp.finishAct = r ? r.act : "";
    cur.priv.session = null;
    savePriv();
    Sound.chime();
    ui.screen = "finish";
    render();
  },
  bye: () => leaveProfile(),
  archive: () => { ui.screen = "archive"; render(); },
  openReceipt: ({ i }) => { ui.modal = { type: "receipt", i: Number(i) }; render(); },
  closeModal: () => { ui.modal = null; render(); },
  closeModalBack: (_, el, ev) => { if (ev.target === el) ACTIONS.closeModal(); },
  confirmYes: () => {
    const m = ui.modal;
    if (!m.sure) { m.sure = true; render(); return; }
    ui.modal = null;
    m.run();
  },
  setlock: () => { ui.tmp = { lockSeq: [], lockFirst: null, lockMsg: "" }; ui.screen = "setlock"; render(); },
  lockPic: async ({ id }) => {
    const t = ui.tmp;
    if (t.busy || t.lockSeq.length >= 4) return;
    t.lockSeq.push(id);
    t.lockMsg = "";
    if (t.lockSeq.length < 4) { render(); return; }
    if (!t.lockFirst) { t.lockFirst = t.lockSeq; t.lockSeq = []; render(); return; }
    if (t.lockFirst.join() !== t.lockSeq.join()) {
      ui.tmp = { lockSeq: [], lockFirst: null, lockMsg: "둘이 달랐어. 처음부터 다시 해 볼까?" };
      render();
      return;
    }
    t.busy = true;
    t.lockMsg = "잠그는 중이야…";
    render();
    const salt = crypto.getRandomValues(new Uint8Array(16));
    cur.key = await makeKey(t.lockSeq, salt);
    cur.salt = salt;
    await savePriv();
    toast("보관함을 잠갔어요 🔒");
    ui.tmp = {};
    ui.screen = "archive";
    render();
  },
  unlockRemove: () => {
    ui.modal = { type: "confirm", text: "잠금을 풀까요? 풀면 누구나 이 프로필의 보관함을 볼 수 있어요.", yes: "잠금 풀기", run: async () => { cur.key = null; cur.salt = null; await savePriv(); toast("잠금을 풀었어요"); render(); } };
    render();
  },
  cycleAnimal: ({ id }) => {
    const p = profile(id);
    p.animal = ANIMALS[(ANIMALS.indexOf(p.animal) + 1) % ANIMALS.length];
    saveDb();
    render();
  },
  diary: () => { flushMemo(); ui.screen = "diary"; render(); },
  diaryNew: () => {
    const dr = cur.priv.diaryDraft;
    if (!dr || dr.id) cur.priv.diaryDraft = { id: null, at: null, emos: [], what: "", feel: "", say: "" };
    ui.screen = "diaryEdit";
    render();
  },
  diaryEdit: ({ id }) => {
    const e = cur.priv.diary.find((x) => x.id === id);
    if (!e) return;
    cur.priv.diaryDraft = JSON.parse(JSON.stringify(e));
    ui.screen = "diaryEdit";
    render();
  },
  diaryEmo: ({ id }) => {
    const d = cur.priv.diaryDraft;
    if (d.emos.includes(id)) d.emos = d.emos.filter((x) => x !== id);
    else if (d.emos.length >= 3) { toast("스티커는 3개까지 붙일 수 있어요"); return; }
    else d.emos.push(id);
    savePriv();
    render();
  },
  diarySave: () => {
    const d = cur.priv.diaryDraft;
    if (!d) return;
    const text = DIARY_Q.some((q) => (d[q.k] || "").trim());
    if (!text && !d.emos.length) { toast("스티커 하나나 한 줄만 있어도 넣을 수 있어요"); return; }
    clearTimeout(memoTimer); memoTimer = 0;
    const entry = { id: d.id || rid(), at: d.at || Date.now(), emos: d.emos.slice(0, 3) };
    DIARY_Q.forEach((q) => { entry[q.k] = (d[q.k] || "").trim(); });
    const list = cur.priv.diary;
    const i = list.findIndex((x) => x.id === entry.id);
    if (i >= 0) list[i] = entry; else list.push(entry);
    cur.priv.diaryDraft = null;
    savePriv();
    Sound.chime();
    toast("수첩에 넣었어요 📔");
    ui.screen = "diary";
    render();
  },
  diaryCancel: () => {
    flushMemo();
    if (cur.priv.diaryDraft && cur.priv.diaryDraft.id) { cur.priv.diaryDraft = null; savePriv(); }
    ui.screen = "diary";
    render();
  },
  diaryDel: ({ id }) => {
    ui.modal = { type: "confirm", text: "이 쪽을 지울까요? 되돌릴 수 없어요.", yes: "지우기", run: () => {
      cur.priv.diary = cur.priv.diary.filter((x) => x.id !== id);
      savePriv();
      render();
    } };
    render();
  },
  setStatus: ({ id }) => {
    if (id) db.status[cur.pid] = { s: id, d: dayKey(Date.now()) };
    else delete db.status[cur.pid];
    saveDb();
    render();
  },
  drinkSeen: ({ id }) => {
    const m = db.mail.find((mm) => mm.id === id);
    if (m) { m.drinkSeen = true; saveDb(); }
    render();
  },
  inbox: () => { ui.screen = "inbox"; ui.tmp.letterId = null; render(); },
  openLetter: ({ id }) => {
    const m = db.mail.find((mm) => mm.id === id);
    if (!m) return;
    if (!m.read) { m.read = true; saveDb(); }
    ui.tmp.letterId = id;
    ui.screen = "letter";
    render();
  },
  giveDrink: ({ id }) => {
    const m = db.mail.find((mm) => mm.id === ui.tmp.letterId);
    if (!m || m.drink) return;
    m.drink = id; m.drinkAt = Date.now(); m.drinkSeen = false;
    saveDb();
    Sound.chime();
    toast(`${eul(DRINK[id].name)} 건넸어요`);
    render();
  },
  openSend: (d) => {
    ui.modal = { type: "send", where: d.where, i: d.where === "archive" ? Number(d.i) : null, to: [], tag: null };
    render();
  },
  sendTo: ({ id }) => {
    const m = ui.modal;
    m.to = m.to.includes(id) ? m.to.filter((x) => x !== id) : [...m.to, id];
    render();
  },
  sendTag: ({ id }) => { ui.modal.tag = ui.modal.tag === id ? null : id; render(); },
  closeSend: () => { const m = ui.modal; ui.modal = m.where === "archive" ? { type: "receipt", i: m.i } : null; render(); },
  sendGo: () => {
    const m = ui.modal, r = sendTarget();
    if (!r || !m.to.length) return;
    r.sent = r.sent || [];
    const { memo, sent, ...shared } = r; // '나만 보는 한 줄'과 보낸 기록은 빼고 보내요
    m.to.forEach((to) => {
      const id = rid();
      db.mail.push({ id, from: cur.pid, to, at: Date.now(), receipt: JSON.parse(JSON.stringify(shared)), tag: m.tag, read: false, drink: null, drinkAt: null, drinkSeen: false });
      r.sent.push({ to, tag: m.tag, id });
    });
    saveDb();
    savePriv();
    Sound.chime();
    toast(`${m.to.map((to) => ege(pname(to))).join(", ")} 보냈어요 💌`);
    ui.modal = m.where === "archive" ? { type: "receipt", i: m.i } : null;
    render();
  },
  saveImage: (d) => { const r = receiptFor(d); if (r) saveImage(r); },
  archTab: ({ id }) => { ui.tmp.archTab = id; render(); },
  calMove: ({ d }) => {
    const now = new Date();
    const cm = ui.tmp.calMonth || { y: now.getFullYear(), m: now.getMonth() };
    const t = new Date(cm.y, cm.m + Number(d), 1);
    ui.tmp.calMonth = { y: t.getFullYear(), m: t.getMonth() };
    render();
  },
  export: async () => {
    await saveChain;
    const blob = new Blob([JSON.stringify(db, null, 1)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mind-laundry-${dayKey(Date.now())}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    toast("파일로 내보냈어요");
  },
  askWipe: ({ id }) => {
    const p = profile(id);
    ui.modal = {
      type: "confirm",
      text: `<b>${esc(p.name)}</b>의 기록을 모두 지울까요?<br>확인증, 하던 빨래, 받은 편지, 그림 비밀번호가 사라지고 되돌릴 수 없어요.`,
      yes: "지우기",
      run: () => {
        delete db.vault[id];
        delete db.status[id];
        db.mail = db.mail.filter((m) => m.to !== id); // 그 사람이 받은 편지함도 비워요
        saveDb();
        toast(`${p.name}의 기록을 지웠어요`);
        render();
      }
    };
    render();
  }
};

app.addEventListener("click", (ev) => {
  const el = ev.target.closest("[data-act]");
  if (!el || el.disabled) return;
  const fn = ACTIONS[el.dataset.act];
  if (!fn) return;
  if (el.dataset.act !== "closeModalBack") Sound.pop();
  fn(el.dataset, el, ev);
});

app.addEventListener("input", (ev) => {
  const el = ev.target;
  if (el.dataset.input === "diary" && cur.priv && cur.priv.diaryDraft) {
    cur.priv.diaryDraft[el.dataset.k] = el.value.slice(0, 300);
    clearTimeout(memoTimer);
    memoTimer = setTimeout(() => { memoTimer = 0; savePriv(); }, 400);
  } else if (el.dataset.input === "memo" && sess()) {
    sess().memo = el.value.slice(0, 60);
    clearTimeout(memoTimer);
    memoTimer = setTimeout(() => { memoTimer = 0; savePriv(); }, 400);
  } else if (el.dataset.input === "name") {
    const p = profile(el.dataset.id);
    p.name = el.value.trim().slice(0, 6) || p.name;
    saveDb();
    document.title = appName();
  }
});

app.addEventListener("change", (ev) => {
  const el = ev.target;
  if (el.dataset.setting) {
    db.settings[el.dataset.setting] = el.checked;
    saveDb();
    if (el.dataset.setting === "sound" && el.checked) Sound.chime();
    render();
  } else if (el.dataset.input === "name") render();
  else if (el.dataset.input === "import" && el.files && el.files[0]) {
    const file = el.files[0];
    el.value = "";
    file.text().then((txt) => {
      let d;
      try { d = JSON.parse(txt); } catch (e) { d = null; }
      if (!d || d.v !== 1 || !Array.isArray(d.profiles) || !d.profiles.every((p) => p && p.id && p.name) || typeof d.vault !== "object") {
        toast("마음 빨래방 파일이 아니에요.");
        return;
      }
      ui.modal = {
        type: "confirm",
        text: "가져오면 지금 이 기기의 기록이 <b>모두 파일 내용으로 바뀌어요.</b><br>계속할까요?",
        yes: "가져오기",
        run: () => { db = normalizeDb(d); saveDb(); leaveProfile(); toast("기록을 가져왔어요"); }
      };
      render();
    });
  }
});

document.addEventListener("keydown", (ev) => {
  if (ev.key === "Escape" && ui.modal) ACTIONS.closeModal();
});

// 세탁·건조 시간 세기
setInterval(() => {
  const s = sess();
  if (ui.screen !== "flow" || !s || (s.step !== 2 && s.step !== 3)) return;
  if (s.step === 2 && !s.washAt) return;
  const r = remain(s);
  const done = r <= 0;
  const key = s.step + ":" + done;
  if (done && ui.tmp.doneKey !== key) {
    ui.tmp.doneKey = key;
    if (!ui.modal) { Sound.chime(); render(); }
    return;
  }
  if (!done) document.querySelectorAll("[data-remain]").forEach((el) => (el.textContent = fmtTime(r)));
}, 500);

addEventListener("pagehide", flushMemo);

// 이 기기 설정이 '움직임 줄이기'면 처음부터 줄여요
if (!localStorage.getItem(STORE) && matchMedia("(prefers-reduced-motion: reduce)").matches) db.settings.calm = true;

render();

// 다른 창에서 기록이 바뀌면 다시 읽어요.
async function syncFromStorage() {
  const pid = cur.pid, key = cur.key;
  db = loadDb();
  if (pid) {
    const v = db.vault[pid];
    try {
      if (!v) cur.priv = cur.priv || emptyPriv(); // 아직 저장한 적 없는 사람
      else if (v.locked) {
        if (!key) throw new Error("locked");
        const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromB64(v.iv) }, key, fromB64(v.ct));
        cur.priv = { ...emptyPriv(), ...JSON.parse(td.decode(plain)) };
        cur.salt = fromB64(v.salt);
      } else {
        cur.key = null; cur.salt = null;
        cur.priv = { ...emptyPriv(), ...v.data };
      }
    } catch (e) { leaveProfile(); return; }
  }
  const typing = document.activeElement && /^(TEXTAREA|INPUT)$/.test(document.activeElement.tagName);
  const folding = ui.screen === "flow" && sess() && sess().step === 4;
  if (!typing && !folding && !ui.modal) render();
}
addEventListener("storage", (ev) => { if (ev.key === STORE || ev.key === null) syncFromStorage(); });
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && localStorage.getItem(STORE) !== lastRaw) syncFromStorage();
});

// 브라우저가 저장 공간이 부족할 때 이 앱 기록을 지우지 않게 부탁해요.
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

if ("serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
