import { monthRange } from "@/lib/domain/dates";
import { convertMinor, type SupportedCurrency } from "@/lib/money";
import { accountLabel, getAccountCurrency } from "./adapters";
import { getTransactionPeriod } from "./credit-card";
import type { LocalAccount, LocalTransaction, LocalWalletData } from "./types";

export interface TransactionViewFilters {
  mode: "month" | "range" | "all";
  month?: string;
  from?: string;
  to?: string;
  accountId?: string;
  accountIds?: string[];
  accountTypes?: string[];
  receivablesOnly?: boolean;
  categoryName?: string;
  tag?: string;
  sign?: "all" | "expense" | "income";
  search?: string;
  includeExcluded?: boolean;
  showFuture?: boolean;
  columnFilters?: TransactionColumnFilter[];
}

export type TransactionFilterColumn =
  | "payee"
  | "notes"
  | "tags"
  | "categoryName"
  | "account"
  | "amount"
  | "date"
  | "closingPeriod";

export type TransactionColumnFilterOperator =
  | "contains"
  | "equals"
  | "not_equals"
  | "gt"
  | "lt"
  | "gte"
  | "lte"
  | "before"
  | "after";

export type TransactionColumnFilterKind = "text" | "number" | "date";

export interface TransactionColumnFilter {
  id: string;
  column: TransactionFilterColumn;
  operator: TransactionColumnFilterOperator;
  value: string;
}

export interface TransactionColumnFilterDefinition {
  value: TransactionFilterColumn;
  label: string;
  kind: TransactionColumnFilterKind;
}

export const TRANSACTION_FILTER_COLUMNS: readonly TransactionColumnFilterDefinition[] =
  [
    { value: "payee", label: "Beneficiario", kind: "text" },
    { value: "notes", label: "Notas", kind: "text" },
    { value: "tags", label: "Etiquetas", kind: "text" },
    { value: "categoryName", label: "Categoría", kind: "text" },
    { value: "account", label: "Cuenta", kind: "text" },
    { value: "amount", label: "Monto", kind: "number" },
    { value: "date", label: "Fecha", kind: "date" },
    { value: "closingPeriod", label: "Cierre TC", kind: "text" },
  ] as const;

const TEXT_OPERATORS: {
  value: TransactionColumnFilterOperator;
  label: string;
}[] = [
  { value: "contains", label: "contiene" },
  { value: "equals", label: "es" },
  { value: "not_equals", label: "no es" },
];

const NUMBER_OPERATORS: {
  value: TransactionColumnFilterOperator;
  label: string;
}[] = [
  { value: "equals", label: "=" },
  { value: "gt", label: ">" },
  { value: "lt", label: "<" },
  { value: "gte", label: "≥" },
  { value: "lte", label: "≤" },
];

const DATE_OPERATORS: {
  value: TransactionColumnFilterOperator;
  label: string;
}[] = [
  { value: "equals", label: "es" },
  { value: "before", label: "antes" },
  { value: "after", label: "después" },
];

export function columnFilterKind(
  column: TransactionFilterColumn
): TransactionColumnFilterKind {
  return (
    TRANSACTION_FILTER_COLUMNS.find((def) => def.value === column)?.kind ??
    "text"
  );
}

export function operatorsForColumn(column: TransactionFilterColumn) {
  const kind = columnFilterKind(column);
  if (kind === "number") return NUMBER_OPERATORS;
  if (kind === "date") return DATE_OPERATORS;
  return TEXT_OPERATORS;
}

export function createColumnFilter(
  id: string,
  column: TransactionFilterColumn = "payee"
): TransactionColumnFilter {
  return {
    id,
    column,
    operator: operatorsForColumn(column)[0].value,
    value: "",
  };
}

function parseFilterNumber(value: string): number | null {
  const normalized = value.trim().replace(/\s/g, "").replace(",", ".");
  if (!normalized) return null;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

export function columnFilterMatches(
  data: LocalWalletData,
  tx: LocalTransaction,
  filter: TransactionColumnFilter
): boolean {
  const value = filter.value.trim();
  if (!value) return true;
  const kind = columnFilterKind(filter.column);

  if (kind === "number") {
    const target = parseFilterNumber(value);
    if (target === null) return true;
    const amount = tx.amountMinor / 100;
    switch (filter.operator) {
      case "equals":
        return amount === target;
      case "gt":
        return amount > target;
      case "lt":
        return amount < target;
      case "gte":
        return amount >= target;
      case "lte":
        return amount <= target;
      default:
        return true;
    }
  }

  if (kind === "date" || filter.column === "closingPeriod") {
    const actual =
      filter.column === "date"
        ? tx.date
        : (() => {
            const account = data.accounts.find((a) => a.id === tx.accountId);
            return getTransactionPeriod(tx, account) ?? tx.date.slice(0, 7);
          })();
    const expected = value.toLowerCase();
    const actualLower = actual.toLowerCase();
    if (filter.operator === "before") return actualLower < expected;
    if (filter.operator === "after") return actualLower > expected;
    if (filter.operator === "not_equals") return actualLower !== expected;
    if (filter.operator === "contains") return actualLower.includes(expected);
    return actualLower === expected;
  }

  const actual = (() => {
    switch (filter.column) {
      case "payee":
        return tx.payee;
      case "notes":
        return tx.notes;
      case "tags":
        return tx.tags.join(", ");
      case "categoryName":
        return tx.categoryName;
      case "account":
        return accountLabel(data, tx.accountId);
      default:
        return "";
    }
  })()
    .toLowerCase()
    .trim();
  const expected = value.toLowerCase();
  switch (filter.operator) {
    case "equals":
      return actual === expected;
    case "not_equals":
      return actual !== expected;
    case "before":
    case "after":
    case "gt":
    case "lt":
    case "gte":
    case "lte":
      return true;
    default:
      return actual.includes(expected);
  }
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
    accountIds: initial?.accountIds ?? [],
    accountTypes: initial?.accountTypes ?? [],
    receivablesOnly: initial?.receivablesOnly ?? false,
    categoryName: initial?.categoryName ?? "",
    tag: initial?.tag ?? "",
    sign: initial?.sign ?? "all",
    search: initial?.search ?? "",
    includeExcluded: initial?.includeExcluded ?? false,
    showFuture: initial?.showFuture ?? showFuture,
    columnFilters: initial?.columnFilters ?? [],
  };
}

