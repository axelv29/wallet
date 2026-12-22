import { describe, expect, it } from "vitest";

import {
  calculateAccountBalance,
  calculateBalances,
  type BalanceAccount,
  type BalanceTransaction,
} from "./balances";

const accounts: BalanceAccount[] = [
  { id: "cash", type: "liquid", currency: "ARS", excluded: false },
  { id: "visa", type: "credit_card", currency: "ARS", excluded: false },
  { id: "hidden", type: "liquid", currency: "ARS", excluded: true },
  { id: "usd", type: "liquid", currency: "USD", excluded: false },
];

function tx(
  overrides: Partial<BalanceTransaction> &
    Pick<BalanceTransaction, "accountId" | "amountMinor">
): BalanceTransaction {
  return {
    date: "2026-12-10",
    categoryName: "General",
    isReceivable: false,
    excluded: false,
    ...overrides,
  };
}

describe("calculateBalances", () => {
  it("suma líquidos y tarjetas por tipo y calcula coberturas", () => {
    const result = calculateBalances(accounts, [
      tx({ accountId: "cash", amountMinor: 100000 }),
      tx({ accountId: "cash", amountMinor: -25000 }),
      tx({ accountId: "visa", amountMinor: -40000 }),
    ]);

    expect(result.liquidMinor).toBe(75000);
    expect(result.creditCardMinor).toBe(-40000);
    expect(result.totalMinor).toBe(35000);
    expect(result.projectedMinor).toBe(35000);
    expect(result.byAccountMinor).toEqual({ cash: 75000, visa: -40000 });
  });

  it("excluye cuentas ocultas, movimientos excluidos y movimientos sin cuenta", () => {
    const result = calculateBalances(accounts, [
      tx({ accountId: "cash", amountMinor: 10000 }),
      tx({ accountId: "hidden", amountMinor: 99999 }),
      tx({ accountId: "cash", amountMinor: 50000, excluded: true }),
      tx({ accountId: "cash", amountMinor: 70000, tags: ["Oculto"] }),
      tx({ accountId: "inexistente", amountMinor: 80000 }),
    ]);

    expect(result.totalMinor).toBe(10000);
    expect(result.byAccountMinor).toEqual({ cash: 10000 });
  });

  it("ignora los hijos de splits y cuenta solo el padre", () => {
    const result = calculateBalances(accounts, [
      tx({ accountId: "cash", amountMinor: -30000 }),
      tx({
        accountId: "cash",
        amountMinor: -10000,
        splitParentId: "parent-id",
      }),
    ]);

    expect(result.totalMinor).toBe(-30000);
  });

  it("filtra por mes", () => {
    const result = calculateBalances(
      accounts,
      [
        tx({ accountId: "cash", amountMinor: 10000, date: "2026-11-30" }),
        tx({ accountId: "cash", amountMinor: 20000, date: "2026-12-01" }),
      ],
      { month: "2026-12" }
    );

    expect(result.totalMinor).toBe(20000);
  });

  it("excluye categorías configuradas salvo Pago de tarjeta", () => {
    const result = calculateBalances(
      accounts,
      [
        tx({ accountId: "cash", amountMinor: -10000, categoryName: "Pago TC" }),
        tx({
          accountId: "cash",
          amountMinor: -20000,
          categoryName: "Pago TC",
          tags: ["Pago de tarjeta"],
        }),
        tx({ accountId: "cash", amountMinor: -30000, categoryName: "Ocio" }),
      ],
      { excludedCategories: ["Pago TC", "Ocio"] }
    );

    expect(result.totalMinor).toBe(-20000);
  });

  it("filtra por cuentas seleccionadas", () => {
    const result = calculateBalances(
      accounts,
      [
        tx({ accountId: "cash", amountMinor: 10000 }),
        tx({ accountId: "visa", amountMinor: -5000 }),
      ],
      { accountIds: ["visa"] }
    );

    expect(result.totalMinor).toBe(-5000);
    expect(result.byAccountMinor).toEqual({ visa: -5000 });
  });

  it("suma préstamos a cobrar en receivables y projected", () => {
    const result = calculateBalances(accounts, [
      tx({ accountId: "cash", amountMinor: 20000 }),
      tx({
        accountId: "cash",
        amountMinor: -15000,
        isReceivable: true,
      }),
    ]);

    expect(result.liquidMinor).toBe(5000);
    expect(result.receivablesMinor).toBe(15000);
    expect(result.totalMinor).toBe(5000);
    expect(result.projectedMinor).toBe(20000);
  });

  it("trata cuotas futuras de tarjeta según el mes de referencia", () => {
    const result = calculateBalances(
      accounts,
      [
        tx({
          accountId: "visa",
          amountMinor: -10000,
          date: "2027-01-05",
          isFuture: true,
        }),
        tx({
          accountId: "visa",
          amountMinor: -4000,
          date: "2027-02-05",
          isFuture: true,
        }),
        tx({
          accountId: "cash",
          amountMinor: 20000,
          date: "2027-01-05",
          isFuture: true,
        }),
      ],
      { referenceDate: "2027-01-15" }
    );

    expect(result.totalMinor).toBe(-10000);
    expect(result.byAccountMinor).toEqual({ visa: -10000 });
  });

  it("convierte moneda extranjera cuando hay tasa y la omite si falta", () => {
    const txs = [
      tx({ accountId: "usd", amountMinor: 10000 }), // USD 100.00
      tx({ accountId: "cash", amountMinor: 50000 }),
    ];

    const withRate = calculateBalances(accounts, txs, {
      targetCurrency: "ARS",
      rates: { USD: 1100 },
    });
    // USD 100.00 -> ARS 110.000,00 + ARS 500,00 = ARS 110.500,00
    expect(withRate.totalMinor).toBe(11050000);
    expect(withRate.byAccountMinor).toEqual({ usd: 10000, cash: 50000 });

    const withoutRate = calculateBalances(accounts, txs, {
      targetCurrency: "ARS",
    });
    expect(withoutRate.totalMinor).toBe(50000);
    expect(withoutRate.byAccountMinor).toEqual({ usd: 10000, cash: 50000 });
  });
});

describe("calculateAccountBalance", () => {
  it("devuelve el saldo nativo de una cuenta", () => {
    const balance = calculateAccountBalance("visa", accounts, [
      tx({ accountId: "visa", amountMinor: -10000 }),
      tx({ accountId: "visa", amountMinor: -5000, excluded: true }),
      tx({ accountId: "cash", amountMinor: 90000 }),
    ]);

    expect(balance).toBe(-10000);
  });

  it("devuelve 0 si la cuenta no existe", () => {
    expect(calculateAccountBalance("nope", accounts, [])).toBe(0);
  });
});
