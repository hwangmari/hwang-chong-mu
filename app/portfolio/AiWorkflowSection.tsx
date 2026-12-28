"use client";

// AI 에이전트와 일하는 방식 — 실제로 해 온 일만 근거로 적는다.
// 위: 방법론 (맡기기 전 → 규칙 만들기 → 확인하고 고치기). 원칙마다 스스로 묻는 질문과 실제 사례를 짝짓는다.
//     짜임은 NAVER D2 "AI 스킬 만들기 10계명"의 세 단계를 따랐고, 근거가 있는 원칙만 골랐다 (2026-11).
// 아래: 방법론과 겹치지 않는 설계 사례 카드. 모양은 SkillsSection의 강점 카드 규칙(윗선 색·글자 크기)을 따른다.
import styled from "styled-components";
import { displayFont } from "@/lib/fonts";
import { Reveal, SectionTitle } from "./motion";

interface Principle {
  title: string;
  /** 이 원칙을 지켰는지 스스로 묻는 질문 */
  ask: string;
  /** 이 저장소·팀에서 실제로 한 일 */
  proof: string;
}

interface Phase {
  name: string;
  principles: Principle[];
}

// 숫자는 이 저장소 기준 (2026-11, git log·CLAUDE.md·메모리 노트에서 센 값)
const METHOD_PHASES: Phase[] = [
  {
    name: "맡기기 전",
    principles: [
      {
        title: "반복해서 말한 것만 규칙으로 만든다",
        ask: "같은 설명을 몇 번 했나?",
        proof:
          "'정렬 맞춰줘', '박스 라인이 너무 많아'처럼 화면을 볼 때마다 되풀이한 요청을 모아 레이아웃 규칙 12개로 옮겼습니다. 규칙 12개 중 9개 옆에는 그 요청 문구를 그대로 적어 두었습니다.",
      },
      {
        title: "이미 있는 것 위에 쌓는다",
        ask: "같은 일을 하는 규칙·코드가 이미 있나?",
        proof:
          "팀 공용 규칙 위에 저장소 규칙만 얹은 두 단계로 둡니다. 코드도 새로 만들기 전에 먼저 찾게 해서, 서비스 15곳이 뼈대 컴포넌트 하나(ServiceLayout)를 함께 씁니다.",
      },
    ],
  },
  {
    name: "규칙 만들기",
    principles: [
      {
        title: "항상 읽을 것과 필요할 때 읽을 것을 나눈다",
        ask: "이 내용이 매 대화에 필요한가?",
        proof:
          "규칙 문서와 메모리 색인(노트마다 한 줄)만 매 대화에 읽히고, 노트 14개의 본문은 관련된 일을 할 때만 읽힙니다.",
      },
      {
        title: "정답이 하나면 스크립트, 판단이 필요하면 지침",
        ask: "말로 부탁할 일인가, 강제할 일인가?",
        proof:
          "가계부·운동 기록은 스크립트 2개가 저장하고 에이전트는 명령만 만듭니다. 화면 코드가 데이터를 직접 부르면 린트 규칙이, 변경이 300줄·파일 15개를 넘으면 훅이 경고합니다.",
      },
      {
        title: "금지 대신 이유를 적는다",
        ask: "건너뛰면 무엇이 깨지는지 적었나?",
        proof:
          "메모리 노트 14개 중 12개에 '왜'와 '어떻게 적용'을 따로 적었습니다. '자동 QA는 저장을 막고 돌린다'에는 실제 표에 시험 기록 18건이 들어간 사고를 이유로 남겼습니다.",
      },
    ],
  },
  {
    name: "확인하고 고치기",
    principles: [
      {
        title: "만든 대화와 검사하는 대화를 나눈다",
        ask: "맥락을 모르는 쪽이 봐도 통과하나?",
        proof:
          "구현한 대화가 스스로 승인하지 않습니다. 완료 기준만 받은 리뷰 에이전트가 따로 검토합니다. 이 섹션도 그 검토에서 과장된 문장 네 곳을 지적받아 고쳤습니다.",
      },
      {
        title: "실수는 다시 겪지 않게 적어 둔다",
        ask: "다음 대화가 같은 곳에서 헤매지 않나?",
        proof:
          "상황: 대회 명단을 코드에서 고쳐도 화면이 그대로. 원인: 저장된 사본이 코드 데이터를 덮어씀. 해결: 화면 편집으로 고치도록 노트에 남겨, 다음 요청부터 바로 그 길로 갑니다.",
      },
      {
        title: "감 대신 숫자로 확인한다",
        ask: "잴 수 있는 기준이 있나?",
        proof:
          "화면을 고치면 1280·945·390px에서 자동으로 잰 전후 수치를 함께 보고합니다. 이 포트폴리오를 손볼 때는 작은 글자 비율이 47%에서 18%로 줄었습니다.",
      },
    ],
  },
];

