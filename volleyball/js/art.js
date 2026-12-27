/* 그림 불러오기. 이름은 img/ 아래 경로에서 .webp를 뺀 것이에요. */
(function (VB) {
  'use strict';
  var I = { ready: false }, i, n;
  VB.newCanvas = VB.newCanvas || function (w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  var list = ['gym', 'post', 'ball', 'ref_point', 'ref_stand', 'stand', 'ui/paper', 'ui/board', 'ui/button', 'ui/button_white', 'ui/button_blue', 'ui/round_yellow', 'ui/round_white', 'ui/round_blue', 'ui/star', 'ui/star_off', 'ui/trophy', 'ui/whistle', 'bench', 'line', 'ref_box', 'ref_in', 'ref_out', 'ref_touch', 'coach/talk', 'coach/clap', 'coach/fist', 'coach/box', 'ui/bottle', 'ui/towel', 'ui/tactic', 'ui/tv', 'ui/hands', 'ui/cooler'];
  for (n in VB.PARTS.body) for (i = 0; i < VB.PARTS.body[n].l.length; i++) list.push('body/' + n + '_' + VB.PARTS.body[n].l[i]);
  for (i = 0; i < 8; i++) list.push('head/' + i + '_calm', 'head/' + i + '_joy', 'hair/' + i + '_calm', 'hair/' + i + '_joy');
  for (i = 0; i < 24; i++) list.push('animal/' + i);
  VB.CROWD = ['girl', 'cook', 'father', 'nurse', 'boy', 'farmer', 'woman', 'police', 'grandma', 'florist', 'librarian', 'firefighter', 'mailcarrier', 'stationer', 'busdriver'];
  VB.CROWD.forEach(function (c) { list.push('crowd/' + c); }); ['girl', 'boy', 'woman', 'father', 'grandma'].forEach(function (c) { list.push('crowd/' + c + '_h'); });
  VB.IMGS = list; VB.Img = I;
  VB.loadImages = function (progress, done) {
    var left = list.length, bad = [];
    list.forEach(function (name) {
      var im = new Image(), end = function () { left--; progress(1 - left / list.length); if (!left) { I.ready = !bad.length; done(bad); } };
      im.onload = function () { I[name] = im; end(); }; im.onerror = function () { bad.push(name); end(); };
      im.src = 'img/' + name + '.webp';
    });
  };
})(this.VB = this.VB || {});
