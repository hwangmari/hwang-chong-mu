"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import styled, { keyframes } from "styled-components";
import { useMarkChromeHidden } from "@/components/common/useChromeHidden";
import { byId, chipName, type ServiceId } from "@/lib/services";
import { SkeletonBlock } from "@/components/common/Skeleton";
import { DEFAULT_DECOR } from "./roomDecor";
import type { Move, PlaceId, RoomLabel, RoomScene, RoomTraces } from "./roomScene";

// 마이룸: 화면 가득 펼친 네모 블록 방. 연동한 서비스가 가구로 놓이고, 캐릭터 '나'가 걸어 다닌다.
// 가구 앞에 서거나 가구를 누르면 옆 칸에 그 서비스 소식이 뜨고, '열기'로 서비스에 들어간다. 옆 칸 아래는 가구 바로 가기.
// (이름을 '내 방'이라 하지 않은 것은, 이 화면의 '내 방'이 이미 "계정에 등록한 방 목록"을 뜻하기 때문)

export type RoomFurniture = {
  /** 어떤 가구를 놓을지 = 서비스 id */
  key: ServiceId;
  href: string;
  /** 핵심 한 줄 ("이번 달 49만원 사용") — 불러오는 중이면 비워 둔다 */
  main?: string;
  sub?: string;
  loading?: boolean;
  /** 오늘 등록한 것 ("🏃 러닝 5km") — 옆 칸 '오늘 한 일'에 한 줄씩 */
  today?: string[];
  /** 이동 없이 바로 기록하는 창을 연다 (가계부·야근 등). 버튼 글은 quickLabel */
  onQuick?: () => void;
  quickLabel?: string;
  /** 방에 흔적으로 남길 숫자 — 운동: 이번 주 운동한 날, 습관: 연속 달성 일수, 가계부: 이번 달 쓴 날 */
  trace?: number;
};

// 화분 단계 — 습관 연속 달성 일수가 이만큼 되면 그 단계로 자란다
const PLANT_STAGES = [
  { from: 0, name: "새싹" },
  { from: 1, name: "작은 화분" },
  { from: 3, name: "큰 화분" },
  { from: 7, name: "꽃 핀 화분" },
];
const plantStage = (streak: number) => PLANT_STAGES.reduce((at, stage, i) => (streak >= stage.from ? i : at), 0);

// 로그인 전 예시 방 — 숫자는 전부 지어낸 것
export const SAMPLE_FURNITURE: RoomFurniture[] = [
  { key: "account-book", href: byId("account-book").href, main: "이번 달 49만원 사용", sub: "예산 70만원 중 70%", trace: 12 },
  { key: "workout", href: byId("workout").href, main: "이번 주 3번 운동", sub: "오늘 운동했어요 💪", today: ["🏃 러닝 5.2km", "🏋️ 웨이트 · 하체"], trace: 3 },
  { key: "habit", href: byId("habit").href, main: "오늘 2 / 3개 완료", sub: "4일 연속 달성 중", today: ["🌱 습관 2/3개 완료"], trace: 4 },
  { key: "overtime", href: byId("overtime").href, main: "이번 달 야근 6시간", sub: "지난달 같은 날보다 2시간 적어요" },
  { key: "meeting", href: byId("meeting").href, main: "방 2개", sub: "다음 약속은 이번 주 토요일" },
  { key: "travel", href: byId("travel").href, main: "방 1개", sub: "상하이 3박 4일" },
];

// 방 밖 장소 — 걸어서 가도 되고 이 버튼으로 바로 가도 된다
const PLACE_TABS: { id: PlaceId; icon: string; name: string }[] = [
  { id: "room", icon: "🏠", name: "내 방" },
  { id: "gym", icon: "🏋️", name: "헬스장" },
  { id: "tennis", icon: "🎾", name: "테니스장" },
  { id: "airport", icon: "✈️", name: "공항" },
];

// 숨은 동작 — 가구·기구 옆에 멈춰 서면 나온다. 찾은 것은 이 브라우저에 모아 둔다
const MOVE_NAMES: Record<Move, { icon: string; name: string }> = {
  pet: { icon: "🐈", name: "고양이 쓰다듬기" },
  love: { icon: "💕", name: "남편이랑 하트" },
  clap: { icon: "🎄", name: "트리 앞 박수" },
  weigh: { icon: "⚖️", name: "체중계 올라가기" },
  yawn: { icon: "🙆", name: "책상 앞 기지개" },
  coin: { icon: "🪙", name: "동전 튕기기" },
  wave: { icon: "👋", name: "탁자에서 인사" },
  sleep: { icon: "😴", name: "침대에 눕기" },
  cheer: { icon: "🙌", name: "습관판 앞 만세" },
  run: { icon: "🏃", name: "러닝머신 달리기" },
  bike: { icon: "🚴", name: "자전거 타기" },
  press: { icon: "🏋️", name: "벤치프레스" },
  curl: { icon: "💪", name: "덤벨 들기" },
  swing: { icon: "🔔", name: "케틀벨 스윙" },
  stretch: { icon: "🧘", name: "요가 스트레칭" },
  rally: { icon: "🎾", name: "테니스 랠리" },
  bye: { icon: "✈️", name: "비행기에 손 흔들기" },
};
const MOVES_KEY = "my.room.moves";

// 테니스장 랠리 — 상대 이름과, 이 브라우저에 남기는 최고 기록
const PAL_NAME = "남편";
const BEST_KEY = "my.room.rally.best";

// 방 밖 장소에 놓이는 가구 (나머지는 방 안)
const PLACE_OF: Partial<Record<ServiceId, PlaceId>> = {
  workout: "gym",
  tennis: "tennis",
  lesson: "tennis",
  travel: "airport",
};

const PILL_H = 25;
const NARROW = 768; // theme.media.mobile 과 같은 경계 — 이보다 좁으면 이름표가 아이콘만 남는다

