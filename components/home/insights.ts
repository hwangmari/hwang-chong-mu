// "나만의 소식" 계산 모음 — 내 기록을 지난주·지난달의 나와 견줘 한 줄 소식으로 만든다.
//
// 여기에는 조회가 없다. 대시보드가 서비스당 한 번 불러온 기록을 그대로 넘겨받아 계산만 한다.
// (그래서 소식 칸이 생겨도 저장 공간을 더 부르지 않는다)
// 모든 함수는 today를 인자로 받아, 날짜를 바꿔 가며 결과를 확인할 수 있다.
import {
  addDays,
  differenceInCalendarDays,
  format,
  getDaysInMonth,
  parseISO,
  startOfWeek,
  subMonths,
} from "date-fns";
import { ko } from "date-fns/locale";
import type { WidgetTone } from "./dashboardParts";

export type Insight = {
  id: string;
  // 한 서비스가 소식 칸을 독차지하지 않게 고를 때 쓰는 이름
  service: string;
  icon: string;
  tone: WidgetTone;
  // 소식 한 줄
  text: string;
  // 그 소식의 근거 숫자
  detail?: string;
  href: string;
  // 클수록 먼저 보여 준다 (지금 손써야 하는 일 > 달라진 점 > 참고)
  priority: number;
};

const DAY = "yyyy-MM-dd";
const key = (date: Date) => format(date, DAY);

// 돈은 어림수로 말한다: 1만원 이상은 "12.3만원", 그 아래는 "8,500원"
export function formatApproxKrw(value: number) {
  const rounded = Math.round(value);
  if (rounded >= 10000) return `${Math.round(rounded / 1000) / 10}만원`;
  return `${rounded.toLocaleString("ko-KR")}원`;
}

// 이번 주(월요일~어제)와 지난주 같은 요일까지의 날짜 범위.
// 오늘은 아직 하루가 끝나지 않아서 뺀다 — 넣으면 아침마다 "지난주보다 적어요"가 잘못 뜬다.
// 월요일에는 이번 주에 끝난 날이 없어 견줄 수 없으므로 null.
function weekSpans(today: Date) {
  const weekStart = startOfWeek(today, { weekStartsOn: 1 });
  if (key(weekStart) === key(today)) return null;
  return {
    thisFrom: key(weekStart),
    thisTo: key(addDays(today, -1)),
    lastFrom: key(addDays(weekStart, -7)),
    lastTo: key(addDays(today, -8)),
  };
}

const between = (date: string, from: string, to: string) =>
  date >= from && date <= to;

