// 우리반 수업 리모컨 보안 규칙 만들기
// 실행: npm run rules  →  class-remote/database.rules.json 이 새로 만들어져요.
// (규칙을 바꾸면 선생님이 Firebase 콘솔 > Realtime Database > 규칙에 다시 붙여 넣고 "게시"를 눌러야 해요)
//
// 데이터 모양: rooms/{수업코드}/
//   meta        선생님만 씀. 누구나(로그인한 기기) 읽음 — 코드가 맞는지, 몇 명 반인지 확인용
//   state       선생님만 씀. 들어온 사람만 읽음 — mode(free|lock|watch), broadcasting, easy, task(열린 과제)
//   members     {uid: "번호"} — 학생이 자리를 차지할 때 자기 uid 한 줄만 씀. 누구나 읽음(쓰는 번호를 회색으로 보이려고)
//   seats/{번호} 학생이 빈 자리 하나만 차지하고 자기 자리만 고침. 'locked'(한 명 잠금)와 자리 비우기는 선생님만
//   events      학생은 자기 번호로 알림만 남김(고치기·지우기 안 됨). 읽기는 선생님만
//   files       선생님만 씀. 들어온 사람만 읽음. 파일 이름 80자, 링크는 https만
//   submissions/{과제id}/{번호}  학생은 열린 과제에 자기 번호로만 냄
//   signal/{번호}/{toTeacher|toStudent}  WebRTC 연결 신호(다음 단계). 자기 번호 칸만
import { writeFileSync } from 'node:fs';

const ROOM = "root.child('rooms').child($code)";
const signedIn = 'auth != null';
const isTeacher = `${signedIn} && ${ROOM}.child('meta/teacherUid').val() === auth.uid`;
const myNum = `${ROOM}.child('members').child(auth.uid).val()`;
const isMember = `${signedIn} && ${ROOM}.child('members').child(auth.uid).exists()`;
const owns = `${signedIn} && ${myNum} === $n`;
const NUM = '/^([1-9]|[12][0-9]|30)$/';

const str = (max, min = 0) => ({ '.validate': `newData.isString() && newData.val().length >= ${min} && newData.val().length <= ${max}` });
const bool = { '.validate': 'newData.isBoolean()' };
const num = (lo, hi) => ({ '.validate': `newData.isNumber()${lo != null ? ` && newData.val() >= ${lo}` : ''}${hi != null ? ` && newData.val() <= ${hi}` : ''}` });
const re = (r) => ({ '.validate': `newData.isString() && newData.val().matches(${r})` });
const no = { '.validate': false };

