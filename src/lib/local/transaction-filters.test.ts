import { describe, expect, it } from "vitest";

import { createDefaultData, newAccount, newTransaction } from "./types";
import {
  computeTransactionTotals,
  countActiveFilters,
  createResetTransactionFilters,
  createTransactionViewFilters,
  DEFAULT_TRANSACTION_SORT,
  filterAndSortTransactions,
  filterTransactions,
  nextTransactionSort,
  shouldShowFiltersInitially,
  sortTransactions,
} from "./transaction-filters";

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

describe("transaction view helpers", () => {
  it("builds initial, day-range and reset filters preserving defaults", () => {
    const initial = createTransactionViewFilters({
      todayMonth: "2026-12",
      showFuture: false,
      initial: {
        accountId: "a1",
        categoryName: "Ocio",
        day: "2026-12-10",
        search: "cena",
      },
    });
    expect(initial).toMatchObject({
      mode: "range",
      month: "2026-12",
      from: "2026-12-10",
      to: "2026-12-10",
      accountId: "a1",
      categoryName: "Ocio",
      tag: "",
      sign: "all",
      search: "cena",
      includeExcluded: false,
      showFuture: false,
    });
    expect(shouldShowFiltersInitially({ day: "2026-12-10" })).toBe(true);
    expect(shouldShowFiltersInitially({ tag: "Oculto" })).toBe(true);
    expect(shouldShowFiltersInitially({})).toBe(false);

    const reset = createResetTransactionFilters("2026-12", true);
    expect(reset).toMatchObject({
      mode: "month",
      month: "2026-12",
      from: "",
      to: "",
      accountId: "",
      categoryName: "",
      tag: "",
      sign: "all",
      search: "",
      includeExcluded: false,
      showFuture: true,
    });
  });

  it("counts active filters including non-current month, range and future toggle", () => {
    expect(
      countActiveFilters(
        createTransactionViewFilters({
          todayMonth: "2026-12",
          showFuture: true,
        }),
        "2026-12"
      )
    ).toBe(0);
    expect(
      countActiveFilters(
        {
          mode: "month",
          month: "2026-11",
          accountId: "a1",
          categoryName: "Ocio",
          tag: "Viaje",
          sign: "expense",
          includeExcluded: true,
          showFuture: false,
        },
        "2026-12"
      )
    ).toBe(7);
    expect(
      countActiveFilters(
        { mode: "range", from: "2026-12-01", to: "2026-12-05" },
        "2026-12"
      )
    ).toBe(1);
  });

  it("cycles sort direction for same column and resets date desc on new columns", () => {
    expect(nextTransactionSort(DEFAULT_TRANSACTION_SORT, "date")).toEqual({
      column: "date",
      direction: "asc",
    });
    expect(nextTransactionSort(DEFAULT_TRANSACTION_SORT, "amount")).toEqual({
      column: "amount",
      direction: "asc",
    });
    expect(
      nextTransactionSort({ column: "amount", direction: "asc" }, "amount")
    ).toEqual({ column: "amount", direction: "desc" });
  });

  it("filters, sorts and totals transactions separately as pure steps", () => {
    const { data, cash, income } = setup();
    const rows = filterTransactions(data, {
      mode: "month",
      month: "2026-12",
      accountId: cash.id,
    });
    expect(rows.map((tx) => tx.id)).toEqual([income.id]);

    const sorted = sortTransactions(
      data,
      filterTransactions(data, { mode: "all" }),
      { column: "amount", direction: "asc" }
    );
    expect(sorted.map((tx) => tx.amountMinor)).toEqual([-1000, 50000]);

    const totals = computeTransactionTotals(sorted, data);
    expect(totals).toEqual({
      incomeMinor: 50000,
      expenseMinor: 40000,
      netMinor: 10000,
      unconvertedCount: 0,
    });
  });
});
