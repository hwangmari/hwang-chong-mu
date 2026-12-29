"use client";

// 가계부에서 경조사 내역을 저장하면 경조사비 장부에도 바로 남길 수 있게 이어 준다.
// 가계부에는 상대방 이름·관계가 없어서 자동으로 넣지 않고,
// 추측한 값을 채운 창을 띄워 한 번 확인한 뒤 담는다. (장부 쪽 "가계부에서 가져오기"와 같은 추측 규칙)
import { useCallback, useState, type ReactNode } from "react";
import EditEntryModal from "@/app/gift-log/components/EditEntryModal";
import {
  giftCandidateFromEntry,
  giftMatchKey,
} from "@/app/gift-log/importFromAccountBook";
import type { GiftEntry, GiftRelation } from "@/app/gift-log/types";
import { useAuth } from "@/hooks/useAuth";
import { fetchGiftEntries, saveGiftEntry } from "@/services/giftLog";
import { extractFixedExpenseTemplateId } from "../components/WorkspaceLedgerView/fixedExpense";
import { isSavingsCategory } from "../components/WorkspaceLedgerView/utils";
import type { AccountEntry } from "../types";

type Draft = {
  /** 가계부 내역 id — 줄에서 이 창을 찾고 지우는 열쇠 */
  sourceId: string;
  /** 물어볼 때 로그인해 있던 통합 계정 */
  userId: string;
  entry: GiftEntry;
  hint: string;
  known: GiftEntry[];
  /** 같은 날짜·금액 기록이 장부에 이미 있을 때 그 사람 이름들 (다른 사람일 수 있어 묻기는 한다) */
  similar: string[];
};

export function useGiftLogLink(): {
  /** 가계부 내역 저장이 끝난 뒤 부른다. 경조사가 아니거나 로그인 전이면 아무 일도 없다. */
  offerGiftLog: (entry: AccountEntry) => void;
  giftLogModal: ReactNode;
} {
  const { user } = useAuth();
  // 문장 등록처럼 여러 건을 한 번에 저장하면 후보도 여러 개라, 줄을 세워 하나씩 묻는다
  const [queue, setQueue] = useState<Draft[]>([]);
  // 물어볼 때 로그인해 있던 계정의 창만 보여 준다 (로그아웃·계정 전환 뒤 다른 장부에 담기지 않게)
  const userId = user?.id ?? null;
  const draft = queue.find((d) => d.userId === userId) ?? null;

  const offerGiftLog = useCallback(
    (entry: AccountEntry) => {
      // 장부는 통합 계정에 묶여 있어 로그인했을 때만 담을 수 있다
      if (!user) return;
      // "결혼자금 적금" 같은 저축과, 달마다 자동으로 들어가는 고정 지출은 경조사비가 아니다
      if (isSavingsCategory(entry.category)) return;
      if (extractFixedExpenseTemplateId(entry.rawText)) return;
      const candidate = giftCandidateFromEntry(entry);
      if (!candidate) return;

      void (async () => {
        let known: GiftEntry[];
        try {
          known = await fetchGiftEntries();
        } catch {
          return; // 장부를 못 읽으면 조용히 넘어간다 — 가계부 저장은 이미 끝났다
        }
        // 같은 날짜·금액·방향에 이름까지 같으면 이미 담은 기록이라 묻지 않는다.
        // 이름이 다르거나 못 알아냈으면 다른 사람일 수 있으니(같은 날 결혼식 두 곳 등) 알려 주고 묻는다.
        const key = giftMatchKey(candidate);
        const sameKey = known.filter((e) => giftMatchKey(e) === key);
        if (
          candidate.guessedName &&
          sameKey.some((e) => e.personName === candidate.guessedName)
        ) {
          return;
        }

        // 같은 이름을 전에 적었다면 그때 고른 관계를 그대로 채운다
        const prior = candidate.guessedName
          ? known.find((e) => e.personName === candidate.guessedName)
          : undefined;
        const next: Draft = {
          sourceId: candidate.sourceId,
          userId: user.id,
          hint: candidate.hint,
          known,
          similar: [...new Set(sameKey.map((e) => e.personName))],
          entry: {
            id: "",
            date: candidate.date,
            eventType: candidate.guessedEventType,
            direction: candidate.direction,
            personName: candidate.guessedName,
            relation: prior?.relation ?? "etc",
            relationDetail: prior?.relationDetail ?? "",
            amount: candidate.amount,
            memo: "",
            returned: false,
            createdAt: "",
          },
        };
        setQueue((prev) =>
          prev.some((d) => d.sourceId === next.sourceId) ? prev : [...prev, next],
        );
      })();
    },
    [user],
  );

  const suggestDetails = useCallback(
    (relation: GiftRelation) => {
      const seen = new Set<string>();
      for (const e of draft?.known ?? []) {
        const detail = e.relationDetail.trim();
        if (e.relation === relation && detail) seen.add(detail);
      }
      return [...seen].slice(0, 8);
    },
    [draft],
  );

  const giftLogModal = draft ? (
    <EditEntryModal
      key={draft.sourceId}
      entry={draft.entry}
      label="경조사비 장부에 담기"
      notice={
        <>
          🎁 <strong>경조사비 장부</strong>에도 남길까요? 가계부에 적은 내용:{" "}
          <strong>{draft.hint || "(내용 없음)"}</strong>
          <br />
          이름과 관계를 확인하고 저장하면 장부에 담겨요.
          {draft.similar.length > 0 ? (
            <>
              <br />
              같은 날짜·금액으로 이미 담긴 기록이 있어요:{" "}
              <strong>{draft.similar.join(", ")}</strong>. 같은 건이면 담지 않기를 누르세요.
            </>
          ) : null}
        </>
      }
      suggestDetails={suggestDetails}
      onSave={async (input) => {
        await saveGiftEntry(input);
      }}
      onClose={() =>
        setQueue((prev) => prev.filter((d) => d.sourceId !== draft.sourceId))
      }
    />
  ) : null;

  return { offerGiftLog, giftLogModal };
}
