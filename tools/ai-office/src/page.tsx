
import type { CSSProperties } from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import OfficeWorld from "./game/OfficeWorld";
import { buildReport, copyText, reportToText } from "./game/report";
import { Company, PHASES, type Agent, type DeptStatus, type Snapshot } from "./game/sim";
import { CEO, DEPT_BRIEF, DEPT_BY_ID, DEPT_LEAD, SECRETARY_NAME, STAFF } from "./game/staff";
import { DEPT_ROOMS } from "./game/world";
import {
  APPROVAL,
  CLAUDE_LINK,
  CLAUDE_LINK_NAME,
  COMPANY,
  DEPARTMENTS,
  DIVISIONS,
  ORDER_FOOTER,
  OUTPUTS,
  REFERENCES,
  STORAGE_LINK,
  type DivisionId,
} from "../company.config";

type View = "live" | "dashboard";

const statusClass: Record<DeptStatus, string> = {
  "완료": "done",
  "진행 중": "working",
  "승인 대기": "approval",
  "연동 대기": "blocked",
  "대기": "waiting",
};

/** 대시보드 '참고 자료' 창에 뜨는 링크 */
const referenceRows = [
  ...(STORAGE_LINK ? [{ name: "결과물 보관함", status: "열기", tone: "mint", href: STORAGE_LINK }] : []),
  ...Object.values(REFERENCES)
    .filter((ref) => ref.href)
    .map((ref) => ({ name: ref.name, status: "열기", tone: "yellow", href: ref.href })),
  { name: CLAUDE_LINK_NAME, status: "열기", tone: "lav", href: CLAUDE_LINK },
];

/** 부서 구분 순서 (수업 → 홈스쿨링 → 비서실) */
const DIVISION_ORDER: DivisionId[] = ["class", "home", "shared"];
const STAFF_COUNT = STAFF.length;

/** 요청문의 {요청}, {수학관리표}, {팀}, {날짜} 같은 자리를 채운다 */
function fillOrder(template: string, request: string, team: string) {
  const refs = REFERENCES as Record<string, { name: string; href: string }>;
  return (template + "\n" + ORDER_FOOTER).replace(/\{([^}]+)\}/g, (all, key: string) => {
    if (key === "요청") return request.trim() || "(여기에 요청 내용을 적어주세요)";
    if (key === "팀") return team;
    if (key === "날짜") return todayText();
    const ref = refs[key];
    if (!ref) return all;
    return ref.href ? `${ref.name} ${ref.href}` : `${ref.name} (링크 없음 — 내용을 직접 붙여넣을게)`;
  });
}

/** 지시창 한 줄을 어디로 보낼지 정한다: 진짜 일(요청문) 또는 가상 직원과 대화 */
type Route = { kind: "order"; deptId: string | null } | { kind: "chat" };

/** 일을 시키는 말 — 이런 말이 있으면 요청문을 만들어요 */
const WORK_WORDS =
  /(만들|짜\s?줘|짜줘|정해|찾아|써\s?줘|써줘|작성|추천|정리|부탁|점검|검수|분석|계획|준비|골라|알려\s?줘|조사|디자인|설계|확인해|바꿔|고쳐|다듬|뽑아|구성해)/;
/** 가상 사무실에 묻는 말 (현황·지연·회의 등) */
const CHAT_WORDS =
  /(뭐\s?해|뭐하|현황|상황|어디까지|왜|늦|지연|회의|소집|모여|브리핑 올라|지금 브리핑|집중 모드|자유 모드|속도|빨리|서둘|승인|수고|잘했|고마|자리로|복귀)/;

function routeCommand(text: string): Route {
  const q = text.trim().toLowerCase();
  if (!q) return { kind: "chat" };
  if (!WORK_WORDS.test(q) || (CHAT_WORDS.test(q) && !/줘|해 ?줘|하자|부탁/.test(q))) return { kind: "chat" };
  // 부서 이름·키워드·직원 이름 중 가장 길게 맞는 팀
  let best: string | null = null;
  let bestLen = 0;
  for (const d of DEPARTMENTS) {
    for (const word of [d.name, d.name.replace(/팀$/, ""), ...d.keywords]) {
      const w = word.toLowerCase();
      if (w.length > bestLen && q.includes(w)) {
        best = d.id;
        bestLen = w.length;
      }
    }
  }
  if (!best) {
    const person = STAFF.find((st) => q.includes(st.name) || (st.callsign && q.includes(st.callsign)));
    if (person) best = person.deptId;
  }
  return { kind: "order", deptId: best };
}

function todayText() {
  const d = new Date();
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
}

function PixelEmployee({ hair, shirt, accent }: { hair: string; shirt: string; accent: string }) {
  const style = {
    "--pixel-hair": hair,
    "--pixel-shirt": shirt,
    "--pixel-accent": accent,
  } as CSSProperties;
  return (
    <span className="pixel-employee" style={style} aria-hidden="true">
      <i className="pixel-shadow" />
      <i className="pixel-legs" />
      <i className="pixel-body" />
      <i className="pixel-arm left" />
      <i className="pixel-arm right" />
      <i className="pixel-face">
        <b className="pixel-eyes" />
      </i>
      <i className="pixel-hair" />
      <i className="pixel-headset" />
    </span>
  );
}

