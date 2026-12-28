import {
  getClosingPeriodTotal,
  getClosingStatus,
  getTransactionPeriod,
  isCreditCard,
  type ClosingStatusCode,
} from "./credit-card";
import { accountMatchesTypeKey } from "./transaction-filters";
import type { Currency } from "@/lib/domain/schemas";
import type { LocalAccount, LocalWalletData } from "./types";

export interface ClosingSummaryRow {
  accountId: string;
  accountName: string;
  period: string;
  status: ClosingStatusCode;
  statusLabel: string;
  detail: string;
  totalMinor: number;
  currency: Currency;
}

export interface ClosingCardFilter {
  accountId?: string;
  accountIds?: string[];
  accountTypes?: string[];
}

/**
 * Devuelve la tarjeta de crédito con ciclo configurado cuya tabla se está
 * viendo (filtro por una sola cuenta). Con "todas", varias cuentas, un tipo
 * de cuenta o una cuenta que no es tarjeta devuelve null.
 */
export function resolveClosingCard(
  accounts: LocalAccount[],
  filters: ClosingCardFilter
): LocalAccount | null {
  const ids = new Set<string>();
  if (filters.accountId) ids.add(filters.accountId);
  for (const id of filters.accountIds ?? []) ids.add(id);
  if (ids.size !== 1) return null;
  const [id] = ids;
  const account = accounts.find((item) => item.id === id);
  if (!account || account.archivedAt || !isCreditCard(account)) return null;
  const accountTypes = filters.accountTypes ?? [];
  if (
    accountTypes.length > 0 &&
    !accountTypes.some((key) => accountMatchesTypeKey(account, key))
  ) {
    return null;
  }
  return account;
}

/**
 * Arma las filas resumen de cierre de tarjeta para cada período visible.
 * Incluye tarjetas con schedule que tengan movimientos del período o saldo
 * distinto de cero; no modifica ni cuenta como movimiento editable.
 * Si se pasa `accountId`, limita las filas a esa tarjeta.
 */
export function buildClosingRows(
  data: LocalWalletData,
  periods: string[],
  now: Date = new Date(),
  accountId?: string | null
): Record<string, ClosingSummaryRow[]> {
  const cards = data.accounts.filter(
    (account) =>
      !account.archivedAt &&
      isCreditCard(account) &&
      (!accountId || account.id === accountId)
  );
  if (cards.length === 0) return {};

  const result: Record<string, ClosingSummaryRow[]> = {};
  for (const period of periods) {
    const rows: ClosingSummaryRow[] = [];
    for (const account of cards) {
      const hasMovements = data.transactions.some(
        (tx) =>
          tx.accountId === account.id &&
          !tx.splitParentId &&
          getTransactionPeriod(tx, account) === period
      );
      const totalMinor = getClosingPeriodTotal(
        period,
        account,
        data.transactions,
        data.settings.excludedBalanceCats
      );
      if (!hasMovements && totalMinor === 0) continue;
      const status = getClosingStatus(
        period,
        account,
        data.transactions,
        data.settings.excludedBalanceCats,
        now
      );
      rows.push({
        accountId: account.id,
        accountName: account.name,
        period,
        status: status.status,
        statusLabel: status.label,
        detail: status.detail,
        totalMinor,
        currency: account.currency,
      });
    }
    if (rows.length > 0) result[period] = rows;
  }
  return result;
}
