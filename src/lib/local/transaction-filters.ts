import { monthRange } from "@/lib/domain/dates";
import { convertMinor, type SupportedCurrency } from "@/lib/money";
import { accountLabel, getAccountCurrency } from "./adapters";
import type { LocalTransaction, LocalWalletData } from "./types";

export interface TransactionViewFilters {
  mode: "month" | "range" | "all";
  month?: string;
  from?: string;
  to?: string;
  accountId?: string;
  categoryName?: string;
  tag?: string;
  sign?: "all" | "expense" | "income";
  search?: string;
  includeExcluded?: boolean;
  showFuture?: boolean;
}

export type TransactionInitialFilters = Partial<TransactionViewFilters> & {
  day?: string;
};

export type TransactionSortColumn =
  "date" | "amount" | "payee" | "categoryName" | "account";

export interface TransactionViewSort {
  column: TransactionSortColumn;
  direction: "asc" | "desc";
}

export interface TransactionTotals {
  incomeMinor: number;
  expenseMinor: number;
  netMinor: number;
  /** Movimientos omitidos del total por falta de tasa de cambio. */
  unconvertedCount: number;
}

export interface FilteredTransactions extends TransactionTotals {
  rows: LocalTransaction[];
  childrenByParent: Record<string, LocalTransaction[]>;
}

export const DEFAULT_TRANSACTION_SORT: TransactionViewSort = {
  column: "date",
  direction: "desc",
};

export function createTransactionViewFilters({
  todayMonth,
  showFuture,
  initial,
}: {
  todayMonth: string;
  showFuture: boolean;
  initial?: TransactionInitialFilters;
}): TransactionViewFilters {
  return {
    mode: initial?.day ? "range" : (initial?.mode ?? "month"),
    month: initial?.month ?? todayMonth,
    from: initial?.day ?? initial?.from ?? "",
    to: initial?.day ?? initial?.to ?? "",
    accountId: initial?.accountId ?? "",
    categoryName: initial?.categoryName ?? "",
    tag: initial?.tag ?? "",
    sign: initial?.sign ?? "all",
    search: initial?.search ?? "",
    includeExcluded: initial?.includeExcluded ?? false,
    showFuture: initial?.showFuture ?? showFuture,
  };
}

export function createResetTransactionFilters(
  todayMonth: string,
  showFuture: boolean
): TransactionViewFilters {
  return createTransactionViewFilters({ todayMonth, showFuture });
}

export function shouldShowFiltersInitially(
  initial?: TransactionInitialFilters
): boolean {
  return Boolean(
    initial?.accountId ||
    initial?.categoryName ||
    initial?.tag ||
    initial?.day ||
    initial?.month ||
    initial?.search
  );
}

export function countActiveFilters(
  filters: TransactionViewFilters,
  todayMonth: string
): number {
  let count = 0;
  if (filters.mode !== "month" || filters.month !== todayMonth) count += 1;
  if (filters.accountId) count += 1;
  if (filters.categoryName) count += 1;
  if (filters.tag) count += 1;
  if (filters.sign && filters.sign !== "all") count += 1;
  if (filters.includeExcluded) count += 1;
  if (filters.showFuture === false) count += 1;
  return count;
}

export function nextTransactionSort(
  current: TransactionViewSort,
  column: TransactionSortColumn
): TransactionViewSort {
  if (current.column === column) {
    return {
      column,
      direction: current.direction === "asc" ? "desc" : "asc",
    };
  }
  return {
    column,
    direction: column === "date" ? "desc" : "asc",
  };
}

function resolveFilterRange(
  filters: TransactionViewFilters
): { start: string; end: string } | null {
  if (filters.mode === "month" && filters.month) {
    try {
      return monthRange(filters.month);
    } catch {
      return null;
    }
  }
  if (filters.mode === "range") {
    return {
      start: filters.from || "0000-01-01",
      end: filters.to || "9999-12-31",
    };
  }
  return null;
}

