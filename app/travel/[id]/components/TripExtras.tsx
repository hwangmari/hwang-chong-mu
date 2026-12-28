"use client";

import { useCallback, useEffect, useState } from "react";
import type { JSX } from "react";
import Link from "next/link";
import { SkeletonBlock } from "@/components/common/Skeleton";
import { useModal } from "@/components/common/ModalProvider";
import { createCalcRoomForTrip, fetchCalcRoomSummary } from "@/services/calcLink";
import type { CalcRoomSummary } from "@/services/calcLink";
import {
  checklistCount,
  extractCalcRoomId,
  flightLine,
  flightOf,
  wonText,
} from "../../lib/extras";
import type { ChecklistKey } from "../../lib/extras";
import type { FlightInfo, TravelPlan } from "../../types";
import { useTravelExtras } from "../useTravelExtras";
import {
  StAddForm,
  StAddInput,
  StArrow,
  StBtnRow,
  StCalcBox,
  StCalcName,
  StCalcStats,
  StCalcTotal,
  StCard,
  StCardTitle,
  StCheck,
  StFlightBody,
  StFlightKind,
  StFlightMemo,
  StFlightRow,
  StFlightText,
  StHint,
  StInput,
  StItem,
  StItemInput,
  StItemText,
  StList,
  StListHead,
  StPanel,
  StPrimaryBtn,
  StQuiet,
  StRowBtn,
  StTab,
  StTabCount,
  StTabs,
} from "./TripExtras.styles";

/* 여행 준비 카드 — 비행 정보 · 준비물 · 살 거 · 여행 경비(계산기 연결)를 탭 하나로 묶었다.
   체크는 늘 누를 수 있다(여행 당일에 하는 일이라 "편집"을 켜지 않아도 되게).
   글자를 고치거나 줄을 더하고 지우는 건 위의 "편집"을 켠 뒤에만 보인다. (2026-09-16) */

type TabKey = "flight" | "packing" | "shopping" | "calc";

type FlightDraft = { out: FlightInfo; in: FlightInfo };

const KIND_LABEL: Record<"out" | "in", string> = { out: "출국", in: "귀국" };

function toDraft(flights: FlightInfo[]): FlightDraft {
  return { out: flightOf(flights, "out"), in: flightOf(flights, "in") };
}

/** 아무것도 안 적은 줄은 저장본에 담지 않는다(빈 줄이 쌓이지 않게) */
function hasAnything(flight: FlightInfo): boolean {
  return Boolean(
    flight.airline || flight.flightNo || flight.from || flight.to || flight.depart || flight.arrive || flight.memo,
  );
}

function toSaved(draft: FlightDraft): FlightInfo[] {
  return [draft.out, draft.in].filter(hasAnything);
}

