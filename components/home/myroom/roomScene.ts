// 마이룸 그림 (three.js) — 네모 블록(박스)만으로 세운 방 하나.
// 플러스위키 네모 오피스(scripts/office/animal.html 의 /voxel)처럼 모든 것을 깎지 않은 상자로 쌓는다.
// 여기서는 그리기·이름표 자리·캐릭터 걷기·방 돌리기를 맡고, 무엇을 놓을지·어떻게 꾸밀지는 MyRoomBoard 가 정한다.
// 가만히 있을 때는 그리지 않는다 — 캐릭터가 걷거나 가구가 '뿅' 나오는 동안만 돌고, 끝나면 멈춘다.
import * as THREE from "three";
import type { ServiceId } from "@/lib/services";
import { FLOORS, RUGS, WALLS, type PropId, type RoomDecor } from "./roomDecor";

/** 방 바닥 한 변(칸). x 는 뒷벽을 따라 오른쪽, z 는 보는 사람 쪽 */
const SIZE = 10;
const WALL_H = 5;
const WALL_T = 0.5;

type Put = (w: number, h: number, d: number, hex: string, x: number, y: number, z: number, glow?: number) => void;

type Slot = {
  x: number;
  z: number;
  /** 벽에 건 것이면 바닥에서의 높이 */
  y?: number;
  /** 왼쪽 벽을 등지고 놓는다 (방 안쪽을 보게 90도 돌린다) */
  side?: boolean;
  /** 상자를 쌓고, 이름표를 띄울 높이(가구 꼭대기)를 돌려준다. 가구 가운데 바닥이 (0, 0, 0), 앞이 +z */
  build: (b: Put) => number;
};

const legs = (b: Put, w: number, d: number, h: number, hex: string) => {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b(0.2, h, 0.2, hex, (sx * w) / 2, 0, (sz * d) / 2);
};

// 서비스마다 가구 하나, 자리는 정해져 있다 (연동한 서비스의 가구만 놓인다).
// 경조사비·인바디·근육·레슨은 아직 /my 가 연동 여부를 알 길이 없어 놓이지 않는다 — 자리만 잡아 둔 것 (2026-11)
const FURNITURE: Record<ServiceId, Slot> = {
  // 뒷벽 줄
  // (뒷벽 왼쪽 구석은 크리스마스 트리 자리라 책상들은 그 오른쪽부터)
  "account-book": {
    x: 4.1,
    z: 1.05,
    build: (b) => {
      b(2.2, 0.2, 1.1, "#c9965c", 0, 0.9, 0);
      legs(b, 1.9, 0.8, 0.9, "#a87a45");
      b(0.7, 0.12, 0.5, "#3f8f5f", -0.4, 1.1, 0);
      b(0.6, 0.04, 0.4, "#ffffff", -0.4, 1.22, 0);
      b(0.35, 0.1, 0.45, "#444b5c", 0.45, 1.1, 0.05);
      // 돼지 저금통 (살구색) — 코가 방 안쪽을 본다
      for (const [x, z] of [[-0.11, -0.09], [0.11, -0.09], [-0.11, 0.09], [0.11, 0.09]]) b(0.08, 0.05, 0.08, "#e89a6c", 0.82 + x, 1.1, -0.22 + z);
      b(0.36, 0.26, 0.3, "#f6b98a", 0.82, 1.15, -0.22);
      b(0.14, 0.12, 0.06, "#f09f78", 0.82, 1.2, -0.05);
      for (const x of [-0.12, 0.12]) {
        b(0.08, 0.07, 0.06, "#f09f78", 0.82 + x, 1.41, -0.14);
        b(0.04, 0.05, 0.02, "#3a2f2a", 0.82 + x * 0.8, 1.31, -0.065);
      }
      b(0.14, 0.02, 0.05, "#c97f55", 0.82, 1.41, -0.26);
      return 1.4;
    },
  },
  overtime: {
    x: 6.6,
    z: 1.05,
    build: (b) => {
      b(2.2, 0.2, 1.1, "#8d93a8", 0, 0.9, 0);
      legs(b, 1.9, 0.8, 0.9, "#6c7286");
      b(0.2, 0.25, 0.2, "#2b3040", 0, 1.1, -0.25);
      b(1.1, 0.7, 0.12, "#2b3040", 0, 1.35, -0.25);
      b(0.95, 0.55, 0.02, "#7fd4ff", 0, 1.42, -0.18, 0.7);
      b(0.8, 0.06, 0.3, "#e6e8ee", 0, 1.1, 0.2);
      b(0.2, 0.25, 0.2, "#e2574c", 0.8, 1.1, 0.1);
      b(0.1, 0.6, 0.1, "#f2c230", -0.85, 1.1, -0.3);
      b(0.4, 0.15, 0.3, "#f2c230", -0.75, 1.7, -0.2, 0.4);
      return 2.05;
    },
  },
  "gift-log": {
    x: 8.3,
    z: 1.0,
    build: (b) => {
      b(1, 0.8, 1, "#e2574c", 0, 0, 0);
      b(0.2, 0.82, 1.02, "#fff3b0", 0, 0, 0);
      b(1.02, 0.82, 0.2, "#fff3b0", 0, 0, 0);
      b(0.7, 0.55, 0.7, "#5b8def", -0.05, 0.82, 0);
      b(0.15, 0.57, 0.72, "#ffffff", -0.05, 0.82, 0);
      b(0.3, 0.15, 0.15, "#fff3b0", -0.05, 1.39, 0);
      return 1.55;
    },
  },
  game: {
    x: 9.35,
    z: 0.95,
    build: (b) => {
      b(1, 2, 0.9, "#5a3fc0", 0, 0, 0);
      b(0.8, 0.6, 0.05, "#111827", 0, 1.25, 0.46);
      b(0.65, 0.45, 0.02, "#58e0a0", 0, 1.32, 0.49, 0.7);
      b(1, 0.15, 0.4, "#3a2a8a", 0, 0.9, 0.6);
      b(0.08, 0.2, 0.08, "#e2574c", -0.2, 1.05, 0.6);
      b(0.12, 0.06, 0.12, "#f2c230", 0.15, 1.05, 0.6);
      b(1, 0.3, 0.95, "#f2c230", 0, 2, 0);
      return 2.3;
    },
  },
  // 왼쪽 벽 줄
  daily: {
    x: 1.1,
    z: 4.7,
    build: (b) => {
      b(1.6, 0.4, 3, "#c9965c", 0, 0, 0);
      b(1.5, 0.3, 2.9, "#ffffff", 0, 0.4, 0);
      b(1.52, 0.32, 1.8, "#7aa8f0", 0, 0.41, 0.5);
      b(1, 0.2, 0.6, "#fdf0c8", 0, 0.7, -1.05);
      b(1.6, 1.1, 0.2, "#a87a45", 0, 0, -1.5);
      b(0.7, 0.7, 0.7, "#c9965c", 1.3, 0, -1.1);
      b(0.4, 0.1, 0.5, "#e2574c", 1.3, 0.7, -1.1);
      return 1.1;
    },
  },
  diet: {
    x: 1.0,
    z: 7.1,
    side: true,
    build: (b) => {
      b(0.9, 0.15, 0.9, "#f4f4f6", 0, 0, 0);
      b(0.4, 0.04, 0.2, "#7fd4ff", 0, 0.15, -0.25, 0.5);
      b(0.2, 0.02, 0.4, "#c9ccd6", -0.2, 0.15, 0.1);
      b(0.2, 0.02, 0.4, "#c9ccd6", 0.2, 0.15, 0.1);
      b(0.25, 0.25, 0.25, "#e2574c", 0.75, 0, 0.2);
      b(0.06, 0.1, 0.06, "#3f8f5f", 0.75, 0.25, 0.2);
      return 0.5;
    },
  },
  inbody: {
    x: 1.0,
    z: 8.3,
    side: true,
    build: (b) => {
      b(0.9, 0.15, 1, "#e6e8ee", 0, 0, 0);
      b(0.2, 1.8, 0.2, "#c9ccd6", 0, 0.15, -0.4);
      b(0.8, 0.5, 0.15, "#444b5c", 0, 1.7, -0.4);
      b(0.6, 0.3, 0.02, "#7fd4ff", 0, 1.8, -0.32, 0.6);
      b(0.1, 0.1, 0.5, "#8a90a0", -0.45, 1.3, -0.2);
      b(0.1, 0.1, 0.5, "#8a90a0", 0.45, 1.3, -0.2);
      return 2.25;
    },
  },
  muscle: {
    x: 0.35,
    z: 9.4,
    side: true,
    build: (b) => {
      b(1, 2.4, 0.12, "#c9965c", 0, 0, 0);
      b(0.8, 2.2, 0.02, "#bfe6f5", 0, 0.1, 0.07, 0.25);
      b(1.2, 0.1, 0.4, "#a87a45", 0, 0, 0.1);
      return 2.45;
    },
  },
  // 가운데
  meeting: {
    x: 5.2,
    z: 4.6,
    build: (b) => {
      b(1.8, 0.15, 1.8, "#e9d2a8", 0, 0.8, 0);
      b(0.4, 0.8, 0.4, "#b89468", 0, 0, 0);
      b(0.5, 0.5, 0.5, "#7aa8f0", -1.4, 0, 0);
      b(0.5, 0.5, 0.5, "#f08aa0", 1.4, 0, 0);
      b(0.5, 0.4, 0.1, "#ffffff", 0, 0.95, 0);
      b(0.5, 0.1, 0.1, "#e2574c", 0, 1.35, 0);
      return 1.5;
    },
  },
  calc: {
    x: 8.8,
    z: 3.6,
    build: (b) => {
      b(1.2, 0.9, 0.8, "#d8b98a", 0, 0, 0);
      b(0.7, 0.35, 0.55, "#444b5c", 0, 0.9, 0);
      b(0.5, 0.25, 0.1, "#9be29b", 0, 1.25, -0.15, 0.6);
      b(0.72, 0.1, 0.1, "#f2c230", 0, 0.92, 0.3);
      b(0.2, 0.4, 0.02, "#ffffff", 0.2, 1.25, 0.1);
      return 1.7;
    },
  },
  // 공항
  travel: {
    x: 17.4,
    z: 16.4,
    build: (b) => {
      b(0.9, 1.1, 0.5, "#f0a23c", 0, 0.15, 0);
      b(0.92, 0.1, 0.52, "#c97e1e", 0, 0.5, 0);
      b(0.92, 0.1, 0.52, "#c97e1e", 0, 0.9, 0);
      b(0.15, 0.15, 0.15, "#333333", -0.3, 0, 0);
      b(0.15, 0.15, 0.15, "#333333", 0.3, 0, 0);
      b(0.06, 0.4, 0.06, "#555555", -0.2, 1.25, 0);
      b(0.06, 0.4, 0.06, "#555555", 0.2, 1.25, 0);
      b(0.46, 0.06, 0.06, "#555555", 0, 1.65, 0);
      return 1.75;
    },
  },
  // 헬스장
  workout: {
    x: 15.6,
    z: 1.75,
    build: (b) => {
      b(1.8, 0.12, 0.6, "#555d70", 0, 0.4, 0);
      b(1.8, 0.12, 0.6, "#555d70", 0, 0.95, 0);
      b(0.12, 1.1, 0.6, "#3d4354", -0.9, 0, 0);
      b(0.12, 1.1, 0.6, "#3d4354", 0.9, 0, 0);
      for (const y of [0.62, 1.17]) {
        for (const x of [-0.42, 0.42]) {
          b(0.5, 0.1, 0.1, "#b9bcc6", x, y, 0);
          b(0.14, 0.3, 0.3, y > 1 ? "#e2574c" : "#2b3040", x - 0.25, y - 0.1, 0);
          b(0.14, 0.3, 0.3, y > 1 ? "#e2574c" : "#2b3040", x + 0.25, y - 0.1, 0);
        }
      }
      return 1.45;
    },
  },
  // 테니스장
  tennis: {
    x: 7.6,
    z: 13.45,
    build: (b) => {
      b(1.2, 0.5, 0.5, "#3f8f5f", 0, 0, 0);
      b(0.5, 0.3, 0.1, "#2f6f47", 0, 0.1, 0.28);
      b(0.1, 0.6, 0.1, "#333333", 0.8, 0, 0);
      b(0.5, 0.6, 0.08, "#e2574c", 0.8, 0.6, 0);
      b(0.36, 0.46, 0.1, "#fdf6e3", 0.8, 0.67, 0);
      b(0.22, 0.22, 0.22, "#cde945", -0.3, 0.5, 0);
      return 1.25;
    },
  },
  lesson: {
    x: 9.9,
    z: 14.3,
    build: (b) => {
      legs(b, 0.7, 0.7, 0.5, "#5d6577");
      b(0.9, 0.6, 0.9, "#7b8496", 0, 0.5, 0);
      for (const [x, z] of [[-0.25, -0.2], [0.25, -0.2], [0, 0.05], [-0.25, 0.25], [0.25, 0.25]]) {
        b(0.22, 0.22, 0.22, "#cde945", x, 1.1, z);
      }
      return 1.35;
    },
  },
  // 벽에 건 것
  // (뒷벽은 통창이라, 벽에 거는 것은 모두 왼쪽 벽에 건다)
  schedule: {
    x: 0.06,
    z: 3.9,
    y: 2.5,
    side: true,
    build: (b) => {
      b(1.8, 1.2, 0.1, "#ffffff", 0, 0, 0);
      b(1.9, 0.18, 0.12, "#e2574c", 0, 1.2, 0);
      const cells = ["#7aa8f0", "#f2c230", "#8fcfa4", "#f08aa0", "#b9a4e6", "#7aa8f0", "#8fcfa4", "#f2c230"];
      cells.forEach((hex, i) => b(0.3, 0.22, 0.02, hex, -0.6 + (i % 4) * 0.4, 0.2 + Math.floor(i / 4) * 0.45, 0.06));
      return 1.4;
    },
  },
  place: {
    x: 0.06,
    z: 9.1,
    y: 2.5,
    side: true,
    build: (b) => {
      b(1.5, 1.1, 0.1, "#c9965c", 0, 0, 0);
      b(1.3, 0.9, 0.02, "#bfe3c0", 0, 0.1, 0.06);
      b(1.3, 0.1, 0.02, "#ffffff", 0, 0.5, 0.07);
      b(0.1, 0.9, 0.02, "#ffffff", 0.2, 0.1, 0.07);
      b(0.18, 0.25, 0.06, "#e2574c", -0.3, 0.65, 0.1);
      return 1.1;
    },
  },
  habit: {
    x: 0.06,
    z: 7.4,
    y: 2.6,
    side: true,
    build: (b) => {
      b(1.6, 1.1, 0.1, "#3f8f5f", 0, 0, 0);
      for (let i = 0; i < 10; i += 1) {
        b(0.2, 0.2, 0.02, i % 3 === 2 ? "#2f6f47" : "#f2c230", -0.56 + (i % 5) * 0.28, 0.25 + Math.floor(i / 5) * 0.4, 0.06);
      }
      return 1.1;
    },
  },
};

