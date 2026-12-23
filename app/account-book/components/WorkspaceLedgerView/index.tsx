"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { ko } from "date-fns/locale";
import {
  PaymentType,
  ResolvedAccountEntry,
  ViewMode,
} from "../../types";
import type { WorkspaceLedgerViewProps } from "./types";
import EntryFormModal from "../EntryFormModal";
import WorkspaceHeader from "../WorkspaceHeader";
import EntrySearchBar, {
  type EntryCategoryFilter,
  type EntrySearchResult,
} from "./EntrySearchBar";
import NaturalInputSection from "./NaturalInputSection";
import ShareConfirmDialog from "./ShareConfirmDialog";
import ViewModeTabs from "./ViewModeTabs";
import ShowChartRoundedIcon from "@mui/icons-material/ShowChartRounded";
import { useModal } from "@/components/common/ModalProvider";
import WorkspacePanelsSection from "./WorkspacePanelsSection";
import {
  StContentWrap,
  StPage,
  StHeaderRightSlot,
  StTabsFill,
  StStockShortcut,
  StStockIcon,
  StStockLabel,
  StStockMenuWrap,
  StStockMenuOverlay,
  StStockMenu,
  StStockMenuItem,
} from "./WorkspaceLedgerView.styles";
import {
  DEFAULT_ANNUAL_SAVING_GOAL,
  DEFAULT_HIDDEN_CALENDAR_AMOUNT_CARD_IDS,
  FIXED_EXPENSE_CATEGORIES,
  extractFixedExpenseTemplateId,
} from "./fixedExpense";
import { compareResolvedEntriesDesc } from "./helpers";
import { useAssetData } from "../../hooks/useAssetData";
import { useEntryForm } from "./useEntryForm";
import { useFixedExpenseTemplates } from "./useFixedExpenseTemplates";
import { useListMemo } from "./useListMemo";
import { useRegisterModal } from "./useRegisterModal";
import {
  ALL_PARTICIPANTS_ID,
  INCOME_CATEGORY_LABEL,
  MEMBER_FALLBACK,
  formatAmount,
  formatPreviewDate,
  formatSelectedDateTitle,
  getAccountEntryDuplicateKey,
  getRepresentativeExpenseCategory,
  isCardSettlementEntry,
  isFixedExpenseCategory,
  isSavingsCategory,
  isWelfareEntry,
  parseIsoDate,
  paymentLabel,
  resolveMonthlyBudget,
  toIsoDate,
  getFrequentPaymentTokens,
} from "./utils";