const METHOD_FACTS: { value: string; label: string }[] = [
  { value: "285 / 327", label: "2026-04 이후 커밋 중 AI와 함께 쓴 커밋" },
  { value: "277", label: "확인 방법까지 적은 커밋" },
  { value: "14", label: "대화가 끝나도 이어지는 메모리 노트" },
];

interface Practice {
  icon: string;
  title: string;
  lead: string;
  proofs: string[];
  tone: "blue" | "indigo" | "rose" | "teal";
}

const PRACTICES: Practice[] = [
  {
    icon: "🧩",
    title: "디자인과 코드를 한 기준으로",
    lead: "디자인 스펙과 코드가 어긋나는 지점을 사람이 눈으로 찾지 않도록, 공통 컴포넌트와 AI 대조를 함께 씁니다.",
    proofs: [
      "Figma MCP로 디자인 스펙을 코드와 대조하는 AI 협업 방식 도입 (한화생명 보장분석)",
      "29CM 공통 UI 패키지 'ruler' 설계 및 배포 프로세스 정립",
      "이 사이트의 UI Kit 패키지와 ServiceLayout — 페이지 폭만 고르면 정렬·안내가 자동으로 맞춰짐",
    ],
    tone: "blue",
  },
  {
    icon: "🧭",
    title: "지능형 기능을 담는 화면 구조",
    lead: "요약·추천처럼 여러 출처를 모으는 화면은 조각마다 상태를 따로 두어, 하나가 늦거나 실패해도 전체가 멈추지 않게 설계합니다.",
    proofs: [
      "개인화 요약 대시보드 — 위젯마다 로딩·완료·비어 있음·오류 상태를 공통 훅으로 독립 관리",
      "데이터 조회를 한 계층(services)으로 모으고, 화면 코드의 직접 접근은 린트 규칙으로 경고",
      "OCR·자연어 입력과 수기 입력을 같은 형식으로 정규화 (가계부) · AI 상담 챗봇 UI 구현 (한화생명 다이렉트)",
    ],
    tone: "rose",
  },
];

