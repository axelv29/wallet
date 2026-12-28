import { describe, expect, it } from "vitest";

import { convertTransferAmount, createTransferTransactions } from "./transfers";
import { newAccount } from "./types";

function account(name: string, currency: "UYU" | "USD") {
  return newAccount({
    name,
    type: "debit",
    currency,
    balanceMinor: 0,
    excluded: false,
    archivedAt: null,
    cardClosingDay: null,
    cardDueDay: null,
  });
}

describe("transfers", () => {
  it("converts amounts between currencies using settings rates", () => {
    const settings = {
      currency: "UYU" as const,
      showSymbol: true,
      decimals: 2,
      amountStyle: "default" as const,
      excludedBalanceCats: [],
      rates: { USD: 40 },
      viewPrefs: {},
    };
    expect(convertTransferAmount("UYU", "UYU", 100000, settings)).toBe(100000);
    expect(convertTransferAmount("USD", "UYU", 10000, settings)).toBe(400000);
    expect(convertTransferAmount("UYU", "USD", 400000, settings)).toBe(10000);
    expect(
      convertTransferAmount("USD", "UYU", 10000, { ...settings, rates: {} })
    ).toBeNull();
  });

  it("creates a negative source leg and positive destination leg", () => {
    const from = account("Banco", "UYU");
    const to = account("Ahorro", "USD");
    const [outTx, inTx] = createTransferTransactions({
      fromAccount: from,
      toAccount: to,
      date: "2026-12-23",
      amountMinor: 400000,
      toAmountMinor: 10000,
      notes: "Ahorro",
      tags: ["Ahorro"],
      id: "11111111-1111-4111-8111-111111111111",
    });
    expect(outTx.amountMinor).toBe(-400000);
    expect(outTx.accountId).toBe(from.id);
    expect(outTx.categoryName).toBe("Transferencias");
    expect(outTx.splitGroup).toBe(
      "transfer-11111111-1111-4111-8111-111111111111"
    );
    expect(inTx.amountMinor).toBe(10000);
    expect(inTx.accountId).toBe(to.id);
    expect(inTx.tags).toEqual(["Ahorro"]);
    expect(outTx.tags).toEqual(["Ahorro"]);
    expect(inTx.id).not.toBe(outTx.id);
  });
});
