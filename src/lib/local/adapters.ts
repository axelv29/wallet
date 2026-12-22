import { formatMinor, convertMinor, type SupportedCurrency } from "@/lib/money";
import {
  calculateBalances,
  type BalanceAccount,
  type BalanceOptions,
  type BalanceSummary,
  type BalanceTransaction,
} from "@/server/services/balances";
import type { LocalSettings, LocalWalletData } from "./types";

export function toBalanceAccounts(data: LocalWalletData): BalanceAccount[] {
  return data.accounts
    .filter((account) => !account.archivedAt)
    .map((account) => ({
      id: account.id,
      type:
        account.type === "credit_card" ? "credit_card" : ("liquid" as const),
      currency: account.currency,
      excluded: account.excluded,
    }));
}

export function toBalanceTransactions(
  data: LocalWalletData
): BalanceTransaction[] {
  return data.transactions.map((tx) => ({
    accountId: tx.accountId,
    date: tx.date,
    amountMinor: tx.amountMinor,
    categoryName: tx.categoryName,
    isReceivable: tx.isReceivable && !tx.receivableSettledAt,
    excluded: tx.excluded,
    splitParentId: tx.splitParentId,
    tags: tx.tags,
    isFuture: false,
  }));
}

export interface WalletBalanceOptions extends Omit<
  BalanceOptions,
  "excludedCategories"
> {
  /** Filtro de rango de fechas ISO (inclusive). */
  from?: string | null;
  to?: string | null;
  /** Incluir movimientos marcados como excluidos (por defecto false). */
  includeExcluded?: boolean;
}

export interface WalletBalances extends BalanceSummary {
  /** Saldo total inicial de cuentas, convertido a la moneda destino. */
  initialMinor: number;
  /** Saldo final = inicial + movimientos netos. */
  netWorthMinor: number;
  /** Saldo por cuenta = saldo inicial + movimientos (moneda nativa). */
  accountBalances: Record<string, number>;
}

export function computeWalletBalances(
  data: LocalWalletData,
  options: WalletBalanceOptions = {}
): WalletBalances {
  const accounts = toBalanceAccounts(data);
  const targetCurrency =
    options.targetCurrency ?? (data.settings.currency as SupportedCurrency);
  const rates = options.rates ?? data.settings.rates;
  const transactions = toBalanceTransactions(data).filter((tx) => {
    if (options.from && tx.date < options.from) return false;
    if (options.to && tx.date > options.to) return false;
    if (options.includeExcluded) return true;
    return !tx.excluded;
  });

  const summary = calculateBalances(accounts, transactions, {
    ...options,
    targetCurrency,
    rates,
    excludedCategories: data.settings.excludedBalanceCats,
  });

  const accountBalances: Record<string, number> = {};
  let initialMinor = 0;

  for (const account of data.accounts) {
    if (account.archivedAt) continue;
    accountBalances[account.id] =
      account.balanceMinor + (summary.byAccountMinor[account.id] ?? 0);
    if (account.excluded) continue;
    const converted =
      account.currency === targetCurrency
        ? account.balanceMinor
        : rates[account.currency] !== undefined
          ? convertMinor(account.balanceMinor, rates[account.currency]!)
          : null;
    if (converted !== null) initialMinor += converted;
  }

  return {
    ...summary,
    initialMinor,
    netWorthMinor: initialMinor + summary.totalMinor,
    accountBalances,
  };
}

export function formatAmount(
  minor: number,
  settings: LocalSettings,
  currency?: SupportedCurrency
): string {
  const effectiveCurrency =
    currency ?? (settings.currency as SupportedCurrency);
  const compact = settings.amountStyle === "compact";
  const decimals =
    settings.amountStyle === "no-decimals" ? 0 : settings.decimals;

  return new Intl.NumberFormat("es-UY", {
    style: settings.showSymbol ? "currency" : "decimal",
    currency: effectiveCurrency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    notation: compact ? "compact" : "standard",
  }).format(minor / 100);
}

export function formatMinorWithSettings(
  minor: number,
  settings: LocalSettings,
  currency?: SupportedCurrency
): string {
  return formatAmount(minor, settings, currency);
}

export function isCreditCardAccount(
  data: LocalWalletData,
  accountId: string
): boolean {
  return data.accounts.some(
    (a) => a.id === accountId && a.type === "credit_card"
  );
}

export function accountLabel(data: LocalWalletData, accountId: string): string {
  return (
    data.accounts.find((a) => a.id === accountId)?.name ?? "Cuenta eliminada"
  );
}

export function getAccountCurrency(
  data: LocalWalletData,
  accountId: string
): SupportedCurrency {
  const acc = data.accounts.find((a) => a.id === accountId);
  return (acc?.currency ?? data.settings.currency) as SupportedCurrency;
}

export { formatMinor };