/** 화분 — 습관을 이어 갈수록 자란다. 0 새싹 · 1 작은 화분 · 2 큰 화분 · 3 꽃 핀 화분 */
function buildPlant(b: Put, stage: number) {
  b(0.5, 0.5, 0.5, "#c8744a", 0, 0, 0);
  if (stage <= 0) {
    b(0.08, 0.2, 0.08, "#57bd74", 0, 0.5, 0);
    b(0.26, 0.08, 0.12, "#57bd74", 0, 0.7, 0);
    return;
  }
  if (stage === 1) {
    b(0.5, 0.4, 0.5, "#4fae6a", 0, 0.5, 0);
    b(0.26, 0.26, 0.26, "#57bd74", 0, 0.9, 0);
    return;
  }
  b(0.9, 0.5, 0.9, "#4fae6a", 0, 0.5, 0);
  b(0.6, 0.5, 0.6, "#3f9a5a", 0, 1.0, 0);
  b(0.3, 0.3, 0.3, "#57bd74", 0, 1.5, 0);
  if (stage < 3) return;
  // 꽃: 잎 모서리마다 한 송이, 꼭대기에 한 송이
  const petals = ["#ffffff", "#fff3b0", "#ef6f6c", "#ffffff"];
  [[-0.4, 0.4], [0.4, 0.4], [0.4, -0.4], [-0.4, -0.4]].forEach(([x, z], i) => {
    b(0.2, 0.14, 0.2, petals[i], x, 0.96, z, 0.2);
    b(0.08, 0.05, 0.08, "#f2c230", x, 1.1, z);
  });
  b(0.22, 0.14, 0.22, "#fff3b0", 0, 1.8, 0, 0.25);
  b(0.08, 0.05, 0.08, "#ef6f6c", 0, 1.94, 0);
}

/** 기록이 방에 남기는 흔적 — 숫자가 없으면(그 서비스를 안 쓰면) 그리지 않는다 */
export type RoomTraces = {
  /** 이번 주 운동한 날 수 → 선반 위 트로피 (최대 7개) */
  trophies?: number;
  /** 화분 단계 0~3 (습관 연속 달성 일수로 정한다) */
  plant?: number;
  /** 이번 달 가계부를 쓴 날 수 → 책상 위 동전 (최대 30개) */
  coins?: number;
};
// 트로피 선반 자리 — 방 오른쪽 가장자리, 화분 위쪽
const SHELF = { x: 9.35, z: 6.3 };
const MAX_TROPHIES = 7;
const MAX_COINS = 30;

// 꾸미기 소품 — 가구와 겹치지 않는 자리
const PROP_SLOTS: Record<PropId, Omit<Slot, "build"> & { build: (b: Put) => void }> = {
  // 통창 — 뒷벽을 거의 다 차지하는 큰 창. 창밖 풍경(하늘·해·구름·산·바다·도시)도 얇은 네모로 그린다
  window: {
    x: 6.45,
    z: 0.06,
    y: 0.45,
    build: (b) => {
      b(6.7, 4.05, 0.08, "#ffffff", 0, -0.1, 0); // 창틀
      b(6.5, 1.55, 0.02, "#9fd2ff", 0, 2.3, 0.05, 0.3); // 하늘 (위에서 아래로 옅어진다)
      b(6.5, 0.9, 0.02, "#c4e5ff", 0, 1.4, 0.05, 0.3);
      b(6.5, 0.7, 0.02, "#ffe3c2", 0, 0.7, 0.05, 0.35); // 수평선의 노을빛
      b(6.5, 0.7, 0.02, "#7fbfe6", 0, 0, 0.05, 0.25); // 바다
      for (const [x, w] of [[-2.2, 1.1], [0.2, 0.8], [1.6, 1.3], [-0.9, 0.5]]) b(w, 0.05, 0.02, "#d6f0ff", x, 0.15 + (x + 3) * 0.08, 0.06); // 물결
      b(0.75, 0.75, 0.02, "#fff3b0", 1.7, 2.75, 0.06, 0.8); // 해
      for (const [x, y, w] of [[-2.1, 3.1, 1.3], [-1.75, 3.3, 0.7], [0.1, 2.55, 1.0], [0.45, 2.72, 0.5], [2.6, 2.1, 0.8]]) {
        b(w, 0.2, 0.02, "#ffffff", x, y, 0.065, 0.2); // 구름
      }
      // 먼 산 (층층이 좁아진다)
      for (const [x, hex, s] of [[-2.0, "#a9c1e3", 1], [-0.4, "#93aed8", 0.75]] as [number, string, number][]) {
        b(2.6 * s, 0.4, 0.02, hex, x, 0.7, 0.07);
        b(1.8 * s, 0.35, 0.02, hex, x, 1.1, 0.07);
        b(1.0 * s, 0.3, 0.02, hex, x, 1.45, 0.07);
        b(0.4 * s, 0.2, 0.02, "#ffffff", x, 1.75, 0.07); // 눈 덮인 꼭대기
      }
      // 도시: 키가 다른 건물과 켜진 창
      for (const [x, w, h] of [[1.3, 0.5, 1.0], [1.85, 0.4, 1.5], [2.3, 0.45, 0.8], [2.8, 0.5, 1.8]]) {
        b(w, h, 0.02, "#6f86b8", x, 0.7, 0.075);
        for (let wy = 0.2; wy < h - 0.15; wy += 0.3) b(0.1, 0.1, 0.02, "#ffe38a", x - 0.08, 0.7 + wy, 0.08, 0.7);
      }
      b(0.5, 0.1, 0.02, "#ffffff", -0.5, 0.32, 0.07); // 돛단배
      b(0.1, 0.34, 0.02, "#ef6f6c", -0.5, 0.42, 0.07);
      for (const x of [-1.1, 1.1]) b(0.07, 3.85, 0.04, "#ffffff", x, 0, 0.1); // 창살은 세로 두 줄만
      // 커튼: 나무 봉에 건 연노랑 천 두 폭 (주름은 한 톤 진한 줄)
      b(7.0, 0.09, 0.09, "#8a5a2b", 0, 3.98, 0.16);
      for (const side of [-1, 1]) {
        b(0.62, 3.95, 0.1, "#f6dc8c", side * 3.05, 0.02, 0.16);
        for (const fold of [-0.18, 0.02, 0.2]) b(0.05, 3.95, 0.02, "#e9c96a", side * 3.05 + fold, 0.02, 0.22);
        b(0.16, 0.16, 0.16, "#8a5a2b", side * 3.5, 3.94, 0.16);
      }
    },
  },
  plant: {
    x: 9.4,
    z: 9.4,
    build: (b) => buildPlant(b, 2),
  },
  // 스탠드 — 창가 오른쪽 구석 (트리를 가리지 않는 자리)
  lamp: {
    x: 9.45,
    z: 2.45,
    build: (b) => {
      b(0.5, 0.1, 0.5, "#a87a45", 0, 0, 0);
      b(0.1, 2, 0.1, "#c9965c", 0, 0.1, 0);
      b(0.74, 0.12, 0.74, "#fff3d6", 0, 1.95, 0, 0.5);
      b(0.62, 0.42, 0.62, "#ffe9a8", 0, 2.07, 0, 0.7);
    },
  },
  // 책장 — 방 앞쪽 가장자리. 뒤판이 없어 어느 쪽에서 봐도 책등이 보인다
  books: {
    x: 2.7,
    z: 9.5,
    build: (b) => {
      for (const x of [-0.8, 0.8]) b(0.1, 1.56, 0.46, "#c9965c", x, 0, 0);
      for (const y of [0, 0.5, 1.0, 1.5]) b(1.7, 0.08, 0.46, "#dcb07a", 0, y, 0);
      const spines = ["#e2574c", "#5b8def", "#6fb37a", "#f2c230", "#b9a4e6", "#f6b98a", "#7fd0c8", "#f08a6c"];
      [0.08, 0.58, 1.08].forEach((y, row) => {
        let x = -0.7;
        for (let i = 0; x < 0.6; i += 1) {
          const w = 0.12 + ((i + row) % 3) * 0.03;
          b(w, 0.28 + ((i * 2 + row) % 3) * 0.05, 0.36, spines[(i + row * 3) % spines.length], x + w / 2, y, 0);
          x += w + 0.02;
        }
      });
      b(0.22, 0.2, 0.22, "#ffffff", -0.45, 1.58, 0); // 책장 위 작은 화분
      b(0.16, 0.2, 0.16, "#57bd74", -0.45, 1.78, 0);
      b(0.3, 0.06, 0.24, "#5b8def", 0.35, 1.58, 0); // 눕혀 둔 책 두 권
      b(0.26, 0.06, 0.22, "#f2c230", 0.37, 1.64, 0);
    },
  },
  frame: {
    x: 0.06,
    z: 5.75,
    y: 2.8,
    side: true,
    build: (b) => {
      b(1, 1, 0.1, "#f2c230", 0, 0, 0);
      b(0.8, 0.8, 0.02, "#7aa8f0", 0, 0.1, 0.06);
      b(0.5, 0.3, 0.03, "#3f8f5f", -0.1, 0.1, 0.07);
      b(0.2, 0.2, 0.03, "#fff3b0", 0.2, 0.6, 0.07);
    },
  },
  cat: {
    x: 3.6,
    z: 6.6,
    build: (b) => {
      b(0.5, 0.35, 0.8, "#f2a65a", 0, 0.12, 0);
      for (const sx of [-0.17, 0.17]) for (const sz of [-0.28, 0.28]) b(0.12, 0.12, 0.12, "#f2a65a", sx, 0, sz);
      b(0.45, 0.4, 0.4, "#f2a65a", 0, 0.35, 0.45);
      b(0.12, 0.15, 0.1, "#d98a3e", -0.15, 0.75, 0.5);
      b(0.12, 0.15, 0.1, "#d98a3e", 0.15, 0.75, 0.5);
      b(0.1, 0.5, 0.1, "#d98a3e", 0, 0.3, -0.45);
      b(0.06, 0.06, 0.02, "#222222", -0.1, 0.55, 0.66);
      b(0.06, 0.06, 0.02, "#222222", 0.1, 0.55, 0.66);
      b(0.08, 0.05, 0.02, "#ff9fa8", -0.17, 0.46, 0.66);
      b(0.08, 0.05, 0.02, "#ff9fa8", 0.17, 0.46, 0.66);
      b(0.16, 0.1, 0.04, "#fff3dc", 0, 0.4, 0.66);
      b(0.06, 0.04, 0.02, "#e58a7a", 0, 0.47, 0.69);
    },
  },
  // 크리스마스 트리 — 다섯 단, 단마다 눈 테두리와 오너먼트, 발치에 선물
  tree: {
    x: 1.5,
    z: 1.5,
    build: (b) => {
      b(2.6, 0.08, 2.6, "#e2574c", 0, 0, 0); // 빨간 깔개
      b(2.2, 0.1, 2.2, "#fff6e6", 0, 0.02, 0);
      b(0.4, 0.5, 0.4, "#8a5a2b", 0, 0, 0);
      const balls = ["#e2574c", "#f2c230", "#7aa8f0", "#ffffff", "#f08aa0", "#b9a4e6"];
      const tiers = [2.0, 1.65, 1.3, 0.95, 0.6];
      tiers.forEach((w, i) => {
        const y = 0.5 + i * 0.55;
        b(w, 0.5, w, i % 2 ? "#37a05a" : "#2f8f4f", 0, y, 0);
        b(w + 0.08, 0.07, w + 0.08, "#ffffff", 0, y + 0.5, 0); // 눈
        // 오너먼트: 보이는 두 면(앞·오른쪽)에 단마다 두세 개씩
        const n = i < 2 ? 3 : 2;
        for (let k = 0; k < n; k += 1) {
          const at = -w / 2 + (w * (k + 0.5)) / n;
          b(0.17, 0.17, 0.1, balls[(i + k) % 6], at, y + 0.12 + (k % 2) * 0.14, w / 2 + 0.03, 0.35);
          b(0.1, 0.17, 0.17, balls[(i + k + 3) % 6], w / 2 + 0.03, y + 0.2 - (k % 2) * 0.12, at, 0.35);
        }
      });
      b(0.14, 0.3, 0.14, "#f2c230", 0, 3.3, 0); // 꼭대기 별
      b(0.42, 0.14, 0.14, "#ffd84d", 0, 3.48, 0, 0.9);
      b(0.14, 0.42, 0.14, "#ffd84d", 0, 3.34, 0, 0.9);
      // 선물 상자
      b(0.5, 0.4, 0.5, "#e2574c", 0.75, 0.1, 1.0);
      b(0.52, 0.1, 0.12, "#fff3b0", 0.75, 0.5, 1.0);
      b(0.12, 0.42, 0.52, "#fff3b0", 0.75, 0.1, 1.0);
      b(0.4, 0.3, 0.4, "#5b8def", 1.0, 0.1, 0.35);
      b(0.1, 0.32, 0.42, "#ffffff", 1.0, 0.1, 0.35);
      b(0.36, 0.26, 0.36, "#3f9a5a", 0.2, 0.1, 1.05);
      b(0.38, 0.08, 0.1, "#f2c230", 0.2, 0.36, 1.05);
    },
  },
};

