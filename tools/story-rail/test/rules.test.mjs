// 이야기 기찻길 보안 규칙 시험 (Firebase 에뮬레이터). 실행은 tools/story-rail/test/run.sh
import { readFileSync } from "node:fs";
import { initializeTestEnvironment, assertSucceeds, assertFails } from "@firebase/rules-unit-testing";
import { ref, get, set, update, remove, query, orderByKey, limitToFirst } from "firebase/database";
const env = await initializeTestEnvironment({ projectId: "demo-story-rail", database: { rules: readFileSync(process.env.RULES, "utf8"), host: "127.0.0.1", port: 9000 } });
let pass = 0, fail = 0; const t = async (n, f) => { try { await f(); pass++; console.log("OK  ", n); } catch (e) { fail++; console.log("FAIL", n, "\n     ", String(e.message).split("\n")[0]); } };
await env.clearDatabase();
// 콘솔에서 보호자가 적어 두는 허락 목록
await env.withSecurityRulesDisabled(async (c) => { await set(ref(c.database(), "access"), { ours: "home", ours2: "home", next: "nextdoor" }); });
const as = (u) => env.authenticatedContext(u).database(), O = as("ours"), O2 = as("ours2"), X = as("next"), S = as("stranger"), Z = env.unauthenticatedContext().database();
const H = "homes/home", at = Date.now(), kid = "kidaaa1", id = "bookaaa1", book = { title: "강아지똥", kind: "story", feel: "warm", thing: "umbrella", q: "like", text: "나는 민들레가 좋았어요.", at, done: at };
const all = { kids: { [kid]: { nick: "별빛", band: 2, who: "hana", at } }, books: { [kid]: { [id]: book } } };
await t("우리 집 아이디로 아이와 책을 적어요", () => assertSucceeds(update(ref(O, H), all)));
await t("우리 집의 다른 아이디도 같은 기록을 읽어요", async () => { const s = await assertSucceeds(get(ref(O2, H))); if (s.val().books[kid][id].title !== "강아지똥") throw new Error("다른 기록"); });
await t("보호자 도장, 역, 그림, 엽서, 설정을 적어요", async () => {
  await assertSucceeds(set(ref(O2, `${H}/stamps/${kid}/${id}`), { at, mark: "heart", word: "잘 읽었어!", ask: "" }));
  await assertSucceeds(set(ref(O, `${H}/stations/${kid}/1`), { name: "민들레역", pick: id, word: "꼭 읽어 봐", at }));
  await assertSucceeds(set(ref(O, `${H}/draws/${kid}/${id}`), "1:0a0b0c;2:1f2f"));
  await assertSucceeds(set(ref(O, `${H}/books/${kid}/bookaaa2`), { title: "두꺼운 책", kind: "story", at, cards: { 1: { text: "이제 시작", page: 30, at } } }));
  await assertSucceeds(set(ref(O, `${H}/guard`), { pin: "a".repeat(64), salt: "0011223344556677", auto: false, ok: at }));
});
await t("새 마음과 직접 쓴 마음을 적고 고치고 지워요. 옛 마음(sad)도 그대로", async () => {
  for (const feel of ["moved", "full", "tears", "funny", "thanks", "curious", "wow", "brave", "scary", "upset", "sad"]) await assertSucceeds(set(ref(O, `${H}/books/${kid}/bookaaa3`), { ...book, feel }));
  await assertSucceeds(set(ref(O, `${H}/books/${kid}/bookaaa3`), { ...book, feel: "dream", mood: "간질간질했어요" })); await assertSucceeds(update(ref(O, H), { [`books/${kid}/bookaaa3/feel`]: "tears", [`books/${kid}/bookaaa3/mood`]: null })); await assertSucceeds(set(ref(O, `${H}/books/${kid}/bookaaa3/mood`), "먹먹했어요"));
});
console.log("── 남이 들여다보려는 시도");
for (const [n, D] of [["로그인 안 한 사람", Z], ["가입만 한 낯선 사람", S], ["허락받은 이웃집", X]]) {
  await t(`${n}: 우리 집 전체 읽기`, () => assertFails(get(ref(D, H))));
  await t(`${n}: 책 한 권만 콕 집어 읽기`, () => assertFails(get(ref(D, `${H}/books/${kid}/${id}`))));
  await t(`${n}: 글자만, 그림만, 별명만 읽기`, async () => { for (const p of [`books/${kid}/${id}/text`, `draws/${kid}/${id}`, `kids/${kid}/nick`, "guard/pin"]) await assertFails(get(ref(D, `${H}/${p}`))); });
  await t(`${n}: 집 목록과 맨 위 훑어보기`, async () => { for (const p of ["/", "homes", "access"]) await assertFails(get(ref(D, p))); await assertFails(get(query(ref(D, "homes"), orderByKey(), limitToFirst(1)))); });
  await t(`${n}: 우리 집에 쓰기, 고치기, 지우기`, async () => { await assertFails(set(ref(D, `${H}/books/${kid}/${id}/text`), "바꿈")); await assertFails(update(ref(D, H), all)); await assertFails(remove(ref(D, H))); await assertFails(set(ref(D, `${H}/stamps/${kid}/${id}`), { at })); });
  await t(`${n}: 스스로 허락 목록에 넣기`, async () => { await assertFails(set(ref(D, "access/stranger"), "home")); await assertFails(set(ref(D, "access/next"), "home")); await assertFails(update(ref(D), { "access/stranger": "home", [`${H}/guard/auto`]: true })); });
}
await t("낯선 사람: 새 집을 만들어 저장 공간 쓰기", () => assertFails(update(ref(S, "homes/stranger"), all)));
await t("우리 집 아이디로도 이웃집은 못 읽고 못 써요", async () => { await assertFails(get(ref(O, "homes/nextdoor"))); await assertFails(update(ref(O, "homes/nextdoor"), all)); });
await t("우리 집 아이디로도 허락 목록은 못 바꿔요", async () => { await assertFails(set(ref(O, "access/stranger"), "home")); await assertFails(set(ref(O, "access/ours"), "nextdoor")); await assertFails(remove(ref(O, "access/next"))); });
await t("허락 목록에서는 자기 줄만 읽어요", async () => { await assertSucceeds(get(ref(O, "access/ours"))); await assertFails(get(ref(O, "access/next"))); await assertSucceeds(get(ref(S, "access/stranger"))); });
console.log("── 이상한 값 막기");
const bad = (n, p, v) => t(n, () => assertFails(set(ref(O, `${H}/${p}`), v)));
await bad("모르는 칸(실제 이름)", `kids/${kid}/realname`, "홍길동"); await bad("모르는 묶음", "photos/a", "x"); await bad("별명 9글자", `kids/${kid}/nick`, "아홉글자별명이에요"); await bad("별명에 긴 숫자", `kids/${kid}/nick`, "0101234");
await bad("너무 긴 글", `books/${kid}/${id}/text`, "가".repeat(801)); await bad("너무 긴 제목", `books/${kid}/${id}/title`, "가".repeat(61)); await bad("제목 없는 책", `books/${kid}/bookaaa9`, { kind: "story", at });
await bad("너무 큰 그림", `draws/${kid}/${id}`, "a".repeat(60001)); await bad("그림 칸에 웹 코드", `draws/${kid}/${id}`, "<img src=x>"); await bad("엽서 네 장째", `books/${kid}/${id}/cards/4`, { text: "넷", at }); await bad("숫자 네 자리를 그대로 저장", "guard/pin", "1234");
await bad("너무 긴 마음", `books/${kid}/${id}/mood`, "가".repeat(21)); await bad("빈 마음", `books/${kid}/${id}/mood`, ""); await bad("글자가 아닌 마음", `books/${kid}/${id}/mood`, { a: 1 });
await bad("없는 학년", `kids/${kid}/band`, 4); await bad("이상한 날짜", `books/${kid}/${id}/at`, 5);
await t("모두 지우기: 집 전체가 사라져요", async () => { await assertSucceeds(remove(ref(O, H))); const s = await get(ref(O, H)); if (s.exists()) throw new Error("남음"); });
console.log(`\n통과 ${pass}, 실패 ${fail}`); await env.cleanup(); process.exit(fail ? 1 : 0);
