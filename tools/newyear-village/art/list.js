// 구울 조각 목록: box = [왼쪽, 위, 오른쪽, 아래], s = 배율
const P = require('./pieces'); const { K } = P;
module.exports = [
  { name: 'main_day', svg: () => P.hanokMain(false), box: [-500, -470, 500, 20], s: 1.4 },
  { name: 'main_lit', svg: () => P.hanokMain(true), box: [-500, -470, 500, 20], s: 1.4 },
  { name: 'kitchen_day', svg: () => P.hanokKitchen(false), box: [-300, -390, 300, 20], s: 1.4 },
  { name: 'kitchen_lit', svg: () => P.hanokKitchen(true), box: [-300, -390, 300, 20], s: 1.4 },
  { name: 'gate', svg: () => P.gate(), box: [-290, -390, 290, 20], s: 1.4 },
  { name: 'wall', svg: () => P.wallPiece(), box: [-160, -120, 160, 12], s: 1.3 },
  { name: 'pavilion', svg: () => P.pavilion(), box: [-220, -390, 220, 16], s: 1.4 },
  { name: 'roofs1', svg: () => P.farRoofs(5, '#5A5F6E'), box: [-900, -190, 900, 16], s: 1 },
  { name: 'roofs2', svg: () => P.farRoofs(19, '#737888'), box: [-900, -190, 900, 16], s: .9 },
  { name: 'hill1', svg: () => P.hills(4, '#CDB69C', 150, 60), box: [-1200, -230, 1200, 0], s: .8 },
  { name: 'hill2', svg: () => P.hills(11, '#D8C6B0', 190, 90), box: [-1200, -300, 1200, 0], s: .7 },
  { name: 'hill3', svg: () => P.hills(23, '#E2D5C3', 220, 130), box: [-1200, -370, 1200, 0], s: .6 },
  { name: 'wave1', svg: () => P.wave('#8FA9BC', 0), box: [-800, -24, 800, 90], s: 1 },
  { name: 'wave2', svg: () => P.wave('#7793AB', 20), box: [-800, -24, 800, 90], s: 1 },
  { name: 'wave3', svg: () => P.wave('#5F7E99', 40), box: [-800, -24, 800, 90], s: 1 },
  { name: 'island', svg: () => P.island(), box: [-165, -210, 145, 6], s: 1.2 },
  ...require('./folk'),
  // 한복
  ...require('./hanbok').list,
  ...require('./coats'),
  ...require('./kitchen'),
  ...require('./sebae'),
  ...require('./yard'),
  ...require('./indoor'), ...require('./yard3'), // 예전 room.js 조각은 붓결 함수만 써요
  // 얼굴
  ...require('./faces').list,
  ...require('./hair').list,
  ...require('./hats'), ...require('./backs'), ...require('./yard2'), ...require('./bows'),
].filter((p) => !/^([bc]\d_d|[jc]\d_a|h[23]_p)$/.test(p.name)); // 예전 절하는 옷과 모자 조각은 이제 안 써요
