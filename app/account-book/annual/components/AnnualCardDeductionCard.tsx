"use client";

import { useEffect, useState } from "react";
import {
  StCard,
  StSectionHeader,
  StSectionTitle,
  StSectionMeta,
  StDeductionBar,
  StDeductionHint,
  StDeductionList,
  StDeductionNote,
  StDeductionSalary,
} from "../page.styles";
import type { ResolvedAccountEntry } from "../../types";

/**
 * 신용카드 등 소득공제(연말정산) 추정.
 * 총급여의 25%(최저사용금액)를 넘게 쓴 부분부터 공제된다.
 * 공제율: 신용카드 15% · 체크카드·현금영수증 30%. 문턱은 공제율이 낮은 신용카드 사용분부터 채운다.
 * 기본 한도: 총급여 7천만 원 이하 300만 원, 초과 250만 원.
 * 전통시장·대중교통·도서공연 추가 공제와 그 한도는 가계부에 구분이 없어 넣지 않았다.
 */
const MIN_USE_RATE = 0.25;
const CREDIT_RATE = 0.15;
const DEBIT_RATE = 0.3;

function deductionLimit(salary: number) {
  return salary <= 70_000_000 ? 3_000_000 : 2_500_000;
}

/**
 * 공제 대상 사용액: 신용카드 / 체크카드+현금영수증.
 * 빠지는 돈도 따로 센다 — 현금영수증 없는 현금(cashOut) / 실적 제외 표시한 공과금·상품권 등(otherOut).
 */
export function sumDeductibleUsage(entries: ResolvedAccountEntry[]) {
  let credit = 0;
  let checkCard = 0;
  let cashIn = 0;
  let cashOut = 0;
  let otherOut = 0;
  for (const entry of entries) {
    if (entry.type !== "expense") continue;
    if (entry.benefitExcluded) otherOut += entry.amount;
    else if (entry.payment === "card") credit += entry.amount;
    else if (entry.payment === "check_card") checkCard += entry.amount;
    else if (entry.cashReceipt) cashIn += entry.amount;
    else cashOut += entry.amount;
  }
  // debit = 30% 공제분(체크카드 + 현금영수증 받은 현금)
  return { credit, checkCard, cashIn, debit: checkCard + cashIn, cashOut, otherOut };
}

export function estimateCardDeduction(
  salary: number,
  credit: number,
  debit: number,
) {
  const minUse = Math.round(salary * MIN_USE_RATE);
  const used = credit + debit;
  const limit = deductionLimit(salary);
  if (salary <= 0 || used <= minUse) {
    return { minUse, used, over: 0, deduction: 0, limit };
  }
  // 문턱(최저사용금액)은 공제율이 낮은 신용카드부터 채운다
  const thresholdCut =
    minUse <= credit
      ? minUse * CREDIT_RATE
      : credit * CREDIT_RATE + (minUse - credit) * DEBIT_RATE;
  const raw = credit * CREDIT_RATE + debit * DEBIT_RATE - thresholdCut;
  return {
    minUse,
    used,
    over: used - minUse,
    deduction: Math.min(Math.max(Math.round(raw), 0), limit),
    limit,
  };
}

type Props = {
  year: number;
  /** 저축·카드대금 등을 뺀 그해 지출 내역 */
  entries: ResolvedAccountEntry[];
  /** 가계부 급여·상여 기록 합계 (세후일 수 있어 직접 고칠 수 있게 한다) */
  salaryEstimate: number;
  /** 직접 고친 총급여를 이 브라우저에 기억할 키 */
  storageKey: string;
  maskAmount: (value: number) => string;
};

function readSavedSalary(key: string) {
  try {
    const saved = Number(window.localStorage.getItem(key));
    return Number.isFinite(saved) && saved > 0 ? saved : null;
  } catch {
    return null;
  }
}

