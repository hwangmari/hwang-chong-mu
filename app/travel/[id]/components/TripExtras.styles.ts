"use client";

import styled from "styled-components";

/* 여행 준비 카드 전용 스타일 (2026-09-16).
   방 화면(page.styles.ts)과 같은 규칙을 지킨다.
   1) 테두리는 한 단계에 하나 — 카드만 테두리를 갖고 안쪽은 여백·semantic.bg 띠·머리카락 한 줄로만 나눈다.
      (입력칸과 탭 밑줄은 "누르는 것"이라 예외)
   2) 한 줄에 있는 것은 줄을 맞춘다 — 비행 줄의 이름 칸(48px), 준비물의 체크 칸(24px)은 폭을 고정한다.
   3) 조작 버튼은 모두 높이 32px. */

export const StCard = styled.section`
  background: ${({ theme }) => theme.colors.white};
  border: 1px solid ${({ theme }) => theme.semantic.border};
  border-radius: 1rem;
  padding: 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;

  @media ${({ theme }) => theme.media.mobile} {
    margin: 0 -1rem;
    border-left: none;
    border-right: none;
    border-radius: 0;
    padding: 1rem;
  }
`;

export const StCardTitle = styled.h2`
  font-size: 1rem;
  font-weight: 800;
  color: ${({ theme }) => theme.semantic.text};
  display: flex;
  align-items: center;
  gap: 0.375rem;
`;

/* ===== 탭 (비행 / 준비물 / 살 거 / 경비) — 날짜 탭과 같은 밑줄 모양 ===== */

export const StTabs = styled.div`
  display: flex;
  gap: 0.25rem;
  border-bottom: 1px solid ${({ theme }) => theme.semantic.border};
  overflow-x: auto;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }
`;

export const StTab = styled.button<{ $active: boolean }>`
  position: relative;
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  padding: 0.625rem 0.875rem;
  margin-bottom: -1px;
  border: 0;
  background: none;
  font-size: 0.86rem;
  font-weight: 800;
  color: ${({ $active, theme }) =>
    $active ? theme.semantic.text : theme.semantic.subText};
  cursor: pointer;
  white-space: nowrap;
  transition: color 0.15s ease;

  &::after {
    content: "";
    position: absolute;
    left: 0.75rem;
    right: 0.75rem;
    bottom: -1px;
    height: 2px;
    border-radius: 2px;
    background: ${({ theme }) => theme.semantic.primary};
    transform: scaleX(${({ $active }) => ($active ? 1 : 0)});
    transform-origin: left center;
    transition: transform 0.22s cubic-bezier(0.2, 0.7, 0.2, 1);
  }

  &:hover {
    color: ${({ theme }) => theme.semantic.text};
  }

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.semantic.primary};
    outline-offset: -2px;
    border-radius: 0.5rem;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
    &::after {
      transition: none;
    }
  }
`;

export const StTabCount = styled.span`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 1.5rem;
  height: 1.25rem;
  padding: 0 0.375rem;
  border-radius: 999px;
  font-size: 0.72rem;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  color: ${({ theme }) => theme.semantic.primary};
  background: ${({ theme }) => theme.semantic.primaryLight};
`;

/* ===== 탭 안쪽 공통 ===== */

export const StPanel = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
`;

export const StHint = styled.p`
  font-size: 0.86rem;
  line-height: 1.6;
  color: ${({ theme }) => theme.semantic.subText};
`;

export const StQuiet = styled.span`
  font-size: 0.86rem;
  color: ${({ theme }) => theme.colors.gray400};
`;

/* ===== 비행 ===== */

export const StFlightRow = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  padding: 0.625rem 0;

  & + & {
    border-top: 1px solid ${({ theme }) => theme.semantic.border};
  }

  @media ${({ theme }) => theme.media.mobile} {
    flex-direction: column;
    align-items: stretch;
    gap: 0.5rem;
  }
`;

/* 출국 / 귀국 이름 칸 — 폭을 고정해 두 줄의 글자가 같은 x 에서 시작한다 */
export const StFlightKind = styled.span`
  flex: 0 0 3rem;
  width: 3rem;
  font-size: 0.78rem;
  font-weight: 800;
  color: ${({ theme }) => theme.semantic.subText};
  line-height: 2rem;
`;

export const StFlightBody = styled.div`
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
`;

export const StFlightText = styled.p`
  flex: 1 1 auto;
  min-width: 0;
  font-size: 0.9rem;
  font-weight: 700;
  line-height: 2rem;
  color: ${({ theme }) => theme.semantic.text};
  font-variant-numeric: tabular-nums;
  word-break: keep-all;
`;

export const StFlightMemo = styled.p`
  flex: 1 1 100%;
  font-size: 0.82rem;
  line-height: 1.5;
  color: ${({ theme }) => theme.semantic.subText};
`;

/* 항공사·편명·시각 입력. 넓이는 글자 수에 맞춰 다르게 준다(한 줄에 여러 칸이 들어가게) */
export const StInput = styled.input<{ $size?: "sm" | "md" | "lg" }>`
  flex: ${({ $size }) =>
    $size === "sm" ? "0 1 5.5rem" : $size === "lg" ? "1 1 12rem" : "0 1 8rem"};
  min-width: 0;
  height: 2rem;
  padding: 0 0.625rem;
  border: 1px solid ${({ theme }) => theme.semantic.border};
  border-radius: 0.5rem;
  background: ${({ theme }) => theme.colors.white};
  color: ${({ theme }) => theme.semantic.text};
  font-size: 0.86rem;

  &::placeholder {
    color: ${({ theme }) => theme.colors.gray400};
  }

  &:focus {
    outline: none;
    border-color: ${({ theme }) => theme.semantic.primary};
  }
`;

