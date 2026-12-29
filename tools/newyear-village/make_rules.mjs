// 합친 보안 규칙 만들기: node tools/newyear-village/make_rules.mjs
// Firebase 프로젝트(class-xmas) 하나에는 규칙이 한 벌만 들어가요.
// 눈꽃마을 + 눈마당 규칙(snowyard/database.rules.json)은 한 글자도 바꾸지 않고 "newyear" 부분만 더해요.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const here = dirname(fileURLToPath(import.meta.url)), root = join(here, '../..');
globalThis.NY = undefined; createRequire(import.meta.url)(join(root, 'newyear-village/js/words.js')); const W = globalThis.NY.W;

const ROOM = "root.child('newyear/rooms/' + $code)", WEEK = 7 * 864e5;
const HOST = `${ROOM}.child('info/host').val() === auth.uid`, FAMILY = `${ROOM}.child('info/mode').val() === 'family'`;
const ME = `${ROOM}.child('players/' + auth.uid).exists()`, HERE = `${ROOM}.child('info').exists()`;
const READ = `auth != null && ${HERE}`;
const num = (lo, hi) => `newData.isNumber() && newData.val() >= ${lo} && newData.val() <= ${hi}`;
const pick = (a) => `newData.isString() && newData.val().matches(/^(${a.join('|')})$/)`;
const text = (lo, hi) => `newData.isString() && newData.val().length >= ${lo} && newData.val().length <= ${hi}`;
const NICK = `newData.val().matches(/^(${W.kind.join('|')}) (${W.animal.join('|')})$/)`;
const NAME = `newData.isString() && ((${FAMILY} && newData.val().length >= 1 && newData.val().length <= 6) || (!(${FAMILY}) && ((${HOST} && newData.val() === '선생님') || ${NICK})))`;
const when = 'newData.isNumber() && newData.val() >= now - 60000 && newData.val() <= now + 60000', no = { '.validate': false };

