import { describe, expect, it } from "vitest";

import {
  accountInputSchema,
  budgetInputSchema,
  categoryInputSchema,
  transactionFilterSchema,
  transactionInputSchema,
} from "./schemas";

const validTransaction = {
  accountId: "11111111-1111-4111-8111-111111111111",
  date: "2026-12-22",
  amountMinor: -150000,
};

describe("accountInputSchema", () => {
  it("acepta cuenta líquida con defaults", () => {
    const parsed = accountInputSchema.parse({
      name: "  Caja de ahorro  ",
      type: "liquid",
      currency: "ARS",
    });

    expect(parsed.name).toBe("Caja de ahorro");
    expect(parsed.balanceMinor).toBe(0);
    expect(parsed.excluded).toBe(false);
  });

  it("acepta tarjeta de crédito con día de cierre y vencimiento", () => {
    const parsed = accountInputSchema.parse({
      name: "Visa",
      type: "credit_card",
      currency: "ARS",
      cardClosingDay: 25,
      cardDueDay: 5,
    });

    expect(parsed.cardClosingDay).toBe(25);
    expect(parsed.cardDueDay).toBe(5);
  });

  it("rechaza moneda no soportada, tipo inválido y días fuera de rango", () => {
    expect(
      accountInputSchema.safeParse({
        name: "X",
        type: "liquid",
        currency: "GBP",
      }).success
    ).toBe(false);
    expect(
      accountInputSchema.safeParse({
        name: "X",
        type: "savings",
        currency: "ARS",
      }).success
    ).toBe(false);
    expect(
      accountInputSchema.safeParse({
        name: "X",
        type: "credit_card",
        currency: "ARS",
        cardClosingDay: 32,
      }).success
    ).toBe(false);
    expect(
      accountInputSchema.safeParse({
        name: "   ",
        type: "liquid",
        currency: "ARS",
      }).success
    ).toBe(false);
  });
});

describe("categoryInputSchema y budgetInputSchema", () => {
  it("aplica defaults de categoría", () => {
    expect(categoryInputSchema.parse({ name: "Comida" })).toEqual({
      name: "Comida",
      icon: "tag",
    });
  });

  it("valida presupuesto mensual no negativo", () => {
    const valid = budgetInputSchema.parse({
      categoryId: "22222222-2222-4222-8222-222222222222",
      month: "2026-12",
      amountMinor: 500000,
    });
    expect(valid.amountMinor).toBe(500000);

    expect(
      budgetInputSchema.safeParse({
        categoryId: "22222222-2222-4222-8222-222222222222",
        month: "2026-13",
        amountMinor: 500000,
      }).success
    ).toBe(false);
    expect(
      budgetInputSchema.safeParse({
        categoryId: "22222222-2222-4222-8222-222222222222",
        month: "2026-12",
        amountMinor: -1,
      }).success
    ).toBe(false);
  });
});

describe("transactionInputSchema", () => {
  it("aplica defaults y normaliza campos de texto", () => {
    const parsed = transactionInputSchema.parse({
      ...validTransaction,
      payee: "  Supermercado  ",
    });

    expect(parsed.payee).toBe("Supermercado");
    expect(parsed.categoryName).toBe("Sin asignar");
    expect(parsed.isReceivable).toBe(false);
    expect(parsed.excluded).toBe(false);
    expect(parsed.amountMinor).toBe(-150000);
  });

  it("rechaza monto cero, monto no entero, fecha inválida y uuid inválido", () => {
    expect(
      transactionInputSchema.safeParse({ ...validTransaction, amountMinor: 0 })
        .success
    ).toBe(false);
    expect(
      transactionInputSchema.safeParse({
        ...validTransaction,
        amountMinor: 10.5,
      }).success
    ).toBe(false);
    expect(
      transactionInputSchema.safeParse({
        ...validTransaction,
        date: "2026-02-30",
      }).success
    ).toBe(false);
    expect(
      transactionInputSchema.safeParse({
        ...validTransaction,
        accountId: "no-es-uuid",
      }).success
    ).toBe(false);
  });

  it("no permite inyectar userId ni campos desconocidos", () => {
    const result = transactionInputSchema.safeParse({
      ...validTransaction,
      userId: "33333333-3333-4333-8333-333333333333",
    });

    expect(result.success).toBe(false);
  });
});

describe("transactionFilterSchema", () => {
  it("aplica paginación por defecto", () => {
    expect(transactionFilterSchema.parse({})).toMatchObject({
      includeExcluded: false,
      limit: 50,
      offset: 0,
    });
  });

  it("limita el tamaño de página", () => {
    expect(transactionFilterSchema.safeParse({ limit: 500 }).success).toBe(
      false
    );
  });
});
