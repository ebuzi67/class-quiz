// 포토존 사진: 3D 화면을 찍어서 크리스마스 액자에 넣고, 기기에 저장할 수 있게 보여 줘요.
// "사진 저장하기"를 누르면 작게 줄인 사진이 학급 갤러리(선생님 화면에서 모아 봄)에도 올라가요.
import { h } from './dom.js';
import { Sheet, sheetHead } from './sheet.js';
import { sfx } from '../sound/sfx.js';

const FRAME_TITLE = '우리 반 눈꽃마을';

function loadImage(src) {
  return new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = src; });
}

/** 찍은 화면(dataURL)을 액자 사진으로 만들어요 → JPEG dataURL */
export async function framePhoto(shotUrl, { name = '', className = '' } = {}) {
  const shot = await loadImage(shotUrl);
  // 가운데를 4:3으로 잘라요
  const ratio = 4 / 3;
  let sw = shot.width, sh = shot.height;
  if (sw / sh > ratio) sw = sh * ratio; else sh = sw / ratio;
  const sx = (shot.width - sw) / 2, sy = (shot.height - sh) / 2;
  const W = 1200, IW = W - 80, IH = Math.round(IW / ratio), H = 40 + IH + 150;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d');
  // 크림색 액자 + 빨강·초록 테두리
  x.fillStyle = '#FBF5E8'; x.fillRect(0, 0, W, H);
  x.strokeStyle = '#C9302C'; x.lineWidth = 10; x.strokeRect(5, 5, W - 10, H - 10);
  x.strokeStyle = '#2E6B45'; x.lineWidth = 4; x.strokeRect(16, 16, W - 32, H - 32);
  x.drawImage(shot, sx, sy, sw, sh, 40, 40, IW, IH);
  // 눈송이 점 장식
  x.fillStyle = 'rgba(255,255,255,.9)';
  for (let i = 0; i < 26; i++) {
    const px = 40 + ((i * 397) % IW), py = 40 + ((i * 211) % Math.round(IH * 0.35));
    x.beginPath(); x.arc(px, py, 2 + (i % 3), 0, Math.PI * 2); x.fill();
  }
  // 아래 글자
  await document.fonts?.ready;
  const by = 40 + IH;
  x.textAlign = 'center';
  x.fillStyle = '#2A2420';
  x.font = "700 46px 'Gowun Batang', serif";
  x.fillText(`🎄 ${FRAME_TITLE} 🎄`, W / 2, by + 68);
  const d = new Date();
  x.font = "400 30px 'Gaegu', 'XmasVillageSans', sans-serif";
  x.fillStyle = '#6B5E52';
  const who = [className, name].filter(Boolean).join(' · ');
  x.fillText(`${who ? who + ' · ' : ''}${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 메리 크리스마스!`, W / 2, by + 116);
  return c.toDataURL('image/jpeg', 0.9);
}

/** 갤러리에 올릴 작은 사진(가로 800px JPEG) */
export async function smallPhoto(url, w = 800, q = 0.72) {
  const im = await loadImage(url);
  const k = Math.min(1, w / im.width);
  const c = document.createElement('canvas');
  c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
  c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', q);
}

export class PhotoPanel {
  constructor() {
    this.sheet = new Sheet({ className: 'photo-sheet' });
    this.flash = h('div.photo-flash');
    document.body.append(this.flash);
  }

  /** 찰칵! 하얀 빛 */
  blink() {
    sfx.shutter();
    this.flash.classList.remove('on');
    void this.flash.offsetWidth;
    this.flash.classList.add('on');
  }

  /** info.upload(작은 사진 dataURL): 학급 갤러리에 올리는 함수(없으면 기기에만 저장) */
  async show(shotUrl, info) {
    let url;
    try { url = await framePhoto(shotUrl, info); } catch (e) { console.error(e); url = shotUrl; }
    // 파일 이름은 영어·숫자로 (한글 이름은 기기에 따라 "download"로 바뀌거나 깨져요)
    const d = new Date(), z = (n) => String(n).padStart(2, '0');
    const file = `snowflake-village-${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}.jpg`;
    // 학급 갤러리에 한 번만 올려요(저장하기를 여러 번 눌러도)
    let sent = null;
    const status = h('p.photo-tip', {}, info.upload ? '사진을 저장하면 학급 갤러리에도 올라가요' : '사진을 꾹 눌러도 저장할 수 있어요');
    const upload = () => {
      if (!info.upload || sent) return;
      status.textContent = '학급 갤러리에 올리는 중…';
      sent = smallPhoto(url).then((s) => info.upload(s)).then(
        () => { status.textContent = '✅ 학급 갤러리에 올렸어요!'; status.classList.add('ok'); },
        (e) => { console.warn('갤러리 올리기 실패', e); sent = null; status.textContent = '갤러리에 올리지 못했어요. 저장하기를 한 번 더 눌러 주세요.'; });
    };
    const save = async () => {
      sfx.click();
      upload();
      // 태블릿은 공유 창(사진 앱에 저장)을, 노트북은 내려받기를 써요
      let blob = null;
      try {
        blob = await (await fetch(url)).blob();
        const f = new File([blob], file, { type: 'image/jpeg' });
        if (navigator.canShare?.({ files: [f] }) && /Android|iPhone|iPad|Macintosh/.test(navigator.userAgent) && 'ontouchend' in document) {
          await navigator.share({ files: [f], title: FRAME_TITLE });
          return;
        }
      } catch (e) { if (e?.name === 'AbortError') return; }
      // 긴 data 주소 대신 파일 주소(blob)로 내려받아야 이름이 붙고 큰 사진도 잘 받아져요
      const href = blob ? URL.createObjectURL(blob) : url;
      const a = h('a', { href, download: file });
      document.body.append(a);
      a.click();
      a.remove();
      if (blob) setTimeout(() => URL.revokeObjectURL(href), 10000);
    };
    this.sheet.set(
      ...sheetHead('Photo Zone', '찰칵! 사진이 나왔어요', '친구들을 포토존에 불러 모아 다시 찍을 수도 있어요.'),
      h('img.photo-print', { src: url, alt: '눈꽃마을에서 찍은 사진' }),
      status,
      h('div.photo-btns', {},
        h('button.ghost', { onclick: () => this.sheet.close() }, '다시 찍기'),
        h('button.cta', { onclick: save }, '💾 사진 저장하기')));
    this.sheet.open();
  }
}
