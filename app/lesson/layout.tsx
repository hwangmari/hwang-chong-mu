import type { Metadata } from "next";
import { byId } from "@/lib/services";

// 제목·설명은 lib/services.ts(서비스 단일 출처)에서 가져온다.
const service = byId("lesson");

// 레슨 노트는 누구나 보는 공개 페이지다 — 원문(raw)은 내보내지 않고 요약본과 팁만 보여 주므로 검색에 올린다.
export const metadata: Metadata = {
  title: service.seoTitle,
  description: service.seoDescription,
  alternates: { canonical: "/lesson" },
  openGraph: { title: service.seoTitle, description: service.seoDescription, url: "/lesson" },
  twitter: { title: service.seoTitle, description: service.seoDescription },
};

export default function LessonLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}
