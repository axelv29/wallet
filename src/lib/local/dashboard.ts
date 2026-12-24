import { convertMinor, type SupportedCurrency } from "@/lib/money";
import { addMonths, currentMonth, todayIso } from "./credit-card";
import { monthRange } from "@/lib/domain/dates";
import type { LocalSettings, LocalTransaction, LocalWalletData } from "./types";

export type DashboardPeriodType = "month" | "3m" | "6m" | "range" | "all";

export interface DashboardPeriod {
  type: DashboardPeriodType;
  /** Mes YYYY-MM, usado cuando type = 'month'. */
  month?: string;
  /** Rango ISO inclusivo, usado cuando type = 'range'. */
  from?: string;
  to?: string;
}

export interface PeriodRange {
  from: string | null;
  to: string | null;
  prevFrom: string | null;
  prevTo: string | null;
  label: string;
  prevLabel: string;
}

export interface PeriodTotals {
  incomeMinor: number;
  expenseMinor: number;
  netMinor: number;
  unconvertedCount: number;
}

export interface CategorySlice {
  name: string;
  icon: string;
  amountMinor: number;
  pct: number;
  pctOfMax: number;
  prevAmountMinor: number;
  changePct: number | null;
}

export interface MonthlyPoint {
  month: string;
  label: string;
  incomeMinor: number;
  expenseMinor: number;
  savingsMinor: number;
}

export interface WeekdayAverage {
  name: string;
  amountMinor: number;
}

export interface CalendarInsights {
  month: string;
  daysInMonth: number;
  daysElapsed: number;
  pctElapsed: number;
  dailyExpenseMinor: Record<number, number>;
  totalSpendMinor: number;
  prevMonthTotalMinor: number;
  deltaPct: number | null;
  avgDailyMinor: number;
  todaySpendMinor: number;
  todayComparePct: number | null;
  projectedMinor: number;
  projDeltaPct: number | null;
  bestDay: number | null;
  bestAmountMinor: number;
  streak: number;
  daysWithExpense: number;
  weekdayAvgs: WeekdayAverage[];
  weekAvgMinor: number;
  weekendAvgMinor: number;
}

export interface DashboardResult {
  period: PeriodRange;
  totals: PeriodTotals;
  prevTotals: PeriodTotals;
  savingsPct: number;
  categories: CategorySlice[];
  monthlySeries: MonthlyPoint[];
  calendar: CalendarInsights;
  recent: LocalTransaction[];
  topExpenses: LocalTransaction[];
  topIncomes: LocalTransaction[];
  count: number;
}

const MONTH_NAMES_SHORT = [
  "Ene",
  "Feb",
  "Mar",
  "Abr",
  "May",
  "Jun",
  "Jul",
  "Ago",
  "Sep",
  "Oct",
  "Nov",
  "Dic",
];

const WEEKDAY_NAMES = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

function parseMonth(month: string): { year: number; index: number } {
  const [year, m] = month.split("-").map(Number);
  return { year, index: m - 1 };
}

function monthLabel(month: string, includeYear = false): string {
  const { year, index } = parseMonth(month);
  return MONTH_NAMES_SHORT[index] + (includeYear ? ` ${year}` : "");
}

function fullMonthLabel(month: string): string {
  const { year, index } = parseMonth(month);
  const label = new Intl.DateTimeFormat("es-UY", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, index, 1)));
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function daysInMonthOf(month: string): number {
  const { year, index } = parseMonth(month);
  return new Date(Date.UTC(year, index + 1, 0)).getUTCDate();
}

function addDaysIso(date: string, delta: number): string {
  const [y, m, d] = date.split("-").map(Number);
  const result = new Date(Date.UTC(y, m - 1, d + delta));
  return result.toISOString().slice(0, 10);
}

function diffDays(from: string, to: string): number {
  const a = Date.parse(`${from}T00:00:00Z`);
  const b = Date.parse(`${to}T00:00:00Z`);
  return Math.round((b - a) / 86_400_000);
}

