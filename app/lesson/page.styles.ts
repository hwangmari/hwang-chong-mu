import styled, { css } from "styled-components";

/*
 * 카드·입력칸·칩·탭 같은 공통 조각은 경조사비 장부(app/gift-log/page.styles.ts)의 것을 그대로 쓴다.
 * 여기에는 레슨 노트에만 있는 조각(날짜별 노트, 팁 묶음, 넓은 화면 2칸)만 둔다.
 *
 * 테두리는 카드 한 겹만. 카드 안은 배경 띠(semantic.bg)와 가로 실선으로만 나눈다.
 * 글자 사다리: 카드 제목 1rem/800 · 날짜 0.95rem/800
 *            · 메타 0.78rem/700 · 요약본·팁 0.86rem/1.6 · 팁 주제 0.9rem/800
 */

const numeric = css`
  font-variant-numeric: tabular-nums;
`;

/* === 날짜별 노트 === */

export const StLessonList = styled.ol`
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
`;

export const StLessonItem = styled.li`
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  padding: 1rem 0;

  & + & {
    border-top: 1px solid ${({ theme }) => theme.semantic.border};
  }

  &:first-child {
    padding-top: 0.25rem;
  }

  &:last-child {
    padding-bottom: 0;
  }
`;

export const StLessonHead = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.5rem;
`;

export const StLessonTitle = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  min-width: 0;
`;

export const StLessonDate = styled.time`
  ${numeric};
  font-size: 0.95rem;
  font-weight: 800;
  color: ${({ theme }) => theme.semantic.text};
`;

export const StLessonMeta = styled.span`
  ${numeric};
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.35rem;
  font-size: 0.78rem;
  font-weight: 700;
  color: ${({ theme }) => theme.semantic.subText};
`;

/* 게임한 날: 노랑 바탕 — 글자는 본문색이라 밝은/어두운 화면 모두 읽힌다 */
export const StPill = styled.span<{ $tone: "game" }>`
  display: inline-flex;
  align-items: center;
  padding: 0.1rem 0.45rem;
  border-radius: 999px;
  font-size: 0.72rem;
  font-weight: 800;
  color: ${({ theme }) => theme.semantic.text};
  background: ${({ theme }) => theme.semantic.warningBg};
`;

/* 요약본 — 배경 띠 한 겹 (카드 안이라 테두리 없음) */
export const StSummary = styled.p`
  margin: 0;
  padding: 0.7rem 0.85rem;
  border-radius: 0.7rem;
  background: ${({ theme }) => theme.semantic.bg};
  font-size: 0.86rem;
  line-height: 1.6;
  color: ${({ theme }) => theme.semantic.text};
  white-space: pre-wrap;
  word-break: keep-all;
  overflow-wrap: anywhere;
`;

/* === 팁 === */

export const StTipGroup = styled.section`
  display: flex;
  flex-direction: column;
  gap: 0.35rem;

  & + & {
    margin-top: 0.9rem;
    padding-top: 0.9rem;
    border-top: 1px solid ${({ theme }) => theme.semantic.border};
  }
`;

export const StTipTopic = styled.h3`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.5rem;
  margin: 0;
  font-size: 0.9rem;
  font-weight: 800;
  color: ${({ theme }) => theme.semantic.text};
`;

export const StTipDates = styled.span`
  ${numeric};
  flex-shrink: 0;
  font-size: 0.75rem;
  font-weight: 700;
  color: ${({ theme }) => theme.semantic.subText};
`;

export const StTipPoints = styled.ul`
  margin: 0;
  padding-left: 1.1rem;
  display: flex;
  flex-direction: column;
  gap: 0.2rem;

  li {
    font-size: 0.86rem;
    line-height: 1.6;
    color: ${({ theme }) => theme.semantic.text};
  }

  li::marker {
    color: ${({ theme }) => theme.semantic.primary};
  }

  b {
    font-weight: 800;
  }
`;

/* 일지 안의 팁 — 바깥 실선 대신 위쪽 여백만 */
export const StLessonTips = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  padding-left: 0.1rem;

  ${StTipGroup} + ${StTipGroup} {
    margin-top: 0;
    padding-top: 0;
    border-top: 0;
  }
`;

/* === 넓은 화면(1024px~)에서만 2칸 === */

/* 노트 한 건: 왼쪽 요약본 | 오른쪽 팁 — 둘 다 위끝에서 시작한다 */
export const StNoteBody = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.6rem;

  @media ${({ theme }) => theme.media.desktop} {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 1.5rem;
    align-items: start;
  }
`;

/* 팁 모아보기: 주제를 2칸씩. 첫 줄 두 칸만 위 실선이 없다 */
export const StTipGrid = styled.div`
  @media ${({ theme }) => theme.media.desktop} {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    column-gap: 2rem;

    ${StTipGroup}, ${StTipGroup} + ${StTipGroup} {
      margin-top: 0;
      padding: 0.9rem 0;
      border-top: 1px solid ${({ theme }) => theme.semantic.border};
    }

    ${StTipGroup}:nth-child(-n + 2) {
      padding-top: 0;
      border-top: 0;
    }
  }
`;
