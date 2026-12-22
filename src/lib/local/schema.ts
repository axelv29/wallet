import { z } from "zod";

import {
  currencySchema,
  isoDateSchema,
  monthSchema,
} from "@/lib/domain/schemas";
import { MAX_INT4 } from "@/lib/money";

const minorSchema = z.number().int().min(-MAX_INT4).max(MAX_INT4);

const accountTypeLocalSchema = z.enum([
  "liquid",
  "credit_card",
  "cash",
  "debit",
  "other",
]);

export const localAccountSchema = z.object({
  id: z.uuid(),
  name: z.string().trim().min(1).max(120),
  type: accountTypeLocalSchema,
  customType: z.string().trim().max(60).nullable(),
  currency: currencySchema,
  balanceMinor: minorSchema,
  excluded: z.boolean(),
  archivedAt: z.string().nullable(),
  cardClosingDay: z.number().int().min(1).max(31).nullable(),
  cardDueDay: z.number().int().min(1).max(31).nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const localCategorySchema = z.object({
  id: z.uuid(),
  name: z.string().trim().min(1).max(120),
  icon: z.string().trim().min(1).max(60),
});

export const localTagSchema = z.object({
  id: z.uuid(),
  name: z.string().trim().min(1).max(120),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
});

export const localPayeeSchema = z.object({
  id: z.uuid(),
  name: z.string().trim().min(1).max(200),
});

export const localAccountTypeSchema = z.object({
  id: z.uuid(),
  label: z.string().trim().min(1).max(60),
});

export const localTransactionSchema = z.object({
  id: z.uuid(),
  accountId: z.uuid(),
  date: isoDateSchema,
  amountMinor: minorSchema.refine((v) => v !== 0, "El monto no puede ser 0."),
  payee: z.string().max(200),
  categoryName: z.string().trim().min(1).max(120),
  notes: z.string().max(2000),
  tags: z.array(z.string().trim().min(1).max(120)),
  isReceivable: z.boolean(),
  debtor: z.string().max(200).nullable(),
  dueDate: isoDateSchema.nullable(),
  receivableSettledAt: z.string().nullable(),
  excluded: z.boolean(),
  splitGroup: z.string().trim().max(80).nullable(),
  splitParentId: z.uuid().nullable(),
  closingPeriod: monthSchema.nullable(),
  amountExpression: z.string().trim().max(200).nullable(),
  installmentIndex: z.number().int().min(1).nullable(),
  installmentCount: z.number().int().min(2).max(120).nullable(),
  dedupeHash: z.string().trim().max(200).nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const localSettingsSchema = z.object({
  currency: currencySchema,
  showSymbol: z.boolean(),
  decimals: z.number().int().min(0).max(2),
  amountStyle: z.enum(["default", "compact", "no-decimals"]),
  excludedBalanceCats: z.array(z.string().trim().min(1).max(120)),
  rates: z.partialRecord(currencySchema, z.number().positive()),
  viewPrefs: z.record(z.string(), z.boolean()),
});

export const localCoveragePaymentSchema = z.object({
  id: z.uuid(),
  accountId: z.uuid(),
  period: monthSchema,
  amountMinor: minorSchema,
  paidAt: z.string(),
  sourceAccountId: z.uuid().nullable(),
  fineMinor: minorSchema,
  partial: z.boolean(),
  notes: z.string().max(2000),
});

export const localWalletDataSchema = z.object({
  version: z.literal(1),
  accounts: z.array(localAccountSchema),
  categories: z.array(localCategorySchema),
  tags: z.array(localTagSchema),
  payees: z.array(localPayeeSchema),
  accountTypes: z.array(localAccountTypeSchema),
  transactions: z.array(localTransactionSchema),
  coveragePayments: z.array(localCoveragePaymentSchema),
  settings: localSettingsSchema,
});

export type ParsedLocalWalletData = z.infer<typeof localWalletDataSchema>;
