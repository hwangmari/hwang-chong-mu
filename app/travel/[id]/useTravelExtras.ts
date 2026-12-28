"use client";

import { useCallback, useRef, useState } from "react";
import { useModal } from "@/components/common/ModalProvider";
import { setTravelExtra } from "@/services/travel";
import { newExtraId } from "../lib/extras";
import type { ChecklistKey, ExtraKey } from "../lib/extras";
import type { ChecklistItem, FlightInfo, TravelExtras, TravelPlan } from "../types";

/* 여행 준비(비행·준비물·살 거·경비 연결)를 고치는 손잡이.
   누르면 화면이 먼저 바뀌고(기다리지 않게) 저장은 뒤에서 한다. 저장이 실패하면 눌렀던 걸 되돌리고 알려 준다.
   저장은 항상 열쇠 하나만 보낸다 — 같이 보는 사람이 다른 칸을 고치고 있어도 서로 지우지 않게. (2026-09-16) */

export type UseTravelExtras = ReturnType<typeof useTravelExtras>;

export function useTravelExtras(plan: TravelPlan) {
  const { openAlert } = useModal();

  // 지금 보고 있는 저장본이 언제 것인지. 여행이 바뀌거나(다른 방) 새로 읽어 왔으면 값이 달라진다.
  const stamp = `${plan.id}@${plan.updatedAt}`;
  const [state, setState] = useState<{ stamp: string; extras: TravelExtras }>(() => ({
    stamp,
    extras: plan.extras,
  }));

  // 저장 중인 건수. 저장이 끝나기 전에 온 새 저장본으로 덮으면 방금 누른 게 잠깐 사라져 보인다.
  const pendingRef = useRef(0);
  const extrasRef = useRef(state.extras);

  // 새 저장본이 오면 그리는 중에 맞춰 둔다(효과로 미루면 한 박자 옛 값이 먼저 보인다).
  if (state.stamp !== stamp) {
    const next = pendingRef.current > 0 ? state.extras : plan.extras;
    extrasRef.current = next;
    setState({ stamp, extras: next });
  }

  const extras = state.extras;

  const apply = useCallback((next: TravelExtras) => {
    extrasRef.current = next;
    setState((prev) => ({ stamp: prev.stamp, extras: next }));
  }, []);

  /** 화면을 먼저 바꾸고 저장한다. 실패하면 되돌리고 안내한다. */
  const commit = useCallback(
    async (key: ExtraKey, value: unknown, next: TravelExtras) => {
      const before = extrasRef.current;
      apply(next);
      pendingRef.current += 1;
      try {
        const saved = await setTravelExtra(plan.id, key, value);
        apply(saved);
      } catch {
        apply(before);
        await openAlert("저장하지 못했어요. 잠시 뒤 다시 해 주세요. 😢");
      } finally {
        pendingRef.current -= 1;
      }
    },
    [apply, openAlert, plan.id],
  );

  const saveList = useCallback(
    (list: ChecklistKey, items: ChecklistItem[]) =>
      commit(list, items, { ...extrasRef.current, [list]: items }),
    [commit],
  );

  const addItem = useCallback(
    (list: ChecklistKey, text: string) => {
      const clean = text.trim();
      if (!clean) return Promise.resolve();
      const item: ChecklistItem = { id: newExtraId(), text: clean, done: false };
      return saveList(list, [...extrasRef.current[list], item]);
    },
    [saveList],
  );

  const toggleItem = useCallback(
    (list: ChecklistKey, id: string) =>
      saveList(
        list,
        extrasRef.current[list].map((item) =>
          item.id === id ? { ...item, done: !item.done } : item,
        ),
      ),
    [saveList],
  );

  const removeItem = useCallback(
    (list: ChecklistKey, id: string) =>
      saveList(
        list,
        extrasRef.current[list].filter((item) => item.id !== id),
      ),
    [saveList],
  );

  const renameItem = useCallback(
    (list: ChecklistKey, id: string, text: string) => {
      const clean = text.trim();
      const current = extrasRef.current[list].find((item) => item.id === id);
      // 글자가 그대로거나 다 지웠으면 저장하지 않는다(빈 줄이 남지 않게 지우기는 삭제 버튼으로)
      if (!clean || !current || current.text === clean) return Promise.resolve();
      return saveList(
        list,
        extrasRef.current[list].map((item) =>
          item.id === id ? { ...item, text: clean } : item,
        ),
      );
    },
    [saveList],
  );

  const saveFlights = useCallback(
    (flights: FlightInfo[]) =>
      commit("flights", flights, { ...extrasRef.current, flights }),
    [commit],
  );

  const linkCalc = useCallback(
    (roomId: string | null) =>
      commit("calcRoomId", roomId, { ...extrasRef.current, calcRoomId: roomId }),
    [commit],
  );

  return {
    extras,
    addItem,
    toggleItem,
    removeItem,
    renameItem,
    saveFlights,
    linkCalc,
  };
}
