"use client";

import { useState } from "react";
import ServiceLayout from "@/components/common/ServiceLayout";
import { formatDurationMin } from "@/app/workout/helpers";
import { lessonKinds, lessonMinutes, lessonPartsLabel } from "@/data/tennisLessons";
import {
  StCard,
  StCardHead,
  StCardTitle,
  StEmpty,
  StPageTab,
  StPageTabs,
  StTabCount,
} from "@/app/gift-log/page.styles";
import { lessonDateLabel } from "../components/LessonList";
import TipBoard from "../components/TipBoard";
import TipText from "../components/TipText";
import {
  StLessonDate,
  StLessonHead,
  StLessonItem,
  StLessonList,
  StLessonMeta,
  StLessonTips,
  StLessonTitle,
  StPill,
  StRaw,
  StTipGroup,
  StTipPoints,
  StTipTopic,
} from "../page.styles";
import type { PublicNote } from "./types";

type Tab = "list" | "tips";

/**
 * 공개 노트: 주인 레슨 일지 중 요약본이 있는 것만, 요약본과 팁으로 보여 준다.
 * 원문은 서버 함수(tennis_lesson_public_list)가 아예 내보내지 않는다.
 */
export default function NotesView({ notes }: { notes: PublicNote[] }) {
  const [tab, setTab] = useState<Tab>("list");

  return (
    <ServiceLayout
      width="tool"
      intro={{
        icon: "🎾",
        title: "황총무 테니스 레슨 노트",
        description: "레슨과 게임에서 배운 것을 날짜별로 남기고, 기술별 팁으로 모아 둔 노트예요.",
      }}
    >
      <StPageTabs role="tablist" aria-label="레슨 노트 화면">
        <StPageTab type="button" role="tab" aria-selected={tab === "list"} $active={tab === "list"} onClick={() => setTab("list")}>
          날짜별 노트
          {notes.length > 0 ? <StTabCount>{notes.length}</StTabCount> : null}
        </StPageTab>
        <StPageTab type="button" role="tab" aria-selected={tab === "tips"} $active={tab === "tips"} onClick={() => setTab("tips")}>
          팁 모아보기
        </StPageTab>
      </StPageTabs>

      {tab === "tips" ? (
        <TipBoard loading={false} lessons={notes} />
      ) : (
        <StCard>
          <StCardHead>
            <StCardTitle>📒 날짜별 노트</StCardTitle>
          </StCardHead>

          {notes.length === 0 ? (
            <StEmpty>아직 올라온 노트가 없어요.</StEmpty>
          ) : (
            <StLessonList>
              {notes.map((note) => {
                const minutes = lessonMinutes(note);
                return (
                  <StLessonItem key={`${note.date}-${note.summary.slice(0, 12)}`}>
                    <StLessonHead>
                      <StLessonTitle>
                        <StLessonDate dateTime={note.date}>{lessonDateLabel(note.date)}</StLessonDate>
                        <StLessonMeta>
                          {lessonKinds(note).game ? <StPill $tone="game">게임</StPill> : null}
                          {note.parts.length > 0 ? <span>{lessonPartsLabel(note)}</span> : null}
                          {minutes > 0 && note.parts.length > 1 ? <span>· 총 {formatDurationMin(minutes)}</span> : null}
                        </StLessonMeta>
                      </StLessonTitle>
                    </StLessonHead>

                    <StRaw>{note.summary}</StRaw>

                    {note.tips.length > 0 ? (
                      <StLessonTips>
                        {note.tips.map((tip) => (
                          <StTipGroup key={tip.topic}>
                            <StTipTopic>💡 {tip.topic}</StTipTopic>
                            <StTipPoints>
                              {tip.points.map((point) => (
                                <li key={point}>
                                  <TipText text={point} />
                                </li>
                              ))}
                            </StTipPoints>
                          </StTipGroup>
                        ))}
                      </StLessonTips>
                    ) : null}
                  </StLessonItem>
                );
              })}
            </StLessonList>
          )}
        </StCard>
      )}
    </ServiceLayout>
  );
}
