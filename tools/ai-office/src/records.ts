// 진짜 업무 기록 — "일 시키기"로 요청문을 복사할 때마다 한 줄씩 남아요.
// 기록은 이 기기(브라우저)의 localStorage에만 저장돼요. 다른 기기로 옮기려면 업무 기록 화면의 내보내기·불러오기를 써요.

import { useCallback, useEffect, useState } from "react";

export type RecordStatus = "진행 중" | "완료";

export type WorkRecord = {
  id: string;
  /** 맡긴 팀 (company.config.ts 의 부서 id) */
  deptId: string;
  /** 내가 적은 할 일 */
  request: string;
  /** 맡긴 시각 (ISO) */
  createdAt: string;
  status: RecordStatus;
  /** 끝낸 시각 (ISO) */
  doneAt?: string;
  /** 결과물 링크 (Claude 대화·문서 주소 등) */
  link: string;
  /** 짧은 메모 */
  note: string;
  /** 첨부한 레퍼런스 (파일 이름 · 링크) — 파일 내용은 저장하지 않아요 */
  attachments?: string[];
};

const KEY = "ai-office-records-v1";

function load(): WorkRecord[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list.filter(isRecord) : [];
  } catch {
    return [];
  }
}

function save(list: WorkRecord[]) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}

function isRecord(value: unknown): value is WorkRecord {
  const r = value as WorkRecord;
  return Boolean(r && typeof r.id === "string" && typeof r.deptId === "string" && typeof r.createdAt === "string");
}

function newId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/** 이번 주 월요일 0시 */
export function weekStart(now = new Date()) {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  const day = (d.getDay() + 6) % 7; // 월=0 … 일=6
  d.setDate(d.getDate() - day);
  return d;
}

export function isThisWeek(iso: string) {
  return new Date(iso) >= weekStart();
}

export function shortDate(iso: string) {
  const d = new Date(iso);
  const days = ["일", "월", "화", "수", "목", "금", "토"];
  return `${d.getMonth() + 1}/${d.getDate()}(${days[d.getDay()]})`;
}

export type RecordsApi = {
  list: WorkRecord[];
  /** 저장이 안 되는 환경(사생활 보호 창 등)이면 false */
  saved: boolean;
  add: (deptId: string, request: string, attachments?: string[]) => string;
  update: (id: string, patch: Partial<WorkRecord>) => void;
  remove: (id: string) => void;
  /** 불러오기: 같은 id는 덮어쓰고 새 기록은 더해요. 더해진 개수를 돌려줘요 */
  merge: (incoming: unknown) => number;
  clear: () => void;
};

/** 업무 기록 훅 — 다른 탭에서 바꿔도 따라 바뀌어요 */
export function useRecords(): RecordsApi {
  const [list, setList] = useState<WorkRecord[]>(() => load());
  const [saved, setSaved] = useState(true);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === KEY) setList(load());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const commit = useCallback((next: (prev: WorkRecord[]) => WorkRecord[]) => {
    setList((prev) => {
      const value = next(prev);
      setSaved(save(value));
      return value;
    });
  }, []);

  const add = useCallback(
    (deptId: string, request: string, attachments: string[] = []) => {
      const id = newId();
      const record: WorkRecord = {
        id,
        deptId,
        request: request.trim() || "(할 일 내용 없음)",
        createdAt: new Date().toISOString(),
        status: "진행 중",
        link: "",
        note: "",
        attachments,
      };
      commit((prev) => [record, ...prev]);
      return id;
    },
    [commit],
  );

  const update = useCallback(
    (id: string, patch: Partial<WorkRecord>) => {
      commit((prev) =>
        prev.map((r) => {
          if (r.id !== id) return r;
          const next = { ...r, ...patch };
          if (patch.status === "완료" && r.status !== "완료") next.doneAt = new Date().toISOString();
          if (patch.status === "진행 중") delete next.doneAt;
          return next;
        }),
      );
    },
    [commit],
  );

  const remove = useCallback((id: string) => commit((prev) => prev.filter((r) => r.id !== id)), [commit]);

  const merge = useCallback(
    (incoming: unknown) => {
      const items = (Array.isArray(incoming) ? incoming : (incoming as { records?: unknown[] })?.records ?? []).filter(isRecord);
      const known = new Set(load().map((r) => r.id));
      const added = new Set(items.map((item) => item.id).filter((id) => !known.has(id))).size;
      commit((prev) => {
        const byId = new Map(prev.map((r) => [r.id, r]));
        for (const item of items) {
          // 예전 파일에 빠진 칸이 있어도 깨지지 않게 채워 넣어요
          byId.set(item.id, {
            ...item,
            link: item.link ?? "",
            note: item.note ?? "",
            status: item.status === "완료" ? "완료" : "진행 중",
            request: item.request ?? "",
          });
        }
        return [...byId.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      });
      return added;
    },
    [commit],
  );

  const clear = useCallback(() => commit(() => []), [commit]);

  return { list, saved, add, update, remove, merge, clear };
}
