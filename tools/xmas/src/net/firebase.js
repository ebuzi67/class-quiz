// Firebase 모드 저장소: Realtime Database + 익명 로그인. 연습 모드(local.js)와 똑같은 모양으로 써요.
// 설정값이 있을 때만 이 파일과 Firebase 라이브러리를 내려받아요.
export async function createFirebaseDb(config) {
  const [{ initializeApp }, A, D] = await Promise.all([
    import('firebase/app'), import('firebase/auth'), import('firebase/database'),
  ]);
  const app = initializeApp(config, 'xmas');
  const auth = A.getAuth(app);
  // ?emu=1 : 내 컴퓨터의 Firebase 에뮬레이터로 시험할 때(개발용)
  const emu = config.emulator;
  if (emu) A.connectAuthEmulator(auth, `http://${emu}:9099`, { disableWarnings: true });
  // 이 기기에 지난번 로그인이 남아 있으면 그대로 써요(새로고침해도 같은 학생). 없을 때만 새로 익명 로그인
  if (auth.authStateReady) await auth.authStateReady();
  else await new Promise((res) => { const off = A.onAuthStateChanged(auth, () => { off(); res(); }); });
  if (!auth.currentUser) await A.signInAnonymously(auth);
  const user = auth.currentUser;
  const database = D.getDatabase(app);
  if (emu) D.connectDatabaseEmulator(database, emu, 9000);
  const ref = (p) => D.ref(database, p || undefined);

  return {
    kind: 'firebase',
    uid: user.uid,
    serverTime: () => D.serverTimestamp(),
    newKey: () => D.push(ref('keys')).key,
    async get(path) { return (await D.get(ref(path))).val(); },
    set: (path, val) => D.set(ref(path), val),
    remove: (path) => D.remove(ref(path)),
    update: (path, obj) => D.update(ref(path), obj),
    async transaction(path, fn) {
      const r = await D.runTransaction(ref(path), (cur) => {
        const v = fn(cur);
        return v === undefined ? undefined : v;
      }, { applyLocally: false });
      return { committed: r.committed, value: r.snapshot.val() };
    },
    on(path, cb) {
      return D.onValue(ref(path), (s) => cb(s.val()), (err) => { console.warn('읽기 실패', path, err?.code); cb(null, err); });
    },
    onDisconnectRemove(path) { D.onDisconnect(ref(path)).remove(); },
    onConnected(cb) { return D.onValue(ref('.info/connected'), (s) => cb(!!s.val())); },
  };
}
