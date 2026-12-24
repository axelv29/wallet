import type { LocalTransaction } from "./types";

export type TransactionInlineField =
  "date" | "payee" | "categoryName" | "notes" | "amountMinor";

export interface InlineTransactionPatch {
  date?: string;
  payee?: string;
  categoryName?: string;
  notes?: string;
  amountMinor?: number;
  amountExpression?: string | null;
}

export function formatMinorForInlineInput(minor: number): string {
  return (minor / 100)
    .toFixed(2)
    .replace(/\.?0+$/, "")
    .replace(".", ",");
}

export function applyInlineTransactionPatch(
  transactions: LocalTransaction[],
  id: string,
  patch: InlineTransactionPatch,
  updatedAt: string = new Date().toISOString()
): LocalTransaction[] {
  if (Object.keys(patch).length === 0) return transactions;
  return transactions.map((tx) =>
    tx.id === id ? { ...tx, ...patch, updatedAt } : tx
  );
}