export default function Home() {
  const [engine] = useState(() => new Company());
  const [snap, setSnap] = useState<Snapshot>(() => engine.snapshot());
  const [view, setView] = useState<View>("live");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [briefing, setBriefing] = useState(false);
  const [filter, setFilter] = useState<"전체" | DeptStatus>("전체");
  const [toast, setToast] = useState("");
  /** 열려 있는 일 시키기 창 (deptId가 null이면 팀부터 골라요) */
  const [order, setOrder] = useState<{ deptId: string | null; request: string } | null>(null);
  const setOrderDept = useCallback((deptId: string) => setOrder({ deptId, request: "" }), []);

  /** 지시창에서 온 일: 대화 기록에 남기고 일 시키기 창을 연다 */
  const orderFromConsole = useCallback(
    (deptId: string | null, request: string) => {
      engine.pushChat("ceo", CEO.name, request);
      if (deptId) {
        const dept = DEPT_BY_ID[deptId];
        const lead = DEPT_LEAD[deptId];
        const agent = lead ? engine.agentById.get(lead.id) : null;
        if (agent && agent.status !== "출근 전") engine.say(agent, "네! 요청문 준비했어요", 3);
        engine.pushChat("staff", lead ? `${lead.name} · ${dept.name}` : dept.name, "요청문을 준비했어요. 복사해서 결과물 프로젝트에 붙여넣어 주세요.");
        engine.pushLog("🧾", `대표 지시 → ${dept.name}: “${request}”`, "yellow");
      } else {
        engine.pushChat("staff", SECRETARY_NAME, "어느 팀에 맡길지 골라주시면 요청문을 만들어 드릴게요.");
      }
      setOrder({ deptId, request });
    },
    [engine],
  );

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const loop = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      engine.tick(dt);
      acc += dt;
      if (acc >= 0.18) {
        acc = 0;
        setSnap(engine.snapshot());
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [engine]);

  useEffect(() => {
    engine.setBriefingHandler(() => setBriefing(true));
    return () => engine.setBriefingHandler(null);
  }, [engine]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2400);
  }, []);

  const onSelect = useCallback((agent: Agent) => setSelectedId(agent.id), []);

  // 지금까지의 브리핑을 글로 복사한다 (노트·메신저·Claude에 붙여넣기)
  const copyBriefing = useCallback(async () => {
    const ok = await copyText(reportToText(buildReport(engine.snapshot())));
    showToast(ok ? "브리핑을 복사했어요. 원하는 곳에 붙여넣으세요" : "복사가 안 됐어요. 다시 눌러주세요");
    if (ok) engine.pushLog("📋", "대표님이 오늘 브리핑을 복사했어요.", "mint");
  }, [engine, showToast]);

  const askAgent = useCallback(
    (agent: Agent) => {
      engine.command(`${agent.name} 지금 뭐해?`);
      setSelectedId(null);
      window.setTimeout(
        () => document.getElementById("ceo-console")?.scrollIntoView({ behavior: "smooth", block: "center" }),
        60,
      );
    },
    [engine],
  );

  const start = () => {
    engine.start();
    setBriefing(false);
    setView("live");
    showToast(`07:00 — AI 직원 ${STAFF_COUNT}명이 출근합니다 ✨`);
  };

  const approve = () => {
    engine.approve();
    showToast("승인 완료! 교안·제작팀이 바로 움직여요");
  };

  const teams = useMemo(
    () =>
      DEPT_ROOMS.map((room) => {
        const lead = DEPT_LEAD[room.id];
        const status = snap.deptStatus[room.id] ?? "대기";
        return {
          id: room.id,
          icon: room.icon,
          name: room.name,
          room: room.short,
          lead,
          status,
          ...DEPT_BRIEF[room.id],
        };
      }),
    [snap.deptStatus],
  );

  const filteredTeams = filter === "전체" ? teams : teams.filter((team) => team.status === filter);
  const selected = selectedId ? engine.agentById.get(selectedId) ?? null : null;
  const todo = snap.approvalPending ? 1 : 0;

  return (
    <main className="page-shell">
      <div className="wrap">
        <header className="top-bar">
          <h1 className="app-title">
            {COMPANY.titlePrefix} {COMPANY.titleAccent}
            <small> — 수업 · 홈스쿨링 사무실 (직원 {STAFF_COUNT}명)</small>
          </h1>
          <div className="top-right">
            <span className="top-clock">
              <b>{snap.clock}</b> {snap.phase}
            </span>
            <nav className="nav-tabs" aria-label="화면 전환">
              <button className={view === "live" ? "active" : ""} onClick={() => setView("live")}>
                라이브 오피스
              </button>
              <button className={view === "dashboard" ? "active" : ""} onClick={() => setView("dashboard")}>
                대시보드
              </button>
              <button
                className={`todo-tab ${todo ? "urgent" : ""}`}
                onClick={() => {
                  setView("live");
                  window.setTimeout(
                    () => document.getElementById("status-line")?.scrollIntoView({ behavior: "smooth", block: "center" }),
                    60,
                  );
                }}
              >
                대표 할 일 <i>{todo}</i>
              </button>
            </nav>
          </div>
        </header>

        {view === "live" ? (
          <LiveView
            engine={engine}
            snap={snap}
            selectedId={selectedId}
            onSelect={onSelect}
            onStart={start}
            onApprove={approve}
            onCopyBrief={() => void copyBriefing()}
            onOrder={setOrderDept}
            onConsoleOrder={orderFromConsole}
          />
        ) : (
          <DashboardView
            teams={teams}
            filteredTeams={filteredTeams}
            filter={filter}
            setFilter={setFilter}
            snap={snap}
            onStart={start}
            onApprove={approve}
            onSelect={(id) => setSelectedId(id)}
            onOrder={setOrderDept}
          />
        )}
      </div>

      {selected ? (
        <ProfileModal
          agent={selected}
          onClose={() => setSelectedId(null)}
          onAsk={(agent) => {
            setView("live");
            askAgent(agent);
          }}
          onOrder={(deptId) => {
            setSelectedId(null);
            setOrderDept(deptId);
          }}
        />
      ) : null}
      {order ? (
        <OrderModal
          key={`${order.deptId}-${order.request}`}
          deptId={order.deptId}
          initialRequest={order.request}
          onClose={() => setOrder(null)}
          onToast={showToast}
        />
      ) : null}
      {briefing ? <BriefingModal snap={snap} onClose={() => setBriefing(false)} /> : null}
      <div className={`toast ${toast ? "show" : ""}`} role="status">
        {toast}
      </div>
    </main>
  );
}