/** 발 디딜 수 없는 자리 — 가구 가운데 기준 [가운데 x, 가운데 z, 너비, 깊이]. 없는 가구(체중계 등 낮은 것)는 밟고 지나간다 */
type Rect = [number, number, number, number];
const FEET: Partial<Record<ServiceId, Rect[]>> = {
  "account-book": [[0, 0, 2.3, 1.2]],
  overtime: [[0, 0, 2.3, 1.2]],
  "gift-log": [[0, 0, 1.1, 1.1]],
  game: [[0, 0.15, 1.1, 1.4]],
  daily: [[0, 0, 1.7, 3.1], [1.3, -1.1, 0.8, 0.8]],
  inbody: [[0, 0, 0.9, 1.0]],
  muscle: [[0, 0, 1.2, 0.4]],
  meeting: [[0, 0, 1.9, 1.9], [-1.4, 0, 0.5, 0.5], [1.4, 0, 0.5, 0.5]],
  calc: [[0, 0, 1.2, 0.8]],
  travel: [[0, 0, 0.95, 0.55]],
  workout: [[0, 0, 1.95, 0.65]],
  tennis: [[0, 0, 1.2, 0.5], [0.8, 0, 0.5, 0.15]],
  lesson: [[0, 0, 0.9, 0.9]],
};
const PROP_FEET: Partial<Record<PropId, Rect[]>> = {
  plant: [[0, 0, 0.9, 0.9]],
  lamp: [[0, 0, 0.5, 0.5]],
  books: [[0, 0, 1.8, 0.56]],
  cat: [[0, 0, 0.5, 0.9]],
  tree: [[0, 0, 2.2, 2.2]],
};

/** 가구 기준 네모를 방 기준으로 옮긴다 (side 면 90도 돌아 있다) */
const toWorld = (slot: Omit<Slot, "build">, [cx, cz, w, d]: Rect): Rect =>
  slot.side ? [slot.x + cz, slot.z - cx, d, w] : [slot.x + cx, slot.z + cz, w, d];

/** 점에서 네모까지의 거리 (안이면 0) */
const gap = (x: number, z: number, [cx, cz, w, d]: Rect) =>
  Math.hypot(Math.max(Math.abs(x - cx) - w / 2, 0), Math.max(Math.abs(z - cz) - d / 2, 0));

// 마당 — 방 바깥 잔디 위. 걸어 다니는 범위(0.4 ~ WORLD) 밖에만 나무를 심는다
const WORLD_X = 26.5;
const WORLD_Z = 24.5;
const TREES: [number, number, number][] = [
  [-3.2, -2.6, 1], [4.2, -3.8, 1.25], [12.6, -3.2, 1], [21, -3.6, 1.1], [-3.8, 6.2, 1.2], [-3.4, 12.4, 0.9],
  [-3.6, 21.5, 1.1], [29, 3.5, 1], [28.8, 11.5, 1.2], [29, 21, 1], [8, 27, 1.1], [19, 27.5, 0.9],
];
// 섬(땅) 넓이 — 걸어 다니는 범위와 나무를 다 담고, 4칸 바둑판이 딱 떨어지게
const LAND = { x: -6, z: -6, w: 40, d: 36 };
const FLOWERS: [number, number, string][] = [
  [11.5, 1.5, "#ff9fb2"], [11.8, 8.6, "#ffd66b"], [12, 11.2, "#ffffff"], [1.5, 11.6, "#b9a4e6"],
  [3.2, 12.2, "#ffd66b"], [11.2, 15, "#ff9fb2"], [11.6, 19.5, "#ffffff"], [11.4, 22.6, "#b9a4e6"],
  [22.5, 10.8, "#ff9fb2"], [18, 11.2, "#ffffff"], [24, 3, "#ffd66b"], [23.5, 7.5, "#ff9fb2"],
  [-1.8, 9.4, "#ffd66b"], [7.6, -1.9, "#ff9fb2"], [26, 11.8, "#b9a4e6"], [2.4, 23, "#ffd66b"],
];

/** 장소 — 가운데(화면이 맞춰 서는 곳), 버튼으로 옮겨 갈 때 서는 자리, 넓이 [x0, z0, x1, z1] */
export type PlaceId = "room" | "gym" | "tennis" | "airport";
const PLACES: Record<PlaceId, { c: [number, number]; at: [number, number]; box: Rect }> = {
  room: { c: [SIZE / 2, SIZE / 2], at: [5.2, 7.6], box: [0, 0, SIZE, SIZE] },
  gym: { c: [17, 5], at: [16.4, 6.2], box: [13, 1, 21, 9] },
  tennis: { c: [5, 17], at: [2.6, 18.6], box: [0, 12.7, 10.3, 21.3] },
  airport: { c: [19.25, 18.25], at: [16.6, 17.8], box: [13, 13, 25.5, 23.5] },
};
const placeOf = (x: number, z: number) =>
  (Object.keys(PLACES) as PlaceId[]).find((id) => {
    const [x0, z0, x1, z1] = PLACES[id].box;
    return x >= x0 && x <= x1 && z >= z0 && z <= z1;
  }) ?? null;

/** 마당의 세 장소를 짓는다. y = 그리기만, f = 눌러서 걸어갈 수 있는 바닥, block = 못 지나가는 자리 */
function buildPlaces(y: Put, f: Put, block: (cx: number, cz: number, w: number, d: number) => void) {
  // 디딤돌: 방 → 헬스장 · 테니스장 · 공항
  for (const [sx, sz] of [[10.9, 5], [11.9, 5], [5, 10.9], [5, 11.9], [10.9, 10.9], [11.75, 11.75], [12.6, 12.6]]) {
    f(0.8, 0.05, 0.8, "#f1e9da", sx, 0, sz);
  }
  y(2.4, 0.14, 0.7, "#f4b6a6", 8.3, 0.42, 11.7); // 벤치
  for (const sx of [-1, 1]) y(0.14, 0.42, 0.6, "#e59d8c", 8.3 + sx, 0, 11.7);
  block(8.3, 11.7, 2.4, 0.7);
  y(0.14, 0.9, 0.14, "#8a6a4a", 11.3, 0, 6.7); // 우체통
  y(0.5, 0.4, 0.7, "#ef6f6c", 11.3, 0.9, 6.7);
  y(0.06, 0.3, 0.2, "#ffffff", 11.58, 1.05, 6.7);
  block(11.3, 6.7, 0.5, 0.7);

  // ── 헬스장 (x 13~21, z 1~9): 뒷벽 한 장, 방 쪽은 기둥 문만 세워 어디서든 걸어 들어온다 ──
  f(8, 0.06, 8, "#8b95ad", 17, 0, 5);
  for (let i = 0; i < 4; i += 1) for (let j = 0; j < 4; j += 1) if ((i + j) % 2) f(2, 0.07, 2, "#98a2b8", 14 + i * 2, 0, 2 + j * 2);
  y(8.3, 2.6, 0.3, "#eef2f7", 17, 0, 0.85);
  y(8.5, 0.2, 0.46, "#5b8def", 17, 2.6, 0.85);
  block(17, 0.85, 8.3, 0.3);
  for (const z of [3.9, 6.1]) {
    y(0.3, 2.3, 0.3, "#eef2f7", 12.85, 0, z); // 방 쪽 입구 기둥
    block(12.85, z, 0.3, 0.3);
  }
  y(0.34, 0.36, 2.6, "#5b8def", 12.85, 2.3, 5);
  y(3, 1.6, 0.05, "#bfe6f5", 19, 0.5, 1.03, 0.2); // 거울
  y(1.7, 0.6, 0.08, "#ef6f6c", 13.95, 1.75, 1.03); // 간판(덤벨 그림)
  y(0.7, 0.1, 0.02, "#ffffff", 13.95, 2.0, 1.08);
  for (const sx of [-1, 1]) y(0.16, 0.34, 0.02, "#ffffff", 13.95 + sx * 0.38, 1.88, 1.08);
  y(0.9, 0.25, 1.9, "#3d4354", 20.1, 0, 3.2); // 러닝머신
  y(0.7, 0.04, 1.5, "#22262f", 20.1, 0.25, 3.3);
  // 계기판은 보는 사람 쪽(앞)에 낮게 — 뛰는 캐릭터의 얼굴이 화면을 향한다
  for (const sx of [-1, 1]) y(0.08, 0.7, 0.08, "#b9bcc6", 20.1 + sx * 0.4, 0.25, 4.05);
  y(0.9, 0.24, 0.14, "#3d4354", 20.1, 0.9, 4.05);
  y(0.6, 0.14, 0.02, "#7fd4ff", 20.1, 0.95, 3.97, 0.6);
  block(20.1, 3.2, 0.9, 1.9);
  y(0.5, 0.45, 1.6, "#ef6f6c", 19.4, 0, 6.8); // 벤치프레스
  for (const sx of [-1, 1]) {
    y(0.1, 1.25, 0.1, "#555d70", 19.4 + sx * 0.6, 0, 6.2);
    y(0.12, 0.55, 0.55, "#2b3040", 19.4 + sx * 0.9, 0.86, 6.2);
  }
  y(2.1, 0.08, 0.08, "#c9ccd6", 19.4, 1.1, 6.2);
  block(19.4, 6.7, 2.1, 1.8);
  y(0.8, 0.05, 1.8, "#b9a4e6", 14.6, 0.06, 7.4); // 요가 매트
  for (const [kx, hex] of [[17.4, "#f2c230"], [17.9, "#5b8def"], [18.4, "#ef6f6c"]] as [number, string][]) {
    y(0.3, 0.28, 0.3, hex, kx, 0, 1.5); // 케틀벨
    y(0.2, 0.12, 0.08, "#2b3040", kx, 0.28, 1.5);
  }
  block(17.9, 1.5, 1.4, 0.4);
  y(0.5, 0.1, 1.5, "#3d4354", 14.4, 0, 3.6); // 실내 자전거 — 손잡이가 보는 사람 쪽(앞)
  y(0.14, 0.7, 0.7, "#ef6f6c", 14.4, 0.1, 4.1);
  y(0.16, 0.2, 0.2, "#ffffff", 14.4, 0.35, 4.1);
  y(0.1, 0.72, 0.1, "#b9bcc6", 14.4, 0.1, 3.2);
  y(0.36, 0.1, 0.42, "#2b3040", 14.4, 0.8, 3.2);
  y(0.1, 1.0, 0.1, "#b9bcc6", 14.4, 0.1, 3.85);
  y(0.62, 0.08, 0.08, "#2b3040", 14.4, 1.08, 3.85);
  y(0.52, 0.08, 0.14, "#555d70", 14.4, 0.32, 3.6);
  block(14.4, 3.6, 0.5, 1.5);
  y(0.45, 1, 0.45, "#ffffff", 20.5, 0, 8.5); // 물통
  y(0.34, 0.45, 0.34, "#9fd3ff", 20.5, 1, 8.5, 0.2);
  block(20.5, 8.5, 0.45, 0.45);

  // ── 테니스장 (x 0~10, z 13~21): 네트는 가운데(x = 5) ──
  f(10.6, 0.06, 8.6, "#7cc48a", 5, 0, 17);
  f(9, 0.07, 6, "#5aa7de", 5, 0, 17);
  for (const z of [14.04, 19.96]) f(9, 0.08, 0.08, "#ffffff", 5, 0, z);
  for (const x of [0.54, 2.8, 7.2, 9.46]) f(0.08, 0.08, 6, "#ffffff", x, 0, 17);
  f(4.4, 0.08, 0.07, "#ffffff", 5, 0, 17);
  for (const z of [13.8, 20.2]) y(0.14, 1, 0.14, "#555d70", 5, 0, z);
  y(0.06, 0.7, 6.4, "#ffffff", 5, 0.22, 17);
  y(0.1, 0.08, 6.4, "#e6e8ee", 5, 0.92, 17);
  block(5, 17, 0.2, 6.6);
  y(0.6, 1.2, 8.6, "#6fb37a", -0.45, 0, 17); // 울타리(생울타리)
  y(0.7, 0.14, 8.7, "#8fcf7c", -0.45, 1.2, 17);
  for (const [lx, lz] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) y(0.08, 1.5, 0.08, "#ffffff", 5 + lx, 0, 13.2 + lz); // 심판석
  y(0.75, 0.1, 0.75, "#ef6f6c", 5, 1.5, 13.2);
  y(0.75, 0.6, 0.08, "#ef6f6c", 5, 1.6, 12.86);
  block(5, 13.2, 0.75, 0.75);
  y(0.1, 1, 0.1, "#555d70", 2.2, 0, 13.2); // 점수판
  y(1.7, 0.9, 0.12, "#2b3040", 2.2, 1, 13.2);
  y(0.3, 0.5, 0.02, "#ffd84d", 1.75, 1.2, 13.27, 0.5);
  y(0.3, 0.5, 0.02, "#ffd84d", 2.65, 1.2, 13.27, 0.5);
  y(0.08, 0.08, 0.02, "#ffffff", 2.2, 1.55, 13.27);
  y(0.08, 0.08, 0.02, "#ffffff", 2.2, 1.3, 13.27);
  block(2.2, 13.2, 1.7, 0.2);
  for (const [bx, bz] of [[1.6, 15.2], [3.4, 19.1], [6.3, 15.8], [8.4, 18.6], [6.9, 20.5]]) y(0.16, 0.16, 0.16, "#cde945", bx, 0.07, bz);

  // ── 공항 (x 13~25.5, z 13~23.5): 청사 · 관제탑 · 활주로 위 비행기 ──
  f(12.5, 0.06, 10.5, "#c3c9d6", 19.25, 0, 18.25);
  f(12.5, 0.07, 2.8, "#7d8494", 19.25, 0, 20.5);
  for (let i = 0; i < 7; i += 1) f(0.9, 0.08, 0.14, "#ffffff", 13.9 + i * 1.8, 0, 22.2);
  f(12.5, 0.08, 0.08, "#ffd84d", 19.25, 0, 19.05);
  y(5, 2.4, 2.2, "#f4f6fa", 16, 0, 14.3); // 청사
  y(4.4, 1.3, 0.06, "#9fd3ff", 16, 0.75, 15.42, 0.25);
  y(5.3, 0.25, 2.5, "#5b8def", 16, 2.4, 14.3);
  y(0.9, 1.3, 0.08, "#4a5578", 16, 0, 15.43);
  y(1.5, 0.3, 0.08, "#ffd84d", 16, 2.08, 15.43, 0.3);
  block(16, 14.3, 5, 2.3);
  y(1, 4, 1, "#e6e8ee", 23.8, 0, 14); // 관제탑
  y(1.7, 0.9, 1.7, "#9fd3ff", 23.8, 4, 14, 0.25);
  y(1.9, 0.2, 1.9, "#ef6f6c", 23.8, 4.9, 14);
  y(0.08, 0.8, 0.08, "#555d70", 23.8, 5.1, 14);
  block(23.8, 14, 1, 1);
  y(5, 1, 1, "#ffffff", 20.5, 0.6, 20.5); // 비행기
  y(0.6, 0.8, 0.8, "#ffffff", 23.3, 0.68, 20.5);
  y(0.3, 0.32, 1.02, "#4a5578", 22.7, 1.2, 20.5);
  y(5.02, 0.14, 1.02, "#5b8def", 20.5, 0.9, 20.5);
  for (let i = 0; i < 6; i += 1) y(0.24, 0.2, 1.03, "#9fd3ff", 18.7 + i * 0.6, 1.2, 20.5);
  y(1.4, 0.14, 5, "#e6e8ee", 20.4, 0.85, 20.5);
  for (const z of [19.2, 21.8]) y(0.8, 0.42, 0.42, "#8a90a0", 20.6, 0.45, z);
  y(0.9, 1.2, 0.14, "#ef6f6c", 18.3, 1.6, 20.5);
  y(0.7, 0.12, 2.2, "#e6e8ee", 18.25, 1.5, 20.5);
  y(0.2, 0.6, 0.2, "#333333", 22.2, 0, 20.5);
  for (const z of [20.1, 20.9]) y(0.2, 0.6, 0.2, "#333333", 19.8, 0, z);
  block(20.7, 20.5, 5.8, 1.1);
  block(20.4, 20.5, 1.4, 5);
  y(0.08, 1.8, 0.08, "#8a90a0", 25, 0, 17); // 바람 자루
  y(0.7, 0.26, 0.26, "#ff8a3d", 25.35, 1.55, 17);
  y(1.3, 0.14, 0.7, "#555d70", 19.6, 0.2, 16.3); // 짐수레
  y(0.5, 0.42, 0.55, "#ef6f6c", 19.3, 0.34, 16.3);
  y(0.5, 0.55, 0.55, "#5b8def", 19.9, 0.34, 16.3);
  for (const sx of [-1, 1]) y(0.16, 0.2, 0.16, "#333333", 19.6 + sx * 0.5, 0, 16.3);
  block(19.6, 16.3, 1.3, 0.7);
}

