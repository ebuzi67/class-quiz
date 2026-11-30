// 같은 반 친구들의 눈사람: 받은 위치 사이를 부드럽게 이어서(보간) 움직여요.
import { Snowman } from './character.js';

const STALE_MS = 25000; // 이만큼 소식이 없으면 잠시 숨겨요(연결이 끊긴 친구)

export class Others {
  constructor(scene, { shadows = false, onEmote } = {}) {
    this.scene = scene;
    this.shadows = shadows;
    this.onEmote = onEmote;
    this.map = new Map(); // sid → { s: Snowman, tx, tz, tr, seen, et, key }
    this.mySid = null;
    this.roster = {};
    this.looks = {};
  }

  setRoster(roster) { this.roster = roster || {}; }
  setLooks(looks) {
    this.looks = looks || {};
    // 색이 바뀐 친구는 다시 만들어요
    for (const [sid, o] of this.map) {
      const l = this.looks[sid];
      if (l && o.key !== l.hat + l.scarf) { this.scene.remove(o.s.group); this.map.delete(sid); }
    }
  }

  /** presence 전체가 바뀔 때마다 불러요 */
  sync(presence) {
    const now = performance.now();
    const seen = new Set();
    for (const [sid, p] of Object.entries(presence || {})) {
      if (sid === this.mySid || !p || p.p !== 'v') continue; // 우체국 안에 있는 친구는 마을에서 안 보여요
      seen.add(sid);
      let o = this.map.get(sid);
      if (!o) {
        const look = this.looks[sid] || { hat: '#9AA6C8', scarf: '#2F5DA8' };
        const s = new Snowman({ name: this.roster[sid]?.name || '친구', hat: look.hat, scarf: look.scarf, shadow: this.shadows, friend: true });
        s.setPosition(p.x, p.z);
        s.heading = p.r || 0;
        this.scene.add(s.group);
        o = { s, et: p.et || 0, key: look.hat + look.scarf };
        this.map.set(sid, o);
      }
      if (o.tx !== p.x || o.tz !== p.z || o.tr !== p.r || o.t !== p.t) o.seen = now;
      Object.assign(o, { tx: p.x, tz: p.z, tr: p.r || 0, t: p.t });
      if ((p.et || 0) !== o.et) {
        o.et = p.et || 0;
        if (p.e) this.onEmote?.(sid, p.e, o.s.group);
      }
    }
    for (const [sid, o] of this.map) if (!seen.has(sid)) { this.scene.remove(o.s.group); this.map.delete(sid); }
  }

  /** 지금 마을에 보이는 친구 수 */
  count() {
    let n = 0;
    const now = performance.now();
    for (const o of this.map.values()) if (now - o.seen < STALE_MS) n++;
    return n;
  }

  update(dt) {
    const now = performance.now();
    const k = 1 - Math.exp(-dt * 9);
    for (const o of this.map.values()) {
      const g = o.s.group.position;
      o.s.group.visible = now - o.seen < STALE_MS;
      const dx = o.tx - g.x, dz = o.tz - g.z;
      const d = Math.hypot(dx, dz);
      if (d > 8) g.set(o.tx, 0, o.tz); // 순간이동은 바로
      else { g.x += dx * k; g.z += dz * k; }
      o.s.moving = d > 0.06;
      if (o.s.moving) o.s.faceTo(dx, dz); else o.s.targetHeading = o.tr;
      o.s.update(dt);
    }
  }
}
