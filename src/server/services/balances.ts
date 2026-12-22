import { brand, type SupportedCurrency } from "@/config/brand";
import type { AccountType } from "@/lib/domain/schemas";
import { convertMinor } from "@/lib/money";

export interface BalanceAccount {
  id: string;
  type: AccountType;
  currency: SupportedCurrency;
  excluded: boolean;
}

export interface BalanceTransaction {
  accountId: string;
  /** Fecha ISO YYYY-MM-DD. */
  date: string;
  /** Negativo = gasto, positivo = ingreso. */
  amountMinor: number;
  categoryName: string;
  isReceivable: boolean;
  excluded: boolean;
  splitParentId?: string | null;
  tags?: readonly string[];
  /** Cuotas futuras de tarjeta de crédito. */
  isFuture?: boolean;
}

export interface BalanceOptions {
  /** YYYY-MM; null/undefined = todo el historial. */
  month?: string | null;
  accountIds?: readonly string[] | null;
  excludedCategories?: readonly string[];
  excludedTags?: readonly string[];
  targetCurrency?: SupportedCurrency;
  /** Tasas desde cada moneda de cuenta hacia targetCurrency. */
  rates?: Partial<Record<SupportedCurrency, number>>;
  /** Fecha de referencia YYYY-MM-DD para cuotas futuras sin filtro de mes. */
  referenceDate?: string;
}

export interface BalanceSummary {
  liquidMinor: number;
  creditCardMinor: number;
  receivablesMinor: number;
  /** Cobertura líquida: cuentas líquidas + tarjetas. */
  totalMinor: number;
  /** Cobertura proyectada: total + préstamos a cobrar. */
  projectedMinor: number;
  /** Saldos por cuenta en su moneda nativa. */
  byAccountMinor: Record<string, number>;
}

const DEFAULT_EXCLUDED_TAGS = ["Oculto"] as const;
const CARD_PAYMENT_TAG = "Pago de tarjeta";

function isTransactionExcluded(
  tx: BalanceTransaction,
  excludedTags: readonly string[]
): boolean {
  if (tx.excluded) return true;
  return (tx.tags ?? []).some((tag) => excludedTags.includes(tag));
}

function hasTag(tx: BalanceTransaction, tag: string): boolean {
  return (tx.tags ?? []).includes(tag);
}

function includesForBalance(
  tx: BalanceTransaction,
  account: BalanceAccount,
  month: string | null,
  referenceMonth: string
): boolean {
  if (!tx.isFuture) return true;
  if (account.type !== "credit_card") return false;
  if (month) return true;
  return tx.date.slice(0, 7) === referenceMonth;
}

function convertToTarget(
  amountMinor: number,
  accountCurrency: SupportedCurrency,
  targetCurrency: SupportedCurrency,
  rates: BalanceOptions["rates"]
): number | null {
  if (accountCurrency === targetCurrency) return amountMinor;

  const rate = rates?.[accountCurrency];
  if (rate === undefined) return null;

  return convertMinor(amountMinor, rate);
}

export function calculateBalances(
  accounts: readonly BalanceAccount[],
  transactions: readonly BalanceTransaction[],
  options: BalanceOptions = {}
): BalanceSummary {
  const excludedTags = options.excludedTags ?? DEFAULT_EXCLUDED_TAGS;
  const excludedCategories = new Set(options.excludedCategories ?? []);
  const accountFilter = options.accountIds ? new Set(options.accountIds) : null;
  const targetCurrency = options.targetCurrency ?? brand.defaultCurrency;
  const referenceMonth = (
    options.referenceDate ?? new Date().toISOString().slice(0, 10)
  ).slice(0, 7);
  const month = options.month ?? null;

  const accountsById = new Map(
    accounts.map((account) => [account.id, account] as const)
  );

  const byAccountMinor: Record<string, number> = {};
  let liquidMinor = 0;
  let creditCardMinor = 0;
  let receivablesMinor = 0;

  for (const tx of transactions) {
    if (isTransactionExcluded(tx, excludedTags)) continue;
    if (tx.splitParentId) continue;
    if (month && tx.date.slice(0, 7) !== month) continue;

    if (
      !hasTag(tx, CARD_PAYMENT_TAG) &&
      excludedCategories.has(tx.categoryName)
    ) {
      continue;
    }

    const account = accountsById.get(tx.accountId);
    if (!account) continue;
    if (account.excluded) continue;
    if (accountFilter && !accountFilter.has(account.id)) continue;
    if (!includesForBalance(tx, account, month, referenceMonth)) continue;

    // Los saldos por cuenta se guardan en la moneda nativa de la cuenta.
    byAccountMinor[account.id] =
      (byAccountMinor[account.id] ?? 0) + tx.amountMinor;

    const converted = convertToTarget(
      tx.amountMinor,
      account.currency,
      targetCurrency,
      options.rates
    );
    if (converted === null) continue;

    if (account.type === "liquid") {
      liquidMinor += converted;
    } else {
      creditCardMinor += converted;
    }

    if (tx.isReceivable) {
      const receivable = convertToTarget(
        Math.abs(tx.amountMinor),
        account.currency,
        targetCurrency,
        options.rates
      );
      if (receivable !== null) {
        receivablesMinor += receivable;
      }
    }
  }

  const totalMinor = liquidMinor + creditCardMinor;

  return {
    liquidMinor,
    creditCardMinor,
    receivablesMinor,
    totalMinor,
    projectedMinor: totalMinor + receivablesMinor,
    byAccountMinor,
  };
}

export function calculateAccountBalance(
  accountId: string,
  accounts: readonly BalanceAccount[],
  transactions: readonly BalanceTransaction[],
  options: BalanceOptions = {}
): number {
  const account = accounts.find((item) => item.id === accountId);
  if (!account) return 0;

  const summary = calculateBalances(accounts, transactions, {
    ...options,
    accountIds: [accountId],
    targetCurrency: account.currency,
  });

  return summary.byAccountMinor[accountId] ?? 0;
}