export function createResetTransactionFilters(
  todayMonth: string,
  showFuture: boolean
): TransactionViewFilters {
  return createTransactionViewFilters({ todayMonth, showFuture });
}

export function countActiveFilters(
  filters: TransactionViewFilters,
  todayMonth: string
): number {
  let count = 0;
  if (filters.mode !== "month" || filters.month !== todayMonth) count += 1;
  if (filters.accountId) count += 1;
  if ((filters.accountIds ?? []).length > 0) count += 1;
  if ((filters.accountTypes ?? []).length > 0) count += 1;
  if (filters.receivablesOnly) count += 1;
  if (filters.categoryName) count += 1;
  if (filters.tag) count += 1;
  if (filters.sign && filters.sign !== "all") count += 1;
  if (filters.includeExcluded) count += 1;
  if (filters.showFuture === false) count += 1;
  for (const filter of filters.columnFilters ?? []) {
    if (filter.value.trim()) count += 1;
  }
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

/** Clave de grupo de la sidebar: liquid, credit_card o custom:<label>. */
export function accountMatchesTypeKey(
  account: LocalAccount,
  key: string
): boolean {
  if (key === "liquid") {
    return account.type !== "credit_card" && !account.customType;
  }
  if (key === "credit_card") return account.type === "credit_card";
  if (key.startsWith("custom:")) {
    return account.customType === key.slice("custom:".length);
  }
  return false;
}

export function filterTransactions(
  data: LocalWalletData,
  filters: TransactionViewFilters
): LocalTransaction[] {
  const search = (filters.search ?? "").trim().toLowerCase();
  const range = resolveFilterRange(filters);
  const accountIds = filters.accountIds ?? [];
  const accountTypes = filters.accountTypes ?? [];
  const matchingAccountIds =
    accountTypes.length > 0
      ? new Set(
          data.accounts
            .filter((account) =>
              accountTypes.some((key) => accountMatchesTypeKey(account, key))
            )
            .map((account) => account.id)
        )
      : null;

  return data.transactions.filter((tx) => {
    if (tx.splitParentId) return false;
    if (!filters.includeExcluded && tx.excluded) return false;
    if (range && (tx.date < range.start || tx.date > range.end)) return false;
    if (filters.accountId && tx.accountId !== filters.accountId) return false;
    if (accountIds.length > 0 && !accountIds.includes(tx.accountId)) {
      return false;
    }
    if (matchingAccountIds && !matchingAccountIds.has(tx.accountId)) {
      return false;
    }
    if (filters.receivablesOnly && !tx.isReceivable) return false;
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

    if (
      filters.columnFilters?.length &&
      !filters.columnFilters.every((filter) =>
        columnFilterMatches(data, tx, filter)
      )
    ) {
      return false;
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

export type TransactionGroupMode = "none" | "period";

export interface TransactionPeriodGroup {
  period: string;
  label: string;
  rows: LocalTransaction[];
}

export function formatPeriodGroupLabel(period: string): string {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(period)) return period;
  const [year, month] = period.split("-").map(Number);
  const label = new Intl.DateTimeFormat("es-UY", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, 1)));
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function groupTransactionsByPeriod(
  data: LocalWalletData,
  rows: LocalTransaction[]
): TransactionPeriodGroup[] {
  const groups = new Map<string, LocalTransaction[]>();
  for (const tx of rows) {
    const account = data.accounts.find((a) => a.id === tx.accountId);
    const period = getTransactionPeriod(tx, account) ?? tx.date.slice(0, 7);
    const list = groups.get(period) ?? [];
    list.push(tx);
    groups.set(period, list);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([period, groupRows]) => ({
      period,
      label: formatPeriodGroupLabel(period),
      rows: groupRows,
    }));
}
