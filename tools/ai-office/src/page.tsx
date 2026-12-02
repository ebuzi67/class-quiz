
import type { CSSProperties } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import OfficeWorld from "./game/OfficeWorld";
import { buildReport, copyText, reportToText } from "./game/report";
import { isThisWeek, shortDate, useRecords, weekStart, type RecordsApi, type WorkRecord } from "./records";
import { Company, PHASES, type Agent, type Snapshot } from "./game/sim";
import { CEO, DEPT_BY_ID, DEPT_LEAD, SECRETARY_NAME, STAFF } from "./game/staff";
import {
  APPROVAL,
  CLAUDE_LINK,
  CLAUDE_LINK_NAME,
  COMPANY,
  DEPARTMENTS,
  DIVISIONS,
  ORDER_FOOTER,
  REFERENCES,
  STORAGE_LINK,
  TEAM_GROUPS,
  type Department,
  type DivisionId,
} from "../company.config";

type View = "live" | "records";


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

/** 일을 맡길 수 있는 곳: 팀 12개 + 부서 전체 (TEAM_GROUPS) */
const ORDER_TARGETS: Record<string, Department> = Object.fromEntries(
  [...DEPARTMENTS, ...TEAM_GROUPS].map((d) => [d.id, d]),
);
const isGroup = (id: string) => TEAM_GROUPS.some((g) => g.id === id);
/** 부서별 목록: 부서 전체 버튼이 맨 앞 */
const targetsOf = (div: DivisionId) => [...TEAM_GROUPS, ...DEPARTMENTS].filter((d) => d.division === div);

/** 첨부 레퍼런스 안내 (파일 이름 · 링크) */
function attachBlock(files: string[], links: string[]) {
  if (!files.length && !links.length) return "";
  const lines = ["", "첨부 레퍼런스"];
  if (files.length) lines.push(`- 파일 ${files.length}개 (이 대화에 같이 올렸어): ${files.map((f, i) => `${i + 1}) ${f}`).join("  ")}`);
  for (const link of links) lines.push(`- 링크: ${link}`);
  lines.push("- 레퍼런스의 분위기·구성·내용을 참고하되 그대로 베끼지 말고, 내 요청에 맞게 새로 만들어줘.");
  if (files.length) lines.push("- 첨부 파일이 안 보이면 만들기 전에 먼저 알려줘.");
  return lines.join("\n");
}

/** 요청문의 {요청}, {수학관리표}, {팀}, {날짜} 같은 자리를 채운다 */
/** 부서 회의 참석자: "🔎 김서연(자료 탐색) · 💡 최아름(수업 기획) …" (company.config.ts 의 팀장 이름) */
function divisionLeads(div: DivisionId) {
  return DEPARTMENTS.filter((d) => d.division === div)
    .map((d) => `${d.icon} ${DEPT_LEAD[d.id]?.name ?? "팀장"}(${d.name.replace(/팀$/, "")})`)
    .join(" · ");
}

/** 대화 제목 (claude.ai가 첫 줄을 보고 대화 이름을 자동으로 붙여요) */
function orderTitle(team: string, request: string) {
  const first = request.trim().split("\n")[0].replace(/\s+/g, " ");
  const summary = first ? (first.length > 30 ? `${first.slice(0, 30)}…` : first) : "요청";
  return `[${team}] ${todayText()} · ${summary}`;
}

function fillOrder(template: string, request: string, team: string, files: string[] = [], links: string[] = []) {
  const refs = REFERENCES as Record<string, { name: string; href: string }>;
  const head = `${orderTitle(team, request)}\n\n`;
  return head + (template + attachBlock(files, links) + "\n" + ORDER_FOOTER).replace(/\{([^}]+)\}/g, (all, key: string) => {
    if (key === "요청") return request.trim() || "(여기에 요청 내용을 적어주세요)";
    if (key === "팀") return team;
    if (key === "날짜") return todayText();
    if (key === "수업부서팀장") return divisionLeads("class");
    if (key === "홈스쿨링부서팀장") return divisionLeads("home");
    const ref = refs[key];
    if (!ref) return all;
    return ref.href ? `${ref.name} ${ref.href}` : `${ref.name} (링크 없음 — 내용을 직접 붙여넣을게)`;
  });
}

