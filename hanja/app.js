// 나율이 한자 카드 — 화면 동작
"use strict";
{
const T={p:"그림 글자",j:"표시 글자",h:"합친 글자",s:"뜻+소리 글자",g:"빌린 글자"};
// [한자, 훈음, 쉬운 뜻, 획수, 만든 방법, 그림 이야기, 예시 한자, 예시 읽기, 예시 뜻, 그룹, svg]
const D=[
["一","한 일","하나, 1",1,"j","막대 하나를 눕혀 놓아 '하나'를 나타냈어요.","一月","일월","한 해의 첫째 달","숫자",'<rect class="f s" x="16" y="52" width="88" height="16" rx="8"/>'],
["二","두 이","둘, 2",2,"j","막대 두 개로 '둘'을 나타냈어요. 아래 막대가 더 길어요.","二月","이월","한 해의 둘째 달","숫자",'<rect class="f s" x="28" y="36" width="64" height="14" rx="7"/><rect class="f s" x="16" y="70" width="88" height="14" rx="7"/>'],
["三","석 삼","셋, 3",3,"j","막대 세 개로 '셋'을 나타냈어요.","三寸","삼촌","아버지의 형제","숫자",'<rect class="f s" x="26" y="24" width="68" height="13" rx="6"/><rect class="f s" x="32" y="53" width="56" height="13" rx="6"/><rect class="f s" x="14" y="82" width="92" height="13" rx="6"/>'],
["四","넉 사","넷, 4",5,"j","아주 옛날에는 막대 네 개로 썼어요. 지금 모양은 나중에 바뀐 거예요.","四月","사월","한 해의 넷째 달","숫자",'<rect class="f s" x="22" y="22" width="12" height="76" rx="6"/><rect class="f s" x="44" y="22" width="12" height="76" rx="6"/><rect class="f s" x="66" y="22" width="12" height="76" rx="6"/><rect class="f s" x="88" y="22" width="12" height="76" rx="6"/>'],
["五","다섯 오","다섯, 5",4,"j","손가락 다섯 개를 떠올려 봐요. 위아래 사이를 엇갈려 그은 표시에서 왔어요.","五月","오월","한 해의 다섯째 달","숫자",'<path class="f s" d="M36 112V72Q36 60 48 60H76Q88 60 88 72V112"/><rect class="f s" x="40" y="26" width="11" height="40" rx="5.5"/><rect class="f s" x="54" y="18" width="11" height="46" rx="5.5"/><rect class="f s" x="68" y="22" width="11" height="42" rx="5.5"/><rect class="f s" x="82" y="34" width="10" height="32" rx="5"/><rect class="f s" x="14" y="64" width="10" height="30" rx="5" transform="rotate(-40 19 79)"/>'],
["六","여섯 륙","여섯, 6",4,"g","옛 글자는 지붕 있는 움집 모양이었는데, 소리를 빌려 '여섯'으로 썼어요.","六月","유월","한 해의 여섯째 달 (육월이 아니라 유월로 읽어요)","숫자",'<path class="f s" d="M16 60L60 20L104 60Z"/><rect class="f s" x="28" y="60" width="64" height="42"/><rect class="b" x="52" y="74" width="16" height="28"/>'],
["七","일곱 칠","일곱, 7",2,"j","가로로 놓인 것을 세로로 자르는 표시에서 왔어요.","七月","칠월","한 해의 일곱째 달","숫자",'<path class="s" d="M58 16V96Q58 104 66 104H96"/><path class="s" d="M20 52H100"/><path class="t" d="M90 30L104 18M84 24L96 14"/>'],
["八","여덟 팔","여덟, 8",2,"j","하나를 양쪽으로 나누는 모양이에요. 떡을 반으로 가르는 그림을 떠올려요.","八月","팔월","한 해의 여덟째 달","숫자",'<path class="f s" d="M54 28A34 34 0 0 0 54 96Z"/><path class="f s" d="M66 28A34 34 0 0 1 66 96Z"/><path class="t" d="M36 16L28 8M84 16L92 8"/>'],
["九","아홉 구","아홉, 9",2,"j","팔을 굽힌 모양에서 왔다고 해요. 한 자리 숫자의 끝, 아홉이에요.","九月","구월","한 해의 아홉째 달","숫자",'<path class="s" style="stroke-width:12" d="M32 104L38 46Q40 32 54 34L86 42"/><circle class="f s" cx="94" cy="44" r="10"/>'],
["十","열 십","열, 10",2,"j","막대에 매듭을 하나 지어 '열'을 나타냈어요.","十月","시월","한 해의 열째 달 (십월이 아니라 시월로 읽어요)","숫자",'<path class="s" d="M60 14V106"/><path class="s" d="M20 60H100"/><circle class="b" cx="60" cy="60" r="10"/>'],

["日","날 일","해, 날",4,"p","동그란 해를 그린 그림이에요. 가운데 점이 해의 빛이에요.","生日","생일","태어난 날","자연",'<g class="t"><path d="M60 8V20M60 100V112M8 60H20M100 60H112M23 23L32 32M88 88L97 97M23 97L32 88M88 32L97 23"/></g><circle class="f s" cx="60" cy="60" r="30"/><circle class="b" cx="60" cy="60" r="7"/>'],
["月","달 월","달",4,"p","밤하늘에 뜬 초승달을 그린 그림이에요.","月曜日","월요일","한 주의 첫날","자연",'<path class="f s" d="M74 16A44 44 0 1 0 74 104A34 34 0 1 1 74 16Z"/><circle class="b" cx="96" cy="30" r="3"/><circle class="b" cx="104" cy="50" r="2.5"/>'],
["火","불 화","불",4,"p","활활 타오르는 불꽃을 그린 그림이에요.","火山","화산","불을 뿜는 산","자연",'<path class="f s" d="M60 12C78 38 92 54 88 80C86 100 72 108 60 108C46 108 32 100 32 80C32 66 40 56 46 46C48 58 52 64 58 66C54 50 56 30 60 12Z"/><path class="b" d="M60 72C68 82 70 92 60 100C50 92 52 82 60 72Z"/><path class="t" d="M22 40L16 30M98 40L104 30"/>'],
["水","물 수","물",4,"p","흘러가는 물줄기와 물방울을 그린 그림이에요.","水曜日","수요일","한 주의 셋째 날","자연",'<path class="s" d="M60 12C48 34 72 54 60 76C52 94 64 102 60 110"/><path class="s" d="M32 36C26 50 40 58 32 74"/><path class="s" d="M88 36C82 50 96 58 88 74"/><circle class="f s" cx="30" cy="96" r="6"/><circle class="f s" cx="90" cy="96" r="6"/>'],
["木","나무 목","나무",4,"p","땅에 뿌리를 내리고 가지를 뻗은 나무 그림이에요.","木曜日","목요일","한 주의 넷째 날","자연",'<circle class="f" cx="60" cy="40" r="30"/><path class="s" d="M60 22V102M60 46L38 30M60 46L82 30M60 88L38 106M60 88L82 106"/>'],
["金","쇠 금/성 김","쇠, 금, 돈",8,"s","흙(土) 속에 반짝이는 광물이 묻혀 있는 모습이에요. 사람 성으로는 '김'으로 읽어요.","金曜日","금요일","한 주의 다섯째 날","자연",'<path class="f s" d="M12 98Q60 30 108 98Z"/><path class="b" d="M44 86L52 74L60 86Z"/><path class="b" d="M64 72L72 60L80 72Z"/><path class="b" d="M70 92L76 84L82 92Z"/><path class="t" d="M60 16V30M53 23H67M92 30V40M87 35H97"/>'],
["土","흙 토","흙, 땅",3,"p","땅 위에 흙을 둥글게 쌓아 올린 모습이에요.","土曜日","토요일","한 주의 여섯째 날","자연",'<path class="s" d="M12 100H108"/><path class="f s" d="M28 100Q60 40 92 100Z"/><path class="s" d="M60 60V40M60 46L70 38"/>'],
["山","메 산","산",3,"p","봉우리 세 개가 솟은 산을 그린 그림이에요.","登山","등산","산에 오름","자연",'<path class="f s" d="M8 100L32 46L46 70L60 22L74 70L88 46L112 100Z"/>'],

["人","사람 인","사람",2,"p","옆에서 본, 허리를 살짝 굽히고 서 있는 사람이에요.","外國人","외국인","다른 나라 사람","사람",'<circle class="f s" cx="62" cy="22" r="11"/><path class="s" d="M60 34L52 70M58 46L80 62M52 70L38 106M52 70L74 106"/>'],
["女","계집 녀","여자",3,"p","두 손을 모으고 다소곳이 앉은 여자의 모습이에요.","女王","여왕","여자 임금","사람",'<circle class="f s" cx="60" cy="22" r="11"/><path class="f s" d="M60 34Q44 62 58 80L38 104H82L66 80Q78 62 60 34Z"/><path class="t" d="M42 52L78 66M78 52L42 66"/>'],
["母","어미 모","어머니",5,"p","여자(女) 그림에 아기에게 젖을 주는 두 점을 더한 어머니 모습이에요.","父母","부모","아버지와 어머니","사람",'<circle class="f s" cx="60" cy="22" r="11"/><path class="f s" d="M60 34Q42 64 56 80L36 104H84L64 80Q78 64 60 34Z"/><circle class="b" cx="52" cy="58" r="5"/><circle class="b" cx="68" cy="58" r="5"/>'],
["父","아비 부","아버지",4,"p","손에 도끼나 막대를 들고 일하는 아버지 모습이에요.","父母","부모","아버지와 어머니","사람",'<path class="s" style="stroke-width:7" d="M48 82L88 20"/><path class="b" d="M80 12L102 22L90 38Z"/><path class="f s" d="M26 70Q22 98 48 100Q64 100 64 86L56 70Z"/>'],
["兄","형 형","형, 맏이",5,"h","입(口)을 크게 벌려 동생들에게 말하는 사람(儿), 곧 맏이 형이에요.","兄弟","형제","형과 아우","사람",'<circle class="f s" cx="56" cy="40" r="24"/><path class="t" d="M46 46Q56 54 66 46"/><circle class="b" cx="48" cy="34" r="3"/><circle class="b" cx="64" cy="34" r="3"/><path class="s" d="M48 64L38 106M64 64L80 98H96"/><path class="t" d="M88 22L100 14M90 36H104"/>'],
["弟","아우 제","아우, 동생",7,"p","막대에 끈을 차례차례 감은 모습이에요. 차례가 뒤인 사람, 아우예요.","兄弟","형제","형과 아우","사람",'<path class="s" d="M60 10V110M60 10L48 4"/><path class="s" style="stroke:var(--cobalt)" d="M38 32L82 42L38 54L82 64L38 76L82 86"/>'],
["王","임금 왕","임금, 왕",4,"p","옛날 임금의 힘을 나타내던 큰 도끼 모양이에요.","王子","왕자","임금의 아들","사람",'<path class="s" d="M60 12V62M38 32H82"/><path class="f s" d="M26 62H94L104 100Q60 112 16 100Z"/>'],
["民","백성 민","백성, 국민",5,"p","나라를 이루는 많은 사람들, 백성을 떠올려요. (기억 그림)","國民","국민","나라를 이루는 사람들","사람",'<circle class="f s" cx="34" cy="44" r="12"/><circle class="f s" cx="60" cy="34" r="12"/><circle class="f s" cx="86" cy="44" r="12"/><path class="f s" d="M16 86Q34 58 52 86ZM42 76Q60 48 78 76ZM68 86Q86 58 104 86Z"/><path class="s" d="M12 98H108"/>'],

["大","큰 대","크다",3,"p","사람이 팔다리를 활짝 벌리고 선 모습이에요. 크다는 뜻이에요.","大門","대문","집의 큰 문","크기·방향",'<circle class="f s" cx="60" cy="20" r="11"/><path class="s" d="M60 32V66M22 46H98M60 66L32 106M60 66L88 106"/>'],
["小","작을 소","작다",3,"p","작은 점(알갱이) 세 개를 그린 모양이에요.","大小","대소","크고 작음","크기·방향",'<circle class="b" cx="60" cy="34" r="10"/><circle class="b" cx="32" cy="74" r="10"/><circle class="b" cx="88" cy="74" r="10"/><path class="t" d="M60 54V100"/>'],
["中","가운데 중","가운데",4,"j","네모 한가운데를 깃대가 뚫고 지나가는 모양이에요.","中學校","중학교","초등학교 다음 학교","크기·방향",'<rect class="f s" x="30" y="46" width="60" height="32" rx="6"/><path class="s" d="M60 10V110"/><path class="b" d="M62 12L86 19L62 26Z"/>'],
["長","긴 장","길다, 어른",8,"p","머리카락이 길게 늘어진 할아버지가 지팡이를 짚은 모습이에요.","校長","교장","학교의 가장 높은 어른","크기·방향",'<circle class="f s" cx="50" cy="28" r="11"/><path class="t" d="M42 26Q28 52 34 78M46 20Q36 48 42 74"/><path class="s" d="M52 40L56 76L44 106M56 76L68 106M54 54L74 58M74 46V108"/>'],
["東","동녘 동","동쪽",8,"h","나무(木) 사이로 해(日)가 떠오르는 쪽, 동쪽이에요. (기억 그림)","東門","동문","동쪽 문","크기·방향",'<circle class="f s" cx="60" cy="58" r="28"/><path class="s" d="M60 12V108M60 34L36 20M60 34L84 20M60 88L36 106M60 88L84 106"/>'],
["西","서녘 서","서쪽",6,"g","새가 둥지에 앉은 그림이에요. 새가 둥지로 돌아오는 저녁, 해가 지는 서쪽이에요.","東西","동서","동쪽과 서쪽","크기·방향",'<path class="f s" d="M20 70Q60 114 100 70Z"/><path class="t" d="M30 80L44 88M90 80L76 88"/><ellipse class="b" cx="58" cy="56" rx="22" ry="13"/><circle class="b" cx="82" cy="44" r="9"/><path class="s" d="M90 44L100 46"/>'],
["南","남녘 남","남쪽",9,"g","옛날 악기(종) 모양을 빌려 '남쪽'이라는 뜻으로 썼어요.","南大門","남대문","서울 숭례문의 다른 이름","크기·방향",'<path class="s" d="M60 10V28"/><path class="f s" d="M32 100L42 28H78L88 100Z"/><path class="s" d="M24 100H96M50 58H70M60 58V84"/>'],
["北","북녘 북","북쪽",5,"h","두 사람이 서로 등을 돌리고 선 모습이에요. 해를 등진 쪽, 북쪽이에요.","南北","남북","남쪽과 북쪽","크기·방향",'<circle class="f s" cx="38" cy="26" r="10"/><path class="s" d="M42 38L46 72L34 104M46 72L54 104M44 50L22 62"/><circle class="f s" cx="82" cy="26" r="10"/><path class="s" d="M78 38L74 72L86 104M74 72L66 104M76 50L98 62"/>'],
["外","바깥 외","바깥",5,"h","저녁(夕)에 점(卜)을 치는 일은 보통 바깥에서 했대요.","外國","외국","다른 나라","크기·방향",'<path class="f s" d="M52 20A32 32 0 1 0 52 88A24 24 0 1 1 52 20Z"/><path class="s" d="M86 18V104M86 50L104 62"/>'],
["先","먼저 선","먼저, 앞",6,"h","사람(儿) 앞에 발자국(止)이 먼저 나아간 모습이에요.","先生","선생","가르치는 사람","크기·방향",'<ellipse class="b" cx="48" cy="30" rx="10" ry="14"/><circle class="b" cx="40" cy="12" r="3"/><circle class="b" cx="48" cy="10" r="3"/><circle class="b" cx="56" cy="12" r="3"/><circle class="f s" cx="72" cy="58" r="9"/><path class="s" d="M72 68V90L62 108M72 90L82 108M72 76L58 84"/>'],

["門","문 문","문",8,"p","양쪽으로 여닫는 두 짝 문을 그린 그림이에요.","校門","교문","학교의 문","생활·나라",'<path class="s" d="M16 106V18H104V106"/><rect class="f s" x="24" y="28" width="32" height="78"/><rect class="f s" x="64" y="28" width="32" height="78"/><circle class="b" cx="50" cy="68" r="4"/><circle class="b" cx="70" cy="68" r="4"/>'],
["室","집 실","방, 집",9,"s","집(宀) 안에 화살이 날아와 닿아(至) 머무는 곳, 방이에요.","敎室","교실","공부하는 방","생활·나라",'<path class="f s" d="M12 54L60 18L108 54Z"/><rect class="s" x="24" y="54" width="72" height="50"/><path class="s" style="stroke:var(--cobalt)" d="M60 36V88M50 78L60 90L70 78"/>'],
["校","학교 교","학교",10,"s","나무(木)와 사귈 교(交) 소리가 합쳐졌어요. 나무가 있는 배움터를 떠올려요.","學校","학교","배우는 곳","생활·나라",'<circle class="f" cx="28" cy="50" r="18"/><path class="s" d="M28 40V104"/><path class="f s" d="M50 52L78 32L106 52Z"/><rect class="s" x="54" y="52" width="48" height="52"/><rect class="b" x="72" y="80" width="12" height="24"/><path class="s" d="M78 32V14"/><path class="b" d="M80 14L94 19L80 24Z"/><path class="s" d="M8 104H112"/>'],
["敎","가르칠 교","가르치다",11,"h","회초리 든 손(攵)이 아이(子)에게 셈(爻)을 가르치는 모습이에요.","敎室","교실","공부하는 방","생활·나라",'<path class="t" style="stroke:var(--cobalt)" d="M20 14L36 30M36 14L20 30M40 14L56 30M56 14L40 30"/><circle class="f s" cx="38" cy="56" r="11"/><path class="s" d="M38 68V100M26 80H50M38 100L30 110"/><path class="s" d="M100 40L78 76"/><path class="f s" d="M84 74Q74 92 90 98Q102 98 100 86Z"/>'],
["學","배울 학","배우다",16,"h","두 손으로 셈(爻)을 잡고 지붕 아래 아이(子)가 배우는 모습이에요.","學生","학생","배우는 사람","생활·나라",'<path class="t" style="stroke:var(--cobalt)" d="M44 10L58 24M58 10L44 24M62 10L76 24M76 10L62 24"/><path class="f s" d="M22 22Q16 34 30 38M98 22Q104 34 90 38"/><path class="s" d="M18 52L60 38L102 52"/><circle class="f s" cx="60" cy="68" r="10"/><path class="s" d="M60 78V104M46 88H74M60 104L52 112"/>'],
["軍","군사 군","군사, 군대",9,"h","수레(車)를 덮어(冖) 빙 둘러싼 군사들이에요.","國軍","국군","나라의 군대","생활·나라",'<path class="f s" d="M18 66Q60 18 102 66Z"/><rect class="s" x="22" y="66" width="76" height="16"/><circle class="f s" cx="38" cy="92" r="13"/><circle class="f s" cx="82" cy="92" r="13"/><circle class="b" cx="38" cy="92" r="4"/><circle class="b" cx="82" cy="92" r="4"/>'],
["國","나라 국","나라",11,"h","창(戈)을 들고 지키는 땅(口)을 울타리(囗)가 둘러싼 나라예요.","國民","국민","나라를 이루는 사람들","생활·나라",'<rect class="s" x="12" y="12" width="96" height="96" rx="8"/><rect class="f s" x="28" y="62" width="30" height="28"/><path class="s" d="M48 96L88 28"/><path class="b" d="M84 20L98 22L90 36Z"/><path class="t" d="M66 52L80 62"/>'],
["韓","한국 한","한국, 우리나라",17,"s","해가 돋는 모양(倝)에 '위' 소리가 합쳐진 글자로, 우리나라 이름에 써요.","韓國","한국","우리나라","생활·나라",'<path class="f s" d="M28 78A32 32 0 0 1 92 78Z"/><g class="t"><path d="M60 22V34M28 36L36 44M92 36L84 44M14 64H24M96 64H106"/></g><path class="s" d="M10 78H110"/><path class="f s" d="M10 96Q34 84 60 96Q86 108 110 96V110H10Z"/>'],
["年","해 년","해, 나이",6,"h","사람이 잘 익은 벼를 지고 가는 모습이에요. 벼를 거두면 한 해가 지나요.","學年","학년","배우는 해의 단계","생활·나라",'<path class="s" d="M28 56Q56 26 96 18"/><g class="b"><ellipse cx="60" cy="34" rx="5" ry="8" transform="rotate(-30 60 34)"/><ellipse cx="74" cy="27" rx="5" ry="8" transform="rotate(-30 74 27)"/><ellipse cx="88" cy="21" rx="5" ry="8" transform="rotate(-30 88 21)"/></g><circle class="f s" cx="46" cy="62" r="9"/><path class="s" d="M46 72V94L36 110M46 94L56 110M46 78L36 56"/>'],
["萬","일만 만","만, 아주 많다",13,"g","알을 아주 많이 낳는 전갈 그림이에요. 그래서 '아주 많다, 만'이 되었어요.","萬歲","만세","기쁠 때 외치는 말, 오래 살라는 뜻","생활·나라",'<ellipse class="f s" cx="60" cy="62" rx="16" ry="24"/><path class="s" d="M60 86Q60 108 80 104Q96 98 90 82"/><path class="b" d="M86 78L96 84L88 90Z"/><path class="s" d="M48 46Q30 40 26 24M72 46Q90 40 94 24"/><circle class="f s" cx="24" cy="20" r="6"/><circle class="f s" cx="96" cy="20" r="6"/><path class="t" d="M44 56L28 52M44 66L28 68M76 56L92 52M76 66L92 68"/>'],
["生","날 생","나다, 살다",5,"p","땅 위로 새싹이 돋아나는 모습이에요.","生日","생일","태어난 날","생활·나라",'<path class="s" d="M14 100H106M60 100V38"/><path class="f s" d="M60 66Q36 62 30 42Q52 40 60 62Z"/><path class="f s" d="M60 52Q84 46 90 28Q66 28 60 48Z"/>'],
["白","흰 백","희다, 밝다",5,"p","햇빛이 하얗게 비치는 모습을 떠올려요. (기억 그림)","白紙","백지","아무것도 쓰지 않은 흰 종이","생활·나라",'<g class="t"><path d="M60 10V24M28 22L38 32M92 22L82 32M14 54H26M94 54H106"/></g><circle class="w s" cx="60" cy="64" r="28"/><circle class="f" cx="60" cy="64" r="12"/>'],
["靑","푸를 청","푸르다",8,"s","새싹(生)과 맑은 물감(丹)이 합쳐져 맑고 푸른 빛을 나타내요.","靑年","청년","젊은 사람","생활·나라",'<path class="s" d="M60 64V28"/><path class="f s" d="M60 46Q42 42 38 26Q54 26 60 42Z"/><path class="f s" d="M60 40Q78 34 82 18Q66 20 60 36Z"/><rect class="s" x="32" y="64" width="56" height="42" rx="4"/><rect class="b" x="40" y="74" width="40" height="24" rx="3"/>'],
["寸","마디 촌","마디, 치",3,"j","손목에서 맥을 짚는 곳까지의 짧은 길이, 한 마디예요.","三寸","삼촌","아버지의 형제","생활·나라",'<rect class="f s" x="10" y="44" width="62" height="26" rx="10"/><path class="f s" d="M70 40Q100 36 108 56Q100 76 70 74Z"/><circle class="b" cx="54" cy="94" r="7"/><path class="t" d="M54 86V72"/>']
];
const groups=["숫자","자연","사람","크기·방향","생활·나라"];
// 표시 저장: localStorage "hanja.marks.v1" = { "山": "know", "火": "notyet" }
const KEY="hanja.marks.v1";
const CLS={know:"k",notyet:"n"}; // 표시 → 화면 모양(css 클래스)
let marks={};try{marks=JSON.parse(localStorage.getItem(KEY))||{}}catch(e){}
let cur=0,filter="all",flipped=false;
const $=id=>document.getElementById(id);
const svg=(s,cls)=>`<svg class="pg" viewBox="0 0 120 120" aria-hidden="true">${s}</svg>`;
function save(){try{localStorage.setItem(KEY,JSON.stringify(marks))}catch(e){}}
function draw(){
 const d=D[cur],[c,hun,mean,strokes,type,story,ew,er,em]=d,m=marks[c];
 const tag=m?`<span class="mark-on ${CLS[m]}">${m==="know"?"알아요":"아직이에요"}</span>`:"";
 $("front").innerHTML=`${tag}<div class="pic">${svg(d[10])}</div><div class="big">${c}</div><div class="hint">눌러서 뒤집어 보세요</div>`;
 $("back").innerHTML=`${tag}<div class="row"><div class="mid">${c}</div><div class="hun">${hun}</div></div><p class="mean">뜻: ${mean}</p>
 <div class="facts"><div><span>획수</span><b>${strokes}획</b></div><div><span>만든 방법</span><b>${T[type]}</b></div></div>
 <div class="story"><b>그림 이야기</b> ${story}</div>
 <div class="ex"><span class="w">${ew}</span><span class="r">${er}</span><p>${em}</p></div>`;
 $("card").classList.toggle("flip",flipped);
 $("card").setAttribute("aria-label",`${c} 카드, ${flipped?"뒷면: "+hun:"앞면"}. 눌러서 뒤집기`);
 $("count").textContent=`${cur+1} / ${D.length}`;
 $("mKnow").setAttribute("aria-pressed",m==="know");$("mNot").setAttribute("aria-pressed",m==="notyet");
 const k=Object.values(marks).filter(v=>v==="know").length;
 $("kn").textContent=k;$("bar").style.width=k/D.length*100+"%";
 grid();
}
function grid(){
 const pass=d=>filter==="all"||(filter==="none"?!marks[d[0]]:marks[d[0]]===filter);
 const html=groups.map(g=>{
  const items=D.map((d,i)=>[d,i]).filter(([d])=>d[9]===g&&pass(d));
  if(!items.length)return"";
  return `<div class="group"><h3>${g}</h3><div class="grid">${items.map(([d,i])=>`<button class="tile ${CLS[marks[d[0]]]||""} ${i===cur?"cur":""}" data-i="${i}" aria-label="${d[0]} ${d[1]}${marks[d[0]]==="know"?", 알아요":marks[d[0]]==="notyet"?", 아직이에요":""}">${svg(d[10])}<span class="c">${d[0]}</span><span class="h">${d[1]}</span></button>`).join("")}</div></div>`;
 }).join("");
 $("groups").innerHTML=html||`<p class="empty">여기에 해당하는 카드가 아직 없어요.</p>`;
}
function go(n){cur=(n+D.length)%D.length;flipped=false;draw()}
function mark(v){const c=D[cur][0];marks[c]=marks[c]===v?undefined:v;if(!marks[c])delete marks[c];save();draw()}
$("card").addEventListener("click",()=>{flipped=!flipped;draw()});
$("card").addEventListener("keydown",e=>{if(e.key===" "||e.key==="Enter"){e.preventDefault();flipped=!flipped;draw()}});
$("prev").addEventListener("click",()=>go(cur-1));
$("next").addEventListener("click",()=>go(cur+1));
$("mKnow").addEventListener("click",()=>mark("know"));
$("mNot").addEventListener("click",()=>mark("notyet"));
document.querySelectorAll(".ft").forEach(b=>b.addEventListener("click",()=>{filter=b.dataset.f;document.querySelectorAll(".ft").forEach(x=>x.setAttribute("aria-pressed",x===b));grid()}));
$("groups").addEventListener("click",e=>{const t=e.target.closest(".tile");if(t){go(+t.dataset.i);if(innerWidth<900)$("card").scrollIntoView({behavior:"smooth",block:"start"})}});
document.addEventListener("keydown",e=>{const t=e.target.closest?e.target:null;if(t&&t.closest("input,textarea"))return;if(e.key==="ArrowLeft")go(cur-1);if(e.key==="ArrowRight")go(cur+1);
 // 스페이스: 버튼 위가 아니면 카드 뒤집기 (카드 위에서는 카드 자체가 처리)
 if(e.key===" "&&!(t&&t.closest("button,.card"))){e.preventDefault();flipped=!flipped;draw()}});
let sx=null;
$("card").addEventListener("touchstart",e=>{sx=e.touches[0].clientX},{passive:true});
$("card").addEventListener("touchend",e=>{if(sx===null)return;const dx=e.changedTouches[0].clientX-sx;sx=null;if(Math.abs(dx)>60){e.preventDefault();go(dx<0?cur+1:cur-1)}});
draw();
}
