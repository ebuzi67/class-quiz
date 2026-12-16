// 녹화하며 상영: 이 탭 화면과 소리를 녹화해서 영상 파일로 내려받아요.
// 크롬·엣지(노트북·전자칠판)에서만 돼요. 아이패드 등은 단추가 나오지 않아요.
//
// 안전하게 녹화하려고 지키는 것
// - 코덱: 소프트웨어로 만드는 WebM(VP8·VP9)만 써요. H.264(mp4)는 윈도우에서 컴퓨터의 하드웨어 인코더를 쓰다가
//   화면이 크면(1080p 이상, 배율 125~150%) 페이지가 통째로 죽는 일이 있어서(STATUS_BREAKPOINT) 쓰지 않아요.
// - 크기: 1280x720·30프레임을 넘지 않게 줄여서 녹화해요. 한 번 멈춘 적이 있으면 854x480·24프레임으로 더 낮춰요.
// - 메모리: 녹화 조각을 메모리에 쌓지 않고 브라우저 안 임시 파일(OPFS)에 바로바로 써요. 안 되면 메모리에 모아요.
// - 녹화 중 문제가 생기면 녹화만 멈추고 상영은 계속해요.
// - 녹화하다 페이지가 죽으면 다음에 열 때 알아채서, 더 낮은 단계로 녹화하거나 단추 대신 화면 녹화 방법을 알려 줘요.

const FLAG_KEY = 'seasons-theater.recording'; // 녹화 중이라는 표시 (극장 설정과는 따로예요)
const TEMP_NAME = 'seasons-theater-recording.webm';

export const PROFILES = [
  { label: '보통', width: 1280, height: 720, fps: 30, bps: 2_500_000, types: ['video/webm;codecs=vp8,opus', 'video/webm;codecs=vp9,opus', 'video/webm'] },
  { label: '안전', width: 854, height: 480, fps: 24, bps: 1_200_000, plainPicker: true, types: ['video/webm;codecs=vp8,opus', 'video/webm'] },
];

const hasApis = typeof navigator !== 'undefined'
  && typeof navigator.mediaDevices?.getDisplayMedia === 'function'
  && typeof window.MediaRecorder === 'function';

// 지난번 녹화가 끝나지 못하고 페이지가 죽었으면, 그 횟수만큼 더 낮은 단계를 써요.
function readCrashLevel() {
  try {
    const raw = localStorage.getItem(FLAG_KEY);
    if (!raw) return 0;
    const flag = JSON.parse(raw);
    // 'running'이 남아 있으면 지난 녹화 도중에 페이지가 죽은 거예요.
    return flag.state === 'running' ? (Number(flag.profile) || 0) + 1 : Number(flag.level) || 0;
  } catch {
    return 0;
  }
}
let crashLevel = readCrashLevel();
// 정리: 죽었던 기록을 '단계'로만 남겨 둬요.
try {
  if (crashLevel) localStorage.setItem(FLAG_KEY, JSON.stringify({ state: 'idle', level: crashLevel }));
} catch { /* 저장 못 해도 괜찮아요 */ }

function profileIndex() {
  return Math.min(crashLevel, PROFILES.length);
}

function supportedType(profile) {
  try {
    return profile.types.find((t) => MediaRecorder.isTypeSupported(t)) || '';
  } catch {
    return '';
  }
}

// 이 기기에서 녹화 단추를 보여 줄지
export function recordStatus() {
  if (!hasApis) return { ok: false, reason: 'unsupported' };
  const i = profileIndex();
  if (i >= PROFILES.length) return { ok: false, reason: 'crashed' };
  if (!supportedType(PROFILES[i])) return { ok: false, reason: 'unsupported' };
  return { ok: true, profile: PROFILES[i], safe: i > 0 };
}

// 선생님이 '다시 시도해 보기'를 누르면 처음 단계부터 다시 해요.
export function resetCrashLevel() {
  crashLevel = 0;
  try { localStorage.removeItem(FLAG_KEY); } catch { /* 괜찮아요 */ }
}

function setFlag(value) {
  try {
    if (value) localStorage.setItem(FLAG_KEY, JSON.stringify(value));
    else if (crashLevel) localStorage.setItem(FLAG_KEY, JSON.stringify({ state: 'idle', level: crashLevel }));
    else localStorage.removeItem(FLAG_KEY);
  } catch { /* 괜찮아요 */ }
}

/* ---------- 녹화 조각을 담는 곳: 브라우저 안 임시 파일, 안 되면 메모리 ---------- */
async function openSink() {
  try {
    const root = await navigator.storage?.getDirectory?.();
    if (root) {
      const handle = await root.getFileHandle(TEMP_NAME, { create: true });
      const writable = await handle.createWritable({ keepExistingData: false });
      let queue = Promise.resolve();
      let failed = false;
      return {
        kind: 'file',
        write(blob) {
          queue = queue.then(() => (failed ? null : writable.write(blob))).catch(() => { failed = true; });
          return queue;
        },
        async finish(type) {
          await queue;
          await writable.close();
          if (failed) return null;
          const file = await handle.getFile();
          return file.size ? new Blob([file], { type }) : null;
        },
        async abort() {
          try { await writable.abort(); } catch { /* 괜찮아요 */ }
        },
      };
    }
  } catch { /* 임시 파일을 못 쓰면 메모리에 모아요 */ }
  const chunks = [];
  return {
    kind: 'memory',
    write(blob) { chunks.push(blob); return Promise.resolve(); },
    async finish(type) { return chunks.length ? new Blob(chunks, { type }) : null; },
    async abort() { chunks.length = 0; },
  };
}