export function getPeriodRange(
  period: DashboardPeriod,
  today: string = todayIso()
): PeriodRange {
  const thisMonth = today.slice(0, 7);
  if (period.type === "month") {
    const month = period.month ?? thisMonth;
    const { start, end } = monthRange(month);
    const prevMonth = addMonths(month, -1);
    const prev = monthRange(prevMonth);
    return {
      from: start,
      to: end,
      prevFrom: prev.start,
      prevTo: prev.end,
      label: fullMonthLabel(month),
      prevLabel: monthLabel(prevMonth),
    };
  }
  if (period.type === "range") {
    const from = period.from || `${thisMonth}-01`;
    const to = period.to || addDaysIso(from, 0);
    const span = Math.max(0, diffDays(from, to));
    const prevTo = addDaysIso(from, -1);
    const prevFrom = addDaysIso(prevTo, -span);
    return {
      from,
      to,
      prevFrom,
      prevTo,
      label: `${rangeDayLabel(from)} – ${rangeDayLabel(to)}`,
      prevLabel: "período anterior",
    };
  }
  if (period.type === "3m" || period.type === "6m") {
    const span = period.type === "3m" ? 3 : 6;
    const from = `${addMonths(thisMonth, -(span - 1))}-01`;
    const prevEnd = addDaysIso(from, -1);
    const duration = diffDays(from, today) + 1;
    const prevFrom = addDaysIso(prevEnd, -(duration - 1));
    return {
      from,
      to: today,
      prevFrom,
      prevTo: prevEnd,
      label: period.type === "3m" ? "Últimos 3 meses" : "Últimos 6 meses",
      prevLabel: "período anterior",
    };
  }
  return {
    from: null,
    to: null,
    prevFrom: null,
    prevTo: null,
    label: "Histórico",
    prevLabel: "",
  };
}

function rangeDayLabel(date: string): string {
  return `${date.slice(8, 10)}/${date.slice(5, 7)}/${date.slice(0, 4)}`;
}

export function convertTxMinor(
  amountMinor: number,
  currency: SupportedCurrency,
  settings: LocalSettings
): number | null {
  const target = settings.currency as SupportedCurrency;
  if (currency === target) return amountMinor;
  const rate = settings.rates[currency];
  if (rate === undefined || rate <= 0) return null;
  return convertMinor(amountMinor, rate);
}

export function dashboardTxMatches(
  data: LocalWalletData,
  tx: LocalTransaction,
  accountIds: string[] | null = null
): boolean {
  if (tx.excluded || tx.splitParentId) return false;
  const account = data.accounts.find((a) => a.id === tx.accountId);
  if (!account || account.archivedAt || account.excluded) return false;
  if (accountIds && !accountIds.includes(tx.accountId)) return false;
  // v1 excluye cuotas futuras de cuentas no-TC de los totales del dashboard
  if (
    account.type !== "credit_card" &&
    tx.installmentCount &&
    tx.installmentCount >= 2
  ) {
    const today = todayIso();
    const cumulative = (tx.installmentIndex ?? 1) > 1 && tx.date > today;
    if (cumulative) return false;
  }
  return true;
}

function inRange(tx: LocalTransaction, from: string | null, to: string | null) {
  if (from && tx.date < from) return false;
  if (to && tx.date > to) return false;
  return true;
}

export function computePeriodTotals(
  data: LocalWalletData,
  transactions: LocalTransaction[]
): PeriodTotals {
  const excludedCats = new Set(data.settings.excludedBalanceCats);
  let incomeMinor = 0;
  let expenseMinor = 0;
  let unconvertedCount = 0;
  const target = data.settings.currency as SupportedCurrency;

  for (const tx of transactions) {
    if (excludedCats.has(tx.categoryName)) continue;
    const account = data.accounts.find((a) => a.id === tx.accountId);
    const converted = convertTxMinor(
      tx.amountMinor,
      (account?.currency ?? target) as SupportedCurrency,
      data.settings
    );
    if (converted === null) {
      unconvertedCount += 1;
      continue;
    }
    if (converted > 0) incomeMinor += converted;
    else expenseMinor += Math.abs(converted);
  }
  return {
    incomeMinor,
    expenseMinor,
    netMinor: incomeMinor - expenseMinor,
    unconvertedCount,
  };
}

export function getCategoryBreakdown(
  data: LocalWalletData,
  transactions: LocalTransaction[],
  previous: LocalTransaction[],
  mode: "expense" | "income"
): CategorySlice[] {
  const excludedCats = new Set(data.settings.excludedBalanceCats);
  const target = data.settings.currency as SupportedCurrency;
  const icons = new Map(data.categories.map((c) => [c.name, c.icon]));

  function accumulate(txs: LocalTransaction[]) {
    const totals = new Map<string, number>();
    for (const tx of txs) {
      if (excludedCats.has(tx.categoryName)) continue;
      const isMatch =
        mode === "expense" ? tx.amountMinor < 0 : tx.amountMinor > 0;
      if (!isMatch) continue;
      const account = data.accounts.find((a) => a.id === tx.accountId);
      const converted = convertTxMinor(
        tx.amountMinor,
        (account?.currency ?? target) as SupportedCurrency,
        data.settings
      );
      if (converted === null) continue;
      const amount = Math.abs(converted);
      totals.set(
        tx.categoryName || "Otros",
        (totals.get(tx.categoryName || "Otros") ?? 0) + amount
      );
    }
    return totals;
  }

  const current = accumulate(transactions);
  const prev = accumulate(previous);
  const total = Array.from(current.values()).reduce((a, b) => a + b, 0);
  const max = Math.max(...current.values(), 0);

  return Array.from(current.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([name, amountMinor]) => {
      const prevAmountMinor = prev.get(name) ?? 0;
      const changePct =
        prevAmountMinor > 0
          ? ((amountMinor - prevAmountMinor) / prevAmountMinor) * 100
          : null;
      return {
        name,
        icon: icons.get(name) ?? "tag",
        amountMinor,
        pct: total > 0 ? (amountMinor / total) * 100 : 0,
        pctOfMax: max > 0 ? (amountMinor / max) * 100 : 0,
        prevAmountMinor,
        changePct,
      };
    });
}