function LiveView({
  engine,
  snap,
  selectedId,
  onSelect,
  onStart,
  onApprove,
  onCopyBrief,
  onOrder,
  onConsoleOrder,
}: {
  engine: Company;
  snap: Snapshot;
  selectedId: string | null;
  onSelect: (agent: Agent) => void;
  onStart: () => void;
  onApprove: () => void;
  onCopyBrief: () => void;
  onOrder: (deptId: string) => void;
  onConsoleOrder: (deptId: string | null, request: string) => void;
}) {
  const progress = Math.round((snap.phaseIndex / (PHASES.length - 1)) * 100);

  // 지도 위 도구 막대 두 번째 줄: 하루 재생 도구
  const controls = (
    <>
      <button className="tb-btn primary" onClick={onStart} disabled={snap.running}>
        {snap.running ? "일하는 중…" : snap.dayComplete ? "다시 출근시키기" : "오늘 업무 시작하기"}
      </button>
      <button className="tb-btn" onClick={() => engine.togglePause()}>
        {snap.paused ? "▶ 재생" : "⏸ 일시정지"}
      </button>
      <div className="speed-group" role="group" aria-label="재생 속도">
        {[1, 2, 4].map((value) => (
          <button
            key={value}
            className={!snap.turbo && snap.speed === value ? "on" : ""}
            onClick={() => engine.setSpeed(value)}
            title={value === 1 ? "말풍선 읽기용" : value === 4 ? "결과만 빠르게" : "기본"}
          >
            {value}x
          </button>
        ))}
        <button
          className={`skip ${snap.turbo ? "on" : ""}`}
          onClick={() => engine.skipToDecision()}
          disabled={!snap.running || snap.approvalPending}
          title="대표님이 결정할 일이 생길 때까지 건너뛰어요"
        >
          {snap.turbo ? "건너뛰는 중…" : "⏭ 결정까지"}
        </button>
      </div>
      <div className="tb-progress" title="하루 진행">
        <span>
          {snap.phase} · {progress}%
        </span>
        <i>
          <b style={{ width: `${progress}%` }} />
        </i>
      </div>
      <button className="tb-btn accent" onClick={onCopyBrief} title="지금까지의 브리핑을 글로 복사해요">
        브리핑 복사
      </button>
    </>
  );

  return (
    <>
      <OfficeWorld engine={engine} snap={snap} selectedId={selectedId} onSelect={onSelect} controls={controls} />
      <StatusLine snap={snap} onApprove={onApprove} />
      <section className="bottom-grid">
        <CommandPanel engine={engine} snap={snap} onOrder={onConsoleOrder} />
        <ProgressPanel snap={snap} />
      </section>
      <WorkOrderCard onOrder={onOrder} />
    </>
  );
}

/** 지도 아래 상태 한 줄 */
function StatusLine({ snap, onApprove }: { snap: Snapshot; onApprove: () => void }) {
  const working = Object.entries(snap.deptStatus)
    .filter(([, status]) => status === "진행 중")
    .map(([dept]) => DEPT_BY_ID[dept]?.name ?? dept);
  let tone = "work";
  let text: string;
  if (snap.approvalPending) {
    tone = "alert";
    text = `대표님 결재를 기다리고 있어요 — ${APPROVAL.title}`;
  } else if (!snap.running && !snap.dayComplete) {
    tone = "idle";
    text = `전원 출근 전이에요 (직원 ${STAFF_COUNT}명). ‘오늘 업무 시작하기’를 누르면 하루가 시작돼요.`;
  } else if (snap.dayComplete) {
    tone = "done";
    text = "오늘 업무가 모두 끝났어요. 아래 ‘팀에게 일 시키기’로 진짜 일을 맡겨보세요.";
  } else if (working.length) {
    text = `${working.join(" · ")} 작업 중이에요 (${snap.phase})`;
  } else if (snap.meetingTitle) {
    text = `회의 중 — ${snap.meetingTitle}`;
  } else {
    text = `${snap.phase} — 다음 팀으로 넘기는 중이에요`;
  }
  // 대표(나)는 숫자에서 빼요
  const c = { ...snap.counts };
  c["업무 중"] = Math.max(0, (c["업무 중"] ?? 0) - (snap.ceoWorking ? 1 : 0));
  return (
    <section className={`status-line ${tone}`} id="status-line">
      <i className="sl-dot" />
      <div className="status-text">
        <p>{text}</p>
        {snap.approvalPending ? (
          <small>
            {APPROVAL.items.map((item) => (
              <span key={item}>{item}</span>
            ))}
          </small>
        ) : null}
      </div>
      {snap.approvalPending ? (
        <button className="tb-btn primary" onClick={onApprove}>
          {APPROVAL.approveLabel}
        </button>
      ) : null}
      <span className="status-counts">
        작업 중 <b>{c["업무 중"] ?? 0}</b> / 회의 <b>{c["회의 중"] ?? 0}</b> / 대기 <b>{(c["대기"] ?? 0) + (c["이동 중"] ?? 0)}</b> / 휴식{" "}
        <b>{c["휴식"] ?? 0}</b>
      </span>
    </section>
  );
}

