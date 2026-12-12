/* =========================================================
   player.js : 주인공 콩이
   ========================================================= */
var STEP_SECONDS = 1 / CONFIG.STEPS_PER_SECOND;
function secondsToSteps(sec) { return Math.round(sec / STEP_SECONDS); }
var COYOTE_STEPS = secondsToSteps(CONFIG.COYOTE_TIME);         // 0.1초 = 6번
var BUFFER_STEPS = secondsToSteps(CONFIG.JUMP_BUFFER);         // 0.1초 = 6번
var INVINCIBLE_STEPS = secondsToSteps(CONFIG.HURT_INVINCIBLE); // 2초 = 120번
var FEATHER_STEPS = secondsToSteps(CONFIG.FEATHER_TIME);       // 10초 = 600번

function Player(level) {
  var P = CONFIG.PLAYER;
  var M = level.mode;
  this.width = P.width;
  this.height = P.height;
  this.level = level;
  // 모드에 따라 속도와 점프를 바꿔요 (새싹 모드: 느리게, 조금 더 높게)
  this.maxSpeed = P.maxSpeed * M.speedScale;
  this.runAccel = P.runAccel * M.speedScale;
  this.airAccel = P.airAccel * M.speedScale;
  this.jumpSpeed = P.jumpSpeed * M.jumpScale;
  this.reset();
}

// 처음 상태로 (하트 가득, 시작 위치, 아이템 없음)
Player.prototype.reset = function () {
  this.hearts = CONFIG.HEARTS;
  this.invincible = 0;
  this.feather = 0;     // 깃털 남은 시간
  this.shield = false;  // 비눗방울 방패
  this.placeOnTile(this.level.start);
};

// 타일 한 칸(x, y는 그 칸의 왼쪽 위 픽셀) 위에 콩이를 세워요.
Player.prototype.placeOnTile = function (tile) {
  var T = CONFIG.TILE;
  this.placeAt(tile.x + (T - this.width) / 2, tile.y + T - this.height);
};

// 콩이를 정확한 위치에 놓아요.
Player.prototype.placeAt = function (x, y) {
  this.x = x;
  this.y = y;
  this.prevY = y;
  this.vx = 0;
  this.vy = 0;
  this.onGround = false;
  this.onIce = false;
  this.ride = null;         // 타고 있는 움직이는 발판
  this.facing = 1;          // 1 = 오른쪽, -1 = 왼쪽
  this.coyote = 0;          // 남은 코요테 시간
  this.buffer = 0;          // 남은 점프 기억 시간
  this.jumpWasDown = Input.jump; // 누르고 있던 점프는 새로 누른 것으로 치지 않아요
  if (Input.takeJumpPress) Input.takeJumpPress();
  this.rising = false;      // 점프해서 올라가는 중
  this.airJumped = false;   // 깃털로 공중 점프를 했나요?
  this.walkTime = 0;
  this.airTime = 0;
  this.safe = { x: x, y: y }; // 구멍에 빠지면 돌아올 '바로 앞 발판' 자리
};

// 다쳤어요: 하트 1개 줄고 잠깐 무적. 하트가 0이 되면 true
Player.prototype.hurt = function (fromX) {
  if (this.invincible > 0) return false;
  if (fromX !== undefined) {
    var dir = (this.x + this.width / 2) < fromX ? -1 : 1;
    this.vx = dir * CONFIG.HURT_KNOCKBACK;
    this.vy = -2.2;
    this.rising = false;
    this.ride = null;
  }
  if (this.shield) {
    // 비눗방울 방패가 대신 막아 줘요.
    this.shield = false;
    this.invincible = secondsToSteps(CONFIG.SHIELD_INVINCIBLE);
    Sound.play('open');
    return false;
  }
  this.hearts = Math.max(0, this.hearts - 1);
  this.invincible = INVINCIBLE_STEPS;
  Sound.play('hurt');
  return this.hearts === 0;
};

// 두 발 밑이 모두 땅인가요? (그런 곳만 '돌아올 자리'로 기억해요)
Player.prototype.standingFirmly = function () {
  var T = CONFIG.TILE;
  var row = Math.floor((this.y + this.height + 1) / T);
  var left = Math.floor((this.x - 3) / T);
  var right = Math.floor((this.x + this.width + 3) / T);
  return row < this.level.rows &&
         Physics.isSolid(this.level, left, row) && Physics.isSolid(this.level, right, row);
};

// 발밑 타일이 얼음인가요?
Player.prototype.footTile = function () {
  var T = CONFIG.TILE;
  var row = Math.floor((this.y + this.height + 1) / T);
  var col = Math.floor((this.x + this.width / 2) / T);
  if (row < 0 || row >= this.level.rows || col < 0 || col >= this.level.cols) return null;
  return this.level.tiles[row][col];
};

// 타고 있는 발판이 움직인 만큼 같이 움직여요.
Player.prototype.carry = function () {
  var p = this.ride;
  if (!p) return;
  var nx = this.x + p.dx;
  if (!Physics.hitsSolid(this.level, nx, this.y, this.width, this.height)) this.x = nx;
  var ny = p.y - this.height;
  if (!Physics.hitsSolid(this.level, this.x, ny, this.width, this.height)) this.y = ny;
};

Player.prototype.startJump = function (speed) {
  this.vy = -speed;
  this.buffer = 0;
  this.coyote = 0;
  this.rising = true;
  this.ride = null;
  Sound.play('jump');
};

