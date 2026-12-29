"use client";

import { useEffect, useState } from "react";
import GiftEntryForm, { type FormState } from "./GiftEntryForm";
import { StModalBox, StModalNotice, StModalOverlay } from "../page.styles";
import type { GiftEntry, GiftEntryInput } from "../types";

type Props = {
  entry: GiftEntry;
  // 지금 고른 관계에서 전에 썼던 세부 항목 (부모가 계산해서 넘김)
  suggestDetails: (relation: FormState["relation"]) => string[];
  onSave: (input: GiftEntryInput) => Promise<void>;
  onClose: () => void;
  /** 창 위에 한 줄 안내 (예: 가계부에서 넘어온 내역 원문) */
  notice?: React.ReactNode;
  /** 창 이름. 기본은 "기록 수정" */
  label?: string;
};

function toForm(entry: GiftEntry): FormState {
  return {
    // id 가 비어 있으면 새 기록으로 담는다 (가계부에서 미리 채워 넘어온 경우)
    id: entry.id || null,
    date: entry.date,
    eventType: entry.eventType,
    direction: entry.direction,
    personName: entry.personName,
    relation: entry.relation,
    relationDetail: entry.relationDetail,
    amount: String(entry.amount),
    memo: entry.memo,
  };
}

// 목록에서 "수정"을 누르면 그 자리에서 뜨는 수정 창. 폼은 새 기록과 같은 GiftEntryForm을 재사용한다.
export default function EditEntryModal({
  entry,
  suggestDetails,
  onSave,
  onClose,
  notice,
  label = "기록 수정",
}: Props) {
  const [form, setForm] = useState<FormState>(() => toForm(entry));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // ESC로 닫기
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onClose]);

  async function submit() {
    const personName = form.personName.trim();
    const amount = Number(form.amount);
    if (!form.date) return setError("날짜를 입력해 주세요.");
    if (!personName) return setError("상대방 이름을 입력해 주세요.");
    if (!Number.isFinite(amount) || amount <= 0) {
      return setError("금액을 0보다 크게 입력해 주세요.");
    }
    setBusy(true);
    setError("");
    try {
      await onSave({
        id: entry.id || undefined,
        date: form.date,
        eventType: form.eventType,
        direction: form.direction,
        personName,
        relation: form.relation,
        relationDetail: form.relationDetail.trim(),
        amount: Math.round(amount),
        memo: form.memo.trim(),
      });
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "저장에 실패했어요.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <StModalOverlay onClick={() => !busy && onClose()} />
      <StModalBox role="dialog" aria-modal="true" aria-label={label}>
        {notice ? <StModalNotice>{notice}</StModalNotice> : null}
        <GiftEntryForm
          form={form}
          detailSuggestions={suggestDetails(form.relation)}
          error={error}
          busy={busy}
          onChange={(patch) => setForm((prev) => ({ ...prev, ...patch }))}
          onSubmit={submit}
          // 저장 중에는 닫지 않는다 (닫은 뒤 저장이 끝나면 다음 창까지 같이 닫히는 일을 막는다)
          onCancel={() => {
            if (!busy) onClose();
          }}
          cancelLabel={entry.id ? undefined : "담지 않기"}
        />
      </StModalBox>
    </>
  );
}