// 내려받기가 끝난 뒤 임시 파일을 지워요.
export async function clearTemp() {
  try {
    const root = await navigator.storage?.getDirectory?.();
    await root?.removeEntry(TEMP_NAME);
  } catch { /* 없으면 그냥 넘어가요 */ }
}

/* ---------- 녹화 ---------- */
// 누른 순간에 불러야 해요(브라우저가 "이 탭을 공유할까요?"를 물어요).
// 실패하면 { error }, 성공하면 녹화 상태를 돌려줘요. onProblem(message)은 녹화 도중 문제가 생기면 불러요.
export async function startRecording({ onProblem } = {}) {
  const status = recordStatus();
  if (!status.ok) return { error: status.reason };
  const profile = status.profile;
  const index = PROFILES.indexOf(profile);
  const mimeType = supportedType(profile);

  const size = { width: { max: profile.width }, height: { max: profile.height }, frameRate: { ideal: profile.fps, max: profile.fps } };
  // 안전 단계에서는 브라우저의 기본 공유 창만 써요(설치한 앱 창에서 특별한 옵션이 문제를 일으킨 경우를 피해요).
  const options = profile.plainPicker
    ? { video: size, audio: true, systemAudio: 'exclude' }
    : { video: { displaySurface: 'browser', ...size }, audio: true, preferCurrentTab: true, selfBrowserSurface: 'include', surfaceSwitching: 'exclude', systemAudio: 'exclude' };

  // 공유 창을 열기 전에 표시를 남겨요. 여기서부터 페이지가 죽으면 다음에 더 낮은 단계로 해요.
  setFlag({ state: 'running', profile: index, at: Date.now() });
  let stream;
  try {
    stream = await navigator.mediaDevices.getDisplayMedia(options);
  } catch (e) {
    setFlag(null);
    return { error: e?.name === 'NotAllowedError' || e?.name === 'AbortError' ? 'cancel' : 'fail' };
  }
  const stopTracks = () => stream.getTracks().forEach((tr) => { try { tr.stop(); } catch { /* 괜찮아요 */ } });

  // 브라우저가 크기 제한을 무시했을 때를 대비해 한 번 더 줄여요.
  const video = stream.getVideoTracks()[0];
  if (!video) {
    setFlag(null);
    stopTracks();
    return { error: 'fail' };
  }
  try {
    await video.applyConstraints({ width: { max: profile.width }, height: { max: profile.height }, frameRate: { max: profile.fps } });
  } catch { /* 못 줄여도 아래 녹화 설정으로 버텨요 */ }

  let sink;
  let rec;
  try {
    sink = await openSink();
    rec = new MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: profile.bps,
      audioBitsPerSecond: 128_000,
    });
  } catch {
    setFlag(null);
    stopTracks();
    await sink?.abort();
    return { error: 'fail' };
  }

  const state = {
    rec, stream, sink, profile,
    type: (rec.mimeType || mimeType || 'video/webm').split(';')[0],
    hasAudio: stream.getAudioTracks().length > 0,
    cutShort: false,  // 선생님이 브라우저의 '공유 중지'를 눌렀어요
    failed: false,    // 녹화 도중 문제가 생겨 녹화만 멈췄어요
    bytes: 0,
    stopped: null,
    startedAt: 0,
  };
  state.stopped = new Promise((resolve) => rec.addEventListener('stop', resolve, { once: true }));

  rec.addEventListener('dataavailable', (e) => {
    if (!e.data?.size) return;
    state.bytes += e.data.size;
    sink.write(e.data);
  });
  rec.addEventListener('error', () => {
    state.failed = true;
    try { if (rec.state !== 'inactive') rec.stop(); } catch { /* 괜찮아요 */ }
    stopTracks();
    onProblem?.('녹화에 문제가 생겨 녹화만 멈췄어요. 상영은 계속돼요.');
  });
  video.addEventListener('ended', () => {
    state.cutShort = true;
    try { if (rec.state !== 'inactive') rec.stop(); } catch { /* 괜찮아요 */ }
    onProblem?.('녹화가 멈췄어요. 상영은 계속돼요. 끝나면 녹화한 부분까지 저장할 수 있어요.');
  });

  // 창을 그냥 닫는 것은 '죽은 것'이 아니에요. 닫힐 때는 표시를 지워요(페이지가 죽으면 이 일이 일어나지 않아요).
  state.onHide = () => setFlag(null);
  window.addEventListener('pagehide', state.onHide);
  try {
    rec.start(1000);
    state.startedAt = performance.now();
  } catch {
    setFlag(null);
    stopTracks();
    await sink.abort();
    return { error: 'fail' };
  }
  return state;
}

