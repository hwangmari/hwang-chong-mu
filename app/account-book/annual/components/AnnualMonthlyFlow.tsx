import SectionAmountToggle from "../../components/SectionAmountToggle";
import type { SectionAmount } from "../types";
import {
  StCard,
  StSectionHeader,
  StSectionTitle,
  StSectionHeaderActions,
  StFilterChip,
  StFilterChipPlaceholder,
  StEmpty,
  StMonthChart,
  StMonthChartCol,
  StMonthChartTrack,
  StMonthChartBar,
  StMonthChartLabel,
  StMonthChartSegment,
  StMonthlyList,
  StMonthLine,
  StPaymentMixLegend,
} from "../page.styles";

// 카드 소득공제 기준 색: 신용카드(15%) / 체크카드·현금영수증(30%) / 공제 제외(현금영수증 없는 현금·공과금 등)
// 분류를 고르면 막대 안에서 그 분류만큼 채우는 색
const CATEGORY_COLOR = "#3182f6";

const MIX_COLORS = {
  credit: "#5b8def",
  debit: "#2f9e8f",
  other: "#c9ced6",
};

/** 공제 대상 사용 중 비율: "신용 84% · 체크 10% · 현금영수증 6%" */
function mixText(row: { credit: number; checkCard: number; cashIn: number }) {
  const base = row.credit + row.checkCard + row.cashIn;
  if (base <= 0) return "";
  const pct = (value: number) => Math.round((value / base) * 100);
  const parts = [`신용 ${pct(row.credit)}%`, `체크 ${pct(row.checkCard)}%`];
  if (row.cashIn > 0) parts.push(`현금영수증 ${pct(row.cashIn)}%`);
  return parts.join(" · ");
}

type MonthlyFlowRow = {
  month: string;
  amount: number;
  count: number;
  /** 카드 소득공제 대상 신용카드 사용액 */
  credit: number;
  /** 카드 소득공제 대상 체크카드·현금영수증 사용액 */
  debit: number;
  /** 체크카드 / 현금영수증 받은 현금 / 현금영수증 없는 현금(공제 제외) */
  checkCard: number;
  cashIn: number;
  cashOut: number;
  /** 분류를 골랐을 때 그 달 지출 중 그 분류 금액 (막대 안 채움) */
  categoryAmount?: number;
};

type AnnualMonthlyFlowProps = {
  /** 지출 화면에서만: 막대를 신용/체크·현금/제외로 나누고 비율 글자를 붙인다 */
  showPaymentMix?: boolean;
  selectedCategory: string | null;
  selectedMonth: string | null;
  monthlyRows: MonthlyFlowRow[];
  maxMonthlyAmount: number;
  amount: SectionAmount;
  onClearCategory: () => void;
  onClearMonth: () => void;
  onToggleMonth: (month: string) => void;
};

