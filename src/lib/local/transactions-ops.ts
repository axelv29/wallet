import { addMonths, todayIso } from "./credit-card";
import {
  newTransaction,
  type LocalTransaction,
  type LocalWalletData,
} from "./types";

export interface SplitDraft {
  amountMinor: number;
  notes: string;
  tags: string[];
  categoryName: string;
}

export type ReceivableStatus = "settled" | "overdue" | "due_today" | "pending";

export const RECEIVABLE_REFUND_PREFIX = "Préstamo cobrado ";

function daysInMonth(month: string): number {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

export function addMonthsToIsoDate(date: string, delta: number): string {
  const month = addMonths(date.slice(0, 7), delta);
  const day = Math.min(Number(date.slice(8, 10)), daysInMonth(month));
  return `${month}-${String(day).padStart(2, "0")}`;
}

export function installmentGroupOf(tx: LocalTransaction): string | null {
  return tx.splitGroup?.startsWith("cuotas-") ? tx.splitGroup : null;
}

/**
 * Genera cuotas mensuales a partir de un movimiento base. El total se divide en
 * partes iguales y el último absorbs el resto para no perder centavos.
 */
export function generateInstallments(
  base: Omit<LocalTransaction, "id" | "createdAt" | "updatedAt">,
  count: number,
  startIndex = 1
): LocalTransaction[] {
  if (!Number.isInteger(count) || count < 2 || count > 120) {
    throw new RangeError("La cantidad de cuotas debe estar entre 2 y 120.");
  }
  const index = Math.max(1, Math.min(Math.floor(startIndex), count));
  const total = Math.abs(base.amountMinor);
  const sign = base.amountMinor < 0 ? -1 : 1;
  const perInstallment = Math.floor(total / count);
  const group = `cuotas-${crypto.randomUUID().slice(0, 8)}`;

  const result: LocalTransaction[] = [];
  for (let i = index; i <= count; i++) {
    const amountMinor =
      i === count ? total - perInstallment * (count - 1) : perInstallment;
    result.push(
      newTransaction({
        ...base,
        date: addMonthsToIsoDate(base.date, i - index),
        amountMinor: sign * amountMinor,
        isReceivable: false,
        debtor: null,
        dueDate: null,
        receivableSettledAt: null,
        splitGroup: group,
        splitParentId: null,
        closingPeriod: null,
        installmentIndex: i,
        installmentCount: count,
      })
    );
  }
  return result;
}

export function getInstallmentGroup(
  data: LocalWalletData,
  tx: LocalTransaction
): LocalTransaction[] {
  const group = installmentGroupOf(tx);
  if (!group) return [];
  return data.transactions
    .filter((t) => t.splitGroup === group)
    .sort((a, b) => (a.installmentIndex ?? 1) - (b.installmentIndex ?? 1));
}

/** Reemplaza los desgloses de un movimiento padre por nuevos desgloses. */
export function commitSplits(
  transactions: LocalTransaction[],
  parentId: LocalTransaction["id"],
  splits: SplitDraft[]
): LocalTransaction[] {
  const parent = transactions.find((t) => t.id === parentId);
  if (!parent) return transactions;
  const sign = parent.amountMinor < 0 ? -1 : 1;
  const group = `sg-${parentId}`;
  const children = splits
    .filter((s) => s.amountMinor > 0)
    .map((s) =>
      newTransaction({
        accountId: parent.accountId,
        date: parent.date,
        amountMinor: sign * s.amountMinor,
        payee: parent.payee,
        categoryName: s.categoryName.trim() || parent.categoryName,
        notes: s.notes.trim(),
        tags: s.tags,
        isReceivable: false,
        debtor: null,
        dueDate: null,
        receivableSettledAt: null,
        excluded: false,
        splitGroup: group,
        splitParentId: parentId,
        closingPeriod: null,
        amountExpression: null,
        installmentIndex: null,
        installmentCount: null,
        dedupeHash: null,
      })
    );
  return [
    ...transactions.filter(
      (t) => t.splitParentId !== parentId && t.id !== parentId
    ),
    { ...parent, splitGroup: group },
    ...children,
  ];
}

export function getSplitChildren(
  transactions: LocalTransaction[],
  parentId: string
): LocalTransaction[] {
  return transactions.filter((t) => t.splitParentId === parentId);
}

function findRefund(
  transactions: LocalTransaction[],
  tx: LocalTransaction
): LocalTransaction | undefined {
  const debtor = tx.debtor || tx.payee;
  const expectedNotes = `${RECEIVABLE_REFUND_PREFIX}${tx.payee}`;
  return transactions.find(
    (t) =>
      t.id !== tx.id &&
      t.accountId === tx.accountId &&
      t.payee === debtor &&
      t.amountMinor === Math.abs(tx.amountMinor) &&
      t.notes === expectedNotes
  );
}

export function getReceivableStatus(
  tx: LocalTransaction,
  today: string = todayIso()
): ReceivableStatus {
  if (tx.receivableSettledAt) return "settled";
  if (!tx.dueDate) return "pending";
  if (tx.dueDate < today) return "overdue";
  if (tx.dueDate === today) return "due_today";
  return "pending";
}

/**
 * Marca un préstamo como cobrado creando el movimiento inverso positivo (v1
 * parity) y guarda `receivableSettledAt`. Si ya estaba cobrado, revierte ambos.
 */
export function settleReceivable(
  transactions: LocalTransaction[],
  txId: string,
  today: string = todayIso()
): LocalTransaction[] {
  const tx = transactions.find((t) => t.id === txId);
  if (!tx || !tx.isReceivable) return transactions;

  if (tx.receivableSettledAt) {
    const refund = findRefund(transactions, tx);
    return transactions
      .filter((t) => t.id !== refund?.id)
      .map((t) => (t.id === txId ? { ...t, receivableSettledAt: null } : t));
  }

  const refund = newTransaction({
    accountId: tx.accountId,
    date: today,
    amountMinor: Math.abs(tx.amountMinor),
    payee: tx.debtor || tx.payee,
    categoryName: "Pagos",
    notes: `${RECEIVABLE_REFUND_PREFIX}${tx.payee}`,
    tags: [...tx.tags],
    isReceivable: false,
    debtor: null,
    dueDate: null,
    receivableSettledAt: null,
    excluded: false,
    splitGroup: null,
    splitParentId: null,
    closingPeriod: null,
    amountExpression: null,
    installmentIndex: null,
    installmentCount: null,
    dedupeHash: null,
  });
  return [
    ...transactions.map((t) =>
      t.id === txId
        ? { ...t, receivableSettledAt: new Date().toISOString() }
        : t
    ),
    refund,
  ];
}

/** Elimina un movimiento junto con sus hijos de desglose o cuotas. */
export function deleteTransactionWithDependents(
  transactions: LocalTransaction[],
  txId: string
): LocalTransaction[] {
  const tx = transactions.find((t) => t.id === txId);
  if (!tx) return transactions;
  const group = installmentGroupOf(tx);
  return transactions.filter((t) => {
    if (t.id === txId) return false;
    if (t.splitParentId === txId) return false;
    if (group && t.splitGroup === group) return false;
    return true;
  });
}
