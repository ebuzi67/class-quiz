// 라이브 오피스의 하루 결과 → 브리핑 글로 바꿔서 복사한다
import type { Snapshot } from "./sim";
import { BLOCK_NEED, DEPT_BRIEF } from "./staff";
import { roomOf } from "./world";
import { COMPANY } from "../../company.config";

export type DayReport = {
  title: string;
  clock: string;
  phase: string;
  counts: { total: number; done: number; working: number; approval: number; blocked: number };
  highlights: string[];
  decisions: string[];
  risks: string[];
  next: string[];
  log: { time: string; text: string }[];
};

export function buildReport(snap: Snapshot): DayReport {
  const entries = Object.entries(snap.deptStatus);

  const highlights = entries
    .filter(([, status]) => status === "완료")
    .map(([dept]) => `${roomOf(dept).name} — ${DEPT_BRIEF[dept]?.report ?? "완료"}`);

  const risks = entries
    .filter(([, status]) => status === "연동 대기")
    .map(([dept]) => `${roomOf(dept).name} — ${BLOCK_NEED[dept] ?? "준비"} 대기로 오늘 진행 불가`);

  const decisions = snap.approved
    ? ["이번 주 수업안 · 우리 아이 주간 계획 승인 — 교안·슬라이드·학습지·툴 제작까지 진행"]
    : snap.approvalPending
      ? ["이번 주 수업안 · 우리 아이 주간 계획 승인 여부 (결재 대기 중)"]
      : ["오늘 대표 결재 안건 없음"];

  const next = [
    ...risks.map((risk) => `${risk.split(" — ")[0]}: 준비되면 바로 재가동`),
    snap.approved ? "완성된 수업 자료로 수업 준비 · 아이 체크리스트 확인" : "결재안 다시 검토",
  ];

  return {
    title: `${snap.clock} ${COMPANY.reportName} 일일 브리핑`,
    clock: snap.clock,
    phase: snap.phase,
    counts: {
      total: entries.length,
      done: snap.stats.done,
      working: snap.stats.working,
      approval: snap.stats.approval,
      blocked: snap.stats.blocked,
    },
    highlights,
    decisions,
    risks,
    next,
    log: [...snap.log].reverse().map((entry) => ({ time: entry.time, text: `${entry.icon} ${entry.text}` })),
  };
}

/** 브리핑을 붙여넣기 좋은 글로 바꾼다 (노트·메신저·Claude에 그대로 붙여넣기) */
export function reportToText(report: DayReport): string {
  const block = (title: string, items: string[]) =>
    items.length ? [`■ ${title}`, ...items.map((item) => `- ${item}`), ""] : [];
  return [
    `📋 ${report.title}`,
    `단계: ${report.phase} · 완료 ${report.counts.done}팀 / 진행 ${report.counts.working}팀 / 결재 ${report.counts.approval}건`,
    "",
    ...block("오늘 끝난 일", report.highlights),
    ...block("대표 결정", report.decisions),
    ...block("막힌 것", report.risks),
    ...block("다음에 할 일", report.next),
  ]
    .join("\n")
    .trim();
}

/** 클립보드에 복사 (안 되면 false) */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
}
