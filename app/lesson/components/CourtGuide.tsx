"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import styled from "styled-components";
import { StCard, StCardHead, StCardTitle } from "@/app/gift-log/page.styles";
import type { PublicNote } from "../types";
import { groupByTopic, shortDate } from "./TipBoard";
import TipText from "./TipText";

/*
 * 코트 그림 탭 — 위에서 본 코트에 라인 이름, 짧은 공/깊은 공 구역, 애드 코트 크로스 방향을 그린다.
 * 크기는 실제 비율(복식 10.97m × 23.77m, 1m = 20px). 코트 색·흰 줄·공 노랑은 테니스 코트 고유 색이라
 * 밝은/어두운 화면 모두 그대로 쓴다(글자는 초록·파랑 바탕 위 흰색).
 */

const OUTER = "#3d7f55";
const COURT = "#215fa8";
const BALL = "#e4f53a";
const BAD = "#ff6b5a";
const DARK = "#0f1b2a";

/** 코트 바탕 + 라인 (두 그림 공통). sides 가 있으면 내 쪽 애드/듀스 이름을 적는다 */
function CourtBase({ sides = true }: { sides?: boolean }) {
  return (
    <>
      <rect x="0" y="0" width="560" height="560" rx="18" fill={OUTER} />
      <rect x="110" y="40" width="219.4" height="475.4" fill={COURT} />
      <g stroke="#ffffff" strokeWidth="2.4" fill="none">
        <rect x="110" y="40" width="219.4" height="475.4" />
        <line x1="137.4" y1="40" x2="137.4" y2="515.4" />
        <line x1="302" y1="40" x2="302" y2="515.4" />
        <line x1="137.4" y1="149.7" x2="302" y2="149.7" />
        <line x1="137.4" y1="405.7" x2="302" y2="405.7" />
        <line x1="219.7" y1="149.7" x2="219.7" y2="405.7" />
        <line x1="219.7" y1="40" x2="219.7" y2="48" />
        <line x1="219.7" y1="507.4" x2="219.7" y2="515.4" />
      </g>
      <line
        x1="96"
        y1="277.7"
        x2="343"
        y2="277.7"
        stroke="#0b1622"
        strokeWidth="5"
      />
      {sides ? (
        <g
          fontSize="12"
          fontWeight="700"
          fill="#ffffff"
          opacity="0.9"
          textAnchor="middle"
        >
          <text x="178" y="455">
            애드 코트
          </text>
          <text x="261" y="455">
            듀스 코트
          </text>
        </g>
      ) : null}
    </>
  );
}

/**
 * 재생 단추를 누르면 path 를 따라 한 번 움직이고 끝 자리에 멈춘다(반복 없음).
 * 누르기 전에는 보이지 않는다. children 은 (0,0) 기준으로 그린다.
 */
function Mover({
  path,
  delay = 0,
  dur = 1.1,
  wait = 0,
  children,
}: {
  path: string;
  delay?: number;
  dur?: number;
  /** 0~1: 처음 이만큼(dur 비율)은 출발 자리에 보인 채로 서 있다가 움직인다 */
  wait?: number;
  children: ReactNode;
}) {
  return (
    <g opacity="0">
      {children}
      <animateMotion
        path={path}
        begin="indefinite"
        dur={`${dur}s`}
        fill="freeze"
        calcMode="spline"
        keyPoints={wait ? "0;0;1" : "0;1"}
        keyTimes={wait ? `0;${wait};1` : "0;1"}
        keySplines={wait ? "0 0 1 1;0.3 0.1 0.35 1" : "0.3 0.1 0.35 1"}
        data-delay={delay}
      />
      <set
        attributeName="opacity"
        to="1"
        begin="indefinite"
        fill="freeze"
        data-delay={delay}
      />
    </g>
  );
}

const Ball = () => <circle r="7" fill={BALL} stroke={DARK} strokeWidth="1.5" />;

const Me = () => (
  <>
    <circle r="12" fill="#ffffff" stroke={DARK} strokeWidth="1.5" />
    <text y="4" textAnchor="middle" fontSize="11" fontWeight="800" fill={DARK}>
      나
    </text>
  </>
);

/**
 * 공이 떨어진 순간 나타나는 판정 표시. good: 초록 ○ + 잘한 점, 아니면 빨강 ✕ + 아쉬운 점.
 * at 은 나타나는 시각(초). 글자 위치는 표시 오른쪽, 오른쪽 끝에 가까우면 왼쪽.
 */
function Mark({
  x,
  y,
  at,
  good,
  text,
}: {
  x: number;
  y: number;
  at: number;
  good: boolean;
  text: string;
}) {
  const left = x > 330;
  const w = text.length * 12.5 + 16;
  const bx = left ? x - 20 - w : x + 20;
  return (
    <g opacity="0">
      <circle
        cx={x}
        cy={y}
        r="14"
        fill={good ? "#2fbf71" : BAD}
        stroke="#ffffff"
        strokeWidth="2"
      />
      {good ? (
        <circle
          cx={x}
          cy={y}
          r="6"
          fill="none"
          stroke="#ffffff"
          strokeWidth="2.6"
        />
      ) : (
        <path
          d={`M${x - 5} ${y - 5} L ${x + 5} ${y + 5} M${x + 5} ${y - 5} L ${x - 5} ${y + 5}`}
          stroke="#ffffff"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      )}
      <rect
        x={bx}
        y={y - 12}
        width={w}
        height="24"
        rx="12"
        fill={DARK}
        opacity="0.85"
      />
      <text
        x={bx + w / 2}
        y={y + 4.5}
        textAnchor="middle"
        fontSize="12.5"
        fontWeight="800"
        fill={good ? "#7ef0a8" : "#ffb0a6"}
      >
        {text}
      </text>
      <set
        attributeName="opacity"
        to="1"
        begin="indefinite"
        fill="freeze"
        data-delay={at}
      />
    </g>
  );
}