export default function TripExtras({
  plan,
  editing,
}: {
  plan: TravelPlan;
  editing: boolean;
}): JSX.Element {
  const { openAlert, openConfirm } = useModal();
  const { extras, addItem, toggleItem, removeItem, renameItem, saveFlights, linkCalc } =
    useTravelExtras(plan);

  const [tab, setTab] = useState<TabKey>("flight");

  // 비행 입력칸은 타자를 치는 동안 화면이 흔들리지 않게 따로 들고 있다가, 칸에서 손을 떼면(blur) 저장한다.
  const flightsStamp = JSON.stringify(extras.flights);
  const [seenFlights, setSeenFlights] = useState(flightsStamp);
  const [draft, setDraft] = useState<FlightDraft>(() => toDraft(extras.flights));
  if (seenFlights !== flightsStamp) {
    setSeenFlights(flightsStamp);
    setDraft(toDraft(extras.flights));
  }

  const packing = checklistCount(extras.packing);
  const shopping = checklistCount(extras.shopping);

  const setField = (kind: "out" | "in", field: keyof FlightInfo, value: string) => {
    setDraft((prev) => ({ ...prev, [kind]: { ...prev[kind], [field]: value } }));
  };

  const commitFlights = () => {
    const next = toSaved(draft);
    // 달라진 게 없으면 저장하지 않는다 — 칸을 지나갈 때마다 저장이 나가지 않게
    if (JSON.stringify(next) === JSON.stringify(toSaved(toDraft(extras.flights)))) return;
    void saveFlights(next);
  };

  return (
    <StCard>
      <StCardTitle>🧭 여행 준비</StCardTitle>

      <StTabs role="tablist" aria-label="여행 준비">
        <StTab
          type="button"
          role="tab"
          aria-selected={tab === "flight"}
          $active={tab === "flight"}
          onClick={() => setTab("flight")}
        >
          ✈️ 비행
        </StTab>
        <StTab
          type="button"
          role="tab"
          aria-selected={tab === "packing"}
          $active={tab === "packing"}
          onClick={() => setTab("packing")}
        >
          🧳 준비물
          {packing.total > 0 && (
            <StTabCount>
              {packing.done}/{packing.total}
            </StTabCount>
          )}
        </StTab>
        <StTab
          type="button"
          role="tab"
          aria-selected={tab === "shopping"}
          $active={tab === "shopping"}
          onClick={() => setTab("shopping")}
        >
          🛍️ 살 거
          {shopping.total > 0 && (
            <StTabCount>
              {shopping.done}/{shopping.total}
            </StTabCount>
          )}
        </StTab>
        <StTab
          type="button"
          role="tab"
          aria-selected={tab === "calc"}
          $active={tab === "calc"}
          onClick={() => setTab("calc")}
        >
          💰 경비
        </StTab>
      </StTabs>

      {tab === "flight" && (
        <StPanel>
          {(["out", "in"] as const).map((kind) => {
            const flight = draft[kind];
            const line = flightLine(flight);
            return (
              <StFlightRow key={kind}>
                <StFlightKind>{KIND_LABEL[kind]}</StFlightKind>
                {editing ? (
                  <StFlightBody>
                    <StInput
                      $size="sm"
                      value={flight.airline ?? ""}
                      onChange={(event) => setField(kind, "airline", event.target.value)}
                      onBlur={commitFlights}
                      placeholder="항공사"
                      aria-label={`${KIND_LABEL[kind]} 항공사`}
                    />
                    <StInput
                      $size="sm"
                      value={flight.flightNo ?? ""}
                      onChange={(event) => setField(kind, "flightNo", event.target.value)}
                      onBlur={commitFlights}
                      placeholder="편명"
                      aria-label={`${KIND_LABEL[kind]} 편명`}
                    />
                    <StInput
                      value={flight.from ?? ""}
                      onChange={(event) => setField(kind, "from", event.target.value)}
                      onBlur={commitFlights}
                      placeholder="출발지"
                      aria-label={`${KIND_LABEL[kind]} 출발지`}
                    />
                    <StInput
                      $size="sm"
                      type="text"
                      inputMode="numeric"
                      value={flight.depart ?? ""}
                      onChange={(event) => setField(kind, "depart", event.target.value)}
                      onBlur={commitFlights}
                      placeholder="09:05"
                      aria-label={`${KIND_LABEL[kind]} 출발 시각`}
                    />
                    <StArrow aria-hidden="true">→</StArrow>
                    <StInput
                      value={flight.to ?? ""}
                      onChange={(event) => setField(kind, "to", event.target.value)}
                      onBlur={commitFlights}
                      placeholder="도착지"
                      aria-label={`${KIND_LABEL[kind]} 도착지`}
                    />
                    <StInput
                      $size="sm"
                      type="text"
                      inputMode="numeric"
                      value={flight.arrive ?? ""}
                      onChange={(event) => setField(kind, "arrive", event.target.value)}
                      onBlur={commitFlights}
                      placeholder="10:05"
                      aria-label={`${KIND_LABEL[kind]} 도착 시각`}
                    />
                    <StInput
                      $size="lg"
                      value={flight.memo ?? ""}
                      onChange={(event) => setField(kind, "memo", event.target.value)}
                      onBlur={commitFlights}
                      placeholder="메모 (좌석·터미널 등)"
                      aria-label={`${KIND_LABEL[kind]} 메모`}
                    />
                  </StFlightBody>
                ) : (
                  <StFlightBody>
                    {line ? (
                      <StFlightText>{line}</StFlightText>
                    ) : (
                      <StFlightText>
                        <StQuiet>아직 안 적었어요</StQuiet>
                      </StFlightText>
                    )}
                    {flight.memo && <StFlightMemo>{flight.memo}</StFlightMemo>}
                  </StFlightBody>
                )}
              </StFlightRow>
            );
          })}
          {!editing && <StHint>위의 “편집”을 켜면 항공사·편명·시각을 적을 수 있어요.</StHint>}
        </StPanel>
      )}

      {tab === "packing" && (
        <Checklist
          list="packing"
          label="준비물"
          placeholder="항목 추가 (예: 여권, 충전기)"
          items={extras.packing}
          editing={editing}
          onAdd={addItem}
          onToggle={toggleItem}
          onRemove={removeItem}
          onRename={renameItem}
        />
      )}

      {tab === "shopping" && (
        <Checklist
          list="shopping"
          label="살 거"
          placeholder="항목 추가 (예: 면세점 화장품)"
          items={extras.shopping}
          editing={editing}
          onAdd={addItem}
          onToggle={toggleItem}
          onRemove={removeItem}
          onRename={renameItem}
        />
      )}

      {tab === "calc" && (
        <CalcPanel
          title={plan.title}
          roomId={extras.calcRoomId}
          editing={editing}
          onLink={linkCalc}
          onAlert={openAlert}
          onConfirm={openConfirm}
        />
      )}
    </StCard>
  );
}

