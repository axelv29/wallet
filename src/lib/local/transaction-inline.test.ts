import { describe, expect, it } from "vitest";

import {
  applyInlineTransactionPatch,
  formatMinorForInlineInput,
} from "./transaction-inline";
import { newTransaction } from "./types";

describe("transaction inline helpers", () => {
  it("formats minor units for inline input without trailing zeros", () => {
    expect(formatMinorForInlineInput(-432000)).toBe("-4320");
    expect(formatMinorForInlineInput(2190)).toBe("21,9");
    expect(formatMinorForInlineInput(50000)).toBe("500");
    expect(formatMinorForInlineInput(-125)).toBe("-1,25");
  });

  it("patches only the matching transaction and bumps updatedAt", () => {
    const base = newTransaction({
      accountId: "11111111-1111-4111-8111-111111111111",
      date: "2026-12-01",
      amountMinor: -1000,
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
      amountExpression: null,
      installmentIndex: null,
      installmentCount: null,
      dedupeHash: null,
    });
    const other = { ...base, id: "22222222-2222-4222-8222-222222222222" };
    const next = applyInlineTransactionPatch(
      [base, other],
      base.id,
      { payee: "Nuevo", amountMinor: -2500 },
      "2026-12-23T00:00:00.000Z"
    );
    expect(next[0]).toMatchObject({
      payee: "Nuevo",
      amountMinor: -2500,
      updatedAt: "2026-12-23T00:00:00.000Z",
    });
    expect(next[1]).toBe(other);
    expect(applyInlineTransactionPatch([base], base.id, {})).toEqual([base]);
  });
});