/** run 이 바뀌면(새로 그려진 뒤) 그림 안 움직임을 시작한다. 움직임 줄이기 설정이면 바로 마지막 모습 */
function usePlay(ref: React.RefObject<HTMLElement | null>, run: number) {
  useEffect(() => {
    if (run === 0) return;
    const svg = ref.current?.querySelector("svg");
    if (!svg) return;
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    svg.querySelectorAll<SVGAnimationElement>("[data-delay]").forEach((a) => {
      a.beginElementAt(reduce ? 0 : Number(a.dataset.delay ?? 0));
    });
    if (reduce) svg.setCurrentTime(svg.getCurrentTime() + 60);
  }, [ref, run]);
}

/** 그림 + 설명 한 줄 + 재생 단추 */
function PlayFigure({
  sticky,
  caption,
  children,
}: {
  sticky?: boolean;
  caption: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  // 누를 때마다 그림을 새로 그려(key) 공이 처음 자리부터 다시 날아가게 한다
  const [run, setRun] = useState(0);
  usePlay(ref, run);

  return (
    <StFigure ref={ref} $sticky={sticky}>
      <div key={run}>{children}</div>
      <StFigFoot>
        <figcaption>{caption}</figcaption>
        <StPlay type="button" onClick={() => setRun((n) => n + 1)}>
          {run > 0 ? "↻ 다시 보기" : "▶ 재생"}
        </StPlay>
      </StFigFoot>
    </StFigure>
  );
}

/** 라인 이름 + 지금 떨어지는 곳 / 목표 구역 */
function LinesFigure() {
  return (
    <svg
      viewBox="0 0 560 560"
      role="img"
      aria-label="위에서 본 테니스 코트. 맨 끝 줄이 베이스라인, 네트에서 6.4미터 떨어진 가로줄이 서비스 라인이다. 짧은 공은 서비스 라인 근처에, 깊은 공은 베이스라인 앞 1~3미터에 떨어진다."
    >
      <CourtBase />
      <rect
        x="137.4"
        y="128"
        width="164.6"
        height="48"
        fill={BAD}
        opacity="0.78"
      />
      <rect
        x="137.4"
        y="58"
        width="164.6"
        height="52"
        fill={BALL}
        opacity="0.85"
      />
      <g fontSize="13" fontWeight="800" fill={DARK}>
        <text x="148" y="157">
          짧은 공
        </text>
        <text x="148" y="89">
          목표: 여기까지
        </text>
      </g>
      <path
        d="M219.7 498 Q 262 320 268 152"
        fill="none"
        stroke={BALL}
        strokeWidth="2.4"
        strokeDasharray="6 5"
      />
      <circle
        cx="268"
        cy="152"
        r="5"
        fill="none"
        stroke={DARK}
        strokeWidth="1.5"
      />
      <path
        d="M219.7 498 Q 280 300 276 84"
        fill="none"
        stroke={BALL}
        strokeWidth="3.2"
      />
      <circle
        cx="276"
        cy="84"
        r="6"
        fill={BALL}
        stroke={DARK}
        strokeWidth="1.5"
      />
      <circle cx="219.7" cy="498" r="10" fill="#ffffff" />
      <text
        x="219.7"
        y="502"
        textAnchor="middle"
        fontSize="11"
        fontWeight="800"
        fill={DARK}
      >
        나
      </text>
      <g fontSize="13" fontWeight="700" fill="#ffffff" stroke="none">
        <line x1="329.4" y1="40" x2="352" y2="40" stroke="#ffffff" />
        <text x="358" y="44">
          베이스라인 (코트 끝줄)
        </text>
        <line x1="302" y1="149.7" x2="352" y2="149.7" stroke="#ffffff" />
        <text x="358" y="154">
          서비스 라인
        </text>
        <line x1="343" y1="277.7" x2="352" y2="277.7" stroke="#ffffff" />
        <text x="358" y="282">
          네트
        </text>
        <line x1="219.7" y1="330" x2="352" y2="330" stroke="#ffffff" />
        <text x="358" y="334">
          센터 서비스 라인
        </text>
        <line x1="302" y1="460" x2="352" y2="460" stroke="#ffffff" />
        <text x="358" y="458">
          단식 사이드라인
        </text>
        <text x="358" y="475" fontWeight="500" opacity="0.85">
          (복식은 바깥 줄까지)
        </text>
        <line x1="219.7" y1="515.4" x2="219.7" y2="534" stroke="#ffffff" />
        <text x="219.7" y="550" textAnchor="middle">
          센터 마크 · 치고 돌아올 자리
        </text>
      </g>
      <g fontSize="12" fontWeight="700" fill="#ffffff" opacity="0.9">
        <text x="24" y="160">
          상대 쪽
        </text>
        <text x="24" y="400">
          내 쪽
        </text>
      </g>
      <Mover path="M219.7 498 Q 262 320 268 152" dur={1.1}>
        <Ball />
      </Mover>
      <Mover path="M219.7 498 Q 280 300 276 84" delay={1.5} dur={1.3}>
        <Ball />
      </Mover>
      <Mark x={268} y={152} at={1.1} good={false} text="짧음" />
      <Mark x={276} y={84} at={2.8} good text="깊게" />
    </svg>
  );
}

/** 복식 애드 코트: 스트레이트는 전위, 크로스는 후위 */
function CrossFigure() {
  return (
    <svg
      viewBox="0 0 560 560"
      role="img"
      aria-label="복식 애드 코트에서 친 공. 똑바로 치면 상대 전위 쪽으로 가서 발리를 맞고, 대각선 크로스로 치면 상대 후위 쪽 깊은 곳으로 간다."
    >
      <CourtBase sides={false} />
      <circle cx="160" cy="232" r="13" fill={BAD} />
      <circle cx="280" cy="30" r="13" fill="#ffffff" />
      <circle cx="165" cy="525" r="14" fill="#ffffff" />
      <g fontSize="11" fontWeight="800" fill={DARK} textAnchor="middle">
        <text x="160" y="236">
          전위
        </text>
        <text x="280" y="34">
          후위
        </text>
        <text x="165" y="529">
          나
        </text>
      </g>
      <line
        x1="165"
        y1="508"
        x2="162"
        y2="252"
        stroke={BAD}
        strokeWidth="3.2"
        strokeDasharray="8 6"
      />
      <polygon points="155,258 162,244 169,258" fill={BAD} />
      <path
        d="M170 508 Q 215 300 276 72"
        fill="none"
        stroke={BALL}
        strokeWidth="3.6"
      />
      <polygon points="268,76 280,62 284,80" fill={BALL} />
      <g fontSize="13" fontWeight="800" fill="#ffffff">
        <text x="352" y="236">
          스트레이트 →
        </text>
        <text x="352" y="254" fontWeight="500">
          전위 발리에 걸림
        </text>
        <text x="352" y="96" fill={BALL}>
          크로스 →
        </text>
        <text x="352" y="114" fontWeight="500">
          후위 쪽 깊은 곳
        </text>
        <text x="352" y="132" fontWeight="500">
          대각선이라 거리도 길다
        </text>
        <text x="188" y="545" fontWeight="700">
          ← 애드 코트에 선 나
        </text>
      </g>
      <Mover path="M165 508 L 162 252" dur={0.9}>
        <Ball />
      </Mover>
      <Mover path="M170 508 Q 215 300 276 72" delay={1.4} dur={1.3}>
        <Ball />
      </Mover>
      <Mark x={162} y={232} at={0.9} good={false} text="전위에 걸림" />
      <Mark x={276} y={72} at={2.7} good text="크로스 깊게" />
    </svg>
  );
}

/** 공 코스 네 갈래 — 듀스 코트에서 칠 때 */
const COURSES = [
  {
    name: "크로스",
    color: BALL,
    to: [165, 78],
    d: "M272 506 Q 215 300 165 78",
    label: [24, 82],
  },
  {
    name: "센터",
    color: "#8fdcff",
    to: [220, 84],
    d: "M272 506 Q 245 300 220 84",
    label: [196, 26],
  },
  {
    name: "스트레이트",
    color: BAD,
    to: [287, 78],
    d: "M276 506 Q 292 300 287 78",
    label: [352, 82],
  },
  {
    name: "앵글",
    color: "#ffb347",
    to: [146, 196],
    d: "M268 506 Q 205 330 146 196",
    label: [24, 200],
  },
] as const;

/** 공 코스 정리: 듀스 코트에서 크로스·센터·스트레이트·앵글 */
function CourseFigure() {
  return (
    <svg
      viewBox="0 0 560 560"
      role="img"
      aria-label="듀스 코트에서 친 공의 네 가지 코스. 크로스는 대각선 깊게, 센터는 가운데, 스트레이트는 옆줄 따라 똑바로, 앵글은 서비스 라인 앞 옆줄 쪽으로 짧고 날카롭게 간다."
    >
      <CourtBase sides={false} />
      {COURSES.map((c) => (
        <g key={c.name}>
          <path d={c.d} fill="none" stroke={c.color} strokeWidth="3.4" />
          <circle
            cx={c.to[0]}
            cy={c.to[1]}
            r="6.5"
            fill={c.color}
            stroke={DARK}
            strokeWidth="1.5"
          />
          <text
            x={c.label[0]}
            y={c.label[1]}
            fontSize="16"
            fontWeight="800"
            fill={c.color}
          >
            {c.name}
          </text>
        </g>
      ))}
      <circle cx="272" cy="525" r="14" fill="#ffffff" />
      <text
        x="272"
        y="529"
        textAnchor="middle"
        fontSize="11"
        fontWeight="800"
        fill={DARK}
      >
        나
      </text>
      <g fontSize="13" fontWeight="700" fill="#ffffff">
        <text x="352" y="102" fontWeight="500">
          옆줄 따라 똑바로
        </text>
        <text x="24" y="102" fontWeight="500">
          대각선 깊게
        </text>
        <text x="24" y="220" fontWeight="500">
          짧고 날카롭게
        </text>
        <text x="300" y="545">
          듀스 코트에서 칠 때
        </text>
      </g>
      {COURSES.map((c, i) => (
        <Mover key={c.name} path={c.d} delay={i * 1.3} dur={1.1}>
          <Ball />
        </Mover>
      ))}
    </svg>
  );
}

const COURSE_ROWS = [
  [
    "크로스",
    "대각선으로 깊게, 상대 후위 쪽",
    "랠리의 기본. 네트가 낮은 가운데를 넘고 거리도 길어서 가장 안전해요",
  ],
  [
    "센터",
    "두 사람 사이 가운데",
    "누가 받을지 헷갈리게 하고, 상대에게 각을 덜 줘요",
  ],
  [
    "스트레이트",
    "옆줄 따라 똑바로",
    "상대 전위가 가운데로 비켰을 때 빈 옆줄 찌르기. 전위가 앞에 있으면 위험",
  ],
  [
    "앵글",
    "서비스 라인 앞, 옆줄 쪽으로 짧게",
    "상대를 코트 밖으로 끌어내요. 공이 앞에서 맞아야 각이 나와요",
  ],
] as const;

/**
 * 팁 지도: 팁 주제를 코트 위 자리에 번호로 찍는다. topics 는 노트의 팁 주제 이름과 똑같아야 묶인다.
 * 노트에 그 주제가 없으면 번호도 목록도 그리지 않는다. 자리가 없는 팁(장비·다음 목표)은 팁 모아보기에만 있다.
 */
const TIP_SPOTS = [
  {
    n: 1,
    x: 219.7,
    y: 84,
    title: "상대 코트 깊은 곳",
    topics: ["실제 코트 거리감"],
  },
  { n: 2, x: 175, y: 300, title: "네트 앞 (전위)", topics: ["복식 전위"] },
  {
    n: 3,
    x: 262,
    y: 382,
    title: "짧은 공 → 앞으로",
    topics: ["어프로치 래깅"],
  },
  { n: 4, x: 219.7, y: 455, title: "랠리할 때", topics: ["스트로크 랠리"] },
  {
    n: 5,
    x: 292,
    y: 498,
    title: "포핸드 쪽 베이스라인",
    topics: [
      "베이스라인 빠른 공 받기",
      "포핸드 파워 (체중 이동)",
      "손목 스냅 (낚아채기)",
    ],
  },
  {
    n: 6,
    x: 148,
    y: 498,
    title: "백핸드 쪽 베이스라인",
    topics: ["백핸드 스텝 (빠른 공)"],
  },
  {
    n: 7,
    x: 219.7,
    y: 536,
    title: "센터 마크로 돌아오기",
    topics: ["리커버리 스텝"],
  },
  {
    n: 8,
    x: 241,
    y: 200,
    title: "애드 코트에서 크로스",
    topics: ["크로스 샷 (애드 코트)"],
  },
] as const;

type Move = {
  who: "ball" | "bad" | "me" | "mark";
  path: string;
  delay?: number;
  dur?: number;
  wait?: number;
  /** 움직임이 끝날 때 그 끝 자리에 붙일 판정 (good=○, 아니면 ✕) */
  mark?: { x: number; y: number; good: boolean; text: string };
};

/**
 * 번호마다 보여 줄 동작. 내 쪽은 아래(베이스라인 y≈515), 네트 y≈278, 상대 베이스라인 y=40.
 * "me" 는 처음부터 보이고(wait 동안 서 있다가) 움직인다. 공은 delay 뒤에 나타난다.
 */
const SPOT_MOVES: Record<number, { say: string; moves: Move[] }> = {
  1: {
    say: "짧은 공(서비스 라인 근처) 대신 베이스라인 앞까지 깊게",
    moves: [
      { who: "me", path: "M219.7 498 L 219.7 498", dur: 0.1 },
      {
        who: "bad",
        path: "M219.7 488 Q 245 320 232 152",
        delay: 0.2,
        dur: 1.0,
        mark: { x: 232, y: 152, good: false, text: "짧음" },
      },
      {
        who: "ball",
        path: "M219.7 488 Q 250 300 219.7 84",
        delay: 1.5,
        dur: 1.3,
        mark: { x: 219.7, y: 84, good: true, text: "깊게" },
      },
    ],
  },
  2: {
    say: "네트 앞으로 들어가 날아오는 공을 바로 발리",
    moves: [
      { who: "me", path: "M175 392 L 175 300", dur: 0.8, wait: 0.2 },
      {
        who: "ball",
        path: "M245 70 Q 215 200 186 292 L 290 150",
        delay: 0.6,
        dur: 1.6,
        mark: { x: 290, y: 150, good: true, text: "바로 발리" },
      },
    ],
  },
  3: {
    say: "네트 앞 짧은 공 → 앞으로 들어가며 밀어서 어프로치",
    moves: [
      { who: "me", path: "M262 500 L 262 372", dur: 1.5, wait: 0.35 },
      {
        who: "ball",
        path: "M200 60 Q 245 230 262 356 Q 230 230 160 84",
        delay: 0.1,
        dur: 2.6,
        mark: { x: 160, y: 84, good: true, text: "밀어서 깊게" },
      },
    ],
  },
  4: {
    say: "공이 오는 자리에서 한 발 비켜 공간을 만들고 끝까지 스윙",
    moves: [
      {
        who: "mark",
        path: "",
        delay: 1.0,
        dur: 0.1,
        mark: { x: 236, y: 452, good: false, text: "붙으면 스윙 짧음" },
      },
      { who: "me", path: "M232 478 L 256 490", dur: 1.0, wait: 0.5 },
      {
        who: "ball",
        path: "M219.7 66 Q 235 300 236 470 Q 215 300 180 84",
        delay: 0.1,
        dur: 2.6,
        mark: { x: 180, y: 84, good: true, text: "끝까지 스윙" },
      },
    ],
  },
  5: {
    say: "빠른 공은 앞에서 맞혀 체중을 싣고 밀어 준다",
    moves: [
      { who: "me", path: "M300 515 L 284 498", dur: 0.9, wait: 0.3 },
      {
        who: "ball",
        path: "M190 60 Q 270 250 298 466 Q 240 280 170 84",
        delay: 0.1,
        dur: 2.0,
        mark: { x: 170, y: 84, good: true, text: "앞에서 밀기" },
      },
    ],
  },
  6: {
    say: "백핸드 쪽 빠른 공은 오른발 한 번만 내밀어 바로 친다",
    moves: [
      { who: "me", path: "M219.7 520 L 162 504", dur: 0.9, wait: 0.2 },
      {
        who: "ball",
        path: "M260 60 Q 180 250 146 472 Q 200 260 280 84",
        delay: 0.3,
        dur: 2.2,
        mark: { x: 280, y: 84, good: true, text: "한 발로 바로" },
      },
    ],
  },
  7: {
    say: "치고 나면 구경하지 말고 바로 센터 마크로 돌아온다",
    moves: [
      {
        who: "mark",
        path: "",
        delay: 0.4,
        dur: 0.1,
        mark: { x: 300, y: 430, good: false, text: "서서 구경" },
      },
      { who: "ball", path: "M292 488 Q 240 300 170 84", dur: 1.2 },
      {
        who: "me",
        path: "M292 498 Q 255 536 219.7 536",
        dur: 1.6,
        wait: 0.35,
        mark: { x: 219.7, y: 500, good: true, text: "바로 복귀" },
      },
    ],
  },
  8: {
    say: "애드 코트: 똑바로 가면 전위, 대각선이면 후위 깊은 곳",
    moves: [
      { who: "me", path: "M150 486 L 150 486", dur: 0.1 },
      {
        who: "bad",
        path: "M150 478 L 160 245",
        delay: 0.2,
        dur: 0.8,
        mark: { x: 160, y: 232, good: false, text: "전위에 걸림" },
      },
      {
        who: "ball",
        path: "M150 478 Q 200 300 276 78",
        delay: 1.4,
        dur: 1.3,
        mark: { x: 276, y: 78, good: true, text: "크로스 깊게" },
      },
    ],
  },
};

function SpotMotion({ n }: { n: number }) {
  const spot = SPOT_MOVES[n];
  if (!spot) return null;
  return (
    <>
      {n === 8 ? (
        <circle cx="160" cy="232" r="11" fill={BAD} opacity="0.9" />
      ) : null}
      {spot.moves.map((m, i) =>
        m.who === "mark" ? null : (
          <Mover
            key={i}
            path={m.path}
            delay={m.delay}
            dur={m.dur}
            wait={m.wait}
          >
            {m.who === "me" ? (
              <Me />
            ) : m.who === "bad" ? (
              <circle r="7" fill={BAD} stroke={DARK} strokeWidth="1.5" />
            ) : (
              <Ball />
            )}
          </Mover>
        ),
      )}
      {spot.moves.map((m, i) =>
        m.mark ? (
          <Mark
            key={`m${i}`}
            {...m.mark}
            at={(m.delay ?? 0) + (m.dur ?? 1.1)}
          />
        ) : null,
      )}
      <rect
        x="12"
        y="10"
        width="536"
        height="26"
        rx="13"
        fill={DARK}
        opacity="0.72"
      />
      <text
        x="280"
        y="28"
        textAnchor="middle"
        fontSize="13"
        fontWeight="800"
        fill="#ffffff"
      >
        {n}. {spot.say}
      </text>
    </>
  );
}

function TipMapFigure({
  spots,
  active,
  onPick,
}: {
  spots: readonly (typeof TIP_SPOTS)[number][];
  active: number | null;
  onPick: (n: number) => void;
}) {
  const has = (n: number) => spots.some((s) => s.n === n);
  return (
    <svg
      viewBox="0 0 560 560"
      role="img"
      aria-label={`팁 지도. ${spots.map((s) => `${s.n}번 ${s.title}`).join(", ")}.`}
    >
      <CourtBase sides={false} />
      {!active && has(1) ? (
        <rect
          x="137.4"
          y="58"
          width="164.6"
          height="52"
          fill={BALL}
          opacity="0.85"
        />
      ) : null}
      {!active && has(3) ? (
        <>
          <line
            x1="262"
            y1="368"
            x2="262"
            y2="322"
            stroke="#ffffff"
            strokeWidth="3"
          />
          <polygon points="255,326 262,312 269,326" fill="#ffffff" />
        </>
      ) : null}
      {!active && has(7) ? (
        <g fill="none" stroke="#ffffff" strokeWidth="2.2" strokeDasharray="5 4">
          <path d="M282 506 Q 255 532 232 534" />
          <path d="M158 506 Q 185 532 207 534" />
        </g>
      ) : null}
      {!active && has(8) ? (
        <>
          <path
            d="M150 486 L 276 78"
            fill="none"
            stroke={BALL}
            strokeWidth="2.6"
            strokeDasharray="7 5"
          />
          <polygon points="268,82 280,66 284,84" fill={BALL} />
        </>
      ) : null}
      {spots.map((s) => (
        <g
          key={s.n}
          onClick={() => onPick(s.n)}
          style={{ cursor: "pointer" }}
          opacity={active && active !== s.n ? 0.45 : 1}
        >
          <circle
            cx={s.x}
            cy={s.y}
            r="12"
            fill={active === s.n ? BALL : "#ffffff"}
            stroke={DARK}
            strokeWidth="1.5"
          />
          <text
            x={s.x}
            y={s.y + 4.5}
            textAnchor="middle"
            fontSize="13"
            fontWeight="800"
            fill={DARK}
          >
            {s.n}
          </text>
        </g>
      ))}
      <g fontSize="12" fontWeight="700" fill="#ffffff" opacity="0.9">
        <text x="24" y="160">
          상대 쪽
        </text>
        <text x="24" y="400">
          내 쪽
        </text>
      </g>
      {active ? <SpotMotion n={active} /> : null}
      {!active && has(8) ? (
        <Mover path="M150 486 L 276 78" dur={1.3}>
          <Ball />
        </Mover>
      ) : null}
      {!active && has(7) && has(3) ? (
        <Mover
          path="M148 498 Q 185 532 219.7 536 Q 250 450 262 330"
          delay={0.5}
          dur={2.6}
        >
          <Me />
        </Mover>
      ) : null}
    </svg>
  );
}

/** 팁 지도 한 줄 — 번호 | 자리 이름 + 그 자리 팁들 */
function TipMap({ notes }: { notes: PublicNote[] }) {
  const groups = useMemo(
    () => new Map(groupByTopic(notes).map((g) => [g.topic, g])),
    [notes],
  );
  const spots = TIP_SPOTS.filter((s) => s.topics.some((t) => groups.has(t)));
  const figRef = useRef<HTMLElement>(null);
  // active: 지금 보여 주는 번호(null 이면 전체 흐름). run 이 바뀔 때마다 처음부터 다시 움직인다
  const [play, setPlay] = useState<{ active: number | null; run: number }>({
    active: null,
    run: 0,
  });
  usePlay(figRef, play.run);

  if (spots.length === 0) return null;

  function pick(n: number | null) {
    setPlay((p) => ({ active: n, run: p.run + 1 }));
    const fig = figRef.current;
    if (fig && n !== null) {
      const r = fig.getBoundingClientRect();
      if (r.bottom > window.innerHeight || r.top < 0)
        fig.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }

  return (
    <StRow>
      <StFigure ref={figRef} $sticky>
        <div key={play.run}>
          <TipMapFigure spots={spots} active={play.active} onPick={pick} />
        </div>
        <StFigFoot>
          <figcaption>
            번호를 누르면 그 자리에서 하는 동작이 움직여요. 재생은 크로스 → 센터
            복귀 → 짧은 공 어프로치 흐름이에요.
          </figcaption>
          <StPlay type="button" onClick={() => pick(null)}>
            {play.run > 0 && play.active === null ? "↻ 다시 보기" : "▶ 재생"}
          </StPlay>
        </StFigFoot>
      </StFigure>
      <div>
        <StHeading>팁 지도</StHeading>
        <StText>
          코트 어디에서 무엇을 챙겨야 하는지 한눈에 봐요. 노트에 새 팁이 쌓이면
          여기도 같이 바뀌어요.
        </StText>
        <StSpots>
          {spots.map((s) => (
            <li key={s.n}>
              <StSpotNo
                type="button"
                aria-label={`${s.n}번 ${s.title} 동작 보기`}
                aria-pressed={play.active === s.n}
                onClick={() => pick(s.n)}
              >
                {s.n}
              </StSpotNo>
              <div>
                <StSpotTitle>{s.title}</StSpotTitle>
                {s.topics.map((t) => {
                  const g = groups.get(t);
                  if (!g) return null;
                  return (
                    <StSpotTip key={t}>
                      <b>{t}</b>
                      <small>{g.dates.map(shortDate).join(" · ")}</small>
                      <ul>
                        {g.points.slice(0, 2).map((p) => (
                          <li key={p}>
                            <TipText text={p} />
                          </li>
                        ))}
                      </ul>
                    </StSpotTip>
                  );
                })}
              </div>
            </li>
          ))}
        </StSpots>
      </div>
    </StRow>
  );
}

const LINES = [
  [
    "베이스라인",
    "코트 양 끝 가로줄. 네트에서 11.89m. 랠리 때 서는 곳이자, 깊은 공이 떨어질 목표선",
  ],
  [
    "서비스 라인",
    '네트에서 6.40m. 서브는 이 안쪽(서비스 박스)에 들어가야 해요. 스트로크가 여기 떨어지면 "짧다"',
  ],
  ["센터 서비스 라인", "서비스 박스 둘을 나누는 세로줄"],
  [
    "센터 마크",
    "베이스라인 가운데 짧은 표시. 치고 나서 돌아오는 기준점(리커버리)",
  ],
  ["사이드라인", '안쪽 줄은 단식, 바깥 줄은 복식. 사이 띠를 "앨리"라고 불러요'],
  [
    "듀스 · 애드 코트",
    "내 쪽에서 네트를 볼 때 오른쪽 절반이 듀스, 왼쪽 절반이 애드",
  ],
] as const;

export default function CourtGuide({ notes }: { notes: PublicNote[] }) {
  return (
    <StCard>
      <StCardHead>
        <StCardTitle>🎾 코트 그림</StCardTitle>
      </StCardHead>

      <TipMap notes={notes} />

      <StRow>
        <PlayFigure caption="위에서 내려다본 코트. 짧은 공은 서비스 라인 근처, 깊은 공은 베이스라인 앞에 떨어져요.">
          <LinesFigure />
        </PlayFigure>
        <div>
          <StHeading>코트 끝줄은 베이스라인</StHeading>
          <StText>
            코트 맨 끝 줄이 <b>베이스라인</b>, 네트와 베이스라인 사이 가로줄이{" "}
            <b>서비스 라인</b>이에요. 스트로크가 서비스 라인 근처에 떨어지면
            상대가 앞으로 나와 편하게 받아요. 목표는 <b>베이스라인 앞 1~3m</b>
            예요.
          </StText>
          <StLines>
            {LINES.map(([name, desc]) => (
              <li key={name}>
                <b>{name}</b>
                <span>{desc}</span>
              </li>
            ))}
          </StLines>
        </div>
      </StRow>

      <StRow>
        <PlayFigure caption="복식에서 애드 코트에 섰을 때. 똑바로 가면 전위, 대각선으로 가면 후위.">
          <CrossFigure />
        </PlayFigure>
        <div>
          <StHeading>애드 코트에서는 대각선이 안전해요</StHeading>
          <StText>
            애드 코트에서 공을 똑바로(<b>스트레이트</b>) 보내면 그 앞에 상대{" "}
            <b>전위</b>가 서 있어서 바로 발리로 끝나요.
            <b> 크로스</b>(대각선)로 보내면 상대 <b>후위</b> 쪽으로 가요. 네트는
            가운데가 가장 낮고, 대각선은 코트를 더 길게 써서 깊게 보내기도
            쉬워요.
          </StText>
          <StSteps>
            <li>치기 전에 몸통과 발끝을 대각선(상대 후위) 쪽으로 열어요.</li>
            <li>
              공을 몸보다 조금 앞에서 맞혀요. 늦게 맞으면 공이 똑바로 가요.
            </li>
            <li>
              친 다음 바로 센터 마크 쪽으로 돌아오고, 상대가 칠 때 스플릿 스텝.
            </li>
          </StSteps>
          <StNote>
            2~3번은 일반적인 연습 방법이에요. 레슨 때는 코치님 말씀을 먼저
            따르세요.
          </StNote>
        </div>
      </StRow>

      <StRow>
        <PlayFigure caption="듀스 코트에서 칠 때 공이 갈 수 있는 네 갈래. 애드 코트에서는 좌우가 반대예요.">
          <CourseFigure />
        </PlayFigure>
        <div>
          <StHeading>공 코스 정리</StHeading>
          <StText>
            어디로 보낼지 정해 두면 공을 기다리면서 몸을 미리 그쪽으로 열 수
            있어요. 모를 때는 <b>크로스로 깊게</b>가 기본이에요.
          </StText>
          <StCourses>
            {COURSE_ROWS.map(([name, where, when]) => (
              <li key={name}>
                <b>{name}</b>
                <span>
                  <em>{where}</em>
                  {when}
                </span>
              </li>
            ))}
          </StCourses>
          <StNote>
            복식 기준의 일반적인 설명이에요. 상황별 선택은 레슨 때 코치님께
            확인해 보세요.
          </StNote>
        </div>
      </StRow>
    </StCard>
  );
}

/* 그림 | 설명 — 넓은 화면에서만 2칸, 줄 사이는 실선 한 줄 */
const StRow = styled.section`
  display: flex;
  flex-direction: column;
  gap: 1rem;

  & + & {
    margin-top: 1.25rem;
    padding-top: 1.25rem;
    border-top: 1px solid ${({ theme }) => theme.semantic.border};
  }

  @media ${({ theme }) => theme.media.desktop} {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 1.75rem;
    align-items: start;
  }
`;

/* 한 줄로 쌓일 때 그림이 창 폭만큼 커지지 않게. $sticky: 옆 목록이 길면 넓은 화면에서 그림이 따라 내려온다 */
const StFigure = styled.figure<{ $sticky?: boolean }>`
  width: 100%;
  max-width: 30rem;
  margin: 0 auto;

  @media ${({ theme }) => theme.media.desktop} {
    ${({ $sticky }) => ($sticky ? "position: sticky; top: 80px;" : "")}
  }

  svg {
    display: block;
    width: 100%;
    height: auto;
  }

  figcaption {
    font-size: 0.78rem;
    line-height: 1.5;
    color: ${({ theme }) => theme.semantic.subText};
  }
`;

/* 설명 | 재생 단추 — 단추는 오른쪽 끝, 설명과 위끝을 맞춘다 */
const StFigFoot = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem;
  margin-top: 0.5rem;
`;

const StPlay = styled.button`
  flex-shrink: 0;
  min-height: 2.75rem;
  padding: 0 1rem;
  border: 1px solid ${({ theme }) => theme.semantic.border};
  border-radius: 999px;
  background: ${({ theme }) => theme.semantic.bg};
  color: ${({ theme }) => theme.semantic.text};
  font-size: 0.82rem;
  font-weight: 800;
  cursor: pointer;

  &:hover {
    border-color: ${({ theme }) => theme.semantic.primary};
    color: ${({ theme }) => theme.semantic.primary};
  }

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.semantic.primary};
    outline-offset: 2px;
  }
