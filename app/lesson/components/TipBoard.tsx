"use client";

import { useMemo } from "react";
import {
  StCard,
  StCardHead,
  StCardTitle,
  StEmpty,
} from "@/app/gift-log/page.styles";
import type { PublicNote } from "../types";
import { StTipDates, StTipGrid, StTipGroup, StTipPoints, StTipTopic } from "../page.styles";
import TipText from "./TipText";

export type TopicGroup = {
  topic: string;
  /** 이 주제가 나온 날짜들 (최근 먼저) */
  dates: string[];
  points: string[];
};

/** 여러 노트의 팁을 주제 이름으로 모은다. 최근에 배운 주제가 위로 온다. */
export function groupByTopic(notes: PublicNote[]): TopicGroup[] {
  const map = new Map<string, TopicGroup>();
  // notes 는 최근 날짜 먼저 들어온다
  for (const note of notes) {
    for (const tip of note.tips) {
      const key = tip.topic.trim();
      const group = map.get(key) ?? { topic: key, dates: [], points: [] };
      if (!group.dates.includes(note.date)) group.dates.push(note.date);
      for (const point of tip.points) {
        if (!group.points.includes(point)) group.points.push(point);
      }
      map.set(key, group);
    }
  }
  return [...map.values()];
}

export function shortDate(iso: string) {
  const [, m, d] = iso.split("-").map(Number);
  return `${m}/${d}`;
}

/** 팁 모아보기 — 넓은 화면에서는 주제를 2칸씩 놓는다 */
export default function TipBoard({ notes }: { notes: PublicNote[] }) {
  const groups = useMemo(() => groupByTopic(notes), [notes]);

  return (
    <StCard>
      <StCardHead>
        <StCardTitle>💡 팁 모아보기</StCardTitle>
      </StCardHead>

      {groups.length === 0 ? (
        <StEmpty>아직 모인 팁이 없어요.</StEmpty>
      ) : (
        <StTipGrid>
          {groups.map((group) => (
            <StTipGroup key={group.topic}>
              <StTipTopic>
                <span>{group.topic}</span>
                <StTipDates>{group.dates.map(shortDate).join(" · ")}</StTipDates>
              </StTipTopic>
              <StTipPoints>
                {group.points.map((point) => (
                  <li key={point}>
                    <TipText text={point} />
                  </li>
                ))}
              </StTipPoints>
            </StTipGroup>
          ))}
        </StTipGrid>
      )}
    </StCard>
  );
}
