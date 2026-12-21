// Firebase 프로그램(compat)과 QR 만들기 프로그램을 class-remote/vendor/로 복사해요.
// 인터넷(gstatic.com)에 기대지 않고 앱 폴더에서 바로 불러오려고요.
// 실행: npm install 후 npm run vendor
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const out = new URL('../../class-remote/vendor/', import.meta.url);
mkdirSync(out, { recursive: true });
const files = [
  ['firebase/firebase-app-compat.js', 'firebase-app-compat.js'],
  ['firebase/firebase-auth-compat.js', 'firebase-auth-compat.js'],
  ['firebase/firebase-database-compat.js', 'firebase-database-compat.js'],
  ['qrcode-generator/qrcode.js', 'qrcode.js'],
];
for (const [from, to] of files) {
  const src = readFileSync(new URL('node_modules/' + from, import.meta.url), 'utf8')
    .replace(/\n\/\/# sourceMappingURL=.*$/m, '\n');
  writeFileSync(new URL(to, out), src);
  console.log('복사:', to, Math.round(src.length / 1024) + 'KB');
}