/** 이름표끼리 덮이면 뒤쪽(화면 위쪽) 것을 조금씩 더 올린다. 너비는 글자 수로 어림한다. */
function spreadLabels(labels: RoomLabel[]): RoomLabel[] {
  const narrow = typeof window !== "undefined" && window.innerWidth < NARROW;
  const placed: (RoomLabel & { w: number })[] = [];
  for (const label of [...labels].sort((a, b) => b.y - a.y)) {
    const w = narrow ? 34 : 38 + chipName(byId(label.key)).length * 13;
    let y = label.y;
    const hits = () =>
      placed.some(
        (other) =>
          Math.abs(other.x - label.x) < (other.w + w) / 2 + 4 &&
          Math.abs(other.y - y) < PILL_H + 3,
      );
    for (let step = 0; step < 20 && hits(); step += 1) y -= 4;
    placed.push({ ...label, y, w });
  }
  // 키보드로 옮겨 다니는 순서는 화면 왼쪽부터
  return placed.sort((a, b) => a.x - b.x);
}

type Props = {
  items: RoomFurniture[];
  /** 위 막대의 작은 표시 (예: "예시 화면") */
  note?: string;
  /** '요약으로' 버튼을 눌렀을 때 */
  onExit?: () => void;
  /** 가구가 하나도 없을 때 카드에 붙일 "서비스 연결하기" 주소 */
  connectHref?: string;
};

