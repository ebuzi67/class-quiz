// 키보드와 터치를 합쳐서 '조작 상태' 하나로 만들어요.
// 게임은 getState()가 주는 { moveX, moveZ, action, actionDown, alt }만 봐요.
//   moveX: -1(왼쪽·서쪽) ~ 1(오른쪽·동쪽)
//   moveZ: -1(위쪽·북쪽) ~ 1(아래쪽·남쪽)
//   action: 행동 버튼(스페이스)을 누르고 있으면 true
//   actionDown: 행동 버튼을 막 누른 순간 한 번만 true
//   alt: 작은 버튼(B: 선 굵기·맨 위 꺼내기)을 누른 순간 한 번만 true
import { INPUT } from './config.js';

export function createInput({ joystickEl, actionEl, altEl }) {
  const altEls = (Array.isArray(altEl) ? altEl : [altEl]).filter(Boolean); // 선 굵기·맨 위 꺼내기 버튼
  const keys = new Set();
  const knobEl = joystickEl.querySelector('.knob');
  const R = INPUT.joystickRadius;

  // 조이스틱: 화면 왼쪽 절반에 댄 손가락 하나
  const stick = { id: null, cx: 0, cy: 0, x: 0, y: 0 };
  // 행동 버튼: 누르고 있는 손가락
  const actionPointers = new Set();

  const state = { moveX: 0, moveZ: 0, action: false, actionDown: false, alt: false };
  let altPresses = 0;
  let actionPresses = 0; // 아주 짧게 톡 눌러도(한 화면 사이에 눌렀다 뗌) 한 번은 눌린 걸로

  // ---------- 키보드 ----------
  const KEY_MAP = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    Space: 'action',
    KeyB: 'alt',
  };
  addEventListener('keydown', (e) => {
    const k = KEY_MAP[e.code];
    if (!k) return;
    e.preventDefault();
    if (k === 'alt') { if (!e.repeat) altPresses++; return; }
    if (k === 'action' && !e.repeat && !keys.has('action')) actionPresses++;
    keys.add(k);
  });
  addEventListener('keyup', (e) => {
    const k = KEY_MAP[e.code];
    if (!k) return;
    e.preventDefault();
    keys.delete(k);
  });
  // 태블릿: 두 손가락 확대·두 번 눌러 확대·길게 눌러 메뉴 막기(아이패드는 viewport 설정만으로는 안 막혀요)
  for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, (e) => e.preventDefault());
  document.addEventListener('dblclick', (e) => e.preventDefault());
  document.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('touchmove', (e) => {
    if (e.touches.length > 1 || !e.target.closest('.scroll-ok')) e.preventDefault(); // 결과·메뉴 카드만 위아래로 밀 수 있어요
  }, { passive: false });
  // 창을 벗어나면 눌린 키를 모두 놓아요(계속 걸어가는 것 막기).
  addEventListener('blur', () => { keys.clear(); releaseAll(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { keys.clear(); releaseAll(); }
  });

  // ---------- 터치(포인터) ----------
  function isTouch(e) { return e.pointerType === 'touch' || e.pointerType === 'pen'; }

  function markTouchDevice() {
    if (!document.body.classList.contains('touch')) document.body.classList.add('touch');
  }
  if (matchMedia('(pointer: coarse)').matches) markTouchDevice();

  addEventListener('pointerdown', (e) => {
    if (!isTouch(e)) return;
    markTouchDevice();
    if (document.body.dataset.screen !== 'play') return;       // 첫 화면·메뉴에선 조이스틱 없음
    if (document.body.classList.contains('touch-off')) return;  // 메뉴에서 터치 버튼을 껐을 때
    if (e.target.closest && e.target.closest('button')) return; // 버튼은 버튼대로
    if (actionEl.contains(e.target)) return; // 행동 버튼은 따로 처리
    if (altEls.some((a) => a.contains(e.target))) return;
    if (stick.id !== null) return;           // 조이스틱은 손가락 하나만
    if (e.clientX > innerWidth / 2) return;  // 왼쪽 절반만
    e.preventDefault();
    stick.id = e.pointerId;
    stick.cx = stick.x = e.clientX;
    stick.cy = stick.y = e.clientY;
    joystickEl.style.left = `${stick.cx}px`;
    joystickEl.style.top = `${stick.cy}px`;
    joystickEl.style.width = joystickEl.style.height = `${R * 2}px`;
    knobEl.style.transform = 'translate(-50%, -50%)';
    joystickEl.hidden = false;
  }, { passive: false });

  addEventListener('pointermove', (e) => {
    if (e.pointerId !== stick.id) return;
    e.preventDefault();
    stick.x = e.clientX;
    stick.y = e.clientY;
    // 손잡이는 원 안에서만 보이게 하지만, 방향은 원 밖에서도 계속 읽어요.
    let dx = stick.x - stick.cx, dy = stick.y - stick.cy;
    const len = Math.hypot(dx, dy);
    if (len > R) { dx = dx / len * R; dy = dy / len * R; }
    knobEl.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  }, { passive: false });

  function endStick(e) {
    if (e.pointerId !== stick.id) return;
    stick.id = null;
    joystickEl.hidden = true; // 손가락을 떼면 바로 멈춰요.
  }
  addEventListener('pointerup', endStick);
  addEventListener('pointercancel', endStick);

  // 행동 버튼
  actionEl.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    actionPointers.add(e.pointerId);
    actionPresses++;
    try { actionEl.setPointerCapture(e.pointerId); } catch (_) { /* 무시 */ }
    actionEl.classList.add('pressed');
  });
  const endAction = (e) => {
    actionPointers.delete(e.pointerId);
    if (actionPointers.size === 0) actionEl.classList.remove('pressed');
  };
  actionEl.addEventListener('pointerup', endAction);
  actionEl.addEventListener('pointercancel', endAction);
  actionEl.addEventListener('lostpointercapture', endAction);

  // 선 굵기·맨 위 꺼내기 버튼
  for (const a of altEls) {
    a.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      altPresses++;
      a.classList.add('pressed');
    });
    const up = () => a.classList.remove('pressed');
    a.addEventListener('pointerup', up);
    a.addEventListener('pointercancel', up);
    a.addEventListener('pointerleave', up);
  }

  function releaseAll() {
    stick.id = null;
    joystickEl.hidden = true;
    actionPointers.clear();
    actionEl.classList.remove('pressed');
  }

  // ---------- 하나로 합치기 ----------
  function getState() {
    let x = 0, z = 0;
    if (keys.has('left')) x -= 1;
    if (keys.has('right')) x += 1;
    if (keys.has('up')) z -= 1;
    if (keys.has('down')) z += 1;

    if (stick.id !== null) {
      const dx = (stick.x - stick.cx) / R;
      const dy = (stick.y - stick.cy) / R;
      const len = Math.hypot(dx, dy);
      if (len > INPUT.deadZone) { x += dx; z += dy; }
    }
    // 대각선이 더 빠르지 않게 길이를 1까지로 맞춰요.
    const len = Math.hypot(x, z);
    if (len > 1) { x /= len; z /= len; }

    state.moveX = x;
    state.moveZ = z;
    const action = keys.has('action') || actionPointers.size > 0;
    state.actionDown = (action && !state.action) || actionPresses > 0;
    state.action = action;
    actionPresses = 0;
    state.alt = altPresses > 0;
    altPresses = 0;
    return state;
  }

  return { getState };
}
