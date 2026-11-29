// 빌드 결과(dist/)를 GitHub Pages에 올라가는 폴더(저장소의 xmas/)로 복사해요.
// xmas/docs/(레퍼런스 이미지·계획)는 지우지 않고 그대로 둬요.
// 실행: npm run publish-site
import { cpSync, existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const dist = resolve(here, '../dist');
const out = resolve(here, '../../../xmas');
const KEEP = new Set(['docs']);

if (!existsSync(resolve(dist, 'index.html'))) {
  console.error('dist/가 없어요. 먼저 npm run build를 실행해 주세요.');
  process.exit(1);
}
if (!existsSync(resolve(here, '../../../CLAUDE.md'))) {
  console.error('class-quiz 저장소 안이 아니에요. dist/ 폴더를 그대로 웹 호스팅에 올리면 돼요.');
  process.exit(1);
}
// GitHub에서 직접 채운 firebase-config.js는 덮어쓰지 않아요
const cfgPath = resolve(out, 'firebase-config.js');
const filledCfg = existsSync(cfgPath) && /apiKey:\s*"[^"]+"/.test(readFileSync(cfgPath, 'utf8')) ? readFileSync(cfgPath, 'utf8') : null;
if (existsSync(out)) for (const f of readdirSync(out)) if (!KEEP.has(f)) rmSync(resolve(out, f), { recursive: true, force: true });
cpSync(dist, out, { recursive: true });
if (filledCfg) { writeFileSync(cfgPath, filledCfg); console.log('채워 둔 firebase-config.js는 그대로 뒀어요.'); }
// 선생님이 Firebase 콘솔에 붙여 넣을 보안 규칙도 같이 둬요
cpSync(resolve(here, '../database.rules.json'), resolve(out, 'database.rules.json'));
console.log('복사 완료:', out);