// 1/60초마다 한 번씩 불러요. 구멍에 빠지면 'fell'을 돌려줘요.
Player.prototype.update = function () {
  var P = CONFIG.PLAYER;
  this.carry();
  this.prevY = this.y;

  // ----- 좌우 이동 (얼음 위에서는 미끄러워요) -----
  var dir = (Input.right ? 1 : 0) - (Input.left ? 1 : 0);
  var accel = this.onGround ? (this.onIce ? CONFIG.ICE.accel : this.runAccel) : this.airAccel;
  if (dir !== 0) {
    this.vx += dir * accel;
    if (this.vx > this.maxSpeed) this.vx = this.maxSpeed;
    if (this.vx < -this.maxSpeed) this.vx = -this.maxSpeed;
    this.facing = dir;
  } else {
    var f = this.onGround ? (this.onIce ? CONFIG.ICE.friction : P.groundFriction) : P.airFriction;
    if (this.vx > 0) this.vx = Math.max(0, this.vx - f);
    else if (this.vx < 0) this.vx = Math.min(0, this.vx + f);
  }

  // ----- 점프 -----
  // 방금 눌렀나요? (아주 짧게 톡 누른 것도 Input이 기억해 둬요)
  var tapped = Input.takeJumpPress ? Input.takeJumpPress() : false;
  var pressedNow = (Input.jump && !this.jumpWasDown) || tapped;
  this.jumpWasDown = Input.jump;
  if (pressedNow) this.buffer = BUFFER_STEPS;        // 점프 버퍼: 잠깐 기억

  if (this.onGround) {
    this.coyote = COYOTE_STEPS;                      // 코요테 타임: 땅에 있으면 가득
    this.airJumped = false;
  } else if (this.coyote > 0) {
    this.coyote--;
  }

  if (this.buffer > 0 && this.coyote > 0) {
    this.startJump(this.jumpSpeed);
  } else if (pressedNow && !this.onGround && this.feather > 0 && !this.airJumped) {
    // 깃털: 공중에서 한 번 더 점프
    this.airJumped = true;
    this.startJump(this.jumpSpeed * 0.9);
  }
  if (this.buffer > 0) this.buffer--;

  // 버튼을 일찍 떼면 낮게, 오래 누르면 높게
  if (this.rising && !Input.jump && this.vy < 0) {
    this.vy *= P.jumpCut;
    this.rising = false;
  }
  if (this.vy >= 0) this.rising = false;

  // ----- 중력 -----
  this.vy += P.gravity;
  if (this.vy > P.maxFall) this.vy = P.maxFall;

  var prevBottom = this.y + this.height;
  Physics.move(this, this.level);
  this.ride = Platforms.land(this, prevBottom);
  this.onIce = this.onGround && !this.ride && this.footTile() === 'i';

  // ----- 돌아올 자리 기억 -----
  if (this.onGround && !this.ride && this.standingFirmly()) {
    this.safe = { x: this.x, y: this.y };
  }

  // ----- 걷는 모습, 무적·깃털 시간 -----
  if (this.onGround && Math.abs(this.vx) > 0.2) this.walkTime += Math.abs(this.vx);
  else this.walkTime = 0;
  if (this.onGround) this.airTime = 0; else this.airTime++;
  if (this.invincible > 0) this.invincible--;
  if (this.feather > 0) this.feather--;

  // ----- 구멍에 떨어졌나요? -----
  if (this.y > this.level.pixelHeight + 24) return 'fell';
  return null;
};

Player.prototype.box = function () {
  return { x: this.x, y: this.y, w: this.width, h: this.height };
};

Player.prototype.draw = function (ctx, camX, camY, time) {
  var sx = this.x - (16 - this.width) / 2 - camX;
  var sy = this.y + this.height - 16 - camY;
  var cx = Math.round(sx + 8), cy = Math.round(sy + 9);

  // 비눗방울 방패: 콩이 둘레에 방울
  if (this.shield) {
    ctx.fillStyle = CONFIG.COLORS[4];
    var r = 12;
    for (var a = 0; a < 28; a++) {
      var ang = (Math.PI * 2 * a) / 28;
      ctx.fillRect(Math.round(cx + Math.cos(ang) * r), Math.round(cy + Math.sin(ang) * r), 1, 1);
    }
    ctx.fillStyle = CONFIG.COLORS[2];
    ctx.fillRect(cx - 7, cy - 8, 2, 2);
  }

  if (this.invincible > 0 && Math.floor(this.invincible / 4) % 2 === 0) return; // 깜빡깜빡
  var frame = 'kongiIdle';
  if (!this.onGround) frame = (Math.floor(this.airTime / 6) % 2 === 0) ? 'kongiJump' : 'kongiJump2'; // 잎이 살랑
  else if (this.walkTime > 0) frame = (Math.floor(this.walkTime / 7) % 2 === 0) ? 'kongiWalk1' : 'kongiWalk2';
  Sprites.draw(ctx, frame, sx, sy, this.facing < 0);

  // 깃털이 있으면 머리 위에 작은 깃털
  if (this.feather > 0 && (this.feather > 120 || Math.floor(this.feather / 6) % 2 === 0)) {
    Sprites.draw(ctx, 'feather', sx + (this.facing < 0 ? 10 : -4), sy - 2, this.facing < 0);
  }
};
