// 받는 친구 정하기 — "선물을 못 받는 아이 0명"을 지키는 규칙들 (화면과 상관없는 순수 함수라 시험하기 쉬워요)

/** 0 이상 1 미만 난수 (시험할 때 바꿔 끼울 수 있어요) */
const defaultRand = Math.random;

function shuffle(list, rand = defaultRand) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * 원순열 배정: 출석한 학생을 무작위 순서로 한 바퀴 줄 세워서 "다음 사람"에게 주게 해요.
 * → 모두 정확히 1명에게 주고 1명에게 받아요. 자기 자신은 절대 안 나와요(2명 이상일 때).
 * 한 바퀴(고리 하나)라서 나중에 결석·지각이 생겨도 고리에서 빼고 끼우기 쉬워요.
 * 돌려주는 값: { 주는 sid: 받는 sid }
 */
export function makeCircle(ids, rand = defaultRand) {
  const order = shuffle([...new Set(ids)], rand);
  const out = {};
  if (order.length < 2) return out; // 1명이면 짝이 없어요 → 산타 선생님 선물로
  order.forEach((sid, i) => { out[sid] = order[(i + 1) % order.length]; });
  return out;
}

/** 배정이 올바른지: 모두 1개 주고 1개 받고, 자기 자신 없음 */
export function checkAssignment(assign, ids) {
  const givers = Object.keys(assign);
  const receivers = Object.values(assign);
  const set = new Set(ids);
  const problems = [];
  for (const g of givers) if (assign[g] === g) problems.push(`${g}가 자기 자신에게 배정됨`);
  for (const id of ids) {
    if (!(id in assign)) problems.push(`${id}가 줄 사람이 없음`);
    const n = receivers.filter((r) => r === id).length;
    if (n !== 1) problems.push(`${id}가 ${n}개 받음`);
  }
  for (const g of givers) if (!set.has(g) || !set.has(assign[g])) problems.push(`${g}→${assign[g]} 명단 밖`);
  return problems;
}

/**
 * 결석으로 x를 빼요: (주는 사람 g → x → 받는 사람 r) 을 (g → r) 로 이어요.
 * sent: 이미 선물을 보낸 학생(받는 친구를 바꿀 수 없어요)
 * 돌려주는 값: { assign, note } (note: 사람이 알아야 할 일)
 */
export function removeFromCircle(assign, x, sent = new Set()) {
  const a = { ...assign };
  const r = a[x];
  const g = Object.keys(a).find((k) => a[k] === x);
  delete a[x];
  if (g === undefined || r === undefined) return { assign: a, note: null };
  if (sent.has(g)) {
    // g는 이미 x에게 보냈어요. r은 줄 사람이 없어져요 → 다른 방법(채워주기·산타 선생님)이 필요해요
    return { assign: a, note: { type: 'orphan', sid: r } };
  }
  if (g !== r) { a[g] = r; return { assign: a, note: null }; }
  // 두 명짜리 고리(g ↔ x)였어요: g를 다른 짝 사이에 끼워요
  delete a[g];
  return insertIntoCircle(a, g, sent);
}

/**
 * 늦게 온(또는 결석을 푼) y를 끼워요: (a → b) 를 (a → y → b) 로.
 * 아직 안 보낸 a를 골라요. 끼울 곳이 없으면 note로 알려요.
 */
export function insertIntoCircle(assign, y, sent = new Set(), rand = defaultRand) {
  const a = { ...assign };
  const givers = shuffle(Object.keys(a).filter((k) => !sent.has(k) && k !== y && a[k] !== y), rand);
  if (!givers.length) {
    // 짝이 한 명도 없을 때: 다른 한 명(아직 안 보낸)과 서로 주고받게 해요
    return { assign: a, note: { type: 'alone', sid: y } };
  }
  const k = givers[0];
  a[y] = a[k];
  a[k] = y;
  return { assign: a, note: null };
}

/**
 * 직접 선택 모드: 받는 친구 목록을 정리해요.
 * - 아직 선물이 없는 친구가 맨 위(⭐)
 * - 받은 수가 상한(cap)에 닿은 친구는 고를 수 없어요(🎁)
 * - 내가 이미 보낸 친구도 고를 수 없어요
 * - 선생님이 "채워주기"로 추천한 친구는 가장 위
 */
// 같은 순위끼리는 학생마다 다른 순서로 섞어요(seed = 내 sid). 모두가 같은 친구에게 몰리지 않게.
function tieHash(seed, sid) {
  let h = 2166136261;
  for (const ch of `${seed}|${sid}`) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export function sortChooseList(friends, { recv = {}, cap = 3, mySentTo = new Set(), nudge = null, seed = '' } = {}) {
  return friends
    .map((f) => {
      const n = recv[f.sid] || 0;
      const status = mySentTo.has(f.sid) ? 'sent' : n >= cap ? 'full' : n === 0 ? 'none' : 'ok';
      return { ...f, n, status, nudged: f.sid === nudge };
    })
    .sort((a, b) => {
      const rank = (x) => (x.status === 'sent' || x.status === 'full' ? 3 : x.nudged ? 0 : x.status === 'none' ? 1 : 2);
      return rank(a) - rank(b) || a.n - b.n || (seed ? tieHash(seed, a.sid) - tieHash(seed, b.sid) : 0) || a.sid.localeCompare(b.sid);
    });
}

/**
 * 채워주기: 아직 0개인 친구(zero)에게 보내 줄 수 있는 학생을 골라요.
 * 보낼 수 있는 선물이 남은 학생 중, zero에게 아직 안 보냈고, 덜 보낸 학생부터.
 */
export function pickHelpers({ present, zero, sentCount = {}, sentTo = {}, sendMax = 1, max = 3 }) {
  return present
    .filter((s) => s !== zero && (sentCount[s] || 0) < sendMax && !(sentTo[s] || new Set()).has(zero))
    .sort((a, b) => (sentCount[a] || 0) - (sentCount[b] || 0) || a.localeCompare(b))
    .slice(0, max);
}
