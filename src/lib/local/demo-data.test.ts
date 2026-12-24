import { describe, expect, it } from "vitest";

import { localWalletDataSchema } from "./schema";
import { addDemoData, hasDemoData } from "./demo-data";
import { createDefaultData } from "./types";

describe("demo data", () => {
  it("adds valid accounts, transactions and lists for a fresh wallet", () => {
    const base = createDefaultData();
    const data = addDemoData(base, "2026-12-23");

    expect(localWalletDataSchema.safeParse(data).success).toBe(true);
    expect(hasDemoData(data)).toBe(true);
    expect(data.accounts.length).toBe(5);
    expect(data.transactions.length).toBeGreaterThanOrEqual(30);

    const accountIds = new Set(data.accounts.map((account) => account.id));
    for (const tx of data.transactions) {
      expect(accountIds.has(tx.accountId)).toBe(true);
    }

    const installments = data.transactions.filter(
      (tx) => tx.splitGroup === "cuotas-demo-notebook"
    );
    expect(installments).toHaveLength(6);
    expect(installments.every((tx) => tx.installmentCount === 6)).toBe(true);

    const parent = data.transactions.find(
      (tx) => tx.splitParentId === null && tx.notes === "Cena con amigos"
    );
    expect(parent).toBeDefined();
    const children = data.transactions.filter(
      (tx) => tx.splitParentId === parent!.id
    );
    expect(children).toHaveLength(3);
    expect(children.reduce((sum, tx) => sum + tx.amountMinor, 0)).toBe(
      parent!.amountMinor
    );

    expect(
      data.transactions.some((tx) => tx.isReceivable && !tx.receivableSettledAt)
    ).toBe(true);
    expect(data.transactions.some((tx) => tx.excluded)).toBe(true);
    expect(data.settings.rates.USD).toBe(40);
  });

  it("is idempotent when loaded twice", () => {
    const first = addDemoData(createDefaultData(), "2026-12-23");
    const second = addDemoData(first, "2026-12-23");
    expect(second.accounts).toHaveLength(first.accounts.length);
    expect(second.transactions).toHaveLength(first.transactions.length);
    expect(second.payees).toHaveLength(first.payees.length);
    expect(second.tags).toHaveLength(first.tags.length);
    expect(second.accountTypes).toHaveLength(first.accountTypes.length);
  });
});
