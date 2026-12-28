import { describe, expect, it } from "vitest";

import { createDefaultData, newAccount, newTransaction } from "./types";
import {
  accountMatchesTypeKey,
  computeTransactionTotals,
  countActiveFilters,
  createColumnFilter,
  createResetTransactionFilters,
  createTransactionViewFilters,
  DEFAULT_TRANSACTION_SORT,
  filterAndSortTransactions,
  filterTransactions,
  formatPeriodGroupLabel,
  groupTransactionsByPeriod,
  nextTransactionSort,
  operatorsForColumn,
  sortTransactions,
  type TransactionColumnFilterOperator,
  type TransactionFilterColumn,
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

describe("account identity filters", () => {
  it("matches sidebar account type groups", () => {
    const data = createDefaultData();
    const liquid = newAccount({
      name: "Efectivo",
      type: "liquid",
      currency: "UYU",
      balanceMinor: 0,
      excluded: false,
      archivedAt: null,
      cardClosingDay: null,
      cardDueDay: null,
    });
    const card = newAccount({
      name: "Visa",
      type: "credit_card",
      currency: "UYU",
      balanceMinor: 0,
      excluded: false,
      archivedAt: null,
      cardClosingDay: 5,
      cardDueDay: 20,
    });
    const custom = newAccount({
      name: "Billetera",
      type: "other",
      customType: "Billetera",
      currency: "UYU",
      balanceMinor: 0,
      excluded: false,
      archivedAt: null,
      cardClosingDay: null,
      cardDueDay: null,
    });
    expect(accountMatchesTypeKey(liquid, "liquid")).toBe(true);
    expect(accountMatchesTypeKey(custom, "liquid")).toBe(false);
    expect(accountMatchesTypeKey(card, "credit_card")).toBe(true);
    expect(accountMatchesTypeKey(custom, "custom:Billetera")).toBe(true);
    expect(accountMatchesTypeKey(liquid, "custom:Billetera")).toBe(false);
    expect(accountMatchesTypeKey(liquid, "unknown")).toBe(false);
    expect(data.accounts).toHaveLength(0);
  });

  it("filters by multiple accounts, account types and receivables", () => {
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
      name: "Dólares",
      type: "liquid",
      currency: "USD",
      balanceMinor: 0,
      excluded: false,
      archivedAt: null,
      cardClosingDay: null,
      cardDueDay: null,
    });
    const card = newAccount({
      name: "Visa",
      type: "credit_card",
      currency: "UYU",
      balanceMinor: 0,
      excluded: false,
      archivedAt: null,
      cardClosingDay: 5,
      cardDueDay: 20,
    });
    data.accounts = [cash, usd, card];
    data.settings.rates = { USD: 40 };
    const baseTx = {
      date: "2026-03-10",
      payee: "Movimiento",
      categoryName: "Otros",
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
    };
    const cashTx = newTransaction({
      ...baseTx,
      accountId: cash.id,
      amountMinor: -100,
    });
    const usdTx = newTransaction({
      ...baseTx,
      accountId: usd.id,
      amountMinor: -200,
    });
    const cardTx = newTransaction({
      ...baseTx,
      accountId: card.id,
      amountMinor: -300,
    });
    const receivableTx = newTransaction({
      ...baseTx,
      accountId: cash.id,
      amountMinor: 5000,
      isReceivable: true,
      debtor: "Juan",
    });
    data.transactions = [cashTx, usdTx, cardTx, receivableTx];

    const ids = (filters: Parameters<typeof filterTransactions>[1]) =>
      filterTransactions(data, filters).map((tx) => tx.id);

    expect(ids({ mode: "all", accountIds: [cash.id, card.id] })).toEqual([
      cashTx.id,
      cardTx.id,
      receivableTx.id,
    ]);
    expect(ids({ mode: "all", accountTypes: ["liquid"] })).toEqual([
      cashTx.id,
      usdTx.id,
      receivableTx.id,
    ]);
    expect(
      ids({
        mode: "all",
        accountIds: [cash.id, usd.id],
        accountTypes: ["liquid"],
      })
    ).toEqual([cashTx.id, usdTx.id, receivableTx.id]);
    expect(
      ids({
        mode: "all",
        accountIds: [cash.id],
        accountTypes: ["credit_card"],
      })
    ).toEqual([]);
    expect(ids({ mode: "all", receivablesOnly: true })).toEqual([
      receivableTx.id,
    ]);

    expect(
      countActiveFilters(
        {
          mode: "all",
          month: "2026-03",
          accountIds: [cash.id],
          accountTypes: ["liquid"],
          receivablesOnly: true,
          accountId: "",
          categoryName: "",
          tag: "",
          sign: "all",
          search: "",
          includeExcluded: false,
          showFuture: true,
        },
        "2026-03"
      )
    ).toBe(4);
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

describe("column filters", () => {
  it("matches text, number, date and account operators", () => {
    const { data, income, expense } = setup();
    const run = (
      column: TransactionFilterColumn,
      operator: TransactionColumnFilterOperator,
      value: string
    ) =>
      filterTransactions(data, {
        mode: "all",
        columnFilters: [{ id: "f1", column, operator, value }],
      }).map((tx) => tx.id);

    expect(run("payee", "contains", "super")).toEqual([expense.id]);
    expect(run("categoryName", "equals", "Supermercado")).toEqual([expense.id]);
    expect(run("amount", "lt", "0")).toEqual([expense.id]);
    expect(run("amount", "gte", "500")).toEqual([income.id]);
    expect(run("date", "after", "2026-12-05")).toEqual([expense.id]);
    expect(run("date", "before", "2026-12-05")).toEqual([income.id]);
    expect(run("account", "equals", "Efectivo")).toEqual([income.id]);
    expect(run("tags", "contains", "ingreso")).toEqual([income.id]);
    expect(run("notes", "contains", "compra")).toEqual([expense.id]);
    expect(run("closingPeriod", "equals", "2026-12")).toEqual([
      income.id,
      expense.id,
    ]);
  });

  it("combines column filters with AND and counts active values", () => {
    const { data, expense } = setup();
    const filters = {
      mode: "month" as const,
      month: "2026-12",
      columnFilters: [
        createColumnFilter("f1", "payee"),
        createColumnFilter("f2", "amount"),
      ],
    };
    filters.columnFilters[0].value = "super";
    filters.columnFilters[1].operator = "lt";
    filters.columnFilters[1].value = "0";
    expect(filterTransactions(data, filters).map((tx) => tx.id)).toEqual([
      expense.id,
    ]);
    expect(countActiveFilters(filters, "2026-12")).toBe(2);
    expect(
      countActiveFilters(
        createResetTransactionFilters("2026-12", true),
        "2026-12"
      )
    ).toBe(0);
    expect(
      createResetTransactionFilters("2026-12", true).columnFilters
    ).toEqual([]);
  });

  it("offers operators according to the column kind", () => {
    expect(operatorsForColumn("amount").map((o) => o.value)).toEqual([
      "equals",
      "gt",
      "lt",
      "gte",
      "lte",
    ]);
    expect(operatorsForColumn("date").map((o) => o.value)).toEqual([
      "equals",
      "before",
      "after",
    ]);
    expect(operatorsForColumn("payee").map((o) => o.value)).toEqual([
      "contains",
      "equals",
      "not_equals",
    ]);
    expect(createColumnFilter("f9", "amount").operator).toBe("equals");
  });

  it("returns all rows for an empty filter value or invalid amount", () => {
    const { data } = setup();
    expect(
      filterTransactions(data, {
        mode: "all",
        columnFilters: [
          { id: "f1", column: "payee", operator: "contains", value: "  " },
        ],
      })
    ).toHaveLength(2);
    expect(
      filterTransactions(data, {
        mode: "all",
        columnFilters: [
          { id: "f1", column: "amount", operator: "gt", value: "abc" },
        ],
      })
    ).toHaveLength(2);
  });
});

describe("period grouping", () => {
  it("groups rows by closing/month period descending", () => {
    const { data, income, expense } = setup();
    const card = newAccount({
      name: "Visa",
      type: "credit_card",
      currency: "UYU",
      balanceMinor: 0,
      excluded: false,
      archivedAt: null,
      cardClosingDay: 10,
      cardDueDay: 20,
    });
    data.accounts.push(card);
    const cardTx = newTransaction({
      accountId: card.id,
      date: "2026-12-15",
      amountMinor: -5000,
      payee: "Tienda",
      categoryName: "Ropa",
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
    });
    data.transactions.push(cardTx);
    const groups = groupTransactionsByPeriod(data, [cardTx, expense, income]);
    expect(groups.map((g) => g.period)).toEqual(["2027-01", "2026-12"]);
    expect(groups[0].rows.map((t) => t.id)).toEqual([cardTx.id]);
    expect(groups[1].rows.map((t) => t.id)).toEqual([expense.id, income.id]);
    expect(groups[1].label).toBe("Diciembre de 2026");
    expect(formatPeriodGroupLabel("2027-01")).toBe("Enero de 2027");
  });
});
