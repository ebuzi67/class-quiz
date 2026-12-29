// 해 뜨는 한옥마을 — 숫자와 색은 여기 한 곳에서 바꿔요.
(function (r) {
  const NY = r.NY = r.NY || {};
  NY.C = { // 화면 색(색동 색은 한복에만 써요)
    paper: '#FFFDF8', paper2: '#F3ECE0', ink: '#3E2F2A', soft: '#7A655A', line: '#C2A27A', main: '#A93F36', mainLo: '#8A2F28', tile: '#3B3F4A', wood: '#8F5E40', pine: '#3F6F55', gold: '#E5B04A',
  };
  NY.CFG = {
    version: 1,
    walk: 340,             // 걷는 빠르기(1초에 몇 칸)
    sendPerSec: 5,         // 내 자리는 움직일 때만 1초에 5번까지 보내요
    count: 10,             // 해 뜨기 전 함께 세는 숫자
    rise: 24,              // 해가 다 뜨는 데 걸리는 시간(초)
    cutEach: 5,            // 한 사람이 써는 떡
    boil: 40,              // 해돋이를 안 봐도 이만큼 지나면 떡국이 끓어요(초)
    bow: 2.4,              // 절할 때 누르고 있는 시간(초)
    blessWait: 25,         // 어른 자리 가족이 덕담을 안 고르면 이만큼 뒤에 마을 어른이 대신해요(초)
    tables: { family: { y: 2, n: 5 }, class: { y: 8, n: 15 } }, // 윷판과 널 수
    nameMax: 6, wishMax: 30,
    max: { family: 10, class: 30 },
    keepDays: 7,           // 닫지 않은 마을은 7일 뒤에 지워요
    timeout: 8000,         // 8초 안에 안 이어지면 혼자 하기를 권해요
  };
  // 눈꽃마을(xmas)·눈마당(snowyard)과 같은 Firebase를 쓰고, 우리 자리는 newyear/rooms 아래뿐이에요.
  NY.FIREBASE = {
    sdk: 'https://www.gstatic.com/firebasejs/10.14.1', root: 'newyear/rooms',
    config: { apiKey: 'AIzaSyAFtFA25FFmrcNniJX5P_BO6oUjYSz4mTQ', authDomain: 'class-xmas.firebaseapp.com', databaseURL: 'https://class-xmas-default-rtdb.asia-southeast1.firebasedatabase.app', projectId: 'class-xmas', appId: '1:634512778654:web:45b310b66b0968a97ee28f' },
  };
})(typeof window !== 'undefined' ? window : globalThis);
