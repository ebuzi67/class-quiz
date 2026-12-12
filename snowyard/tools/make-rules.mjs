// 합친 보안 규칙 만들기: node snowyard/tools/make-rules.mjs
// Firebase 프로젝트(class-xmas) 하나에는 규칙이 한 벌만 들어가요.
// 그래서 눈꽃마을 규칙(xmas/database.rules.json)을 한 글자도 바꾸지 않고,
// "classes" 옆에 "snowyard" 부분만 더해서 snowyard/database.rules.json을 만들어요.
// 눈꽃마을 규칙이 바뀌면 이 스크립트를 다시 돌리고, 새 파일을 Firebase에 다시 붙여요.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const here = dirname(fileURLToPath(import.meta.url));
const xmasFile = join(here, '../../xmas/database.rules.json'); // 읽기만 해요
const outFile = join(here, '../database.rules.json');

const ROOM = "root.child('snowyard/rooms/' + $code)";
const TEACHER = `${ROOM}.child('info/teacher').val() === auth.uid`;
const INFO_EXISTS = `${ROOM}.child('info').exists()`;
const num = (lo, hi) => `newData.isNumber() && newData.val() >= ${lo} && newData.val() <= ${hi}`;
const pick = (words) => `newData.isString() && newData.val().matches(/^(${words.join('|')})$/)`;

const snowyard = {
  // 그 밖의 자리는 위의 ".read": false, ".write": false 로 막혀 있어요.
  rooms: {
    $code: {
      '.validate': '$code.matches(/^[0-9]{4}$/)',
      // 방 지우기: 만든 선생님, 또는 3시간 지난 방이면 누구나(익명 로그인)
      '.write': `auth != null && data.exists() && !newData.exists() && (data.child('info/teacher').val() === auth.uid || data.child('info/createdAt').val() < now - 10800000)`,
      info: {
        '.read': 'auth != null',
        // 처음 만들 때는 자기를 선생님으로, 그 뒤로는 만든 선생님만
        '.write': `auth != null && ((!data.exists() && newData.child('teacher').val() === auth.uid) || data.child('teacher').val() === auth.uid)`,
        '.validate': "newData.hasChildren(['createdAt', 'teacher', 'status', 'settings'])",
        createdAt: { '.validate': '(newData.isNumber() && !data.exists() && newData.val() >= now - 60000 && newData.val() <= now + 60000) || newData.val() === data.val()' },
        teacher: { '.validate': 'newData.val() === auth.uid' },
        status: { '.validate': pick(['lobby', 'play', 'paused', 'end']) },
        endAt: { '.validate': 'newData.isNumber()' },
        pausedAt: { '.validate': 'newData.isNumber()' },
        settings: {
          '.validate': "newData.hasChildren(['friendHit', 'draw', 'duration'])",
          friendHit: { '.validate': 'newData.isBoolean()' },
          draw: { '.validate': 'newData.isBoolean()' },
          duration: { '.validate': num(60, 3600) },
          $other: { '.validate': false },
        },
        $other: { '.validate': false },
      },
      players: {
        '.read': `auth != null && ${INFO_EXISTS}`,
        $uid: {
          // 본인(내보내지지 않았을 때, 방이 있을 때)과 선생님만. 본인 기록 지우기는 언제나 돼요.
          '.write': `auth != null && ((auth.uid === $uid && (!newData.exists() || (${INFO_EXISTS} && !${ROOM}.child('kicked/' + $uid).exists()))) || ${TEACHER})`,
          '.validate': "newData.hasChildren(['name', 'hat', 'top', 'team', 'x', 'z', 'dir', 'act', 'at'])",
          name: { '.validate': 'newData.isString() && newData.val().length >= 1 && newData.val().length <= 16' },
          hat: { '.validate': 'newData.isString() && newData.val().matches(/^#[0-9A-Fa-f]{6}$/)' },
          top: { '.validate': pick(['pompom', 'star', 'leaf', 'flake']) },
          team: { '.validate': pick(['strawberry', 'sea', 'lemon', 'sprout']) },
          x: { '.validate': num(-40, 40) },
          z: { '.validate': num(-40, 40) },
          dir: { '.validate': num(-4, 4) },
          act: { '.validate': 'newData.isString() && newData.val().length <= 10' },
          emote: { '.validate': pick(['wave', 'smile', 'thumb', 'flake']) },
          emoteAt: { '.validate': 'newData.isNumber()' },
          at: { '.validate': 'newData.isNumber() && newData.val() <= now + 60000' },
          $other: { '.validate': false },
        },
      },
      kicked: {
        $uid: {
          '.read': `auth != null && (auth.uid === $uid || ${TEACHER})`,
          '.write': `auth != null && ${TEACHER}`,
          '.validate': 'newData.isBoolean()',
        },
      },
      $other: { '.validate': false },
    },
  },
};

// ---------- 합치기: 원본 글자는 그대로 두고 끝부분에 끼워 넣어요 ----------
const original = readFileSync(xmasFile, 'utf8');
const tail = '\n  }\n}\n';
assert.ok(original.endsWith('    }' + tail), '눈꽃마을 규칙 끝 모양이 예상과 달라요');
const block = JSON.stringify(snowyard, null, 2).split('\n').map((l, i) => (i ? '    ' + l : l)).join('\n');
const insert = ',\n    "snowyard": ' + block;
const merged = original.slice(0, original.length - tail.length) + insert + tail;
writeFileSync(outFile, merged);

// ---------- 검사 ----------
const parsed = JSON.parse(merged);                          // 1) JSON이 맞는지
const orig = JSON.parse(original);
assert.equal(parsed.rules['.read'], false);                  // 2) 맨 위는 그대로 막혀 있는지
assert.equal(parsed.rules['.write'], false);
assert.deepEqual(parsed.rules.classes, orig.rules.classes);  // 3) 눈꽃마을 부분이 원본과 같은지
assert.deepEqual(Object.keys(parsed.rules), [...Object.keys(orig.rules), 'snowyard']);
assert.equal(merged.replace(insert, ''), original);          // 4) 더한 부분을 빼면 원본과 글자까지 같은지
console.log(`합친 규칙을 만들었어요: ${outFile} (${merged.length}자, 눈꽃마을 부분 원본과 같음)`);
