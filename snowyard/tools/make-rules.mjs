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
const TEAM_IDS = ['strawberry', 'sea', 'lemon', 'sprout'];
// 방에 들어와 있는 학생(내 기록이 있어요)
const MEMBER = `${ROOM}.child('players/' + auth.uid).exists()`;
const MY_TEAM = `${ROOM}.child('players/' + auth.uid + '/team').val() === $team`;
const READ = `auth != null && ${INFO_EXISTS}`;           // 방 번호를 아는 로그인한 기기는 볼 수 있어요
const CLEAR = `auth != null && ${TEACHER}`;              // 다음 판: 선생님이 통째로 지워요
const UP = '(!data.exists() || newData.val() >= data.val())'; // 줄지 않아요(다음 판에 선생님이 지워요)
// 모둠 자리(눈사람·이글루·점수): 우리 모둠 학생과 선생님만
const teamSpot = (validate, extra = {}) => ({
  '.read': READ,
  '.write': CLEAR,
  $team: {
    '.write': `auth != null && ((${MEMBER} && ${MY_TEAM}) || ${TEACHER})`,
    '.validate': `$team.matches(/^(${TEAM_IDS.join('|')})$/) && ${validate}`,
    ...extra,
  },
});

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
        status: { '.validate': pick(['lobby', 'play', 'paused', 'end', 'closed']) },
        endAt: { '.validate': 'newData.isNumber()' },
        pausedAt: { '.validate': 'newData.isNumber()' },
        // 판 결과(선생님 기기가 계산): teams/모둠/{ snowman, igloo, target, coop, players, badges[] }
        results: {
          teams: {
            $team: {
              '.validate': `$team.matches(/^(${TEAM_IDS.join('|')})$/)`,
              snowman: { '.validate': num(0, 100000) },
              igloo: { '.validate': num(0, 100) },
              target: { '.validate': num(0, 1000000) },
              coop: { '.validate': num(0, 100000) },
              players: { '.validate': num(0, 100) },
              badges: { $i: { '.validate': pick(['snowman', 'igloo', 'target', 'coop', 'explorer']) } },
              $other: { '.validate': false },
            },
          },
          $other: { '.validate': false },
        },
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
          snowAt: { '.validate': 'newData.isNumber()' },
          at: { '.validate': 'newData.isNumber() && newData.val() <= now + 60000' },
          $other: { '.validate': false },
        },
      },
      // 눈덩이: 방 안의 학생 누구나(같이 굴리고, 받침에 올리면 지워요). 미는 사람은 자기만 적을 수 있어요.
      balls: {
        '.read': READ,
        '.write': CLEAR,
        $id: {
          '.write': `auth != null && (${MEMBER} || ${TEACHER})`,
          '.validate': "$id.matches(/^[A-Za-z0-9_-]{1,64}$/) && newData.hasChildren(['x', 'z', 'r'])",
          x: { '.validate': num(-40, 40) },
          z: { '.validate': num(-40, 40) },
          r: { '.validate': num(0.05, 3) },
          y: { '.validate': num(0, 30) },
          // 미는 사람은 나 자신만. 선생님 기기는 30명 시험(teacher.html?test=25)의 가짜 친구(test-번호)도 적을 수 있어요.
          pusher: { '.validate': `newData.val() === auth.uid || (${TEACHER} && newData.isString() && newData.val().matches(/^test-[0-9]{1,2}$/))` },
          spot: { '.validate': num(0, 50) },
          roll: {
            '.validate': "newData.hasChildren(['t', 'by', 'fromX', 'fromZ', 'fromY', 'toX', 'toZ'])",
            t: { '.validate': num(0, 1) },
            by: { '.validate': 'newData.val() === auth.uid' },
            fromX: { '.validate': num(-40, 40) },
            fromZ: { '.validate': num(-40, 40) },
            fromY: { '.validate': num(0, 30) },
            toX: { '.validate': num(-40, 40) },
            toZ: { '.validate': num(-40, 40) },
            $other: { '.validate': false },
          },
          $other: { '.validate': false },
        },
      },
      // 눈사람: 공 반지름 목록(맨 위보다 작은지는 트랜잭션이 지켜요). 12개까지
      snowmen: teamSpot('true', { $i: { '.validate': `$i.matches(/^([0-9]|1[01])$/) && ${num(0.05, 3)}` } }),
      // 이글루 벽돌 수(0~40, 줄지 않아요)
      igloos: teamSpot(`${num(0, 40)} && ${UP}`),
      // 이글루 다 지은 시각(한 번만)
      done: teamSpot(`newData.isNumber() && !data.exists() && newData.val() >= now - 60000 && newData.val() <= now + 60000`),
      // 과녁 점수·함께 민 시간(초)(줄지 않아요)
      scores: teamSpot(`${num(0, 1000000)} && ${UP}`),
      coop: teamSpot(`${num(0, 100000)} && ${UP}`),
      // 던진 눈뭉치: 던진 사람만 쓰고, 던진 사람·선생님이 지워요(10초 지난 것은 누구나)
      throws: {
        '.read': READ,
        '.write': CLEAR,
        '.indexOn': ['at'],  // 선생님 기기가 지난 것만 골라 지울 때 써요
        $id: {
          '.write': `auth != null && ((${MEMBER} && !data.exists() && newData.child('owner').val() === auth.uid) || (!newData.exists() && (data.child('owner').val() === auth.uid || ${TEACHER} || data.child('at').val() < now - 10000)))`,
          '.validate': "$id.matches(/^[A-Za-z0-9_-]{1,64}$/) && newData.hasChildren(['owner', 'team', 'x', 'y', 'z', 'vx', 'vy', 'vz', 'at'])",
          owner: { '.validate': 'newData.val() === auth.uid' },
          team: { '.validate': pick(TEAM_IDS) },
          x: { '.validate': num(-40, 40) },
          y: { '.validate': num(0, 10) },
          z: { '.validate': num(-40, 40) },
          vx: { '.validate': num(-30, 30) },
          vy: { '.validate': num(-30, 30) },
          vz: { '.validate': num(-30, 30) },
          at: { '.validate': 'newData.isNumber() && newData.val() <= now + 60000' },
          $other: { '.validate': false },
        },
      },
      // 그림 선: 그린 사람만 쓰고 지워요(선생님 '눈 내리기'는 통째로). 그림 눈밭이 꺼져 있으면 새로 못 써요.
      strokes: {
        '.read': READ,
        '.write': CLEAR,
        '.indexOn': ['at'],
        $id: {
          '.write': `auth != null && ((newData.exists() && ${MEMBER} && ${ROOM}.child('info/settings/draw').val() !== false && (!data.exists() || data.child('owner').val() === auth.uid)) || (!newData.exists() && (data.child('owner').val() === auth.uid || ${TEACHER})))`,
          '.validate': "$id.matches(/^[A-Za-z0-9_-]{1,64}$/) && newData.hasChildren(['owner', 'width', 'points', 'at'])",
          owner: { '.validate': 'newData.val() === auth.uid' },
          width: { '.validate': pick(['thin', 'thick']) },
          points: { $i: { '.validate': `$i.matches(/^[0-9]{1,3}$/) && ${num(-40, 40)}` } },
          at: { '.validate': 'newData.isNumber() && newData.val() <= now + 60000' },
          $other: { '.validate': false },
        },
      },
      // 광장 눈사람: 방 안의 학생 누구나 같이 만들고 꾸며요(공 3개까지, 소품은 정해진 것만)
      figures: {
        '.read': READ,
        '.write': CLEAR,
        $id: {
          '.write': `auth != null && (${MEMBER} || ${TEACHER})`,
          '.validate': "$id.matches(/^[A-Za-z0-9_-]{1,64}$/) && newData.hasChildren(['x', 'z', 'balls'])",
          x: { '.validate': num(-40, 40) },
          z: { '.validate': num(-40, 40) },
          balls: {
            '.validate': "newData.hasChild('0') && newData.hasChild('1')",
            $i: { '.validate': `$i.matches(/^[0-2]$/) && ${num(0.05, 3)}` },
          },
          deco: {
            nose: { '.validate': pick(['carrot']) },
            arms: { '.validate': pick(['arms']) },
            neck: { '.validate': pick(['scarf']) },
            hat: { '.validate': pick(['knit', 'can']) },
            buttons: { '.validate': pick(['buttons']) },
            $other: { '.validate': false },
          },
          at: { '.validate': 'newData.isNumber() && newData.val() <= now + 60000' },
          $other: { '.validate': false },
        },
      },
      // 소품 자리 16곳: 주운 시각. 20초에 한 번만(서버 시계로 15초 넘게 지나야 다시 써져요)
      items: {
        '.read': READ,
        '.write': CLEAR,
        $i: {
          '.write': `auth != null && ${MEMBER}`,
          '.validate': '$i.matches(/^([0-9]|1[0-5])$/) && newData.isNumber() && newData.val() <= now + 60000 && newData.val() >= now - 60000 && (!data.exists() || data.val() <= now - 15000)',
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
