import { describe, expect, it } from "vitest";

import { localWalletDataSchema } from "./schema";
import {
  addDemoData,
  hasDemoData,
  createDemoWalletData,
  stripDemoData,
} from "./demo-data";
import { createDefaultData, newAccount } from "./types";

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

describe("demo sandbox helpers", () => {
  it("creates a standalone demo wallet without touching real data", () => {
    const demo = createDemoWalletData("2026-12-23");
    expect(localWalletDataSchema.safeParse(demo).success).toBe(true);
    expect(hasDemoData(demo)).toBe(true);
    expect(demo.transactions.length).toBeGreaterThan(30);
  });

  it("strips demo records while preserving real accounts and transactions", () => {
    const real = createDefaultData();
    const account = newAccount({
      name: "Real",
      type: "debit",
      currency: "UYU",
      balanceMinor: 1000,
      excluded: false,
      archivedAt: null,
      cardClosingDay: null,
      cardDueDay: null,
    });
    real.accounts.push(account);
    const mixed = addDemoData(real, "2026-12-23");
    const cleaned = stripDemoData(mixed);
    expect(cleaned.accounts.map((a) => a.name)).toEqual(["Real"]);
    expect(cleaned.transactions).toHaveLength(0);
    expect(cleaned.tags.map((t) => t.name)).toEqual([
      "Pago de tarjeta",
      "Oculto",
    ]);
    expect(cleaned.accountTypes).toHaveLength(0);
    expect(cleaned.settings.rates.USD).toBe(40);
    expect(stripDemoData(real)).toBe(real);
  });
});
