/* 팡팡 배구단 숫자 모음. 손맛과 난이도는 거의 여기서만 고쳐요. 길이는 미터, 시간은 초예요. */
(function (VB) {
  'use strict';
  VB.CFG = {
    DT: 1 / 60,            // 1초에 60번 똑같이 계산해요
    G: 9.8,                // 공이 떨어지는 힘
    COURT: 6.5,            // 네트에서 끝선까지
    DEPTH: 6.5,            // 옆선에서 옆선까지
    NET: 2.0,              // 네트 높이
    BALL: 0.11,            // 공 반지름
    WIN: { perfect: 0.09, ok: 0.24 },   // 딱 맞는 때, 맞기는 하는 때(앞뒤 초)
    // time: 공의 빠르기, win: 때의 넉넉함, assist: 내 선수가 알아서 가는 만큼, near/far: 자리의 넉넉함, ease: 상대가 살살 하는 만큼(기술 하나만 맡을 때, 여섯 가지 모두 맡을 때)
    SPEED: {
      slow:   { time: 0.65, win: 1.6,  assist: 0.92, near: 0.75, far: 1.7, ease: [-0.03, 0.2] },
      normal: { time: 0.85, win: 1.15, assist: 0.5,  near: 0.5,  far: 1.35, ease: [-0.05, 0.2] },
      real:   { time: 1,    win: 0.9,  assist: 0,    near: 0.4,  far: 1.15, ease: [-0.08, 0.06] }
    },
    SPEEDS: ['slow', 'normal', 'real'],
    WATCH: { time: 0.85, fast: 1.7 },
    JUMP: { peak: 0.82, rise: 0.4 },    // 뛰는 높이와 가장 높아질 때까지의 시간
    RUN: 4.7,                           // 달리는 빠르기(1초에 몇 미터)
    // 공에 손이 닿는 높이
    TOUCH: { rec: 0.85, dig: 0.6, set: 1.74, atk: 2.5, over: 1.6 },
    STEP: { rec: 0.42, dig: 0.5, set: 0.12, atk: 0.42, over: 0.3 },  // 공보다 이만큼 뒤에 서요
    // 능력 1점이 결과를 바꾸는 크기. 팀 성격끼리 공평하게 맞춘 값이에요(tools/volleyball/balance.js)
    STAT: { pow: 0.05, atk: 0.03, high: 0.09, blockT: 0.008, dig: 0.043, reach: 0.05, set: 0.035, wit: 0.05 },
    // 경기의 흐름: 센 공·깊은 공 받기 어려움, 반응이 늦는 시간, 막아 떨어뜨리는 기준, 때리다 실수하는 정도
    FLOW: { hard: 0.7, deep: 0.6, tip: 0.3, react: 0.4, stuff: 0.78, slip: 0.015, slipErr: 0.18, quick: 0.012, gap: 0.075 },
    POINT_TIME: 2.6, SERVE_WAIT: 1.5,
    LEAD: 2, GOAL: { 11: { at: 11, cap: 15 }, 25: { at: 25, cap: Infinity } }, GOALS: [11, 25]
  };
  VB.SKILLS = ['serve', 'rec', 'set', 'atk', 'block', 'dig'];
  // 색 네 가지와 바탕색은 여기 한 곳
  VB.COLOR = { blue: '#2F6FD6', coral: '#EF6A44', yellow: '#F6C52F', navy: '#26345C', paper: '#FFFAF0', ink: '#4A3634', wood: '#E2B373', court: '#E98A4C' };
  // 내 선수 꾸미기 색. 맨 앞은 원래 그림 그대로예요. 차례를 바꾸면 이미 골라 둔 색이 달라져요
  VB.DYE = {
    hair: [['원래', null], ['까망', '#34343c'], ['밤색', '#9a5a33'], ['금색', '#ffc84e'], ['주황', '#f58a3c'], ['분홍', '#ff9ec4'], ['보라', '#b795f0'], ['하늘', '#7cc4f5'], ['초록', '#86cc8a']],
    gear: [['하양', null], ['까망', '#4a4e5e'], ['빨강', '#ea5a50'], ['주황', '#f79345'], ['노랑', '#ffd44f'], ['초록', '#6fbf73'], ['하늘', '#6fb9ef'], ['보라', '#a98be6'], ['분홍', '#ff96bd']]
  };
  VB.dye = function (a) { return [0, 1, 2].map(function (i) { var n = Array.isArray(a) ? a[i] : 0; return n > 0 && n < 9 && n === Math.floor(n) ? n : 0; }); }; // [머리, 신발, 무릎 보호대]
})(this.VB = this.VB || {});
