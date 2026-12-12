/* =========================================================
   enemies.js : 적과 함정 (다치는 표현은 쓰지 않아요)
   - 먼지뭉치(m): 바닥을 왔다 갔다. 위에서 밟으면 '퐁' 하고 사라지고 별사탕 1개.
   - 통통 달팽이(n): 아주 느려요. 밟으면 껍데기 속으로 쏙. 그 뒤로는 닿아도 괜찮아요. 별사탕 1개.
   - 바람 새(w): 위아래로 날아요. 밟을 수 없으니 피해요. (도전 모드에서만)
   - 가시 덤불(^): 움직이지 않아요. 닿으면 하트 1개.
   - 고드름(v): 콩이가 가까이 오면 흔들리다 떨어져요. 닿으면 하트 1개.
   옆이나 아래에서 닿으면 콩이 하트가 1개 줄어요.
   ========================================================= */
var Enemies = {
  list: [],
  thorns: [],
  icicles: [],
  puffs: [], // '퐁' 하고 사라질 때 나오는 작은 구름
  time: 0,

  setup: function (level) {
    var T = CONFIG.TILE;
    this.puffs = [];
    this.time = 0;
    this.list = level.enemies.map(function (e, i) {
      var spec = e.type === 'snail' ? CONFIG.SNAIL : (e.type === 'bird' ? CONFIG.BIRD : CONFIG.ENEMY);
      return {
        type: e.type,
        x: e.x + (T - spec.width) / 2,
        y: e.y + T - spec.height,
        baseY: e.y + (T - spec.height) / 2,
        width: spec.width,
        height: spec.height,
        vx: e.type === 'bird' ? 0 : -spec.speed, // 처음에는 왼쪽(콩이 쪽)으로 걸어요
        vy: 0,
        onGround: false,
        state: 'walk',       // 'walk' 움직이는 중, 'shell' 껍데기 속, 'pop' 퐁, 'gone' 없음
        timer: 0,
        walk: 0,
        phase: i * 1.7
      };
    });
    this.thorns = level.thorns.map(function (t) {
      return { x: t.x + 2, y: t.y + 8, w: 12, h: 8, sx: t.x, sy: t.y };
    });
    this.icicles = level.icicles.map(function (v) {
      return { x: v.x + 5, y: v.y, width: 6, height: 9, sx: v.x, vy: 0, onGround: false, state: 'hang', timer: 0 };
    });
  },

  // 앞쪽 발밑에 땅이 있나요? (없으면 발판 끝)
  groundAhead: function (e, level) {
    var T = CONFIG.TILE;
    var footX = e.vx > 0 ? e.x + e.width + 1 : e.x - 1;
    var col = Math.floor(footX / T);
    var row = Math.floor((e.y + e.height + 1) / T);
    return Physics.isSolid(level, col, row);
  },

  // 1/60초마다: 움직이기 (player는 고드름이 콩이를 알아차리는 데만 써요)
  update: function (level, player) {
    var P = CONFIG.PLAYER;
    var B = CONFIG.BIRD;
    var I = CONFIG.ICICLE;
    this.time++;
    for (var i = 0; i < this.list.length; i++) {
      var e = this.list[i];
      if (e.state === 'walk' && e.type === 'bird') {
        // 바람 새: 제자리에서 위아래로
        var w = (Math.PI * 2) / (B.period * CONFIG.STEPS_PER_SECOND);
        e.y = e.baseY + Math.sin(this.time * w + e.phase) * B.range;
        e.walk++;
      } else if (e.state === 'walk') {
        if (e.onGround && !this.groundAhead(e, level)) e.vx = -e.vx; // 발판 끝
        var want = e.vx;
        e.vy = Math.min(e.vy + P.gravity, P.maxFall);
        Physics.move(e, level);
        if (e.vx === 0) e.vx = -want;                                 // 벽에 막힘
        e.walk++;
        if (e.y > level.pixelHeight + 32) e.state = 'gone';           // 구멍에 빠지면 없어짐
      } else if (e.state === 'pop') {
        // 위로 '퐁' 튀어 오르면서 작아지다 사라져요
        e.y += e.vy;
        e.vy += 0.15;
        e.timer--;
        if (e.timer <= 0) e.state = 'gone';
      } else if (e.state === 'shell') {
        if (e.timer > 0) e.timer--;   // 밟힌 직후 달달 떨기
        e.walk++;                     // 쿨쿨 Z 움직이기
        e.vy = Math.min(e.vy + P.gravity, P.maxFall);
        e.vx *= 0.92;                 // 밀려난 껍데기가 천천히 멈춰요
        if (Math.abs(e.vx) < 0.05) e.vx = 0;
        Physics.move(e, level);
        if (e.y > level.pixelHeight + 32) e.state = 'gone';
      }
    }

    // 고드름
    for (var k = 0; k < this.icicles.length; k++) {
      var v = this.icicles[k];
      if (v.state === 'hang' && player) {
        var dx = Math.abs(player.x + player.width / 2 - (v.x + v.width / 2));
        if (dx < I.near && player.y > v.y) { v.state = 'shake'; v.timer = Math.round(I.shake * CONFIG.STEPS_PER_SECOND); }
      } else if (v.state === 'shake') {
        if (--v.timer <= 0) v.state = 'fall';
      } else if (v.state === 'fall') {
        v.vy = Math.min(v.vy + I.gravity, I.maxFall);
        v.y += v.vy;
        // 땅에 닿으면 반짝 하고 사라져요.
        if (Physics.hitsSolid(level, v.x, v.y, v.width, v.height) || v.y > level.pixelHeight) {
          v.state = 'gone';
          this.puffs.push({ x: v.x + 3, y: v.y + 4, life: 16 });
        }
      }
    }

    for (var j = this.puffs.length - 1; j >= 0; j--) {
      this.puffs[j].life--;
      if (this.puffs[j].life <= 0) this.puffs.splice(j, 1);
    }
  },

  // 콩이와 닿았는지 확인해요.
  // 돌려주는 값: { stomped: 밟은 수, hurt: 다쳤나요, fromX: 부딪힌 것의 가운데 }
  touch: function (player) {
    var E = CONFIG.ENEMY;
    var result = { stomped: 0, hurt: false, fromX: 0 };
    var box = player.box();
    function hurtBy(x) {
      if (!result.hurt) { result.hurt = true; result.fromX = x; }
    }

    for (var i = 0; i < this.list.length; i++) {
      var e = this.list[i];
      if (e.state !== 'walk') continue;
      var eb = { x: e.x, y: e.y, w: e.width, h: e.height };
      if (!Physics.overlap(box, eb)) continue;

      // 바람 새는 밟을 수 없어요.
      if (e.type === 'bird') { hurtBy(e.x + e.width / 2); continue; }

      // 떨어지는 중이고, 바로 전에는 콩이 발이 적의 머리보다 위에 있었다면 → 밟기
      var wasAbove = player.prevY + player.height <= e.y + 4;
      if (player.vy > 0 && wasAbove) {
        if (e.type === 'snail') {
          e.state = 'shell';              // 껍데기 속으로 쏙
          e.timer = 30;
          e.walk = 0;
          // 콩이 반대쪽으로 살짝 미끄러져서, 콩이 몸에 가려지지 않아요.
          e.vx = (e.x + e.width / 2 >= player.x + player.width / 2 ? 1 : -1) * 1.6;
        } else {
          e.state = 'pop';                // 퐁
          e.vy = -2.2;
          e.timer = 26;
        }
        this.puffs.push({ x: e.x + e.width / 2, y: e.y + e.height / 2, life: 16 });
        result.stomped++;
        player.y = e.y - player.height;
        player.vy = -(Input.jump ? E.stompBounceHeld : E.stompBounce);
        player.rising = false;
        Sound.play('stomp');
      } else {
        hurtBy(e.x + e.width / 2);
      }
    }

    for (var t = 0; t < this.thorns.length; t++) {
      var th = this.thorns[t];
      if (Physics.overlap(box, th)) hurtBy(th.x + th.w / 2);
    }
    for (var k = 0; k < this.icicles.length; k++) {
      var v = this.icicles[k];
      if (v.state === 'gone') continue;
      if (Physics.overlap(box, { x: v.x, y: v.y, w: v.width, h: v.height })) hurtBy(v.x + v.width / 2);
    }
    return result;
  },

  draw: function (ctx, camX, camY) {
    var W = CONFIG.WIDTH;
    function onScreen(x) { return x > camX - 24 && x < camX + W + 24; }

    // 가시 덤불
    for (var t = 0; t < this.thorns.length; t++) {
      var th = this.thorns[t];
      if (onScreen(th.sx)) Sprites.draw(ctx, 'thorn', th.sx - camX, th.sy - camY, false);
    }
    // 고드름 (흔들릴 때는 좌우로 달달)
    for (var k = 0; k < this.icicles.length; k++) {
      var v = this.icicles[k];
      if (v.state === 'gone' || !onScreen(v.sx)) continue;
      var shake = v.state === 'shake' ? (Math.floor(v.timer / 3) % 2 ? 1 : -1) : 0;
      Sprites.draw(ctx, 'icicle', v.sx + shake - camX, v.y - camY, false);
    }

    for (var i = 0; i < this.list.length; i++) {
      var e = this.list[i];
      if (e.state === 'gone' || !onScreen(e.x)) continue;
      var flip = e.vx > 0;
      if (e.type === 'dust') {
        var sx = e.x - 1 - camX;            // 그림(14x12)을 부딪힘 상자에 맞춰요
        var sy = e.y + e.height - 12 - camY;
        if (e.state === 'walk') {
          Sprites.draw(ctx, Math.floor(e.walk / 12) % 2 === 0 ? 'dust1' : 'dust2', sx, sy, flip);
        } else {
          // 퐁: 점점 작아지면서 위로
          var kk = e.timer / 26;
          var w = Math.max(2, Math.round(14 * kk));
          var h = Math.max(2, Math.round(12 * kk));
          ctx.drawImage(Sprites.images.dust1, Math.round(sx + (14 - w) / 2), Math.round(sy + (12 - h) / 2), w, h);
        }
      } else if (e.type === 'snail') {
        if (e.state === 'shell') {
          // 밟힌 직후에는 좌우로 달달, 그 뒤에는 껍데기 위로 Z가 쿨쿨 올라가요.
          var wob = e.timer > 0 ? (Math.floor(e.timer / 3) % 2 ? 1 : -1) : 0;
          Sprites.draw(ctx, 'shell', e.x + wob - camX, e.y + e.height - 8 - camY, false);
          var zt = e.walk % 80;
          if (e.timer <= 0 && zt < 56) {
            Sprites.draw(ctx, 'sleepZ', e.x + 8 + Math.round(zt / 14) - camX, e.y - 6 - Math.round(zt / 5) - camY, false);
          }
        } else {
          var bob = Math.floor(e.walk / 20) % 2;
          Sprites.draw(ctx, 'snail', e.x - 2 - camX, e.y + e.height - 11 - bob - camY, flip);
        }
      } else if (e.type === 'bird') {
        Sprites.draw(ctx, Math.floor(e.walk / 10) % 2 === 0 ? 'bird1' : 'bird2', e.x - 1 - camX, e.y - camY, false);
      }
    }

    // 퐁 구름: 살짝 떠오르며 깜빡이다 사라져요
    for (var j = 0; j < this.puffs.length; j++) {
      var p = this.puffs[j];
      if (p.life < 6 && p.life % 2 === 0) continue;
      Sprites.draw(ctx, 'puff', p.x - 6 - camX, p.y - 4 - (16 - p.life) * 0.5 - camY, false);
    }
  }
};
