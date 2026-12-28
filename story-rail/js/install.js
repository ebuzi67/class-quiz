// 이야기 기찻길: 앱으로 설치하기. 브라우저가 설치 창을 띄워 주면 바로 띄우고, 아니면 누를 곳을 알려 줘요. (팡팡 배구단 것을 옮겨 왔어요)
(function () {
  "use strict";
  const n = navigator, ua = n.userAgent || ""; let isApp = false, prompt = null, done = false; try { isApp = matchMedia("(display-mode: standalone)").matches || n.standalone === true; } catch (e) { /* 없음 */ }
  const web = () => location.protocol.startsWith("http") && !!document.querySelector("link[rel=manifest]"), ios = /iPad|iPhone|iPod/.test(ua) || (n.platform === "MacIntel" && n.maxTouchPoints > 1);
  addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); prompt = e; }); addEventListener("appinstalled", () => { prompt = null; done = true; UI.toast("설치됐어요! 홈 화면에서 열어 보세요."); document.querySelectorAll(".install").forEach((b) => b.remove()); });
  const help = () => (ios ? ["사파리에서 공유 단추를 눌러요.", "‘홈 화면에 추가’를 눌러요.", "오른쪽 위 ‘추가’를 누르면 끝나요."] : /Android/.test(ua) ? ["크롬 오른쪽 위 점 세 개를 눌러요.", "‘앱 설치’나 ‘홈 화면에 추가’를 눌러요."] : ["크롬이나 엣지로 이 화면을 열어요.", "주소창 오른쪽 끝의 설치 그림을 눌러요."]);
  function press() { if (prompt) { const p = prompt; prompt = null; try { p.prompt(); return; } catch (e) { /* 아래 안내로 */ } } UI.sheet("앱으로 설치하기", [UI.h("ol.how", help().map((t) => UI.h("li", t))), UI.h("p.hint", "안 보이면 이미 설치돼 있을 수 있어요.")], { cls: "small" }); }
  window.Install = { button: () => (web() && !isApp && !done ? UI.btn("text.install", "앱으로 설치하기", press) : null) };
})();
