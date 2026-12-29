// 테니스 레슨 노트(/lesson).
//
// 자료 모양(타입)의 단일 출처. 일지는 황총무 계정별로 저장 공간 표 tennis_lesson_entries 에 쌓인다
// (supabase/20261016_tennis_lessons_by_account.sql). 화면은 보기 전용이고(2026-12-29 주인 결정),
// 등록·정리는 주인이 클로드에게 말하면 scripts/lesson-tips.mjs 로 한다.
// raw 는 주인이 말한 원문(비공개), tips 는 주제별 팁, summary 는 공개용 요약본이다
// (supabase/20261229_tennis_lesson_public_notes.sql). 화면에는 summary·tips 만 나간다.

export type LessonTip = {
  /** 포핸드·백헨드·서브 같은 묶음 */
  topic: string;
  /** 한 줄짜리 실천 항목 */
  points: string[];
};

export type TennisLesson = {
  date: string; // YYYY-MM-DD
  /** 레슨 몇 분, 볼머신 몇 분처럼 나눠 적는다 */
  parts: { name: string; minutes: number }[];
  /** 그날 적은 날것 그대로의 메모 */
  raw: string;
  /** 정리된 팁. 아직 정리 전이면 빈 배열 */
  tips: LessonTip[];
};

/** 총 시간 */
export function lessonMinutes(lesson: Pick<TennisLesson, "parts">): number {
  return lesson.parts.reduce((sum, p) => sum + p.minutes, 0);
}

/** "레슨 20분 · 볼머신 20분" — 시간을 안 적은 구성(0분)은 이름만 ("스트링 교체") */
export function lessonPartsLabel(lesson: Pick<TennisLesson, "parts">): string {
  return lesson.parts.map((p) => (p.minutes > 0 ? `${p.name} ${p.minutes}분` : p.name)).join(" · ");
}

/** 구성 이름에 "게임"이 들어가면 게임, 나머지(레슨·볼머신·랠리·서브 연습…)는 레슨으로 본다 */
export function isGamePart(name: string): boolean {
  return name.includes("게임");
}

/** 그날 한 것: 레슨을 했는지, 게임을 했는지 (둘 다일 수 있다). 구성이 없으면 레슨으로 본다 */
export function lessonKinds(lesson: Pick<TennisLesson, "parts">): { lesson: boolean; game: boolean } {
  if (lesson.parts.length === 0) return { lesson: true, game: false };
  return {
    lesson: lesson.parts.some((p) => !isGamePart(p.name)),
    game: lesson.parts.some((p) => isGamePart(p.name)),
  };
}

const WEEKDAY = ["일", "월", "화", "수", "목", "금", "토"];

/** "10월 15일 (목)" */
export function lessonDateLabel(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const day = new Date(y, m - 1, d).getDay();
  return `${m}월 ${d}일 (${WEEKDAY[day]})`;
}
