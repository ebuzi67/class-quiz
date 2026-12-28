// 비공개 시험판에만 들어가는 것(build_try.py --page): 자란 기찻길 구경하기, 시험판에서 안 되는 단추 알려 주기. 진짜 앱에는 들어가지 않아요.
(function () {
  "use strict";
  const DAY = 864e5, BOOKS = [
    ["민들레 우체국", "calm", "letter", "편지가 바람을 타고 가는 장면이 좋았다.", "나도 편지를 쓰고 싶어졌다."], ["바다 밑 도서관", "funny", "whale", "고래가 책을 빌리러 와서 웃겼다.", "고래도 책을 좋아하는 것 같아서"], ["할머니의 빵집", "warm", "bread", "비 오는 날 빵을 나눠 주는 장면이 기억난다.", "우리 할머니가 생각나서"], ["구름을 타는 법", "dream", "balloon", "구름 위에서 낮잠 자는 장면.", "나도 해 보고 싶어서"], ["혼자 남은 우산", "tears", "umbrella", "우산이 주인을 기다리는 게 슬펐다.", "그래도 끝에 만나서 다행이다."],
    ["공룡 발자국의 비밀", "fun", "dino", "발자국으로 걸은 빠르기를 알 수 있다는 것.", "과학자가 탐정 같아서"], ["숲속 음악회", "calm", "bird", "새가 처음 노래하는 장면.", "떨리는 마음을 알 것 같아서", "간질간질했어요"], ["느림보 거북의 하루", "meh", "turtle", "나한테는 조금 심심했다.", "그래도 그림은 예뻤다."]];
  function sample() {
    const k = "tryrail1", now = Date.now(), c = { ["kids/" + k]: { nick: "구경이", band: 2, who: "nabi", at: now - 40 * DAY } };
    BOOKS.forEach(([title, feel, thing, text, text2, mood], i) => { const id = "trybook" + i, at = now - (36 - i * 4) * DAY; c[`books/${k}/${id}`] = { title, kind: i === 5 ? "fact" : "story", feel, thing, q: window.Words.ASK[2][i === 5 ? "fact" : "story"][0].id, text, text2, at, done: at + 1000, ...(mood ? { mood } : {}) }; if (i < 6) c[`stamps/${k}/${id}`] = { at: at + DAY, mark: ["heart", "star", "smile"][i % 3], word: window.Words.PRAISE[i % window.Words.PRAISE.length], ask: "" }; });
    c[`stations/${k}/1`] = { name: "솜사탕역", word: "고래가 나와서 재미있어!", pick: "trybook1", at: now - 18 * DAY }; Store.set(c); Store.pick(k); Screens.rail();
  }
  const start = Screens.start; Screens.start = function () { start(); const go = document.querySelector(".tgo"); if (go && !Store.kid("tryrail1")) go.append(UI.btn("text", "자란 기찻길 구경하기", sample)); };
  addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("button"), t = b ? b.textContent.trim() : ""; if (/인쇄(하기)?$|^파일로 내려받기$/.test(t)) { e.stopPropagation(); e.preventDefault(); UI.toast("인쇄와 파일 내려받기는 공개한 앱에서 할 수 있어요."); } }, true);
})();