export function filterTransactions(
  data: LocalWalletData,
  filters: TransactionViewFilters
): LocalTransaction[] {
  const search = (filters.search ?? "").trim().toLowerCase();
  const range = resolveFilterRange(filters);

  return data.transactions.filter((tx) => {
    if (tx.splitParentId) return false;
    if (!filters.includeExcluded && tx.excluded) return false;
    if (range && (tx.date < range.start || tx.date > range.end)) return false;
    if (filters.accountId && tx.accountId !== filters.accountId) return false;
    if (filters.categoryName && tx.categoryName !== filters.categoryName) {
      return false;
    }
    if (filters.tag && !tx.tags.includes(filters.tag)) return false;
    if (filters.sign === "expense" && tx.amountMinor >= 0) return false;
    if (filters.sign === "income" && tx.amountMinor <= 0) return false;

    // Los movimientos futuros (cuotas) se ocultan cuando el usuario lo desactiva.
    if (
      filters.showFuture === false &&
      tx.installmentIndex !== null &&
      tx.installmentCount !== null &&
      tx.installmentIndex > 1
    ) {
      return false;
    }

    if (search) {
      const account = accountLabel(data, tx.accountId).toLowerCase();
      const haystack = [
        tx.payee,
        tx.notes,
        tx.categoryName,
        account,
        ...tx.tags,
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(search)) return false;
    }

    return true;
  });
}

export function sortTransactions(
  data: LocalWalletData,
  rows: LocalTransaction[],
  sort: TransactionViewSort = DEFAULT_TRANSACTION_SORT
): LocalTransaction[] {
  return [...rows].sort((a, b) => {
    let cmp = 0;
    switch (sort.column) {
      case "date":
        cmp = a.date.localeCompare(b.date);
        break;
      case "amount":
        cmp = a.amountMinor - b.amountMinor;
        break;
      case "payee":
        cmp = a.payee.localeCompare(b.payee, "es");
        break;
      case "categoryName":
        cmp = a.categoryName.localeCompare(b.categoryName, "es");
        break;
      case "account":
        cmp = accountLabel(data, a.accountId).localeCompare(
          accountLabel(data, b.accountId),
          "es"
        );
        break;
    }
    if (cmp === 0) cmp = a.createdAt.localeCompare(b.createdAt);
    return sort.direction === "asc" ? cmp : -cmp;
  });
}

export function computeTransactionTotals(
  rows: LocalTransaction[],
  data: LocalWalletData
): TransactionTotals {
  const targetCurrency = data.settings.currency as SupportedCurrency;
  const rates = data.settings.rates;
  let incomeMinor = 0;
  let expenseMinor = 0;
  let unconvertedCount = 0;

  for (const tx of rows) {
    const nativeCurrency = getAccountCurrency(data, tx.accountId);
    const converted =
      nativeCurrency === targetCurrency
        ? tx.amountMinor
        : rates[nativeCurrency] !== undefined
          ? convertMinor(tx.amountMinor, rates[nativeCurrency]!)
          : null;
    if (converted !== null) {
      if (converted >= 0) incomeMinor += converted;
      else expenseMinor += Math.abs(converted);
    } else {
      unconvertedCount += 1;
    }
  }

  return {
    incomeMinor,
    expenseMinor,
    netMinor: incomeMinor - expenseMinor,
    unconvertedCount,
  };
}

export function groupSplitChildren(
  transactions: LocalTransaction[]
): Record<string, LocalTransaction[]> {
  const childrenByParent: Record<string, LocalTransaction[]> = {};
  for (const tx of transactions) {
    if (!tx.splitParentId) continue;
    const list = childrenByParent[tx.splitParentId] ?? [];
    list.push(tx);
    childrenByParent[tx.splitParentId] = list;
  }
  for (const list of Object.values(childrenByParent)) {
    list.sort((a, b) => a.date.localeCompare(b.date));
  }
  return childrenByParent;
}

export function filterAndSortTransactions(
  data: LocalWalletData,
  filters: TransactionViewFilters,
  sort: TransactionViewSort = DEFAULT_TRANSACTION_SORT
): FilteredTransactions {
  const rows = sortTransactions(data, filterTransactions(data, filters), sort);
  const totals = computeTransactionTotals(rows, data);

  return {
    rows,
    childrenByParent: groupSplitChildren(data.transactions),
    ...totals,
  };
}
