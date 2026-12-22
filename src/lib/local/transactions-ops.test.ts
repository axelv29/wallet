import { describe, expect, it } from "vitest";

import {
  addMonthsToIsoDate,
  commitSplits,
  deleteTransactionWithDependents,
  generateInstallments,
  getInstallmentGroup,
  getReceivableStatus,
  getSplitChildren,
  installmentGroupOf,
  settleReceivable,
} from "./transactions-ops";
import {
  newTransaction,
  type LocalTransaction,
  type LocalWalletData,
} from "./types";

function makeTx(overrides: Partial<LocalTransaction> = {}): LocalTransaction {
  return newTransaction({
    accountId: "11111111-1111-4111-8111-111111111111",
    date: "2026-01-31",
    amountMinor: -10000,
    payee: "Tienda",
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
    closingPeriod: null,
    amountExpression: null,
    installmentIndex: null,
    installmentCount: null,
    dedupeHash: null,
    ...overrides,
  });
}

describe("transactions-ops", () => {
  it("adds months clamping the day to the target month", () => {
    expect(addMonthsToIsoDate("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonthsToIsoDate("2026-01-31", 3)).toBe("2026-04-30");
  });

  it("generates installments whose signed amounts sum to the parent total", () => {
    const tx = makeTx({ amountMinor: -10000, date: "2026-03-20" });
    const list = generateInstallments(tx, 3);
    expect(list).toHaveLength(3);
    expect(list.map((i) => i.date)).toEqual([
      "2026-03-20",
      "2026-04-20",
      "2026-05-20",
    ]);
    expect(list.map((i) => i.amountMinor)).toEqual([-3333, -3333, -3334]);
    expect(list.map((i) => i.installmentIndex)).toEqual([1, 2, 3]);
    expect(list.reduce((sum, i) => sum + i.amountMinor, 0)).toBe(-10000);
    expect(installmentGroupOf(list[0])).toBeTruthy();
    const data = { transactions: list } as LocalWalletData;
    expect(getInstallmentGroup(data, list[1])).toHaveLength(3);
  });

  it("replaces split children keeping the parent total", () => {
    const parent = makeTx();
    const first = [makeTx({ splitParentId: parent.id })];
    const withOld = [parent, ...first];
    const updated = commitSplits(withOld, parent.id, [
      { amountMinor: 4000, notes: "Uno", tags: ["A"], categoryName: "Hogar" },
      { amountMinor: 6000, notes: "Dos", tags: [], categoryName: "Ocio" },
    ]);
    const children = getSplitChildren(updated, parent.id);
    expect(children).toHaveLength(2);
    expect(children.map((c) => c.amountMinor)).toEqual([-4000, -6000]);
    expect(children[0].notes).toBe("Uno");
    expect(children[0].tags).toEqual(["A"]);
    expect(updated.find((t) => t.id === parent.id)?.splitGroup).toBe(
      `sg-${parent.id}`
    );
  });

  it("settles and reverts receivables with a matching refund transaction", () => {
    const loan = makeTx({
      amountMinor: -5000,
      isReceivable: true,
      debtor: "Ana",
      dueDate: "2026-01-10",
    });
    expect(getReceivableStatus(loan, "2026-01-12")).toBe("overdue");
    expect(getReceivableStatus(loan, "2026-01-10")).toBe("due_today");
    const settled = settleReceivable([loan], loan.id, "2026-01-15");
    expect(settled).toHaveLength(2);
    expect(settled[0].receivableSettledAt).toBeTruthy();
    expect(settled[1].amountMinor).toBe(5000);
    expect(settled[1].payee).toBe("Ana");
    expect(getReceivableStatus(settled[0], "2026-01-15")).toBe("settled");
    const reverted = settleReceivable(settled, loan.id, "2026-01-15");
    expect(reverted).toHaveLength(1);
    expect(reverted[0].receivableSettledAt).toBeNull();
  });

  it("deletes a transaction together with split children and installments", () => {
    const parent = makeTx();
    const child = makeTx({ splitParentId: parent.id });
    const [i1, i2] = generateInstallments(parent, 2);
    expect(
      deleteTransactionWithDependents([parent, child], parent.id)
    ).toHaveLength(0);
    expect(deleteTransactionWithDependents([i1, i2], i1.id)).toHaveLength(0);
  });
});
