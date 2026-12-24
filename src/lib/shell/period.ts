import { monthRange } from "@/lib/domain/dates";
import type { DashboardPeriod } from "@/lib/local/dashboard";
import { addMonths, todayIso } from "@/lib/local/credit-card";
import type { TransactionInitialFilters } from "@/lib/local/transaction-filters";
import { getPeriodRange } from "@/lib/local/dashboard";

export type ShellPeriodPreset =
  | "all"
  | "this_month"
  | "prev_month"
  | "next_month"
  | "last_3_months"
  | "last_6_months"
  | "custom";

export const SHELL_PERIOD_OPTIONS: {
  value: ShellPeriodPreset;
  label: string;
}[] = [
  { value: "this_month", label: "Este mes" },
  { value: "prev_month", label: "Mes anterior" },
  { value: "next_month", label: "Próximo mes" },
  { value: "last_3_months", label: "Últimos 3 meses" },
  { value: "last_6_months", label: "Últimos 6 meses" },
  { value: "all", label: "Todos" },
];

export function periodFromPreset(
  preset: Exclude<ShellPeriodPreset, "custom">,
  todayMonth: string
): DashboardPeriod {
  switch (preset) {
    case "this_month":
      return { type: "month", month: todayMonth };
    case "prev_month":
      return { type: "month", month: addMonths(todayMonth, -1) };
    case "next_month":
      return { type: "month", month: addMonths(todayMonth, 1) };
    case "last_3_months":
      return { type: "3m" };
    case "last_6_months":
      return { type: "6m" };
    case "all":
      return { type: "all" };
  }
}

/**
 * Devuelve el preset activo de la sidebar, o null si el período es un mes
 * arbitrario elegido desde los controles del dashboard.
 */
export function presetOfPeriod(
  period: DashboardPeriod,
  todayMonth: string
): ShellPeriodPreset | null {
  if (period.type === "all") return "all";
  if (period.type === "3m") return "last_3_months";
  if (period.type === "6m") return "last_6_months";
  if (period.type === "range") return "custom";
  const month = period.month ?? todayMonth;
  if (month === todayMonth) return "this_month";
  if (month === addMonths(todayMonth, -1)) return "prev_month";
  if (month === addMonths(todayMonth, 1)) return "next_month";
  return null;
}

export function describePeriod(
  period: DashboardPeriod,
  today: string = todayIso()
): string {
  return getPeriodRange(period, today).label;
}

export function periodForDashboardType(
  type: DashboardPeriod["type"],
  todayMonth: string,
  range?: { from: string; to: string }
): DashboardPeriod {
  if (type === "month") return { type: "month", month: todayMonth };
  if (type === "range") {
    if (range) return { type: "range", from: range.from, to: range.to };
    const { start, end } = monthRange(todayMonth);
    return { type: "range", from: start, to: end };
  }
  return { type };
}

export function shiftPeriodMonth(
  period: DashboardPeriod,
  delta: number,
  todayMonth: string
): DashboardPeriod {
  const current =
    period.type === "month" ? (period.month ?? todayMonth) : todayMonth;
  return { type: "month", month: addMonths(current, delta) };
}

export function transactionPeriodPatch(
  period: DashboardPeriod,
  todayMonth: string,
  today: string = todayIso()
): Pick<TransactionInitialFilters, "mode" | "month" | "from" | "to"> {
  if (period.type === "month") {
    return { mode: "month", month: period.month ?? todayMonth };
  }
  if (period.type === "range") {
    return {
      mode: "range",
      from: period.from ?? "",
      to: period.to ?? period.from ?? "",
    };
  }
  if (period.type === "3m" || period.type === "6m") {
    const span = period.type === "3m" ? 3 : 6;
    return {
      mode: "range",
      from: `${addMonths(todayMonth, -(span - 1))}-01`,
      to: today,
    };
  }
  return { mode: "all" };
}

export function hasExplicitPeriodFilter(
  filters: TransactionInitialFilters | undefined
): boolean {
  if (!filters) return false;
  return Boolean(
    filters.mode || filters.month || filters.day || filters.from || filters.to
  );
}
