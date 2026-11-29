
import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Agent, Company, DeptStatus, Snapshot } from "./sim";
import { DIVISIONS } from "../../company.config";
import { DEPT_BY_ID } from "./staff";
import {
  CEO_ROOM,
  DEPT_ROOMS,
  ENTRANCE,
  LOUNGE_ROOM,
  MEETING_ROOM,
  PROPS,
  ROOMS,
  TILE,
  WORLD_H,
  WORLD_W,
  roomOf,
} from "./world";

const STATUS_CLASS: Record<DeptStatus, string> = {
  "완료": "done",
  "진행 중": "working",
  "승인 대기": "approval",
  "연동 대기": "blocked",
  "대기": "waiting",
};

type Props = {
  engine: Company;
  snap: Snapshot;
  selectedId: string | null;
  onSelect: (agent: Agent) => void;
  /** 도구 막대 두 번째 줄에 들어갈 재생 도구 */
  controls?: ReactNode;
};

type Cam = { x: number; y: number; scale: number };

/** 방 바로가기 — 비출 영역(칸 단위 상자) */
type ViewBox = { id: string; label: string; x: number; y: number; w: number; h: number };

function boxOf(rooms: { x: number; y: number; w: number; h: number }[], pad = 1.5) {
  const x1 = Math.min(...rooms.map((r) => r.x)) - pad;
  const y1 = Math.min(...rooms.map((r) => r.y)) - pad;
  const x2 = Math.max(...rooms.map((r) => r.x + r.w)) + pad;
  const y2 = Math.max(...rooms.map((r) => r.y + r.h)) + pad;
  return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
}

/** 위쪽 바로가기 버튼: 전체 · 부서 2개 · 공용 방 3개 */
const QUICK_VIEWS: ViewBox[] = [
  ...(["class", "home"] as const).flatMap((div) => {
    const rooms = DEPT_ROOMS.filter((room) => DEPT_BY_ID[room.id]?.division === div);
    return rooms.length ? [{ id: div, label: `${DIVISIONS[div].icon} ${DIVISIONS[div].name}`, ...boxOf(rooms) }] : [];
  }),
  ...[CEO_ROOM, MEETING_ROOM, LOUNGE_ROOM].map((room) => ({ id: room.id, label: `${room.icon} ${room.name}`, ...boxOf([room]) })),
];

/** 팀 방 하나씩 */
const ROOM_VIEWS: ViewBox[] = DEPT_ROOMS.map((room) => ({
  id: room.id,
  label: `${room.icon} ${room.name}`,
  ...boxOf([room], 1.2),
}));

const ALL_VIEWS = new Map([...QUICK_VIEWS, ...ROOM_VIEWS].map((view) => [view.id, view]));

/** 바닥 구역: 같은 부서(수업 / 홈스쿨링) 방들을 감싸는 상자 */
const ZONES = (["class", "home"] as const).flatMap((div) => {
  const rooms = DEPT_ROOMS.filter((room) => DEPT_BY_ID[room.id]?.division === div);
  if (!rooms.length) return [];
  const x1 = Math.min(...rooms.map((r) => r.x)) - 1;
  const y1 = Math.min(...rooms.map((r) => r.y)) - 1.6;
  const x2 = Math.max(...rooms.map((r) => r.x + r.w)) + 1;
  const y2 = Math.max(...rooms.map((r) => r.y + r.h)) + 0.8;
  return [{ div, x: x1, y: y1, w: x2 - x1, h: y2 - y1 }];
});

/** 직원 레이어는 한 번만 렌더하고 이후에는 rAF에서 DOM을 직접 갱신한다 */
const AgentLayer = memo(function AgentLayer({
  agents,
  register,
  onPick,
}: {
  agents: Agent[];
  register: (id: string, el: HTMLDivElement | null) => void;
  onPick: (agent: Agent) => void;
}) {
  return (
    <>
      {agents.map((agent) => (
        <div
          key={agent.id}
          ref={(el) => register(agent.id, el)}
          onPointerUp={() => onPick(agent)}
          style={
            {
              "--hair": agent.hair,
              "--shirt": agent.shirt,
              "--accent": agent.accent,
              "--skin": agent.skin,
            } as React.CSSProperties
          }
        >
          <span className="ag-bubble" />
          <span className="ag-bar">
            <i />
          </span>
          <span className="ag-body">
            <i className="p-shadow" />
            <i className="p-leg l" />
            <i className="p-leg r" />
            <i className="p-torso" />
            <i className="p-arm l" />
            <i className="p-arm r" />
            <i className="p-head">
              <b className="p-eye l" />
              <b className="p-eye r" />
            </i>
            <i className="p-hair" />
          </span>
          <span className="ag-tag">
            {agent.name}
            {agent.rank === "lead" ? <em>팀장</em> : null}
            {agent.rank === "ceo" ? <em>대표</em> : null}
          </span>
        </div>
      ))}
    </>
  );
});