export function getMonthlySeries(
  data: LocalWalletData,
  endMonth: string = currentMonth(),
  accountIds: string[] | null = null
): MonthlyPoint[] {
  const points: MonthlyPoint[] = [];
  const eligible = data.transactions.filter((tx) =>
    dashboardTxMatches(data, tx, accountIds)
  );
  for (let offset = -5; offset <= 0; offset++) {
    const month = addMonths(endMonth, offset);
    const { start, end } = monthRange(month);
    const totals = computePeriodTotals(
      data,
      eligible.filter((tx) => inRange(tx, start, end))
    );
    points.push({
      month,
      label: monthLabel(
        month,
        parseMonth(month).year !==
          parseMonth(addMonths(endMonth, offset - 1)).year
      ),
      incomeMinor: totals.incomeMinor,
      expenseMinor: totals.expenseMinor,
      savingsMinor: totals.netMinor,
    });
  }
  return points;
}

export function getCalendarInsights(
  data: LocalWalletData,
  month: string = currentMonth(),
  accountIds: string[] | null = null,
  today: string = todayIso()
): CalendarInsights {
  const { start, end } = monthRange(month);
  const prevMonth = addMonths(month, -1);
  const prevRange = monthRange(prevMonth);
  const excludedCats = new Set(data.settings.excludedBalanceCats);
  const target = data.settings.currency as SupportedCurrency;

  const eligible = data.transactions.filter(
    (tx) =>
      dashboardTxMatches(data, tx, accountIds) &&
      !excludedCats.has(tx.categoryName)
  );

  const amountOf = (tx: LocalTransaction) =>
    convertTxMinor(
      tx.amountMinor,
      (data.accounts.find((a) => a.id === tx.accountId)?.currency ??
        target) as SupportedCurrency,
      data.settings
    );

  const dailyExpenseMinor: Record<number, number> = {};
  const weekdayTotals = [0, 0, 0, 0, 0, 0, 0];
  const weekdayCounts = [0, 0, 0, 0, 0, 0, 0];

  for (const tx of eligible) {
    if (!inRange(tx, start, end)) continue;
    const converted = amountOf(tx);
    if (converted === null || converted >= 0) continue;
    const amount = Math.abs(converted);
    const day = Number(tx.date.slice(8, 10));
    dailyExpenseMinor[day] = (dailyExpenseMinor[day] ?? 0) + amount;
    const [y, m, d] = tx.date.split("-").map(Number);
    const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    const idx = dow === 0 ? 6 : dow - 1;
    weekdayTotals[idx] += amount;
    weekdayCounts[idx] += 1;
  }

  let prevMonthTotalMinor = 0;
  for (const tx of eligible) {
    if (!inRange(tx, prevRange.start, prevRange.end)) continue;
    const converted = amountOf(tx);
    if (converted !== null && converted < 0) {
      prevMonthTotalMinor += Math.abs(converted);
    }
  }

  const daysInMonth = daysInMonthOf(month);
  const totalSpendMinor = Object.values(dailyExpenseMinor).reduce(
    (a, b) => a + b,
    0
  );
  const daysWithExpense = Object.keys(dailyExpenseMinor).length;
  const avgDailyMinor =
    daysInMonth > 0 ? Math.round(totalSpendMinor / daysInMonth) : 0;
  const isCurrentMonth = today.slice(0, 7) === month;
  const daysElapsed = isCurrentMonth ? Number(today.slice(8, 10)) : daysInMonth;
  const pctElapsed = daysInMonth > 0 ? (daysElapsed / daysInMonth) * 100 : 0;
  const todaySpendMinor = isCurrentMonth
    ? (dailyExpenseMinor[daysElapsed] ?? 0)
    : 0;
  const projectedMinor = Math.round(avgDailyMinor * daysInMonth);

  let bestDay: number | null = null;
  let bestAmountMinor = 0;
  for (const [dayStr, amount] of Object.entries(dailyExpenseMinor)) {
    if (amount > bestAmountMinor) {
      bestAmountMinor = amount;
      bestDay = Number(dayStr);
    }
  }

  let streak = 0;
  if (isCurrentMonth) {
    for (let day = daysElapsed; day >= 1; day--) {
      if ((dailyExpenseMinor[day] ?? 0) > 0) break;
      streak += 1;
    }
    if (todaySpendMinor === 0 && streak > 0) streak -= 1;
    streak = Math.max(0, streak);
  }

  const weekdayAvgs = WEEKDAY_NAMES.map((name, i) => ({
    name,
    amountMinor:
      weekdayCounts[i] > 0
        ? Math.round(weekdayTotals[i] / weekdayCounts[i])
        : 0,
  }));
  const weekdaySum = (from: number, to: number) => {
    let sum = 0;
    let count = 0;
    for (let i = from; i <= to; i++) {
      sum += weekdayTotals[i];
      count += weekdayCounts[i];
    }
    return count > 0 ? Math.round(sum / count) : 0;
  };

  return {
    month,
    daysInMonth,
    daysElapsed,
    pctElapsed,
    dailyExpenseMinor,
    totalSpendMinor,
    prevMonthTotalMinor,
    deltaPct:
      prevMonthTotalMinor > 0
        ? ((totalSpendMinor - prevMonthTotalMinor) / prevMonthTotalMinor) * 100
        : null,
    avgDailyMinor,
    todaySpendMinor,
    todayComparePct:
      avgDailyMinor > 0
        ? ((todaySpendMinor - avgDailyMinor) / avgDailyMinor) * 100
        : null,
    projectedMinor,
    projDeltaPct:
      prevMonthTotalMinor > 0
        ? ((projectedMinor - prevMonthTotalMinor) / prevMonthTotalMinor) * 100
        : null,
    bestDay,
    bestAmountMinor,
    streak,
    daysWithExpense,
    weekdayAvgs,
    weekAvgMinor: weekdaySum(0, 4),
    weekendAvgMinor: weekdaySum(5, 6),
  };
}

