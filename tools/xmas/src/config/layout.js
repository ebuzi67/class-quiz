// 마을 배치표. 3D 장면, 걷기 충돌, 바로가기(순간이동)가 모두 이 값을 같이 써요.
// 좌표: x는 오른쪽(동쪽), z는 화면 아래쪽(남쪽), 단위는 대략 1m.
export const LAYOUT = {
  spawn: { x: 0, z: 15 },
  plazaRadius: 13,
  walkRadius: 25,
  tree: { x: 0, z: -4, r: 2.7 },
  shops: [
    { id: 'yarn', name: '털실 가게', x: -19, z: -8, hat: '#F2C53D', scarf: '#7A4FA0' },
    { id: 'bakery', name: '과자 굽는 집', x: -13.5, z: -8, hat: '#F4F1EA', scarf: '#D63B33' },
    { id: 'toy', name: '장난감 가게', x: -8, z: -8, hat: '#D63B33', scarf: '#2F5DA8' },
  ],
  postOffice: { x: -18.5, z: 6, w: 7, d: 6 },
  pond: { x: 12, z: -5, r: 4.8 },
  bench: { x: 12, z: -11.6 },
  arch: { x: 0, z: 10, half: 3.6 },
  bell: { x: -4.2, z: 0.8 },
  postbox: { x: -6.2, z: 5.4 },
  // 포토존: 여러 명이 함께 설 수 있는 넓은 무대(가운데 x,z · 반지름 r). 배경판은 무대 북쪽에 서요.
  photo: { x: 11, z: 4.6, r: 3.0 },
  lamps: [
    [-12, 2], [-7.4, 9.2], [-4, 7], [4, 7], [7.6, 8.8], [17, -1.8], [18, -6],
    [6.8, -9.5], [16.8, -10.5], [-4, -11.5], [4.5, -12.5], [-22, -2], [-15.5, 13.5],
  ],
};

// 바로가기 버튼이 보내 주는 자리
export const WARPS = {
  shop: { x: -13.5, z: -1.2, label: '가게' },
  post: { x: -13.2, z: 6, label: '우체국' },
  tree: { x: 2.6, z: 1.4, label: '트리' },
  photo: { x: 11, z: 6.2, label: '포토존' },
};
