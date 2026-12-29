import type { TennisLesson } from "@/data/tennisLessons";

/** 공개 노트 한 건 — tennis_lesson_public_list 가 내보내는 모양 그대로. 원문(raw)은 없다 */
export type PublicNote = Pick<TennisLesson, "date" | "parts" | "tips"> & {
  /** 클로드가 원문에서 개인적인 내용을 빼고 쓴 요약본 */
  summary: string;
};