export const StArrow = styled.span`
  flex: 0 0 auto;
  font-size: 0.86rem;
  font-weight: 800;
  color: ${({ theme }) => theme.semantic.subText};
`;

/* ===== 준비물 · 살 거 ===== */

export const StListHead = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  font-size: 0.78rem;
  font-weight: 700;
  color: ${({ theme }) => theme.semantic.subText};
  font-variant-numeric: tabular-nums;
`;

export const StList = styled.ul`
  display: flex;
  flex-direction: column;
  list-style: none;
  margin: 0;
  padding: 0;
`;

export const StItem = styled.li`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 2.25rem;

  & + & {
    border-top: 1px solid ${({ theme }) => theme.semantic.border};
  }
`;

export const StCheck = styled.input`
  flex: 0 0 1.125rem;
  width: 1.125rem;
  height: 1.125rem;
  margin: 0;
  accent-color: ${({ theme }) => theme.semantic.primary};
  cursor: pointer;
`;

export const StItemText = styled.span<{ $done: boolean }>`
  flex: 1 1 auto;
  min-width: 0;
  font-size: 0.88rem;
  line-height: 1.5;
  color: ${({ $done, theme }) =>
    $done ? theme.semantic.subText : theme.semantic.text};
  text-decoration: ${({ $done }) => ($done ? "line-through" : "none")};
  word-break: break-all;
`;

/* 고치는 중일 때의 항목 글자칸. 테두리 없이 줄만 차지하다가 손을 올리면 면이 생긴다 */
export const StItemInput = styled.input<{ $done: boolean }>`
  flex: 1 1 auto;
  min-width: 0;
  height: 2rem;
  padding: 0 0.375rem;
  border: none;
  border-radius: 0.5rem;
  background: transparent;
  font-size: 0.88rem;
  color: ${({ $done, theme }) =>
    $done ? theme.semantic.subText : theme.semantic.text};
  text-decoration: ${({ $done }) => ($done ? "line-through" : "none")};

  &:hover {
    background: ${({ theme }) => theme.semantic.bg};
  }

  &:focus {
    outline: none;
    background: ${({ theme }) => theme.semantic.bg};
  }
`;

export const StAddForm = styled.form`
  display: flex;
  gap: 0.5rem;
  align-items: center;
`;

export const StAddInput = styled.input`
  flex: 1 1 auto;
  min-width: 0;
  height: 2rem;
  padding: 0 0.625rem;
  border: 1px solid ${({ theme }) => theme.semantic.border};
  border-radius: 0.5rem;
  background: ${({ theme }) => theme.colors.white};
  color: ${({ theme }) => theme.semantic.text};
  font-size: 0.86rem;

  &::placeholder {
    color: ${({ theme }) => theme.colors.gray400};
  }

  &:focus {
    outline: none;
    border-color: ${({ theme }) => theme.semantic.primary};
  }
`;

/* ===== 버튼 (줄 안 버튼 · 보조 버튼 · 주 버튼) ===== */

export const StRowBtn = styled.button<{ $tone?: "danger" }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  height: 2rem;
  min-width: 2rem;
  padding: 0 0.625rem;
  border: none;
  border-radius: 0.5rem;
  background: transparent;
  color: ${({ $tone, theme }) =>
    $tone === "danger" ? theme.semantic.danger : theme.semantic.subText};
  font-size: 0.78rem;
  font-weight: 700;
  font-family: inherit;
  line-height: 1;
  white-space: nowrap;
  text-decoration: none;
  cursor: pointer;
  transition:
    background-color 0.15s ease,
    color 0.15s ease;

  &:hover:not(:disabled),
  &:focus-visible {
    background: ${({ $tone, theme }) =>
      $tone === "danger" ? theme.semantic.dangerBg : theme.semantic.bg};
    color: ${({ $tone, theme }) =>
      $tone === "danger" ? theme.semantic.danger : theme.semantic.text};
  }

  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
`;

export const StPrimaryBtn = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.25rem;
  flex: 0 0 auto;
  height: 2rem;
  padding: 0 0.875rem;
  border: none;
  border-radius: 0.5rem;
  background: ${({ theme }) => theme.semantic.primary};
  color: ${({ theme }) => theme.colors.white};
  font-size: 0.82rem;
  font-weight: 700;
  font-family: inherit;
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;

  &:hover:not(:disabled) {
    background: ${({ theme }) => theme.colors.blue700};
  }

  &:disabled {
    background: ${({ theme }) => theme.colors.gray200};
    color: ${({ theme }) => theme.colors.gray500};
    cursor: not-allowed;
  }
`;

export const StBtnRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
`;

/* ===== 경비(계산기) ===== */

export const StCalcBox = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 0.875rem;
  border-radius: 0.75rem;
  background: ${({ theme }) => theme.semantic.bg};
`;

export const StCalcName = styled.p`
  font-size: 0.9rem;
  font-weight: 800;
  color: ${({ theme }) => theme.semantic.text};
`;

export const StCalcStats = styled.p`
  font-size: 0.86rem;
  font-weight: 700;
  line-height: 1.6;
  color: ${({ theme }) => theme.semantic.subText};
  font-variant-numeric: tabular-nums;
  word-break: keep-all;
`;

export const StCalcTotal = styled.strong`
  color: ${({ theme }) => theme.semantic.primary};
  font-weight: 800;
`;
