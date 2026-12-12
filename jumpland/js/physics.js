/* =========================================================
   physics.js : 땅과 벽에 부딪히는 계산
   "몸"(body)은 x, y, width, height, vx(가로 속도), vy(세로 속도)를 가져요.
   가로로 먼저 움직여 벽을 확인하고, 그다음 세로로 움직여 땅·천장을 확인해요.
   ========================================================= */
var Physics = {
  // 그 칸이 막혀 있나요?
  isSolid: function (level, col, row) {
    if (col < 0 || col >= level.cols) return true;   // 스테이지 양 끝은 벽
    if (row < 0 || row >= level.rows) return false;  // 위쪽 하늘, 아래쪽 구멍은 비어 있음
    return level.solid[row][col];
  },

  // 사각형 범위 안에 막힌 칸이 있나요?
  hitsSolid: function (level, x, y, w, h) {
    var T = CONFIG.TILE;
    var c0 = Math.floor(x / T);
    var c1 = Math.floor((x + w - 0.01) / T);
    var r0 = Math.floor(y / T);
    var r1 = Math.floor((y + h - 0.01) / T);
    for (var r = r0; r <= r1; r++) {
      for (var c = c0; c <= c1; c++) {
        if (this.isSolid(level, c, r)) return true;
      }
    }
    return false;
  },

  move: function (body, level) {
    var T = CONFIG.TILE;

    // 1) 가로 이동 → 벽에 막히기
    body.x += body.vx;
    if (this.hitsSolid(level, body.x, body.y, body.width, body.height)) {
      if (body.vx > 0) {
        body.x = Math.floor((body.x + body.width) / T) * T - body.width;
      } else if (body.vx < 0) {
        body.x = Math.floor(body.x / T) * T + T;
      }
      body.vx = 0;
    }

    // 2) 세로 이동 → 발판 위에 서기, 천장에 머리 박기
    body.onGround = false;
    body.y += body.vy;
    if (this.hitsSolid(level, body.x, body.y, body.width, body.height)) {
      if (body.vy > 0) {
        body.y = Math.floor((body.y + body.height) / T) * T - body.height;
        body.onGround = true;
      } else if (body.vy < 0) {
        body.y = Math.floor(body.y / T) * T + T;
      }
      body.vy = 0;
    }
  },

  // 두 사각형이 겹치나요?
  overlap: function (a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x &&
           a.y < b.y + b.h && a.y + a.h > b.y;
  }
};

/* ---------- 움직이는 발판 ----------
   - (옆) 은 처음 자리에서 오른쪽으로, | (위아래) 는 위로 PLATFORM.range칸 갔다가 돌아와요.
   위에서 내려올 때만 올라설 수 있고(아래에서는 통과), 올라타면 같이 움직여요. */
var Platforms = {
  list: [],

  setup: function (level) {
    var P = CONFIG.PLATFORM;
    var T = CONFIG.TILE;
    this.list = level.platforms.map(function (p) {
      return {
        x0: p.x, y0: p.y, x: p.x, y: p.y, w: p.w, h: 6,
        axis: p.axis, dist: P.range * T, t: 0, dir: 1, dx: 0, dy: 0
      };
    });
  },

  update: function () {
    var speed = CONFIG.PLATFORM.speed;
    for (var i = 0; i < this.list.length; i++) {
      var p = this.list[i];
      p.t += speed * p.dir;
      if (p.t >= p.dist) { p.t = p.dist; p.dir = -1; }
      if (p.t <= 0) { p.t = 0; p.dir = 1; }
      var nx = p.axis === 'x' ? p.x0 + p.t : p.x0;
      var ny = p.axis === 'y' ? p.y0 - p.t : p.y0;
      p.dx = nx - p.x;
      p.dy = ny - p.y;
      p.x = nx;
      p.y = ny;
    }
  },

  // 몸이 발판 위에 내려앉았는지 확인. 내려앉았으면 그 발판을 돌려줘요.
  land: function (body, prevBottom) {
    if (body.vy < 0) return null;
    var bottom = body.y + body.height;
    for (var i = 0; i < this.list.length; i++) {
      var p = this.list[i];
      if (body.x + body.width <= p.x || body.x >= p.x + p.w) continue;
      var topBefore = p.y - p.dy; // 발판이 이번에 위로 올라왔어도 놓치지 않게
      if (prevBottom <= Math.max(p.y, topBefore) + 0.5 && bottom >= p.y) {
        body.y = p.y - body.height;
        body.vy = 0;
        body.onGround = true;
        return p;
      }
    }
    return null;
  },

  draw: function (ctx, camX, camY) {
    var T = CONFIG.TILE;
    for (var i = 0; i < this.list.length; i++) {
      var p = this.list[i];
      for (var x = 0; x < p.w; x += T) {
        Sprites.draw(ctx, 'platform', p.x + x - camX, p.y - camY, false);
      }
    }
  }
};
