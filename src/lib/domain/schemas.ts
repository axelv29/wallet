import { z } from "zod";

import { supportedCurrencies } from "@/config/brand";
import { DEFAULT_TAG_COLOR } from "@/lib/design/palette";
import { isValidIsoDate } from "./dates";
import { MAX_INT4 } from "@/lib/money";

export const accountTypeSchema = z.enum(["liquid", "credit_card"]);
export type AccountType = z.infer<typeof accountTypeSchema>;

export const currencySchema = z.enum(supportedCurrencies);
export type Currency = z.infer<typeof currencySchema>;

export const isoDateSchema = z.string().refine(isValidIsoDate, {
  message: "Fecha inválida (formato YYYY-MM-DD).",
});

export const monthSchema = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Mes inválido (formato YYYY-MM).");

export const amountMinorSchema = z
  .number()
  .int("El monto debe estar en unidades menores enteras.")
  .min(-MAX_INT4)
  .max(MAX_INT4);

export const nonNegativeMinorSchema = amountMinorSchema.min(0);

const hexColorSchema = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/, "Color inválido (formato #RRGGBB).");

export const accountInputSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    type: accountTypeSchema,
    currency: currencySchema,
    balanceMinor: amountMinorSchema.default(0),
    excluded: z.boolean().default(false),
    cardClosingDay: z.number().int().min(1).max(31).nullable().optional(),
    cardDueDay: z.number().int().min(1).max(31).nullable().optional(),
  })
  .strict();

export type AccountInput = z.infer<typeof accountInputSchema>;

export const categoryInputSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    icon: z.string().trim().min(1).max(60).default("tag"),
  })
  .strict();

export type CategoryInput = z.infer<typeof categoryInputSchema>;

export const tagInputSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    color: hexColorSchema.default(DEFAULT_TAG_COLOR),
  })
  .strict();

export type TagInput = z.infer<typeof tagInputSchema>;

export const splitParentIdSchema = z.uuid().nullable().optional();

export const transactionInputSchema = z
  .object({
    accountId: z.uuid(),
    date: isoDateSchema,
    amountMinor: amountMinorSchema.refine((value) => value !== 0, {
      message: "El monto no puede ser 0.",
    }),
    payee: z.string().trim().max(200).default(""),
    categoryName: z.string().trim().min(1).max(120).default("Sin asignar"),
    notes: z.string().max(2000).default(""),
    isReceivable: z.boolean().default(false),
    dueDate: isoDateSchema.nullable().optional(),
    excluded: z.boolean().default(false),
    splitGroup: z.string().trim().max(80).nullable().optional(),
    splitParentId: splitParentIdSchema,
    amountExpression: z.string().trim().max(200).nullable().optional(),
    externalId: z.string().trim().max(200).nullable().optional(),
    dedupeHash: z.string().trim().max(200).nullable().optional(),
  })
  .strict();

export type TransactionInput = z.infer<typeof transactionInputSchema>;

export const budgetInputSchema = z
  .object({
    categoryId: z.uuid(),
    month: monthSchema,
    amountMinor: nonNegativeMinorSchema,
  })
  .strict();

export type BudgetInput = z.infer<typeof budgetInputSchema>;

export const transactionFilterSchema = z
  .object({
    month: monthSchema.optional(),
    accountId: z.uuid().optional(),
    categoryName: z.string().trim().max(120).optional(),
    search: z.string().trim().max(120).optional(),
    includeExcluded: z.boolean().default(false),
    limit: z.number().int().min(1).max(200).default(50),
    offset: z.number().int().min(0).default(0),
  })
  .strict();

export type TransactionFilter = z.infer<typeof transactionFilterSchema>;