// ── 가계부 ──
// entries: 소비지출만(저축·고정비·카드정산·복지 제외) — 가계부 예산 바와 같은 기준
export function accountBookInsights({
  entries,
  budget,
  today,
  href,
}: {
  entries: { date: string; amount: number; category: string }[];
  budget: number;
  today: Date;
  href: string;
}): Insight[] {
  const base = { service: "account-book", icon: "💰", tone: "amber" as const, href };
  const insights: Insight[] = [];
  const monthPrefix = format(today, "yyyy-MM");
  // 앞날짜로 미리 넣어 둔 지출은 "지금까지 쓴 속도"에 넣지 않는다
  const todayKey = key(today);
  const monthEntries = entries.filter(
    (entry) => entry.date.startsWith(monthPrefix) && entry.date <= todayKey,
  );
  const monthTotal = monthEntries.reduce((sum, entry) => sum + entry.amount, 0);

  // 1) 예산 속도: 지금처럼 쓰면 월말에 예산을 넘기는지
  const day = today.getDate();
  const daysInMonth = getDaysInMonth(today);
  if (budget > 0 && monthTotal > budget) {
    insights.push({
      ...base,
      id: "account-over",
      text: `이번 달 예산을 이미 약 ${formatApproxKrw(monthTotal - budget)} 넘겼어요`,
      detail: `예산 ${formatApproxKrw(budget)} · 지금까지 ${formatApproxKrw(monthTotal)}`,
      priority: 92,
    });
  } else if (budget > 0 && day >= 5 && monthTotal > 0) {
    const projected = (monthTotal / day) * daysInMonth;
    const gap = projected - budget;
    const daysLeft = daysInMonth - day;
    if (gap > budget * 0.05) {
      insights.push({
        ...base,
        id: "account-pace-over",
        text: `이 속도면 월말에 예산을 약 ${formatApproxKrw(gap)} 넘겨요`,
        detail:
          daysLeft > 0
            ? `하루 평균 ${formatApproxKrw(monthTotal / day)} · 남은 ${daysLeft}일은 하루 ${formatApproxKrw((budget - monthTotal) / daysLeft)}까지`
            : `하루 평균 ${formatApproxKrw(monthTotal / day)}`,
        priority: 90,
      });
    } else if (day >= 10 && gap < -budget * 0.1) {
      insights.push({
        ...base,
        id: "account-pace-under",
        text: `이 속도면 월말에 예산이 약 ${formatApproxKrw(-gap)} 남아요`,
        detail: `하루 평균 ${formatApproxKrw(monthTotal / day)}`,
        priority: 35,
      });
    }
  }

  // 2) 이번 주 소비를 지난주 같은 요일까지와 견준다
  const span = weekSpans(today);
  const sumIn = (from: string, to: string) =>
    entries
      .filter((entry) => between(entry.date, from, to))
      .reduce((sum, entry) => sum + entry.amount, 0);
  const thisWeek = span ? sumIn(span.thisFrom, span.thisTo) : 0;
  const lastWeek = span ? sumIn(span.lastFrom, span.lastTo) : 0;
  if (lastWeek > 0) {
    const diff = thisWeek - lastWeek;
    // 지난주의 10%도 안 되거나 5천원이 안 되는 차이는 "비슷하다"고 보고 말하지 않는다
    if (Math.abs(diff) >= Math.max(lastWeek * 0.1, 5000)) {
      insights.push({
        ...base,
        id: "account-week",
        text:
          diff > 0
            ? `이번 주 소비가 지난주 이맘때보다 ${formatApproxKrw(diff)} 많아요`
            : `이번 주 소비가 지난주 이맘때보다 ${formatApproxKrw(-diff)} 적어요`,
        detail: `이번 주 어제까지 ${formatApproxKrw(thisWeek)} · 지난주 같은 요일까지 ${formatApproxKrw(lastWeek)}`,
        priority: diff > 0 ? 70 : 40,
      });
    }
  }

  // 3) 이번 달 소비가 한 분류에 몰려 있는지
  if (monthEntries.length >= 5 && monthTotal > 0) {
    const byCategory = new Map<string, number>();
    for (const entry of monthEntries) {
      byCategory.set(
        entry.category,
        (byCategory.get(entry.category) ?? 0) + entry.amount,
      );
    }
    const [topName, topAmount] = [...byCategory.entries()].sort(
      (a, b) => b[1] - a[1],
    )[0];
    const share = topAmount / monthTotal;
    if (topName && share >= 0.3) {
      insights.push({
        ...base,
        id: "account-top-category",
        text: `'${topName}'에 이번 달 소비의 ${Math.round(share * 100)}%를 썼어요`,
        detail: `${topName} ${formatApproxKrw(topAmount)} · 전체 ${formatApproxKrw(monthTotal)}`,
        priority: 30,
      });
    }
  }

  return insights;
}