// 녹화를 멈추고 영상(Blob)을 돌려줘요. 아무것도 없으면 null.
export async function stopRecording(state) {
  try {
    if (state.rec.state !== 'inactive') state.rec.stop();
  } catch { /* 이미 멈췄어요 */ }
  // 'stop'이 끝내 안 오는 경우를 대비해 기다리는 시간을 정해 둬요.
  await Promise.race([state.stopped, new Promise((r) => setTimeout(r, 4000))]);
  state.stream.getTracks().forEach((tr) => { try { tr.stop(); } catch { /* 괜찮아요 */ } });
  let blob = null;
  try {
    blob = await state.sink.finish(state.type);
    if (blob && state.type.includes('webm')) blob = await addWebmDuration(blob, performance.now() - state.startedAt);
  } catch {
    blob = null;
  }
  setFlag(null); // 페이지가 살아서 여기까지 왔으니 '죽었다' 표시를 지워요
  window.removeEventListener('pagehide', state.onHide);
  return blob;
}

/* ---------- WebM에 영상 길이 적기 ---------- */
// 브라우저가 만든 WebM에는 영상 길이가 빠져 있어서, 플레이어에서 앞뒤로 넘기기가 잘 안 돼요.
// 파일 앞부분(Segment › Info)에 길이(Duration)를 넣어 줘요. 문제가 있으면 원래 파일을 그대로 써요.
function readVint(b, i, keepMarker = false) {
  const first = b[i];
  let len = 1;
  while (len <= 8 && !(first & (0x80 >> (len - 1)))) len++;
  if (len > 8) throw new Error('vint');
  let value = keepMarker ? first : first & (0xff >> len);
  for (let k = 1; k < len; k++) value = value * 256 + b[i + k];
  const unknown = !keepMarker && value === 2 ** (7 * len) - 1;
  return { value, len, unknown };
}

export async function addWebmDuration(blob, ms) {
  try {
    const headSize = Math.min(blob.size, 256 * 1024);
    const b = new Uint8Array(await blob.slice(0, headSize).arrayBuffer());
    let i = 0;
    const ebml = readVint(b, i, true);
    if (ebml.value !== 0x1A45DFA3) return blob;
    i += ebml.len;
    const ebmlSize = readVint(b, i);
    i += ebmlSize.len + ebmlSize.value;
    const seg = readVint(b, i, true);
    if (seg.value !== 0x18538067) return blob;
    i += seg.len;
    const segSize = readVint(b, i);
    i += segSize.len;
    // Segment 안에서 Info 찾기
    while (i < b.length - 16) {
      const id = readVint(b, i, true);
      const size = readVint(b, i + id.len);
      const dataStart = i + id.len + size.len;
      if (id.value === 0x1549A966) {
        if (size.unknown || dataStart + size.value > b.length) return blob;
        const info = b.subarray(dataStart, dataStart + size.value);
        // 이미 길이가 있으면 그대로 둬요. 시간 단위(TimecodeScale)를 읽어요.
        let scale = 1_000_000;
        for (let k = 0; k < info.length;) {
          const cid = readVint(info, k, true);
          const csize = readVint(info, k + cid.len);
          const cdata = k + cid.len + csize.len;
          if (cid.value === 0x4489) return blob;
          if (cid.value === 0x2AD7B1) { scale = 0; for (let q = 0; q < csize.value; q++) scale = scale * 256 + info[cdata + q]; }
          k = cdata + csize.value;
        }
        const dur = new Uint8Array(11);
        dur.set([0x44, 0x89, 0x88]);
        new DataView(dur.buffer).setFloat64(3, (ms * 1_000_000) / (scale || 1_000_000));
        const newSize = info.length + dur.length;
        const sizeBytes = new Uint8Array(8);
        sizeBytes[0] = 0x01;
        for (let k = 7, v = newSize; k >= 1; k--, v = Math.floor(v / 256)) sizeBytes[k] = v & 0xff;
        const before = blob.slice(0, i + id.len);
        const after = blob.slice(dataStart + size.value);
        return new Blob([before, sizeBytes, info, dur, after], { type: blob.type });
      }
      if (size.unknown) return blob;
      i = dataStart + size.value;
    }
  } catch { /* 길이를 못 넣어도 영상은 그대로 볼 수 있어요 */ }
  return blob;
}

export function extOf(type) {
  return type.includes('mp4') ? 'mp4' : 'webm';
}

export function downloadVideo(blob, className) {
  const name = (className || '우리반').replace(/[\\/:*?"<>|\s]+/g, '') || '우리반';
  const file = `사계절극장_영상_${name}.${extOf(blob.type)}`;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = file;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => {
    URL.revokeObjectURL(url);
    clearTemp();
  }, 60_000);
  return file;
}