export default function WorkspaceLedgerView({
  workspace,
  users,
  currentUserId,
  entries,
  shareTargets,
  isEntryShared,
  onToggleShare,
  monthlyMemos,
  onSaveMonthlyMemo,
  onSaveEntry,
  onDeleteEntry,
  onChangeAnnualSavingGoal,
  onChangeMonthlyBudget,
  onBack,
  initialViewMode = "calendar",
}: WorkspaceLedgerViewProps) {
  const router = useRouter();
  const { openConfirm } = useModal();
  const initialDate = toIsoDate(new Date());
  const [currentMonth, setCurrentMonth] = useState(() =>
    startOfMonth(parseIsoDate(initialDate) || new Date()),
  );
  const [selectedDate, setSelectedDate] = useState(initialDate);
  const [selectedCalendarCardId, setSelectedCalendarCardId] = useState<
    string | null
  >(null);
  const [viewMode, setViewMode] = useState<ViewMode>(initialViewMode);
  const [selectedLedgerCardId, setSelectedLedgerCardId] = useState<
    string | null
  >(null);
  const [selectedExpenseMemberName, setSelectedExpenseMemberName] = useState<
    string | null
  >(null);
  const [selectedCardCompany, setSelectedCardCompany] = useState<string | null>(
    null,
  );
  const [isCalendarIncomeAmountHidden, setIsCalendarIncomeAmountHidden] =
    useState(false);
  const [hiddenCalendarAmountCardIds, setHiddenCalendarAmountCardIds] =
    useState<string[]>([...DEFAULT_HIDDEN_CALENDAR_AMOUNT_CARD_IDS]);
  const [annualSavingGoal, setAnnualSavingGoal] = useState(
    DEFAULT_ANNUAL_SAVING_GOAL,
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] =
    useState<EntryCategoryFilter>("all");

  const memberUsers = useMemo(
    () => users.filter((user) => workspace.memberIds.includes(user.id)),
    [users, workspace.memberIds],
  );
  const memberNames = memberUsers.map((user) => user.name);
  const defaultMember = memberNames[0] || MEMBER_FALLBACK;
  const [selectedParticipantId] = useState(
    workspace.type === "shared"
      ? ALL_PARTICIPANTS_ID
      : memberUsers[0]?.id || ALL_PARTICIPANTS_ID,
  );
  const [shareConfirmState, setShareConfirmState] = useState<{
    entryId: string;
    targetWorkspaceId: string;
    targetWorkspaceName: string;
  } | null>(null);

  const monthLabel = format(currentMonth, "M월", { locale: ko });
  const monthValue = format(currentMonth, "yyyy-MM");
  const currentMonthKey = format(currentMonth, "yyyy-MM");
  // 그 달의 예산: 명시값 → 직전 달 이어받기 → 레거시 단일값 → 0
  const monthlyBudget = useMemo(
    () =>
      resolveMonthlyBudget(
        workspace.monthlyBudgets,
        workspace.monthlyBudget,
        currentMonthKey,
      ),
    [workspace.monthlyBudgets, workspace.monthlyBudget, currentMonthKey],
  );
  const serverMonthlyMemo = useMemo(
    () =>
      monthlyMemos.find((monthlyMemo) => monthlyMemo.monthKey === currentMonthKey)
        ?.memo || "",
    [currentMonthKey, monthlyMemos],
  );
  const { listMemoDraft, setListMemoDraft, saveListMemo } = useListMemo({
    workspaceId: workspace.id,
    currentMonthKey,
    serverMonthlyMemo,
    onSaveMonthlyMemo,
  });
  const {
    upsertTemplate: upsertFixedExpenseTemplate,
    removeTemplate: removeFixedExpenseTemplate,
  } = useFixedExpenseTemplates({
    workspaceId: workspace.id,
    entries,
    currentMonth,
    onSaveEntry,
  });
  const selectedYear = format(currentMonth, "yyyy");
  const currentYear = currentMonth.getFullYear();
  const currentMonthIndex = currentMonth.getMonth();
  const monthlySavingGoal = Math.round(annualSavingGoal / 12);
  const isSharedWorkspace = workspace.type === "shared";
  const selectedParticipant = useMemo(
    () => memberUsers.find((user) => user.id === selectedParticipantId) || null,
    [memberUsers, selectedParticipantId],
  );
  const selectedParticipantLabel = isSharedWorkspace
    ? selectedParticipant?.name || ""
    : selectedParticipant?.name || workspace.name;
  const workspaceKindLabel =
    workspace.type === "personal" ? "개인 가계부" : "공용 가계부방";
  const normalizedWorkspaceName = workspace.name.replace(/\s+/g, " ").trim();
  const workspaceTitle =
    normalizedWorkspaceName.includes(workspaceKindLabel) ||
    workspaceKindLabel.startsWith(normalizedWorkspaceName)
      ? workspaceKindLabel
      : `${workspace.name} ${workspaceKindLabel}`;
  const isCalendarSummaryDetailActive =
    selectedCalendarCardId === "income" || selectedCalendarCardId === "asset";
  const calendarDetailTitle = isSharedWorkspace
    ? selectedCalendarCardId === "asset"
      ? `${monthLabel} 자산 상세`
      : formatSelectedDateTitle(selectedDate)
    : selectedCalendarCardId === "asset"
      ? `${monthLabel} 자산 상세 · ${selectedParticipantLabel}`
      : `${formatSelectedDateTitle(selectedDate)} · ${selectedParticipantLabel}`;

  const entriesWithPermissions = useMemo(
    () =>
      entries.map((entry) => {
        if (
          workspace.type === "shared" &&
          entry.source === "direct" &&
          entry.createdByUserId !== currentUserId
        ) {
          return {
            ...entry,
            readonly: true,
          };
        }

        return entry;
      }),
    [currentUserId, entries, workspace.type],
  );

  const entryForm = useEntryForm({
    workspace,
    users,
    memberUsers,
    currentUserId,
    defaultMember,
    selectedParticipant,
    selectedDate,
    setSelectedDate,
    entriesWithPermissions,
    onSaveEntry,
    upsertFixedExpenseTemplate,
    removeFixedExpenseTemplate,
  });
  // 자산/저축 저축 시 세부 태그를 실제 통장 목록으로 노출(선택 → 그 통장에 자동 입금)
  const assetData = useAssetData(workspace.id, currentUserId);
  // 주식 바로가기용: 이 워크스페이스의 투자 계좌들(있을 때만 헤더에 바로가기 노출)
  const investmentAccounts = useMemo(
    () => assetData.accounts.filter((account) => account.kind === "투자"),
    [assetData.accounts],
  );
  const [stockMenuOpen, setStockMenuOpen] = useState(false);
  const openStockAccount = useCallback(
    (accountId: string) => {
      router.push(
        `/account-book/investment?workspace=${workspace.id}&account=${accountId}&back=board`,
      );
    },
    [router, workspace.id],
  );
  const savingsAccountNames = useMemo(
    () => assetData.activeAccounts.map((account) => account.name),
    [assetData.activeAccounts],
  );
  const entryDetailOptions = isSavingsCategory(entryForm.category)
    ? savingsAccountNames.length > 0
      ? savingsAccountNames
      : entryForm.categoryDetailOptions
    : entryForm.categoryDetailOptions;

  const registerModal = useRegisterModal({
    workspace,
    users,
    memberUsers,
    currentUserId,
    defaultMember,
    selectedParticipant,
    selectedDate,
    setSelectedDate,
    setCurrentMonth,
    setSelectedCalendarCardId,
    onSaveEntry,
  });

  const visibleEntries = useMemo(() => {
    if (!isSharedWorkspace || selectedParticipantId === ALL_PARTICIPANTS_ID) {
      return entriesWithPermissions;
    }

    const participantName = selectedParticipant?.name;
    // 내역의 주인은 member(지출한 사람) 기준 — 작성자는 대신 입력했을 수 있어
    // member가 비어있는 과거 내역만 작성자(createdByUserId)로 귀속시킨다
    return entriesWithPermissions.filter((entry) =>
      entry.member
        ? participantName
          ? entry.member === participantName
          : false
        : entry.createdByUserId === selectedParticipantId,
    );
  }, [
    entriesWithPermissions,
    isSharedWorkspace,
    selectedParticipant,
    selectedParticipantId,
  ]);

  const normalizedSearchQuery = useMemo(
    () => searchQuery.trim().toLowerCase(),
    [searchQuery],
  );
  const isFiltering =
    normalizedSearchQuery.length > 0 || categoryFilter !== "all";

  const matchesEntryFilter = useMemo(() => {
    return (entry: ResolvedAccountEntry) => {
      if (categoryFilter !== "all") {
        const isExpenseEntry =
          entry.type === "expense" && !isCardSettlementEntry(entry);
        if (categoryFilter === "income") {
          if (entry.type !== "income") return false;
        } else if (categoryFilter === "asset") {
          if (!isExpenseEntry || !isSavingsCategory(entry.category))
            return false;
        } else if (categoryFilter === "fixed") {
          if (
            !isExpenseEntry ||
            isSavingsCategory(entry.category) ||
            !isFixedExpenseCategory(entry.category)
          )
            return false;
        } else {
          if (!isExpenseEntry || isSavingsCategory(entry.category)) return false;
          const repr = getRepresentativeExpenseCategory(entry.category);
          const target =
            categoryFilter === "living"
              ? "생활비"
              : categoryFilter === "gathering"
                ? "모임비"
                : categoryFilter === "move"
                  ? "이동/차량"
                  : categoryFilter === "exercise"
                    ? "운동"
                    : categoryFilter === "shopping"
                      ? "쇼핑/여가"
                      : "특별/기타";
          if (repr !== target) return false;
        }
      }
      if (normalizedSearchQuery) {
        const haystack = [
          entry.merchant,
          entry.item,
          entry.category,
          entry.subCategory,
          entry.memo,
          entry.cardCompany,
          entry.member,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(normalizedSearchQuery)) return false;
      }
      return true;
    };
  }, [categoryFilter, normalizedSearchQuery]);

  // 결제수단별 카드 막대에 겹칠 필터 카테고리 라벨(전체면 빈 문자열)
  const categoryFilterLabel =
    categoryFilter === "all"
      ? ""
      : categoryFilter === "income"
        ? "수입"
        : categoryFilter === "asset"
          ? "자산/저축"
          : categoryFilter === "fixed"
            ? "고정비"
            : categoryFilter === "living"
              ? "생활비"
              : categoryFilter === "gathering"
                ? "모임비"
                : categoryFilter === "move"
                  ? "이동/차량"
                  : categoryFilter === "exercise"
                    ? "운동"
                    : categoryFilter === "shopping"
                      ? "쇼핑/여가"
                      : "특별/기타";

  const monthEntries = useMemo(() => {
    const ym = format(currentMonth, "yyyy-MM");
    return visibleEntries
      .filter((entry) => entry.date.startsWith(ym))
      .filter(matchesEntryFilter);
  }, [currentMonth, matchesEntryFilter, visibleEntries]);
  // 카테고리 필터를 적용하지 않은 이번 달 전체 내역 — 결제수단별 카드 요약(총액)은
  // 필터와 무관하게 월 전체를 보여주고, 필터 카테고리는 막대 오버레이로만 표시한다.
  const monthEntriesAllCategories = useMemo(() => {
    const ym = format(currentMonth, "yyyy-MM");
    return visibleEntries.filter((entry) => entry.date.startsWith(ym));
  }, [currentMonth, visibleEntries]);
  const displayMonthEntries = useMemo(
    () => monthEntries.filter((entry) => !isCardSettlementEntry(entry)),
    [monthEntries],
  );

  const filterMatchTotal = useMemo(
    () =>
      displayMonthEntries.reduce(
        (acc, entry) => {
          acc.count += 1;
          acc.totalAmount += entry.amount;
          return acc;
        },
        { count: 0, totalAmount: 0 },
      ),
    [displayMonthEntries],
  );

  // 검색어가 있으면 이번 달만이 아니라 전체 기간에서 찾은 내역 — 누르면 그 날짜로 이동한다
  const searchResults = useMemo<EntrySearchResult[]>(() => {
    if (!normalizedSearchQuery) return [];
    return visibleEntries
      .filter((entry) => !isCardSettlementEntry(entry))
      .filter(matchesEntryFilter)
      .sort((a, b) => b.date.localeCompare(a.date) || b.amount - a.amount)
      .map((entry) => ({
        id: entry.resolvedId,
        date: entry.date,
        title: entry.merchant || entry.item || entry.category,
        detail: [entry.merchant ? entry.item : "", entry.category]
          .filter(Boolean)
          .join(" · "),
        amount: entry.amount,
        isIncome: entry.type === "income",
      }));
  }, [matchesEntryFilter, normalizedSearchQuery, visibleEntries]);

  const jumpToDate = (date: string) => {
    const target = parseIsoDate(date);
    if (!target) return;
    setCurrentMonth(startOfMonth(target));
    setSelectedDate(date);
    setSelectedCalendarCardId(null);
    setSelectedLedgerCardId(null);
    setSelectedCardCompany(null);
  };

  const monthTotals = useMemo(() => {
    return monthEntries.reduce(
      (acc, entry) => {
        if (entry.type === "income") acc.income += entry.amount;
        if (
          entry.type === "expense" &&
          !isSavingsCategory(entry.category) &&
          !isCardSettlementEntry(entry) &&
          !isWelfareEntry(entry)
        ) {
          acc.expense += entry.amount;
        }
        return acc;
      },
      { income: 0, expense: 0 },
    );
  }, [monthEntries]);

  const monthPaymentTotals = useMemo(() => {
    return monthEntries.reduce(
      (acc, entry) => {
        if (
          entry.type === "expense" &&
          !isSavingsCategory(entry.category) &&
          !isCardSettlementEntry(entry) &&
          !isWelfareEntry(entry)
        ) {
          acc[entry.payment] += entry.amount;
        }
        return acc;
      },
      { cash: 0, card: 0, check_card: 0 },
    );
  }, [monthEntries]);

  // 현금 잔액(이번 달 실제로 통장에서 나가고 남은 돈).
  // = 수입 전액 − (현금·체크카드 즉시 지출[저축 포함] + 이번 달 카드대금 정산)
  // 신용카드 사용액은 아직 안 나감(다음 달 카드대금으로 나감) → 제외, 복지카드는 전부 제외.
  const cashBalance = useMemo(() => {
    return monthEntries.reduce((sum, entry) => {
      if (isWelfareEntry(entry)) return sum;
      if (entry.type === "income") return sum + entry.amount;
      if (entry.type !== "expense") return sum;
      // 카드대금 정산: 이전에 쓴 카드를 이번 달에 갚는 실제 현금 유출
      if (isCardSettlementEntry(entry)) return sum - entry.amount;
      // 저축(자산으로 빠진 돈)은 결제수단과 무관하게 통장에서 나간 것으로 본다
      if (isSavingsCategory(entry.category)) return sum - entry.amount;
      // 현금·체크카드 즉시 소비지출. 신용카드 사용액은 다음 달 카드정산으로 나감 → 제외.
      if (entry.payment === "cash" || entry.payment === "check_card") {
        return sum - entry.amount;
      }
      return sum;
    }, 0);
  }, [monthEntries]);

  const monthSettlementTotal = useMemo(() => {
    return monthEntries.reduce((sum, entry) => {
      if (entry.type !== "expense" || !isCardSettlementEntry(entry)) {
        return sum;
      }
      return sum + entry.amount;
    }, 0);
  }, [monthEntries]);

  const memberExpenseTotals = useMemo(() => {
    const totals = monthEntries
      .filter(
        (entry) =>
          entry.type === "expense" &&
          !isSavingsCategory(entry.category) &&
          !isCardSettlementEntry(entry) &&
          !isWelfareEntry(entry),
      )
      .reduce<Record<string, number>>((acc, entry) => {
        const key = entry.member || defaultMember;
        acc[key] = (acc[key] || 0) + entry.amount;
        return acc;
      }, {});

    return Object.entries(totals).sort((a, b) => b[1] - a[1]);
  }, [defaultMember, monthEntries]);

  const monthAssetTotal = useMemo(() => {
    return monthEntries
      .filter((entry) => entry.type === "expense")
      .filter((entry) => isSavingsCategory(entry.category))
      .reduce((sum, entry) => sum + entry.amount, 0);
  }, [monthEntries]);

  const monthCategorySummary = useMemo(() => {
    return Object.entries(
      monthEntries.reduce<Record<string, number>>((acc, entry) => {
        if (entry.type === "expense" && isCardSettlementEntry(entry)) {
          return acc;
        }
        // 복지카드 지출은 카테고리 집계에서 제외(리스트엔 그대로 노출)
        if (entry.type === "expense" && isWelfareEntry(entry)) {
          return acc;
        }
        const key =
          entry.type === "income"
            ? INCOME_CATEGORY_LABEL
            : isSavingsCategory(entry.category)
              ? "자산/저축"
              : getRepresentativeExpenseCategory(entry.category);
        acc[key] = (acc[key] || 0) + entry.amount;
        return acc;
      }, {}),
    )
      .sort((a, b) => b[1] - a[1]);
  }, [monthEntries]);

  // 이번 달 리뷰 집계 단위: 큰 카테고리("생활비") 기본 ↔ 세부항목("생활비 · 외식") 토글.
  // 세부항목은 달마다 라벨이 안 맞으면 유령 증감이 생겨 탐색용으로만 제공한다.
  const [reviewGroupMode, setReviewGroupMode] = useState<
    "detail" | "category"
  >("category");

  // 이번 달 리뷰(보드 노출): 지난달 대비 급증/감소 카테고리 + 반복 지출 그룹.
  // 검색/카테고리 필터와 무관하게 참여자 필터만 적용된 visibleEntries 기준.
  const monthlyReview = useMemo(() => {
    const ym = format(currentMonth, "yyyy-MM");
    const prevKeys = [format(subMonths(currentMonth, 1), "yyyy-MM")];
    const isConsumption = (entry: ResolvedAccountEntry) =>
      entry.type === "expense" &&
      !isCardSettlementEntry(entry) &&
      !isWelfareEntry(entry) &&
      !isSavingsCategory(entry.category);

    const currentTotals: Record<string, number> = {};
    // 급증/감소 카테고리 클릭 시 펼쳐 보여줄 이번 달 세부 내역
    const categoryEntries: Record<
      string,
      { id: string; date: string; label: string; amount: number }[]
    > = {};
    // 비교용으로 함께 펼쳐 보여줄 직전 달 세부 내역
    const prevCategoryEntries: Record<
      string,
      { id: string; date: string; label: string; amount: number }[]
    > = {};
    const prevMonthKey = prevKeys[0];
    const prevTotals: Record<string, number> = {};
    const prevMonthsWithData = new Set<string>();
    const repeatGroups: Record<
      string,
      { label: string; count: number; total: number }
    > = {};

    // 집계 단위: 세부항목 모드면 "생활비 · 외식"처럼 쪼개서
    // 큰 카테고리 안에 묻히는 외식·배달·병원 같은 흐름도 잡아낸다
    const reviewGroupOf = (entry: ResolvedAccountEntry, category: string) => {
      if (reviewGroupMode === "category") return category;
      const subCategory = (entry.subCategory || "").trim();
      return subCategory ? `${category} · ${subCategory}` : category;
    };

    for (const entry of visibleEntries) {
      if (!isConsumption(entry)) continue;
      const category = getRepresentativeExpenseCategory(entry.category);
      const group = reviewGroupOf(entry, category);
      if (entry.date.startsWith(ym)) {
        currentTotals[group] = (currentTotals[group] || 0) + entry.amount;
        const label = (
          entry.merchant ||
          entry.item ||
          entry.subCategory ||
          category
        ).trim();
        (categoryEntries[group] ||= []).push({
          id: entry.resolvedId,
          date: entry.date,
          label: label || category,
          amount: entry.amount,
        });
        if (label) {
          const key = label.toLowerCase();
          const repeatGroup = repeatGroups[key] || {
            label,
            count: 0,
            total: 0,
          };
          repeatGroup.count += 1;
          repeatGroup.total += entry.amount;
          repeatGroups[key] = repeatGroup;
        }
        continue;
      }
      const prevKey = prevKeys.find((key) => entry.date.startsWith(key));
      if (prevKey) {
        prevMonthsWithData.add(prevKey);
        prevTotals[group] = (prevTotals[group] || 0) + entry.amount;
        if (prevKey === prevMonthKey) {
          const label = (
            entry.merchant ||
            entry.item ||
            entry.subCategory ||
            category
          ).trim();
          (prevCategoryEntries[group] ||= []).push({
            id: entry.resolvedId,
            date: entry.date,
            label: label || category,
            amount: entry.amount,
          });
        }
      }
    }

    const comparedMonthCount = prevMonthsWithData.size;
    const surges =
      comparedMonthCount === 0
        ? []
        : Object.entries(currentTotals)
            .map(([category, currentAmount]) => {
              const averageAmount = Math.round(
                (prevTotals[category] || 0) / comparedMonthCount,
              );
              return {
                category,
                currentAmount,
                averageAmount,
                increaseRatio:
                  averageAmount > 0
                    ? (currentAmount - averageAmount) / averageAmount
                    : 0,
                entries: (categoryEntries[category] || []).sort(
                  (a, b) => b.amount - a.amount,
                ),
                prevEntries: (prevCategoryEntries[category] || []).sort(
                  (a, b) => b.amount - a.amount,
                ),
              };
            })
            // 지난달 대비 +20% 이상이면서 증가액 1만원 이상만 (소액 노이즈 컷)
            .filter(
              (surge) =>
                surge.averageAmount > 0 &&
                surge.currentAmount >= surge.averageAmount * 1.2 &&
                surge.currentAmount - surge.averageAmount >= 10_000,
            )
            .sort(
              (a, b) =>
                b.currentAmount - b.averageAmount -
                (a.currentAmount - a.averageAmount),
            )
            .slice(0, 5);

    // 줄어든 지출: 이번 달에 아예 안 쓴 카테고리(현재 0원)도 포함해 칭찬해준다
    const allCategories = new Set([
      ...Object.keys(currentTotals),
      ...Object.keys(prevTotals),
    ]);
    const drops =
      comparedMonthCount === 0
        ? []
        : [...allCategories]
            .map((category) => {
              const currentAmount = currentTotals[category] || 0;
              const averageAmount = Math.round(
                (prevTotals[category] || 0) / comparedMonthCount,
              );
              return {
                category,
                currentAmount,
                averageAmount,
                decreaseRatio:
                  averageAmount > 0
                    ? (averageAmount - currentAmount) / averageAmount
                    : 0,
                entries: (categoryEntries[category] || []).sort(
                  (a, b) => b.amount - a.amount,
                ),
                prevEntries: (prevCategoryEntries[category] || []).sort(
                  (a, b) => b.amount - a.amount,
                ),
              };
            })
            // 지난달 대비 −15% 이상이면서 감소액 1만원 이상만 (칭찬은 급증 20%보다 후하게)
            .filter(
              (drop) =>
                drop.averageAmount > 0 &&
                drop.currentAmount <= drop.averageAmount * 0.85 &&
                drop.averageAmount - drop.currentAmount >= 10_000,
            )
            .sort(
              (a, b) =>
                b.averageAmount - b.currentAmount -
                (a.averageAmount - a.currentAmount),
            )
            .slice(0, 5);

    const repeats = Object.values(repeatGroups)
      .filter((group) => group.count >= 3)
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);

    return {
      surges,
      drops,
      repeats,
      comparedMonthCount,
      prevMonthLabel: format(subMonths(currentMonth, 1), "M월"),
    };
  }, [currentMonth, reviewGroupMode, visibleEntries]);

  const dashboardRows = useMemo(() => {
    let cumulativeSavings = 0;

    return Array.from({ length: 12 }, (_, index) => {
      const monthNumber = index + 1;
      const monthKey = `${selectedYear}-${String(monthNumber).padStart(2, "0")}`;
      const rows = visibleEntries.filter((entry) =>
        entry.date.startsWith(monthKey),
      );
      const income = rows
        .filter((entry) => entry.type === "income")
        .reduce((sum, entry) => sum + entry.amount, 0);
      const regularSavings = rows
        .filter(
          (entry) =>
            entry.type === "expense" &&
            isSavingsCategory(entry.category) &&
            !isWelfareEntry(entry),
        )
        .reduce((sum, entry) => sum + entry.amount, 0);
      const fixedExpense = rows
        .filter(
          (entry) =>
            entry.type === "expense" &&
            !isCardSettlementEntry(entry) &&
            !isWelfareEntry(entry) &&
            FIXED_EXPENSE_CATEGORIES.includes(
              getRepresentativeExpenseCategory(
                entry.category,
              ) as (typeof FIXED_EXPENSE_CATEGORIES)[number],
            ),
        )
        .reduce((sum, entry) => sum + entry.amount, 0);
      const consumptionExpense = rows
        .filter(
          (entry) =>
            entry.type === "expense" &&
            !isCardSettlementEntry(entry) &&
            !isSavingsCategory(entry.category) &&
            !isWelfareEntry(entry) &&
            !FIXED_EXPENSE_CATEGORIES.includes(
              getRepresentativeExpenseCategory(
                entry.category,
              ) as (typeof FIXED_EXPENSE_CATEGORIES)[number],
            ),
        )
        .reduce((sum, entry) => sum + entry.amount, 0);
      // 복지카드 사용액(그 달 카드사="복지카드" 지출 합) — 총지출/예산엔 안 잡히고 별도 표시용
      const welfareExpense = rows
        .filter((entry) => entry.type === "expense" && isWelfareEntry(entry))
        .reduce((sum, entry) => sum + entry.amount, 0);
      const totalExpense = fixedExpense + consumptionExpense + regularSavings;
      const netAmount = income - totalExpense;
      // Savings metrics should follow actual savings-category entries so the
      // dashboard stays aligned with asset/yearly views and user expectations.
      const actualSavings = regularSavings;
      cumulativeSavings += actualSavings;

      return {
        monthNumber,
        monthLabel: `${monthNumber}월`,
        income,
        totalExpense,
        fixedExpense,
        consumptionExpense,
        regularSavings,
        welfareExpense,
        netAmount,
        actualSavings,
        savingsRate: income > 0 ? (actualSavings / income) * 100 : null,
        cumulativeSavings,
        goalAmount: monthlySavingGoal * monthNumber,
        achievementRate:
          annualSavingGoal > 0
            ? (cumulativeSavings / annualSavingGoal) * 100
            : null,
      };
    });
  }, [annualSavingGoal, monthlySavingGoal, selectedYear, visibleEntries]);

  useEffect(() => {
    const nextGoal =
      Number.isFinite(Number(workspace.annualSavingGoal)) &&
      Number(workspace.annualSavingGoal) > 0
        ? Math.trunc(Number(workspace.annualSavingGoal))
        : DEFAULT_ANNUAL_SAVING_GOAL;
    setAnnualSavingGoal(nextGoal);
  }, [workspace.annualSavingGoal, workspace.id]);

  useEffect(() => {
    setViewMode(initialViewMode);
  }, [initialViewMode, workspace.id]);

  useEffect(() => {
    setSelectedLedgerCardId(null);
  }, [workspace.id]);

  useEffect(() => {
    setSelectedExpenseMemberName(null);
  }, [workspace.id]);

  useEffect(() => {
    setSearchQuery("");
    setCategoryFilter("all");
  }, [workspace.id]);

  useEffect(() => {
    if (
      selectedExpenseMemberName &&
      !memberExpenseTotals.some(([name]) => name === selectedExpenseMemberName)
    ) {
      setSelectedExpenseMemberName(null);
    }
  }, [memberExpenseTotals, selectedExpenseMemberName]);

  const selectedDateEntries = useMemo(() => {
    return visibleEntries
      .filter(
        (entry) => !(entry.type === "expense" && isSavingsCategory(entry.category)),
      )
      .filter((entry) => entry.date === selectedDate)
      .filter(matchesEntryFilter)
      .sort((a, b) => b.amount - a.amount);
  }, [matchesEntryFilter, selectedDate, visibleEntries]);

  const selectedDateAssetEntries = useMemo(() => {
    return visibleEntries
      .filter((entry) => entry.date === selectedDate)
      .filter((entry) => entry.type === "expense")
      .filter((entry) => isSavingsCategory(entry.category))
      .filter(matchesEntryFilter)
      .sort((a, b) => b.amount - a.amount);
  }, [matchesEntryFilter, selectedDate, visibleEntries]);

  const selectedCalendarSummaryEntries = useMemo(() => {
    const sortedEntries = monthEntries.slice().sort(compareResolvedEntriesDesc);

    if (selectedCalendarCardId === "income") {
      return sortedEntries.filter((entry) => entry.type === "income");
    }

    if (selectedCalendarCardId === "expense") {
      return sortedEntries.filter(
        (entry) =>
          entry.type === "expense" &&
          !isSavingsCategory(entry.category) &&
          !isCardSettlementEntry(entry),
      );
    }

    if (selectedCalendarCardId === "cash_balance") {
      return sortedEntries.filter((entry) => entry.payment === "cash");
    }

    if (selectedCalendarCardId === "asset") {
      return sortedEntries.filter(
        (entry) => entry.type === "expense" && isSavingsCategory(entry.category),
      );
    }

    return [];
  }, [monthEntries, selectedCalendarCardId]);

  const selectedCalendarSummaryTitle = useMemo(() => {
    if (!selectedCalendarCardId) return calendarDetailTitle;
    if (selectedCalendarCardId !== "income" && selectedCalendarCardId !== "asset") {
      return calendarDetailTitle;
    }

    const suffix = isSharedWorkspace ? "" : ` · ${selectedParticipantLabel}`;

    if (selectedCalendarCardId === "income") {
      return `${monthLabel} 수입 내역${suffix}`;
    }
    return `${monthLabel} 자산 내역${suffix}`;
  }, [
    calendarDetailTitle,
    isSharedWorkspace,
    monthLabel,
    selectedCalendarCardId,
    selectedParticipantLabel,
  ]);

  const daySummary = useMemo(() => {
    return monthEntries.reduce<
      Record<
        string,
        { income: number; expense: number; saving: number; settlement: number }
      >
    >((acc, entry) => {
      const target = acc[entry.date] || {
        income: 0,
        expense: 0,
        saving: 0,
        settlement: 0,
      };
      if (entry.type === "income") target.income += entry.amount;
      if (entry.type === "expense" && isCardSettlementEntry(entry)) {
        target.settlement += entry.amount;
      } else if (entry.type === "expense" && !isWelfareEntry(entry)) {
        // 복지카드 지출은 캘린더 일별 총액에서 제외, 저축은 지출과 분리 표시
        if (isSavingsCategory(entry.category)) {
          target.saving += entry.amount;
        } else {
          target.expense += entry.amount;
        }
      }
      acc[entry.date] = target;
      return acc;
    }, {});
  }, [monthEntries]);

  const calendarDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(currentMonth), { weekStartsOn: 0 });
    const end = endOfWeek(endOfMonth(currentMonth), { weekStartsOn: 0 });
    return eachDayOfInterval({ start, end });
  }, [currentMonth]);

  const monthlyBoardColumns = useMemo(() => {
    const columnDefs = [
      {
        id: "living",
        title: "생활비",
        description: "식비, 의료, 약국, 생활 구독",
        matches: (entry: ResolvedAccountEntry) =>
          entry.type === "expense" &&
          !isCardSettlementEntry(entry) &&
          getRepresentativeExpenseCategory(entry.category) === "생활비",
      },
      {
        id: "gathering",
        title: "모임비",
        description: "모임, 회식, 회비, 친목",
        matches: (entry: ResolvedAccountEntry) =>
          entry.type === "expense" &&
          !isCardSettlementEntry(entry) &&
          getRepresentativeExpenseCategory(entry.category) === "모임비",
      },
      {
        id: "fixed",
        title: "고정비",
        description: "공과금, 보험, 통신",
        matches: (entry: ResolvedAccountEntry) =>
          entry.type === "expense" &&
          !isCardSettlementEntry(entry) &&
          isFixedExpenseCategory(entry.category),
      },
      {
        id: "move",
        title: "이동/차량",
        description: "택시, 주차, 통행료, 교통카드",
        matches: (entry: ResolvedAccountEntry) =>
          entry.type === "expense" &&
          !isCardSettlementEntry(entry) &&
          getRepresentativeExpenseCategory(entry.category) === "이동/차량",
      },
      {
        id: "exercise",
        title: "운동",
        description: "테니스, 헬스, 필라테스, 수영",
        matches: (entry: ResolvedAccountEntry) =>
          entry.type === "expense" &&
          !isCardSettlementEntry(entry) &&
          getRepresentativeExpenseCategory(entry.category) === "운동",
      },
      {
        id: "shopping",
        title: "쇼핑/여가",
        description: "쇼핑, 여행, 취향 소비",
        matches: (entry: ResolvedAccountEntry) =>
          entry.type === "expense" &&
          !isCardSettlementEntry(entry) &&
          getRepresentativeExpenseCategory(entry.category) === "쇼핑/여가",
      },
      {
        id: "special",
        title: "특별/기타",
        description: "선물, 이벤트, 기타 지출",
        matches: (entry: ResolvedAccountEntry) =>
          entry.type === "expense" &&
          !isCardSettlementEntry(entry) &&
          getRepresentativeExpenseCategory(entry.category) === "특별/기타",
      },
      {
        id: "asset",
        title: "자산/저축",
        description: "예금, 적금, 투자",
        matches: (entry: ResolvedAccountEntry) =>
          entry.type === "expense" && isSavingsCategory(entry.category),
      },
      {
        id: "income",
        title: "수입",
        description: "입금, 월급, 환급",
        matches: (entry: ResolvedAccountEntry) => entry.type === "income",
      },
    ];

    return columnDefs.map((columnDef) => {
      const columnEntries = monthEntries
        .filter((entry) => columnDef.matches(entry))
        .sort(compareResolvedEntriesDesc);
      return {
        id: columnDef.id,
        title: columnDef.title,
        description: columnDef.description,
        entries: columnEntries,
        totalAmount: columnEntries.reduce(
          (sum, entry) => sum + entry.amount,
          0,
        ),
        cards: columnEntries.map((entry) => ({ amount: entry.amount })),
      };
    });
  }, [monthEntries]);

  const boardSummaryCards = useMemo(
    () =>
      monthlyBoardColumns.map((column) => ({
        id: column.id,
        label: column.title,
        amount: column.totalAmount,
        count: column.cards.length,
        description: column.description,
      })),
    [monthlyBoardColumns],
  );

  const cardCompanySummary = useMemo(() => {
    const paymentGroupOrder: Record<PaymentType, number> = {
      card: 0,
      check_card: 1,
      cash: 2,
    };
    const grouped = monthEntriesAllCategories.reduce<
      Record<
        string,
        {
          id: string;
          label: string;
          paymentGroup: PaymentType;
          amount: number;
          benefitExcludedAmount: number;
          // 현재 카테고리 필터에 해당하는 이 카드의 사용액 (막대 오버레이용)
          filteredAmount: number;
          count: number;
          cardCount: number;
          checkCardCount: number;
          cashCount: number;
        }
      >
    >((acc, entry) => {
      if (entry.type !== "expense") return acc;
      if (isSavingsCategory(entry.category)) return acc;
      if (isCardSettlementEntry(entry)) return acc;
      // 복지카드(cardCompany="복지카드")는 결제수단별 사용액엔 자기 막대로 노출한다.
      // (예산·소비지출·지출 총액·카드 실적에서는 별도로 제외됨 — "복지카드 사용"은 사용 추적용)

      const paymentGroup = entry.payment;
      const label =
        paymentGroup === "cash"
          ? "현금"
          : entry.cardCompany.trim() ||
            (paymentGroup === "check_card" ? "기타 체크카드" : "기타 카드");
      const id = `${paymentGroup}:${label}`;

      if (!acc[id]) {
        acc[id] = {
          id,
          label,
          paymentGroup,
          amount: 0,
          benefitExcludedAmount: 0,
          filteredAmount: 0,
          count: 0,
          cardCount: 0,
          checkCardCount: 0,
          cashCount: 0,
        };
      }

      acc[id].amount += entry.amount;
      if (entry.benefitExcluded) {
        acc[id].benefitExcludedAmount += entry.amount;
      }
      if (categoryFilter !== "all" && matchesEntryFilter(entry)) {
        acc[id].filteredAmount += entry.amount;
      }
      acc[id].count += 1;

      if (paymentGroup === "cash") {
        acc[id].cashCount += 1;
      } else if (paymentGroup === "check_card") {
        acc[id].checkCardCount += 1;
      } else {
        acc[id].cardCount += 1;
      }

      return acc;
    }, {});

    return Object.values(grouped).sort(
      (a, b) =>
        paymentGroupOrder[a.paymentGroup] - paymentGroupOrder[b.paymentGroup] ||
        b.amount - a.amount ||
        a.label.localeCompare(b.label, "ko-KR"),
    );
  }, [monthEntriesAllCategories, categoryFilter, matchesEntryFilter]);

  const selectedLedgerColumn = useMemo(
    () =>
      monthlyBoardColumns.find(
        (column) => column.id === selectedLedgerCardId,
      ) || null,
    [monthlyBoardColumns, selectedLedgerCardId],
  );

  const sortedMonthDetailEntries = useMemo(
    () => monthEntries.slice().sort(compareResolvedEntriesDesc),
    [monthEntries],
  );

  const selectedCardCompanyEntries = useMemo(
    () =>
      monthEntries
        .slice()
        .sort(compareResolvedEntriesDesc)
        .filter((entry) => {
          if (entry.type !== "expense") return false;
          if (isSavingsCategory(entry.category)) return false;
          if (isCardSettlementEntry(entry)) return false;
          // 복지카드 행을 눌렀을 때 상세 내역이 보이도록 여기선 제외하지 않는다.

          const label =
            entry.payment === "cash"
              ? "현금"
              : entry.cardCompany.trim() ||
                (entry.payment === "check_card" ? "기타 체크카드" : "기타 카드");
          const id = `${entry.payment}:${label}`;

          return id === selectedCardCompany;
        }),
    [monthEntries, selectedCardCompany],
  );
  const selectedCardCompanySummary = useMemo(
    () => cardCompanySummary.find((entry) => entry.id === selectedCardCompany) || null,
    [cardCompanySummary, selectedCardCompany],
  );

  const ledgerDetailBaseEntries = selectedCardCompany
    ? selectedCardCompanyEntries
    : selectedLedgerColumn?.entries || sortedMonthDetailEntries;

  const ledgerDetailSourceEntries = useMemo(() => {
    if (!selectedExpenseMemberName) {
      return ledgerDetailBaseEntries;
    }

    return ledgerDetailBaseEntries.filter(
      (entry) => (entry.member || defaultMember) === selectedExpenseMemberName,
    );
  }, [defaultMember, ledgerDetailBaseEntries, selectedExpenseMemberName]);

  const ledgerDetailEntries = useMemo(
    () =>
      ledgerDetailSourceEntries.filter(
        (entry) => !(entry.type === "expense" && isSavingsCategory(entry.category)),
      ),
    [ledgerDetailSourceEntries],
  );

  const ledgerDetailAssetEntries = useMemo(
    () =>
      ledgerDetailSourceEntries.filter(
        (entry) => entry.type === "expense" && isSavingsCategory(entry.category),
      ),
    [ledgerDetailSourceEntries],
  );

  const ledgerDetailTitle = selectedCardCompany
    ? selectedCardCompanySummary?.paymentGroup === "cash"
      ? `${monthLabel} 현금 내역${selectedExpenseMemberName ? ` · ${selectedExpenseMemberName}` : ""}`
      : `${monthLabel} ${selectedCardCompanySummary?.label || ""} ${paymentLabel(selectedCardCompanySummary?.paymentGroup || "card")} 내역${selectedExpenseMemberName ? ` · ${selectedExpenseMemberName}` : ""}`
    : selectedLedgerColumn
      ? `${monthLabel} ${selectedLedgerColumn.title} 내역${selectedExpenseMemberName ? ` · ${selectedExpenseMemberName}` : ""}`
      : `${monthLabel} 전체 내역${selectedExpenseMemberName ? ` · ${selectedExpenseMemberName}` : ""}`;

  // 문장등록의 "자주 쓰는 결제" 버튼 (최근 많이 쓴 결제 수단 5개)
  const frequentPaymentTokens = useMemo(
    () => getFrequentPaymentTokens(entriesWithPermissions),
    [entriesWithPermissions],
  );

  const existingEntryDuplicateKeys = useMemo(
    () =>
      new Set(
        entriesWithPermissions.map((entry) =>
          getAccountEntryDuplicateKey(entry),
        ),
      ),
    [entriesWithPermissions],
  );

  const onMonthMove = (diff: number) => {
    const next = startOfMonth(addMonths(currentMonth, diff));
    setCurrentMonth(next);
    setSelectedDate(toIsoDate(next));
    setSelectedCalendarCardId(null);
  };

  const onMonthSelect = (value: string) => {
    const [yearText, monthText] = value.split("-");
    const nextYear = Number(yearText);
    const nextMonthIndex = Number(monthText) - 1;
    if (!Number.isInteger(nextYear) || !Number.isInteger(nextMonthIndex)) {
      return;
    }

    const next = startOfMonth(new Date(nextYear, nextMonthIndex, 1));
    setCurrentMonth(next);
    setSelectedDate(toIsoDate(next));
    setSelectedCalendarCardId(null);
  };

  const onDashboardMonthSelect = (monthNumber: number) => {
    const next = startOfMonth(new Date(currentYear, monthNumber - 1, 1));
    setCurrentMonth(next);
    setSelectedDate(toIsoDate(next));
    setSelectedCalendarCardId(null);
  };

  const annualDetailQuery = useMemo(() => {
    const params = new URLSearchParams({
      year: selectedYear,
      workspaceId: workspace.id,
      view: viewMode,
    });

    if (
      workspace.type === "shared" &&
      selectedParticipantId !== ALL_PARTICIPANTS_ID
    ) {
      params.set("memberId", selectedParticipantId);
    }

    return params;
  }, [
    selectedParticipantId,
    selectedYear,
    viewMode,
    workspace.id,
    workspace.type,
  ]);

  const entryActions = (entry: ResolvedAccountEntry) => {
    if (workspace.type === "personal") {
      if (entry.readonly || shareTargets.length === 0) {
        return [];
      }

      return shareTargets.map((target) => {
        const shared = isEntryShared(entry.id, target.id);

        if (shared) {
          return {
            label: `${target.name} 공유 해제`,
            active: true,
            onClick: () => onToggleShare(entry.id, target.id),
          };
        }

        return {
          label: `${target.name} 공유`,
          onClick: () =>
            setShareConfirmState({
              entryId: entry.id,
              targetWorkspaceId: target.id,
              targetWorkspaceName: target.name,
            }),
        };
      });
    }

    if (workspace.type === "shared" && entry.source === "shared_link") {
      if (entry.createdByUserId !== currentUserId) {
        return [];
      }

      return [
        {
          label: "공유 해제",
          onClick: () =>
            onToggleShare(
              entry.id,
              entry.linkedTargetWorkspaceId || workspace.id,
            ),
        },
      ];
    }

    return [];
  };

  const handleDeleteEntry = async (entryId: string) => {
    const targetEntry = entries.find((entry) => entry.id === entryId) || null;
    const fixedTemplateId = extractFixedExpenseTemplateId(targetEntry?.rawText);

    // 일반 항목: 바로 삭제
    if (!fixedTemplateId) {
      await Promise.resolve(onDeleteEntry(entryId));
      return;
    }

    // 정기 반복 항목(고정비·정기저축)은 템플릿이 매달 자동 생성하므로 삭제 범위를 선택받는다.
    const label =
      targetEntry?.item ||
      targetEntry?.subCategory ||
      targetEntry?.merchant ||
      "이 항목";

    // 1) 이번 달부터 이후(반복 해제) — 지난 달 기록은 유지
    const thisAndAfter = await openConfirm(
      `‘${label}’은 매달 자동 생성되는 정기 반복 항목이에요.\n\n확인 · 이번 달부터 이후 삭제 (반복 해제, 지난 달 기록은 유지)\n취소 · 전체 삭제 여부 확인`,
    );
    if (thisAndAfter) {
      await Promise.resolve(onDeleteEntry(entryId));
      removeFixedExpenseTemplate(fixedTemplateId);
      return;
    }

    // 2) 전체(지난 달 포함) 삭제 — 취소하면 아무것도 안 함
    const deleteAll = await openConfirm(
      `지난 달 포함 ‘${label}’ 전체 기록을 삭제할까요?\n\n확인 · 전체 삭제 (반복 해제)\n취소 · 삭제 안 함`,
    );
    if (deleteAll) {
      const occurrences = entries.filter(
        (entry) =>
          !entry.readonly &&
          extractFixedExpenseTemplateId(entry.rawText) === fixedTemplateId,
      );
      for (const occurrence of occurrences) {
        await Promise.resolve(onDeleteEntry(occurrence.id));
      }
      removeFixedExpenseTemplate(fixedTemplateId);
    }
  };

  return (
    <StPage>
      <WorkspaceHeader
        title={workspaceTitle}
        monthLabel={monthLabel}
        monthValue={monthValue}
        onBack={onBack}
        onMonthMove={onMonthMove}
        onMonthSelect={onMonthSelect}
        rightSlot={
          <StHeaderRightSlot>
            {investmentAccounts.length > 0 ? (
              <StStockMenuWrap>
                <StStockShortcut
                  type="button"
                  title="주식 포트폴리오"
                  aria-label="주식 포트폴리오"
                  aria-expanded={stockMenuOpen}
                  onClick={() => {
                    if (investmentAccounts.length === 1) {
                      openStockAccount(investmentAccounts[0].id);
                    } else {
                      setStockMenuOpen((prev) => !prev);
                    }
                  }}
                >
                  <StStockIcon>
                    <ShowChartRoundedIcon fontSize="inherit" />
                  </StStockIcon>
                  <StStockLabel>주식</StStockLabel>
                </StStockShortcut>
                {stockMenuOpen ? (
                  <>
                    <StStockMenuOverlay
                      onClick={() => setStockMenuOpen(false)}
                    />
                    <StStockMenu>
                      {investmentAccounts.map((account) => (
                        <StStockMenuItem
                          key={account.id}
                          type="button"
                          onClick={() => {
                            setStockMenuOpen(false);
                            openStockAccount(account.id);
                          }}
                        >
                          📈 {account.name}
                        </StStockMenuItem>
                      ))}
                    </StStockMenu>
                  </>
                ) : null}
              </StStockMenuWrap>
            ) : null}
            <StTabsFill>
              <ViewModeTabs viewMode={viewMode} onChangeViewMode={setViewMode} />
            </StTabsFill>
          </StHeaderRightSlot>
        }
      />
      <StContentWrap>
        {registerModal.isRegisterModalOpen ? (
          <NaturalInputSection
            mode={registerModal.registerMode}
            currentMonth={currentMonth}
            monthEntriesCount={displayMonthEntries.length}
            naturalInput={registerModal.naturalInput}
            naturalPreview={registerModal.naturalPreview}
            isExtractingImage={registerModal.isExtractingImage}
            ocrErrorMessage={registerModal.ocrErrorMessage}
            ocrFileName={registerModal.ocrFileName}
            extractedImageEntries={registerModal.extractedImageEntries}
            existingEntryDuplicateKeys={existingEntryDuplicateKeys}
            formatAmount={formatAmount}
            formatPreviewDate={formatPreviewDate}
            paymentLabel={paymentLabel}
            onCloseModal={registerModal.closeRegisterModal}
            onChangeInput={registerModal.setNaturalInput}
            onSelectImageFile={registerModal.extractEntriesFromImage}
            onSaveImageEntries={registerModal.saveExtractedImageEntries}
            onClearImageEntries={registerModal.clearExtractedImageEntries}
            onSubmit={registerModal.submitNaturalInput}
            paymentTokens={frequentPaymentTokens}
          />
        ) : null}

        {viewMode !== "board" ? (
          <EntrySearchBar
            query={searchQuery}
            onChangeQuery={setSearchQuery}
            category={categoryFilter}
            onChangeCategory={setCategoryFilter}
            matchCount={filterMatchTotal.count}
            totalAmount={filterMatchTotal.totalAmount}
            isFiltering={isFiltering}
            onClear={() => {
              setSearchQuery("");
              setCategoryFilter("all");
            }}
            formatAmount={formatAmount}
            results={searchResults}
            activeDate={selectedDate}
            onPickResult={jumpToDate}
          />
        ) : null}

        <WorkspacePanelsSection
          viewMode={viewMode}
          isShared={isSharedWorkspace}
          currentMonth={currentMonth}
          currentYear={currentYear}
          currentMonthIndex={currentMonthIndex}
          currentMonthKey={currentMonthKey}
          selectedDate={selectedDate}
          monthEntries={displayMonthEntries}
          monthTotals={monthTotals}
          monthPaymentTotals={monthPaymentTotals}
          cashBalance={cashBalance}
          monthSettlementTotal={monthSettlementTotal}
          monthAssetTotal={monthAssetTotal}
          selectedCalendarCardId={selectedCalendarCardId}
          listMemo={listMemoDraft}
          onChangeListMemo={setListMemoDraft}
          onSaveListMemo={saveListMemo}
          memberExpenseTotals={memberExpenseTotals}
          selectedExpenseMemberName={selectedExpenseMemberName}
          onSelectExpenseMember={(memberName) => {
            setSelectedExpenseMemberName((current) =>
              current === memberName ? null : memberName,
            );
          }}
          monthCategorySummary={monthCategorySummary}
          cardCompanySummary={cardCompanySummary}
          categoryFilterLabel={categoryFilterLabel}
          selectedCardCompany={selectedCardCompany}
          onSelectCardCompany={(cardCompany) => {
            setSelectedCardCompany((current) =>
              current === cardCompany ? null : cardCompany,
            );
            setSelectedLedgerCardId(null);
          }}
          onOpenIncomeYearly={() =>
            router.push(
              `/account-book/annual?kind=income&${annualDetailQuery.toString()}`,
            )
          }
          onOpenExpenseYearly={() =>
            router.push(
              `/account-book/annual?kind=expense&${annualDetailQuery.toString()}`,
            )
          }
          onOpenAssetYearly={() =>
            router.push(
              `/account-book/annual?kind=asset&${annualDetailQuery.toString()}`,
            )
          }
          formatAmount={formatAmount}
          boardSummaryCards={boardSummaryCards}
          selectedLedgerCardId={selectedLedgerCardId}
          onSelectLedgerCard={(cardId) => {
            setSelectedCardCompany(null);
            setSelectedLedgerCardId((current) =>
              current === cardId ? null : cardId,
            );
          }}
          ledgerDetailTitle={ledgerDetailTitle}
          ledgerDetailEntries={ledgerDetailEntries}
          ledgerDetailAssetEntries={ledgerDetailAssetEntries}
          annualSavingGoal={annualSavingGoal}
          monthlyBudget={monthlyBudget}
          onChangeAnnualSavingGoal={onChangeAnnualSavingGoal}
          onChangeMonthlyBudget={onChangeMonthlyBudget}
          dashboardRows={dashboardRows}
          monthlyReview={monthlyReview}
          reviewGroupMode={reviewGroupMode}
          onChangeReviewGroupMode={setReviewGroupMode}
          onSelectBoardMonth={onDashboardMonthSelect}
          calendarDays={calendarDays}
          daySummary={daySummary}
          toIsoDate={toIsoDate}
          onSelectDate={(date) => {
            setSelectedCalendarCardId(null);
            setSelectedDate(date);
          }}
          calendarDetailTitle={selectedCalendarSummaryTitle}
          selectedDateEntries={
            isCalendarSummaryDetailActive
              ? selectedCalendarSummaryEntries
              : selectedDateEntries
          }
          selectedDateAssetEntries={selectedDateAssetEntries}
          onOpenAdd={() => entryForm.openFormModal({ date: selectedDate })}
          onOpenNaturalAdd={() =>
            registerModal.openNaturalRegisterForDate(selectedDate)
          }
          onOpenNaturalRegisterForDate={registerModal.openNaturalRegisterForDate}
          onSelectCalendarCard={(cardId) =>
            setSelectedCalendarCardId((current) =>
              current === cardId ? null : cardId,
            )
          }
          onEdit={(entry) => {
            setSelectedCalendarCardId(null);
            entryForm.openEditModal(entry);
          }}
          onCopy={entryForm.openCopyModal}
          onDelete={handleDeleteEntry}
          entryActions={entryActions}
          paymentLabel={paymentLabel}
          isCalendarIncomeAmountHidden={isCalendarIncomeAmountHidden}
          onToggleCalendarIncomeAmountHidden={() =>
            setIsCalendarIncomeAmountHidden((current) => !current)
          }
          hiddenCalendarAmountCardIds={hiddenCalendarAmountCardIds}
          onToggleCalendarAmountCard={(cardId) =>
            setHiddenCalendarAmountCardIds((current) =>
              current.includes(cardId)
                ? current.filter((value) => value !== cardId)
                : [...current, cardId],
            )
          }
        />
      </StContentWrap>

      {shareConfirmState ? (
        <ShareConfirmDialog
          targetWorkspaceName={shareConfirmState.targetWorkspaceName}
          onCancel={() => setShareConfirmState(null)}
          onConfirm={async () => {
            const target = shareConfirmState;
            setShareConfirmState(null);
            await onToggleShare(target.entryId, target.targetWorkspaceId);
          }}
        />
      ) : null}

      <EntryFormModal
        isOpen={entryForm.isFormModalOpen}
        isEditing={Boolean(entryForm.editingEntryId)}
        selectedDate={selectedDate}
        member={entryForm.member}
        memberOptions={memberNames.length > 0 ? memberNames : [MEMBER_FALLBACK]}
        type={entryForm.type}
        category={entryForm.category}
        subCategory={entryForm.subCategory}
        amount={entryForm.amount}
        payment={entryForm.payment}
        cardCompany={entryForm.cardCompany}
        memo={entryForm.memo}
        quickInput={entryForm.quickInput}
        categoryOptions={entryForm.categoryOptions}
        categoryDetailOptions={entryDetailOptions}
        cardCompanyOptions={entryForm.cardCompanyOptions}
        recurringAvailable={isSavingsCategory(entryForm.category)}
        recurring={entryForm.recurring}
        onToggleRecurring={entryForm.setRecurring}
        cashReceipt={entryForm.cashReceipt}
        onSetCashReceipt={entryForm.setCashReceipt}
        benefitExcluded={entryForm.benefitExcluded}
        onSetBenefitExcluded={entryForm.setBenefitExcluded}
        onClose={entryForm.closeFormModal}
        onSetDate={setSelectedDate}
        onSetType={entryForm.handleTypeChange}
        onSetMember={entryForm.setMember}
        onSetCategory={entryForm.handleCategoryChange}
        onSetSubCategory={entryForm.setSubCategory}
        onSetAmount={entryForm.setAmount}
        onSetPayment={entryForm.handlePaymentChange}
        onSetCardCompany={entryForm.setCardCompany}
        onSetMemo={entryForm.setMemo}
        onSetQuickInput={entryForm.setQuickInput}
        onApplyQuickInput={entryForm.applyQuickInput}
        onSubmit={entryForm.onSubmitEntry}
      />
    </StPage>
  );
}
