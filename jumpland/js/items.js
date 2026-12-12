/* =========================================================
   items.js : 별사탕, 숨은 큰 별, 중간 깃발, 무지개 문, 선물 상자와 아이템
   아이템
     feather 깃털      : 10초 동안 공중에서 한 번 더 점프
     shield  비눗방울  : 한 번 다쳐도 하트가 줄지 않음
     candy   하트 사탕 : 하트 1개 채움 (최대 3개)
   ========================================================= */
var ITEM_SPRITES = { feather: 'feather', shield: 'bubble', candy: 'candy' };

var Items = {
  stars: [],
  bigStars: [],
  gifts: [],
  pickups: [],   // 선물 상자에서 튀어나온 아이템
  sparkles: [],  // 반짝이
  goal: null,
  flag: null,    // 중간 깃발 { x, y, w, h, spawn, raised, lift }
  collected: 0,
  total: 0,
  bigCount: 0,
  goalGlow: 0,   // 골인하면 무지개 문이 빛나는 시간
  time: 0,

  setup: function (level) {
    this.stars = level.stars.map(function (s, i) {
      return { x: s.x + 2, y: s.y + 2, w: 12, h: 12, taken: false, phase: i * 0.7 };
    });
    this.bigStars = level.bigStars.map(function (s, i) {
      return { x: s.x, y: s.y, w: 16, h: 15, taken: false, phase: i * 1.3 };
    });
    this.gifts = level.gifts.map(function (g) {
      return { x: g.x, y: g.y, item: g.item, opened: false };
    });
    this.pickups = [];
    this.goal = level.goal;
    this.flag = level.flag ? {
      x: level.flag.x, y: level.flag.y, w: level.flag.w, h: level.flag.h,
      spawn: level.flag.spawn, raised: false, lift: 0
    } : null;
    this.sparkles = [];
    this.collected = 0;
    this.bigCount = 0;
    this.goalGlow = 0;
    // 먼지뭉치·달팽이를 밟아도 별사탕을 1개씩 받으니 전체 개수에 넣어요.
    var walkers = 0;
    for (var i = 0; i < level.enemies.length; i++) if (level.enemies[i].type !== 'bird') walkers++;
    this.total = this.stars.length + walkers;
    this.time = 0;
  },

  // 적을 밟았을 때 별사탕 받기
  addStar: function (x, y) {
    this.collected++;
    this.burst(x, y, 8);
  },

  // 결과 화면 별점: 골인 1개 + 큰 별 하나당 1개 (최대 3개)
  rating: function () {
    return Math.min(3, 1 + this.bigCount);
  },

  // 콩이가 닿았는지 확인해요.
  // 돌려주는 값: 'goal' 골인, 'flag' 방금 깃발에 닿음, null 아무 일 없음
  // player가 없으면(멈춤·결과 화면 등) 반짝이만 움직여요.
  update: function (player, level) {
    var T = CONFIG.TILE;
    this.time++;
    if (this.goalGlow > 0) this.goalGlow--;
    if (this.flag && this.flag.raised && this.flag.lift < 1) this.flag.lift = Math.min(1, this.flag.lift + 1 / 30);

    for (var j = this.sparkles.length - 1; j >= 0; j--) {
      var sp = this.sparkles[j];
      sp.x += sp.vx;
      sp.y += sp.vy;
      sp.life--;
      if (sp.life <= 0) this.sparkles.splice(j, 1);
    }
    if (!player) return null;
    var box = player.box();

    // 별사탕
    for (var i = 0; i < this.stars.length; i++) {
      var s = this.stars[i];
      if (!s.taken && Physics.overlap(box, s)) {
        s.taken = true;
        this.collected++;
        this.burst(s.x + 6, s.y + 6, 8);
        Sound.play('star');
      }
    }

    // 숨은 큰 별
    for (var b = 0; b < this.bigStars.length; b++) {
      var bs = this.bigStars[b];
      if (!bs.taken && Physics.overlap(box, bs)) {
        bs.taken = true;
        this.bigCount++;
        this.burst(bs.x + 8, bs.y + 8, 14);
        Sound.play('bigstar');
      }
    }

    // 선물 상자: 콩이가 위에 올라서면 열려요.
    for (var g = 0; g < this.gifts.length; g++) {
      var gift = this.gifts[g];
      if (gift.opened || !player.onGround) continue;
      var onTop = Math.abs(player.y + player.height - gift.y) < 1 &&
                  player.x + player.width > gift.x + 2 && player.x < gift.x + T - 2;
      if (onTop) {
        gift.opened = true;
        // 아이템이 콩이가 보는 쪽으로 톡 튀어나와요.
        this.pickups.push({
          type: gift.item, x: gift.x + 3, y: gift.y - 12, width: 10, height: 10,
          vx: 0.75 * (player.facing || 1), vy: -3.2, onGround: false, delay: 24, life: 0
        });
        this.burst(gift.x + 8, gift.y, 8);
        Sound.play('open');
      }
    }

    // 튀어나온 아이템: 떨어져서 바닥에 멈추고, 콩이가 닿으면 받아요.
    for (var k = this.pickups.length - 1; k >= 0; k--) {
      var it = this.pickups[k];
      it.life++;
      if (!it.onGround) {
        it.vy = Math.min(it.vy + 0.2, 3);
        Physics.move(it, level);
        if (it.onGround) it.vx = 0;
      }
      if (it.y > level.pixelHeight + 16) { this.pickups.splice(k, 1); continue; }
      if (it.life > it.delay && Physics.overlap(box, { x: it.x, y: it.y, w: it.width, h: it.height })) {
        this.give(it.type, player);
        this.burst(it.x + 5, it.y + 5, 10);
        this.pickups.splice(k, 1);
      }
    }

    // 중간 깃발: 닿으면 깃발이 올라가요.
    if (this.flag && !this.flag.raised && Physics.overlap(box, this.flag)) {
      this.flag.raised = true;
      this.burst(this.flag.x + 8, this.flag.y + 8, 10);
      Sound.play('flag');
      return 'flag';
    }

    if (this.goal) {
      // 문 가운데 부분에 들어가면 골인
      var gl = this.goal;
      var inner = { x: gl.x + 8, y: gl.y + 8, w: gl.w - 16, h: gl.h - 8 };
      if (Physics.overlap(box, inner)) {
        this.goalGlow = 60;
        this.burst(gl.x + 16, gl.y + 20, 16);
        Sound.play('goal');
        return 'goal';
      }
    }
    return null;
  },

  // 아이템 받기
  give: function (type, player) {
    if (type === 'feather') player.feather = FEATHER_STEPS;
    else if (type === 'shield') player.shield = true;
    else if (type === 'candy') player.hearts = Math.min(CONFIG.HEARTS, player.hearts + 1);
    Sound.play('item');
  },

  burst: function (x, y, n) {
    for (var k = 0; k < n; k++) {
      var a = (Math.PI * 2 * k) / n;
      this.sparkles.push({
        x: x, y: y,
        vx: Math.cos(a) * 1.2, vy: Math.sin(a) * 1.2,
        life: 18, color: k % 2 ? CONFIG.COLORS[3] : CONFIG.COLORS[4]
      });
    }
  },

  // 화면 안에 보이나요? (안 보이는 것은 그리지 않아요)
  visible: function (x, w, camX) {
    return x + w >= camX - 8 && x <= camX + CONFIG.WIDTH + 8;
  },

  draw: function (ctx, camX, camY) {
    var T = CONFIG.TILE;
    var t = this.time;

    // 무지개 문 (골인하면 반짝반짝 빛나요)
    if (this.goal && this.visible(this.goal.x, this.goal.w, camX)) {
      var g = this.goal;
      if (this.goalGlow > 0) {
        // 빛 고리가 퍼져 나가요 (크림·코랄 번갈아)
        var age = 60 - this.goalGlow;
        for (var ring = 0; ring < 3; ring++) {
          var rr = age * 1.2 - ring * 10;
          if (rr < 0) continue;
          ctx.fillStyle = ring % 2 ? CONFIG.COLORS[3] : CONFIG.COLORS[2];
          var gx = Math.round(g.x - rr - camX), gy = Math.round(g.y - rr - camY);
          var gw = Math.round(g.w + rr * 2), gh = Math.round(g.h + rr);
          ctx.fillRect(gx, gy, gw, 2);
          ctx.fillRect(gx, gy, 2, gh);
          ctx.fillRect(gx + gw - 2, gy, 2, gh);
        }
        // 문 안쪽이 크림색으로 반짝
        if (Math.floor(age / 4) % 2 === 0) {
          ctx.fillStyle = CONFIG.COLORS[2];
          ctx.fillRect(g.x + 9 - camX, g.y + 9 - camY, g.w - 18, g.h - 9);
        }
      }
      Sprites.draw(ctx, 'gate', g.x - camX, g.y - camY, false);
      // 문 안쪽 반짝이 (크림색 점이 위로 올라가요)
      ctx.fillStyle = CONFIG.COLORS[2];
      for (var n = 0; n < 4; n++) {
        var tt = (t + n * 20) % 80;
        var px = g.x + 11 + ((n * 7) % 10) - camX;
        var py = g.y + g.h - 4 - tt * 0.45 - camY;
        ctx.fillRect(Math.round(px), Math.round(py), 1, 1);
      }
    }

    // 중간 깃발: 깃대 + 천 (닿으면 아래에서 위로 올라가요)
    if (this.flag && this.visible(this.flag.x, 20, camX)) {
      var f = this.flag;
      Sprites.draw(ctx, 'flagPole', f.x + 6 - camX, f.y - camY, false);
      var low = f.y + f.h - 16;   // 내려가 있을 때 천 위치
      var high = f.y + 4;         // 올라갔을 때 천 위치
      var cy = low + (high - low) * f.lift;
      Sprites.draw(ctx, 'flagCloth', f.x + 9 - camX, cy - camY, false);
    }

    // 선물 상자
    for (var q = 0; q < this.gifts.length; q++) {
      var gift = this.gifts[q];
      if (!this.visible(gift.x, T, camX)) continue;
      Sprites.draw(ctx, gift.opened ? 'giftOpen' : 'gift', gift.x - camX, gift.y - camY, false);
    }

    // 별사탕 (둥실둥실, 가끔 반짝)
    for (var i = 0; i < this.stars.length; i++) {
      var s = this.stars[i];
      if (s.taken || !this.visible(s.x, 12, camX)) continue;
      var bob = Math.round(Math.sin(t / 12 + s.phase) * 1.5);
      Sprites.draw(ctx, 'star', s.x - camX, s.y + bob - camY, false);
      if ((t + Math.round(s.phase * 40)) % 90 < 8) Sprites.draw(ctx, 'glint', s.x + 2 - camX, s.y + 3 + bob - camY, false);
    }

    // 숨은 큰 별
    for (var b = 0; b < this.bigStars.length; b++) {
      var bs = this.bigStars[b];
      if (bs.taken || !this.visible(bs.x, 16, camX)) continue;
      var bob2 = Math.round(Math.sin(t / 15 + bs.phase) * 2);
      Sprites.draw(ctx, 'bigStar', bs.x - camX, bs.y + bob2 - camY, false);
      if ((t + Math.round(bs.phase * 30)) % 50 < 10) Sprites.draw(ctx, 'glint', bs.x + 3 - camX, bs.y + 5 + bob2 - camY, false);
    }

    // 튀어나온 아이템 (둥실둥실)
    for (var k = 0; k < this.pickups.length; k++) {
      var it = this.pickups[k];
      var bob3 = it.onGround ? Math.round(Math.sin(t / 10) * 1) : 0;
      var name = ITEM_SPRITES[it.type] || 'candy';
      var img = Sprites.images[name];
      Sprites.draw(ctx, name, it.x + (it.width - img.width) / 2 - camX, it.y + it.height - img.height + bob3 - camY, false);
    }

    // 반짝이
    for (var j = 0; j < this.sparkles.length; j++) {
      var p = this.sparkles[j];
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x - camX), Math.round(p.y - camY), 2, 2);
    }
  }
};
