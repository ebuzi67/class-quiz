// 포토존 사진: 3D 화면을 찍어서 크리스마스 액자에 넣고, 기기에 저장할 수 있게 보여 줘요.
// 사진은 서버로 보내지 않고 이 기기 안에서만 만들어요.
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
  x.font = "400 30px 'Gaegu', 'Pretendard', sans-serif";
  x.fillStyle = '#6B5E52';
  const who = [className, name].filter(Boolean).join(' · ');
  x.fillText(`${who ? who + ' · ' : ''}${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 메리 크리스마스!`, W / 2, by + 116);
  return c.toDataURL('image/jpeg', 0.9);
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

  async show(shotUrl, info) {
    let url;
    try { url = await framePhoto(shotUrl, info); } catch (e) { console.error(e); url = shotUrl; }
    // 파일 이름은 영어·숫자로 (한글 이름은 기기에 따라 "download"로 바뀌거나 깨져요)
    const d = new Date(), z = (n) => String(n).padStart(2, '0');
    const file = `snowflake-village-${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}.jpg`;
    const save = async () => {
      sfx.click();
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
      h('p.photo-tip', {}, '사진을 꾹 눌러도 저장할 수 있어요'),
      h('div.photo-btns', {},
        h('button.ghost', { onclick: () => this.sheet.close() }, '다시 찍기'),
        h('button.cta', { onclick: save }, '💾 사진 저장하기')));
    this.sheet.open();
  }
}
