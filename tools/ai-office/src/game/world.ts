// 오피스 월드 맵
// 타일 그리드 기반. 0 = 걸을 수 있음, 1 = 막힘(벽·가구)

import { DEPARTMENTS } from "../../company.config";

export const TILE = 18;
export const COLS = 74;
export const ROWS = 58;
export const WORLD_W = COLS * TILE;
export const WORLD_H = ROWS * TILE;

export type Pt = { x: number; y: number };
export type RoomKind = "dept" | "ceo" | "meeting" | "lounge";

export type Desk = {
  /** 책상 상판 좌측 타일 */
  deskX: number;
  deskY: number;
  /** 앉는 자리(경로 목적지) */
  seat: Pt;
};

export type Room = {
  id: string;
  name: string;
  short: string;
  icon: string;
  kind: RoomKind;
  x: number;
  y: number;
  w: number;
  h: number;
  doors: Pt[];
  desks: Desk[];
  /** 그 방 안에서 서성일 수 있는 자리 */
  loiter: Pt[];
};

/** 부서 방 배치 — 4열 3행 */
const COL_X = [2, 20, 38, 56];
const ROW_Y = [17, 31, 45];
const DEPT_W = 15;
const DEPT_H = 11;

// 부서 이름·아이콘은 company.config.ts 에서 가져옵니다.
const DEPT_LAYOUT: { id: string; name: string; short: string; icon: string }[] = DEPARTMENTS.map(
  (d) => ({ id: d.id, name: d.name, short: d.short, icon: d.icon }),
);

function deptRoom(index: number): Room {
  const meta = DEPT_LAYOUT[index];
  const x = COL_X[index % 4];
  const y = ROW_Y[Math.floor(index / 4)];
  const desks: Desk[] = [3, 7, 11].map((dx) => ({
    deskX: x + dx - 1,
    deskY: y + 5,
    seat: { x: x + dx, y: y + 6 },
  }));
  return {
    ...meta,
    kind: "dept",
    x,
    y,
    w: DEPT_W,
    h: DEPT_H,
    doors: [
      { x: x + 7, y },
      { x: x + 8, y },
    ],
    desks,
    loiter: [
      { x: x + 1, y: y + 8 },
      { x: x + 5, y: y + 8 },
      { x: x + 9, y: y + 8 },
      { x: x + 13, y: y + 3 },
    ],
  };
}

export const CEO_ROOM: Room = {
  id: "ceo",
  name: "대표실",
  short: "ceo.office",
  icon: "🎀",
  kind: "ceo",
  x: 2,
  y: 2,
  w: 18,
  h: 12,
  doors: [
    { x: 10, y: 13 },
    { x: 11, y: 13 },
  ],
  desks: [{ deskX: 9, deskY: 6, seat: { x: 11, y: 5 } }],
  loiter: [
    { x: 8, y: 10 },
    { x: 11, y: 10 },
    { x: 14, y: 10 },
    { x: 6, y: 8 },
  ],
};

export const MEETING_ROOM: Room = {
  id: "meeting",
  name: "대표 결재 회의실",
  short: "meeting.hall",
  icon: "💬",
  kind: "meeting",
  x: 23,
  y: 2,
  w: 26,
  h: 12,
  doors: [
    { x: 35, y: 13 },
    { x: 36, y: 13 },
  ],
  desks: [],
  loiter: [
    { x: 26, y: 10 },
    { x: 45, y: 10 },
  ],
};

export const LOUNGE_ROOM: Room = {
  id: "lounge",
  name: "AI 라운지",
  short: "lounge.chill",
  icon: "☕",
  kind: "lounge",
  x: 52,
  y: 2,
  w: 20,
  h: 12,
  doors: [
    { x: 61, y: 13 },
    { x: 62, y: 13 },
  ],
  desks: [],
  loiter: [
    { x: 56, y: 7 },
    { x: 58, y: 7 },
    { x: 60, y: 7 },
    { x: 63, y: 10 },
    { x: 66, y: 6 },
    { x: 69, y: 8 },
  ],
};

/** 회의실 좌석 8개 (테이블 위·아래) */
export const MEETING_SEATS: Pt[] = [
  { x: 31, y: 5 },
  { x: 34, y: 5 },
  { x: 37, y: 5 },
  { x: 40, y: 5 },
  { x: 31, y: 9 },
  { x: 34, y: 9 },
  { x: 37, y: 9 },
  { x: 40, y: 9 },
];

/** 대표 책상 앞 보고 위치 */
export const CEO_REPORT_SPOT: Pt = { x: 11, y: 9 };
export const CEO_SEAT: Pt = { x: 11, y: 5 };
/** 출입구 (출근·퇴근) */
export const ENTRANCE: Pt = { x: 36, y: 57 };

export const DEPT_ROOMS: Room[] = DEPT_LAYOUT.map((_, i) => deptRoom(i));
export const ROOMS: Room[] = [CEO_ROOM, MEETING_ROOM, LOUNGE_ROOM, ...DEPT_ROOMS];