/** 지시창 한 줄을 어디로 보낼지 정한다: 진짜 일(요청문) 또는 가상 직원과 대화 */
type Route = { kind: "order"; deptId: string | null } | { kind: "chat" };

/** 일을 시키는 말 — 이런 말이 있으면 요청문을 만들어요 */
const WORK_WORDS =
  /(만들|짜\s?줘|짜줘|정해|찾아|써\s?줘|써줘|작성|추천|정리|부탁|맡아|맡겨|맡았|점검|검수|분석|계획|준비|골라|알려\s?줘|조사|디자인|설계|확인해|바꿔|고쳐|다듬|뽑아|구성해)/;
/** 가상 사무실에 묻는 말 (현황·지연·회의 등) */
const CHAT_WORDS =
  /(뭐\s?해|뭐하|현황|상황|어디까지|왜|늦|지연|회의|소집|모여|브리핑 올라|지금 브리핑|집중 모드|자유 모드|속도|빨리|서둘|승인|수고|잘했|고마|자리로|복귀)/;

function routeCommand(text: string): Route {
  const q = text.trim().toLowerCase();
  if (!q) return { kind: "chat" };
  // "○○ 수업을 맡았어", "특강을 맡게 됐어" → 수업 부서 전체 (새 수업 준비)
  if (/(수업|특강|강의|방과후|강좌)/.test(q) && /(맡았|맡게|맡아서|맡기로|하게 됐|하게 되었|시작해|시작하게|준비해야)/.test(q) && !CHAT_WORDS.test(q)) {
    return { kind: "order", deptId: "class-all" };
  }
  // "새 수업 맡았어", "수업 부서 전체에 맡겨줘" → 부서 전체
  let group: Department | null = null;
  let groupLen = 0;
  for (const g of TEAM_GROUPS) {
    for (const w of g.keywords) {
      if (w.length > groupLen && q.includes(w.toLowerCase())) {
        group = g;
        groupLen = w.length;
      }
    }
  }
  if (group && !CHAT_WORDS.test(q)) return { kind: "order", deptId: group.id };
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

/** 파일 크기를 읽기 쉽게 */
function sizeText(bytes: number) {
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)}KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)}MB`;
}

/** 이미지를 클립보드에 복사 → Claude 대화창에 Ctrl+V로 붙여넣기 */
async function copyImage(file: File) {
  try {
    const bitmap = await createImageBitmap(file);
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) return false;
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    return true;
  } catch {
    return false;
  }
}

/** 첨부한 레퍼런스 파일 (내용은 이 창 안에만 있고 어디에도 보내지 않아요) */
type Attached = { id: string; file: File; url: string | null };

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
  const [toast, setToast] = useState("");
  /** 열려 있는 일 시키기 창 (deptId가 null이면 팀부터 골라요) */
  const records = useRecords();
  const [order, setOrder] = useState<{ deptId: string | null; request: string } | null>(null);
  const setOrderDept = useCallback((deptId: string) => setOrder({ deptId, request: "" }), []);

  /** 지시창에서 온 일: 대화 기록에 남기고 일 시키기 창을 연다 */
  const orderFromConsole = useCallback(
    (deptId: string | null, request: string) => {
      engine.pushChat("ceo", CEO.name, request);
      if (deptId) {
        const dept = ORDER_TARGETS[deptId];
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
              <button className={view === "records" ? "active" : ""} onClick={() => setView("records")}>
                업무 기록 {records.list.filter((r) => r.status === "진행 중").length ? <i>{records.list.filter((r) => r.status === "진행 중").length}</i> : null}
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
            records={records}
            onShowRecords={() => {
              setView("records");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        ) : (
          <RecordsView records={records} onOrder={setOrderDept} />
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
          records={records}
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
  records,
  onShowRecords,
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
  records: RecordsApi;
  onShowRecords: () => void;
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
      <WorkOrderCard onOrder={onOrder} records={records} onShowRecords={onShowRecords} />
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
        <span className="virtual-badge" title="화면 속 하루는 연출이에요. 진짜 기록은 '업무 기록'에 있어요">가상 하루</span>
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
function WorkOrderCard({
  onOrder,
  records,
  onShowRecords,
}: {
  onOrder: (deptId: string) => void;
  records: RecordsApi;
  onShowRecords: () => void;
}) {
  const recent = records.list.slice(0, 5);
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
              {targetsOf(div).map((d) => (
                <button key={d.id} className={isGroup(d.id) ? "group" : ""} onClick={() => onOrder(d.id)} title={d.task}>
                  {d.icon} {d.name}
                  {isGroup(d.id) ? "에 맡기기" : ""}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="recent-records">
        <div className="recent-head">
          <b>최근 맡긴 일</b>
          <button className="text-button" onClick={onShowRecords}>
            업무 기록 전체 보기 →
          </button>
        </div>
        {recent.length ? (
          recent.map((r) => <RecordRow key={r.id} record={r} records={records} compact />)
        ) : (
          <p className="recent-empty">아직 기록이 없어요. 팀에게 일을 시키고 “복사하고 프로젝트 열기”를 누르면 여기에 남아요.</p>
        )}
      </div>
    </section>
  );
}

function OrderModal({
  deptId,
  initialRequest = "",
  records,
  onClose,
  onToast,
}: {
  deptId: string | null;
  initialRequest?: string;
  records: RecordsApi;
  onClose: () => void;
  onToast: (m: string) => void;
}) {
  const [teamId, setTeamId] = useState<string | null>(deptId);
  const [request, setRequest] = useState(initialRequest);
  const [copied, setCopied] = useState(false);
  /** 이 창에서 남긴 기록 (다시 복사하면 같은 기록을 고쳐요) */
  const [recordId, setRecordId] = useState<string | null>(null);
  const [files, setFiles] = useState<Attached[]>([]);
  const [links, setLinks] = useState<string[]>([]);
  const [linkDraft, setLinkDraft] = useState("");
  const [dragging, setDragging] = useState(false);
  /** 요청문 미리보기 · 링크 입력칸은 평소에 접어 둬요 */
  const [showPreview, setShowPreview] = useState(false);
  const [showLink, setShowLink] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const filesRef = useRef(files);
  filesRef.current = files;
  // 창을 닫으면 미리보기 주소를 정리해요
  useEffect(() => () => filesRef.current.forEach((f) => f.url && URL.revokeObjectURL(f.url)), []);

  const addFiles = (list: FileList | File[] | null) => {
    if (!list) return;
    const next = Array.from(list).map((file) => ({
      id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2, 6)}`,
      file,
      url: file.type.startsWith("image/") ? URL.createObjectURL(file) : null,
    }));
    setFiles((prev) => [...prev, ...next]);
    setCopied(false);
  };
  const removeFile = (id: string) => {
    setFiles((prev) => {
      const gone = prev.find((f) => f.id === id);
      if (gone?.url) URL.revokeObjectURL(gone.url);
      return prev.filter((f) => f.id !== id);
    });
    setCopied(false);
  };
  const addLink = () => {
    const value = linkDraft.trim();
    if (!value) return;
    if (!/^https?:\/\//i.test(value)) {
      onToast("링크는 https:// 로 시작하는 주소를 넣어주세요");
      return;
    }
    setLinks((prev) => (prev.includes(value) ? prev : [...prev, value]));
    setLinkDraft("");
    setCopied(false);
  };
  const dept = teamId ? ORDER_TARGETS[teamId] : null;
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
                    {targetsOf(div).map((d) => (
                      <button key={d.id} className={isGroup(d.id) ? "group" : ""} onClick={() => setTeamId(d.id)}>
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
  const fileNames = files.map((f) => f.file.name);
  const prompt = fillOrder(dept.order, request, dept.name, fileNames, links);
  const attachments = [...fileNames, ...links];

  /** 복사 + 업무 기록. openProject면 결과물 프로젝트도 새 탭으로 열어요 */
  const copy = async (openProject: boolean) => {
    const ok = await copyText(prompt);
    setCopied(ok);
    if (!ok) {
      setShowPreview(true);
      onToast("복사가 안 됐어요. 펼쳐진 요청문을 직접 선택해서 복사해주세요");
      return;
    }
    if (recordId) records.update(recordId, { deptId: dept.id, request: request.trim() || "(할 일 내용 없음)", attachments });
    else setRecordId(records.add(dept.id, request, attachments));
    const fileNote = files.length ? ` 첨부 파일 ${files.length}개도 📎로 올려주세요.` : "";
    if (openProject) {
      // "noopener"를 주면 성공해도 null이 돌아와서, 열린 뒤에 연결만 끊어요
      const tab = window.open(CLAUDE_LINK, "_blank");
      if (tab) tab.opener = null;
      onToast(
        tab === null
          ? `복사했어요. 새 탭이 막혔어요 — 아래 “프로젝트만 열기”를 눌러주세요.${fileNote}`
          : `복사했어요! 열린 Claude 탭에서 Ctrl+V → Enter 하세요.${fileNote}`,
      );
    } else {
      onToast(`복사했고 업무 기록에 남겼어요. 프로젝트에 붙여넣으세요.${fileNote}`);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section
        className="win team-modal order-modal"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`${dept.name}${isGroup(dept.id) ? "에" : "에게"} 일 시키기`}
        onDragOver={(event) => {
          if (event.dataTransfer.types.includes("Files")) {
            event.preventDefault();
            setDragging(true);
          }
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node)) setDragging(false);
        }}
        onDrop={(event) => {
          if (!event.dataTransfer.files.length) return;
          event.preventDefault();
          setDragging(false);
          addFiles(event.dataTransfer.files);
        }}
      >
        {dragging ? <div className="drop-cover">여기에 놓으면 레퍼런스로 첨부돼요</div> : null}
        <div className="win-bar">
          <span>🧾 work_order.exe — {dept.name}</span>
          <button className="window-close" onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="win-body">
          <div className="order-head">
            {lead ? (
              <PixelEmployee hair={lead.hair} shirt={lead.shirt} accent={lead.accent} />
            ) : (
              <span className="group-icons" aria-hidden="true">
                {DEPARTMENTS.filter((d) => d.division === dept.division).map((d) => (
                  <i key={d.id}>{d.icon}</i>
                ))}
              </span>
            )}
            <div>
              <span className={`mini-badge ${dept.division === "home" ? "mint" : dept.division === "class" ? "yellow" : "lav"}`}>
                {DIVISIONS[dept.division].icon} {DIVISIONS[dept.division].name}
              </span>
              <h2>
                {dept.icon} {dept.name}
              </h2>
              <p>
                {lead ? `${lead.name} 팀장 · ` : isGroup(dept.id) ? `${DEPARTMENTS.filter((d) => d.division === dept.division).length}개 팀이 한 대화에서 함께 · ` : ""}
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
                  {targetsOf(div).map((d) => (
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
            rows={initialRequest ? 2 : 3}
            autoFocus
          />
          <div className="attach-box">
            <div className="attach-head">
              <span className="tiny-label">레퍼런스 첨부 (선택)</span>
              <button className="tb-btn" onClick={() => fileRef.current?.click()}>
                📎 파일 첨부
              </button>
              <input
                ref={fileRef}
                type="file"
                multiple
                hidden
                accept="image/*,.pdf,.ppt,.pptx,.doc,.docx,.hwp,.hwpx,.xls,.xlsx,.csv,.txt,.md,.zip,.ent"
                onChange={(event) => {
                  addFiles(event.target.files);
                  event.target.value = "";
                }}
              />
              <button className={`tb-btn ${showLink ? "on" : ""}`} onClick={() => setShowLink((v) => !v)}>
                🔗 링크
              </button>
              <span className="attach-hint">파일은 이 창에 끌어다 놓아도 돼요</span>
            </div>
            {showLink ? (
            <div className="attach-link">
              <input
                value={linkDraft}
                onChange={(event) => setLinkDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                    event.preventDefault();
                    addLink();
                  }
                }}
                placeholder="참고할 링크 (https://...) 붙여넣고 Enter"
                aria-label="레퍼런스 링크"
                autoFocus
              />
              <button className="tb-btn" onClick={addLink}>
                추가
              </button>
            </div>
            ) : null}
            {files.length || links.length ? (
              <ul className="attach-list">
                {files.map((f) => (
                  <li key={f.id}>
                    {f.url ? <img src={f.url} alt="" /> : <span className="attach-icon">📄</span>}
                    <span className="attach-name" title={f.file.name}>
                      {f.file.name}
                      <small>{sizeText(f.file.size)}</small>
                    </span>
                    {f.url ? (
                      <button
                        className="text-button"
                        onClick={async () =>
                          onToast((await copyImage(f.file)) ? "이미지를 복사했어요. Claude 대화창에 Ctrl+V로 붙여넣으세요" : "이 브라우저에서는 이미지 복사가 안 돼요. 📎로 직접 올려주세요")
                        }
                      >
                        이미지 복사
                      </button>
                    ) : null}
                    <button className="attach-x" onClick={() => removeFile(f.id)} aria-label={`${f.file.name} 빼기`}>
                      ✕
                    </button>
                  </li>
                ))}
                {links.map((link) => (
                  <li key={link}>
                    <span className="attach-icon">🔗</span>
                    <span className="attach-name" title={link}>
                      {link}
                    </span>
                    <button
                      className="attach-x"
                      onClick={() => {
                        setLinks((prev) => prev.filter((l) => l !== link));
                        setCopied(false);
                      }}
                      aria-label="링크 빼기"
                    >
                      ✕
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
            {files.length ? (
              <p className="attach-note">
                ⚠️ 파일은 요청문에 이름만 들어가요. Claude 대화창에 요청문을 붙여넣은 뒤 <b>📎(파일 추가)로 같은 파일을 올려주세요.</b>
                이미지는 “이미지 복사” 후 대화창에 Ctrl+V로 붙여넣어도 돼요.
              </p>
            ) : null}
          </div>
          <button className="preview-toggle" onClick={() => setShowPreview((v) => !v)} aria-expanded={showPreview}>
            {showPreview ? "▾ 요청문 접기" : "▸ Claude에 보낼 요청문 보기"}
          </button>
          {showPreview ? <pre className="order-preview">{prompt}</pre> : null}
          <button className="btn btn-primary order-go" onClick={() => void copy(true)}>
            {copied ? "✅ 복사됨 · 다시 복사하고 열기" : `📋 복사하고 ${CLAUDE_LINK_NAME} 열기`}
          </button>
          <div className="order-sub">
            <button className="text-button" onClick={() => void copy(false)}>
              복사만 하기
            </button>
            <a className="text-button" href={CLAUDE_LINK} target="_blank" rel="noreferrer">
              프로젝트만 열기 ↗
            </a>
            <button className="text-button" onClick={onClose}>
              닫기
            </button>
          </div>
          <p className="order-tip">
            버튼을 누르면 요청문이 복사되고 업무 기록에 남은 뒤, 결과물 프로젝트가 새 탭으로 열려요. 열린 탭의 입력칸에서 <b>Ctrl+V → Enter</b>만
            하면 돼요{files.length ? " (첨부 파일은 📎로 같이 올리기)" : ""}.
          </p>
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
              ? `🧾 ${ORDER_TARGETS[route.deptId].icon} ${ORDER_TARGETS[route.deptId].name}${isGroup(route.deptId) ? "에" : "에게"} 일 시키기 — 요청문을 만들어요 (다음 창에서 팀을 바꿀 수 있어요)`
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

/** 기록 한 줄 — 완료 체크 · 결과물 링크 · 메모 */
function RecordRow({ record, records, compact = false }: { record: WorkRecord; records: RecordsApi; compact?: boolean }) {
  const dept = ORDER_TARGETS[record.deptId];
  const done = record.status === "완료";
  const safeLink = /^https?:\/\//i.test(record.link.trim()) ? record.link.trim() : "";
  return (
    <div className={`rec-row ${done ? "done" : ""} ${compact ? "compact" : ""}`}>
      <span className="rec-date">{shortDate(record.createdAt)}</span>
      <span className={`rec-team div-${dept?.division ?? "shared"}`}>
        {dept ? `${dept.icon} ${dept.name}` : record.deptId}
      </span>
      <p className="rec-req" title={record.request + (record.attachments?.length ? `\n첨부: ${record.attachments.join(", ")}` : "")}>
        {record.attachments?.length ? <span className="rec-attach">📎{record.attachments.length}</span> : null}
        {record.request}
      </p>
      <button
        className={`rec-status ${done ? "done" : ""}`}
        onClick={() => records.update(record.id, { status: done ? "진행 중" : "완료" })}
        title={done ? "누르면 진행 중으로 돌려요" : "끝났으면 눌러서 완료로 바꿔요"}
      >
        {done ? "✔ 완료" : "진행 중"}
      </button>
      {compact ? (
        safeLink ? (
          <a className="rec-open" href={safeLink} target="_blank" rel="noreferrer">
            결과물 ↗
          </a>
        ) : null
      ) : (
        <>
          <div className="rec-link">
            <input
              value={record.link}
              onChange={(event) => records.update(record.id, { link: event.target.value })}
              placeholder="결과물 링크 붙여넣기"
              aria-label="결과물 링크"
            />
            {safeLink ? (
              <a href={safeLink} target="_blank" rel="noreferrer">
                열기 ↗
              </a>
            ) : null}
          </div>
          <input
            className="rec-note"
            value={record.note}
            onChange={(event) => records.update(record.id, { note: event.target.value })}
            placeholder="메모"
            aria-label="메모"
          />
          <button
            className="rec-del"
            title="이 기록 지우기"
            onClick={() => {
              if (window.confirm("이 기록을 지울까요?")) records.remove(record.id);
            }}
          >
            지우기
          </button>
        </>
      )}
    </div>
  );
}

/** 업무 기록 화면 — 진짜로 맡긴 일만 보여줘요 */
function RecordsView({ records, onOrder }: { records: RecordsApi; onOrder: (deptId: string) => void }) {
  const [period, setPeriod] = useState<"week" | "all">("week");
  const [team, setTeam] = useState("");
  const [status, setStatus] = useState<"" | "진행 중" | "완료">("");
  const [query, setQuery] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const all = records.list;
  const week = all.filter((r) => isThisWeek(r.createdAt));
  const stats = {
    week: week.length,
    weekDone: week.filter((r) => r.status === "완료").length,
    open: all.filter((r) => r.status === "진행 중").length,
    links: all.filter((r) => /^https?:\/\//i.test(r.link.trim())).length,
    total: all.length,
  };
  const shown = (period === "week" ? week : all).filter(
    (r) =>
      (!team || r.deptId === team) &&
      (!status || r.status === status) &&
      (!query.trim() || `${r.request} ${r.note}`.includes(query.trim())),
  );
  const ws = weekStart();

  const exportJson = () => {
    const blob = new Blob([JSON.stringify({ app: "ai-office", exportedAt: new Date().toISOString(), records: all }, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ai-office-records-${todayText().replace(/\./g, "")}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const importJson = async (file: File) => {
    try {
      const added = records.merge(JSON.parse(await file.text()));
      window.alert(`불러왔어요. 새 기록 ${added}개를 더했어요.`);
    } catch {
      window.alert("이 파일은 읽을 수 없어요. 업무 기록에서 내보낸 JSON 파일인지 확인해 주세요.");
    }
  };

  return (
    <>
      <section className="panel records-head">
        <div>
          <h2>업무 기록</h2>
          <p>
            “팀에게 일 시키기”에서 요청문을 복사하면 여기에 남아요. 끝난 일은 <b>완료</b>를 누르고, Claude 프로젝트에서 받은
            결과물 주소를 붙여 두세요. 기록은 <b>이 기기에만</b> 저장돼요.
          </p>
          {!records.saved ? <p className="rec-warn">⚠️ 이 브라우저에서는 기록이 저장되지 않아요 (사생활 보호 창일 수 있어요).</p> : null}
        </div>
      </section>

      <section className="summary-grid" aria-label="업무 기록 요약">
        <article className="metric">
          <span>이번 주 맡긴 일</span>
          <strong>{stats.week}</strong>
          <small>{`${ws.getMonth() + 1}/${ws.getDate()}부터`}</small>
        </article>
        <article className="metric">
          <span>이번 주 완료</span>
          <strong>{stats.weekDone}</strong>
          <small>DONE</small>
        </article>
        <article className="metric">
          <span>진행 중 (전체)</span>
          <strong>{stats.open}</strong>
          <small>OPEN</small>
        </article>
        <article className="metric">
          <span>결과물 링크</span>
          <strong>{stats.links}</strong>
          <small>LINKS</small>
        </article>
        <article className="metric">
          <span>전체 기록</span>
          <strong>{stats.total}</strong>
          <small>TOTAL</small>
        </article>
      </section>

      <section className="records-grid">
        <section className="panel">
          <div className="panel-head">
            <h2>팀별 이번 주</h2>
            <span className="panel-hint">팀을 누르면 바로 일을 시킬 수 있어요</span>
          </div>
          {DIVISION_ORDER.map((div) => (
            <div className={`team-div div-${div}`} key={div}>
              <p className="team-div-title">
                {DIVISIONS[div].icon} <b>{DIVISIONS[div].name}</b>
              </p>
              <div className="team-week">
                {targetsOf(div).map((d) => {
                  const mine = week.filter((r) => r.deptId === d.id);
                  const doneCount = mine.filter((r) => r.status === "완료").length;
                  return (
                    <button key={d.id} className="team-week-row" onClick={() => onOrder(d.id)} title="이 팀에게 일 시키기">
                      <span>
                        {d.icon} {d.name}
                      </span>
                      <small>{mine.length ? `${mine.length}건 · 완료 ${doneCount}` : "이번 주 없음"}</small>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </section>

        <aside className="records-side">
          <section className="panel">
            <div className="panel-head">
              <h2>참고 자료</h2>
            </div>
            <div className="integration-list">
              {referenceRows.map((item) => (
                <a key={item.name} href={item.href} target="_blank" rel="noreferrer" className="integration-row">
                  <b>{item.name}</b>
                  <span className={`mini-badge ${item.tone}`}>{item.status}</span>
                </a>
              ))}
            </div>
          </section>
          <section className="panel">
            <div className="panel-head">
              <h2>기록 옮기기 · 백업</h2>
            </div>
            <p className="panel-hint">다른 기기에서도 보려면 내보낸 파일을 그 기기에서 불러오세요.</p>
            <div className="backup-actions">
              <button className="tb-btn" onClick={exportJson} disabled={!all.length}>
                내보내기 (JSON)
              </button>
              <button className="tb-btn" onClick={() => fileRef.current?.click()}>
                불러오기
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                hidden
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void importJson(file);
                  event.target.value = "";
                }}
              />
              <button
                className="tb-btn danger"
                disabled={!all.length}
                onClick={() => {
                  if (window.confirm("업무 기록을 모두 지울까요? 지운 기록은 되살릴 수 없어요. (먼저 내보내기를 해 두면 안전해요)")) records.clear();
                }}
              >
                모두 지우기
              </button>
            </div>
          </section>
        </aside>
      </section>

      <section className="panel records-list">
        <div className="panel-head">
          <h2>기록 목록</h2>
          <div className="panel-tabs">
            <button className={period === "week" ? "on" : ""} onClick={() => setPeriod("week")}>
              이번 주
            </button>
            <button className={period === "all" ? "on" : ""} onClick={() => setPeriod("all")}>
              전체
            </button>
          </div>
          <div className="rec-filters">
            <select value={team} onChange={(event) => setTeam(event.target.value)} aria-label="팀으로 거르기">
              <option value="">모든 팀</option>
              {DIVISION_ORDER.map((div) => (
                <optgroup key={div} label={`${DIVISIONS[div].icon} ${DIVISIONS[div].name}`}>
                  {targetsOf(div).map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.icon} {d.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <select value={status} onChange={(event) => setStatus(event.target.value as "" | "진행 중" | "완료")} aria-label="상태로 거르기">
              <option value="">모든 상태</option>
              <option value="진행 중">진행 중</option>
              <option value="완료">완료</option>
            </select>
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="할 일·메모 찾기" aria-label="기록 찾기" />
          </div>
        </div>
        {shown.length ? (
          <div className="rec-table">
            {shown.map((r) => (
              <RecordRow key={r.id} record={r} records={records} />
            ))}
          </div>
        ) : (
          <p className="recent-empty">
            {all.length
              ? "조건에 맞는 기록이 없어요."
              : "아직 기록이 없어요. 라이브 오피스의 “대표 지시”나 “팀에게 일 시키기”로 일을 맡기고 요청문을 복사해 보세요."}
          </p>
        )}
      </section>
    </>
  );
}
