import { describe, expect, it } from "vitest";

import {
  applyInlineTransactionPatch,
  formatMinorForInlineInput,
  isInlineTagsValue,
  normalizeInlineTags,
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

  it("supports account and tags patches, clearing closingPeriod on account change", () => {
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
      closingPeriod: "2026-12",
      amountExpression: null,
      installmentIndex: null,
      installmentCount: null,
      dedupeHash: null,
    });
    const next = applyInlineTransactionPatch(
      [base],
      base.id,
      {
        accountId: "22222222-2222-4222-8222-222222222222",
        tags: [" Viaje ", "Viaje", "", "  "],
      },
      "2026-12-24T00:00:00.000Z"
    );
    expect(next[0].accountId).toBe("22222222-2222-4222-8222-222222222222");
    expect(next[0].closingPeriod).toBeNull();
    expect(next[0].tags).toEqual(["Viaje"]);
    expect(next[0].updatedAt).toBe("2026-12-24T00:00:00.000Z");

    // Same account keeps the existing closing period.
    const sameAccount = applyInlineTransactionPatch([base], base.id, {
      accountId: base.accountId,
    });
    expect(sameAccount[0].closingPeriod).toBe("2026-12");

    expect(
      applyInlineTransactionPatch([base], base.id, { date: "2026-13-01" })
    ).toEqual([base]);
    expect(
      applyInlineTransactionPatch([base], base.id, { amountMinor: -1.5 })
    ).toEqual([base]);
    expect(normalizeInlineTags([" a ", "a", " "])).toEqual(["a"]);
    expect(isInlineTagsValue(["a"])).toBe(true);
    expect(isInlineTagsValue("a")).toBe(false);
  });
});
