// 친구들과 놀기: 판이 끝났을 때 모둠 결과와 배지 계산(선생님 기기가 계산해서 info.results에 넣어요)
// 학생 화면과 전체 보기는 이 결과를 그대로 보여 줘요. three.js 없이 평범한 값만 다뤄요.
import { TEAMS, TEAM_BADGES, DEFAULT_BADGE } from './config.js';
import { snowmanHeightCm } from './snowball.js';
import { iglooPercent } from './igloo.js';

// d: { players:{id:{team}}, snowmen:{모둠:[반지름…]}, igloos:{모둠:벽돌}, done:{모둠:시각}, scores:{모둠:점수}, coop:{모둠:초} }
// 결과: { teams: { 모둠: { snowman, igloo, target, coop, badges:[배지 id] } }, order:[모둠…] }
export function computeResults(d) {
  const teams = {};
  for (const t in TEAMS) {
    const v = {
      snowman: snowmanHeightCm(d.snowmen?.[t] || []),
      igloo: iglooPercent(d.igloos?.[t] || 0),
      target: d.scores?.[t] || 0,
      coop: Math.round(d.coop?.[t] || 0),
      done: d.done?.[t] || 0,
      players: Object.values(d.players || {}).filter((p) => p.team === t).length,
      badges: [],
    };
    // 사람이 있었거나 무엇이라도 한 모둠만 결과에 나와요.
    if (v.players || v.snowman || v.igloo || v.target || v.coop) teams[t] = v;
  }
  const ids = Object.keys(teams);
  const best = (key, pickMin = false) => {
    const vals = ids.map((t) => teams[t][key]).filter((x) => x > 0);
    if (!vals.length) return [];
    const top = pickMin ? Math.min(...vals) : Math.max(...vals);
    return ids.filter((t) => teams[t][key] === top);
  };
  const winners = {
    snowman: best('snowman'),
    igloo: best('done', true),      // 다 지은 시각이 가장 이른 모둠
    target: best('target'),
    coop: best('coop'),
  };
  for (const b of TEAM_BADGES) for (const t of winners[b.id]) teams[t].badges.push(b.id);
  for (const t of ids) {
    if (!teams[t].badges.length) teams[t].badges.push(DEFAULT_BADGE.id);
    delete teams[t].done;
  }
  return { teams };
}

// 배지 id → { name, icon }
export function badgeInfo(id) {
  return TEAM_BADGES.find((b) => b.id === id) || DEFAULT_BADGE;
}
