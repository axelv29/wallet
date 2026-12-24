import { describe, expect, it } from "vitest";
import {
  computeDashboard,
  formatDeltaText,
  getCalendarInsights,
  getCategoryBreakdown,
  getMonthlySeries,
  getPeriodRange,
} from "./dashboard";
import {
  createDefaultData,
  newAccount,
  newTransaction,
  type LocalAccount,
  type LocalWalletData,
  type LocalTransaction,
} from "./types";

function makeAccount(currency: LocalAccount["currency"] = "UYU"): LocalAccount {
  return newAccount({
    name: "Cuenta",
    type: "liquid",
    currency,
    balanceMinor: 0,
    excluded: false,
    archivedAt: null,
    cardClosingDay: null,
    cardDueDay: null,
  });
}

function setup(currency: LocalAccount["currency"] = "UYU") {
  const data = createDefaultData();
  const account = makeAccount(currency);
  data.accounts.push(account);
  return { data, account };
}

function tx(
  data: LocalWalletData,
  accountId: string,
  overrides: Partial<Omit<LocalTransaction, "id" | "createdAt" | "updatedAt">>
) {
  const created = newTransaction({
    accountId,
    date: "2026-12-10",
    amountMinor: -1000,
    payee: "Comercio",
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
    ...overrides,
  });
  data.transactions.push(created);
  return created;
}

