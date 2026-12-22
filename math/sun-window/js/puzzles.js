// 햇살 유리창 공방: 유리창 20장 자료
// 고치면 node tools/sun-window/check_puzzles.js 로 20장이 모두 맞는지 확인해요.
(function (root) {
  "use strict";
  // answer: 완성된 창. 점(.)은 이미 붙어 있는 유리, A~E는 떨어진 조각이에요. x는 오른쪽, y는 아래쪽이 +예요.
  // moves: 처음 모양에서 제자리로 가는 움직임이에요. 한 조각에 한 번만 움직여요.
  //   S 밀기, LR 오른쪽(왼쪽)으로 뒤집기, UD 위쪽(아래쪽)으로 뒤집기,
  //   R90 시계 방향 90도, R180 180도, R270 시계 방향 270도(시계 반대 방향 90도)
  // star: 떠올리기를 하는 조각이에요. 번호가 5인 창은 그림 없는 맑은 유리예요.
  // 창의 크기는 따로 적지 않아요. answer의 줄 수와 글자 수에서 js/rules.js의 size가 알아내요.
  const PLACES = [
    { id: 'library', name: '도서관', moves: ['S'] },
    { id: 'post', name: '우체국', moves: ['S', 'LR', 'UD'] },
    { id: 'greenhouse', name: '온실', moves: ['S', 'R90', 'R180', 'R270'] },
    { id: 'market', name: '장터', moves: ['S', 'LR', 'UD', 'R90', 'R180', 'R270'] },
  ];
  const PUZZLES = [
    // 도서관
    {id:'library-1',scene:'나무 아래',answer:['CCCC.','..AC.','..ABB','..ABB'],moves:{A:'S',B:'S',C:'S'},star:'C'},
    {id:'library-2',scene:'돌다리',answer:['.....','BACC.','BAACC','BAA..'],moves:{A:'S',B:'S',C:'S'},star:'A'},
    {id:'library-3',scene:'놀이터',answer:['CBBA.','CCBA.','.CAA.','..A..'],moves:{A:'S',B:'S',C:'S'},star:'A'},
    {id:'library-4',scene:'학교',answer:['AABBD','.ABBD','.CC.D','CC...'],moves:{A:'S',B:'S',C:'S',D:'S'},star:'C'},
    {id:'library-5',scene:'가을 나무',answer:['..B.D','.BB.D','AAADD','ACCCD'],moves:{A:'S',B:'S',C:'S',D:'S'},star:'D'},
    // 우체국
    {id:'post-1',scene:'우체통',answer:['....AB','.CAAAB','.CC..B','.C..BB'],moves:{A:'LR',B:'S',C:'S'},star:'A'},
    {id:'post-2',scene:'버스 정류장',answer:['..CC..','AACCB.','ABBBB.','A.....'],moves:{A:'UD',B:'S',C:'S'},star:'A'},
    {id:'post-3',scene:'편지와 꽃다발',answer:['..C..A','..CBBA','..CBBA','...BAA'],moves:{A:'LR',B:'UD',C:'S'},star:'B'},
    {id:'post-4',scene:'소방서',answer:['.CAAAA','.CABBB','.CC..B','.C....'],moves:{A:'LR',B:'UD',C:'LR'},star:'C'},
    {id:'post-5',scene:'방앗간',answer:['AAAA..','ABCCC.','BB..CC','BB.DDD'],moves:{A:'LR',B:'UD',C:'UD',D:'S'},star:'B'},
    // 온실
    {id:'greenhouse-1',scene:'튤립',answer:['C..B..','CC.BB.','CAAAB.','AA....'],moves:{A:'R90',B:'S',C:'S'},star:'A'},
    {id:'greenhouse-2',scene:'선인장',answer:['CCBBA.','.CBBA.','.C.AA.','.C.A..'],moves:{A:'R180',B:'S',C:'S'},star:'A'},
    {id:'greenhouse-3',scene:'장미',answer:['A.....','AA.C..','ABCCC.','ABBBB.'],moves:{A:'R90',B:'R270',C:'S'},star:'B'},
    {id:'greenhouse-4',scene:'도라지꽃',answer:['DDBBBC','DBB.CC','AAA.CC','A.....'],moves:{A:'R90',B:'R180',C:'R270',D:'S'},star:'B'},
    {id:'greenhouse-5',scene:'온실',answer:['...BAA','.BBBBA','DD..CA','DDCCCA'],moves:{A:'R90',B:'R180',C:'R270',D:'S'},star:'C'},
    // 장터
    {id:'market-1',scene:'과일 수레',answer:['.BBBB.','..BAA.','.AAA..','DDCCCC','DDC...'],moves:{A:'LR',B:'R90',C:'S',D:'S'},star:'A'},
    {id:'market-2',scene:'목장',answer:['..CCC.','..CBA.','.BBBAA','..B..A','..DDDA'],moves:{A:'UD',B:'R180',C:'R90',D:'S'},star:'B'},
    {id:'market-3',scene:'과수원',answer:['AAA...','AB..C.','.BCCCC','.BBDD.','..BDD.'],moves:{A:'LR',B:'UD',C:'R270',D:'S'},star:'B'},
    {id:'market-4',scene:'양계장',answer:['DCCC..','DAACCE','DDA..E','D.AB.E','..ABBB'],moves:{A:'LR',B:'UD',C:'R90',D:'R180',E:'S'},star:'C'},
    {id:'market-5',scene:'장터 천막',answer:['DDEEEC','DEECCC','D..BC.','DAAB..','AAABB.'],moves:{A:'LR',B:'UD',C:'R90',D:'R180',E:'R270'},star:'E'},
  ];

  const api = { PLACES, PUZZLES };
  root.SunPuzzles = api;
  if (typeof module !== "undefined") module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