`;

const StHeading = styled.h3`
  margin: 0 0 0.5rem;
  font-size: 1rem;
  font-weight: 800;
  color: ${({ theme }) => theme.semantic.text};
`;

const StText = styled.p`
  margin: 0;
  font-size: 0.88rem;
  line-height: 1.7;
  color: ${({ theme }) => theme.semantic.text};
  word-break: keep-all;

  b {
    font-weight: 800;
  }
`;

/* 라인 이름 | 설명 — 이름 칸 폭을 고정해 줄마다 설명이 같은 자리에서 시작 */
const StLines = styled.ul`
  list-style: none;
  margin: 0.9rem 0 0;
  padding: 0;

  li {
    display: grid;
    grid-template-columns: 7.5rem minmax(0, 1fr);
    gap: 0.75rem;
    padding: 0.55rem 0;
    font-size: 0.85rem;
    line-height: 1.55;
    word-break: keep-all;
  }

  li + li {
    border-top: 1px solid ${({ theme }) => theme.semantic.border};
  }

  b {
    font-weight: 800;
    color: ${({ theme }) => theme.semantic.text};
  }

  span {
    color: ${({ theme }) => theme.semantic.subText};
  }
`;

/* 팁 지도 목록: 번호 칸 폭 고정, 자리마다 실선 한 줄 */
const StSpots = styled.ol`
  list-style: none;
  margin: 0.9rem 0 0;
  padding: 0;

  & > li {
    display: grid;
    grid-template-columns: 1.6rem minmax(0, 1fr);
    gap: 0.6rem;
    padding: 0.6rem 0;
  }

  & > li + li {
    border-top: 1px solid ${({ theme }) => theme.semantic.border};
  }