export function computeDashboard(
  data: LocalWalletData,
  options: {
    period?: DashboardPeriod;
    accountIds?: string[] | null;
    chartMonth?: string;
    calendarMonth?: string;
    today?: string;
  } = {}
): DashboardResult {
  const today = options.today ?? todayIso();
  const period = getPeriodRange(options.period ?? { type: "month" }, today);
  const accountIds = options.accountIds ?? null;

  const eligible = data.transactions.filter((tx) =>
    dashboardTxMatches(data, tx, accountIds)
  );
  const currentTxs = eligible.filter((tx) =>
    inRange(tx, period.from, period.to)
  );
  const prevTxs = eligible.filter((tx) =>
    inRange(tx, period.prevFrom, period.prevTo)
  );
  const totals = computePeriodTotals(data, currentTxs);
  const prevTotals = computePeriodTotals(data, prevTxs);
  const savingsPct =
    totals.incomeMinor > 0
      ? Math.max(0, (totals.netMinor / totals.incomeMinor) * 100)
      : 0;

  const sorted = [...currentTxs].sort(
    (a, b) =>
      b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)
  );
  const excludedCats = new Set(data.settings.excludedBalanceCats);
  const visible = sorted.filter((tx) => !excludedCats.has(tx.categoryName));
  const sign = (tx: LocalTransaction) => tx.amountMinor < 0;

  return {
    period,
    totals,
    prevTotals,
    savingsPct,
    categories: getCategoryBreakdown(data, currentTxs, prevTxs, "expense"),
    monthlySeries: getMonthlySeries(
      data,
      options.chartMonth ?? today.slice(0, 7),
      accountIds
    ),
    calendar: getCalendarInsights(
      data,
      options.calendarMonth ?? today.slice(0, 7),
      accountIds,
      today
    ),
    recent: visible.slice(0, 10),
    topExpenses: visible
      .filter(sign)
      .sort((a, b) => a.amountMinor - b.amountMinor)
      .slice(0, 10),
    topIncomes: visible
      .filter((tx) => !sign(tx))
      .sort((a, b) => b.amountMinor - a.amountMinor)
      .slice(0, 10),
    count: currentTxs.length,
  };
}

export function formatDeltaText(
  current: number,
  previous: number,
  label: string
): string | undefined {
  if (!previous || previous === 0) return undefined;
  const change = ((current - previous) / Math.abs(previous)) * 100;
  const sign = change >= 0 ? "+" : "";
  return `${sign}${change.toFixed(0)}% vs ${label}`;
}