export default function MyRoomBoard({ items: given, note, connectHref, onExit }: Props) {
  // 같은 서비스가 두 번 넘어와도 가구는 하나
  const items = useMemo(
    () => given.filter((item, i) => given.findIndex((other) => other.key === item.key) === i),
    [given],
  );
  useMarkChromeHidden(true);
  const hostRef = useRef<HTMLDivElement>(null);
  const meRef = useRef<HTMLSpanElement>(null);
  const sceneRef = useRef<RoomScene | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [labels, setLabels] = useState<RoomLabel[]>([]);
  const [picked, setPicked] = useState<ServiceId | null>(null);
  const [place, setPlace] = useState<PlaceId | null>("room");
  const [near, setNear] = useState<ServiceId | null>(null); // 캐릭터 바로 옆 가구
  const [palette, setPalette] = useState(false); // '/' 로 여는 명령 창
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const [showLabels, setShowLabels] = useState(false); // 가구 이름표는 기본으로 숨긴다 (아래 막대에서 켠다)
  const palRef = useRef<HTMLSpanElement>(null);
  const [rally, setRally] = useState<{ state: "idle" | "playing" | "over"; count: number }>({
    state: "idle",
    count: 0,
  });
  const [best, setBest] = useState(0);
  const [moves, setMoves] = useState<Move[]>([]); // 지금 방에서 찾을 수 있는 동작
  const [found, setFound] = useState<Move[]>([]);
  const [fresh, setFresh] = useState<Move | null>(null); // 방금 처음 찾은 동작 (잠깐 알림)

  useEffect(() => {
    // 최고 기록은 브라우저에만 있어 화면이 뜬 뒤 한 번 읽는다
    try {
      setBest(Number(localStorage.getItem(BEST_KEY)) || 0);
      const saved: unknown = JSON.parse(localStorage.getItem(MOVES_KEY) ?? "[]");
      if (Array.isArray(saved)) setFound(saved.filter((id): id is Move => id in MOVE_NAMES));
    } catch {}
  }, []);

  // 방 세우기 — three.js 는 이 화면을 열 때만 받아 온다 (요약 보기에는 싣지 않는다)
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let active = true;
    // 3D 파일을 못 받았거나 방을 세우다 실패하면 목록으로 대신 보여 준다 (자리 표시만 남지 않게)
    void import("./roomScene")
      .then(({ createRoomScene }) => {
        if (!active) return;
        const scene = createRoomScene(host, {
          onPick: setPicked,
          onPlace: setPlace,
          onNear: setNear,
          onMove: (move) =>
            setFound((prev) => {
              if (prev.includes(move)) return prev;
              const next = [...prev, move];
              try {
                localStorage.setItem(MOVES_KEY, JSON.stringify(next));
              } catch {}
              setFresh(move);
              return next;
            }),
          onRally: (info) => {
            setRally(info);
            setBest((prev) => {
              if (info.count <= prev) return prev;
              try {
                localStorage.setItem(BEST_KEY, String(info.count));
              } catch {}
              return info.count;
            });
          },
          onDraw: (cameraMoved) => {
            const room = sceneRef.current;
            if (!room) return;
            const at = room.me();
            if (meRef.current) {
              meRef.current.style.transform = `translate(${at.x}px, ${at.y}px) translate(-50%, -100%)`;
            }
            const palAt = room.pal();
            if (palRef.current) {
              palRef.current.style.transform = `translate(${palAt.x}px, ${palAt.y}px) translate(-50%, -100%)`;
            }
            if (!cameraMoved) return;
            // 화면이 미끄러지는 동안 매 박자 불리므로, 자리가 실제로 바뀐 때만 화면을 다시 짠다
            const next = spreadLabels(room.labels());
            setLabels((prev) =>
              prev.length === next.length &&
              prev.every(
                (label, i) =>
                  label.key === next[i].key &&
                  Math.abs(label.x - next[i].x) < 0.5 &&
                  Math.abs(label.y - next[i].y) < 0.5,
              )
                ? prev
                : next,
            );
          },
        });
        if (!scene) {
          setFailed(true);
          return;
        }
        sceneRef.current = scene;
        setReady(true);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, []);

  // 놓인 가구 목록이 실제로 바뀔 때만 다시 그리게 글자 하나로 묶어 둔다
  const keyList = items.map((item) => item.key).join(",");
  // 기록이 방에 남기는 흔적: 운동한 날 → 트로피, 습관 연속 → 화분, 가계부 쓴 날 → 동전
  const traceOf = (key: ServiceId) => items.find((item) => item.key === key)?.trace;
  const workoutDays = traceOf("workout");
  const habitStreak = traceOf("habit");
  const ledgerDays = traceOf("account-book");
  const hasHabit = items.some((item) => item.key === "habit");
  useEffect(() => {
    if (!ready) return;
    const traces: RoomTraces = {
      trophies: workoutDays,
      // 습관을 연동했으면 숫자가 오기 전에는 새싹으로 두었다가, 오면 그만큼 자란다
      plant: hasHabit ? plantStage(habitStreak ?? 0) : undefined,
      coins: ledgerDays,
    };
    sceneRef.current?.update(keyList ? (keyList.split(",") as ServiceId[]) : [], DEFAULT_DECOR, traces);
    setMoves(sceneRef.current?.moves() ?? []);
  }, [ready, keyList, workoutDays, habitStreak, ledgerDays, hasHabit]);

  // 새 동작 알림은 3초 뒤에 내린다
  useEffect(() => {
    if (!fresh) return;
    const timer = setTimeout(() => setFresh(null), 3000);
    return () => clearTimeout(timer);
  }, [fresh]);

  // 고른 가구는 한 번 콩 뛴다
  useEffect(() => {
    if (picked) sceneRef.current?.pulse(picked);
  }, [picked]);

  // 캐릭터가 서 있는 자리의 가구가 바로 기록을 지원하면 Enter 로 연다.
  // 걷기 시작하면 눌러 둔 버튼의 초점을 풀어, Enter 가 그 버튼이 아니라 여기로 오게 한다.
  const quickNear = near ? items.find((item) => item.key === near) : undefined;
  const quickNow = quickNear?.onQuick;
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const el = event.target as HTMLElement | null;
      if (el?.closest?.("input, textarea, select, [role='dialog'], [role='radio']")) return;
      if (/^(Arrow|Key[WASD]$)/.test(event.code)) {
        if (document.activeElement instanceof HTMLElement && document.activeElement !== document.body) {
          document.activeElement.blur();
        }
        return;
      }
      if (event.key !== "Enter" || event.repeat || !quickNow || el?.closest?.("button, a")) return;
      event.preventDefault();
      quickNow();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [quickNow]);

  // '/' 명령 창: 장소·가구로 옮겨 가기, 바로 기록 창 열기를 글자로 찾아 Enter 로 실행한다
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      const el = event.target as HTMLElement | null;
      if (el?.closest?.("input, textarea, select, [role='dialog']")) return;
      event.preventDefault();
      setQuery("");
      setCursor(0);
      setPalette(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  /** 옆 칸 목록에서 고르면, 그 가구가 있는 장소로 옮겨 가서 보여 준다 */
  const jump = (key: ServiceId) => {
    setPicked(key);
    const where = PLACE_OF[key] ?? "room";
    if (where !== place) sceneRef.current?.goTo(where);
  };

  const commands = useMemo(() => {
    const list: { id: string; kind: "기록" | "이동"; icon: string; name: string; run: () => void }[] = [];
    for (const item of items) {
      if (!item.onQuick) continue;
      const meta = byId(item.key);
      list.push({
        id: `quick:${item.key}`,
        kind: "기록",
        icon: meta.icon,
        name: `${chipName(meta)} 바로 기록`,
        run: item.onQuick,
      });
    }
    for (const tab of PLACE_TABS) {
      list.push({ id: `place:${tab.id}`, kind: "이동", icon: tab.icon, name: tab.name, run: () => sceneRef.current?.goTo(tab.id) });
    }
    list.push({
      id: "rally",
      kind: "이동",
      icon: "🎾",
      name: `${PAL_NAME}이랑 랠리`,
      run: () => {
        sceneRef.current?.goTo("tennis");
        sceneRef.current?.rally(true);
      },
    });
    for (const item of items) {
      const meta = byId(item.key);
      list.push({ id: `go:${item.key}`, kind: "이동", icon: meta.icon, name: chipName(meta), run: () => jump(item.key) });
    }
    if (onExit) list.push({ id: "exit", kind: "이동", icon: "📋", name: "요약으로", run: onExit });
    return list;
    // jump 는 매번 새로 만들어지지만 하는 일은 items·place 로만 정해진다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, place, onExit]);
  const word = query.trim().replace(/^\//, "").toLowerCase();
  const shown = word ? commands.filter((c) => `${c.kind} ${c.name}`.toLowerCase().includes(word)) : commands;
  const runCommand = (index: number) => {
    const command = shown[index];
    if (!command) return;
    setPalette(false);
    command.run();
  };

  const todayLines = useMemo(
    () => items.flatMap((item) => (item.today ?? []).map((line) => ({ key: item.key, line }))),
    [items],
  );
  const byKey = useMemo(() => new Map(items.map((item) => [item.key, item])), [items]);
  const traceRows: { icon: string; name: string; why: string }[] = [];
  if (workoutDays !== undefined) {
    const count = Math.min(7, workoutDays);
    traceRows.push({
      icon: "🏆",
      name: `트로피 ${count}개`,
      why: count >= 7 ? "이번 주 매일 운동했어요" : `이번 주 운동 ${workoutDays}일 · 운동한 날마다 1개`,
    });
  }
  if (habitStreak !== undefined) {
    const stage = plantStage(habitStreak);
    const next = PLANT_STAGES[stage + 1];
    traceRows.push({
      icon: "🪴",
      name: PLANT_STAGES[stage].name,
      why: next
        ? `습관 ${habitStreak}일 연속 · ${next.from - habitStreak}일 더 하면 자라요`
        : `습관 ${habitStreak}일 연속 · 다 자랐어요`,
    });
  }
  if (ledgerDays !== undefined) {
    traceRows.push({
      icon: "💰",
      name: `동전 ${Math.min(30, ledgerDays)}닢`,
      why:
        ledgerDays >= 30
          ? `이번 달 가계부 쓴 날 ${ledgerDays}일 · 책상이 가득 찼어요`
          : `이번 달 가계부 쓴 날 ${ledgerDays}일 · 쓴 날마다 1닢`,
    });
  }
  const current = picked ? byKey.get(picked) : undefined;
  const currentMeta = current ? byId(current.key) : null;

  return (
    <StShell>
      <StTop>
        <StTitle>🧱 마이룸</StTitle>
        <StChip>가구 {items.length}개</StChip>
        {note ? <StChip>{note}</StChip> : null}
        {onExit ? (
          <StExit type="button" onClick={onExit}>
            📋 요약으로
          </StExit>
        ) : null}
      </StTop>

      <StStage>
        <StHost ref={hostRef} aria-hidden="true" />
        {!ready && !failed ? (
          <StStageSkeleton>
            <SkeletonBlock width="100%" height="100%" radius="0" />
          </StStageSkeleton>
        ) : null}
        {failed ? (
          // 3D 를 못 그리는 브라우저: 같은 가구를 목록으로
          <StFallback>
            {items.map((item) => (
              <StPill
                key={item.key}
                type="button"
                $on={picked === item.key}
                aria-pressed={picked === item.key}
                onClick={() => setPicked(item.key)}
              >
                <span aria-hidden="true">{byId(item.key).icon}</span>
                {chipName(byId(item.key))}
              </StPill>
            ))}
          </StFallback>
        ) : (
          <>
            <StPlaces role="group" aria-label="장소 옮기기">
              {PLACE_TABS.map((tab) => (
                <StPlace
                  key={tab.id}
                  type="button"
                  $on={place === tab.id}
                  aria-pressed={place === tab.id}
                  onClick={() => sceneRef.current?.goTo(tab.id)}
                >
                  <span aria-hidden="true">{tab.icon}</span>
                  {tab.name}
                </StPlace>
              ))}
            </StPlaces>
            {(showLabels ? labels : []).map((label) => {
              const meta = byId(label.key);
              return (
                <StLabel key={label.key} style={{ left: label.x, top: label.y }}>
                  <StPill
                    type="button"
                    $on={picked === label.key}
                    aria-pressed={picked === label.key}
                    aria-label={meta.name}
                    onClick={() => setPicked(label.key)}
                  >
                    <span aria-hidden="true">{meta.icon}</span>
                    <StPillName>{chipName(meta)}</StPillName>
                  </StPill>
                </StLabel>
              );
            })}
            {ready ? (
              <>
                <StMe ref={meRef} aria-hidden="true">
                  나
                </StMe>
                <StMe ref={palRef} $pal aria-hidden="true">
                  {PAL_NAME}
                </StMe>
              </>
            ) : null}
            {quickNear?.onQuick && rally.state !== "playing" ? (
              <StEnterHint type="button" onClick={quickNear.onQuick}>
                <StKey>Enter</StKey> {quickNear.quickLabel ?? "바로 기록"}
              </StEnterHint>
            ) : null}
            {fresh ? (
              <StFresh role="status">
                ✨ 새 동작 발견! {MOVE_NAMES[fresh].icon} {MOVE_NAMES[fresh].name}
              </StFresh>
            ) : null}
            {ready && place === "tennis" ? (
              <StRally>
                {rally.state === "playing" ? (
                  <>
                    <StRallyText>
                      랠리 <b>{rally.count}</b>번 · 최고 {best}번
                    </StRallyText>
                    <StRallyButton type="button" onClick={() => sceneRef.current?.rally(false)}>
                      그만
                    </StRallyButton>
                  </>
                ) : (
                  <>
                    <StRallyText role="status">
                      {rally.state === "over"
                        ? `아쉬워요! ${rally.count}번 쳤어요 · 최고 ${best}번`
                        : "노란 자리로 가면 공을 쳐요"}
                    </StRallyText>
                    <StRallyButton type="button" $primary onClick={() => sceneRef.current?.rally(true)}>
                      🎾 {rally.state === "over" ? "다시 하기" : `${PAL_NAME}이랑 랠리`}
                    </StRallyButton>
                  </>
                )}
              </StRally>
            ) : null}
          </>
        )}
      </StStage>

      <StSide>
        <StInfo aria-live="polite">
          {current && currentMeta ? (
            <>
              <StInfoName>
                <span aria-hidden="true">{currentMeta.icon}</span>
                {currentMeta.name}
              </StInfoName>
              {current.loading ? (
                <SkeletonBlock width="70%" height="0.95rem" radius="0.4rem" />
              ) : (
                <>
                  {current.main ? <StInfoMain>{current.main}</StInfoMain> : null}
                  {current.sub ? <StInfoSub>{current.sub}</StInfoSub> : null}
                  {current.today?.length ? <StInfoSub>오늘: {current.today.join(" · ")}</StInfoSub> : null}
                </>
              )}
              <StInfoActions>
                {current.onQuick ? (
                  <StQuick type="button" onClick={current.onQuick}>
                    {current.quickLabel ?? "바로 기록"}
                  </StQuick>
                ) : null}
                <Link href={current.href} passHref>
                  <StOpen $quiet={Boolean(current.onQuick)}>{chipName(currentMeta)} 열기</StOpen>
                </Link>
              </StInfoActions>
              {current.onQuick ? <StInfoSub>가구 옆에서 Enter 를 눌러도 열려요.</StInfoSub> : null}
            </>
          ) : items.length > 0 ? (
            <StInfoSub>가구나 기구 옆에 멈춰 서 보세요. 숨은 동작이 나와요. 방 밖에는 헬스장·테니스장·공항이 있어요.</StInfoSub>
          ) : (
            <>
              <StInfoSub>
                아직 놓인 가구가 없어요. 서비스를 계정에 연결하면 가구가 하나씩 생겨요.
              </StInfoSub>
              {connectHref ? (
                <Link href={connectHref} passHref>
                  <StOpen>서비스 연결하기</StOpen>
                </Link>
              ) : null}
            </>
          )}
        </StInfo>

        {moves.length > 0 ? (
          <StList>
            <StListTitle>
              찾은 동작 {moves.filter((id) => found.includes(id)).length} / {moves.length}
            </StListTitle>
            <StMoves>
              {moves.map((id) =>
                found.includes(id) ? (
                  <StMove key={id} $on>
                    <span aria-hidden="true">{MOVE_NAMES[id].icon}</span>
                    {MOVE_NAMES[id].name}
                  </StMove>
                ) : (
                  <StMove key={id} $on={false} aria-label="아직 못 찾은 동작">
                    ?
                  </StMove>
                ),
              )}
            </StMoves>
            <StTodayEmpty>가구나 기구 옆에 멈춰 서면 숨은 동작이 나와요.</StTodayEmpty>
          </StList>
        ) : null}
        {items.length > 0 ? (
          <StList>
            <StListTitle>오늘 한 일</StListTitle>
            {todayLines.length > 0 ? (
              todayLines.map(({ key, line }) => (
                <StToday key={`${key}:${line}`} type="button" onClick={() => jump(key)}>
                  {line}
                </StToday>
              ))
            ) : (
              <StTodayEmpty>아직 오늘 기록이 없어요.</StTodayEmpty>
            )}
          </StList>
        ) : null}
        {traceRows.length > 0 ? (
          <StList>
            <StListTitle>기록이 남긴 것</StListTitle>
            {traceRows.map((row) => (
              <StTrace key={row.icon}>
                <StRowIcon aria-hidden="true">{row.icon}</StRowIcon>
                <StTraceName>{row.name}</StTraceName>
                <StTraceWhy>{row.why}</StTraceWhy>
              </StTrace>
            ))}
          </StList>
        ) : null}
        {items.length > 0 ? (
          <StList>
            <StListTitle>바로 가기</StListTitle>
            {items.map((item) => {
              const meta = byId(item.key);
              return (
                <StRow
                  key={item.key}
                  type="button"
                  $on={picked === item.key}
                  aria-pressed={picked === item.key}
                  onClick={() => jump(item.key)}
                >
                  <StRowIcon aria-hidden="true">{meta.icon}</StRowIcon>
                  <StRowName>{chipName(meta)}</StRowName>
                  <StRowMain>{item.loading ? "불러오는 중" : (item.main ?? "")}</StRowMain>
                </StRow>
              );
            })}
          </StList>
        ) : null}
      </StSide>

      {palette ? (
        <>
          <StPaletteBack onClick={() => setPalette(false)} />
          <StPalette role="dialog" aria-label="이동·바로 기록">
            <StPaletteInput
              autoFocus
              value={query}
              placeholder="어디로 갈까요? 무엇을 기록할까요? (예: 가계부, 헬스장)"
              aria-label="명령 찾기"
              onChange={(event) => {
                setQuery(event.target.value);
                setCursor(0);
              }}
              onKeyDown={(event) => {
                if (event.key === "Escape") setPalette(false);
                else if (event.key === "ArrowDown") {
                  event.preventDefault();
                  setCursor((at) => Math.min(shown.length - 1, at + 1));
                } else if (event.key === "ArrowUp") {
                  event.preventDefault();
                  setCursor((at) => Math.max(0, at - 1));
                } else if (event.key === "Enter") {
                  event.preventDefault();
                  runCommand(cursor);
                }
              }}
            />
            <StPaletteList role="listbox" aria-label="명령">
              {shown.length > 0 ? (
                shown.map((command, index) => (
                  <StPaletteRow
                    key={command.id}
                    type="button"
                    role="option"
                    aria-selected={index === cursor}
                    $on={index === cursor}
                    onMouseEnter={() => setCursor(index)}
                    onClick={() => runCommand(index)}
                  >
                    <StRowIcon aria-hidden="true">{command.icon}</StRowIcon>
                    <StRowName>{command.name}</StRowName>
                    <StPaletteKind>{command.kind}</StPaletteKind>
                  </StPaletteRow>
                ))
              ) : (
                <StTodayEmpty>맞는 것이 없어요.</StTodayEmpty>
              )}
            </StPaletteList>
          </StPalette>
        </>
      ) : null}

      <StHelp>
        <StHints>
          <span><StKey>←↑↓→</StKey> 또는 <StKey>WASD</StKey> 걷기</span>
          <span><StKey>Space</StKey> 점프</span>
          <span>끌기 = 방 돌리기</span>
          <span>휠 = 확대</span>
          <span>바닥 누르기 = 거기로 걷기</span>
          <span><StKey>/</StKey> 이동·바로 기록</span>
        </StHints>
        <StTouchHint>바닥을 누르면 걸어가요 · 끌면 방이 돌아요 · 두 손가락으로 확대</StTouchHint>
        <StHelpButton
          type="button"
          aria-pressed={showLabels}
          onClick={() => setShowLabels((on) => !on)}
        >
          이름표 {showLabels ? "숨기기" : "보기"}
        </StHelpButton>
        <StHelpButton type="button" $next onClick={() => sceneRef.current?.resetView()}>
          처음 각도
        </StHelpButton>
      </StHelp>
    </StShell>
  );
}

/* 화면 전체를 쓰는 틀: 위 막대 / 방 + 옆 칸 / 아래 도움말. 헤더·푸터는 useMarkChromeHidden 으로 숨긴다 */
const StShell = styled.div`
  position: fixed;
  inset: 0;
  z-index: 1100;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 20rem;
  grid-template-rows: auto minmax(0, 1fr) auto;
  height: 100dvh;
  background: ${({ theme }) => theme.colors.white};

  @media (max-width: 899px) {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto minmax(0, 1fr) minmax(0, 40dvh) auto;
  }
`;

const StTop = styled.header`
  grid-column: 1 / -1;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
  padding: 0.6rem 1rem;
  border-bottom: 1px solid ${({ theme }) => theme.semantic.border};
`;

const StTitle = styled.h1`
  margin-right: 0.25rem;
  font-size: 1.1rem;
  font-weight: 900;
  white-space: nowrap;
  color: ${({ theme }) => theme.semantic.text};
`;

const StChip = styled.span`
  padding: 0.25rem 0.6rem;
  border-radius: 999px;
  background: ${({ theme }) => theme.semantic.bg};
  font-size: 0.82rem;
  font-weight: 700;
  white-space: nowrap;
  color: ${({ theme }) => theme.semantic.subText};
`;

const StExit = styled.button`
  margin-left: auto;
  padding: 0.45rem 0.9rem;
  border: 1px solid ${({ theme }) => theme.semantic.border};
  border-radius: 999px;
  background: ${({ theme }) => theme.colors.white};
  font-size: 0.85rem;
  font-weight: 800;
  white-space: nowrap;
  color: ${({ theme }) => theme.semantic.text};
  cursor: pointer;
`;

/* 바탕색은 잔디색 — 그림이 뜨기 전에도 같은 색이라 번쩍이지 않는다 */
const StStage = styled.div`
  position: relative;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  /* 하늘: 위는 하늘색, 아래로 갈수록 크림색. 그 위에 네모 구름 몇 점 (그림이라 색을 직접 적는다) */
  background-color: #d5e9f6;
  background-image:
    linear-gradient(#ffffffb3, #ffffffb3), linear-gradient(#ffffffb3, #ffffffb3),
    linear-gradient(#ffffff99, #ffffff99), linear-gradient(#ffffff99, #ffffff99),
    linear-gradient(#ffffff80, #ffffff80), linear-gradient(#cfe5f5, #e6f1ee 60%, #f6f0df);
  background-repeat: no-repeat;
  background-size:
    9rem 2.2rem, 5rem 2.2rem, 7rem 1.8rem, 4rem 1.8rem, 6rem 1.6rem, 100% 100%;
  background-position:
    8% 20%, 13% calc(20% - 1.6rem), 88% 12%, 84% calc(12% + 1.3rem), 70% 86%, 0 0;
`;

const StHost = styled.div`
  position: absolute;
  inset: 0;
`;

const StStageSkeleton = styled.div`
  position: absolute;
  inset: 0;
`;

const labelIn = keyframes`
  from { opacity: 0; transform: translate(-50%, -80%); }
  to { opacity: 1; transform: translate(-50%, -100%); }
`;

const StFallback = styled.div`
  position: absolute;
  inset: 0;
  display: flex;
  flex-wrap: wrap;
  align-content: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 1.5rem;
`;

/* 이름표는 가구가 '뿅' 나온 뒤 한 번만 떠오른다 */
const StLabel = styled.div`
  position: absolute;
  transform: translate(-50%, -100%);
  animation: ${labelIn} 0.3s ease-out 0.45s both;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

/* 바로 기록할 수 있는 가구 옆에 섰을 때 방 그림 아래 가운데에 뜨는 안내 (눌러도 열린다) */
const StEnterHint = styled.button`
  position: absolute;
  left: 50%;
  bottom: 0.9rem;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  max-width: calc(100% - 1.5rem);
  padding: 0.5rem 0.95rem 0.5rem 0.55rem;
  border: 0;
  border-radius: 999px;
  background: ${({ theme }) => theme.colors.white};
  box-shadow: 0 2px 0 rgba(60, 40, 20, 0.22);
  font-size: 0.9rem;
  font-weight: 800;
  white-space: nowrap;
  color: ${({ theme }) => theme.semantic.text};
  transform: translateX(-50%);
  cursor: pointer;
`;

/* 테니스장 랠리 — 방 그림 아래 가운데에 떠 있는 한 줄 */
const StRally = styled.div`
  position: absolute;
  left: 50%;
  bottom: 0.9rem;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 0.6rem;
  max-width: calc(100% - 1.5rem);
  padding: 0.4rem 0.45rem 0.4rem 0.9rem;
  border-radius: 999px;
  background: ${({ theme }) => theme.colors.white};
  box-shadow: 0 2px 0 rgba(60, 40, 20, 0.22);
  transform: translateX(-50%);
`;

const StRallyText = styled.span`
  font-size: 0.875rem;
  font-weight: 700;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
  color: ${({ theme }) => theme.semantic.text};

  b {
    font-weight: 900;
    color: ${({ theme }) => theme.semantic.primary};
  }
`;

const StRallyButton = styled.button<{ $primary?: boolean }>`
  flex-shrink: 0;
  padding: 0.4rem 0.85rem;
  border: 0;
  border-radius: 999px;
  background: ${({ $primary, theme }) => ($primary ? theme.semantic.primary : theme.semantic.bg)};
  color: ${({ $primary, theme }) => ($primary ? theme.colors.white : theme.semantic.text)};
  font-size: 0.85rem;
  font-weight: 800;
  white-space: nowrap;
  cursor: pointer;
`;

/* 장소 옮기기 — 방 그림 위 왼쪽에 떠 있는 버튼 줄 */
const StPlaces = styled.div`
  position: absolute;
  left: 0.75rem;
  top: 0.75rem;
  right: 0.75rem;
  z-index: 2;
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  pointer-events: none;
`;

const StPlace = styled.button<{ $on: boolean }>`
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.4rem 0.75rem;
  border: 0;
  border-radius: 999px;
  background: ${({ $on, theme }) => ($on ? theme.semantic.primary : theme.colors.white)};
  color: ${({ $on, theme }) => ($on ? theme.colors.white : theme.semantic.text)};
  box-shadow: 0 2px 0 rgba(60, 40, 20, 0.22);
  font-size: 0.85rem;
  font-weight: 800;
  line-height: 1.2;
  white-space: nowrap;
  cursor: pointer;
  pointer-events: auto;

  @media ${({ theme }) => theme.media.mobile} {
    padding: 0.4rem 0.6rem;
  }
`;

/* 캐릭터 머리 위 '나' — 자리는 방 그림이 직접 옮긴다 (걷는 동안 화면을 다시 짜지 않게) */
const StMe = styled.span<{ $pal?: boolean }>`
  position: absolute;
  left: 0;
  top: 0;
  padding: 0.12rem 0.5rem;
  /* 인형의 집 이름표: 크림색 종이에 진한 갈색 테 */
  border: 2px solid #4a3a2a;
  border-radius: 4px;
  background: ${({ $pal }) => ($pal ? "#fff8e6" : "#ffd84d")};
  box-shadow: 0 3px 0 rgba(74, 58, 42, 0.3);
  font-size: 0.82rem;
  font-weight: 800;
  line-height: 1.2;
  color: #4a3a10;
  pointer-events: none;
`;

const StPill = styled.button<{ $on: boolean }>`
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.3rem 0.6rem;
  border: 0;
  border-radius: 999px;
  background: ${({ $on, theme }) => ($on ? theme.semantic.primary : theme.colors.white)};
  color: ${({ $on, theme }) => ($on ? theme.colors.white : theme.semantic.text)};
  box-shadow: 0 2px 0 rgba(60, 40, 20, 0.22);
  font-size: 0.82rem;
  font-weight: 700;
  line-height: 1.2;
  white-space: nowrap;
  cursor: pointer;
`;

/* 좁은 화면에서는 이름표가 서로 덮지 않게 아이콘만 남긴다 (이름은 누르면 옆 카드에 나온다) */
const StPillName = styled.span`
  @media ${({ theme }) => theme.media.mobile} {
    display: none;
  }
`;

const StSide = styled.div`
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  border-left: 1px solid ${({ theme }) => theme.semantic.border};

  @media (max-width: 899px) {
    border-left: 0;
    border-top: 1px solid ${({ theme }) => theme.semantic.border};
  }
`;

const StHelp = styled.footer`
  grid-column: 1 / -1;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  min-width: 0;
  padding: 0.5rem 1rem;
  border-top: 1px solid ${({ theme }) => theme.semantic.border};
  font-size: 0.82rem;
  color: ${({ theme }) => theme.semantic.subText};
`;

/* 키보드 안내는 마우스·키보드가 있는 넓은 화면에서만, 좁은 화면에는 손가락 안내 한 줄 */
const StHints = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 0.2rem 1rem;
  min-width: 0;

  @media (max-width: 899px) {
    display: none;
  }
`;

const StTouchHint = styled.span`
  display: none;
  min-width: 0;

  @media (max-width: 899px) {
    display: block;
  }
`;

const StKey = styled.kbd`
  padding: 0.05rem 0.35rem;
  border-radius: 5px;
  background: ${({ theme }) => theme.semantic.bg};
  font-family: inherit;
  font-size: 0.78rem;
  font-weight: 800;
  color: ${({ theme }) => theme.semantic.text};
`;

const StHelpButton = styled.button<{ $next?: boolean }>`
  flex-shrink: 0;
  margin-left: ${({ $next }) => ($next ? "-0.35rem" : "auto")};
  padding: 0.35rem 0.8rem;
  border: 1px solid ${({ theme }) => theme.semantic.border};
  border-radius: 999px;
  background: ${({ theme }) => theme.colors.white};
  font-size: 0.82rem;
  font-weight: 700;
  color: ${({ theme }) => theme.semantic.text};
  cursor: pointer;
`;

const StInfo = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  flex-shrink: 0; /* 옆 칸이 좁아져도 눌리지 않고, 칸 전체가 스크롤된다 */
  min-height: 9.5rem;
  padding: 1.1rem 1.1rem 1rem;
  background: ${({ theme }) => theme.semantic.bg};

  @media (max-width: 899px) {
    min-height: 0;
  }
`;

const StInfoName = styled.h3`
  display: flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 1rem;
  font-weight: 800;
  color: ${({ theme }) => theme.semantic.text};
`;

const StInfoMain = styled.p`
  font-size: 0.95rem;
  font-weight: 800;
  color: ${({ theme }) => theme.semantic.text};
`;

const StInfoSub = styled.p`
  font-size: 0.875rem;
  line-height: 1.5;
  color: ${({ theme }) => theme.semantic.subText};
`;

const StInfoActions = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
  margin-top: auto;
`;

/* 바로 기록 — 이 카드의 으뜸 버튼. 이게 있으면 '열기'는 한 단계 낮춘다 */
const StQuick = styled.button`
  padding: 0.5rem 0.95rem;
  border: 0;
  border-radius: 999px;
  background: ${({ theme }) => theme.semantic.primary};
  color: ${({ theme }) => theme.colors.white};
  font-size: 0.85rem;
  font-weight: 800;
  cursor: pointer;
`;

const StOpen = styled.span<{ $quiet?: boolean }>`
  display: inline-block;
  padding: 0.5rem 0.95rem;
  border-radius: 999px;
  background: ${({ $quiet, theme }) => ($quiet ? theme.colors.white : theme.semantic.primary)};
  color: ${({ $quiet, theme }) => ($quiet ? theme.semantic.text : theme.colors.white)};
  font-size: 0.85rem;
  font-weight: 800;
  cursor: pointer;
`;

/* 바로 가기 — 놓인 가구 목록. 누르면 그 가구가 있는 장소로 옮겨 간다 */
const StList = styled.div`
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  padding: 1rem 0.6rem 0.4rem;
`;

const StListTitle = styled.h3`
  padding: 0 0.5rem 0.35rem;
  font-size: 0.78rem;
  font-weight: 700;
  color: ${({ theme }) => theme.semantic.subText};
`;

/* '/' 명령 창 — 화면 위쪽 가운데에 뜨는 찾기 칸 + 목록 */
const StPaletteBack = styled.div`
  position: fixed;
  inset: 0;
  z-index: 5;
  background: rgba(0, 0, 0, 0.25);
`;

const StPalette = styled.div`
  position: fixed;
  left: 50%;
  top: 12vh;
  z-index: 6;
  display: flex;
  flex-direction: column;
  width: min(30rem, calc(100vw - 2rem));
  max-height: 70vh;
  border: 1px solid ${({ theme }) => theme.semantic.border};
  border-radius: 16px;
  background: ${({ theme }) => theme.colors.white};
  overflow: hidden;
  transform: translateX(-50%);
`;

const StPaletteInput = styled.input`
  padding: 0.9rem 1rem;
  border: 0;
  border-bottom: 1px solid ${({ theme }) => theme.semantic.border};
  background: transparent;
  font-size: 0.95rem;
  color: ${({ theme }) => theme.semantic.text};
  outline: none;
`;

const StPaletteList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
  padding: 0.4rem;
  overflow-y: auto;
`;

/* 아이콘·이름·종류 칸 너비를 고정해 줄마다 같은 자리에서 시작한다 */
const StPaletteRow = styled.button<{ $on: boolean }>`
  display: grid;
  grid-template-columns: 1.4rem minmax(0, 1fr) 2.4rem;
  align-items: center;
  gap: 0.5rem;
  padding: 0.55rem 0.6rem;
  border: 0;
  border-radius: 10px;
  background: ${({ $on, theme }) => ($on ? theme.semantic.primaryLight : "transparent")};
  text-align: left;
  cursor: pointer;
`;

const StPaletteKind = styled.span`
  font-size: 0.78rem;
  font-weight: 700;
  text-align: right;
  color: ${({ theme }) => theme.semantic.subText};
`;

/* 찾은 동작 모음 — 찾은 것은 이름이, 못 찾은 것은 물음표가 보인다 */
const StMoves = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  padding: 0 0.5rem 0.2rem;
`;

const StMove = styled.span<{ $on: boolean }>`
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  min-width: 2rem;
  justify-content: center;
  padding: 0.3rem 0.6rem;
  border-radius: 999px;
  background: ${({ $on, theme }) => ($on ? theme.semantic.primaryLight : theme.semantic.bg)};
  font-size: 0.82rem;
  font-weight: 700;
  color: ${({ $on, theme }) => ($on ? theme.semantic.primary : theme.semantic.subText)};
`;

/* 새 동작을 처음 찾았을 때 방 그림 위에 잠깐 뜨는 알림 */
const StFresh = styled.div`
  position: absolute;
  left: 50%;
  top: 3.6rem;
  z-index: 2;
  max-width: calc(100% - 1.5rem);
  padding: 0.45rem 0.9rem;
  border-radius: 999px;
  background: #ffd84d;
  box-shadow: 0 2px 0 rgba(120, 90, 20, 0.35);
  font-size: 0.9rem;
  font-weight: 800;
  white-space: nowrap;
  color: #4a3a10;
  transform: translateX(-50%);
  pointer-events: none;
`;

/* 오늘 한 일 한 줄 — 누르면 그 기록이 있는 가구로 간다 */
const StToday = styled.button`
  padding: 0.5rem 0.5rem;
  border: 0;
  border-radius: 10px;
  background: transparent;
  font-size: 0.9rem;
  font-weight: 700;
  text-align: left;
  color: ${({ theme }) => theme.semantic.text};
  cursor: pointer;
`;

/* 기록이 남긴 것 한 줄 — 아이콘 · 무엇이 생겼는지 · 왜 생겼는지 (칸 너비 고정) */
const StTrace = styled.div`
  display: grid;
  grid-template-columns: 1.4rem minmax(0, 1fr);
  column-gap: 0.5rem;
  align-items: baseline;
  padding: 0.4rem 0.5rem;
`;

const StTraceName = styled.span`
  font-size: 0.9rem;
  font-weight: 700;
  color: ${({ theme }) => theme.semantic.text};
`;

const StTraceWhy = styled.span`
  grid-column: 2;
  font-size: 0.78rem;
  line-height: 1.5;
  color: ${({ theme }) => theme.semantic.subText};
`;

const StTodayEmpty = styled.p`
  padding: 0.2rem 0.5rem;
  font-size: 0.875rem;
  color: ${({ theme }) => theme.semantic.subText};
`;

/* 아이콘·이름·소식 칸 너비를 고정해 줄마다 같은 자리에서 시작한다 */
const StRow = styled.button<{ $on: boolean }>`
  display: grid;
  grid-template-columns: 1.4rem 5.2rem minmax(0, 1fr);
  align-items: center;
  gap: 0.5rem;
  padding: 0.55rem 0.5rem;
  border: 0;
  border-radius: 10px;
  background: ${({ $on, theme }) => ($on ? theme.semantic.primaryLight : "transparent")};
  text-align: left;
  cursor: pointer;
`;

const StRowIcon = styled.span`
  font-size: 1rem;
  text-align: center;
`;

const StRowName = styled.span`
  font-size: 0.9rem;
  font-weight: 800;
  white-space: nowrap;
  color: ${({ theme }) => theme.semantic.text};
`;

const StRowMain = styled.span`
  overflow: hidden;
  font-size: 0.875rem;
  text-align: right;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: ${({ theme }) => theme.semantic.subText};
`;