export default function AnnualCardDeductionCard({
  year,
  entries,
  salaryEstimate,
  storageKey,
  maskAmount,
}: Props) {
  const [customSalary, setCustomSalary] = useState<number | null>(null);

  useEffect(() => {
    // 브라우저 저장값은 화면이 뜬 뒤에만 읽을 수 있다
    setCustomSalary(readSavedSalary(storageKey));
  }, [storageKey]);

  const salary = customSalary ?? salaryEstimate;
  const { credit, checkCard, cashIn, debit, cashOut, otherOut } =
    sumDeductibleUsage(entries);
  const { minUse, used, over, deduction, limit } = estimateCardDeduction(
    salary,
    credit,
    debit,
  );
  const progress = minUse > 0 ? Math.min(used / minUse, 1) * 100 : 0;
  const usedRatio = salary > 0 ? (used / salary) * 100 : 0;

  const saveSalary = (value: string) => {
    const next = Number(value.replace(/[^\d]/g, ""));
    const valid = Number.isFinite(next) && next > 0 ? next : null;
    setCustomSalary(valid);
    try {
      if (valid) window.localStorage.setItem(storageKey, String(valid));
      else window.localStorage.removeItem(storageKey);
    } catch {
      // 저장이 막힌 브라우저면 이번 화면에서만 쓴다
    }
  };

  return (
    <StCard>
      <StSectionHeader>
        <StSectionTitle>카드 소득공제</StSectionTitle>
        <StSectionMeta>{year}년 전체 · 추정</StSectionMeta>
      </StSectionHeader>

      <StDeductionSalary>
        <span>총급여(세전)</span>
        <input
          inputMode="numeric"
          aria-label="총급여(세전)"
          value={salary > 0 ? salary.toLocaleString("ko-KR") : ""}
          placeholder="연봉을 입력해 주세요"
          onChange={(event) => saveSalary(event.target.value)}
        />
        {customSalary !== null && salaryEstimate > 0 ? (
          <button type="button" onClick={() => saveSalary("")}>
            가계부 급여로
          </button>
        ) : null}
      </StDeductionSalary>

      {salary <= 0 ? (
        <StDeductionNote>
          총급여를 넣으면 공제 문턱(25%)과 예상 공제액을 계산해요.
        </StDeductionNote>
      ) : (
        <>
          <StDeductionBar $done={over > 0} aria-hidden>
            <span style={{ width: `${progress}%` }} />
          </StDeductionBar>
          <StDeductionHint>
            {over > 0 ? (
              <>
                문턱을 넘었어요 · 넘은 금액 <strong>{maskAmount(over)}</strong>
              </>
            ) : (
              <>
                문턱까지 <strong>{maskAmount(minUse - used)}</strong> 남았어요
              </>
            )}
          </StDeductionHint>

          <StDeductionList>
            <div>
              <dt>공제 문턱 (총급여 25%)</dt>
              <dd>{maskAmount(minUse)}</dd>
            </div>
            <div>
              <dt>
                공제 대상 사용 <small>총급여의 {usedRatio.toFixed(1)}%</small>
              </dt>
              <dd>{maskAmount(used)}</dd>
            </div>
            <div>
              <dt>· 신용카드 (15%)</dt>
              <dd>{maskAmount(credit)}</dd>
            </div>
            <div>
              <dt>· 체크카드 (30%)</dt>
              <dd>{maskAmount(checkCard)}</dd>
            </div>
            <div>
              <dt>· 현금 · 현금영수증 받음 (30%)</dt>
              <dd>{maskAmount(cashIn)}</dd>
            </div>
            <div className="out">
              <dt>공제 제외 (가계부엔 포함)</dt>
              <dd>{maskAmount(cashOut + otherOut)}</dd>
            </div>
            <div className="out">
              <dt>· 현금 (현금영수증 없음)</dt>
              <dd>{maskAmount(cashOut)}</dd>
            </div>
            {otherOut > 0 ? (
              <div className="out">
                <dt>· 공과금·상품권 등 (실적 제외)</dt>
                <dd>{maskAmount(otherOut)}</dd>
              </div>
            ) : null}
            <div className="total">
              <dt>예상 소득공제</dt>
              <dd>{maskAmount(deduction)}</dd>
            </div>
          </StDeductionList>

          <StDeductionNote>
            {over > 0
              ? "문턱을 넘은 뒤에는 체크카드·현금영수증이 신용카드보다 2배(30%) 공제돼요. "
              : "문턱을 넘기 전까지는 혜택 많은 신용카드가 유리해요. "}
            한도 {maskAmount(limit)}. 전통시장·대중교통 추가 공제는 넣지
            않았어요. 현금을 쓸 땐 현금영수증을 받으면 30% 공제에 들어가요.
          </StDeductionNote>
        </>
      )}
    </StCard>
  );
}
