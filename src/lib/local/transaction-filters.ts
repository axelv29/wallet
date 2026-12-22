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

export type TransactionSortColumn =
  "date" | "amount" | "payee" | "categoryName" | "account";

export interface TransactionViewSort {
  column: TransactionSortColumn;
  direction: "asc" | "desc";
}

export interface FilteredTransactions {
  rows: LocalTransaction[];
  childrenByParent: Record<string, LocalTransaction[]>;
  incomeMinor: number;
  expenseMinor: number;
  netMinor: number;
  /** Movimientos omitidos del total por falta de tasa de cambio. */
  unconvertedCount: number;
}

export function filterAndSortTransactions(
  data: LocalWalletData,
  filters: TransactionViewFilters,
  sort: TransactionViewSort = { column: "date", direction: "desc" }
): FilteredTransactions {
  const search = (filters.search ?? "").trim().toLowerCase();
  let range: { start: string; end: string } | null = null;
  if (filters.mode === "month" && filters.month) {
    try {
      range = monthRange(filters.month);
    } catch {
      range = null;
    }
  } else if (filters.mode === "range") {
    range = {
      start: filters.from || "0000-01-01",
      end: filters.to || "9999-12-31",
    };
  }

  const targetCurrency = data.settings.currency as SupportedCurrency;
  const rates = data.settings.rates;
  let incomeMinor = 0;
  let expenseMinor = 0;
  let unconvertedCount = 0;

  const rows = data.transactions.filter((tx) => {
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
    return true;
  });

  const sorted = [...rows].sort((a, b) => {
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

  const childrenByParent: Record<string, LocalTransaction[]> = {};
  for (const tx of data.transactions) {
    if (!tx.splitParentId) continue;
    const list = childrenByParent[tx.splitParentId] ?? [];
    list.push(tx);
    childrenByParent[tx.splitParentId] = list;
  }
  for (const list of Object.values(childrenByParent)) {
    list.sort((a, b) => a.date.localeCompare(b.date));
  }

  return {
    rows: sorted,
    childrenByParent,
    incomeMinor,
    expenseMinor,
    netMinor: incomeMinor - expenseMinor,
    unconvertedCount,
  };
}
