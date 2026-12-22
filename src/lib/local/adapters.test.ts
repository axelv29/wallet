import { describe, expect, it } from "vitest";

import { computeWalletBalances, formatAmount } from "./adapters";
import { createDefaultData, newAccount, newTransaction } from "./types";

describe("computeWalletBalances", () => {
  it("suma saldo inicial + movimientos en moneda local UYU por defecto", () => {
    const data = createDefaultData();
    const cash = newAccount({
      name: "Efectivo",
      type: "cash",
      customType: null,
      currency: "UYU",
      balanceMinor: 100000,
      excluded: false,
      archivedAt: null,
      cardClosingDay: null,
      cardDueDay: null,
    });
    const cc = newAccount({
      name: "Visa",
      type: "credit_card",
      customType: null,
      currency: "USD",
      balanceMinor: 0,
      excluded: false,
      archivedAt: null,
      cardClosingDay: 5,
      cardDueDay: 15,
    });
    data.accounts.push(cash, cc);
    data.transactions.push(
      newTransaction({
        accountId: cash.id,
        date: "2026-12-01",
        amountMinor: -25000,
        payee: "Pan",
        categoryName: "Alimentación",
        notes: "",
        tags: [],
        isReceivable: false,
        debtor: null,
        dueDate: null,
        receivableSettledAt: null,
        excluded: false,
        splitGroup: null,
        splitParentId: null,
        amountExpression: null,
        installmentIndex: null,
        installmentCount: null,
        dedupeHash: null,
      }),
      newTransaction({
        accountId: cc.id,
        date: "2026-12-02",
        amountMinor: -10000,
        payee: "Amazon",
        categoryName: "Tecnología",
        notes: "",
        tags: [],
        isReceivable: false,
        debtor: null,
        dueDate: null,
        receivableSettledAt: null,
        excluded: false,
        splitGroup: null,
        splitParentId: null,
        amountExpression: null,
        installmentIndex: null,
        installmentCount: null,
        dedupeHash: null,
      })
    );
    data.settings.rates = { USD: 40 };

    const balances = computeWalletBalances(data);
    expect(balances.accountBalances[cash.id]).toBe(75000);
    expect(balances.accountBalances[cc.id]).toBe(-10000);
    expect(balances.initialMinor).toBe(100000);
    expect(balances.totalMinor).toBe(-25000 - 400000);
    expect(balances.netWorthMinor).toBe(100000 - 425000);
  });

  it("respeta formato de moneda configurable", () => {
    const { settings } = createDefaultData();
    expect(formatAmount(-123450, settings)).toContain("$");
    expect(
      formatAmount(-123450, { ...settings, showSymbol: false })
    ).not.toContain("$");
    expect(
      formatAmount(100000, { ...settings, amountStyle: "no-decimals" })
    ).not.toContain(",00");
  });
});