export type Prop = {
  kind:
    | "desk"
    | "monitor"
    | "table"
    | "sofa"
    | "coffee"
    | "plant"
    | "shelf"
    | "screen"
    | "ceo-desk"
    | "rug"
    | "cabinet"
    | "whiteboard"
    | "deco";
  x: number;
  y: number;
  w: number;
  h: number;
  label?: string;
  /** deco 전용: 색 (wood · paper · dark · green · blue · pink · lav · mint · yellow · glass) */
  tone?: string;
  /** deco 전용: 아이콘 옆 작은 글씨 */
  text?: string;
  /** true면 밟고 지나갈 수 있음 (러그·매트) */
  walk?: boolean;
};

type Deco = [x: number, y: number, w: number, h: number, label: string, tone: string, text?: string, walk?: boolean];

/**
 * 팀마다 하는 일에 맞춘 방 꾸미기 (방 왼쪽 위 기준 좌표, 칸 단위)
 * 지나다니는 길을 막지 않도록 놓을 수 있는 자리:
 *   위쪽 왼편 x 1~5 · y 1~2 / 위쪽 오른편 x 11~13 · y 1~2
 *   아래쪽 왼편 x 1~5 · y 9 / 아래쪽 오른편 x 11~13 · y 8~9
 *   러그(walk)는 어디든 괜찮아요.
 */
const ROOM_DECOR: Record<string, Deco[]> = {
  // 📚 수업 부서
  research: [
    [1, 1, 4, 1, "📚", "wood", "자료실"],
    [12, 1, 2, 2, "🌐", "blue"],
    [11, 8, 3, 1, "🗂️", "paper", "출처"],
    [1, 9, 1, 1, "🪴", "green"],
    [2, 7, 3, 2, "🔎", "rug-yellow", "", true],
  ],
  brand: [
    [1, 1, 5, 1, "📌", "cork", "아이디어 보드"],
    [12, 1, 2, 1, "🗒️", "yellow"],
    [11, 8, 3, 2, "💡", "table", "기획 테이블"],
    [1, 9, 1, 1, "🪴", "green"],
  ],
  strategy2: [
    [1, 1, 4, 1, "📖", "wood", "교과서"],
    [12, 1, 2, 1, "🖨️", "paper"],
    [2, 9, 3, 1, "📄", "paper", "교안 원고"],
    [13, 8, 1, 1, "🪴", "green"],
  ],
  reels: [
    [1, 1, 2, 2, "🖥️", "dark", "서버"],
    [3, 1, 2, 1, "🔌", "dark"],
    [12, 1, 2, 2, "🎮", "pink", "테스트"],
    [11, 8, 3, 1, "🤖", "blue", "로봇"],
    [6, 7, 3, 2, "", "rug-grid", "", true],
  ],
  finance: [
    [1, 1, 5, 1, "🎨", "palette", "색 견본"],
    [12, 1, 2, 2, "🖌️", "easel"],
    [2, 9, 3, 1, "🖍️", "pink", "학습지"],
    [11, 8, 3, 1, "🖨️", "paper", "PDF 출력"],
  ],
  review: [
    [1, 1, 5, 1, "✅", "paper", "체크리스트"],
    [12, 1, 2, 1, "🔖", "lav"],
    [11, 8, 3, 1, "🗄️", "paper", "검수함"],
    [1, 9, 1, 1, "🪴", "green"],
  ],
  // 🏡 홈스쿨링 부서
  strategy1: [
    [1, 1, 5, 1, "📅", "paper", "주간 계획"],
    [12, 1, 2, 2, "🪴", "green"],
    [11, 8, 3, 2, "☕", "sofa-mint", "상담 소파"],
    [2, 7, 3, 2, "", "rug-mint", "", true],
  ],
  qa: [
    [1, 1, 5, 1, "📚", "wood", "책장"],
    [12, 1, 2, 1, "💡", "yellow", "독서등"],
    [11, 8, 2, 2, "🛋️", "beanbag"],
    [13, 9, 1, 1, "🪴", "green"],
    [2, 7, 3, 2, "", "rug-pink", "", true],
  ],
  carousel: [
    [1, 1, 5, 1, "½+⅓", "chalk", ""],
    [12, 1, 2, 1, "🧮", "wood"],
    [11, 8, 3, 1, "📐", "blue", "도형"],
    [2, 9, 3, 1, "📗", "green", "문제집"],
  ],
  partner: [
    [1, 1, 5, 1, "🗺️", "map", "ABC"],
    [12, 1, 2, 1, "🎧", "lav"],
    [11, 8, 3, 1, "🔤", "yellow", "단어 카드"],
    [2, 7, 3, 2, "ABC", "rug-yellow", "", true],
  ],
  ops: [
    [1, 1, 5, 1, "🧪", "lab", "실험대"],
    [12, 1, 2, 1, "🔬", "glass"],
    [11, 8, 2, 1, "🌏", "blue"],
    [13, 8, 1, 2, "🌱", "green"],
    [2, 9, 3, 1, "🧲", "lab", "교구"],
  ],
  // 📋 비서실
  secretary: [
    [1, 1, 4, 1, "🗂️", "paper", "서류함"],
    [12, 1, 2, 1, "🖨️", "paper"],
    [11, 8, 3, 1, "📮", "pink", "보고함"],
    [1, 9, 1, 1, "🪴", "green"],
  ],
};

