/* =========================================================
   input.js : 키보드와 터치 버튼을 하나로 합쳐요.
   게임은 Input.left / Input.right / Input.jump 세 가지만 봐요.
   ========================================================= */
var Input = {
  left: false,
  right: false,
  jump: false,
  jumpPresses: 0, // 아주 짧게 톡 눌러도 놓치지 않게, 새로 누른 횟수를 기억해요

  // 점프를 새로 눌렀나요? (한 번 확인하면 지워져요)
  takeJumpPress: function () {
    var had = this.jumpPresses > 0;
    this.jumpPresses = 0;
    return had;
  }
};

(function () {
  // ---------- 키보드 ----------
  var KEYS = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'jump', KeyW: 'jump', Space: 'jump'
  };
  var keyDown = {};          // 지금 눌린 키 → true
  var touchOn = {};          // 손가락 번호 → 'left' | 'right' | 'jump' | null

  function keyName(e) {
    if (e.code && KEYS[e.code]) return KEYS[e.code];
    // 오래된 브라우저용
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') return 'left';
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') return 'right';
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') return 'jump';
    return null;
  }

  // 키보드와 손가락을 합쳐서 하나의 상태로 만들어요.
  function refresh() {
    var t = { left: false, right: false, jump: false };
    for (var id in touchOn) {
      if (touchOn[id]) t[touchOn[id]] = true;
    }
    var wasJump = Input.jump;
    Input.left = !!(keyDown.left || t.left);
    Input.right = !!(keyDown.right || t.right);
    Input.jump = !!(keyDown.jump || t.jump);
    if (Input.jump && !wasJump) Input.jumpPresses++;

    // 눌린 버튼은 진하게
    for (var name in buttons) {
      if (buttons[name]) buttons[name].classList.toggle('pressed', t[name]);
    }
  }

  window.addEventListener('keydown', function (e) {
    var k = keyName(e);
    if (!k) return;
    // 다시 하기 버튼에서 스페이스를 누를 때는 버튼이 눌리게 둬요.
    if (!(e.target && e.target.tagName === 'BUTTON' && (e.code === 'Space' || e.key === ' '))) {
      e.preventDefault(); // 방향키·스페이스로 페이지가 움직이지 않게
    }
    keyDown[k] = true;
    refresh();
  });

  window.addEventListener('keyup', function (e) {
    var k = keyName(e);
    if (!k) return;
    e.preventDefault();
    keyDown[k] = false;
    refresh();
  });

  // 창을 벗어나면 모든 키를 뗀 것으로
  window.addEventListener('blur', function () {
    keyDown = {};
    touchOn = {};
    refresh();
  });

  // ---------- 터치 (Pointer Events, 여러 손가락) ----------
  var buttons = {};
  var layer = null;

  // 손가락 위치에 어떤 버튼이 있나요? (버튼보다 조금 넓게 잡아 줘요)
  function buttonAt(px, py) {
    var PAD = 12;
    for (var name in buttons) {
      var r = buttons[name].getBoundingClientRect();
      if (r.width === 0) continue; // 숨겨진 버튼
      if (px >= r.left - PAD && px <= r.right + PAD &&
          py >= r.top - PAD && py <= r.bottom + PAD) {
        return name;
      }
    }
    return null;
  }

  function showTouchButtons() {
    document.body.classList.add('touch');
  }

  function onDown(e) {
    if (e.pointerType === 'touch' || e.pointerType === 'pen') showTouchButtons();
    if (e.pointerType === 'mouse') return; // 마우스는 키보드로 해요
    e.preventDefault();
    try { layer.setPointerCapture(e.pointerId); } catch (err) {}
    touchOn[e.pointerId] = buttonAt(e.clientX, e.clientY);
    refresh();
  }

  function onMove(e) {
    if (!(e.pointerId in touchOn)) return;
    e.preventDefault();
    // 손가락이 ◀에서 ▶로 미끄러지면 방향이 바뀌어요.
    var now = buttonAt(e.clientX, e.clientY);
    if (now !== touchOn[e.pointerId]) {
      touchOn[e.pointerId] = now;
      refresh();
    }
  }

  function onUp(e) {
    if (!(e.pointerId in touchOn)) return;
    delete touchOn[e.pointerId];
    refresh();
  }

  Input.setup = function () {
    layer = document.getElementById('touch-layer');
    buttons.left = document.getElementById('btn-left');
    buttons.right = document.getElementById('btn-right');
    buttons.jump = document.getElementById('btn-jump');

    layer.addEventListener('pointerdown', onDown);
    layer.addEventListener('pointermove', onMove);
    layer.addEventListener('pointerup', onUp);
    layer.addEventListener('pointercancel', onUp);
    layer.addEventListener('lostpointercapture', onUp);

    // 터치 기기라면 처음부터 버튼을 보여 줘요.
    var coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    if (coarse || ('ontouchstart' in window) || navigator.maxTouchPoints > 0) {
      showTouchButtons();
    }

    // 확대, 길게 눌러 메뉴, 스크롤, 더블탭 확대 막기
    document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    document.addEventListener('dblclick', function (e) { e.preventDefault(); });
    document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
    document.addEventListener('touchmove', function (e) {
      if (e.touches.length > 1 || e.target === layer || layer.contains(e.target)) e.preventDefault();
    }, { passive: false });
    document.addEventListener('touchstart', function (e) {
      if (e.touches.length > 1) e.preventDefault(); // 두 손가락 확대 막기
    }, { passive: false });
    var lastTouchEnd = 0;
    document.addEventListener('touchend', function (e) {
      var now = Date.now();
      var onButton = e.target && e.target.closest && e.target.closest('button');
      if (now - lastTouchEnd < 350 && !onButton) e.preventDefault();
      lastTouchEnd = now;
    }, { passive: false });
    document.addEventListener('wheel', function (e) {
      if (e.ctrlKey) e.preventDefault(); // Ctrl+휠 확대 막기
    }, { passive: false });
  };

  // 모든 입력을 뗀 상태로 (다시 시작할 때)
  Input.clear = function () {
    keyDown = {};
    touchOn = {};
    refresh();
    Input.jumpPresses = 0;
  };
})();
