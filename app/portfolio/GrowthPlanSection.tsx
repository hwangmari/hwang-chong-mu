"use client";

// 다음 단계로 가려고 하는 일 — 잘하는 것 자랑이 아니라, 아직 비어 있는 곳과 그걸 메울 할 일을 적는다.
// 항목마다 [지금 상태(이 저장소에서 센 사실) → 할 일 → 끝났다고 볼 기준]을 짝짓는다. 끝낸 할 일은 done 을 true 로.
// 모양은 AiWorkflowSection 의 방법론 띠 규칙(bg 띠 하나 · 항목 사이 가는 선 · 글자 크기)을 따른다 (2026-11).
import styled from "styled-components";
import { displayFont } from "@/lib/fonts";
import { SectionTitle } from "./motion";

const PLAN_YEAR = 2026;

interface Todo {
  text: string;
  done: boolean;
}

interface Goal {
  area: string;
  /** 지금 상태 — 2026-11 이 저장소 기준 사실만 */
  now: string;
  todos: Todo[];
  /** 이게 되면 끝난 것 */
  doneWhen: string;
}

const GOALS: Goal[] = [
  {
    area: "글로 쓴 규칙을 기계가 막는 규칙으로",
    now: "레이아웃 규칙 12개는 문서로, 데이터 접근 규칙은 린트로 지킵니다. 테스트 도구와 올리기 전 자동 점검(CI)은 아직 없습니다.",
    todos: [
      { text: "핵심 흐름 3개(가계부 입력 · 요약 대시보드 · 대진표)에 자동 테스트 붙이기", done: false },
      { text: "올릴 때마다 린트 · 타입 점검 · 테스트가 도는 CI 만들기", done: false },
      { text: "문서 규칙 중 자동 검사로 옮길 수 있는 것을 린트 규칙으로 옮기기", done: false },
    ],
    doneWhen: "규칙을 어긴 코드는 사람이 보기 전에 CI에서 멈춘다",
  },
  {
    area: "성능을 운영 지표로",
    now: "화면을 고칠 때 1280 · 945 · 390px 수치는 재지만, 실제 사용자의 속도와 오류는 모으지 않습니다.",
    todos: [
      { text: "실사용 Web Vitals(LCP · INP · CLS)와 화면 오류 수집 붙이기", done: false },
      { text: "페이지별 번들 크기 예산을 정하고 넘으면 CI에서 경고하기", done: false },
      { text: "가장 느린 화면 하나를 골라 고치고 전후 수치 기록하기", done: false },
    ],
    doneWhen: "느린 쪽 사용자(p75 · p95) 수치를 주 단위로 보고 다음 개선을 고른다",
  },
  {
    area: "모듈 경계 설계",
    now: "요약 대시보드 파일 하나가 약 1,600줄입니다. 스타일은 styled-components가 기준인데 Tailwind를 쓰는 파일이 일부 남아 있습니다.",
    todos: [
      { text: "요약 대시보드를 조회 · 계산 · 화면 세 층으로 나누고 나눈 이유를 글로 남기기", done: false },
      { text: "남은 Tailwind 파일을 styled-components로 옮겨 스타일 방식을 하나로", done: false },
      { text: "UI Kit 부품을 Storybook으로 문서화하고 접근성 점검 붙이기", done: false },
    ],
    doneWhen: "새 서비스를 붙일 때 고칠 파일이 정해져 있고, 그 이유가 문서에 있다",
  },
  {
    area: "제품 안의 AI 기능",
    now: "AI 에이전트로 만드는 흐름은 자리 잡았습니다. 이 사이트 안에서 사용자가 직접 쓰는 LLM 기능은 아직 없습니다.",
    todos: [
      { text: "가계부에 '이번 달 어땠어?'를 묻는 스트리밍 응답 화면 만들기", done: false },
      { text: "응답 중 · 멈춤 · 실패 · 다시 시도를 하나의 상태 모델로 설계하기", done: false },
      { text: "긴 대화 목록이 버벅이지 않게 그리고 수치로 확인하기", done: false },
    ],
    doneWhen: "답이 끊기거나 실패해도 사용자가 다음에 할 일을 안다",
  },
  {
    area: "실시간 상태",
    now: "여러 사람이 함께 쓰는 화면(약속 잡기 · 대회 점수판)이 새로 고침해야 바뀝니다.",
    todos: [
      { text: "대회 점수판에 실시간 반영 붙이기", done: false },
      { text: "서버 답을 기다리지 않고 화면부터 바꾸는 낙관적 업데이트와 되돌리기 처리", done: false },
      { text: "두 사람이 동시에 고칠 때의 충돌 규칙을 정하고 문서로 남기기", done: false },
    ],
    doneWhen: "두 기기에서 동시에 고쳐도 기록이 사라지지 않는다",
  },
];

