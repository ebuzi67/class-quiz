// 이야기 기찻길 보안 규칙 만들기 → story-rail/database.rules.json
// 실행: node tools/story-rail/make-rules.mjs   (바꾸면 보호자가 Firebase 콘솔에 다시 붙여 넣어야 해요)
//
// 생각: 앱 주소와 firebase-config.js는 누구나 볼 수 있어요. 그래서 지키는 일은 모두 이 규칙이 해요.
//  - access/{로그인 번호} = "집 이름"  은 콘솔에서 보호자가 직접 적은 것만 믿어요. 앱에서는 아무도 못 써요.
//  - homes/{집 이름}  은 access에 그 집이 적힌 사람만 읽고 써요. 나머지 주소는 모두 닫혀 있어요.
import { writeFileSync } from "node:fs";
const S = (min, max) => ({ ".validate": `newData.isString() && newData.val().length >= ${min} && newData.val().length <= ${max}` });
const M = (re) => ({ ".validate": `newData.isString() && newData.val().matches(/${re}/)` });
const N = (min, max) => ({ ".validate": `newData.isNumber() && newData.val() >= ${min} && newData.val() <= ${max}` });
const AT = { ".validate": "newData.isNumber() && newData.val() > 1700000000000 && newData.val() < 4102444800000" };
const B = { ".validate": "newData.isBoolean()" }, NO = { ".validate": false };
const has = (...k) => `newData.hasChildren([${k.map((x) => `'${x}'`).join(", ")}])`;
const MINE = "auth != null && root.child('access').child(auth.uid).isString() && root.child('access').child(auth.uid).val() === $home";
const ID = "^[a-z0-9]{6,24}$";
const inKid = (inner) => ({ "$kid": { ".validate": `$kid.matches(/${ID}/)`, ...inner } });

const rules = { rules: {
  ".read": false, ".write": false,
  access: { "$uid": { ".read": "auth != null && auth.uid === $uid" } },
  homes: { "$home": {
    ".read": MINE, ".write": MINE, ".validate": "$home.matches(/^[a-z0-9-]{1,24}$/)",
    guard: { pin: M("^[0-9a-f]{64}$"), salt: M("^[0-9a-f]{8,32}$"), auto: B, ok: AT, "$other": NO },
    kids: inKid({ ".validate": `$kid.matches(/${ID}/) && ${has("nick", "band", "who", "at")}`,
      nick: { ".validate": "newData.isString() && newData.val().length >= 1 && newData.val().length <= 8 && !newData.val().matches(/[0-9]{4}/)" },
      band: N(1, 3), who: M("^[a-z]{2,10}$"), at: AT, "$other": NO }),
    books: inKid({ "$id": { ".validate": `$id.matches(/${ID}/) && ${has("title", "kind", "at")}`,
      title: S(1, 60), kind: M("^(story|fact)$"), feel: M("^[a-z]{2,10}$"), mood: S(1, 20), thing: M("^[a-z0-9]{2,16}$"), q: M("^[a-z0-9]{1,12}$"),
      text: S(0, 800), text2: S(0, 800), more: S(0, 400), at: AT, done: AT,
      cards: { "$n": { ".validate": `$n.matches(/^[1-3]$/) && ${has("text", "at")}`, text: S(1, 200), page: N(1, 9999), at: AT, "$other": NO } },
      "$other": NO } }),
    stamps: inKid({ "$id": { ".validate": `$id.matches(/${ID}/) && ${has("at")}`, at: AT, mark: M("^[a-z]{2,10}$"), word: S(0, 200), ask: S(0, 200), "$other": NO } }),
    draws: inKid({ "$id": { ".validate": `$id.matches(/${ID}/) && newData.isString() && newData.val().length <= 60000 && newData.val().matches(/^[0-9a-z,;:.|-]*$/)` } }),
    stations: inKid({ "$n": { ".validate": `$n.matches(/^[1-9][0-9]{0,2}$/) && ${has("name", "at")}`, name: S(1, 12), pick: M(ID), word: S(0, 120), at: AT, "$other": NO } }),
    "$other": NO } } } };
writeFileSync(new URL("../../story-rail/database.rules.json", import.meta.url), JSON.stringify(rules, null, 2) + "\n");
console.log("story-rail/database.rules.json 만들었어요");
