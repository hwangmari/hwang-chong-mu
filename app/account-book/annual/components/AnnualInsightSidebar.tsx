import {
  StCard,
  StSideColumn,
  StSectionHeader,
  StSectionTitle,
  StSectionMeta,
  StEmpty,
  StCategoryList,
  StCategoryItem,
  StPaymentLegend,
  StLegendItem,
  StCatSummaryList,
  StCatGroup,
  StCatButton,
  StCatMain,
  StCatRight,
  StCatChevron,
  StCatItems,
  StCatItem,
} from "../page.styles";
import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import AnnualCardDeductionCard from "./AnnualCardDeductionCard";
import SectionAmountToggle from "../../components/SectionAmountToggle";
import type {
  AmountSection,
  AnnualKind,
  PaymentKey,
  SectionAmount,
} from "../types";
import type { ResolvedAccountEntry } from "../../types";

const PAYMENT_META: Array<{ key: PaymentKey; label: string; color: string }> = [
  { key: "cash", label: "현금", color: "#868a92" },
  { key: "card", label: "카드", color: "#888c94" },
  { key: "check_card", label: "체크카드", color: "#3f8f8a" },
];

function formatCompactPercent(value: number) {
  return `${value.toFixed(1)}%`;
}

type LabeledRow = {
  label: string;
  amount: number;
  ratio: number;
};

type CategoryGroup = {
  category: string;
  count: number;
  total: number;
  entries: ResolvedAccountEntry[];
};

type AnnualInsightSidebarProps = {
  kind: AnnualKind;
  selectedYear: number;
  selectedMonth: string | null;
  selectedCategory: string | null;
  incomeSourceRows: LabeledRow[];
  incomeMemberRows: LabeledRow[];
  paymentTotals: Record<PaymentKey, number>;
  insightTotal: number;
  insightCategoryGroups: CategoryGroup[];
  openAccordions: Record<string, boolean>;
  /** 카드(섹션)마다 금액을 따로 열고 닫는다 */
  amountFor: (key: AmountSection) => SectionAmount;
  onToggleCategory: (category: string) => void;
  /** 카드 소득공제 카드용 — 지출 연간 상세에서만 보인다 */
  deduction?: {
    entries: ResolvedAccountEntry[];
    salaryEstimate: number;
    storageKey: string;
  };
};

