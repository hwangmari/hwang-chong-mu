"use client";

import { useMemo } from "react";
import styled from "styled-components";
import SectionAmountToggle from "./SectionAmountToggle";
import { formatAmount } from "./WorkspaceLedgerView/utils";

export type AssetFlowRow = {
  monthNumber: number;
  monthLabel: string;
  monthly: number;
  cumulative: number;
};

type Props = {
  rows: AssetFlowRow[];
  totalSavings: number;
  annualGoal: number;
  isLoading: boolean;
  year: number;
  isAmountHidden: boolean;
  /** 있으면 제목 옆에 이 섹션만 금액을 열고 닫는 버튼 (연간 상세) */
  onToggleAmount?: () => void;
};

function signed(value: number) {
  return `${value > 0 ? "+" : value < 0 ? "-" : ""}${Math.abs(
    value,
  ).toLocaleString()}원`;
}

export default function AssetAnnualFlow({
  rows,
  totalSavings,
  annualGoal,
  isLoading,
  year,
  isAmountHidden,
  onToggleAmount,
}: Props) {
  const yearNet = useMemo(
    () => rows.reduce((sum, row) => sum + row.monthly, 0),
    [rows],
  );
  const yearEndCumulative = rows[rows.length - 1]?.cumulative || 0;
  const maxMonthly = useMemo(
    () => Math.max(...rows.map((row) => Math.abs(row.monthly)), 1),
    [rows],
  );
  const maxCumulative = useMemo(
    () => Math.max(...rows.map((row) => Math.abs(row.cumulative)), 1),
    [rows],
  );

  const mask = (value: number) =>
    isAmountHidden ? "•••••" : formatAmount(value);
  const maskSigned = (value: number) =>
    isAmountHidden ? "•••••" : signed(value);

  const hasData =
    rows.some((row) => row.monthly !== 0) || (rows[0]?.cumulative ?? 0) !== 0;

  return (
    <StCard>
      <StHeader>
        <div>
          <StTitleRow>
            <StTitle>{year}년 자산 축적 흐름</StTitle>
            {onToggleAmount ? (
              <SectionAmountToggle
                hidden={isAmountHidden}
                onToggle={onToggleAmount}
                label="자산 축적 흐름"
              />
            ) : null}
          </StTitleRow>
          <StSubTitle>
            실제 저축(입금·가계부)만 · 이체·초기잔액은 제외해요.
          </StSubTitle>
        </div>
        <StStatWrap>
          <StStat>
            <span>올해 저축</span>
            <strong>{maskSigned(yearNet)}</strong>
          </StStat>
          <StStat>
            <span>연말 누적</span>
            <strong>{mask(yearEndCumulative)}</strong>
          </StStat>
          <StStat>
            <span>전체 저축</span>
            <strong>{mask(totalSavings)}</strong>
          </StStat>
        </StStatWrap>
      </StHeader>

      {annualGoal > 0 ? (
        <StGoalCard>
          <StGoalTop>
            <span>연 목표</span>
            <strong>{mask(annualGoal)}</strong>
          </StGoalTop>
          <StGoalBar>
            <StGoalFill
              style={{
                width: `${Math.min(
                  Math.max((yearNet / annualGoal) * 100, 0),
                  100,
                )}%`,
              }}
            />
          </StGoalBar>
          <StGoalBottom>
            <span>
              달성 {Math.max((yearNet / annualGoal) * 100, 0).toFixed(0)}%
            </span>
            <span>
              {yearNet >= annualGoal
                ? "목표 달성 🎉"
                : `남은 ${mask(Math.max(annualGoal - yearNet, 0))}`}
            </span>
          </StGoalBottom>
        </StGoalCard>
      ) : null}

      {isLoading ? (
        <StEmpty>불러오는 중…</StEmpty>
      ) : !hasData ? (
        <StEmpty>
          아직 저축 내역이 없어요. 통장에 입금하거나 가계부에서 저축을 기록하면
          여기에 월별 저축 흐름이 쌓여요.
        </StEmpty>
      ) : (
        <StTable>
          <StTableHead>
            <span>월</span>
            <span className="chart">월 저축</span>
            <span className="num">월 저축</span>
            <span className="num">누적</span>
          </StTableHead>
          {rows.map((row) => {
            const monthlyWidth =
              row.monthly === 0
                ? 0
                : Math.max((Math.abs(row.monthly) / maxMonthly) * 100, 6);
            const cumulativeWidth = Math.max(
              (Math.abs(row.cumulative) / maxCumulative) * 100,
              row.cumulative === 0 ? 0 : 4,
            );
            return (
              <StRow key={row.monthNumber}>
                <span>{row.monthLabel}</span>
                <StBars className="chart">
                  <StCumulativeBar style={{ width: `${cumulativeWidth}%` }} />
                  <StMonthlyBar
                    style={{ width: `${monthlyWidth}%` }}
                    $negative={row.monthly < 0}
                  />
                </StBars>
                <StNum className="num" $muted={row.monthly === 0}>
                  {row.monthly === 0 ? "-" : maskSigned(row.monthly)}
                </StNum>
                <StNum className="num" $strong>
                  {mask(row.cumulative)}
                </StNum>
              </StRow>
            );
          })}
        </StTable>
      )}
    </StCard>
  );
}