export default function AnnualMonthlyFlow({
  showPaymentMix = false,
  selectedCategory,
  selectedMonth,
  monthlyRows,
  maxMonthlyAmount,
  amount,
  onClearCategory,
  onClearMonth,
  onToggleMonth,
}: AnnualMonthlyFlowProps) {
  const maskAmount = amount.mask;
  return (
    <StCard>
      <StSectionHeader>
        <StSectionTitle>
          월별 흐름{selectedCategory ? ` · ${selectedCategory}` : ""}
        </StSectionTitle>
        <StSectionHeaderActions>
          {selectedCategory ? (
            <StFilterChip type="button" onClick={onClearCategory}>
              {selectedCategory} 필터 해제
            </StFilterChip>
          ) : null}
          {selectedMonth ? (
            <StFilterChip type="button" onClick={onClearMonth}>
              {selectedMonth} 필터 해제
            </StFilterChip>
          ) : null}
          {!selectedCategory && !selectedMonth ? (
            <StFilterChipPlaceholder aria-hidden="true" />
          ) : null}
          <SectionAmountToggle
            hidden={amount.hidden}
            onToggle={amount.onToggle}
            label="월별 흐름"
          />
        </StSectionHeaderActions>
      </StSectionHeader>
      {selectedCategory ? (
        <StPaymentMixLegend aria-label="막대 색 설명">
          <li>
            <i style={{ background: CATEGORY_COLOR }} />
            {selectedCategory}
          </li>
          <li>
            <i style={{ background: MIX_COLORS.other }} />
            그 달 나머지 지출
          </li>
        </StPaymentMixLegend>
      ) : showPaymentMix ? (
        <StPaymentMixLegend aria-label="막대 색 설명">
          <li>
            <i style={{ background: MIX_COLORS.credit }} />
            신용카드 (공제 15%)
          </li>
          <li>
            <i style={{ background: MIX_COLORS.debit }} />
            체크·현금영수증 (30%)
          </li>
          <li>
            <i style={{ background: MIX_COLORS.other }} />
            공제 제외
          </li>
        </StPaymentMixLegend>
      ) : null}
      {monthlyRows.every((row) => row.amount === 0) ? (
        <StEmpty>해당 연도 내역이 없습니다.</StEmpty>
      ) : (
        <>
          <StMonthChart>
            {monthlyRows.map((row) => {
              const isActive = selectedMonth === row.month;
              const height =
                row.amount > 0 && maxMonthlyAmount > 0
                  ? Math.max((row.amount / maxMonthlyAmount) * 96, 6)
                  : 2;
              return (
                <StMonthChartCol
                  key={`chart-${row.month}`}
                  type="button"
                  $active={isActive}
                  onClick={() => onToggleMonth(row.month)}
                  title={
                    selectedCategory && row.amount > 0
                      ? `${row.month} ${maskAmount(row.amount)} 중 ${selectedCategory} ${maskAmount(row.categoryAmount || 0)}`
                      : showPaymentMix && row.amount > 0
                      ? `${row.month} ${maskAmount(row.amount)} · 신용 ${maskAmount(row.credit)} · 체크·현금 ${maskAmount(row.debit)}`
                      : `${row.month} ${maskAmount(row.amount)}`
                  }
                >
                  <StMonthChartTrack>
                    <StMonthChartBar
                      style={{ height: `${height}px` }}
                      $active={isActive}
                      $empty={row.amount === 0}
                      $stacked={Boolean(selectedCategory || showPaymentMix) && row.amount > 0}
                    >
                      {selectedCategory && row.amount > 0 ? (
                        <>
                          <StMonthChartSegment
                            style={{
                              flexGrow: Math.max(row.amount - (row.categoryAmount || 0), 0),
                              background: MIX_COLORS.other,
                            }}
                          />
                          <StMonthChartSegment
                            style={{
                              flexGrow: row.categoryAmount || 0,
                              background: CATEGORY_COLOR,
                            }}
                          />
                        </>
                      ) : showPaymentMix && row.amount > 0 ? (
                        <>
                          <StMonthChartSegment
                            style={{
                              flexGrow: Math.max(row.amount - row.credit - row.debit, 0),
                              background: MIX_COLORS.other,
                            }}
                          />
                          <StMonthChartSegment
                            style={{ flexGrow: row.credit, background: MIX_COLORS.credit }}
                          />
                          <StMonthChartSegment
                            style={{ flexGrow: row.debit, background: MIX_COLORS.debit }}
                          />
                        </>
                      ) : null}
                    </StMonthChartBar>
                  </StMonthChartTrack>
                  <StMonthChartLabel $active={isActive}>
                    {row.month.replace("월", "")}
                  </StMonthChartLabel>
                </StMonthChartCol>
              );
            })}
          </StMonthChart>
          <StMonthlyList>
            {monthlyRows.map((row) => {
              const isActive = selectedMonth === row.month;
              const ratio =
                row.amount > 0 && maxMonthlyAmount > 0
                  ? (row.amount / maxMonthlyAmount) * 100
                  : 0;

              return (
                <StMonthLine
                  key={row.month}
                  type="button"
                  $active={isActive}
                  onClick={() => onToggleMonth(row.month)}
                >
                  <strong>{row.month}</strong>
                  <span>{row.count}건</span>
                  <div className="track">
                    <div
                      className="fill"
                      style={{ width: `${Math.max(ratio, row.amount > 0 ? 8 : 0)}%` }}
                    >
                      {selectedCategory && row.amount > 0 ? (
                        <div
                          className="part"
                          style={{
                            width: `${((row.categoryAmount || 0) / row.amount) * 100}%`,
                          }}
                        />
                      ) : null}
                    </div>
                  </div>
                  <em>{maskAmount(row.amount)}</em>
                  {selectedCategory ? (
                    row.categoryAmount ? (
                      <small className="mix">
                        {selectedCategory} {maskAmount(row.categoryAmount)} ·{" "}
                        {Math.round((row.categoryAmount / row.amount) * 100)}%
                      </small>
                    ) : null
                  ) : showPaymentMix && (mixText(row) || row.cashOut > 0) ? (
                    <small className="mix">
                      {mixText(row)}
                      {mixText(row) && row.cashOut > 0 ? " · " : ""}
                      {row.cashOut > 0
                        ? `영수증 없는 현금 ${maskAmount(row.cashOut)} (공제 제외)`
                        : ""}
                    </small>
                  ) : null}
                </StMonthLine>
              );
            })}
          </StMonthlyList>
        </>
      )}
    </StCard>
  );
}
