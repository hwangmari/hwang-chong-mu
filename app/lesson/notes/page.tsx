import type { Metadata } from "next";
import { supabase } from "@/lib/supabase";
import NotesView from "./NotesView";
import type { PublicNote } from "./types";

// 공개 노트는 서버에서 미리 그려 둔다 — 검색 로봇에게도 빈 뼈대가 아니라 글이 보이게.
// 요약본은 클로드 도구로 가끔 채우므로 10분마다 새로 그리면 충분하다.
export const revalidate = 600;

const TITLE = "황총무 테니스 레슨 노트";
const DESCRIPTION =
  "테니스 레슨과 게임에서 배운 것을 날짜별로 남기고, 포핸드·백핸드 스텝·어프로치 같은 기술별 팁으로 모아 둔 노트";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/lesson/notes" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/lesson/notes" },
  twitter: { title: TITLE, description: DESCRIPTION },
  // /lesson(개인 일지)은 검색에 올리지 않지만, 공개 노트는 올린다 (layout 의 noindex 를 덮어씀)
  robots: { index: true, follow: true },
};

async function loadNotes(): Promise<PublicNote[]> {
  const { data, error } = await supabase.rpc("tennis_lesson_public_list");
  if (error) {
    // SQL(20261229_tennis_lesson_public_notes.sql)을 아직 실행하지 않았으면 빈 노트로 보여 준다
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
