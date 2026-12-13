// Realtime Database 보안 규칙을 만들어요: node scripts/make-rules.mjs → database.rules.json
// 규칙 문장이 길어서, 뜻이 보이는 이름(isTeacher, mySid…)으로 조립해요.
//
// 지키는 것
//  · 로그인(익명)한 기기만, 그리고 입장 코드(경로)를 아는 기기만 그 학급에 들어와요.
//  · 반 이름·명단·누가 들어왔는지는 코드를 아는 기기가 읽을 수 있어요(이름 고르기에 필요).
//  · 그 밖의 모든 것(위치, 선물, 편지)은 이름을 고른 학생(members)과 선생님만 읽어요.
//  · 선생님 = 학급을 만들 때 정한 PIN과 같은 값을 teacherAuth/{내 uid}에 넣은 기기.
//  · 학생은 자기 이름(sid)으로만 위치·색·선물을 써요. 보낸 선물은 고칠 수 없어요.
//  · 편지 내용은 보낸 사람과 선생님만 읽고, 받는 사람은 "선물 열기"(phase=opened) 뒤에만 읽어요.
//    선생님이 숨긴 편지(hidden)는 받는 사람도 못 읽어요.
//  · 포토존 사진은 학생이 자기 칸(1~10)에만 올리고, 선생님만 모아 봐요.
//  · 선생님은 학급 전체를 읽고 고치고 지울 수 있어요(편지 숨기기, 학급 데이터 지우기).
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const C = "root.child('classes').child($c)";
const pin = `${C}.child('secret/pin')`;
const isTeacher = `(auth != null && ${pin}.exists() && ${C}.child('teacherAuth').child(auth.uid).val() === ${pin}.val())`;
const mySid = `${C}.child('members').child(auth.uid).val()`;
const isMember = `(auth != null && ${C}.child('members').child(auth.uid).exists())`;
const canRead = `(${isMember} || ${isTeacher})`;
const authed = 'auth != null';
// 여러 곳을 한 번에 쓸 때 바뀐 뒤의 학급 (newData 기준)
const NC = (depth) => `newData${'.parent()'.repeat(depth)}`;
const phase = `${C}.child('meta/phase').val()`;
const mode = `${C}.child('meta/mode').val()`;
const sendMax = `${C}.child('meta/sendMax').val()`;
const cap = `${C}.child('meta/cap').val()`;
const str = (max) => `newData.isString() && newData.val().length <= ${max}`;
const num = 'newData.isNumber()';