const BULBS = ["#ff8f8f", "#ffd66b", "#8fd6a4", "#8fb8ff", "#d2a8f5"];

// 헬스장 기구 — 그 옆에 가만히 서면 운동 동작을 한다 [x, z, 닿는 거리, 동작]
export type Move =
  | "run" | "bike" | "press" | "curl" | "swing" | "stretch" // 헬스장
  | "pet" | "love" | "clap" | "weigh" | "yawn" | "coin" | "wave" | "sleep" | "cheer" // 방
  | "bye" // 공항
  | "rally"; // 테니스장 (버튼으로 시작)
const GYM_SPOTS: [number, number, number, Move][] = [
  [20.1, 3.2, 1.7, "run"], // 러닝머신
  [14.4, 3.6, 1.3, "bike"], // 실내 자전거
  [19.4, 6.7, 1.6, "press"], // 벤치프레스
  [15.6, 1.75, 1.5, "curl"], // 덤벨 선반
  [17.9, 1.5, 1.1, "swing"], // 케틀벨
  [14.6, 7.4, 0.9, "stretch"], // 요가 매트
];

const WALK_SPEED = 5.4; // 1초에 가는 칸 수
const ME_R = 0.28; // 캐릭터 몸 둘레
const YAW0 = Math.PI / 4;
const PITCH0 = 0.58;

export type RoomLabel = { key: ServiceId; x: number; y: number };

export type RoomScene = {
  /** 놓을 가구(서비스)와 꾸미기를 바꾸고 다시 그린다 */
  update: (keys: ServiceId[], decor: RoomDecor, traces?: RoomTraces) => void;
  /** 가구마다 이름표를 띄울 화면 위치 (host 왼쪽 위 기준 px) */
  labels: () => RoomLabel[];
  /** 캐릭터 머리 위 화면 위치 */
  me: () => { x: number; y: number };
  /** 고른 가구를 한 번 콩 뛰게 한다 */
  pulse: (key: ServiceId) => void;
  /** 돌리고 확대한 것을 처음 모습으로 */
  resetView: () => void;
  /** 캐릭터와 화면을 그 장소로 옮긴다 */
  goTo: (place: PlaceId) => void;
  /** 지금 이 방에서 찾을 수 있는 동작들 (놓인 가구에 따라 달라진다) */
  moves: () => Move[];
  /** 랠리 상대 머리 위 화면 위치 */
  pal: () => { x: number; y: number };
  /** 테니스장에서 랠리를 시작(true)하거나 그만둔다(false) */
  rally: (on: boolean) => void;
  dispose: () => void;
};