/* ===== 준비물 · 살 거 ===== */

type ChecklistProps = {
  list: ChecklistKey;
  label: string;
  placeholder: string;
  items: { id: string; text: string; done: boolean }[];
  editing: boolean;
  onAdd: (list: ChecklistKey, text: string) => Promise<void>;
  onToggle: (list: ChecklistKey, id: string) => Promise<void>;
  onRemove: (list: ChecklistKey, id: string) => Promise<void>;
  onRename: (list: ChecklistKey, id: string, text: string) => Promise<void>;
};

function Checklist({
  list,
  label,
  placeholder,
  items,
  editing,
  onAdd,
  onToggle,
  onRemove,
  onRename,
}: ChecklistProps) {
  const [text, setText] = useState("");
  const { done, total } = checklistCount(items);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const clean = text.trim();
    if (!clean) return;
    setText("");
    void onAdd(list, clean);
  };

  return (
    <StPanel>
      <StListHead>
        <span>{label}</span>
        <span>{total > 0 ? `${done}/${total} 완료` : "아직 없어요"}</span>
      </StListHead>

      {total > 0 && (
        <StList>
          {items.map((item) => (
            <StItem key={item.id}>
              <StCheck
                type="checkbox"
                checked={item.done}
                onChange={() => void onToggle(list, item.id)}
                aria-label={`${item.text} 챙김`}
              />
              {editing ? (
                <StItemInput
                  $done={item.done}
                  defaultValue={item.text}
                  onBlur={(event) => void onRename(list, item.id, event.target.value)}
                  aria-label={`${label} 항목 이름`}
                />
              ) : (
                <StItemText $done={item.done}>{item.text}</StItemText>
              )}
              {editing && (
                <StRowBtn
                  type="button"
                  $tone="danger"
                  onClick={() => void onRemove(list, item.id)}
                >
                  삭제
                </StRowBtn>
              )}
            </StItem>
          ))}
        </StList>
      )}

      {editing ? (
        <StAddForm onSubmit={submit}>
          <StAddInput
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder={placeholder}
            aria-label={`${label} 항목 추가`}
          />
          <StPrimaryBtn type="submit" disabled={!text.trim()}>
            추가
          </StPrimaryBtn>
        </StAddForm>
      ) : (
        <StHint>
          {total > 0
            ? "챙긴 건 바로 체크하면 돼요. 항목을 더하려면 위의 “편집”을 켜 주세요."
            : "위의 “편집”을 켜면 챙길 것을 적을 수 있어요."}
        </StHint>
      )}
    </StPanel>
  );
}

/* ===== 여행 경비 (계산기 연결) ===== */

type CalcPanelProps = {
  title: string;
  roomId: string | null;
  editing: boolean;
  onLink: (roomId: string | null) => Promise<void>;
  onAlert: (message: string) => Promise<void>;
  onConfirm: (message: string) => Promise<boolean>;
};

