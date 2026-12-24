import { describe, expect, it } from "vitest";

import { computeWalletBalances } from "@/lib/local/adapters";
import { createDefaultData, newAccount } from "@/lib/local/types";
import { buildSidebarAccountGroups } from "./accounts";

function account(overrides: Partial<Parameters<typeof newAccount>[0]> = {}) {
  return newAccount({
    name: "Cuenta",
    type: "liquid",
    currency: "UYU",
    balanceMinor: 0,
    excluded: false,
    archivedAt: null,
    cardClosingDay: null,
    cardDueDay: null,
    ...overrides,
  });
}

describe("sidebar account groups", () => {
  it("groups liquid, credit and custom accounts with converted totals", () => {
    const data = createDefaultData();
    data.settings.rates = { USD: 40 };
    const cash = account({ name: "Efectivo", balanceMinor: 10000 });
    const usd = account({
      name: "Cuenta USD",
      currency: "USD",
      balanceMinor: 1000,
    });
    const card = account({
      name: "Visa",
      type: "credit_card",
      balanceMinor: -5000,
      cardClosingDay: 5,
      cardDueDay: 20,
    });
    const custom = account({
      name: "Plazo fijo",
      type: "other",
      customType: "Inversiones",
      balanceMinor: 2000,
    });
    const archived = account({
      name: "Vieja",
      balanceMinor: 9999,
      archivedAt: "2026-01-01T00:00:00.000Z",
    });
    data.accounts = [cash, usd, card, custom, archived];
    data.accountTypes = [{ id: "inv", label: "Inversiones" }];
    data.transactions = [];

    const balances = computeWalletBalances(data);
    const groups = buildSidebarAccountGroups(data, balances);

    expect(groups.map((group) => group.key)).toEqual([
      "liquid",
      "credit_card",
      "custom:Inversiones",
    ]);
    expect(groups[0].accounts.map((row) => row.account.id)).toEqual([
      cash.id,
      usd.id,
    ]);
    expect(groups[0].accounts[1].showCurrencyCode).toBe(true);
    expect(groups[0].accounts[0].showCurrencyCode).toBe(false);
    expect(groups[0].totalMinor).toBe(50000);
    expect(groups[1].accounts.map((row) => row.account.id)).toEqual([card.id]);
    expect(groups[1].totalMinor).toBe(-5000);
    expect(groups[2].accounts.map((row) => row.account.id)).toEqual([
      custom.id,
    ]);
    expect(groups[2].totalMinor).toBe(2000);
  });

  it("returns null total when a group has an unconvertible currency", () => {
    const data = createDefaultData();
    data.settings.rates = {};
    const cash = account({ balanceMinor: 10000 });
    const usd = account({ currency: "USD", balanceMinor: 1000 });
    data.accounts = [cash, usd];
    data.transactions = [];

    const groups = buildSidebarAccountGroups(data, computeWalletBalances(data));
    expect(groups[0].totalMinor).toBeNull();
  });
});
