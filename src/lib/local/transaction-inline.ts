import { isValidIsoDate } from "@/lib/domain/dates";
import type { LocalTransaction } from "./types";

export type TransactionInlineField =
  | "date"
  | "accountId"
  | "payee"
  | "categoryName"
  | "notes"
  | "tags"
  | "amountMinor";

export type InlineTransactionValue = string | string[];

export interface InlineTransactionPatch {
  date?: string;
  accountId?: string;
  payee?: string;
  categoryName?: string;
  notes?: string;
  tags?: string[];
  amountMinor?: number;
  amountExpression?: string | null;
}

export function formatMinorForInlineInput(minor: number): string {
  return (minor / 100)
    .toFixed(2)
    .replace(/\.?0+$/, "")
    .replace(".", ",");
}

export function normalizeInlineTags(tags: string[]): string[] {
  return Array.from(
    new Set(tags.map((tag) => tag.trim()).filter((tag) => tag.length > 0))
  );
}

export function isInlineTagsValue(
  value: InlineTransactionValue
): value is string[] {
  return Array.isArray(value);
}

export function applyInlineTransactionPatch(
  transactions: LocalTransaction[],
  id: string,
  patch: InlineTransactionPatch,
  updatedAt: string = new Date().toISOString()
): LocalTransaction[] {
  if (Object.keys(patch).length === 0) return transactions;
  const sanitized: InlineTransactionPatch = { ...patch };
  if (patch.tags !== undefined) {
    sanitized.tags = normalizeInlineTags(patch.tags);
  }
  return transactions.map((tx) => {
    if (tx.id !== id) return tx;
    if (sanitized.date !== undefined && !isValidIsoDate(sanitized.date)) {
      return tx;
    }
    if (
      sanitized.amountMinor !== undefined &&
      (!Number.isInteger(sanitized.amountMinor) || sanitized.amountMinor === 0)
    ) {
      return tx;
    }
    return {
      ...tx,
      ...sanitized,
      ...(sanitized.accountId !== undefined &&
      sanitized.accountId !== tx.accountId
        ? { closingPeriod: null }
        : {}),
      updatedAt,
    };
  });
}