/** 가구 목록 — 렌더링과 충돌 판정에 함께 사용 */
export const PROPS: Prop[] = [];

function pushDecor(room: Room, items: Deco[]) {
  for (const [dx, dy, w, h, label, tone, text, walk] of items) {
    PROPS.push({ kind: "deco", x: room.x + dx, y: room.y + dy, w, h, label, tone, text, walk });
  }
}

for (const room of DEPT_ROOMS) {
  for (const desk of room.desks) {
    PROPS.push({ kind: "desk", x: desk.deskX, y: desk.deskY, w: 3, h: 1 });
  }
  pushDecor(
    room,
    ROOM_DECOR[room.id] ?? [
      [1, 1, 3, 1, "📚", "wood"],
      [13, 1, 1, 1, "🪴", "green"],
    ],
  );
}

PROPS.push({ kind: "ceo-desk", x: 9, y: 6, w: 5, h: 2 });
PROPS.push({ kind: "rug", x: 8, y: 9, w: 7, h: 3 });
PROPS.push({ kind: "plant", x: 4, y: 4, w: 1, h: 1 });
PROPS.push({ kind: "plant", x: 17, y: 4, w: 1, h: 1 });

PROPS.push({ kind: "table", x: 31, y: 6, w: 10, h: 3 });
PROPS.push({ kind: "screen", x: 28, y: 3, w: 5, h: 1, label: "오늘 결재" });
PROPS.push({ kind: "whiteboard", x: 42, y: 3, w: 5, h: 1 });
PROPS.push({ kind: "plant", x: 25, y: 11, w: 1, h: 1 });
PROPS.push({ kind: "plant", x: 46, y: 11, w: 1, h: 1 });

PROPS.push({ kind: "sofa", x: 56, y: 5, w: 5, h: 1 });
PROPS.push({ kind: "table", x: 62, y: 8, w: 3, h: 2 });
PROPS.push({ kind: "coffee", x: 66, y: 4, w: 3, h: 1, label: "☕" });
PROPS.push({ kind: "plant", x: 70, y: 11, w: 1, h: 1 });
pushDecor(CEO_ROOM, [
  [1, 1, 4, 1, "🏆", "wood", "트로피"],
  [13, 1, 4, 1, "📚", "wood"],
  [1, 9, 2, 2, "🪑", "lav"],
]);
pushDecor(LOUNGE_ROOM, [
  [17, 1, 2, 2, "🥤", "pink", "자판기"],
  [1, 1, 3, 1, "📚", "wood"],
  [14, 9, 4, 2, "", "rug-mint", "", true],
]);
PROPS.push({ kind: "plant", x: 53, y: 11, w: 1, h: 1 });

/** 걷기 가능 여부 그리드 */
function buildGrid(): Uint8Array {
  const grid = new Uint8Array(COLS * ROWS); // 0 = walkable

  const block = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return;
    grid[y * COLS + x] = 1;
  };

  // 외벽
  for (let x = 0; x < COLS; x += 1) {
    block(x, 0);
    block(x, ROWS - 1);
  }
  for (let y = 0; y < ROWS; y += 1) {
    block(0, y);
    block(COLS - 1, y);
  }

  // 방 벽
  for (const room of ROOMS) {
    for (let x = room.x; x < room.x + room.w; x += 1) {
      block(x, room.y);
      block(x, room.y + room.h - 1);
    }
    for (let y = room.y; y < room.y + room.h; y += 1) {
      block(room.x, y);
      block(room.x + room.w - 1, y);
    }
  }

  // 가구
  for (const prop of PROPS) {
    if (prop.kind === "rug" || prop.walk) continue;
    for (let y = prop.y; y < prop.y + prop.h; y += 1) {
      for (let x = prop.x; x < prop.x + prop.w; x += 1) block(x, y);
    }
  }

  // 문 뚫기
  for (const room of ROOMS) {
    for (const door of room.doors) grid[door.y * COLS + door.x] = 0;
  }
  // 출입구
  grid[ENTRANCE.y * COLS + ENTRANCE.x] = 0;
  grid[ENTRANCE.y * COLS + ENTRANCE.x + 1] = 0;

  return grid;
}

export const GRID = buildGrid();

export function walkable(x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return false;
  return GRID[y * COLS + x] === 0;
}

export function roomOf(id: string): Room {
  const room = ROOMS.find((r) => r.id === id);
  if (!room) throw new Error(`unknown room: ${id}`);
  return room;
}

/** 방 안쪽 문 앞 타일 */
export function doorApproach(room: Room): Pt {
  const door = room.doors[0];
  return door.y === room.y ? { x: door.x, y: door.y - 1 } : { x: door.x, y: door.y + 1 };
}