const newyear = {
  rooms: {
    $code: {
      '.validate': '$code.matches(/^[0-9]{6}$/)',
      // 마을 지우기: 연 사람, 또는 7일 지난 마을이면 누구나
      '.write': `auth != null && data.exists() && !newData.exists() && (data.child('info/host').val() === auth.uid || data.child('info/at').val() < now - ${WEEK})`,
      info: {
        '.read': 'auth != null',
        '.write': "auth != null && !data.exists() && newData.child('host').val() === auth.uid", // 처음 열 때 한 번
        '.validate': "newData.hasChildren(['at', 'host', 'mode'])",
        at: { '.validate': `(!data.exists() && ${when}) || newData.val() === data.val()` },
        host: { '.validate': '(!data.exists() && newData.val() === auth.uid) || newData.val() === data.val()' },
        mode: { '.validate': "(!data.exists() && (newData.val() === 'family' || newData.val() === 'class')) || newData.val() === data.val()" },
        // 해 띄우기: 연 사람. 가족 마을은 연 사람이 자리에 없으면 안에 있는 가족도
        sunAt: { '.write': `auth != null && (${HOST} || (${FAMILY} && ${ME} && !${ROOM}.child('players/' + ${ROOM}.child('info/host').val()).exists()))`, '.validate': when },
        $other: no,
      },
      players: {
        '.read': READ,
        $uid: {
          '.write': `auth != null && ((auth.uid === $uid && (!newData.exists() || (${HERE} && !${ROOM}.child('kicked/' + $uid).exists()))) || (${HOST} && !newData.exists()))`,
          '.validate': "newData.hasChildren(['n', 'o', 'x', 'z', 'at'])",
          n: { '.validate': NAME },
          o: { '.validate': 'newData.isString() && newData.val().matches(/^[0-6]{6}$/)' },
          x: { '.validate': num(-1700, 5000) }, z: { '.validate': num(-100, 600) }, d: { '.validate': 'newData.val() === 1 || newData.val() === -1' },
          a: { '.validate': "newData.isString() && newData.val().matches(/^[a-z]{0,8}$/)" },
          e: { '.validate': pick(W.emote.map((e) => e[0])) }, et: { '.validate': 'newData.isNumber()' }, b: { '.validate': 'newData.isNumber()' }, v: { '.validate': num(0, 9999) },
          at: { '.validate': 'newData.isNumber() && newData.val() <= now + 60000' },
          $other: no,
        },
      },
      pot: { '.read': READ, $uid: { '.write': `auth != null && auth.uid === $uid && ${ME}`, '.validate': num(0, 30) } },
      wishes: {
        '.read': READ,
        $uid: {
          '.write': `auth != null && ((auth.uid === $uid && ${ME}) || (${HOST} && !newData.exists()))`,
          '.validate': "newData.hasChildren(['k', 'c', 'at'])",
          k: { '.validate': num(0, 1) }, c: { '.validate': num(0, 5) }, w: { '.validate': num(0, W.wish.length - 1) },
          t: { '.validate': `${FAMILY} && ${text(1, 30)}` }, // 직접 쓴 소원은 가족 마을에서만
          p: { '.validate': 'newData.val() === true' }, at: { '.validate': 'newData.isNumber() && newData.val() <= now + 60000' },
          $other: no,
        },
      },
      seats: {
        '.read': READ,
        $s: { // 빈 자리에 나를, 비키는 것은 나 또는 연 사람. 학급 마을은 연 사람만 앉아요
          '.write': `auth != null && ((!data.exists() || data.val() === auth.uid) && (!newData.exists() || (newData.val() === auth.uid && ${ME} && (${FAMILY} || ${HOST}))) || (${HOST} && !newData.exists()) || (${ME} && newData.val() === auth.uid && ${FAMILY} && !${ROOM}.child('players/' + data.val()).exists()))`,
          '.validate': '$s.matches(/^[lr]$/) && newData.isString()',
        },
      },
      // 놀이마당: 내 최고 기록, 윷판과 널(자리와 지금 판)
      best: { '.read': READ, $uid: { '.write': `auth != null && ((auth.uid === $uid && ${ME}) || (${HOST} && !newData.exists()))`, $game: { '.validate': `$game.matches(/^(jegi|top|neol|tuho|yut)$/) && ${num(0, 9999)}` } } },
      tab: {
        '.read': READ,
        $id: {
          '.validate': '$id.matches(/^(y[0-7]|n[0-9]|n1[0-4])$/)',
          seat: { $k: { '.write': `auth != null && (((!data.exists() || data.val() === auth.uid) && (!newData.exists() || (newData.val() === auth.uid && ${ME}))) || (${HOST} && !newData.exists()) || (${ME} && newData.val() === auth.uid && !${ROOM}.child('players/' + data.val()).exists()))`, '.validate': '$k.matches(/^[0-3]$/) && newData.isString()' } },
          // 자리에 앉은 사람만, 번호는 바로 다음 것만
          s: { '.write': `auth != null && newData.exists() && ${ME} && (${[0, 1, 2, 3].map((k) => `${ROOM}.child('tab/' + $id + '/seat/${k}').val() === auth.uid`).join(' || ')})`, '.validate': "newData.hasChildren(['n', 'v'])", n: { '.validate': "newData.isNumber() && ((!data.exists() && newData.val() >= 1) || newData.val() === data.val() + 1 || newData.val() === data.val())" }, v: { '.validate': 'newData.isString() && newData.val().length <= 300 && newData.val().matches(/^[0-9a-z|.,-]+$/)' }, $other: no },
          $other: no,
        },
      },
      gifts: {
        $to: {
          '.read': 'auth != null && auth.uid === $to',
          $id: { // 어른 자리에 앉은 사람만 주고, 받은 사람만 지워요
            '.write': `auth != null && ((!data.exists() && newData.child('f').val() === auth.uid && (${ROOM}.child('seats/l').val() === auth.uid || ${ROOM}.child('seats/r').val() === auth.uid)) || (auth.uid === $to && !newData.exists()))`,
            '.validate': "newData.hasChildren(['n', 'd', 'f', 'at'])",
            n: { '.validate': `newData.val() === ${ROOM}.child('players/' + auth.uid + '/n').val()` }, d: { '.validate': num(0, W.bless.length - 1) }, s: { '.validate': "newData.val() === 'l' || newData.val() === 'r'" },
            f: { '.validate': 'newData.val() === auth.uid' }, at: { '.validate': when }, $other: no,
          },
        },
      },
      kicked: { $uid: { '.read': `auth != null && (auth.uid === $uid || ${HOST})`, '.write': `auth != null && ${HOST} && auth.uid !== $uid`, '.validate': 'newData.val() === true' } },
      $other: no,
    },
  },
};

const original = readFileSync(join(root, 'snowyard/database.rules.json'), 'utf8'), tail = '\n  }\n}\n'; assert.ok(original.endsWith('    }' + tail));
const block = JSON.stringify(newyear, null, 2).split('\n').map((l, i) => (i ? '    ' + l : l)).join('\n'), insert = ',\n    "newyear": ' + block;
const merged = original.slice(0, -tail.length) + insert + tail; writeFileSync(join(root, 'newyear-village/database.rules.json'), merged);
const a = JSON.parse(merged).rules, b = JSON.parse(original).rules; assert.equal(a['.read'], false); assert.equal(a['.write'], false);
assert.deepEqual(a.classes, b.classes); assert.deepEqual(a.snowyard, b.snowyard); assert.deepEqual(Object.keys(a), [...Object.keys(b), 'newyear']); assert.equal(merged.replace(insert, () => ''), original);
console.log('합친 규칙', merged.length, '자. 눈꽃마을과 눈마당 부분은 그대로');
