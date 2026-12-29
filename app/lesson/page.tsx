import { supabase } from "@/lib/supabase";
import NotesView from "./components/NotesView";
import type { PublicNote } from "./types";

// 레슨 노트는 보기 전용이다. 일지 등록·정리는 주인이 클로드에게 말하면 scripts/lesson-tips.mjs 로 한다.
// 서버에서 미리 그려 둔다 — 검색 로봇에게도 빈 뼈대가 아니라 글이 보이게.
// 노트는 클로드 도구로 가끔 채우므로 10분마다 새로 그리면 충분하다.
export const revalidate = 600;

async function loadNotes(): Promise<PublicNote[]> {
  const { data, error } = await supabase.rpc("tennis_lesson_public_list");
  if (error) {
    // SQL(20261229_tennis_lesson_public_notes.sql)이 없으면 빈 노트로 보여 준다
    console.error("[lesson notes]", error.message);
    return [];
  }
  return ((data ?? []) as PublicNote[]).map((n) => ({
    date: n.date,
    parts: n.parts ?? [],
    summary: n.summary ?? "",
    tips: n.tips ?? [],
  }));
}

export default async function LessonNotesPage() {
  const notes = await loadNotes();
  return <NotesView notes={notes} />;
}