// ── 운동 ──
// dates: 운동한 날(yyyy-MM-dd). 중복이 있어도 된다.
export function workoutInsights({
  dates,
  today,
  href,
}: {
  dates: string[];
  today: Date;
  href: string;
}): Insight[] {
  const base = { service: "workout", icon: "🏋️", tone: "blue" as const, href };
  const todayKey = key(today);
  const days = [...new Set(dates.filter((date) => date && date <= todayKey))].sort();
  if (days.length === 0) return [];
  const insights: Insight[] = [];

  const last = days[days.length - 1];
  const restDays = differenceInCalendarDays(today, parseISO(last));
  if (restDays >= 3) {
    insights.push({
      ...base,
      id: "workout-rest",
      text: `운동을 ${restDays}일째 쉬고 있어요`,
      detail: `마지막 운동 ${format(parseISO(last), "M월 d일 (EEE)", { locale: ko })}`,
      priority: 60 + Math.min(restDays, 14),
    });
  }

  // 3일 넘게 쉰 경우는 위의 "쉬고 있어요"만 말한다 (같은 칸에 "더 했어요"가 함께 뜨면 헷갈린다)
  const span = weekSpans(today);
  if (!span || restDays >= 3) return insights;
  const countIn = (from: string, to: string) =>
    days.filter((date) => between(date, from, to)).length;
  const thisWeek = countIn(span.thisFrom, span.thisTo);
  const lastWeek = countIn(span.lastFrom, span.lastTo);
  const detail = `이번 주 어제까지 ${thisWeek}일 · 지난주 같은 요일까지 ${lastWeek}일`;
  if (thisWeek > lastWeek) {
    insights.push({
      ...base,
      id: "workout-week-up",
      text: `이번 주는 지난주 이맘때보다 운동을 ${thisWeek - lastWeek}일 더 했어요`,
      detail,
      priority: 45,
    });
  } else if (thisWeek < lastWeek) {
    insights.push({
      ...base,
      id: "workout-week-down",
      text: `이번 주 운동이 지난주 이맘때보다 ${lastWeek - thisWeek}일 적어요`,
      detail,
      priority: 50,
    });
  }

  return insights;
}

// ── 습관 ──
// 오늘은 아직 체크 중일 수 있어서, 어제까지의 7일과 그 앞 7일을 견준다.
// 한계: 두 기간 모두 "지금 항목 수"로 나눈다. 그 사이 항목을 늘리거나 줄였다면 변화가 실제보다 크게 보인다.
// (이달 달성률 게이지도 같은 기준이다)
export function habitInsights({
  total,
  recent7Done,
  prev7Done,
  href,
}: {
  total: number;
  recent7Done: number;
  prev7Done: number;
  href: string;
}): Insight[] {
  if (total <= 0) return [];
  const possible = total * 7;
  const recent = Math.round((recent7Done / possible) * 100);
  const prev = Math.round((prev7Done / possible) * 100);
  const diff = recent - prev;
  // 그 앞 주 기록이 아예 없으면(막 시작) 견줄 대상이 없다
  if (prev7Done === 0 || Math.abs(diff) < 10) return [];
  return [
    {
      id: "habit-week",
      service: "habit",
      icon: "🌱",
      tone: "teal",
      href,
      text:
        diff > 0
          ? `최근 7일 습관 달성률이 그 전 주보다 ${diff}%p 올랐어요`
          : `최근 7일 습관 달성률이 그 전 주보다 ${-diff}%p 떨어졌어요`,
      detail: `최근 7일 ${recent}% · 그 전 7일 ${prev}%`,
      priority: diff > 0 ? 45 : 55,
    },
  ];
}

// ── 다이어트 ──
// 절대 체중은 화면에 내지 않는다. 변화량과 기록 간격만 말한다.
export function dietInsights({
  latestDate,
  weekDeltaKg,
  weekDeltaDays,
  today,
  href,
}: {
  latestDate: string;
  // 최근 기록 − 그보다 7~14일 앞선 기록 (음수 = 줄었다). 견줄 기록이 없으면 null
  weekDeltaKg: number | null;
  // 그 두 기록 사이가 며칠인지 — "일주일"이라고 뭉뚱그리지 않고 실제 간격을 말한다
  weekDeltaDays: number | null;
  today: Date;
  href: string;
}): Insight[] {
  const base = { service: "diet", icon: "🥗", tone: "green" as const, href };
  const gap = differenceInCalendarDays(today, parseISO(latestDate));
  if (gap >= 3) {
    return [
      {
        ...base,
        id: "diet-gap",
        text: `체중을 ${gap}일째 기록하지 않았어요`,
        detail: `마지막 기록 ${format(parseISO(latestDate), "M월 d일 (EEE)", { locale: ko })}`,
        priority: 55,
      },
    ];
  }
  if (weekDeltaKg == null || weekDeltaDays == null) return [];
  const delta = Math.round(weekDeltaKg * 10) / 10;
  if (Math.abs(delta) < 0.1) return [];
  return [
    {
      ...base,
      id: "diet-week",
      text:
        delta < 0
          ? `${weekDeltaDays}일 전 기록보다 ${Math.abs(delta)}kg 줄었어요`
          : `${weekDeltaDays}일 전 기록보다 ${delta}kg 늘었어요`,
      detail: `${format(parseISO(latestDate), "M월 d일", { locale: ko })} 기록 기준`,
      priority: 45,
    },
  ];
}