describe("dashboard helpers", () => {
  it("builds period ranges and previous period for month, 3m, 6m and all", () => {
    const month = getPeriodRange(
      { type: "month", month: "2026-12" },
      "2026-12-22"
    );
    expect(month).toMatchObject({
      from: "2026-12-01",
      to: "2026-12-31",
      prevFrom: "2026-11-01",
      prevTo: "2026-11-30",
    });
    expect(month.label).toBe("Diciembre de 2026");
    expect(month.prevLabel).toBe("Nov");

    const last3 = getPeriodRange({ type: "3m" }, "2026-12-22");
    expect(last3.from).toBe("2026-10-01");
    expect(last3.to).toBe("2026-12-22");
    expect(last3.prevTo).toBe("2026-09-30");

    const all = getPeriodRange({ type: "all" }, "2026-12-22");
    expect(all.from).toBeNull();
    expect(all.label).toBe("Histórico");

    const custom = getPeriodRange(
      { type: "range", from: "2026-12-01", to: "2026-12-15" },
      "2026-12-22"
    );
    expect(custom).toMatchObject({
      from: "2026-12-01",
      to: "2026-12-15",
      prevFrom: "2026-11-16",
      prevTo: "2026-11-30",
    });
    expect(custom.label).toBe("01/12/2026 – 15/12/2026");
  });

  it("computes totals, previous delta, savings pct, categories and top lists", () => {
    const { data, account } = setup();
    tx(data, account.id, {
      date: "2026-12-05",
      amountMinor: 100000,
      categoryName: "Sueldo",
    });
    tx(data, account.id, {
      date: "2026-12-10",
      amountMinor: -30000,
      categoryName: "Alimentación",
    });
    tx(data, account.id, {
      date: "2026-12-12",
      amountMinor: -20000,
      categoryName: "Transporte",
    });
    tx(data, account.id, {
      date: "2026-12-12",
      amountMinor: -10000,
      categoryName: "Ajuste de saldo",
    });
    tx(data, account.id, {
      date: "2026-11-10",
      amountMinor: -15000,
      categoryName: "Alimentación",
    });
    tx(data, account.id, {
      date: "2026-12-14",
      amountMinor: -9000,
      excluded: true,
      categoryName: "Ocio",
    });
    const parent = tx(data, account.id, {
      date: "2026-12-15",
      amountMinor: -5000,
      categoryName: "Hogar",
    });
    tx(data, account.id, {
      date: "2026-12-15",
      amountMinor: -2000,
      categoryName: "Hogar",
      splitParentId: parent.id,
    });

    const result = computeDashboard(data, {
      period: { type: "month", month: "2026-12" },
      today: "2026-12-22",
    });
    expect(result.totals).toEqual({
      incomeMinor: 100000,
      expenseMinor: 55000,
      netMinor: 45000,
      unconvertedCount: 0,
    });
    expect(result.prevTotals.expenseMinor).toBe(15000);
    expect(result.savingsPct).toBe(45);
    expect(result.categories.map((c) => c.name)).toEqual([
      "Alimentación",
      "Transporte",
      "Hogar",
    ]);
    expect(result.categories[0].changePct).toBe(100);
    expect(result.recent.length).toBe(4);
    expect(result.topExpenses[0].amountMinor).toBe(-30000);
    expect(result.topIncomes[0].amountMinor).toBe(100000);
  });

  it("converts multi-currency amounts and counts missing rates", () => {
    const { data } = setup("USD");
    const second = makeAccount("EUR");
    data.accounts.push(second);
    data.settings.rates = { USD: 40 };
    tx(data, data.accounts[0].id, {
      date: "2026-12-10",
      amountMinor: -1000,
      payee: "USD gasto",
    });
    tx(data, second.id, {
      date: "2026-12-10",
      amountMinor: 1000,
      payee: "Otro",
    });

    const result = computeDashboard(data, {
      period: { type: "month", month: "2026-12" },
      today: "2026-12-22",
    });
    expect(result.totals.expenseMinor).toBe(40000);
    expect(result.totals.unconvertedCount).toBe(1);
  });

  it("builds category breakdown for income mode and monthly series of 6 months", () => {
    const { data, account } = setup();
    tx(data, account.id, {
      date: "2026-12-05",
      amountMinor: 10000,
      categoryName: "Sueldo",
    });
    tx(data, account.id, {
      date: "2026-10-05",
      amountMinor: 8000,
      categoryName: "Sueldo",
    });
    const dec = data.transactions.filter((t) => t.date.startsWith("2026-12"));
    const income = getCategoryBreakdown(data, dec, [], "income");
    expect(income[0]).toMatchObject({
      name: "Sueldo",
      amountMinor: 10000,
      pct: 100,
    });
    const series = getMonthlySeries(data, "2026-12");
    expect(series).toHaveLength(6);
    expect(series[5].month).toBe("2026-12");
    expect(series[5].incomeMinor).toBe(10000);
    expect(series[3].month).toBe("2026-10");
    expect(series[3].incomeMinor).toBe(8000);
  });

  it("computes calendar daily spend, projection, streak and weekday averages", () => {
    const { data, account } = setup();
    tx(data, account.id, { date: "2026-12-01", amountMinor: -2000 });
    tx(data, account.id, { date: "2026-12-20", amountMinor: -5000 });
    tx(data, account.id, { date: "2026-12-22", amountMinor: -1000 });
    tx(data, account.id, { date: "2026-11-15", amountMinor: -4000 });

    const cal = getCalendarInsights(data, "2026-12", null, "2026-12-22");
    expect(cal.dailyExpenseMinor[1]).toBe(2000);
    expect(cal.dailyExpenseMinor[20]).toBe(5000);
    expect(cal.totalSpendMinor).toBe(8000);
    expect(cal.prevMonthTotalMinor).toBe(4000);
    expect(cal.deltaPct).toBe(100);
    expect(cal.bestDay).toBe(20);
    expect(cal.streak).toBe(0);
    expect(cal.daysWithExpense).toBe(3);
    expect(cal.weekdayAvgs).toHaveLength(7);
    expect(cal.todaySpendMinor).toBe(1000);
  });

  it("formats period deltas and skips missing baselines", () => {
    expect(formatDeltaText(120, 100, "mes anterior")).toBe(
      "+20% vs mes anterior"
    );
    expect(formatDeltaText(80, 100, "mes anterior")).toBe(
      "-20% vs mes anterior"
    );
    expect(formatDeltaText(100, 100, "mes anterior")).toBe(
      "+0% vs mes anterior"
    );
    expect(formatDeltaText(100, 0, "mes anterior")).toBeUndefined();
  });
});
