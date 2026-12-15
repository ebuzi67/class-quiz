// 녹화하며 상영: 이 탭 화면과 소리를 녹화해서 영상 파일로 내려받아요.
// 크롬·엣지(노트북·전자칠판)에서만 돼요. 아이패드 등은 단추가 나오지 않아요.
// 영상은 기기 메모리에만 모았다가 내려받아요. 어디에도 올리지 않아요.

export const canRecord = typeof navigator !== 'undefined'
  && typeof navigator.mediaDevices?.getDisplayMedia === 'function'
  && typeof window.MediaRecorder === 'function';

// 되도록 mp4(휴대폰·카카오톡에서 잘 열려요), 안 되면 webm
const TYPES = [
  'video/mp4;codecs=avc1.42E01F,mp4a.40.2',
  'video/mp4;codecs=avc1,opus',
  'video/mp4',
  'video/webm;codecs=vp9,opus',
  'video/webm;codecs=vp8,opus',
  'video/webm',
];

function pickType() {
  return TYPES.find((t) => MediaRecorder.isTypeSupported(t)) || '';
}

// 누른 순간에 불러야 해요(브라우저가 "이 탭을 공유할까요?"를 물어요).
// 취소하면 null을 돌려줘요.
export async function startRecording() {
  let stream;
  try {
    stream = await navigator.mediaDevices.getDisplayMedia({
      video: { displaySurface: 'browser', frameRate: 30, cursor: 'never' },
      audio: { suppressLocalAudioPlayback: false },
      preferCurrentTab: true,
      selfBrowserSurface: 'include',
      surfaceSwitching: 'exclude',
      systemAudio: 'exclude',
    });
  } catch (e) {
    return { error: e.name === 'NotAllowedError' || e.name === 'AbortError' ? 'cancel' : 'fail' };
  }
  const mimeType = pickType();
  let rec;
  try {
    rec = new MediaRecorder(stream, { ...(mimeType ? { mimeType } : {}), videoBitsPerSecond: 5_000_000 });
  } catch {
    stream.getTracks().forEach((tr) => tr.stop());
    return { error: 'fail' };
  }
  const chunks = [];
  const state = {
    rec, stream, chunks,
    type: rec.mimeType || mimeType || 'video/webm',
    hasAudio: stream.getAudioTracks().length > 0,
    cutShort: false, // 선생님이 브라우저의 '공유 중지'를 눌렀어요
    startedAt: Date.now(),
  };
  rec.addEventListener('dataavailable', (e) => { if (e.data?.size) chunks.push(e.data); });
  stream.getVideoTracks()[0]?.addEventListener('ended', () => {
    state.cutShort = true;
    if (rec.state !== 'inactive') rec.stop();
  });
  rec.start(1000);
  return state;
}

// 녹화를 멈추고 영상(Blob)을 돌려줘요.
export function stopRecording(state) {
  return new Promise((resolve) => {
    const done = () => {
      state.stream.getTracks().forEach((tr) => tr.stop());
      resolve(state.chunks.length ? new Blob(state.chunks, { type: state.type.split(';')[0] }) : null);
    };
    if (state.rec.state === 'inactive') return done();
    state.rec.addEventListener('stop', done, { once: true });
    state.rec.stop();
  });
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
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return file;
}
