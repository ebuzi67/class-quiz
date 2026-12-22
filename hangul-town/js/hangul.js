// 글자 공방 마을: 자음·모음을 글자로 합치고 나누는 계산
(function (root) {
  "use strict";
  const CHO = [..."ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ"];
  const JUNG = [..."ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ"];
  const JONG = ["", ..."ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ"];
  const BASE = 0xac00;
  const VERTICAL = new Set([..."ㅏㅑㅓㅕㅣ"]); // 모음이 오른쪽에 서는 글자

  const NAMES = {
    "ㄱ": "기역", "ㄲ": "쌍기역", "ㄴ": "니은", "ㄷ": "디귿", "ㄸ": "쌍디귿", "ㄹ": "리을", "ㅁ": "미음",
    "ㅂ": "비읍", "ㅃ": "쌍비읍", "ㅅ": "시옷", "ㅆ": "쌍시옷", "ㅇ": "이응", "ㅈ": "지읒", "ㅉ": "쌍지읒",
    "ㅊ": "치읓", "ㅋ": "키읔", "ㅌ": "티읕", "ㅍ": "피읖", "ㅎ": "히읗",
    "ㅏ": "아", "ㅑ": "야", "ㅓ": "어", "ㅕ": "여", "ㅗ": "오", "ㅛ": "요", "ㅜ": "우", "ㅠ": "유", "ㅡ": "으", "ㅣ": "이"
  };

  const isVowel = (j) => JUNG.includes(j);
  const isVertical = (j) => VERTICAL.has(j);

  // {cho, jung, jong} → "박". 첫소리나 모음이 비면 있는 낱자만 돌려준다.
  function compose(s) {
    if (s.cho && s.jung) {
      return String.fromCharCode(BASE + (CHO.indexOf(s.cho) * 21 + JUNG.indexOf(s.jung)) * 28 + JONG.indexOf(s.jong || ""));
    }
    return s.cho || s.jung || s.jong || "";
  }
  function split(ch) {
    const c = ch.charCodeAt(0) - BASE;
    if (c < 0 || c > 11171) return null;
    return { cho: CHO[Math.floor(c / 588)], jung: JUNG[Math.floor((c % 588) / 28)], jong: JONG[c % 28] };
  }
  const splitWord = (w) => [...w].map(split);
  const pieces = (w) => splitWord(w).flatMap((s) => [s.cho, s.jung, s.jong]).filter(Boolean);

  // 두 낱말에서 다른 자리의 수 (틀린 글자 고치기의 "고칠 곳")
  function diff(a, b) {
    const A = splitWord(a), B = splitWord(b), out = [];
    A.forEach((s, i) => ["cho", "jung", "jong"].forEach((k) => { if (s[k] !== B[i][k]) out.push({ i, k }); }));
    return out;
  }

  const api = { CHO, JUNG, JONG, NAMES, isVowel, isVertical, compose, split, splitWord, pieces, diff };
  root.Hangul = api;
  if (typeof module !== "undefined") module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