type SceneOptions = {
  onPick: (key: ServiceId) => void;
  /** 다시 그릴 때마다. cameraMoved 가 false 면 캐릭터만 움직인 것 — 가구 이름표 자리는 그대로다 */
  onDraw: (cameraMoved: boolean) => void;
  /** 캐릭터가 서 있는 장소가 바뀌었을 때 (어느 장소도 아니면 null) */
  onPlace: (place: PlaceId | null) => void;
  /** 캐릭터 바로 옆 가구가 바뀌었을 때 (옆에 아무것도 없으면 null) — Enter 로 바로 기록할 대상 */
  onNear: (key: ServiceId | null) => void;
  /** 동작을 시작했을 때 (가구·기구 옆에 멈춰 섰다) */
  onMove: (move: Move) => void;
  /** 랠리 진행 — playing: 방금 count 번째를 쳤다, over: 놓쳤다, idle: 그만뒀다 */
  onRally: (info: { state: "idle" | "playing" | "over"; count: number }) => void;
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const easeOutBack = (k: number) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;

/** 방을 세운다. 3D 를 못 그리는 브라우저면 null (MyRoomBoard 가 목록으로 대신 보여 준다). */
export function createRoomScene(host: HTMLElement, opts: SceneOptions): RoomScene | null {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch {
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const canvas = renderer.domElement;
  canvas.style.display = "block";
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  canvas.style.touchAction = "none"; // 끌기·두 손가락 확대를 방이 직접 받는다
  host.appendChild(canvas);

  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-8, 8, 6, -6, 0.1, 300);
  const center = new THREE.Vector3(SIZE / 2, 1.3, SIZE / 2);
  let yaw = YAW0;
  let pitch = PITCH0;
  let zoom = 1;

  // 두 벽이 회색으로 가라앉지 않게: 둘레 빛을 넉넉히 주고 해는 벽 두 장을 비슷하게 비추는 쪽에 둔다
  const sun = new THREE.DirectionalLight("#fff3e0", 1.8);
  sun.position.set(SIZE / 2 + 11.5, 14, SIZE / 2 + 9);
  sun.target.position.set(SIZE / 2, 0, SIZE / 2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 70 });
  sun.shadow.camera.updateProjectionMatrix();
  scene.add(new THREE.HemisphereLight("#ffffff", "#e8dfd2", 2.0), sun, sun.target);

  const unit = new THREE.BoxGeometry(1, 1, 1);
  const mats = new Map<string, THREE.MeshStandardMaterial>();
  const mat = (hex: string, glow = 0) => {
    const k = `${hex}/${glow}`;
    let m = mats.get(k);
    if (!m) {
      m = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.85, metalness: 0 });
      if (glow > 0) {
        m.emissive = new THREE.Color(hex);
        m.emissiveIntensity = glow;
      }
      mats.set(k, m);
    }
    return m;
  };
  /** parent 안에 상자 하나 — (x, z) 가운데, y 는 바닥 높이 */
  const putIn = (parent: THREE.Object3D, mark?: "floor"): Put => (w, h, d, hex, x, y, z, glow = 0) => {
    const m = new THREE.Mesh(unit, mat(hex, glow));
    m.scale.set(w, h, d);
    m.position.set(x, y + h / 2, z);
    m.castShadow = !mark; // 바닥·잔디는 그림자를 받기만 한다
    m.receiveShadow = true;
    if (mark) m.userData.floor = true;
    parent.add(m);
  };

  // ── 캐릭터 — 방을 다시 세워도 그대로 남는다. 팔다리 순서: 왼다리·오른다리·왼팔·오른팔(라켓) ──
  function person(shirt: string, hat: string, pom: string, girl = false) {
    const g = new THREE.Group();
    const parts: THREE.Group[] = [];
    const b = putIn(g);
    const limb = (x: number, y: number, w: number, h: number, d: number, hex: string, tip: string) => {
      const part = new THREE.Group();
      part.position.set(x, y, 0);
      putIn(part)(w, h, d, hex, 0, -h, 0);
      putIn(part)(w + 0.02, 0.1, d + 0.02, tip, 0, -h, 0);
      g.add(part);
      parts.push(part);
    };
    const leg = girl ? "#ffe6d2" : "#4a5578"; // 치마 아래는 맨다리 + 갈색 구두
    const shoe = girl ? "#b98a5e" : "#fff3dc";
    limb(-0.14, 0.36, 0.2, 0.36, 0.22, leg, shoe);
    limb(0.14, 0.36, 0.2, 0.36, 0.22, leg, shoe);
    limb(-0.35, 0.82, 0.14, 0.4, 0.18, shirt, "#ffd9b8");
    limb(0.35, 0.82, 0.14, 0.4, 0.18, shirt, "#ffd9b8");
    b(0.56, 0.5, 0.36, shirt, 0, 0.34, 0); // 몸
    // 얼굴 — 크기가 다른 네모 세 장을 겹쳐 턱과 모서리를 깎은 것처럼 둥글게
    b(0.64, 0.62, 0.58, "#ffd9b8", 0, 0.84, 0);
    b(0.74, 0.46, 0.58, "#ffd9b8", 0, 0.92, 0);
    b(0.72, 0.5, 0.64, "#ffd9b8", 0, 0.9, 0);
    const hair = girl ? "#4a3028" : "#6b4a35";
    const cap = new THREE.Group(); // 산타 모자 — 테니스장에서는 벗고 흰 챙을 쓴다
    g.add(cap);
    const skirt = new THREE.Group(); // 헬스장에서는 벗는다 (레깅스가 보이게)
    g.add(skirt);
    b(0.78, 0.14, 0.4, hair, 0, 1.34, 0.14); // 앞머리
    if (girl) {
      putIn(skirt)(0.6, 0.22, 0.44, shirt, 0, 0.2, 0); // 치마 (아래로 퍼진다)
      putIn(skirt)(0.72, 0.16, 0.52, shirt, 0, 0.1, 0);
      b(0.2, 0.08, 0.02, "#ffffff", 0, 0.7, 0.19); // 옷깃
      b(0.82, 0.24, 0.7, hair, 0, 1.4, 0); // 정수리
      b(0.82, 1.0, 0.18, hair, 0, 0.46, -0.3); // 어깨 아래로 내려오는 긴 생머리
      for (const sx of [-1, 1]) b(0.16, 0.9, 0.52, hair, sx * 0.42, 0.56, -0.04); // 얼굴을 감싸는 옆머리
      const c = putIn(cap);
      c(0.92, 0.17, 0.8, "#ffffff", 0, 1.5, 0); // 흰 테
      c(0.8, 0.18, 0.68, hat, 0, 1.67, 0); // 빨간 층층
      c(0.62, 0.17, 0.52, hat, 0.05, 1.85, 0);
      c(0.42, 0.15, 0.36, hat, 0.12, 2.02, 0);
      c(0.22, 0.2, 0.22, pom, 0.3, 2.08, 0); // 옆으로 넘어간 방울
    } else {
      b(0.78, 0.5, 0.16, hair, 0, 0.98, -0.28); // 뒷머리
      b(0.82, 0.2, 0.7, hat, 0, 1.44, 0); // 털모자
      b(0.62, 0.18, 0.5, hat, 0, 1.64, 0);
      b(0.22, 0.2, 0.22, pom, 0, 1.82, 0);
    }
    for (const sx of [-1, 1]) {
      b(0.1, girl ? 0.16 : 0.13, 0.02, "#22222a", sx * 0.17, 1.07, 0.325); // 눈
      b(0.04, 0.05, 0.02, "#ffffff", sx * 0.17 - 0.02, girl ? 1.17 : 1.14, 0.33); // 눈빛
      b(girl ? 0.15 : 0.14, 0.07, 0.02, girl ? "#f7a8b0" : "#ff9fa8", sx * 0.28, 0.96, 0.325); // 볼
    }
    b(0.1, 0.04, 0.02, "#c96a5a", 0, 0.96, 0.325); // 입
    // 라켓 — 오른손에 쥐고, 랠리할 때만 보인다
    const racket = new THREE.Group();
    const r = putIn(racket);
    r(0.08, 0.08, 0.5, "#3d4354", 0.06, -0.44, 0.3); // 손잡이
    // 머리: 크기가 다른 네모 세 장을 겹쳐 모서리를 깎은 것처럼 둥글게 (가운데 높이 -0.4)
    for (const [h, d] of [[0.76, 0.4], [0.62, 0.62], [0.4, 0.76]]) {
      r(0.1, h, d, "#ef6f6c", 0.06, -0.4 - h / 2, 0.9); // 테
      r(0.12, h - 0.16, d - 0.16, "#fdf6e3", 0.06, -0.4 - (h - 0.16) / 2, 0.9); // 줄
    }
    racket.visible = false;
    parts[3].add(racket);
    // 덤벨 — 양손에 하나씩, 덤벨 선반 앞에서 운동할 때만 보인다
    const bells = [parts[2], parts[3]].map((arm) => {
      const bell = new THREE.Group();
      const d = putIn(bell);
      d(0.34, 0.06, 0.06, "#c9ccd6", 0, -0.5, 0.02);
      for (const sx of [-1, 1]) d(0.1, 0.2, 0.2, "#ef6f6c", sx * 0.17, -0.57, 0.02);
      bell.visible = false;
      arm.add(bell);
      return bell;
    });
    // 장소마다 갈아입는 옷 — 테니스장: 산타 모자를 벗고 원피스·신발·챙 모두 흰색 / 헬스장: 민트 운동복 + 검은 레깅스 + 흰 운동화
    const visor = new THREE.Group();
    putIn(visor)(0.86, 0.07, 0.34, "#ffffff", 0, 1.36, 0.42);
    visor.visible = false;
    g.add(visor);
    const dress: THREE.Mesh[] = [];
    const ribbon: THREE.Mesh[] = []; // 남편의 털모자 (테니스장에서 흰색으로)
    const shoes: THREE.Mesh[] = [];
    const legs: THREE.Mesh[] = [];
    g.traverse((node) => {
      if (!(node instanceof THREE.Mesh) || node.parent === visor) return;
      if (node.material === mat(shirt)) dress.push(node);
      else if (node.material === mat(hat) && node.parent !== cap) ribbon.push(node);
      else if (node.material === mat(shoe)) shoes.push(node);
      else if (node.material === mat(leg)) legs.push(node);
    });
    const wear = (look: "home" | "tennis" | "gym") => {
      const paint = (list: THREE.Mesh[], hex: string) => list.forEach((mesh) => (mesh.material = mat(hex)));
      paint(dress, look === "tennis" ? "#ffffff" : look === "gym" ? "#8fd6c0" : shirt);
      paint(ribbon, look === "home" ? hat : "#ffffff");
      paint(shoes, look === "home" ? shoe : "#ffffff");
      cap.visible = look !== "tennis";
      paint(legs, look === "gym" ? "#3d4354" : leg);
      visor.visible = look === "tennis";
      skirt.visible = look !== "gym";
    };
    return { g, parts, racket, bells, wear };
  }
  /** 걷는 모양 — 팔다리를 앞뒤로 */
  const stride = (parts: THREE.Group[], swing: number) => {
    parts[0].rotation.x = swing;
    parts[1].rotation.x = -swing;
    parts[2].rotation.x = -swing;
    parts[3].rotation.x = swing;
  };
  const mine = person("#e9d6b8", "#e2574c", "#ffffff", true); // 베이지 원피스 + 긴 생머리 + 산타 모자
  const me = mine.g;
  me.position.set(5.2, 0, 7.6);
  me.rotation.y = YAW0;
  // 남편 — 평소에는 방에 있고, 내가 테니스장에 가면 테니스복으로 갈아입고 건너편 코트에 와 있다
  const pal = person("#6aa5f2", "#4a5578", "#ffffff");
  const PAL_ROOM = { x: 7.1, z: 7.2 };
  const PAL_COURT = { x: 7.6, z: 17 };
  let palHome = PAL_ROOM;
  function palGoes(court: boolean) {
    palHome = court ? PAL_COURT : PAL_ROOM;
    pal.g.position.set(palHome.x, 0, palHome.z);
    pal.g.rotation.y = court ? -Math.PI / 2 : YAW0;
    pal.wear(court ? "tennis" : "home");
  }
  palGoes(false);
  const ball = new THREE.Mesh(unit, mat("#cde945", 0.35));
  ball.scale.setScalar(0.2);
  ball.castShadow = true;
  ball.visible = false;
  const spot = new THREE.Mesh(unit, mat("#ffd84d", 0.5)); // 공이 떨어질 자리
  spot.scale.set(0.8, 0.02, 0.8);
  spot.visible = false;
  // 머리 위로 떠오르는 작은 그림 — 하트(쓰다듬기·남편) · 동전 · 별
  const emote = new THREE.Group();
  const emotes = { heart: new THREE.Group(), coin: new THREE.Group(), star: new THREE.Group() };
  {
    const h = putIn(emotes.heart);
    for (const sx of [-1, 1]) h(0.18, 0.14, 0.1, "#ff6f7d", sx * 0.12, 0.2, 0, 0.4);
    h(0.46, 0.14, 0.1, "#ff6f7d", 0, 0.08, 0, 0.4);
    h(0.28, 0.1, 0.1, "#ff6f7d", 0, -0.02, 0, 0.4);
    h(0.12, 0.1, 0.1, "#ff6f7d", 0, -0.12, 0, 0.4);
    putIn(emotes.coin)(0.26, 0.26, 0.08, "#ffcf4d", 0, 0, 0, 0.5);
    putIn(emotes.coin)(0.12, 0.12, 0.1, "#fff3b0", 0, 0.07, 0, 0.5);
    putIn(emotes.star)(0.4, 0.13, 0.1, "#ffd84d", 0, 0.13, 0, 0.8);
    putIn(emotes.star)(0.13, 0.4, 0.1, "#ffd84d", 0, 0, 0, 0.8);
    emote.add(emotes.heart, emotes.coin, emotes.star);
    emote.visible = false;
  }
  scene.add(me, pal.g, ball, spot, emote);

  let root = new THREE.Group();
  scene.add(root);
  let anchors: { key: ServiceId; at: THREE.Vector3 }[] = [];
  let groups = new Map<ServiceId, THREE.Group>();
  let walls: Rect[] = []; // 못 지나가는 자리 (가구·소품)
  let spots: [number, number, number, Move][] = []; // 옆에 멈춰 서면 동작이 나오는 자리
  let cat: THREE.Group | null = null;
  let nearby: { key: ServiceId; rects: Rect[]; reach: number }[] = [];
  const popAt = new Map<string, number>(); // 한 번 '뿅' 하고 나온 것 → 그 '뿅'이 시작한 시각

  // ── 움직임: 필요할 때만 돌고, 끝나면 멈춘다 ──
  type Tween = { t0: number; dur: number; step: (k: number) => void };
  let tweens: Tween[] = [];
  const held = new Set<string>();
  let goal: { x: number; z: number } | null = null;
  let path: { x: number; z: number }[] = []; // goal 다음에 들를 자리들
  let stuck = 0;
  let jump = 0; // 위로 가는 빠르기 (0 이면 땅)
  let phase = 0;
  let lastNear: ServiceId | null = null;
  let raf = 0;
  let last = 0;
  let disposed = false;

  const blocked = (x: number, z: number) =>
    (palHome === PAL_ROOM && Math.hypot(x - PAL_ROOM.x, z - PAL_ROOM.z) < 0.6) ||
    x < ME_R + 0.1 || z < ME_R + 0.1 || x > WORLD_X || z > WORLD_Z ||
    walls.some((rect) => gap(x, z, rect) < ME_R);
  // 화면이 보는 곳 — 캐릭터가 있는 장소의 가운데로 부드럽게 따라간다
  const cam = center.clone();
  let lastPlace: PlaceId | null = "room";

  /** 눌러 둔 자리까지 가구를 돌아서 가는 길. 그 자리가 막혀 있으면 갈 수 있는 가장 가까운 곳까지 */
  function route(tx: number, tz: number) {
    const cell = 0.25;
    const n = Math.floor(WORLD_X / cell) + 1;
    const rows = Math.floor(WORLD_Z / cell) + 1;
    const at = (i: number) => ({ x: (i % n) * cell, z: Math.floor(i / n) * cell });
    const start = clamp(Math.round(me.position.z / cell), 0, rows - 1) * n + clamp(Math.round(me.position.x / cell), 0, n - 1);
    const from = new Map<number, number>([[start, -1]]);
    const queue = [start];
    let best = start;
    let bestGap = Infinity;
    for (let head = 0; head < queue.length; head += 1) {
      const cur = queue[head];
      const p = at(cur);
      const d = Math.hypot(p.x - tx, p.z - tz);
      if (d < bestGap) {
        best = cur;
        bestGap = d;
      }
      if (d < cell * 0.6) break;
      for (const [ox, oz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const x = (cur % n) + ox;
        const z = Math.floor(cur / n) + oz;
        const next = z * n + x;
        if (x < 0 || z < 0 || x >= n || z >= rows || from.has(next) || blocked(x * cell, z * cell)) continue;
        // 모서리를 비스듬히 스쳐 지나가지 않게
        if (ox && oz && (blocked(p.x + ox * cell, p.z) || blocked(p.x, p.z + oz * cell))) continue;
        from.set(next, cur);
        queue.push(next);
      }
    }
    const points: { x: number; z: number }[] = [];
    for (let cur = best; cur !== start && cur !== -1; cur = from.get(cur) ?? -1) points.unshift(at(cur));
    if (bestGap < cell && !blocked(tx, tz)) points.push({ x: tx, z: tz });
    // 곧게 갈 수 있는 구간은 중간 점을 건너뛴다
    const clear = (a: { x: number; z: number }, b: { x: number; z: number }) => {
      const steps = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.1);
      for (let i = 1; i < steps; i += 1) {
        if (blocked(a.x + ((b.x - a.x) * i) / steps, a.z + ((b.z - a.z) * i) / steps)) return false;
      }
      return true;
    };
    const short: { x: number; z: number }[] = [];
    let here = { x: me.position.x, z: me.position.z };
    for (let i = 0; i < points.length; ) {
      let far = i;
      for (let j = points.length - 1; j > i; j -= 1) {
        if (clear(here, points[j])) {
          far = j;
          break;
        }
      }
      here = points[far];
      short.push(here);
      i = far + 1;
    }
    return short;
  }

  let plantStage: number | undefined; // 지난번에 그린 화분 단계 — 자랐을 때만 다시 '뿅' 한다
  function build(keys: ServiceId[], decor: RoomDecor, traces: RoomTraces = {}) {
    scene.remove(root);
    root = new THREE.Group();
    scene.add(root);
    anchors = [];
    groups = new Map();
    walls = [];
    nearby = [];
    tweens = [];
    const b = putIn(root);
    const wall = WALLS[decor.wall].color;
    const floor = FLOORS[decor.floor];
    const span = SIZE + WALL_T;
    const mid = (SIZE - WALL_T) / 2;

    // 마당: 넓은 잔디(두 톤 바둑판) · 나무 · 꽃, 그리고 헬스장 · 테니스장 · 공항
    const yard = new THREE.Group();
    yard.position.y = -0.06;
    root.add(yard);
    const y = putIn(yard);
    const yf = putIn(yard, "floor");
    // 땅은 끝없는 잔디가 아니라 하늘에 뜬 섬 한 조각 — 잔디 아래로 흙이 두 겹 보인다
    yf(LAND.w, 0.5, LAND.d, "#cfe8b4", LAND.x + LAND.w / 2, -0.5, LAND.z + LAND.d / 2);
    y(LAND.w, 1.5, LAND.d, "#c9a37a", LAND.x + LAND.w / 2, -2, LAND.z + LAND.d / 2);
    y(LAND.w - 1.2, 1.1, LAND.d - 1.2, "#b08a62", LAND.x + LAND.w / 2, -3.1, LAND.z + LAND.d / 2);
    for (let gx = 0; gx < LAND.w / 4; gx += 1) {
      for (let gz = 0; gz < LAND.d / 4; gz += 1) {
        if ((gx + gz) % 2) yf(4, 0.02, 4, "#dbf0c4", LAND.x + gx * 4 + 2, 0, LAND.z + gz * 4 + 2);
      }
    }
    for (const [tx, tz, s] of TREES) {
      y(0.6 * s, 1.3 * s, 0.6 * s, "#9b6b43", tx, 0, tz);
      y(2 * s, 1.7 * s, 2 * s, "#8fcf7c", tx, 1.3 * s, tz);
      y(2.1 * s, 0.3 * s, 2.1 * s, "#f4fbef", tx, 3 * s, tz);
    }
    for (const [fx, fz, hex] of FLOWERS) {
      y(0.08, 0.32, 0.08, "#5fae5f", fx, 0, fz);
      y(0.26, 0.18, 0.26, hex, fx, 0.32, fz);
      y(0.1, 0.06, 0.1, "#ffcf4d", fx, 0.5, fz);
    }
    buildPlaces(y, yf, (cx, cz, w, d) => walls.push([cx, cz, w, d]));

    // 받침 · 바닥 (바닥과 러그는 눌러서 걸어갈 수 있는 자리)
    b(span + 0.3, 0.5, span + 0.3, "#b8926a", mid, -0.6, mid);
    const f = putIn(root, "floor");
    if (floor.kind === "plain") f(SIZE, 0.1, SIZE, floor.a, SIZE / 2, -0.1, SIZE / 2);
    else if (floor.kind === "plank") {
      for (let z = 0; z < SIZE; z += 1) f(SIZE, 0.1, 1, z % 2 ? floor.b : floor.a, SIZE / 2, -0.1, z + 0.5);
    } else {
      for (let x = 0; x < SIZE; x += 2) {
        for (let z = 0; z < SIZE; z += 2) f(2, 0.1, 2, (x + z) % 4 ? floor.b : floor.a, x + 1, -0.1, z + 1);
      }
    }
    // 벽 두 장(왼쪽·뒤) + 나무 테 + 걸레받이
    b(WALL_T, WALL_H + 0.6, span, wall, -WALL_T / 2, -0.6, mid);
    b(SIZE, WALL_H + 0.6, WALL_T, wall, SIZE / 2, -0.6, -WALL_T / 2);
    b(WALL_T + 0.16, 0.22, span + 0.16, "#c79a6b", -WALL_T / 2, WALL_H, mid);
    b(SIZE + 0.08, 0.22, WALL_T + 0.16, "#c79a6b", SIZE / 2 + 0.04, WALL_H, -WALL_T / 2);
    b(0.08, 0.4, SIZE, "#ffffff", 0.04, 0, SIZE / 2);
    b(SIZE, 0.4, 0.08, "#ffffff", SIZE / 2, 0, 0.04);
    // 알전구 줄
    b(SIZE, 0.03, 0.03, "#6b5a4a", SIZE / 2, 4.62, 0.05);
    b(0.03, 0.03, SIZE, "#6b5a4a", 0.05, 4.62, SIZE / 2);
    for (let i = 0; i < 12; i += 1) {
      const at = 0.6 + i * 0.8;
      b(0.15, 0.17, 0.1, BULBS[i % 5], at, 4.45, 0.07, 0.55);
      b(0.1, 0.17, 0.15, BULBS[(i + 2) % 5], 0.07, 4.45, at, 0.55);
    }

    const rug = RUGS[decor.rug].color;
    if (rug) {
      f(4.6, 0.05, 3.6, rug, 5.2, 0, 5.6);
      f(4.0, 0.06, 3.0, "#fff8ea", 5.2, 0, 5.6);
      f(3.6, 0.07, 2.6, rug, 5.2, 0, 5.6);
    }

    let fresh = 0;
    // 한 번 '뿅' — 차례로 조금씩 늦게
    const pop = (g: THREE.Object3D) => {
      if (calm) return;
      g.scale.setScalar(0.001);
      tweens.push({
        t0: performance.now() + 120 + fresh * 55,
        dur: 420,
        step: (k) => g.scale.setScalar(Math.max(0.001, easeOutBack(k))),
      });
      fresh += 1;
    };
    const place = (id: string, slot: Omit<Slot, "build">, parent: THREE.Object3D = root) => {
      const g = new THREE.Group();
      g.position.set(slot.x, slot.y ?? 0, slot.z);
      if (slot.side) g.rotation.y = Math.PI / 2;
      parent.add(g);
      // 처음 나오는 것만. 다만 '뿅' 하는 도중에 방을 다시 그리게 되면 하던 데서 이어 간다
      const began = popAt.get(id);
      if (began === undefined) {
        pop(g);
        popAt.set(id, tweens[tweens.length - 1]?.t0 ?? 0);
        if (calm) popAt.set(id, 0);
      } else if (performance.now() < began + 420) {
        g.scale.setScalar(0.001);
        tweens.push({ t0: began, dur: 420, step: (k) => g.scale.setScalar(Math.max(0.001, easeOutBack(k))) });
      }
      return g;
    };
    // 동작 자리: 헬스장 기구 + 공항 비행기 + 방에 놓인 것들 (먼저 적힌 자리가 이긴다)
    spots = [...GYM_SPOTS, [18.9, 18.9, 1.5, "bye"]];
    cat = null;
    const ROOM_MOVES: Partial<Record<ServiceId, [Move, number]>> = {
      diet: ["weigh", 0.7],
      overtime: ["yawn", 1.5],
      "account-book": ["coin", 1.5],
      calc: ["coin", 1.3],
      meeting: ["wave", 1.6],
      daily: ["sleep", 1.7],
      habit: ["cheer", 1.3],
    };
    for (const key of keys) {
      const move = ROOM_MOVES[key];
      if (move) spots.push([FURNITURE[key].x, FURNITURE[key].z, move[1], move[0]]);
    }
    for (const id of decor.props) {
      const slot = PROP_SLOTS[id];
      const propGroup = place(`prop:${id}`, slot);
      if (id === "plant" && traces.plant !== undefined) {
        buildPlant(putIn(propGroup), traces.plant);
        if (plantStage !== undefined && traces.plant > plantStage) pop(propGroup);
        plantStage = traces.plant;
      } else slot.build(putIn(propGroup));
      if (id === "cat") {
        cat = propGroup;
        spots.push([slot.x, slot.z, 1.15, "pet"]);
      }
      if (id === "tree") spots.push([slot.x, slot.z, 2.3, "clap"]);
      for (const rect of PROP_FEET[id] ?? []) walls.push(toWorld(slot, rect));
    }
    for (const key of keys) {
      const slot = FURNITURE[key];
      if (!slot || groups.has(key)) continue;
      const g = place(key, slot);
      g.userData.key = key;
      groups.set(key, g);
      const top = slot.build(putIn(g));
      // 가계부를 쓴 날마다 책상 뒤쪽에 동전이 한 닢씩 쌓인다 (5닢씩 여섯 줄)
      if (key === "account-book") {
        const coins = Math.min(MAX_COINS, Math.max(0, Math.floor(traces.coins ?? 0)));
        for (let i = 0; i < coins; i += 1) {
          const coin = place(`trace:coin:${i}`, { x: -0.9 + Math.floor(i / 5) * 0.2, y: 1.1 + (i % 5) * 0.05, z: -0.4 }, g);
          putIn(coin)(0.16, 0.045, 0.16, i % 2 ? "#e0a91e" : "#f2c230", 0, 0, 0, 0.15);
        }
      }
      anchors.push({ key, at: new THREE.Vector3(slot.x, (slot.y ?? 0) + top + 0.25, slot.z) });
      const rects = (FEET[key] ?? []).map((rect) => toWorld(slot, rect));
      walls.push(...rects);
      // 가까이 가면 골라지는 범위: 바닥 가구는 바로 옆, 벽에 건 것은 그 아래에 섰을 때
      nearby.push(
        slot.y === undefined
          ? { key, rects: rects.length ? rects : [[slot.x, slot.z, 0.9, 0.9]], reach: 1.0 }
          : { key, rects: [[slot.x, slot.z, 1.2, 1.2]], reach: 0.7 },
      );
    }
    // 운동한 날마다 선반에 트로피가 하나씩 놓인다 (운동을 연동했을 때만 선반이 생긴다)
    if (traces.trophies !== undefined) {
      const shelf = place("trace:shelf", SHELF);
      const sb = putIn(shelf);
      sb(0.6, 0.62, 2.1, "#f4efe6", 0, 0, 0);
      sb(0.66, 0.08, 2.16, "#c9965c", 0, 0.62, 0);
      const count = Math.min(MAX_TROPHIES, Math.max(0, Math.floor(traces.trophies)));
      for (let i = 0; i < MAX_TROPHIES; i += 1) {
        const z = -0.84 + i * 0.28;
        if (i >= count) {
          sb(0.12, 0.02, 0.12, "#e3d9c8", 0, 0.7, z); // 빈자리 표시
          continue;
        }
        const t = putIn(place(`trace:trophy:${i}`, { x: 0, y: 0.7, z }, shelf));
        const gold = count === MAX_TROPHIES ? "#ffd84d" : "#f2c230";
        t(0.2, 0.05, 0.2, "#8a5a2b", 0, 0, 0);
        t(0.06, 0.1, 0.06, gold, 0, 0.05, 0);
        t(0.2, 0.2, 0.2, gold, 0, 0.15, 0, count === MAX_TROPHIES ? 0.5 : 0.2);
        t(0.06, 0.06, 0.32, gold, 0, 0.24, 0);
      }
      walls.push([SHELF.x, SHELF.z, 0.7, 2.2]);
    }
    stepAside();
  }

  /** 캐릭터가 선 자리가 가구에 막혀 있으면 가장 가까운 빈자리로 비켜선다 */
  function stepAside() {
    if (!blocked(me.position.x, me.position.z)) return;
    for (let r = 0.4; r < SIZE; r += 0.4) {
      for (let a = 0; a < 16; a += 1) {
        const x = me.position.x + Math.cos((a * Math.PI) / 8) * r;
        const z = me.position.z + Math.sin((a * Math.PI) / 8) * r;
        if (!blocked(x, z)) {
          me.position.set(x, 0, z);
          return;
        }
      }
    }
  }

  // 방이 화면에 꼭 맞는 배율 — 처음 각도에서 방 상자의 여덟 꼭짓점을 재서 정한다 (돌려도 크기가 출렁이지 않게 한 번만)
  let fitW = 0;
  let fitH = 0;
  let fit = 0.02;
  function aim(target: THREE.Vector3, y: number, p: number) {
    camera.position.set(
      target.x + Math.cos(p) * Math.sin(y) * 80,
      target.y + Math.sin(p) * 80,
      target.z + Math.cos(p) * Math.cos(y) * 80,
    );
    camera.lookAt(target);
    camera.updateMatrixWorld();
  }
  function measure(w: number, h: number) {
    aim(center, YAW0, PITCH0);
    let needW = 0;
    let needH = 0;
    for (const x of [-WALL_T, SIZE]) for (const y of [-0.6, WALL_H + 0.3]) for (const z of [-WALL_T, SIZE]) {
      const p = new THREE.Vector3(x, y, z).applyMatrix4(camera.matrixWorldInverse);
      needW = Math.max(needW, Math.abs(p.x) * 2);
      needH = Math.max(needH, Math.abs(p.y) * 2);
    }
    fit = Math.max((needW + 0.8) / w, (needH + 1.4) / h); // 화면 1px 이 방에서 몇 칸인지
    fitW = w;
    fitH = h;
  }

  let frames = 0;
  const want = new THREE.Vector3();
  function draw(cameraMoved = true) {
    if (disposed) return;
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (w === 0 || h === 0) return;
    if (w !== fitW || h !== fitH) {
      renderer.setSize(w, h, false);
      measure(w, h);
    }
    aim(cam, yaw, pitch);
    // 해도 화면을 따라다녀, 어느 장소에서나 그림자가 진다
    sun.position.set(cam.x + 11.5, 14, cam.z + 9);
    sun.target.position.set(cam.x, 0, cam.z);
    sun.target.updateMatrixWorld();
    const s = fit / zoom;
    camera.left = (-w * s) / 2;
    camera.right = (w * s) / 2;
    camera.top = (h * s) / 2;
    camera.bottom = (-h * s) / 2;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    frames += 1;
    canvas.dataset.frames = String(frames);
    opts.onDraw(cameraMoved);
  }

  let gliding = false; // 화면이 아직 따라가는 중
  /** 화면이 볼 곳을 한 박자 옮긴다. snap 이면 바로 그 자리로. 화면이 움직였으면 true */
  function follow(dt: number, snap = false): boolean {
    const place = placeOf(me.position.x, me.position.z);
    if (place !== lastPlace) {
      lastPlace = place;
      opts.onPlace(place);
      mine.wear(place === "tennis" || place === "gym" ? place : "home"); // 테니스장·헬스장에서는 운동복으로
      if ((place === "tennis") !== (palHome === PAL_COURT)) palGoes(place === "tennis");
      if (place !== "tennis") endRally("idle"); // 코트를 나가면 랠리도 끝
    }
    // 장소 안이면 그 장소 가운데, 길 위면 캐릭터. 확대할수록 캐릭터 쪽으로
    if (place) want.set(PLACES[place].c[0], center.y, PLACES[place].c[1]);
    else want.set(me.position.x, center.y, me.position.z);
    if (zoom > 1) want.lerp(new THREE.Vector3(me.position.x, 1, me.position.z), 1 - 1 / zoom);
    const far = cam.distanceTo(want);
    if (far < 0.001) {
      gliding = false;
      return false;
    }
    if (snap || calm || far < 0.02) cam.copy(want);
    else cam.lerp(want, 1 - Math.exp(-dt * 5));
    gliding = cam.distanceTo(want) >= 0.001;
    return true;
  }

  /** 한 박자 움직인다 (가구 '뿅', 걷기, 점프, 가까운 가구 고르기) */
  function step(dt: number, now: number) {
    tweens = tweens.filter((tween) => {
      const k = (now - tween.t0) / tween.dur;
      if (k < 0) return true;
      tween.step(Math.min(k, 1));
      return k < 1;
    });

    if (mounted && (held.size > 0 || goal)) dismount();
    // 가려는 쪽: 누른 키(화면 기준 위·아래·왼쪽·오른쪽) 또는 눌러 둔 자리
    let dx = 0;
    let dz = 0;
    const ix = (held.has("right") ? 1 : 0) - (held.has("left") ? 1 : 0);
    const iy = (held.has("up") ? 1 : 0) - (held.has("down") ? 1 : 0);
    if (ix || iy) {
      goal = null;
      path = [];
      dx = Math.cos(yaw) * ix - Math.sin(yaw) * iy;
      dz = -Math.sin(yaw) * ix - Math.cos(yaw) * iy;
    } else if (goal) {
      dx = goal.x - me.position.x;
      dz = goal.z - me.position.z;
      if (Math.hypot(dx, dz) < 0.08) {
        goal = path.shift() ?? null;
        dx = goal ? goal.x - me.position.x : 0;
        dz = goal ? goal.z - me.position.z : 0;
      }
    }
    const len = Math.hypot(dx, dz);
    let moved = false;
    if (len > 0) {
      const reach = Math.min(WALK_SPEED * dt, goal ? len : Infinity);
      const from = me.position.clone();
      const nx = me.position.x + (dx / len) * reach;
      if (!blocked(nx, me.position.z)) me.position.x = nx;
      const nz = me.position.z + (dz / len) * reach;
      if (!blocked(me.position.x, nz)) me.position.z = nz;
      const went = from.distanceTo(me.position);
      moved = went > 0.0001;
      // 가구에 막혀 더 못 가면 눌러 둔 자리로 가기를 그만둔다
      stuck = went < reach * 0.3 ? stuck + dt : 0;
      if (goal && stuck > 0.3) {
        goal = null;
        path = [];
      }
      // 가는 쪽을 보게 부드럽게 돌린다
      const want = Math.atan2(dx, dz);
      const turn = Math.atan2(Math.sin(want - me.rotation.y), Math.cos(want - me.rotation.y));
      me.rotation.y += turn * Math.min(1, dt * 14);
      phase += dt * 14;
    } else {
      phase = 0;
      stuck = 0;
    }
    stride(mine.parts, len > 0 && !calm ? Math.sin(phase) * 0.7 : 0);
    exercise(len === 0 && jump === 0 && !shot, dt);
    rallyStep(dt, now);

    if (!mounted && (jump !== 0 || me.position.y > 0)) {
      me.position.y += jump * dt;
      jump -= 22 * dt;
      if (me.position.y <= 0) {
        me.position.y = 0;
        jump = 0;
      }
      moved = true;
    }

    if (moved) {
      let best: ServiceId | null = null;
      let bestGap = Infinity;
      for (const item of nearby) {
        const d = Math.min(...item.rects.map((rect) => gap(me.position.x, me.position.z, rect)));
        if (d < item.reach && d < bestGap) {
          best = item.key;
          bestGap = d;
        }
      }
      if (best !== lastNear) {
        lastNear = best;
        opts.onNear(best);
        if (best) opts.onPick(best);
      }
    }
  }

  // ── 헬스장: 기구 옆에 멈춰 서 있는 동안 그 기구의 운동 동작을 되풀이한다 ──
  let working: Move | null = null;
  let workT = 0;
  // 러닝머신·자전거는 그 위로 올라가서 탄다 — 올라가기 전에 서 있던 자리를 기억해 두었다가, 움직이려 하면 그리로 내려온다
  let mounted: { x: number; z: number } | null = null;
  function dismount() {
    if (!mounted) return;
    me.position.set(mounted.x, 0, mounted.z);
    mounted = null;
  }
  // 남편 옆에 서면 나란히 설 옆자리 — side 는 남편의 오른팔 쪽(1)·왼팔 쪽(-1)
  const BESIDE = 1.05;
  let beside: { x: number; z: number; side: number } | null = null;
  function exercise(still: boolean, dt: number) {
    // 남편 옆이 먼저, 그다음 가구·기구
    const nearPal =
      palHome === PAL_ROOM && Math.hypot(me.position.x - PAL_ROOM.x, me.position.z - PAL_ROOM.z) < 1.25;
    const spot: [number, number, number, Move] | undefined =
      !still || calm
        ? undefined
        : nearPal
          ? [PAL_ROOM.x, PAL_ROOM.z, 0, "love"]
          : spots.find(([x, z, reach]) => Math.hypot(me.position.x - x, me.position.z - z) < reach);
    const [left, right] = [mine.parts[2], mine.parts[3]];
    left.rotation.z = 0;
    right.rotation.z = 0;
    me.rotation.x = 0;
    pal.parts[2].rotation.z = 0;
    pal.parts[3].rotation.z = 0;
    if (cat) cat.position.y = 0;
    if (spot?.[3] !== "love") beside = null;
    else if (!beside) {
      // 화면에서 봤을 때 남편의 왼쪽·오른쪽 가운데 내가 서 있던 쪽 옆자리. 그쪽이 막혀 있으면 반대쪽
      const [ax, az] = [Math.cos(YAW0), -Math.sin(YAW0)];
      const mySide = (me.position.x - PAL_ROOM.x) * ax + (me.position.z - PAL_ROOM.z) * az >= 0 ? 1 : -1;
      const side = [mySide, -mySide].find(
        (s) => !blocked(PAL_ROOM.x + ax * BESIDE * s, PAL_ROOM.z + az * BESIDE * s),
      );
      if (side) beside = { x: PAL_ROOM.x + ax * BESIDE * side, z: PAL_ROOM.z + az * BESIDE * side, side };
    }
    if (spot && spot[3] !== working) opts.onMove(spot[3]);
    working = spot ? spot[3] : null;
    for (const bell of mine.bells) bell.visible = working === "curl";
    emote.visible = false;
    if (!spot) {
      workT = 0;
      mounted = null; // 장소 버튼 등으로 이미 다른 데로 옮겨졌다
      return;
    }
    workT += dt;
    const [sx, sz] = spot;
    const beat = (speed: number) => 0.5 + 0.5 * Math.sin(workT * speed); // 0 ~ 1 을 오간다
    // 위로 올라가서 하는 동작: 올라가기 전 자리를 기억해 둔다
    if (working === "run" || working === "bike" || working === "weigh" || working === "sleep") {
      mounted ??= { x: me.position.x, z: me.position.z };
      if (working === "run") me.position.set(sx, 0.24 + Math.abs(Math.sin(workT * 16)) * 0.05, sz - 0.15);
      else if (working === "bike") me.position.set(sx, 0.48, sz - 0.4); // 안장에 앉는다
      else if (working === "weigh") me.position.set(sx, 0.15, sz);
      else me.position.set(sx, 0.95, sz + 0.75); // 침대에 눕는다 (머리는 베개 쪽)
    }
    // 얼굴이 보이게: 탈것은 앞을, 나머지는(남편 옆에서도) 화면 쪽을 본다
    me.rotation.y = working === "run" || working === "bike" || working === "sleep" ? 0 : YAW0;
    /** 머리 위 그림을 1.2초마다 떠올린다 */
    const float = (kind: keyof typeof emotes, x = me.position.x, z = me.position.z) => {
      const k = (workT % 1.2) / 1.2;
      emote.visible = true;
      for (const name of Object.keys(emotes) as (keyof typeof emotes)[]) emotes[name].visible = name === kind;
      emote.position.set(x, 2.5 + k * 0.8, z);
      emote.rotation.y = kind === "coin" ? workT * 7 : yaw;
      emote.scale.setScalar(1.9 - k * 0.7);
    };
    switch (working) {
      case "run":
        stride(mine.parts, Math.sin(workT * 16) * 0.95);
        break;
      case "bike":
        stride(mine.parts, Math.sin(workT * 12) * 0.8); // 다리는 페달을 밟고
        left.rotation.x = right.rotation.x = -1.15; // 두 손은 손잡이에
        break;
      case "press":
        left.rotation.x = right.rotation.x = -1.2 - beat(5) * 1.5; // 앞에서 머리 위로 밀기
        break;
      case "curl":
        left.rotation.x = -beat(6) * 1.7; // 번갈아 들기
        right.rotation.x = -(1 - beat(6)) * 1.7;
        break;
      case "swing":
        left.rotation.x = right.rotation.x = -beat(5) * 1.6; // 두 손으로 앞으로 휘두르기
        break;
      case "pet": // 고양이 쓰다듬기 — 고양이가 콩콩 뛰고 하트가 뜬다
        right.rotation.x = -1.1 - beat(9) * 0.4;
        if (cat) cat.position.y = Math.abs(Math.sin(workT * 6)) * 0.14;
        float("heart", sx, sz);
        break;
      case "love": {
        // 남편 옆자리로 스르륵 가서 나란히 정면 보기 — 안쪽 손은 맞잡고 바깥 손은 흔든다, 둘 사이에 하트
        if (beside) {
          const k = Math.min(1, dt * 8);
          me.position.x += (beside.x - me.position.x) * k;
          me.position.z += (beside.z - me.position.z) * k;
        }
        const side = beside?.side ?? 1;
        const hold = 0.45; // 이 각도에서 두 손끝이 가운데서 만난다
        const wave = 2.2 + Math.sin(workT * 6) * 0.3;
        // 내가 남편의 오른팔 쪽에 서면 내 왼손·남편 오른손이 안쪽
        left.rotation.z = -(side > 0 ? hold : wave);
        right.rotation.z = side > 0 ? wave : hold;
        pal.parts[2].rotation.z = -(side > 0 ? wave : hold);
        pal.parts[3].rotation.z = side > 0 ? hold : wave;
        float("heart", (me.position.x + sx) / 2, (me.position.z + sz) / 2);
        break;
      }
      case "clap": // 트리 앞에서 박수
        left.rotation.x = right.rotation.x = -1.3;
        left.rotation.z = 0.15 + beat(12) * 0.4;
        right.rotation.z = -(0.15 + beat(12) * 0.4);
        float("star");
        break;
      case "weigh": // 체중계 위에서 두 팔로 중심 잡기
        left.rotation.z = -(1.3 + Math.sin(workT * 3) * 0.3);
        right.rotation.z = 1.3 - Math.sin(workT * 3) * 0.3;
        break;
      case "coin": // 동전 튕기기
        right.rotation.x = -beat(7) * 1.7;
        float("coin");
        break;
      case "wave":
      case "bye": // 한 손 흔들기
        right.rotation.z = 2.4 + Math.sin(workT * 9) * 0.4;
        break;
      case "sleep":
        me.rotation.x = -Math.PI / 2;
        break;
      case "cheer": // 만세
        left.rotation.z = -(2.2 + beat(8) * 0.6);
        right.rotation.z = 2.2 + beat(8) * 0.6;
        float("star");
        break;
      default: // stretch · yawn: 팔을 위로 뻗어 좌우로
        left.rotation.z = -(2.5 + Math.sin(workT * 2) * 0.25);
        right.rotation.z = 2.5 - Math.sin(workT * 2) * 0.25;
    }
  }

  // ── 랠리: 공이 내 쪽 노란 자리에 떨어질 때 그 근처에 서 있으면 쳐 넘긴다. 상대는 늘 받아친다 ──
  /** 공 한 번의 길 — t0·dur 는 밀리초 */
  type Shot = { fx: number; fz: number; tx: number; tz: number; t0: number; dur: number; toMe: boolean };
  let shot: Shot | null = null;
  let hits = 0;
  let mySwing = -1e9;
  let palSwing = -1e9;
  let palPhase = 0;
  function hit(toMe: boolean, now: number) {
    const dur = Math.max(0.85, 1.5 - hits * 0.03); // 공이 날아가는 시간(초) — 칠수록 조금씩 빨라진다
    let tx = 6.2 + Math.random() * 2.6;
    let tz = 14.7 + Math.random() * 4.6;
    if (toMe) {
      // 첫 공은 내 발밑으로, 그 뒤로는 뛰어가면 닿는 거리 안으로
      const reach = hits === 0 ? 0 : Math.min(2.8, WALK_SPEED * dur * 0.5);
      tx = clamp(me.position.x + (Math.random() * 2 - 1) * Math.min(reach, 1.2), 1.1, 3.9);
      tz = clamp(me.position.z + (Math.random() * 2 - 1) * reach, 14.6, 19.4);
    }
    shot = { fx: ball.position.x, fz: ball.position.z, tx, tz, t0: now, dur: dur * 1000, toMe };
    spot.visible = toMe;
    spot.position.set(tx, 0.02, tz);
  }
  function endRally(state: "idle" | "over") {
    if (!shot && !ball.visible) return;
    shot = null;
    ball.visible = false;
    spot.visible = false;
    mine.racket.visible = false;
    pal.racket.visible = false;
    opts.onRally({ state, count: hits });
  }
  function rallyStep(dt: number, now: number) {
    // 상대: 공이 오면 떨어질 자리로, 아니면 제자리로
    const to = shot && !shot.toMe ? { x: shot.tx, z: shot.tz } : palHome;
    const px = to.x - pal.g.position.x;
    const pz = to.z - pal.g.position.z;
    const far = Math.hypot(px, pz);
    if (far > 0.05) {
      const go = Math.min(far, 5 * dt);
      pal.g.position.x += (px / far) * go;
      pal.g.position.z += (pz / far) * go;
      palPhase += dt * 11;
    } else palPhase = 0;
    stride(pal.parts, far > 0.05 && !calm ? Math.sin(palPhase) * 0.7 : 0);
    // 치는 팔: 0.22초 동안 위에서 아래로
    for (const [who, at] of [[mine, mySwing], [pal, palSwing]] as const) {
      const k = (now - at) / 220;
      if (k >= 0 && k < 1) who.parts[3].rotation.x = -2.4 * (1 - k);
    }
    if (!shot) return;
    const k = clamp((now - shot.t0) / shot.dur, 0, 1);
    // 네트를 넘어 서비스 라인을 지난 곳에서 한 번 튀고, 그다음 치는 자리로 간다
    const BOUNCE = 0.66;
    const u = k < BOUNCE ? k / BOUNCE : (k - BOUNCE) / (1 - BOUNCE);
    ball.position.set(
      shot.fx + (shot.tx - shot.fx) * k,
      k < BOUNCE
        ? 0.9 * (1 - u) + 0.1 + 6.4 * u * (1 - u) // 치는 높이에서 떠서 네트(0.95)를 넘고 바닥으로
        : 0.1 + 0.7 * u + 2.2 * u * (1 - u), // 튀어 올라 라켓 높이로
      shot.fz + (shot.tz - shot.fz) * k,
    );
    if (k < 1) return;
    if (!shot.toMe) {
      palSwing = now;
      hit(true, now);
    } else if (Math.hypot(me.position.x - shot.tx, me.position.z - shot.tz) <= 1.2) {
      hits += 1;
      mySwing = now;
      opts.onRally({ state: "playing", count: hits });
      hit(false, now);
    } else endRally("over");
  }

  const busy = () =>
    held.size > 0 || goal !== null || tweens.length > 0 || jump !== 0 || gliding || shot !== null || working !== null ||
    performance.now() - Math.max(mySwing, palSwing) < 260;
  function tick(now: number) {
    raf = 0;
    if (disposed) return;
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    step(dt, now);
    draw(follow(dt));
    if (busy()) raf = requestAnimationFrame(tick);
  }
  function wake() {
    if (raf || disposed) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  }

  // ── 키보드: 방향키·WASD 걷기, Space 점프 ──
  const KEYS: Record<string, string> = {
    ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right",
    KeyW: "up", KeyS: "down", KeyA: "left", KeyD: "right",
  };
  const typing = (event: KeyboardEvent, extra = "") => {
    const el = event.target as HTMLElement | null;
    return Boolean(el?.closest?.(`input, textarea, select, [role="radio"], [contenteditable="true"]${extra}`));
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey || event.altKey) {
      held.clear(); // 맥은 ⌘ 를 누른 동안 뗀 키를 알려 주지 않는다
      return;
    }
    if (event.code === "Space") {
      if (typing(event, ", button, a")) return;
      event.preventDefault();
      if (jump === 0 && me.position.y === 0 && !calm) {
        jump = 6.5;
        wake();
      }
      return;
    }
    const dir = KEYS[event.code];
    if (!dir || typing(event)) return;
    event.preventDefault();
    held.add(dir);
    wake();
  };
  const onKeyUp = (event: KeyboardEvent) => {
    const dir = KEYS[event.code];
    if (dir) held.delete(dir);
  };
  const onBlur = () => held.clear();
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onBlur);

  // ── 마우스·손가락: 끌면 돌리기, 휠·두 손가락으로 확대, 누르면 고르기/걸어가기 ──
  const ray = new THREE.Raycaster();
  function hitAt(clientX: number, clientY: number) {
    const rect = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1),
      camera,
    );
    // 맨 앞에 맞은 것만 본다 (벽 너머 가구를 누르지 않게)
    const hit = ray.intersectObjects(root.children, true)[0];
    if (!hit) return null;
    const key = hit.object.parent?.userData.key as ServiceId | undefined;
    if (key) return { key };
    if (hit.object.userData.floor) return { floor: hit.point };
    return null;
  }
  const touches = new Map<number, { x: number; y: number }>();
  let dragged = 0;
  let pinch = 0;
  const onDown = (event: PointerEvent) => {
    if (event.pointerType === "mouse" && event.button !== 0) return; // 오른쪽 누르기는 받지 않는다
    touches.set(event.pointerId, { x: event.clientX, y: event.clientY });
    canvas.setPointerCapture(event.pointerId);
    if (touches.size === 1) dragged = 0;
    pinch = 0;
  };
  const onMove = (event: PointerEvent) => {
    // 메뉴가 뜨는 등으로 뗀 것을 못 들었으면, 누르지 않은 마우스는 끌기로 치지 않는다
    if (event.pointerType === "mouse" && event.buttons === 0) touches.delete(event.pointerId);
    const prev = touches.get(event.pointerId);
    if (!prev) {
      const hit = hitAt(event.clientX, event.clientY);
      canvas.style.cursor = hit?.key ? "pointer" : "grab";
      return;
    }
    const dx = event.clientX - prev.x;
    const dy = event.clientY - prev.y;
    touches.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (touches.size >= 2) {
      const [a, b] = [...touches.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch > 0) zoom = clamp(zoom * (dist / pinch), 0.7, 3);
      pinch = dist;
      dragged = 99;
      follow(0, true);
      draw();
      return;
    }
    dragged += Math.abs(dx) + Math.abs(dy);
    if (dragged < 6) return;
    canvas.style.cursor = "grabbing";
    // 두 벽이 늘 뒤에 있게, 돌리는 범위를 벽 사이로 잡아 둔다
    yaw = clamp(yaw - dx * 0.006, 0.14, Math.PI / 2 - 0.14);
    pitch = clamp(pitch + dy * 0.005, 0.38, 1.05);
    draw();
  };
  const onUp = (event: PointerEvent) => {
    const had = touches.delete(event.pointerId);
    pinch = 0;
    canvas.style.cursor = "grab";
    if (!had || touches.size > 0 || event.type === "pointercancel") return;
    if (dragged >= 6) return;
    const hit = hitAt(event.clientX, event.clientY);
    if (!hit) return;
    if (hit.key) {
      opts.onPick(hit.key);
      const slot = FURNITURE[hit.key];
      if (slot.y !== undefined) return; // 벽에 건 것은 고르기만
      path = route(slot.x, slot.z); // 가구 바로 앞까지
    } else if (hit.floor) {
      path = route(clamp(hit.floor.x, 0.4, WORLD_X), clamp(hit.floor.z, 0.4, WORLD_Z));
    } else return;
    goal = path.shift() ?? null;
    stuck = 0;
    wake();
  };
  const onWheel = (event: WheelEvent) => {
    event.preventDefault();
    zoom = clamp(zoom * Math.exp(-event.deltaY * 0.0015), 0.7, 3);
    follow(0, true);
    draw();
  };
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);
  canvas.addEventListener("wheel", onWheel, { passive: false });
  // 가만히 있을 때는 그리지 않는 방이라, 그림판이 끊겼다 돌아오면 직접 한 번 다시 그려야 한다
  const onRestore = () => draw();
  canvas.addEventListener("webglcontextrestored", onRestore);

  const observer = new ResizeObserver(() => draw());
  observer.observe(host);

  const toScreen = (at: THREE.Vector3) => {
    const p = at.clone().project(camera);
    return { x: ((p.x + 1) / 2) * host.clientWidth, y: ((1 - p.y) / 2) * host.clientHeight };
  };

  return {
    update(keys, decor, traces) {
      build(keys, decor, traces);
      draw();
      if (tweens.length) wake();
    },
    // 화면 밖 장소의 이름표, 위쪽 장소 버튼 줄에 가리는 이름표는 빼 둔다
    labels: () =>
      anchors
        .map(({ key, at }) => ({ key, ...toScreen(at) }))
        .filter((label) => label.x > 0 && label.x < host.clientWidth && label.y > 84 && label.y < host.clientHeight),
    me: () => toScreen(new THREE.Vector3(me.position.x, me.position.y + 2.5, me.position.z)),
    moves: () => [...new Set<Move>([...spots.map((item) => item[3]), "love", "rally"])],
    pal: () => toScreen(new THREE.Vector3(pal.g.position.x, 2.15, pal.g.position.z)),
    rally(on) {
      if (!on) {
        endRally("idle");
        draw(false);
        return;
      }
      // 네트 왼쪽(내 코트)에 서서 시작한다. 첫 공은 상대가 넘겨 준다
      if (lastPlace !== "tennis" || me.position.x > 4.6) {
        me.position.set(PLACES.tennis.at[0], 0, PLACES.tennis.at[1]);
        goal = null;
        path = [];
      }
      me.rotation.y = Math.PI / 2;
      hits = 0;
      mine.racket.visible = true;
      pal.racket.visible = true;
      ball.visible = true;
      ball.position.set(pal.g.position.x, 1, pal.g.position.z);
      opts.onMove("rally");
      opts.onRally({ state: "playing", count: 0 });
      palSwing = performance.now();
      hit(true, palSwing);
      wake();
    },
    pulse(key) {
      const g = groups.get(key);
      if (!g || calm) return;
      const base = FURNITURE[key].y ?? 0;
      tweens.push({
        t0: performance.now(),
        dur: 320,
        step: (k) => {
          g.position.y = base + Math.sin(k * Math.PI) * 0.3;
        },
      });
      wake();
    },
    resetView() {
      yaw = YAW0;
      pitch = PITCH0;
      zoom = 1;
      follow(0, true);
      draw();
    },
    goTo(place) {
      const [x, z] = PLACES[place].at;
      mounted = null;
      lastNear = null;
      opts.onNear(null);
      me.position.set(x, 0, z);
      stepAside();
      me.rotation.y = YAW0;
      goal = null;
      path = [];
      follow(0); // 장소가 바뀐 것을 알리고, 화면은 걸음마다 미끄러져 간다
      draw();
      wake();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("wheel", onWheel);
      canvas.removeEventListener("webglcontextrestored", onRestore);
      unit.dispose();
      mats.forEach((m) => m.dispose());
      // 요약 ↔ 마이룸을 오갈 때마다 그림판·그림자 그림이 쌓이지 않게 바로 놓아준다
      sun.shadow.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