export default function AnnualInsightSidebar({
  kind,
  selectedYear,
  selectedMonth,
  selectedCategory,
  incomeSourceRows,
  incomeMemberRows,
  paymentTotals,
  insightTotal,
  insightCategoryGroups,
  openAccordions,
  amountFor,
  onToggleCategory,
  deduction,
}: AnnualInsightSidebarProps) {
  const incomeSourceAmount = amountFor("incomeSource");
  const incomeMemberAmount = amountFor("incomeMember");
  const paymentAmount = amountFor("payment");
  const categoryAmount = amountFor("category");
  return (
    <StSideColumn>
      {kind === "income" ? (
        <>
          <StCard>
            <StSectionHeader>
              <StSectionTitle>들어온 항목</StSectionTitle>
              <StSectionMeta>
                {selectedMonth
                  ? `${selectedMonth} 기준`
                  : `${selectedYear}년 전체`}
              </StSectionMeta>
              <SectionAmountToggle
                hidden={incomeSourceAmount.hidden}
                onToggle={incomeSourceAmount.onToggle}
                label="들어온 항목"
              />
            </StSectionHeader>
            {incomeSourceRows.length === 0 ? (
              <StEmpty>수입 항목 데이터가 없습니다.</StEmpty>
            ) : (
              <StCategoryList>
                {incomeSourceRows.map((row) => (
                  <StCategoryItem key={row.label}>
                    <div>
                      <strong>{row.label}</strong>
                      <span>{formatCompactPercent(row.ratio)}</span>
                    </div>
                    <em>{incomeSourceAmount.mask(row.amount)}</em>
                  </StCategoryItem>
                ))}
              </StCategoryList>
            )}
          </StCard>

          <StCard>
            <StSectionHeader>
              <StSectionTitle>기록한 사람</StSectionTitle>
              <StSectionMeta>
                {selectedMonth
                  ? `${selectedMonth} 기준`
                  : `${selectedYear}년 전체`}
              </StSectionMeta>
              <SectionAmountToggle
                hidden={incomeMemberAmount.hidden}
                onToggle={incomeMemberAmount.onToggle}
                label="기록한 사람"
              />
            </StSectionHeader>
            {incomeMemberRows.length === 0 ? (
              <StEmpty>작성자 데이터가 없습니다.</StEmpty>
            ) : (
              <StCategoryList>
                {incomeMemberRows.map((row) => (
                  <StCategoryItem key={row.label}>
                    <div>
                      <strong>{row.label}</strong>
                      <span>{formatCompactPercent(row.ratio)}</span>
                    </div>
                    <em>{incomeMemberAmount.mask(row.amount)}</em>
                  </StCategoryItem>
                ))}
              </StCategoryList>
            )}
          </StCard>
        </>
      ) : (
        <>
          {kind !== "asset" ? (
            <StCard>
              <StSectionHeader>
                <StSectionTitle>결제 수단 비중</StSectionTitle>
                <StSectionMeta>
                  {selectedMonth
                    ? `${selectedMonth} 기준`
                    : `${selectedYear}년 전체`}
                </StSectionMeta>
                <SectionAmountToggle
                  hidden={paymentAmount.hidden}
                  onToggle={paymentAmount.onToggle}
                  label="결제 수단 비중"
                />
              </StSectionHeader>
              <StPaymentLegend>
                {PAYMENT_META.map((payment) => {
                  const value = paymentTotals[payment.key];
                  const ratio =
                    insightTotal > 0 ? (value / insightTotal) * 100 : 0;

                  return (
                    <StLegendItem key={payment.key}>
                      <div className="info">
                        <span
                          className="dot"
                          style={{ background: payment.color }}
                        />
                        <strong>{payment.label}</strong>
                      </div>
                      <div className="meta">
                        <em>{paymentAmount.mask(value)}</em>
                        <span>{formatCompactPercent(ratio)}</span>
                      </div>
                    </StLegendItem>
                  );
                })}
              </StPaymentLegend>
            </StCard>
          ) : null}

          {kind === "expense" && deduction ? (
            <AnnualCardDeductionCard
              year={selectedYear}
              entries={deduction.entries}
              salaryEstimate={deduction.salaryEstimate}
              storageKey={deduction.storageKey}
              // 따로 여닫는 버튼이 없어 바로 위 결제수단 카드의 금액 보기 상태를 따른다
              maskAmount={paymentAmount.mask}
            />
          ) : null}

          <StCard>
            <StSectionHeader>
              <StSectionTitle>많이 나온 분류</StSectionTitle>
              <StSectionMeta>
                {selectedMonth
                  ? `${selectedMonth} 기준`
                  : `${selectedYear}년 전체`}
              </StSectionMeta>
              <SectionAmountToggle
                hidden={categoryAmount.hidden}
                onToggle={categoryAmount.onToggle}
                label="많이 나온 분류"
              />
            </StSectionHeader>
            {insightCategoryGroups.length === 0 ? (
              <StEmpty>분류할 데이터가 없습니다.</StEmpty>
            ) : (
              <StCatSummaryList>
                {insightCategoryGroups.map((group) => {
                  const isOpen = openAccordions[group.category] ?? false;
                  const ratio =
                    insightTotal > 0 ? (group.total / insightTotal) * 100 : 0;
                  return (
                    <StCatGroup key={group.category}>
                      <StCatButton
                        type="button"
                        $active={selectedCategory === group.category}
                        onClick={() => onToggleCategory(group.category)}
                      >
                        <StCatMain>
                          <strong>{group.category}</strong>
                          <span>
                            {formatCompactPercent(ratio)} · {group.count}건
                          </span>
                        </StCatMain>
                        <StCatRight>
                          <em>{categoryAmount.mask(group.total)}</em>
                          <StCatChevron $open={isOpen} aria-hidden>
                            <ExpandMoreRoundedIcon fontSize="inherit" />
                          </StCatChevron>
                        </StCatRight>
                      </StCatButton>
                      {isOpen ? (
                        <StCatItems>
                          {group.entries.map((entry) => (
                            <StCatItem key={entry.resolvedId}>
                              <div>
                                <strong>{entry.item}</strong>
                                <span>
                                  {entry.date}
                                  {entry.subCategory
                                    ? ` · ${entry.subCategory}`
                                    : ""}
                                </span>
                              </div>
                              <em>{categoryAmount.mask(entry.amount)}</em>
                            </StCatItem>
                          ))}
                        </StCatItems>
                      ) : null}
                    </StCatGroup>
                  );
                })}
              </StCatSummaryList>
            )}
          </StCard>
        </>
      )}
    </StSideColumn>
  );
}
