"use client";

import styled from "styled-components";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import VisibilityOffOutlinedIcon from "@mui/icons-material/VisibilityOffOutlined";

// 섹션(리스트) 하나만 금액을 열고 닫는 작은 버튼 — 연간 상세 맨 위 '금액 보기'(전체)와 따로 동작한다
type Props = {
  hidden: boolean;
  onToggle: () => void;
  /** 화면 읽기 프로그램용 섹션 이름 (예: "월별 흐름") */
  label: string;
};

export default function SectionAmountToggle({
  hidden,
  onToggle,
  label,
}: Props) {
  return (
    <StButton
      type="button"
      onClick={onToggle}
      aria-pressed={!hidden}
      aria-label={`${label} 금액 ${hidden ? "보기" : "숨기기"}`}
      title={`${label} 금액 ${hidden ? "보기" : "숨기기"}`}
    >
      {hidden ? <VisibilityOutlinedIcon /> : <VisibilityOffOutlinedIcon />}
      <span>{hidden ? "보기" : "숨기기"}</span>
    </StButton>
  );
}

const StButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  flex-shrink: 0;
  border: 1px solid #e2e3e4;
  border-radius: 999px;
  background: ${({ theme }) => theme.colors.white};
  color: #8a8e95;
  padding: 0.25rem 0.6rem;
  font-size: 0.74rem;
  font-weight: 800;
  white-space: nowrap;
  cursor: pointer;
  transition:
    border-color 0.15s ease,
    background 0.15s ease,
    color 0.15s ease;

  svg {
    font-size: 0.95rem;
  }

  &:hover {
    border-color: #d3d5d8;
    background: #f5f6f7;
    color: #656971;
  }

  &[aria-pressed="true"] {
    color: ${({ theme }) => theme.semantic.primary};
    border-color: ${({ theme }) => theme.semantic.primary};
  }
`;
