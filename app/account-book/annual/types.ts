export type AnnualKind = "income" | "expense" | "asset";
export type PaymentKey = "cash" | "card" | "check_card";

/** 연간 상세에서 금액을 따로 열고 닫는 섹션 */
export type AmountSection =
  | "summary"
  | "assetBoard"
  | "assetFlow"
  | "monthly"
  | "incomeSource"
  | "incomeMember"
  | "payment"
  | "category";

/** 섹션 하나의 금액 표시 — 가리기 함수 + 그 섹션 버튼 상태 */
export type SectionAmount = {
  mask: (value: number) => string;
  hidden: boolean;
  onToggle: () => void;
};