/** 원 그래프 하나 */
function Ring({ value, label, sub, tone }: { value: number; label: string; sub: string; tone: string }) {
  const r = 40;
  const len = 2 * Math.PI * r;
  return (
    <div className="gauge-card">
      <svg viewBox="0 0 100 100" className="gauge" aria-hidden="true">
        <circle cx="50" cy="50" r={r} className="gauge-track" />
        <circle
          cx="50"
          cy="50"
          r={r}
          className={`gauge-fill ${tone}`}
          strokeDasharray={len}
          strokeDashoffset={len * (1 - value / 100)}
          transform="rotate(-90 50 50)"
        />
        <text x="50" y="52" className="gauge-num">
          {value}
        </text>
        <text x="50" y="68" className="gauge-unit">
          % 완료
        </text>
      </svg>
      <b>{label}</b>
      <small>{sub}</small>
    </div>
  );
}

/** 오늘 진행 — 부서별 원 그래프 */
function ProgressPanel({ snap }: { snap: Snapshot }) {
  const division = (div: DivisionId) => {
    const ids = DEPARTMENTS.filter((d) => d.division === div).map((d) => d.id);
    const done = ids.filter((id) => snap.deptStatus[id] === "완료").length;
    const working = ids.filter((id) => snap.deptStatus[id] === "진행 중").length;
    return {
      pct: ids.length ? Math.round((done / ids.length) * 100) : 0,
      sub: `${done}/${ids.length}팀 완료${working ? ` · ${working}팀 작업 중` : ""}`,
    };
  };
  const cls = division("class");
  const home = division("home");
  const day = Math.round((snap.phaseIndex / (PHASES.length - 1)) * 100);
  return (
    <section className="panel progress-panel">
      <div className="panel-head">
        <h2>오늘 진행</h2>
      </div>
      <div className="gauge-grid">
        <Ring value={cls.pct} label={`${DIVISIONS.class.icon} ${DIVISIONS.class.name}`} sub={cls.sub} tone="class" />
        <Ring value={home.pct} label={`${DIVISIONS.home.icon} ${DIVISIONS.home.name}`} sub={home.sub} tone="home" />
        <Ring value={day} label="🕘 하루 진행" sub={snap.dayComplete ? "업무 종료" : snap.phase} tone="day" />
      </div>
    </section>
  );
}