export default function GrowthPlanSection() {
  const total = GOALS.reduce((sum, goal) => sum + goal.todos.length, 0);
  const done = GOALS.reduce((sum, goal) => sum + goal.todos.filter((todo) => todo.done).length, 0);

  return (
    <StSection id="growth-plan" className={displayFont.variable}>
      <StInner>
        <SectionTitle title={`${PLAN_YEAR} 레벨업 할 일`} />
        <StIntro>
          화면을 만드는 사람에서 <b>제품의 구조와 기준을 정하는 사람</b>으로 가기 위해, 아직 비어 있는 곳과
          그걸 메울 할 일을 적어 둡니다. 끝낸 것은 여기서 체크합니다.
        </StIntro>

        <StPlan>
          {GOALS.map((goal, i) => {
            const count = goal.todos.filter((todo) => todo.done).length;
            return (
              <StGoal key={goal.area}>
                <StHead>
                  <h3>
                    <span aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                    {goal.area}
                  </h3>
                  <StCount>
                    {count} / {goal.todos.length}
                  </StCount>
                </StHead>
                <StBody>
                  <StLine>
                    <dt>지금</dt>
                    <dd>{goal.now}</dd>
                  </StLine>
                  <StTodos role="list">
                    {goal.todos.map((todo) => (
                      <StTodo key={todo.text} $done={todo.done}>
                        <span aria-hidden="true">{todo.done ? "✓" : ""}</span>
                        <p>
                          {todo.text}
                          <StSr>{todo.done ? " (완료)" : " (할 일)"}</StSr>
                        </p>
                      </StTodo>
                    ))}
                  </StTodos>
                  <StLine>
                    <dt>완료 기준</dt>
                    <dd>{goal.doneWhen}</dd>
                  </StLine>
                </StBody>
              </StGoal>
            );
          })}
          <StTotal>
            <dt>끝낸 할 일</dt>
            <dd>
              {done} / {total}
            </dd>
          </StTotal>
        </StPlan>
      </StInner>
    </StSection>
  );
}

const StSection = styled.section`
  background: ${({ theme }) => theme.colors.white};
  padding: clamp(2.5rem, 5vw, 4rem) 0;
  border-top: 1px solid ${({ theme }) => theme.semantic.border};
  scroll-margin-top: 4.5rem;
`;

const StInner = styled.div`
  max-width: ${({ theme }) => theme.layout.maxWidth};
  margin: 0 auto;
  padding: 0 1.5rem;

  @media ${({ theme }) => theme.media.mobile} {
    padding: 0 1.15rem;
  }
`;

const StIntro = styled.p`
  margin: -0.4rem 0 1rem;
  font-size: 0.88rem;
  line-height: 1.6;
  color: ${({ theme }) => theme.colors.gray600};
  word-break: keep-all;

  b {
    color: ${({ theme }) => theme.semantic.text};
    font-weight: 800;
  }
`;

/* 테두리 없이 bg 띠 하나로 묶고, 항목 사이만 가는 선으로 나눈다 (한 단계 한 보더 규칙) */
const StPlan = styled.div`
  padding: 1.25rem 1.35rem;
  border-radius: 1rem;
  background: ${({ theme }) => theme.semantic.bg};

  @media ${({ theme }) => theme.media.mobile} {
    padding: 1.1rem 1rem;
  }
`;

