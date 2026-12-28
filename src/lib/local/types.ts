import type { Currency, AccountType } from "@/lib/domain/schemas";
import { TAG_COLOR } from "@/lib/design/palette";

export interface LocalAccount {
  id: string;
  name: string;
  type: AccountType | "cash" | "debit" | "other";
  customType: string | null;
  currency: Currency;
  balanceMinor: number; // saldo inicial
  excluded: boolean;
  archivedAt: string | null;
  cardClosingDay: number | null;
  cardDueDay: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface LocalCategory {
  id: string;
  name: string;
  icon: string;
}

export interface LocalTag {
  id: string;
  name: string;
  color: string;
}

export interface LocalPayee {
  id: string;
  name: string;
}

export interface LocalAccountType {
  id: string;
  label: string;
}

export interface LocalTransaction {
  id: string;
  accountId: string;
  date: string; // YYYY-MM-DD
  amountMinor: number; // negativo = gasto, positivo = ingreso
  payee: string;
  categoryName: string;
  notes: string;
  tags: string[];
  isReceivable: boolean;
  debtor: string | null;
  dueDate: string | null;
  receivableSettledAt: string | null;
  excluded: boolean;
  splitGroup: string | null;
  splitParentId: string | null;
  closingPeriod: string | null;
  amountExpression: string | null;
  installmentIndex: number | null;
  installmentCount: number | null;
  dedupeHash: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LocalSettings {
  currency: Currency;
  showSymbol: boolean;
  decimals: number;
  amountStyle: "default" | "compact" | "no-decimals";
  excludedBalanceCats: string[];
  rates: Partial<Record<Currency, number>>;
  viewPrefs: Record<string, boolean>;
}

export interface LocalCoveragePayment {
  id: string;
  accountId: string;
  period: string; // YYYY-MM
  amountMinor: number;
  paidAt: string;
  sourceAccountId: string | null;
  fineMinor: number;
  partial: boolean;
  notes: string;
}

export interface LocalWalletData {
  version: 1;
  accounts: LocalAccount[];
  categories: LocalCategory[];
  tags: LocalTag[];
  payees: LocalPayee[];
  accountTypes: LocalAccountType[];
  transactions: LocalTransaction[];
  coveragePayments: LocalCoveragePayment[];
  settings: LocalSettings;
}

export const DEFAULT_VIEW_PREFS: Record<string, boolean> = {
  showAccountBalances: true,
  showClosingRows: true,
  showFutureTxs: true,
  showImportBtn: true,
  showFilterBtn: true,
  showColDate: true,
  showColAccount: true,
  showColPayee: true,
  showColInstallment: true,
  showColNotes: true,
  showColTags: true,
  showColCategory: true,
  showColAmount: true,
};

export function createDefaultData(): LocalWalletData {
  return {
    version: 1,
    accounts: [],
    categories: [
      { id: crypto.randomUUID(), name: "Alimentación", icon: "utensils" },
      { id: crypto.randomUUID(), name: "Supermercado", icon: "shopping-cart" },
      { id: crypto.randomUUID(), name: "Transporte", icon: "car" },
      { id: crypto.randomUUID(), name: "Hogar", icon: "home" },
      { id: crypto.randomUUID(), name: "Servicios", icon: "zap" },
      { id: crypto.randomUUID(), name: "Salud", icon: "heart" },
      { id: crypto.randomUUID(), name: "Ocio", icon: "sparkles" },
      { id: crypto.randomUUID(), name: "Ropa", icon: "shirt" },
      { id: crypto.randomUUID(), name: "Tecnología", icon: "smartphone" },
      { id: crypto.randomUUID(), name: "Regalos", icon: "gift" },
      { id: crypto.randomUUID(), name: "Otros", icon: "more-horizontal" },
      { id: crypto.randomUUID(), name: "Pagos", icon: "credit-card" },
      {
        id: crypto.randomUUID(),
        name: "Transferencias",
        icon: "arrow-left-right",
      },
      {
        id: crypto.randomUUID(),
        name: "Ajuste de saldo",
        icon: "sliders-horizontal",
      },
      { id: crypto.randomUUID(), name: "Sin asignar", icon: "circle-dashed" },
    ],
    tags: [
      {
        id: crypto.randomUUID(),
        name: "Pago de tarjeta",
        color: TAG_COLOR.positive,
      },
      { id: crypto.randomUUID(), name: "Oculto", color: TAG_COLOR.neutral },
    ],
    payees: [],
    accountTypes: [],
    transactions: [],
    coveragePayments: [],
    settings: {
      currency: "UYU",
      showSymbol: true,
      decimals: 2,
      amountStyle: "default",
      excludedBalanceCats: ["Transferencias", "Ajuste de saldo", "Pagos"],
      rates: {},
      viewPrefs: { ...DEFAULT_VIEW_PREFS },
    },
  };
}

export function newAccount(
  input: Omit<LocalAccount, "id" | "createdAt" | "updatedAt" | "customType"> & {
    customType?: string | null;
  }
): LocalAccount {
  return {
    ...input,
    customType: input.customType ?? null,
    id: crypto.randomUUID(),
    createdAt: now(),
    updatedAt: now(),
  };
}

export function newTransaction(
  input: Omit<
    LocalTransaction,
    "id" | "createdAt" | "updatedAt" | "closingPeriod"
  > & {
    closingPeriod?: string | null;
  }
): LocalTransaction {
  return {
    ...input,
    closingPeriod: input.closingPeriod ?? null,
    id: crypto.randomUUID(),
    createdAt: now(),
    updatedAt: now(),
  };
}

function now(): string {
  return new Date().toISOString();
}
