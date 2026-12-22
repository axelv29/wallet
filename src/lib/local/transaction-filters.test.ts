import { describe, expect, it } from "vitest";

import { createDefaultData, newAccount, newTransaction } from "./types";
import { filterAndSortTransactions } from "./transaction-filters";

function setup() {
  const data = createDefaultData();
  const cash = newAccount({
    name: "Efectivo",
    type: "liquid",
    currency: "UYU",
    balanceMinor: 0,
    excluded: false,
    archivedAt: null,
    cardClosingDay: null,
    cardDueDay: null,
  });
  const usd = newAccount({
    name: "Cuenta USD",
    type: "liquid",
    currency: "USD",
    balanceMinor: 0,
    excluded: false,
    archivedAt: null,
    cardClosingDay: null,
    cardDueDay: null,
  });
  data.accounts = [cash, usd];
  data.settings.rates = { USD: 40 };

  const income = newTransaction({
    accountId: cash.id,
    date: "2026-12-03",
    amountMinor: 50000,
    payee: "Sueldo",
    categoryName: "Otros",
    notes: "",
    tags: ["ingreso"],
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
  });
  const expense = newTransaction({
    accountId: usd.id,
    date: "2026-12-10",
    amountMinor: -1000,
    payee: "Supermercado",
    categoryName: "Supermercado",
    notes: "Compra",
    tags: ["Oculto"],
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
  });
  const hidden = newTransaction({
    accountId: cash.id,
    date: "2026-12-11",
    amountMinor: -2000,
    payee: "Transferencia",
    categoryName: "Transferencias",
    notes: "",
    tags: [],
    isReceivable: false,
    debtor: null,
    dueDate: null,
    receivableSettledAt: null,
    excluded: true,
    splitGroup: null,
    splitParentId: null,
    amountExpression: null,
    installmentIndex: null,
    installmentCount: null,
    dedupeHash: null,
  });
  const child = newTransaction({
    ...expense,
    splitParentId: expense.id,
    amountMinor: -40000,
  });
  data.transactions = [income, expense, hidden, child];
  return { data, cash, usd, income, expense, hidden, child };
}

describe("filterAndSortTransactions", () => {
  it("excludes split children, excluded rows, converts totals and sorts by date desc", () => {
    const { data, income, expense, hidden, child } = setup();
    const result = filterAndSortTransactions(data, {
      mode: "month",
      month: "2026-12",
    });
    expect(result.rows.map((t) => t.id)).toEqual([expense.id, income.id]);
    expect(result.childrenByParent[expense.id]?.map((t) => t.id)).toEqual([
      child.id,
    ]);
    expect(result.incomeMinor).toBe(50000);
    expect(result.expenseMinor).toBe(40000);
    expect(result.netMinor).toBe(10000);
    expect(result.unconvertedCount).toBe(0);
    expect(hidden.excluded).toBe(true);
  });

  it("filters by account, category, tag, sign, search and includeExcluded", () => {
    const { data, cash, income, expense, hidden } = setup();
    expect(
      filterAndSortTransactions(data, {
        mode: "all",
        accountId: cash.id,
        sign: "income",
      }).rows.map((t) => t.id)
    ).toEqual([income.id]);
    expect(
      filterAndSortTransactions(data, { mode: "all", tag: "Oculto" }).rows.map(
        (t) => t.id
      )
    ).toEqual([expense.id]);
    expect(
      filterAndSortTransactions(data, {
        mode: "all",
        search: "compra",
      }).rows.map((t) => t.id)
    ).toEqual([expense.id]);
    expect(
      filterAndSortTransactions(data, {
        mode: "all",
        includeExcluded: true,
        categoryName: "Transferencias",
      }).rows.map((t) => t.id)
    ).toEqual([hidden.id]);
  });

  it("counts rows without exchange rate as unconverted", () => {
    const { data } = setup();
    data.settings.rates = {};
    const result = filterAndSortTransactions(data, { mode: "all" });
    expect(result.unconvertedCount).toBe(1);
    expect(result.incomeMinor).toBe(50000);
    expect(result.expenseMinor).toBe(0);
  });

  it("sorts by amount ascending and hides future installments when requested", () => {
    const { data, income, expense } = setup();
    const future = newTransaction({
      ...income,
      amountMinor: 30000,
      installmentIndex: 2,
      installmentCount: 3,
    });
    data.transactions.push(future);
    expect(
      filterAndSortTransactions(
        data,
        { mode: "all", showFuture: false },
        { column: "amount", direction: "asc" }
      ).rows.map((t) => t.id)
    ).toEqual([expense.id, income.id]);
  });
});