const StCard = styled.section`
  border: 1px solid #e9eaec;
  border-radius: 18px;
  background: #fdfdfe;
  padding: 1.1rem 1.2rem;
`;

const StGoalCard = styled.div`
  margin-bottom: 0.9rem;
  padding: 0.75rem 0.85rem;
  border-radius: 14px;
  background: #f5f8fe;
  border: 1px solid #e4edfb;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
`;

const StGoalTop = styled.div`
  display: flex;
  align-items: baseline;
  justify-content: space-between;

  span {
    font-size: 0.76rem;
    font-weight: 800;
    color: #5b83c4;
  }

  strong {
    font-size: 0.92rem;
    font-weight: 900;
    color: #2b3441;
  }
`;

const StGoalBar = styled.div`
  height: 0.5rem;
  border-radius: 999px;
  background: #dfe8f8;
  overflow: hidden;
`;

const StGoalFill = styled.div`
  height: 100%;
  border-radius: inherit;
  background: #3182f6;
`;

const StGoalBottom = styled.div`
  display: flex;
  justify-content: space-between;

  span {
    font-size: 0.74rem;
    font-weight: 800;
    color: #6a7c9c;
  }
`;

const StTitleRow = styled.div`
  display: flex;
  align-items: center;
  gap: 0.5rem;
`;

const StHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
  flex-wrap: wrap;
  margin-bottom: 0.9rem;
`;

const StTitle = styled.h3`
  font-size: 1rem;
  font-weight: 900;
  color: #2b3441;
`;

const StSubTitle = styled.p`
  margin-top: 0.15rem;
  font-size: 0.76rem;
  color: #868a92;
`;

const StStatWrap = styled.div`
  display: flex;
  gap: 1.1rem;
  flex-wrap: wrap;
`;

const StStat = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.15rem;

  span {
    font-size: 0.7rem;
    color: #9aa0a8;
    font-weight: 700;
  }

  strong {
    font-size: 0.92rem;
    font-weight: 900;
    color: #222b36;
  }
`;

const StEmpty = styled.p`
  font-size: 0.84rem;
  color: #8a8e95;
  line-height: 1.6;
`;

const columns = "2.2rem minmax(0, 1fr) 6.5rem 7rem";

const StTable = styled.div`
  display: flex;
  flex-direction: column;
`;

const StTableHead = styled.div`
  display: grid;
  grid-template-columns: ${columns};
  gap: 0.5rem;
  padding: 0 0.15rem 0.5rem;
  align-items: center;

  span {
    font-size: 0.7rem;
    font-weight: 800;
    color: #9aa0a8;
    text-align: right;
  }

  span:first-child {
    text-align: left;
  }

  .chart {
    text-align: left;
  }

  @media (max-width: 640px) {
    grid-template-columns: 2rem minmax(0, 1fr) 5.2rem;
    .chart {
      display: none;
    }
  }
`;

const StRow = styled.div`
  display: grid;
  grid-template-columns: ${columns};
  gap: 0.5rem;
  align-items: center;
  padding: 0.42rem 0.15rem;
  border-top: 1px solid #eef0f2;

  > span:first-child {
    font-size: 0.8rem;
    font-weight: 700;
    color: #5a606a;
  }

  @media (max-width: 640px) {
    grid-template-columns: 2rem minmax(0, 1fr) 5.2rem;
    .chart {
      display: none;
    }
  }
`;

const StBars = styled.div`
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
`;

const StCumulativeBar = styled.div`
  height: 6px;
  border-radius: 999px;
  background: #d7e3f9;
`;

const StMonthlyBar = styled.div<{ $negative: boolean }>`
  height: 6px;
  border-radius: 999px;
  background: ${({ $negative }) => ($negative ? "#f0a9af" : "#3182f6")};
`;

const StNum = styled.span<{ $muted?: boolean; $strong?: boolean }>`
  text-align: right;
  font-size: 0.8rem;
  font-weight: ${({ $strong }) => ($strong ? 900 : 700)};
  color: ${({ $muted, $strong }) =>
    $muted ? "#b6bac1" : $strong ? "#222b36" : "#4e5560"};
  white-space: nowrap;
`;
