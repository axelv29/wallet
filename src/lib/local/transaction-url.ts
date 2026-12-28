import type { TransactionInitialFilters } from "./transaction-filters";

type SearchParamsRecord = Record<string, string | string[] | undefined>;

function param(params: SearchParamsRecord, key: string): string | undefined {
  const value = params[key];
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

export function parseCsvParam(value: string | undefined): string[] {
  if (!value) return [];
  return Array.from(
    new Set(
      value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean)
    )
  );
}

export function parseTransactionInitialFilters(
  params: SearchParamsRecord
): TransactionInitialFilters {
  const mode = param(params, "mode");
  const sign = param(params, "sign");
  const accountIds = parseCsvParam(param(params, "accountIds"));
  const accountTypes = parseCsvParam(param(params, "accountTypes"));
  const filters: TransactionInitialFilters = {
    accountId: param(params, "accountId"),
    categoryName: param(params, "categoryName"),
    tag: param(params, "tag"),
    search: param(params, "q"),
    day: param(params, "day"),
    month: param(params, "month"),
    from: param(params, "from"),
    to: param(params, "to"),
  };
  if (mode === "month" || mode === "range" || mode === "all") {
    filters.mode = mode;
  }
  if (sign === "all" || sign === "expense" || sign === "income") {
    filters.sign = sign;
  }
  if (accountIds.length > 0) filters.accountIds = accountIds;
  if (accountTypes.length > 0) filters.accountTypes = accountTypes;
  if (param(params, "receivables") === "1") filters.receivablesOnly = true;
  if (param(params, "includeExcluded") === "1") filters.includeExcluded = true;
  return filters;
}

export interface TransactionsHrefInput {
  accountId?: string;
  accountIds?: string[];
  accountTypes?: string[];
  receivablesOnly?: boolean;
  mode?: "all";
}

export function buildTransactionsHref(
  input: TransactionsHrefInput = {}
): string {
  const params = new URLSearchParams();
  if (input.accountId) params.set("accountId", input.accountId);
  if (input.accountIds?.length) {
    params.set("accountIds", input.accountIds.join(","));
  }
  if (input.accountTypes?.length) {
    params.set("accountTypes", input.accountTypes.join(","));
  }
  if (input.receivablesOnly) {
    params.set("receivables", "1");
    if (input.mode) params.set("mode", input.mode);
  }
  const query = params.toString();
  return query ? `/transactions?${query}` : "/transactions";
}
