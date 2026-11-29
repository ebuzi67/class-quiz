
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
  COMPANY,
  DEPARTMENTS,
  DIVISIONS,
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
  { name: "Claude 열기", status: "새 대화", tone: "lav", href: CLAUDE_LINK },
];

/** 부서 구분 순서 (수업 → 홈스쿨링 → 비서실) */
const DIVISION_ORDER: DivisionId[] = ["class", "home", "shared"];
const STAFF_COUNT = STAFF.length;

/** 요청문의 {요청}, {수학관리표} 같은 자리를 채운다 */
function fillOrder(template: string, request: string) {
  const refs = REFERENCES as Record<string, { name: string; href: string }>;
  return template.replace(/\{([^}]+)\}/g, (all, key: string) => {
    if (key === "요청") return request.trim() || "(여기에 요청 내용을 적어주세요)";
    const ref = refs[key];
    if (!ref) return all;
    return ref.href ? `${ref.name} ${ref.href}` : `${ref.name} (링크 없음 — 내용을 직접 붙여넣을게)`;
  });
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
  const [follow, setFollow] = useState(true);
  const [briefing, setBriefing] = useState(false);
  const [filter, setFilter] = useState<"전체" | DeptStatus>("전체");
  const [toast, setToast] = useState("");
  const [orderDept, setOrderDept] = useState<string | null>(null);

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
  const onDuty = engine.agents.filter((a) => a.status !== "출근 전").length;

  return (
    <main className="page-shell">
      <div className="wrap">
        <nav className="app-nav" aria-label="AI Company 화면 전환">
          <div className="brand-chip">
            <span>{COMPANY.logoLetter}</span>
            <b>{COMPANY.name}</b>
          </div>
          <div className="nav-tabs">
            <button className={view === "live" ? "active" : ""} onClick={() => setView("live")}>
              🎮 라이브 오피스
            </button>
            <button className={view === "dashboard" ? "active" : ""} onClick={() => setView("dashboard")}>
              📊 대시보드
            </button>
            <button
              className={`todo-tab ${todo ? "urgent" : ""}`}
              onClick={() => {
                setView("live");
                window.setTimeout(
                  () => document.getElementById("ceo-approval")?.scrollIntoView({ behavior: "smooth", block: "center" }),
                  60,
                );
              }}
            >
              📋 대표 할 일 <i>{todo}</i>
            </button>
          </div>
        </nav>

        {view === "live" ? (
          <LiveView
            engine={engine}
            snap={snap}
            follow={follow}
            setFollow={setFollow}
            selectedId={selectedId}
            onSelect={onSelect}
            onStart={start}
            onApprove={approve}
            onDuty={onDuty}
            onCopyBrief={() => void copyBriefing()}
            onOrder={setOrderDept}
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

        <footer>
          이 툴은 갓생맘 🎀이 만들었어요
          <br />
          <a href="https://www.instagram.com/godseng.mom/" target="_blank" rel="noreferrer">
            📷 @godseng.mom — 더 많은 크리에이터 툴 보러가기 →
          </a>
          <br />© godseng.mom · 자유롭게 쓰되 무단 재판매 금지
        </footer>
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
      {orderDept ? <OrderModal deptId={orderDept} onClose={() => setOrderDept(null)} onToast={showToast} /> : null}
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
  follow,
  setFollow,
  selectedId,
  onSelect,
  onStart,
  onApprove,
  onDuty,
  onCopyBrief,
  onOrder,
}: {
  engine: Company;
  snap: Snapshot;
  follow: boolean;
  setFollow: (value: boolean) => void;
  selectedId: string | null;
  onSelect: (agent: Agent) => void;
  onStart: () => void;
  onApprove: () => void;
  onDuty: number;
  onCopyBrief: () => void;
  onOrder: (deptId: string) => void;
}) {
  const progress = Math.round((snap.phaseIndex / (PHASES.length - 1)) * 100);

  return (
    <>
      <header className="live-hero">
        <div>
          <p className="eyebrow">LIVE OFFICE · {STAFF_COUNT} AI STAFF · 수업 + 홈스쿨링</p>
          <h1>
            {COMPANY.titlePrefix} <em className="highlight">{COMPANY.titleAccent}</em>
          </h1>
          <p>{COMPANY.tagline}</p>
        </div>
        <div className="live-clock">
          <span>SEOUL</span>
          <b>{snap.clock}</b>
          <small>{snap.phase}</small>
        </div>
      </header>

      <section className="live-bar">
        <button className="btn btn-primary" onClick={onStart} disabled={snap.running}>
          {snap.running ? "직원들이 일하는 중…" : snap.dayComplete ? "다시 출근시키기" : "오늘 업무 시작하기"}
        </button>
        <button className="btn btn-ghost" onClick={() => engine.togglePause()}>
          {snap.paused ? "▶ 재생" : "⏸ 일시정지"}
        </button>
        <div className="speed-wrap">
          <span className="speed-label" title="시뮬레이션 전체(걷기·업무·대사)가 함께 빨라져요. 실제 외부 작업 속도와는 무관합니다.">
            재생 속도
          </span>
          <div className="speed-group" role="group" aria-label="재생 속도">
            {[1, 2, 4].map((value) => (
              <button
                key={value}
                className={!snap.turbo && snap.speed === value ? "on" : ""}
                onClick={() => engine.setSpeed(value)}
                title={value === 1 ? "말풍선 읽기·화면녹화용" : value === 4 ? "결과만 빠르게" : "기본"}
              >
                {value}x
              </button>
            ))}
            <button
              className={`skip ${snap.turbo ? "on" : ""}`}
              onClick={() => engine.skipToDecision()}
              disabled={!snap.running || snap.approvalPending}
              title="대표님이 결정할 일이 생길 때까지 단숨에 건너뜁니다"
            >
              {snap.turbo ? "건너뛰는 중…" : "⏭ 결정까지"}
            </button>
          </div>
        </div>
        <button className={`btn btn-ghost ${follow ? "on" : ""}`} onClick={() => setFollow(!follow)}>
          🎥 자동 추적 {follow ? "ON" : "OFF"}
        </button>
        <button
          className="btn btn-ghost publish-btn"
          onClick={onCopyBrief}
          title="지금까지의 브리핑을 글로 복사해요. 노트나 Claude에 붙여넣을 수 있어요"
        >
          📋 브리핑 복사
        </button>
        <div className="live-progress">
          <span>
            {snap.phase} · {progress}%
          </span>
          <i>
            <b style={{ width: `${progress}%` }} />
          </i>
        </div>
        <div className="live-counts">
          <span className="lc on-duty">근무 {onDuty}</span>
          <span className="lc done">완료 {snap.stats.done}</span>
          <span className="lc working">진행 {snap.stats.working}</span>
          <span className="lc blocked">연동대기 {snap.stats.blocked}</span>
        </div>
      </section>

      <section className="live-grid">
        <OfficeWorld engine={engine} snap={snap} selectedId={selectedId} follow={follow} onSelect={onSelect} />

        <aside className="live-rail">
          <CeoConsole engine={engine} snap={snap} />
          <WorkOrderCard onOrder={onOrder} />

          <section className="win rail-card" id="ceo-approval">
            <div className="win-bar">
              <span>✅ ceo.approval</span>
              <span className="window-controls">—　▢　✕</span>
            </div>
            <div className={`win-body approval-body ${snap.approvalPending ? "pending" : ""}`}>
              {snap.approvalPending ? (
                <>
                  <div className="approval-top">
                    <span className="mini-badge yellow">{APPROVAL.badge}</span>
                    <span className="score blink">결재 대기</span>
                  </div>
                  <h3>{APPROVAL.title}</h3>
                  <p>
                    회의실에서 {["brand", "strategy1", "secretary"].map((d) => DEPT_LEAD[d]?.name).filter(Boolean).join("·")}이
                    대표님을 기다리고 있어요.
                  </p>
                  <div className="reason-list">
                    {APPROVAL.items.map((item) => (
                      <span key={item}>{item}</span>
                    ))}
                  </div>
                  <button className="btn approve-button" onClick={onApprove}>
                    {APPROVAL.approveLabel}
                  </button>
                </>
              ) : (
                <>
                  <div className="approval-top">
                    <span className="mini-badge mint">{snap.approved ? "오늘 결재 완료" : "결재 대기 없음"}</span>
                  </div>
                  <h3>{snap.approved ? "승인하신 안으로 제작 중이에요" : "아직 올라온 안건이 없어요"}</h3>
                  <p>
                    {snap.approved
                      ? "교안 → 슬라이드·학습지·툴 제작 → 최종 검수까지 이어져요. 주간 계획은 확정됐어요."
                      : "업무를 시작하면 수업 기획팀과 학습 컨설팅팀이 결재안을 올려요."}
                  </p>
                </>
              )}
            </div>
          </section>

          <section className="win rail-card feed-card">
            <div className="win-bar">
              <span>📡 live.feed</span>
              <span className="window-controls">—　▢　✕</span>
            </div>
            <div className="win-body feed-body">
              {snap.meetingTitle ? <div className="feed-now">💬 회의 진행 중 — {snap.meetingTitle}</div> : null}
              <ul className="feed-list">
                {snap.log.map((entry) => (
                  <li key={entry.id} className={entry.tone}>
                    <b>{entry.time}</b>
                    <i>{entry.icon}</i>
                    <span>{entry.text}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section className="win rail-card">
            <div className="win-bar">
              <span>👥 staff.roster</span>
              <span className="window-controls">—　▢　✕</span>
            </div>
            <div className="win-body roster-body">
              {DIVISION_ORDER.map((div) => (
                <div className={`roster-div div-${div}`} key={div}>
                  <h4>
                    {DIVISIONS[div].icon} {DIVISIONS[div].name}
                  </h4>
              {DEPT_ROOMS.filter((room) => DEPT_BY_ID[room.id]?.division === div).map((room) => (
                <div className="roster-dept" key={room.id}>
                  <p>
                    <b>
                      {room.icon} {room.name}
                    </b>
                    <i className={`rm-dot ${statusClass[snap.deptStatus[room.id] ?? "대기"]}`} />
                  </p>
                  <div className="roster-chips">
                    {STAFF.filter((s) => s.deptId === room.id).map((seed) => {
                      const agent = engine.agentById.get(seed.id);
                      return (
                        <button
                          key={seed.id}
                          className={`roster-chip ${selectedId === seed.id ? "on" : ""}`}
                          onClick={() => agent && onSelect(agent)}
                        >
                          <i style={{ background: seed.shirt, borderColor: seed.hair }} />
                          {seed.name}
                          <small>{agent?.status ?? "출근 전"}</small>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
                </div>
              ))}
            </div>
          </section>
        </aside>
      </section>
    </>
  );
}

/** 팀에게 일 시키기 — 팀을 고르면 요청문 창이 열린다 */
function WorkOrderCard({ onOrder }: { onOrder: (deptId: string) => void }) {
  return (
    <section className="win rail-card" id="work-order">
      <div className="win-bar">
        <span>🧾 work.order — 팀에게 일 시키기</span>
        <span className="window-controls">—　▢　✕</span>
      </div>
      <div className="win-body order-body">
        <p className="order-hint">팀을 고르고 할 일을 적으면, Claude에 붙여넣을 요청문을 만들어 드려요.</p>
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

function OrderModal({ deptId, onClose, onToast }: { deptId: string; onClose: () => void; onToast: (m: string) => void }) {
  const dept = DEPT_BY_ID[deptId];
  const lead = DEPT_LEAD[deptId];
  const [request, setRequest] = useState("");
  const [copied, setCopied] = useState(false);
  if (!dept) return null;
  const prompt = fillOrder(dept.order, request);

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
              Claude 열기 ↗
            </a>
            <button className="text-button" onClick={onClose}>
              닫기
            </button>
          </div>
          <p className="order-tip">① 할 일 적기 → ② 요청문 복사 → ③ Claude 열어서 붙여넣기. 요청문 내용은 company.config.ts에서 바꿀 수 있어요.</p>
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

function CeoConsole({ engine, snap }: { engine: Company; snap: Snapshot }) {
  const [draft, setDraft] = useState("");
  const logRef = useRef<HTMLDivElement>(null);
  const count = snap.chat.length;

  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [count]);

  const send = (text: string) => {
    const value = text.trim();
    if (!value) return;
    engine.command(value);
    setDraft("");
  };

  return (
    <section className="win rail-card console-card" id="ceo-console">
      <div className="win-bar">
        <span>🎤 ceo.console — 대표 지시창</span>
        <span className="window-controls">—　▢　✕</span>
      </div>
      <div className="win-body console-body">
        <div className="console-status">
          <span className={`mini-badge ${snap.focusMode ? "yellow" : "mint"}`}>
            {snap.focusMode ? "집중 모드 ON" : "평시 운영"}
          </span>
          {snap.busyWithOrder ? <span className="mini-badge lav">지시 처리 중…</span> : null}
        </div>

        <div className="console-log" ref={logRef}>
          {snap.chat.map((entry) => (
            <div key={entry.id} className={`console-line ${entry.from}`}>
              <b>{entry.from === "ceo" ? "대표님" : entry.name}</b>
              <p>{entry.text}</p>
              <small>{entry.time}</small>
            </div>
          ))}
        </div>

        <div className="console-quick">
          {QUICK_ORDERS.map((item) => (
            <button key={item.label} onClick={() => send(item.command)}>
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
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="예: 수학팀 지금 뭐해? / 왜 늦어져?"
            aria-label="대표 지시 입력"
          />
          <button type="submit">지시</button>
        </form>
      </div>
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