const rules = {
  rules: {
    '.read': false,
    '.write': false,
    classes: {
      $c: {
        '.validate': "$c.matches(/^[0-9]{4}$/)",
        '.read': isTeacher,
        '.write': isTeacher,
        meta: {
          '.read': authed,
          // 처음 만들 때: 만든 기기가 teacherUid
          '.write': `${authed} && !data.exists() && newData.child('teacherUid').val() === auth.uid`,
          '.validate': "newData.hasChildren(['name', 'mode', 'phase', 'teacherUid', 'createdAt'])",
          name: { '.validate': str(20) },
          mode: { '.validate': "newData.val() === 'random' || newData.val() === 'manito' || newData.val() === 'choose'" },
          phase: { '.validate': "newData.val() === 'play' || newData.val() === 'counting' || newData.val() === 'opened'" },
          sendMax: { '.validate': 'newData.isNumber() && newData.val() >= 1 && newData.val() <= 3' },
          cap: { '.validate': 'newData.isNumber() && newData.val() >= 1 && newData.val() <= 10' },
          $other: { '.validate': true },
        },
        secret: {
          '.read': false,
          pin: {
            '.write': `${authed} && !data.exists() && ${NC(2)}.child('meta/teacherUid').val() === auth.uid`,
            '.validate': "newData.isString() && newData.val().matches(/^[0-9]{4,6}$/)",
          },
        },
        teacherAuth: {
          $uid: {
            '.read': `${authed} && auth.uid === $uid`,
            '.write': `${authed} && auth.uid === $uid`,
            '.validate': str(6),
          },
        },
        roster: {
          '.read': authed,
          // 처음 만들 때만 학생이 아닌 만든 기기가 쓸 수 있어요(그 뒤에는 선생님만)
          '.write': `${authed} && !data.exists() && ${NC(1)}.child('meta/teacherUid').val() === auth.uid`,
          $sid: {
            '.validate': "$sid.matches(/^s[0-9]{2,3}$/) && newData.hasChild('name')",
            name: { '.validate': str(12) },
            absent: { '.validate': 'newData.isBoolean()' },
            $other: { '.validate': false },
          },
        },
        claims: {
          '.read': authed,
          $sid: {
            // 아직 아무도 안 고른 이름 + 입장 잠금이 아닐 때 + 명단에 있는 이름. 또는 내가 고른 이름 놓기
            // 한 기기는 이름 하나만 (이미 다른 이름으로 들어와 있으면 못 골라요)
            '.write': `${authed} && ((!data.exists() && newData.val() === auth.uid && ${C}.child('meta/locked').val() !== true && ${C}.child('roster').child($sid).exists() && (!${C}.child('members').child(auth.uid).exists() || ${mySid} === $sid)) || (data.val() === auth.uid && !newData.exists()))`,
          },
        },
        members: {
          $uid: {
            '.read': `${authed} && auth.uid === $uid`,
            '.write': `${authed} && auth.uid === $uid && (!newData.exists() || ${NC(2)}.child('claims').child(newData.val()).val() === auth.uid)`,
            '.validate': 'newData.isString()',
          },
        },
        looks: {
          '.read': canRead,
          $sid: {
            '.write': `${isMember} && ${mySid} === $sid`,
            '.validate': "newData.hasChildren(['hat', 'scarf'])",
            hat: { '.validate': "newData.isString() && newData.val().matches(/^#[0-9A-Fa-f]{6}$/)" },
            scarf: { '.validate': "newData.isString() && newData.val().matches(/^#[0-9A-Fa-f]{6}$/)" },
            $other: { '.validate': false },
          },
        },
        presence: {
          '.read': canRead,
          $sid: {
            '.write': `${isMember} && ${mySid} === $sid`,
            '.validate': "newData.hasChildren(['x', 'z'])",
            x: { '.validate': num }, z: { '.validate': num }, r: { '.validate': num },
            p: { '.validate': "newData.val() === 'v' || newData.val() === 'p'" },
            e: { '.validate': str(4) }, et: { '.validate': num }, t: { '.validate': num },
            $other: { '.validate': false },
          },
        },
        // 트리 아래 상자: 모두 읽어요. 보낸 사람은 여기 없어요(마니또).
        gifts: {
          '.read': canRead,
          $gid: {
            // 새로 만들 때만, 같은 번호의 편지가 내 이름(from)으로 함께 써질 때만
            // 새로 만들 때만, 그리고 한꺼번에 함께 써야 해요:
            //  · 같은 번호의 편지(from = 나)  · 내 "보낸 선물 칸"(sentBy/나/칸번호 = 이 선물)
            //  · 받는 친구의 받은 수(recv)를 정확히 1 올리기
            //  · 무작위·마니또 모드면 선생님이 정해 준 짝(assign)에게만
            '.write': `${isMember} && !data.exists()`
              + ` && ${phase} !== 'counting' && ${phase} !== 'opened'` // 선물 열기가 시작되면 학생은 더 못 보내요
              + ` && ${NC(2)}.child('letters').child($gid).child('from').val() === ${mySid}`
              + ` && ((newData.child('slot').val() === 1 && ${NC(2)}.child('sentBy').child(${mySid}).child('1').val() === $gid)`
              + ` || (newData.child('slot').val() === 2 && ${NC(2)}.child('sentBy').child(${mySid}).child('2').val() === $gid)`
              + ` || (newData.child('slot').val() === 3 && ${NC(2)}.child('sentBy').child(${mySid}).child('3').val() === $gid))`
              + ` && (${mode} === 'choose' || newData.child('to').val() === ${C}.child('assign').child(${mySid}).val())`
              + ` && ((!${C}.child('recv').child(newData.child('to').val()).exists() && ${NC(2)}.child('recv').child(newData.child('to').val()).val() === 1)`
              + ` || ${NC(2)}.child('recv').child(newData.child('to').val()).val() === ${C}.child('recv').child(newData.child('to').val()).val() + 1)`,
            '.validate': `newData.hasChildren(['to', 'wrap', 'ribbon', 'at']) && ${C}.child('roster').child(newData.child('to').val()).exists() && newData.child('to').val() !== ${mySid}`,
            to: { '.validate': 'newData.isString()' },
            wrap: { '.validate': str(16) }, ribbon: { '.validate': str(16) },
            n: { '.validate': 'newData.isNumber() && newData.val() >= 1 && newData.val() <= 3' },
            at: { '.validate': num },
            slot: { '.validate': 'newData.isNumber() && newData.val() >= 1 && newData.val() <= 3' },
            hidden: { '.validate': 'newData.isBoolean()' },
            fromTeacher: { '.validate': 'newData.isBoolean()' },
            $other: { '.validate': false },
          },
        },
        letters: {
          $gid: {
            '.read': `${isMember} && (data.child('from').val() === ${mySid} || (${C}.child('gifts').child($gid).child('to').val() === ${mySid} && ${phase} === 'opened' && ${C}.child('gifts').child($gid).child('hidden').val() !== true))`,
            '.write': `${isMember} && !data.exists() && newData.child('from').val() === ${mySid}`,
            '.validate': "newData.hasChildren(['from', 'items'])",
            from: { '.validate': 'newData.isString()' },
            items: { '.validate': 'newData.hasChildren()' },
            paper: { '.validate': str(16) }, font: { '.validate': str(16) }, seal: { '.validate': str(16) },
            text: { '.validate': str(400) },
            drawing: { '.validate': str(60000) },
            $other: { '.validate': false },
          },
        },
        // 내가 보낸 선물: 칸 번호(1~3) → 선물 번호. 마니또 비밀을 지키려고 나와 선생님만 읽어요.
        // 무작위·마니또는 1칸, 직접 선택은 선생님이 정한 수(sendMax)만큼만 칸이 있어요.
        sentBy: {
          $sid: {
            '.read': `${isMember} && ${mySid} === $sid`,
            $k: {
              '.write': `${isMember} && ${mySid} === $sid && !data.exists() && ($k === '1' || (${mode} === 'choose' && (($k === '2' && ${sendMax} >= 2) || ($k === '3' && ${sendMax} >= 3))))`,
              '.validate': `newData.isString() && ${NC(3)}.child('gifts').child(newData.val()).exists()`,
            },
          },
        },
        // 친구마다 받은 선물 수: 한 번에 1씩만 올라가고, 직접 선택 모드에서는 상한(cap)을 못 넘어요.
        // (두 학생이 동시에 보내도 한 명만 성공하고, 다른 한 명은 새 숫자로 다시 시도해요)
        recv: {
          '.read': canRead,
          $sid: {
            '.write': `${isMember} && ((!data.exists() && newData.val() === 1) || newData.val() === data.val() + 1) && (${mode} !== 'choose' || (${C}.child('meta/cap').exists() ? newData.val() <= ${cap} : newData.val() <= 3))`,
            '.validate': 'newData.isNumber() && newData.val() >= 0',
          },
        },
        // 무작위·마니또 배정: 내 것만 읽어요(선생님이 써요)
        assign: {
          $sid: { '.read': `${isMember} && ${mySid} === $sid` },
        },
        // 선생님의 "채워주기" 추천 알림
        nudges: {
          $sid: { '.read': `${isMember} && ${mySid} === $sid` },
        },
        // 포토존 학급 갤러리: 학생마다 사진 칸 1~10(가득 차면 가장 오래된 칸에 덮어써요).
        // 학생은 자기 칸에만 쓰고 지울 수 없어요. 모아 보기·지우기는 선생님만 해요.
        gallery: {
          $sid: {
            $k: {
              '.write': `${isMember} && ${mySid} === $sid && newData.exists() && $k.matches(/^([1-9]|10)$/)`,
              '.validate': "newData.hasChildren(['img', 'at'])",
              img: { '.validate': `${str(300000)} && newData.val().beginsWith('data:image/jpeg;base64,')` },
              at: { '.validate': num },
              $other: { '.validate': false },
            },
          },
        },
      },
    },
  },
};

const here = dirname(fileURLToPath(import.meta.url));
const out = resolve(here, '../database.rules.json');
writeFileSync(out, JSON.stringify(rules, null, 2) + '\n');
console.log('만들었어요:', out);