function CalcPanel({ title, roomId, editing, onLink, onAlert, onConfirm }: CalcPanelProps) {
  const [summary, setSummary] = useState<CalcRoomSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkText, setLinkText] = useState("");
  const [busy, setBusy] = useState(false);

  // 연결된 계산기의 합계를 읽어 온다(읽기만 한다). 탭을 다시 열 때마다 최신 값으로 새로 읽는다.
  useEffect(() => {
    if (!roomId) {
      setSummary(null);
      setFailed(false);
      return;
    }
    let alive = true;
    setLoading(true);
    setFailed(false);
    fetchCalcRoomSummary(roomId)
      .then((found) => {
        if (!alive) return;
        if (found) setSummary(found);
        else setFailed(true);
      })
      .catch(() => {
        if (alive) setFailed(true);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [roomId]);

  const createRoom = useCallback(async () => {
    setBusy(true);
    try {
      const id = await createCalcRoomForTrip(title);
      await onLink(id);
    } catch {
      await onAlert("계산기를 만들지 못했어요. 잠시 뒤 다시 해 주세요. 😢");
    } finally {
      setBusy(false);
    }
  }, [onAlert, onLink, title]);

  const submitLink = async (event: React.FormEvent) => {
    event.preventDefault();
    const key = extractCalcRoomId(linkText);
    if (!key) return;
    setBusy(true);
    try {
      const found = await fetchCalcRoomSummary(key);
      if (!found) {
        await onAlert("그 주소의 경비 계산기를 찾지 못했어요. 주소를 다시 확인해 주세요.");
        return;
      }
      setSummary(found);
      await onLink(found.roomId);
      setLinkOpen(false);
      setLinkText("");
    } finally {
      setBusy(false);
    }
  };

  const unlink = async () => {
    const yes = await onConfirm("이 여행에서 경비 계산기 연결을 끊을까요? 계산기 내용은 지워지지 않아요.");
    if (!yes) return;
    await onLink(null);
  };

  if (!roomId) {
    return (
      <StPanel>
        <StHint>여행 경비 계산기와 연결하면 이 여행의 지출 합계가 여기에 보여요.</StHint>
        <StBtnRow>
          <StPrimaryBtn type="button" onClick={() => void createRoom()} disabled={busy}>
            새 경비 계산기 만들기
          </StPrimaryBtn>
          <StRowBtn type="button" onClick={() => setLinkOpen((prev) => !prev)}>
            기존 계산기 연결
          </StRowBtn>
        </StBtnRow>
        {linkOpen && (
          <StAddForm onSubmit={(event) => void submitLink(event)}>
            <StAddInput
              value={linkText}
              onChange={(event) => setLinkText(event.target.value)}
              placeholder="계산기 주소 붙여넣기 (예: /calc/여행-ABC234)"
              aria-label="경비 계산기 주소"
            />
            <StPrimaryBtn type="submit" disabled={busy || !linkText.trim()}>
              연결
            </StPrimaryBtn>
          </StAddForm>
        )}
      </StPanel>
    );
  }

  return (
    <StPanel>
      <StCalcBox>
        {loading && !summary ? (
          <>
            <SkeletonBlock width="min(100%, 12rem)" height="1.1rem" radius="0.5rem" />
            <SkeletonBlock width="min(100%, 20rem)" height="1.1rem" radius="0.5rem" />
          </>
        ) : summary ? (
          <>
            <StCalcName>{summary.roomName}</StCalcName>
            <StCalcStats>
              총 지출 <StCalcTotal>{wonText(summary.total)}원</StCalcTotal> · {summary.memberCount}명 ·
              1인 {wonText(summary.perPerson)}원 · 지출 {summary.expenseCount}건
            </StCalcStats>
          </>
        ) : (
          <StCalcStats>{failed ? "계산기 정보를 못 읽었어요." : "계산기 정보를 불러오는 중이에요."}</StCalcStats>
        )}
      </StCalcBox>

      <StBtnRow>
        <StPrimaryBtn as={Link} href={`/calc/${roomId}`}>
          경비 계산기 열기 →
        </StPrimaryBtn>
        {editing && (
          <StRowBtn type="button" $tone="danger" onClick={() => void unlink()}>
            연결 끊기
          </StRowBtn>
        )}
      </StBtnRow>
    </StPanel>
  );
}