/* 항목 하나: 왼쪽에 영역 이름과 진행 수, 오른쪽에 지금 · 할 일 · 완료 기준 */
const StGoal = styled.section`
  display: grid;
  grid-template-columns: 17rem minmax(0, 1fr);
  column-gap: 1.5rem;
  padding: 1.1rem 0;
  border-top: 1px solid ${({ theme }) => theme.semantic.border};

  &:first-child {
    padding-top: 0;
    border-top: 0;
  }

  @media (max-width: 1023px) {
    grid-template-columns: 1fr;
    row-gap: 0.75rem;
  }
`;

const StHead = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  min-width: 0;

  h3 {
    margin: 0;
    display: flex;
    align-items: baseline;
    gap: 0.5rem;
    font-size: 1rem;
    font-weight: 800;
    line-height: 1.45;
    color: ${({ theme }) => theme.semantic.text};
    word-break: keep-all;

    span {
      flex-shrink: 0;
      font-size: 0.82rem;
      font-variant-numeric: tabular-nums;
      color: ${({ theme }) => theme.semantic.primary};
    }
  }
`;

const StCount = styled.span`
  padding-left: 1.6rem; /* 번호 칸만큼 들여 제목 글자와 같은 선에서 시작 */
  font-size: 0.82rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: ${({ theme }) => theme.semantic.subText};
`;

const StBody = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.7rem;
  min-width: 0;
`;

/* '지금' · '완료 기준' 줄 — 이름표 칸 너비를 고정해 본문이 같은 선에서 시작한다 */
const StLine = styled.dl`
  margin: 0;
  display: grid;
  grid-template-columns: 4.6rem minmax(0, 1fr);
  column-gap: 0.75rem;
  align-items: baseline;

  dt {
    font-size: 0.78rem;
    font-weight: 700;
    color: ${({ theme }) => theme.semantic.subText};
  }

  dd {
    margin: 0;
    font-size: 0.9rem;
    line-height: 1.65;
    color: ${({ theme }) => theme.colors.gray700};
    word-break: keep-all;
  }
`;

const StTodos = styled.ul`
  margin: 0;
  padding: 0 0 0 5.35rem; /* 이름표 칸(4.6rem) + 간격(0.75rem) — 위아래 본문과 같은 선 */
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;

  @media ${({ theme }) => theme.media.mobile} {
    padding-left: 0;
  }
`;

const StTodo = styled.li<{ $done: boolean }>`
  display: grid;
  grid-template-columns: 1.05rem minmax(0, 1fr);
  column-gap: 0.55rem;
  align-items: start;

  /* 체크 칸 — 고르는 것이 아니라 상태 표시라서 누를 수 없다 */
  span[aria-hidden] {
    margin-top: 0.22rem;
    width: 1.05rem;
    height: 1.05rem;
    border-radius: 0.3rem;
    border: 1.5px solid
      ${({ theme, $done }) => ($done ? theme.semantic.primary : theme.colors.gray300)};
    background: ${({ theme, $done }) => ($done ? theme.semantic.primary : theme.colors.white)};
    color: ${({ theme }) => theme.colors.white};
    font-size: 0.7rem;
    font-weight: 800;
    line-height: 0.85rem;
    text-align: center;
  }

  p {
    margin: 0;
    font-size: 0.95rem;
    font-weight: 700;
    line-height: 1.55;
    color: ${({ theme, $done }) => ($done ? theme.semantic.subText : theme.semantic.text)};
    text-decoration: ${({ $done }) => ($done ? "line-through" : "none")};
    word-break: keep-all;
  }
`;

/* 화면에는 안 보이고 읽어 주는 프로그램만 읽는 글 */
const StSr = styled.span`
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
`;

const StTotal = styled.dl`
  margin: 0;
  padding-top: 1.1rem;
  border-top: 1px solid ${({ theme }) => theme.semantic.border};
  display: flex;
  flex-direction: column-reverse;
  gap: 0.15rem;

  @media (min-width: 1024px) {
    padding-left: 18.5rem; /* 영역 이름 칸(17rem) + 칸 간격(1.5rem) */
  }

  dd {
    margin: 0;
    font-size: 1.35rem;
    font-weight: 800;
    font-variant-numeric: tabular-nums;
    color: ${({ theme }) => theme.semantic.text};
  }

  dt {
    font-size: 0.88rem;
    color: ${({ theme }) => theme.colors.gray600};
  }
`;
