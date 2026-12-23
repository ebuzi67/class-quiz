/* 공의 길. 던진 순간의 빠르기로 포물선을 한 번에 정해서, 화면이 느린 기기에서도 늘 같은 곳에 떨어져요. */
(function (VB) {
  'use strict';
  var C = VB.CFG;
  // from에서 to까지 T초 만에 가는 길
  function lob(from, to, T) {
    return { x: from.x, z: from.z, h: from.h, vx: (to.x - from.x) / T, vz: (to.z - from.z) / T, vh: (to.h - from.h + 0.5 * C.G * T * T) / T };
  }
  function at(f, t) { return { x: f.x + f.vx * t, z: f.z + f.vz * t, h: f.h + f.vh * t - 0.5 * C.G * t * t }; }
  // 내려오면서 높이 h를 지나는 때. 그 높이까지 못 올라가면 -1
  function down(f, h) {
    var d = f.vh * f.vh - 2 * C.G * (h - f.h);
    if (d < 0) return -1;
    return (f.vh + Math.sqrt(d)) / C.G;
  }
  function apex(f) { return f.vh > 0 ? f.h + f.vh * f.vh / (2 * C.G) : f.h; }
  // 네트를 지나는 때(안 지나면 -1)
  function cross(f) {
    if (!f.vx || f.x === 0) return -1;
    var t = -f.x / f.vx;
    return t > 0.001 ? t : -1;
  }
  // 네트 위로 꼭 넘어가게 길을 살짝 높여요
  function over(from, to, T, clear) {
    for (var i = 0; i < 24; i++) {
      var f = lob(from, to, T), t = cross(f);
      if (t < 0 || t > T || at(f, t).h >= clear) return f;
      T += 0.05;
    }
    return f;
  }
  VB.Ball = { lob: lob, at: at, down: down, apex: apex, cross: cross, over: over };
})(this.VB = this.VB || {});