`;

/* 번호 = 그 자리 동작 재생 단추. 지금 보는 번호는 공 노랑으로 */
const StSpotNo = styled.button`
  border: 0;
  padding: 0;
  cursor: pointer;
  display: grid;
  place-items: center;
  width: 1.6rem;
  height: 1.6rem;
  border-radius: 50%;
  background: ${({ theme }) => theme.semantic.primary};
  color: #ffffff;
  font-size: 0.78rem;
  font-weight: 800;
  font-variant-numeric: tabular-nums;

  &[aria-pressed="true"] {
    background: ${BALL};
    color: ${DARK};
    box-shadow: 0 0 0 2px ${({ theme }) => theme.semantic.primary};
  }

  &::after {
    content: "";
    position: absolute;
    inset: -0.55rem;
  }

  position: relative;

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.semantic.primary};
    outline-offset: 2px;
  }
`;

const StSpotTitle = styled.div`
  font-size: 0.78rem;
  font-weight: 700;
  line-height: 1.6rem;
  color: ${({ theme }) => theme.semantic.subText};
`;

const StSpotTip = styled.div`
  margin-top: 0.15rem;

  b {
    font-size: 0.86rem;
    font-weight: 800;
    color: ${({ theme }) => theme.semantic.text};
  }

  small {
    margin-left: 0.4rem;
    font-size: 0.75rem;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    color: ${({ theme }) => theme.semantic.subText};
  }

  ul {
    margin: 0.2rem 0 0;
    padding-left: 1.1rem;
  }

  li {
    font-size: 0.85rem;
    line-height: 1.55;
    color: ${({ theme }) => theme.semantic.text};
    word-break: keep-all;
  }

  li::marker {
    color: ${({ theme }) => theme.semantic.primary};
  }

  ul b {
    font-size: inherit;
  }
`;

/* 코스 이름 | 어디로 + 언제 — 이름 칸 폭은 라인 표(StLines)와 같다 */
const StCourses = styled(StLines)`
  span {
    display: flex;
    flex-direction: column;
    gap: 0.1rem;
  }

  em {
    font-style: normal;
    font-weight: 700;
    color: ${({ theme }) => theme.semantic.text};
  }
`;

const StSteps = styled.ol`
  margin: 0.9rem 0 0;
  padding-left: 1.2rem;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;

  li {
    font-size: 0.86rem;
    line-height: 1.6;
    color: ${({ theme }) => theme.semantic.text};
    word-break: keep-all;
  }

  li::marker {
    font-weight: 800;
    color: ${({ theme }) => theme.semantic.primary};
  }
`;

const StNote = styled.p`
  margin: 0.75rem 0 0;
  font-size: 0.78rem;
  color: ${({ theme }) => theme.semantic.subText};
`;