const rules = {
  rules: {
    rooms: {
      $code: {
        // 선생님은 자기 방 전체를 읽고 씀(수업 끝내기 = 방 통째로 지우기).
        // 새 방은 비어 있거나 하루가 지난 코드에만, 자기 uid를 teacherUid로 적어야 만들 수 있어요.
        '.read': isTeacher,
        '.write': `${signedIn} && ((data.exists() && data.child('meta/teacherUid').val() === auth.uid) || ((!data.exists() || data.child('meta/expiresAt').val() < now) && newData.child('meta/teacherUid').val() === auth.uid))`,
        '.validate': "$code.matches(/^[0-9]{4}$/) && newData.hasChild('meta')",

        meta: {
          '.read': signedIn,
          '.validate': "newData.hasChildren(['teacherUid', 'size', 'createdAt', 'expiresAt'])",
          teacherUid: str(128, 1),
          size: num(1, 30),
          createdAt: num(0),
          expiresAt: { '.validate': 'newData.isNumber() && newData.val() <= now + 90000000' },
          $other: no,
        },

        state: {
          '.read': isMember,
          mode: re('/^(free|lock|watch)$/'),
          broadcasting: bool,
          easy: bool,
          teacherOnline: bool,               // 선생님 화면이 켜져 있는지(꺼지면 onDisconnect로 false)
          tsid: re('/^[a-z0-9]{1,40}$/'),    // 선생님 화면을 새로 열 때마다 바뀜 → 학생이 WebRTC를 다시 연결
          showing: str(20),                  // "반 전체에 보여 주기" 중인 학생(예: "5번 별빛")
          task: {
            '.validate': "newData.hasChildren(['id', 'openedAt'])",
            id: re('/^[A-Za-z0-9_-]{1,40}$/'),
            title: str(40),
            accept: re('/^(any|image|pdf|doc|slide|sheet|hwp)$/'), // 낼 수 있는 파일 종류
            maxMB: num(1, 20),
            openedAt: num(0),
            $other: no,
          },
          $other: no,
        },

        members: {
          '.read': signedIn,
          $uid: {
            // 자기 uid 한 줄만, 처음 한 번만. 같은 순간에 그 번호 자리도 자기 것으로 만들어야 해요.
            '.write': `${signedIn} && auth.uid === $uid && !data.exists() && newData.exists()`,
            '.validate': `newData.isString() && newData.val().matches(${NUM}) && newData.parent().parent().child('seats').child(newData.val()).child('uid').val() === $uid && !data.parent().parent().child('seats').child(newData.val()).exists()`,
          },
        },

        seats: {
          '.read': isMember,
          $n: {
            // 학생: 빈 자리를 처음 차지할 때(members와 함께) 또는 이미 내 자리일 때만. 지우기(자리 비우기)는 안 돼요.
            '.write': `${signedIn} && $n.matches(${NUM}) && ${ROOM}.child('meta').exists() && newData.exists() && newData.child('uid').val() === auth.uid && ((!data.exists() && newData.parent().parent().child('members').child(auth.uid).val() === $n && !data.parent().parent().child('members').child(auth.uid).exists()) || (data.child('uid').val() === auth.uid && newData.parent().parent().child('members').child(auth.uid).val() === $n))`,
            // 'locked'(한 명 잠금)는 선생님만 바꿔요. 학생은 처음 앉을 때 false로만 적을 수 있어요.
            '.validate': `newData.hasChildren(['uid', 'nick', 'char', 'device', 'online']) && ((${isTeacher}) || newData.child('locked').val() === data.child('locked').val() || (!data.exists() && newData.child('locked').val() === false))`,
            uid: str(128, 1),
            nick: { '.validate': "newData.isString() && newData.val().replace(' ', '').length >= 1 && newData.val().length <= 8" },
            char: re('/^[a-z]{2,12}$/'),
            device: re('/^(pc|tablet)$/'),
            online: bool,
            sharing: bool,
            away: bool,
            locked: bool,
            rtc: re('/^(connecting|ok|failed)$/'), // 선생님과 직접 연결 상태
            joinedAt: num(0),
            lastSeen: num(0),
            $other: no,
          },
        },

        events: {
          $id: {
            '.write': `${signedIn} && !data.exists() && newData.exists() && newData.child('n').val() === ${myNum}`,
            '.validate': "newData.hasChildren(['n', 'kind', 'at'])",
            n: re(NUM),
            kind: re('/^[a-z-]{1,20}$/'),
            sec: num(0, 86400),
            at: num(0),
            $other: no,
          },
        },

        files: {
          '.read': isMember,
          $id: {
            '.validate': "newData.hasChildren(['name', 'at'])",
            name: str(80, 1),
            size: num(0),
            url: { '.validate': "newData.isString() && newData.val().length <= 500 && newData.val().matches(/^https:\\/\\/[^ ]+$/)" },
            at: num(0),
            $other: no,
          },
        },

        submissions: {
          $task: {
            $n: {
              '.read': owns,
              '.write': `${owns} && newData.exists() && ${ROOM}.child('state/task/id').val() === $task`,
              '.validate': "newData.hasChildren(['uid', 'at']) && newData.child('uid').val() === auth.uid",
              uid: str(128, 1),
              at: num(0),
              note: str(200),
              name: str(120),
              count: num(1, 99),
              $other: no,
            },
          },
        },

        signal: {
          $n: {
            '.read': owns,
            toTeacher: {
              $id: {
                '.write': owns,
                '.validate': "newData.hasChildren(['type', 'at'])",
                type: re('/^[a-z-]{1,20}$/'),
                data: str(50000),
                at: num(0),
                $other: no,
              },
            },
            toStudent: {
              $id: {
                // 선생님이 보내고(방 전체 쓰기), 학생은 읽은 뒤 지우기만
                '.write': `${owns} && !newData.exists()`,
                '.validate': "newData.hasChildren(['type', 'at'])",
                type: re('/^[a-z-]{1,20}$/'),
                data: str(50000),
                at: num(0),
                $other: no,
              },
            },
            $other: no,
          },
        },

        $other: no,
      },
    },
  },
};

const out = new URL('../../class-remote/database.rules.json', import.meta.url);
writeFileSync(out, JSON.stringify(rules, null, 2) + '\n');
// 에뮬레이터는 tools/class-remote 안의 파일만 읽어서 같은 내용을 한 벌 더 둬요(GitHub에는 올리지 않음)
writeFileSync(new URL('database.rules.json', import.meta.url), JSON.stringify(rules, null, 2) + '\n');
console.log('만들었어요:', out.pathname);