export default function AiWorkflowSection() {
  return (
    <StSection id="ai-workflow" className={displayFont.variable}>
      <StInner>
        <SectionTitle title="AI 에이전트와 일하는 방식" />
        <StIntro>
          AI 코딩 에이전트에게 <b>규칙·도구·권한 경계</b>를 설계해 주고, 사람은 방향과 검토에
          집중하는 개발 흐름을 만들어 왔습니다.
        </StIntro>

        <StMethod>
          {METHOD_PHASES.map((phase, i) => (
            <StPhase key={phase.name}>
              <h3>
                <span aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                {phase.name}
              </h3>
              <ul role="list">
                {phase.principles.map((pr) => (
                  <li key={pr.title}>
                    <div>
                      <strong>{pr.title}</strong>
                      <em>{pr.ask}</em>
                    </div>
                    <p>{pr.proof}</p>
                  </li>
                ))}
              </ul>
            </StPhase>
          ))}
          <StFacts>
            {METHOD_FACTS.map((f) => (
              <div key={f.label}>
                <dt>{f.label}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
          </StFacts>
        </StMethod>

        <StSubTitle>이 방식으로 만든 것</StSubTitle>
        <StGrid>
          {PRACTICES.map((p) => (
            <Reveal key={p.title}>
              <StCard $tone={p.tone}>
                <span className="icon" aria-hidden="true">
                  {p.icon}
                </span>
                <strong>{p.title}</strong>
                <p>{p.lead}</p>
                <ul>
                  {p.proofs.map((proof) => (
                    <li key={proof}>{proof}</li>
                  ))}
                </ul>
              </StCard>
            </Reveal>
          ))}
        </StGrid>
      </StInner>
    </StSection>
  );
}

const StSection = styled.section`
  background: ${({ theme }) => theme.colors.white};
  padding: clamp(2.5rem, 5vw, 4rem) 0; /* 섹션 사이 숨 쉴 여백 (2026-11 가독성) */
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

const StSubTitle = styled.h3`
  margin: 1.75rem 0 0.75rem;
  font-size: 1rem;
  font-weight: 800;
  color: ${({ theme }) => theme.semantic.text};
`;

/* 방법론은 테두리 없이 bg 띠 하나로 묶고, 단계 사이만 가는 선으로 나눈다 (한 단계 한 보더 규칙) */
const StMethod = styled.div`
  padding: 1.25rem 1.35rem;
  border-radius: 1rem;
  background: ${({ theme }) => theme.semantic.bg};

  @media ${({ theme }) => theme.media.mobile} {
    padding: 1.1rem 1rem;
  }
`;

/* 단계 하나: 왼쪽에 단계 이름, 오른쪽에 원칙 줄. 원칙 줄은 [원칙·질문 | 실제 사례] 두 칸으로 맞춘다 */
const StPhase = styled.section`
  display: grid;
  grid-template-columns: 8.5rem minmax(0, 1fr);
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

  h3 {
    margin: 0;
    display: flex;
    align-items: baseline;
    gap: 0.5rem;
    font-size: 1rem;
    font-weight: 800;
    color: ${({ theme }) => theme.semantic.text};

    span {
      font-size: 0.82rem;
      font-variant-numeric: tabular-nums;
      color: ${({ theme }) => theme.semantic.primary};
    }
  }

  ul {
    margin: 0;
    padding: 0;
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  li {
    display: grid;
    grid-template-columns: 17rem minmax(0, 1fr);
    column-gap: 1.5rem;
    min-width: 0;

    @media ${({ theme }) => theme.media.mobile} {
      grid-template-columns: 1fr;
      row-gap: 0.35rem;
    }
  }

  li > div {
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    min-width: 0;
  }

  strong {
    font-size: 0.95rem;
    font-weight: 800;
    line-height: 1.45;
    color: ${({ theme }) => theme.semantic.text};
    word-break: keep-all;
  }

  em {
    font-style: normal;
    font-size: 0.88rem;
    line-height: 1.5;
    color: ${({ theme }) => theme.semantic.subText};
    word-break: keep-all;
  }

  p {
    margin: 0;
    font-size: 0.9rem;
    line-height: 1.65;
    color: ${({ theme }) => theme.colors.gray700};
    word-break: keep-all;
  }
`;

const StFacts = styled.dl`
  margin: 0;
  padding-top: 1.1rem;
  border-top: 1px solid ${({ theme }) => theme.semantic.border};
  display: grid;
  /* 위 원칙 줄과 같은 칸: 첫 숫자는 원칙 제목 선, 둘째 숫자는 사례 선에서 시작한다 */
  grid-template-columns: 17rem minmax(0, 1fr) minmax(0, 1fr);
  gap: 1rem 1.5rem;

  @media (min-width: 1024px) {
    padding-left: 10rem; /* 단계 이름 칸(8.5rem) + 칸 간격(1.5rem) */
  }

  @media ${({ theme }) => theme.media.mobile} {
    grid-template-columns: 1fr;
    gap: 0.6rem;
  }

  div {
    display: flex;
    flex-direction: column-reverse;
    gap: 0.15rem;
    min-width: 0;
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
    line-height: 1.5;
    color: ${({ theme }) => theme.colors.gray600};
    word-break: keep-all;
  }
`;

const StGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.7rem;

  & > * {
    height: 100%;
  }

  @media ${({ theme }) => theme.media.mobile} {
    grid-template-columns: 1fr;
  }
`;

const StCard = styled.div<{ $tone: Practice["tone"] }>`
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  height: 100%;
  padding: 0.95rem 1rem 1rem;
  border-radius: 1rem;
  border: 1px solid ${({ theme }) => theme.semantic.border};
  border-top: 3px solid
    ${({ theme, $tone }) =>
      $tone === "blue"
        ? theme.colors.blue500
        : $tone === "indigo"
          ? theme.colors.indigo500
          : $tone === "rose"
            ? theme.colors.rose500
            : theme.colors.teal500};
  background: ${({ theme }) => theme.colors.white};

  .icon {
    font-size: 1.3rem;
    line-height: 1;
  }

  strong {
    font-size: 1rem;
    font-weight: 800;
    color: ${({ theme }) => theme.semantic.text};
    word-break: keep-all;
  }

  p {
    margin: 0;
    font-size: 0.9rem;
    line-height: 1.65;
    color: ${({ theme }) => theme.colors.gray600};
    word-break: keep-all;
  }

  ul {
    margin: 0.35rem 0 0;
    padding: 0.6rem 0 0;
    list-style: none;
    border-top: 1px solid ${({ theme }) => theme.colors.gray100};
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
  }

  li {
    position: relative;
    padding-left: 0.8rem;
    font-size: 0.88rem;
    line-height: 1.55;
    color: ${({ theme }) => theme.colors.gray700};
    word-break: keep-all;

    &::before {
      content: "";
      position: absolute;
      left: 0;
      top: 0.62em;
      width: 0.3rem;
      height: 0.3rem;
      border-radius: 50%;
      background: ${({ theme }) => theme.colors.gray400};
    }
  }
`;
