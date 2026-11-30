// 입장 화면 (ref1) + 입장 순서: 입장 코드 → 내 이름 누르기 → 모자·목도리 색 → 마을로
import { h } from './dom.js';
import { avatarSvg } from './hud.js';
import { LOOK_COLORS } from '../config/colors.js';
import { readJoinInfo, claimName, setLook, loadSession, saveSession } from '../net/classroom.js';
import { sfx } from '../sound/sfx.js';

/**
 * 입장 화면을 띄우고, 다 고르면 onJoined({ code, sid, name, look, info })를 불러요.
 * practice: 연습 모드인지 (카드에 표시)
 */
export function showJoin({ db, practice, initialCode, onJoined }) {
  const card = h('div.card-in');
  // 카드 내용 바꾸기 (비어 있는 칸은 빼요)
  const setCard = (...kids) => card.replaceChildren(...kids.filter((k) => k !== null && k !== undefined && k !== false));
  const el = h('div.entry.ui', {},
    h('div.head', {},
      h('div.eyebrow', {}, 'Snowflake Village · 2026'),
      h('h1', {}, '우리 반 눈꽃마을', h('span.spark', {}, '✦')),
      h('p', {}, '반 친구에게 선물을 골라 포장해서 보내는 마을')),
    card);
  document.body.append(el);

  let code = initialCode || '';
  let info = null;
  let picked = null; // { sid, name }
  const look = { hat: LOOK_COLORS[0], scarf: LOOK_COLORS[5] };
  const practiceTag = practice ? h('span.practice-tag', { title: 'Firebase 설정 전에는 이 기기 안에서만 함께 써요' }, '연습 모드') : null;

  const finish = () => {
    sfx.click();
    el.classList.add('leave');
    setTimeout(() => el.remove(), 650);
    onJoined({ code, sid: picked.sid, name: picked.name, look: { ...look }, info });
  };

  // ① 입장 코드
  function codeStep(msg = '') {
    const input = h('input.code-input', {
      inputmode: 'numeric', maxlength: '4', autocomplete: 'off', placeholder: '0000', value: code, 'aria-label': '입장 코드 4자리',
    });
    const go = h('button.cta', { disabled: code.length !== 4 }, '다음');
    input.addEventListener('input', () => {
      input.value = input.value.replace(/\D/g, '').slice(0, 4);
      go.disabled = input.value.length !== 4;
      if (input.value.length === 4) go.focus();
    });
    const submit = async () => {
      code = input.value;
      go.disabled = true;
      go.textContent = '찾는 중…';
      try {
        info = await readJoinInfo(db, code);
      } catch {
        info = null;
      }
      if (!info) return codeStep(`${code}번 반을 찾지 못했어요. 선생님 화면의 숫자를 다시 확인해 주세요.`);
      nameStep();
    };
    go.onclick = submit;
    input.addEventListener('keydown', (e) => e.key === 'Enter' && input.value.length === 4 && submit());
    setCard(
      h('div.eyebrow', {}, 'Class Code', practiceTag),
      h('div.lead', {}, '선생님 화면에 보이는 숫자 4자리를 넣어요'),
      input,
      msg ? h('div.err', {}, msg) : null,
      go,
      h('div.fine', {}, '로그인 없이 우리 반만 들어와요'),
      // 선생님 화면으로 가는 작은 링크 (학급을 열려면 PIN이 필요해요)
      h('a.teacher-link', { href: `./teacher.html${new URLSearchParams(location.search).has('practice') ? '?practice' : ''}` }, '선생님이세요? 선생님 화면 열기 →'),
    );
    setTimeout(() => input.focus(), 50);
  }

  // ② 내 이름 누르기
  function nameStep(msg = '') {
    const { meta, roster, claims } = info;
    const names = Object.entries(roster).filter(([, r]) => !r.absent).sort((a, b) => a[0].localeCompare(b[0]));
    const grid = h('div.name-grid', {}, names.map(([sid, r]) => {
      const mine = claims[sid] === db.uid;
      const taken = claims[sid] && !mine;
      return h(`button.name-btn${taken ? '.taken' : ''}${mine ? '.mine' : ''}`, {
        disabled: taken || (meta.locked && !mine),
        onclick: () => confirmName(sid, r.name),
      }, r.name, taken ? h('small', {}, '들어와 있어요') : null);
    }));
    setCard(
      h('div.eyebrow', {}, meta.name || 'Our Class', practiceTag),
      h('div.lead', {}, meta.locked ? '선생님이 입장을 잠갔어요. 선생님께 말씀드려요.' : '내 이름을 눌러요'),
      msg ? h('div.err', {}, msg) : null,
      grid,
      h('button.ghost', { onclick: () => codeStep() }, '← 입장 코드 다시 넣기'),
    );
  }

  function confirmName(sid, name) {
    sfx.click();
    setCard(
      h('div.eyebrow', {}, info.meta.name || 'Our Class'),
      h('div.name', {}, `${name}`),
      h('div.lead', { style: { textAlign: 'center' } }, '내 이름이 맞나요?'),
      h('div.two-btn', {},
        h('button.btn-line', { onclick: () => nameStep() }, '아니에요'),
        h('button.cta', {
          onclick: async (e) => {
            e.currentTarget.disabled = true;
            const ok = await claimName(db, code, sid).catch(() => false);
            if (!ok) {
              info = await readJoinInfo(db, code);
              return nameStep(`${name}은(는) 다른 기기에서 이미 들어왔어요. 내 이름이 맞으면 선생님께 말씀드려요.`);
            }
            picked = { sid, name };
            saveSession({ code, sid, name });
            lookStep();
          },
        }, '네, 맞아요')),
    );
  }

  // ③ 모자·목도리 색
  function lookStep() {
    const preview = h('div.look-preview');
    const paint = () => { preview.innerHTML = avatarSvg(look.hat, look.scarf).replace('width="34" height="34"', 'width="72" height="72"'); };
    paint();
    const row = (key, label) => h('div', {},
      h('div.field-label', {}, label),
      h('div.color-row', {}, LOOK_COLORS.map((c) => h(`button.color-dot${look[key] === c ? '.on' : ''}`, {
        style: { background: c }, 'aria-label': `${label} 색`,
        onclick: (e) => {
          look[key] = c; sfx.click(); paint();
          e.currentTarget.parentElement.querySelectorAll('.color-dot').forEach((b) => b.classList.toggle('on', b === e.currentTarget));
        },
      }))));
    setCard(
      h('div.eyebrow', {}, 'My Snowman'),
      h('div.name', {}, picked.name),
      preview,
      row('hat', '모자'),
      row('scarf', '목도리'),
      h('div', { style: { height: '10px' } }),
      h('button.cta', {
        onclick: async () => {
          await setLook(db, code, picked.sid, look).catch(() => {});
          saveSession({ code, sid: picked.sid, name: picked.name, look });
          finish();
        },
      }, '마을로 들어가기'),
    );
  }

  // 전에 들어왔던 기기면 바로 다시 들어가기
  async function start() {
    const s = loadSession();
    if (s && (!initialCode || initialCode === s.code)) {
      try { info = await readJoinInfo(db, s.code); } catch { info = null; }
      if (info && info.claims[s.sid] === db.uid && info.roster[s.sid]) {
        code = s.code;
        picked = { sid: s.sid, name: info.roster[s.sid].name };
        if (s.look) Object.assign(look, s.look);
        setCard(
          h('div.eyebrow', {}, info.meta.name || 'Welcome back', practiceTag),
          h('div.lead', {}, '다시 왔어요!'),
          h('div.name', {}, picked.name, h('span.dot', { html: avatarSvg(look.hat, look.scarf).replace('width="34" height="34"', 'width="20" height="20"') })),
          h('button.cta', { onclick: finish }, '마을로 들어가기'),
          h('button.ghost', { onclick: () => { saveSession(null); code = s.code; nameStep(); } }, '다른 이름으로 들어가기'),
        );
        return;
      }
    }
    if (initialCode) {
      code = initialCode;
      try { info = await readJoinInfo(db, code); } catch { info = null; }
      if (info) return nameStep();
    }
    codeStep();
  }
  start();
  return el;
}
