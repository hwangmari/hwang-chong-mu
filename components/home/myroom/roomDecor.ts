// 마이룸 방 모습 — 벽지·바닥·러그·소품의 색과 종류.
// 고르는 화면(꾸미기)은 2026-11 에 뺐다. 지금은 DEFAULT_DECOR 한 가지 모습으로만 그린다.

export type FloorKind = "plank" | "checker" | "plain";

export const WALLS = [
  { name: "크림", color: "#f6ead2" },
  { name: "복숭아", color: "#f8d9c8" },
  { name: "민트", color: "#cfeadb" },
  { name: "하늘", color: "#cfe2f7" },
  { name: "라벤더", color: "#ddd6f3" },
  { name: "회색", color: "#dfe2e8" },
  { name: "흰색", color: "#f8f7f4" },
] as const;

export const FLOORS: readonly { name: string; kind: FloorKind; a: string; b: string }[] = [
  { name: "나무", kind: "plank", a: "#e2bf8f", b: "#d6b07c" },
  { name: "진한 나무", kind: "plank", a: "#b98a5e", b: "#ab7c52" },
  { name: "흰 타일", kind: "checker", a: "#f4f1ea", b: "#e1dccf" },
  { name: "민트 타일", kind: "checker", a: "#d8efe4", b: "#b9dfcd" },
  { name: "회색 카펫", kind: "plain", a: "#c9cfe0", b: "#c9cfe0" },
  { name: "짙은 나무", kind: "plank", a: "#5f4636", b: "#523b2d" },
];

// 0번은 "러그 없음"
export const RUGS = [
  { name: "없음", color: "" },
  { name: "산호", color: "#e58a7a" },
  { name: "파랑", color: "#8fb2ec" },
  { name: "초록", color: "#8fcfa4" },
  { name: "노랑", color: "#f3d27a" },
  { name: "보라", color: "#b9a4e6" },
] as const;

export const PROPS = [
  { id: "window", icon: "🪟", name: "창문" },
  { id: "plant", icon: "🪴", name: "화분" },
  { id: "lamp", icon: "💡", name: "스탠드" },
  { id: "frame", icon: "🖼️", name: "액자" },
  { id: "cat", icon: "🐈", name: "고양이" },
  { id: "tree", icon: "🎄", name: "트리" },
  { id: "books", icon: "📚", name: "책장" },
] as const;

export type PropId = (typeof PROPS)[number]["id"];

export type RoomDecor = {
  wall: number;
  floor: number;
  rug: number;
  props: PropId[];
};

export const DEFAULT_DECOR: RoomDecor = {
  wall: 6, // 흰 벽
  floor: 5, // 짙은 나무 바닥
  rug: 2,
  props: ["window", "plant", "lamp", "frame", "cat", "tree", "books"],
};