// ── 업무 캘린더 ──
export function scheduleInsights({
  tasks,
  today,
  href,
}: {
  tasks: { title: string; endDate: string; isCompleted: boolean }[];
  today: Date;
  href: string;
}): Insight[] {
  const base = { service: "schedule", icon: "🗓️", tone: "teal" as const, href };
  const todayKey = key(today);
  const open = tasks.filter((task) => !task.isCompleted);
  const insights: Insight[] = [];

  const overdue = open
    .filter((task) => task.endDate < todayKey)
    .sort((a, b) => a.endDate.localeCompare(b.endDate));
  if (overdue.length > 0) {
    const oldest = overdue[0];
    insights.push({
      ...base,
      id: "schedule-overdue",
      text: `마감이 지난 할 일이 ${overdue.length}개 있어요`,
      detail: `가장 오래된 것 · ${oldest.title} (${format(parseISO(oldest.endDate), "M/d")} 마감)`,
      priority: 95,
    });
  }

  const dueToday = open.filter((task) => task.endDate === todayKey);
  if (dueToday.length > 0) {
    const names = dueToday.slice(0, 2).map((task) => task.title);
    const more = dueToday.length - names.length;
    insights.push({
      ...base,
      id: "schedule-due-today",
      text: `오늘 마감인 할 일이 ${dueToday.length}개예요`,
      detail: `${names.join(" · ")}${more > 0 ? ` 외 ${more}개` : ""}`,
      priority: 85,
    });
  }

  return insights;
}

// ── 야근 ──
// 이번 달 누적을 지난달 같은 날짜까지의 누적과 견준다. (분 단위)
export function overtimeInsights({
  thisMonthMinutes,
  lastMonthSameDayMinutes,
  today,
  href,
  icon,
}: {
  thisMonthMinutes: number;
  lastMonthSameDayMinutes: number;
  today: Date;
  href: string;
  icon: string;
}): Insight[] {
  const diff = thisMonthMinutes - lastMonthSameDayMinutes;
  // 1시간이 안 되는 차이는 말하지 않는다
  if (Math.abs(diff) < 60) return [];
  const hours = (minutes: number) => {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m > 0 ? `${h}시간 ${m}분` : `${h}시간`;
  };
  // 지난달이 더 짧으면(예: 3월 31일 → 2월) 없는 날짜를 말하지 않고 "전체"라고 한다
  const lastMonthDate = subMonths(today, 1);
  const lastMonth = format(lastMonthDate, "M월");
  const lastSpan =
    today.getDate() > getDaysInMonth(lastMonthDate)
      ? `${lastMonth} 전체`
      : `${lastMonth} ${today.getDate()}일까지`;
  return [
    {
      id: "overtime-month",
      service: "overtime",
      icon,
      tone: "orange",
      href,
      text:
        diff > 0
          ? `이번 달 야근이 지난달 이맘때보다 ${hours(diff)} 많아요`
          : `이번 달 야근이 지난달 이맘때보다 ${hours(-diff)} 적어요`,
      detail: `이번 달 ${hours(thisMonthMinutes)} · ${lastSpan} ${hours(lastMonthSameDayMinutes)}`,
      priority: diff > 0 ? 50 : 40,
    },
  ];
}

// 보여 줄 소식 고르기: 급한 순서로, 먼저 서비스마다 하나씩 → 자리가 남으면 나머지로 채운다.
export function pickInsights(all: Insight[], max = 4): Insight[] {
  const sorted = [...all].sort((a, b) => b.priority - a.priority);
  const picked: Insight[] = [];
  const seen = new Set<string>();
  for (const insight of sorted) {
    if (picked.length >= max) break;
    if (seen.has(insight.service)) continue;
    seen.add(insight.service);
    picked.push(insight);
  }
  for (const insight of sorted) {
    if (picked.length >= max) break;
    if (!picked.includes(insight)) picked.push(insight);
  }
  return picked.sort((a, b) => b.priority - a.priority);
}