/** 팀에게 일 시키기 — 팀을 고르면 요청문 창이 열린다 */
function WorkOrderCard({ onOrder }: { onOrder: (deptId: string) => void }) {
  return (
    <section className="panel order-panel" id="work-order">
      <div className="panel-head">
        <h2>팀에게 일 시키기</h2>
        <span className="panel-hint">팀을 고르고 할 일을 적으면, Claude에 붙여넣을 요청문을 만들어 드려요.</span>
      </div>
      <div className="order-cols">
        {DIVISION_ORDER.map((div) => (
          <div className={`order-div div-${div}`} key={div}>
            <b>
              {DIVISIONS[div].icon} {DIVISIONS[div].name}
            </b>
            <div className="order-chips">
              {DEPARTMENTS.filter((d) => d.division === div).map((d) => (
                <button key={d.id} onClick={() => onOrder(d.id)}>
                  {d.icon} {d.name}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function OrderModal({
  deptId,
  initialRequest = "",
  onClose,
  onToast,
}: {
  deptId: string | null;
  initialRequest?: string;
  onClose: () => void;
  onToast: (m: string) => void;
}) {
  const [teamId, setTeamId] = useState<string | null>(deptId);
  const [request, setRequest] = useState(initialRequest);
  const [copied, setCopied] = useState(false);
  const dept = teamId ? DEPT_BY_ID[teamId] : null;
  const lead = teamId ? DEPT_LEAD[teamId] : null;

  // 팀을 아직 못 정했으면 팀부터 고른다
  if (!dept) {
    return (
      <div className="modal-backdrop" onClick={onClose}>
        <section className="win team-modal order-modal" onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true" aria-label="팀 고르기">
          <div className="win-bar">
            <span>🧾 어느 팀에 맡길까요?</span>
            <button className="window-close" onClick={onClose}>
              ✕
            </button>
          </div>
          <div className="win-body">
            {request ? <p className="order-quote">“{request}”</p> : null}
            <div className="order-body">
              {DIVISION_ORDER.map((div) => (
                <div className={`order-div div-${div}`} key={div}>
                  <b>
                    {DIVISIONS[div].icon} {DIVISIONS[div].name}
                  </b>
                  <div className="order-chips">
                    {DEPARTMENTS.filter((d) => d.division === div).map((d) => (
                      <button key={d.id} onClick={() => setTeamId(d.id)}>
                        {d.icon} {d.name}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    );
  }
  const prompt = fillOrder(dept.order, request, dept.name);

  const copy = async () => {
    const ok = await copyText(prompt);
    setCopied(ok);
    onToast(ok ? "요청문을 복사했어요. Claude에 붙여넣으세요" : "복사가 안 됐어요. 아래 글을 직접 선택해서 복사해주세요");
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section
        className="win team-modal order-modal"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`${dept.name}에게 일 시키기`}
      >
        <div className="win-bar">
          <span>🧾 work_order.exe — {dept.name}</span>
          <button className="window-close" onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="win-body">
          <div className="order-head">
            {lead ? <PixelEmployee hair={lead.hair} shirt={lead.shirt} accent={lead.accent} /> : null}
            <div>
              <span className={`mini-badge ${dept.division === "home" ? "mint" : dept.division === "class" ? "yellow" : "lav"}`}>
                {DIVISIONS[dept.division].icon} {DIVISIONS[dept.division].name}
              </span>
              <h2>
                {dept.icon} {dept.name}
              </h2>
              <p>
                {lead ? `${lead.name} 팀장 · ` : ""}
                {dept.task}
              </p>
            </div>
            <select
              className="order-switch"
              aria-label="다른 팀에 맡기기"
              value={dept.id}
              onChange={(event) => {
                setTeamId(event.target.value);
                setCopied(false);
              }}
            >
              {DIVISION_ORDER.map((div) => (
                <optgroup key={div} label={`${DIVISIONS[div].icon} ${DIVISIONS[div].name}`}>
                  {DEPARTMENTS.filter((d) => d.division === div).map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.icon} {d.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
          <label className="tiny-label" htmlFor="order-request">
            오늘 시킬 일
          </label>
          <textarea
            id="order-request"
            className="order-input"
            value={request}
            onChange={(event) => {
              setRequest(event.target.value);
              setCopied(false);
            }}
            placeholder={dept.example}
            rows={3}
            autoFocus
          />
          <span className="tiny-label">Claude에 보낼 요청문 (미리보기)</span>
          <pre className="order-preview">{prompt}</pre>
          <div className="profile-actions">
            <button className="btn btn-primary" onClick={() => void copy()}>
              {copied ? "✅ 복사됨" : "📋 요청문 복사"}
            </button>
            <a className="btn btn-ghost" href={CLAUDE_LINK} target="_blank" rel="noreferrer">
              {CLAUDE_LINK_NAME} 열기 ↗
            </a>
            <button className="text-button" onClick={onClose}>
              닫기
            </button>
          </div>
          <p className="order-tip">① 할 일 적기 → ② 요청문 복사 → ③ 프로젝트 열어서 새 대화에 붙여넣기. 결과물은 그 프로젝트에 [{dept.name}] 제목으로 모여요. 요청문 내용은 company.config.ts에서 바꿀 수 있어요.</p>
        </div>
      </section>
    </div>
  );
}

const QUICK_ORDERS = [
  { label: "현황 보고", command: "현황 보고해줘" },
  { label: "왜 늦어져?", command: "왜 늦어지고 있어?" },
  { label: "회의 소집", command: "전 부서 회의 소집" },
  { label: "지금 브리핑", command: "지금 브리핑 올라와" },
  { label: "집중 모드", command: "집중 모드" },
  { label: "속도 올려", command: "속도 좀 올려줘" },
];

function CommandPanel({
  engine,
  snap,
  onOrder,
}: {
  engine: Company;
  snap: Snapshot;
  onOrder: (deptId: string | null, request: string) => void;
}) {
  const [draft, setDraft] = useState("");
  const [tab, setTab] = useState<"chat" | "feed">("chat");
  const logRef = useRef<HTMLDivElement>(null);
  const count = snap.chat.length;

  useEffect(() => {
    const el = logRef.current;
    if (el && tab === "chat") el.scrollTop = el.scrollHeight;
  }, [count, tab]);

  const route = routeCommand(draft);

  /** 빠른 버튼은 항상 가상 사무실 대화로 */
  const ask = (text: string) => {
    engine.command(text);
    setTab("chat");
  };

  const send = (text: string) => {
    const value = text.trim();
    if (!value) return;
    const r = routeCommand(value);
    if (r.kind === "order") onOrder(r.deptId, value);
    else engine.command(value);
    setDraft("");
    setTab("chat");
  };

  return (
    <section className="panel command-panel" id="ceo-console">
      <div className="panel-head">
        <h2>대표 지시</h2>
        <div className="panel-tabs" role="tablist">
          <button className={tab === "chat" ? "on" : ""} onClick={() => setTab("chat")}>
            대화
          </button>
          <button className={tab === "feed" ? "on" : ""} onClick={() => setTab("feed")}>
            실시간 기록
          </button>
        </div>
        <label className="panel-check">
          <input
            type="checkbox"
            checked={snap.focusMode}
            onChange={(event) => engine.command(event.target.checked ? "집중 모드" : "자유 모드")}
          />
          집중 모드
        </label>
      </div>

      {tab === "chat" ? (
        <div className="console-log" ref={logRef}>
          {snap.chat.map((entry) => (
            <div key={entry.id} className={`console-line ${entry.from}`}>
              <b>{entry.from === "ceo" ? "대표님" : entry.name}</b>
              <p>{entry.text}</p>
              <small>{entry.time}</small>
            </div>
          ))}
        </div>
      ) : (
        <div className="console-log feed-log">
          {snap.meetingTitle ? <div className="feed-now">💬 회의 중 — {snap.meetingTitle}</div> : null}
          <ul className="feed-list">
            {snap.log.map((entry) => (
              <li key={entry.id}>
                <b>{entry.time}</b>
                <i>{entry.icon}</i>
                <span>{entry.text}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="console-quick">
        {QUICK_ORDERS.map((item) => (
          <button key={item.label} onClick={() => ask(item.command)}>
            {item.label}
          </button>
        ))}
      </div>

      <form
        className="console-input"
        onSubmit={(event) => {
          event.preventDefault();
          send(draft);
        }}
      >
        <textarea
          value={draft}
          rows={2}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              send(draft);
            }
          }}
          placeholder="일을 시키거나 물어보세요 · 예: 다음 주 수학 분량 정해줘 / 수학팀 지금 뭐해?  (Enter로 보내기, Shift+Enter 줄바꿈)"
          aria-label="대표 지시 입력"
        />
        <button type="submit">{draft.trim() && route.kind === "order" ? "일 시키기" : "보내기"}</button>
      </form>
      <p className={`route-hint ${draft.trim() ? route.kind : ""}`}>
        {!draft.trim()
          ? "“~해줘”처럼 일을 적으면 알맞은 팀의 요청문을 만들어요. “뭐해? / 왜 늦어?”는 사무실 직원들이 대답해요."
          : route.kind === "order"
            ? route.deptId
              ? `🧾 ${DEPT_BY_ID[route.deptId].icon} ${DEPT_BY_ID[route.deptId].name}에게 일 시키기 — 요청문을 만들어요 (다음 창에서 팀을 바꿀 수 있어요)`
              : "🧾 일 시키기 — 맡길 팀은 다음 창에서 골라요"
            : "💬 사무실 직원들에게 물어보기"}
      </p>
    </section>
  );
}

function ProfileModal({
  agent,
  onClose,
  onAsk,
  onOrder,
}: {
  agent: Agent;
  onClose: () => void;
  onAsk: (agent: Agent) => void;
  onOrder: (deptId: string) => void;
}) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section
        className="win team-modal"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`${agent.name} 프로필`}
      >
        <div className="win-bar">
          <span>👤 employee_profile.exe</span>
          <button className="window-close" onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="win-body employee-profile">
          <div className="profile-top">
            <PixelEmployee hair={agent.hair} shirt={agent.shirt} accent={agent.accent} />
            <div>
              <span className="status-pill working">{agent.status}</span>
              <h2>
                {agent.name}
                {agent.callsign ? <small> · {agent.callsign}</small> : null}
              </h2>
              <p>{agent.role}</p>
            </div>
          </div>
          <div className="profile-task">
            <span className="tiny-label">지금 하는 일</span>
            <strong>{agent.taskLabel}</strong>
            {agent.anim === "type" ? (
              <span className="profile-progress">
                <i style={{ width: `${Math.round(agent.progress * 100)}%` }} />
              </span>
            ) : null}
          </div>
          <div className="report-box">
            <span className="tiny-label">한마디</span>
            <strong>{agent.speech ?? agent.thoughts[0]}</strong>
          </div>
          <div className="profile-actions">
            {DEPT_BY_ID[agent.deptId] ? (
              <button className="btn btn-primary" onClick={() => onOrder(agent.deptId)}>
                🧾 이 팀에게 일 시키기
              </button>
            ) : null}
            <button className="btn btn-ghost" onClick={() => onAsk(agent)}>
              🎤 지금 뭐 하는지 물어보기
            </button>
            <button className="text-button" onClick={onClose}>
              닫기
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

function BriefingModal({ snap, onClose }: { snap: Snapshot; onClose: () => void }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section
        className="win team-modal"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="비서실 브리핑"
      >
        <div className="win-bar">
          <span>📋 kim_secretary.brief</span>
          <button className="window-close" onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="win-body">
          <p className="brief-date">{snap.clock} · {SECRETARY_NAME} 비서실장 최종 브리핑</p>
          <h3>대표님, 오늘 회사 업무가 정리됐어요.</h3>
          <ul>
            <li>
              <span className="dot green" />
              완료 {snap.stats.done}팀 — 자료 탐색부터 교안·슬라이드·학습지·툴까지 마쳤어요
            </li>
            <li>
              <span className="dot green" />
              대표 결재 2건 반영 — 수업 자료 제작 완료 · 주간 학습 계획 확정
            </li>
            <li>
              <span className="dot green" />
              아이 오늘 할 일 체크리스트 준비 완료
            </li>
            {snap.stats.blocked ? (
              <li>
                <span className="dot gray" />
                준비 대기 {snap.stats.blocked}팀 — 자료가 오면 바로 시작해요
              </li>
            ) : null}
          </ul>
          <div className="decision-box">
            <span className="tiny-label">오늘 대표님이 결정할 것</span>
            <strong>없습니다. 필요한 팀에게 🧾 일 시키기로 진짜 일을 맡겨보세요 ✨</strong>
          </div>
          <button className="btn btn-primary" onClick={onClose}>
            확인
          </button>
        </div>
      </section>
    </div>
  );
}

type TeamRow = {
  id: string;
  icon: string;
  name: string;
  room: string;
  lead: (typeof DEPT_LEAD)[string];
  status: DeptStatus;
  task: string;
  report: string;
};

function DashboardView({
  teams,
  filteredTeams,
  filter,
  setFilter,
  snap,
  onStart,
  onApprove,
  onSelect,
  onOrder,
}: {
  teams: TeamRow[];
  filteredTeams: TeamRow[];
  filter: "전체" | DeptStatus;
  setFilter: (value: "전체" | DeptStatus) => void;
  snap: Snapshot;
  onStart: () => void;
  onApprove: () => void;
  onSelect: (id: string) => void;
  onOrder: (deptId: string) => void;
}) {
  const rows = referenceRows;

  return (
    <>
      <header className="win hero">
        <div className="win-bar">
          <span>🎀 {COMPANY.windowLabel}</span>
          <span className="window-controls" aria-hidden="true">
            —　▢　✕
          </span>
        </div>
        <div className="hero-body">
          <div className="hero-copy">
            <p className="eyebrow">TODAY · 수업 + 홈스쿨링</p>
            <h1>
              수업 준비와 우리 아이 공부를 <em className="highlight">한눈에</em> 챙겨요
            </h1>
            <p>
              AI는 비서, 결정은 대표님. 12개 팀 {STAFF_COUNT}명이 수업 자료부터 아이 학습 계획까지 나눠서 맡아요. 팀을 누르면
              일을 시킬 수 있어요.
            </p>
          </div>
          <div className="hero-actions">
            <button className="btn btn-primary" onClick={onStart} disabled={snap.running}>
              {snap.running ? "AI 팀원들이 근무 중…" : "오늘 업무 시작하기"}
            </button>
            <span className="trust-copy">진짜 일은 🧾 일 시키기로 Claude에게 맡겨요</span>
          </div>
        </div>
      </header>

      <section className="summary-grid" aria-label="오늘 업무 요약">
        <article className="metric yellow">
          <span>AI 직원</span>
          <strong>{STAFF_COUNT}</strong>
          <small>STAFF</small>
        </article>
        <article className="metric mint">
          <span>완료</span>
          <strong>{snap.stats.done}</strong>
          <small>DONE</small>
        </article>
        <article className="metric pink">
          <span>진행 중</span>
          <strong>{snap.stats.working}</strong>
          <small>WORKING</small>
        </article>
        <article className="metric lav">
          <span>대표 확인</span>
          <strong>{snap.stats.approval}</strong>
          <small>APPROVAL</small>
        </article>
        <article className="metric white">
          <span>준비 대기</span>
          <strong>{snap.stats.blocked}</strong>
          <small>WAITING</small>
        </article>
      </section>

      <section className="workspace">
        <aside className="side-stack">
          <section className="win">
            <div className="win-bar">
              <span>⚡ automation.status</span>
              <span className="window-controls">—　▢　✕</span>
            </div>
            <div className="win-body">
              <div className="schedule-card">
                <div>
                  <span className="tiny-label">NEXT RUN</span>
                  <strong>오늘 업무 시작하기</strong>
                  <p>버튼을 누르면 하루 흐름이 돌아가요</p>
                </div>
                <span className="toggle-on">ON</span>
              </div>
              <div className="flow-list">
                {PHASES.slice(1, 12).map((item, index) => (
                  <div className={`flow-row ${snap.phaseIndex > index + 1 ? "past" : ""}`} key={item}>
                    <span>{String(index + 1).padStart(2, "0")}</span>
                    <b>{item}</b>
                    <i>{snap.phaseIndex === index + 1 ? "●" : snap.phaseIndex > index + 1 ? "✓" : "·"}</i>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="win">
            <div className="win-bar">
              <span>🔗 references.link — 참고 자료</span>
              <span className="window-controls">—　▢　✕</span>
            </div>
            <div className="win-body integration-list">
              {rows.map((item) => (
                <a key={item.name} href={item.href} target="_blank" rel="noreferrer" className="integration-row">
                  <b>{item.name}</b>
                  <span className={`mini-badge ${item.tone}`}>{item.status}</span>
                </a>
              ))}
            </div>
          </section>
        </aside>

        <div className="main-stack">
          <section className="win">
            <div className="win-bar">
              <span>🏢 team_office.board</span>
              <span className="window-controls">—　▢　✕</span>
            </div>
            <div className="win-body">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">LIVE OFFICE</p>
                  <h2>수업 · 홈스쿨링 12개 팀 근무 현황</h2>
                </div>
                <div className="filter-tabs" role="group" aria-label="팀 상태 필터">
                  {(["전체", "진행 중", "완료", "승인 대기", "연동 대기"] as const).map((item) => (
                    <button key={item} className={filter === item ? "active" : ""} onClick={() => setFilter(item)}>
                      {item}
                    </button>
                  ))}
                </div>
              </div>
              {DIVISION_ORDER.map((div) => {
                const list = filteredTeams.filter((team) => DEPT_BY_ID[team.id]?.division === div);
                if (!list.length) return null;
                return (
                  <div className={`team-div div-${div}`} key={div}>
                    <p className="team-div-title">
                      {DIVISIONS[div].icon} <b>{DIVISIONS[div].name}</b> <small>{DIVISIONS[div].desc}</small>
                    </p>
              <div className="team-grid">
                {list.map((team) => (
                  <button className="team-card" key={team.id} onClick={() => onOrder(team.id)} title="이 팀에게 일 시키기">
                    <span className={`status-dot ${statusClass[team.status]}`} aria-hidden="true" />
                    <span className="mini-pixel">
                      <PixelEmployee hair={team.lead.hair} shirt={team.lead.shirt} accent={team.lead.accent} />
                    </span>
                    <span className="team-copy">
                      <b>
                        {team.lead.name} · {team.name}
                      </b>
                      <small>{team.task}</small>
                    </span>
                    <span className={`status-pill ${statusClass[team.status]}`}>{team.status}</span>
                  </button>
                ))}
              </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="two-col">
            <section className="win">
              <div className="win-bar">
                <span>✅ ceo.approval</span>
                <span className="window-controls">—　▢　✕</span>
              </div>
              <div className="win-body approval-body">
                <div className="approval-top">
                  <span className="mini-badge yellow">{APPROVAL.badge}</span>
                </div>
                <h3>{APPROVAL.title}</h3>
                <p>{APPROVAL.desc}</p>
                <div className="reason-list">
                  {APPROVAL.items.map((item) => (
                    <span key={item}>{item}</span>
                  ))}
                </div>
                <button
                  className={`btn approve-button ${snap.approved ? "approved" : ""}`}
                  onClick={onApprove}
                  disabled={!snap.approvalPending}
                >
                  {snap.approved ? "승인 완료 · 제작 시작" : snap.approvalPending ? APPROVAL.approveLabel : "대기 중인 안건 없음"}
                </button>
              </div>
            </section>

            <section className="win secretary">
              <div className="win-bar">
                <span>📋 kim_secretary.brief</span>
                <span className="window-controls">—　▢　✕</span>
              </div>
              <div className="win-body">
                <p className="brief-date">{todayText()} · {snap.clock} 현재</p>
                <h3>{snap.dayComplete ? "대표님, 오늘 업무가 정리됐어요." : "대표님, 현재 진행 상황이에요."}</h3>
                <ul>
                  <li>
                    <span className="dot green" />
                    {snap.phase} 진행 중 — 완료 {snap.stats.done}팀
                  </li>
                  <li>
                    <span className={`dot ${snap.approvalPending ? "yellow" : "green"}`} />
                    {snap.approvalPending ? "결재 2건 대표 확인 필요" : "대기 중인 결재 없음"}
                  </li>
                  <li>
                    <span className="dot gray" />
                    진짜 일은 팀 카드를 눌러 Claude에게 맡겨요
                  </li>
                </ul>
                <div className="decision-box">
                  <span className="tiny-label">대표님이 오늘 결정할 1개</span>
                  <strong>
                    {snap.approvalPending
                      ? "이번 주 수업안과 아이 주간 계획을 승인해주세요."
                      : snap.approved
                        ? "결정 완료! 수업 자료를 만들고 아이 체크리스트를 챙겨요."
                        : "아직 올라온 안건이 없어요."}
                  </strong>
                </div>
              </div>
            </section>
          </section>
        </div>
      </section>

      <section className="win storage">
        <div className="win-bar">
          <span>📦 result_storage</span>
          <span className="window-controls">—　▢　✕</span>
        </div>
        <div className="win-body">
          <div className="section-heading">
            <div>
              <p className="eyebrow">RECENT OUTPUTS</p>
              <h2>결과물 창고</h2>
            </div>
            {STORAGE_LINK ? (
              <a className="btn btn-small" href={STORAGE_LINK} target="_blank" rel="noreferrer">
                보관함 열기
              </a>
            ) : null}
          </div>
          <div className="result-table">
            <div className="result-row header">
              <span>결과물</span>
              <span>담당팀</span>
              <span>상태</span>
              <span>바로가기</span>
            </div>
            {OUTPUTS.map((output) => {
              const dept = DEPT_BY_ID[output.dept];
              const done = snap.dayComplete || snap.deptStatus[output.dept] === "완료";
              return (
                <div className="result-row" key={output.name}>
                  <b>{output.name}</b>
                  <span>{dept ? `${dept.icon} ${dept.name}` : "—"}</span>
                  <span className={`status-pill ${done ? "done" : "waiting"}`}>{done ? "오늘 완성" : "제작 예정"}</span>
                  <span>
                    <button className="text-button" onClick={() => onOrder(output.dept)}>
                      일 시키기
                    </button>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <p className="dash-note">
        대표 {CEO.name}({CEO.callsign}) · AI 직원 {teams.length}개 팀 {STAFF_COUNT}명 · 이 화면은 라이브 오피스와 같은 상태를
        공유해요.
      </p>
    </>
  );
}