const PropLayer = memo(function PropLayer() {
  return (
    <>
      {PROPS.map((prop, i) => (
        <div
          key={i}
          className={`pr pr-${prop.kind}${prop.tone ? ` tone-${prop.tone}` : ""}${prop.h > 1 ? " tall" : ""}`}
          style={{
            left: prop.x * TILE,
            top: prop.y * TILE,
            width: prop.w * TILE,
            height: prop.h * TILE,
          }}
        >
          {prop.kind === "desk" ? <i className="pr-monitor" /> : null}
          {prop.label ? <span>{prop.label}</span> : null}
          {prop.text ? <small>{prop.text}</small> : null}
        </div>
      ))}
      <div
        className="entrance-mat"
        style={{ left: 34 * TILE, top: 55 * TILE, width: 5 * TILE, height: 2 * TILE }}
      >
        ENTRANCE
      </div>
    </>
  );
});

export default function OfficeWorld({ engine, snap, selectedId, onSelect, controls }: Props) {
  const follow = true;
  const viewportRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const agentRefs = useRef(new Map<string, HTMLDivElement>());
  const camRef = useRef<Cam>({ x: WORLD_W / 2, y: WORLD_H / 2, scale: 0.5 });
  const targetRef = useRef<Cam>({ x: WORLD_W / 2, y: WORLD_H / 2, scale: 0.5 });
  const selectedRef = useRef<string | null>(selectedId);
  const dragRef = useRef({ on: false, px: 0, py: 0, moved: false });
  const [zoom, setZoom] = useState<"fit" | "close">("fit");
  /** 방 바로가기로 고른 곳 (없으면 전체/가까이 모드) */
  const [viewId, setViewId] = useState<string | null>(null);
  const [showTags, setShowTags] = useState(true);
  const [showBubbles, setShowBubbles] = useState(true);
  const view = viewId ? ALL_VIEWS.get(viewId) ?? null : null;

  const goView = useCallback((id: string | null) => {
    setViewId(id);
    if (!id) setZoom("fit");
  }, []);

  useEffect(() => {
    selectedRef.current = selectedId;
  }, [selectedId]);

  const hotRoom = useMemo(() => {
    if (snap.spotlight) return snap.spotlight; // 대표 지시로 지목된 방 우선
    if (snap.meetingTitle) return MEETING_ROOM.id;
    if (snap.phaseIndex >= 11) return CEO_ROOM.id;
    const working = Object.entries(snap.deptStatus).find(([, status]) => status === "진행 중");
    return working?.[0] ?? null;
  }, [snap.spotlight, snap.meetingTitle, snap.phaseIndex, snap.deptStatus]);

  /** 카메라가 비출 지점 — 회의실 > 대표실 > 작업 중인 부서 > 출근 시 입구 */
  const focus = useMemo(() => {
    if (hotRoom) {
      const room = roomOf(hotRoom);
      return { x: (room.x + room.w / 2) * TILE, y: (room.y + room.h / 2) * TILE };
    }
    if (snap.phaseIndex <= 1) return { x: ENTRANCE.x * TILE, y: (ENTRANCE.y - 6) * TILE };
    return null;
  }, [hotRoom, snap.phaseIndex]);

  const register = useCallback((id: string, el: HTMLDivElement | null) => {
    if (el) agentRefs.current.set(id, el);
    else agentRefs.current.delete(id);
  }, []);

  const onPick = useCallback(
    (agent: Agent) => {
      if (!dragRef.current.moved) onSelect(agent);
    },
    [onSelect],
  );

  // 카메라 목표
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const compute = () => {
      const rect = viewport.getBoundingClientRect();
      const fit = Math.min(rect.width / WORLD_W, rect.height / WORLD_H);
      if (view) {
        // 너무 크게 확대되지 않게 1.7배까지만 (팀 방 하나가 화면 가운데 보기 좋게)
        const scale = Math.min(rect.width / (view.w * TILE), rect.height / (view.h * TILE), 1.7);
        targetRef.current = { x: (view.x + view.w / 2) * TILE, y: (view.y + view.h / 2) * TILE, scale };
        return;
      }
      if (zoom === "fit") {
        targetRef.current = { x: WORLD_W / 2, y: WORLD_H / 2, scale: fit };
        return;
      }
      const scale = Math.max(fit * 1.9, 0.95);
      targetRef.current = follow && focus ? { ...focus, scale } : { ...targetRef.current, scale };
    };

    compute();
    const observer = new ResizeObserver(compute);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [zoom, follow, focus, view]);

  // 페인트 루프
  useEffect(() => {
    let raf = 0;
    const paint = () => {
      const viewport = viewportRef.current;
      const stage = stageRef.current;
      if (viewport && stage) {
        const cam = camRef.current;
        const target = targetRef.current;
        cam.x += (target.x - cam.x) * 0.07;
        cam.y += (target.y - cam.y) * 0.07;
        cam.scale += (target.scale - cam.scale) * 0.08;

        const rect = viewport.getBoundingClientRect();
        const ox = rect.width / 2 - cam.x * cam.scale;
        const oy = rect.height / 2 - cam.y * cam.scale;
        stage.style.transform = `translate3d(${ox}px, ${oy}px, 0) scale(${cam.scale})`;
        if (stage.classList.contains("compact") !== cam.scale < 0.62) {
          stage.classList.toggle("compact", cam.scale < 0.62);
        }

        const picked = selectedRef.current;
        for (const agent of engine.agents) {
          const el = agentRefs.current.get(agent.id);
          if (!el) continue;

          el.style.transform = `translate3d(${(agent.x + 0.5 + agent.jitter) * TILE}px, ${
            (agent.y + 0.9) * TILE
          }px, 0)`;
          el.style.zIndex = String(200 + Math.round(agent.y));

          const cls =
            `ag f-${agent.facing} a-${agent.anim} r-${agent.rank}` +
            (agent.id === picked ? " selected" : "") +
            (agent.status === "출근 전" ? " offstage" : "");
          if (el.className !== cls) el.className = cls;

          const bubble = el.firstElementChild as HTMLElement;
          const text = agent.speech ?? "";
          if (bubble.dataset.text !== text) {
            bubble.dataset.text = text;
            bubble.textContent = text;
            bubble.className = `ag-bubble ${agent.speechKind}${text ? " on" : ""}`;
          }

          const bar = el.children[1] as HTMLElement;
          const fill = bar.firstElementChild as HTMLElement;
          const show = agent.anim === "type" ? "1" : "0";
          if (bar.style.opacity !== show) bar.style.opacity = show;
          if (show === "1") fill.style.width = `${Math.round(agent.progress * 100)}%`;
        }
      }
      raf = requestAnimationFrame(paint);
    };
    raf = requestAnimationFrame(paint);
    return () => cancelAnimationFrame(raf);
  }, [engine]);

  // 포인터 캡처는 쓰지 않는다 — 캡처하면 HUD 버튼·직원 클릭이 뷰포트에 먹혀버린다
  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest(".world-hud")) return;
    dragRef.current = { on: true, px: e.clientX, py: e.clientY, moved: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const drag = dragRef.current;
    if (!drag.on) return;
    const dx = e.clientX - drag.px;
    const dy = e.clientY - drag.py;
    if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
    drag.px = e.clientX;
    drag.py = e.clientY;
    const scale = camRef.current.scale || 1;
    targetRef.current = {
      ...targetRef.current,
      x: clamp(targetRef.current.x - dx / scale, 0, WORLD_W),
      y: clamp(targetRef.current.y - dy / scale, 0, WORLD_H),
    };
  };
  const onPointerUp = () => {
    dragRef.current.on = false;
    window.setTimeout(() => {
      dragRef.current.moved = false;
    }, 0);
  };

  return (
    <div className="world-frame">
      <div className="tool-bar">
        <div className="tool-row">
          <nav className="world-nav" aria-label="방 바로가기">
            <button className={!view && zoom === "fit" ? "on" : ""} onClick={() => goView(null)}>
              전체
            </button>
            {QUICK_VIEWS.map((item) => (
              <button key={item.id} className={viewId === item.id ? "on" : ""} onClick={() => goView(item.id)}>
                {item.label}
              </button>
            ))}
            <select
              aria-label="팀 방으로 가기"
              className={view && ROOM_VIEWS.some((r) => r.id === viewId) ? "on" : ""}
              value={view && ROOM_VIEWS.some((r) => r.id === viewId) ? viewId ?? "" : ""}
              onChange={(event) => goView(event.target.value || null)}
            >
              <option value="">팀 방으로 가기</option>
              {(["class", "home", "shared"] as const).map((div) => (
                <optgroup key={div} label={`${DIVISIONS[div].icon} ${DIVISIONS[div].name}`}>
                  {ROOM_VIEWS.filter((r) => DEPT_BY_ID[r.id]?.division === div).map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </nav>
          <span className="tool-sep" />
          <div className="tool-checks">
            <label title="일하는 팀을 따라가며 가까이 봐요">
              <input
                type="checkbox"
                checked={!view && zoom === "close"}
                onChange={(event) => {
                  setViewId(null);
                  setZoom(event.target.checked ? "close" : "fit");
                }}
              />
              따라가기
            </label>
            <label>
              <input type="checkbox" checked={showTags} onChange={(event) => setShowTags(event.target.checked)} />
              이름표
            </label>
            <label>
              <input type="checkbox" checked={showBubbles} onChange={(event) => setShowBubbles(event.target.checked)} />
              말풍선
            </label>
          </div>
        </div>
        {controls ? <div className="tool-row controls">{controls}</div> : null}
      </div>
      <div
        className="world-viewport"
        ref={viewportRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={onPointerUp}
      >
        <div
          className={`world-stage${showTags ? "" : " hide-tags"}${showBubbles ? "" : " hide-bubbles"}`}
          ref={stageRef}
          style={{ width: WORLD_W, height: WORLD_H }}
        >
          <div className="world-floor" />

          {ZONES.map((zone) => (
            <div
              key={zone.div}
              className={`div-zone div-${zone.div}`}
              style={{ left: zone.x * TILE, top: zone.y * TILE, width: zone.w * TILE, height: zone.h * TILE }}
            >
              <span>
                {DIVISIONS[zone.div].icon} {DIVISIONS[zone.div].name}
              </span>
            </div>
          ))}

          {ROOMS.map((room) => {
            const status = snap.deptStatus[room.id];
            return (
              <div
                key={room.id}
                className={`rm rm-${room.kind} ${status ? STATUS_CLASS[status] : ""} ${
                  hotRoom === room.id ? "hot" : ""
                } ${viewId === room.id ? "viewing" : ""} ${DEPT_BY_ID[room.id] ? `div-${DEPT_BY_ID[room.id].division}` : ""}`}
                onPointerUp={() => {
                  if (!dragRef.current.moved && viewId !== room.id) goView(room.id);
                }}
                style={{
                  left: room.x * TILE,
                  top: room.y * TILE,
                  width: room.w * TILE,
                  height: room.h * TILE,
                }}
              >
                <span className="rm-head">
                  <b>
                    {room.icon} {room.name}
                  </b>
                  {status ? <i className={`rm-dot ${STATUS_CLASS[status]}`} title={status} /> : null}
                </span>
                <span className="rm-code">{room.short}</span>
                {room.doors.map((door) => (
                  <span
                    key={`${door.x}-${door.y}`}
                    className="rm-door"
                    style={{ left: (door.x - room.x) * TILE, top: (door.y - room.y) * TILE }}
                  />
                ))}
              </div>
            );
          })}

          <PropLayer />
          <AgentLayer agents={engine.agents} register={register} onPick={onPick} />
        </div>

        <div className="world-hint">
          {view ? `${view.label} 보는 중 · ` : ""}방을 누르면 그 방으로 · 드래그로 둘러보기 · 직원을 누르면 프로필
        </div>
      </div>
    </div>
  );
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}
