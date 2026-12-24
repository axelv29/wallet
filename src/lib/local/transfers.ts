import { convertMinor, type SupportedCurrency } from "@/lib/money";
import {
  newTransaction,
  type LocalAccount,
  type LocalSettings,
  type LocalTransaction,
} from "./types";

export interface TransferDraft {
  fromAccount: LocalAccount;
  toAccount: LocalAccount;
  date: string;
  amountMinor: number; // positivo en moneda de origen
  toAmountMinor: number; // positivo en moneda de destino
  notes: string;
  tags: string[];
  id?: string;
}

export function convertTransferAmount(
  fromCurrency: SupportedCurrency,
  toCurrency: SupportedCurrency,
  amountMinor: number,
  settings: LocalSettings
): number | null {
  if (fromCurrency === toCurrency) return amountMinor;
  if (amountMinor <= 0) return null;
  const target = settings.currency as SupportedCurrency;
  const fromRate = fromCurrency === target ? 1 : settings.rates[fromCurrency];
  const toRate = toCurrency === target ? 1 : settings.rates[toCurrency];
  if (
    fromRate === undefined ||
    toRate === undefined ||
    fromRate <= 0 ||
    toRate <= 0
  ) {
    return null;
  }
  const settingsAmount = convertMinor(amountMinor, fromRate);
  return convertMinor(settingsAmount, 1 / toRate);
}

export function createTransferTransactions(
  draft: TransferDraft
): LocalTransaction[] {
  const baseId = draft.id ?? crypto.randomUUID();
  const common = {
    date: draft.date,
    payee: "",
    categoryName: "Transferencias",
    notes: draft.notes,
    tags: draft.tags,
    isReceivable: false,
    debtor: null,
    dueDate: null,
    receivableSettledAt: null,
    excluded: false,
    splitGroup: `transfer-${baseId}`,
    splitParentId: null,
    closingPeriod: null,
    amountExpression: null,
    installmentIndex: null,
    installmentCount: null,
    dedupeHash: null,
  };
  const fromTx = newTransaction({
    ...common,
    accountId: draft.fromAccount.id,
    amountMinor: -Math.abs(draft.amountMinor),
    payee: draft.toAccount.name,
  });
  const toTx = newTransaction({
    ...common,
    accountId: draft.toAccount.id,
    amountMinor: Math.abs(draft.toAmountMinor),
    payee: draft.fromAccount.name,
  });
  return [
    { ...fromTx, id: `${baseId}-out` },
    { ...toTx, id: `${baseId}-in` },
  ];
}
