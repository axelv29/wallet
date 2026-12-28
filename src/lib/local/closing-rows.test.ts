import { describe, expect, it } from "vitest";

import { buildClosingRows, resolveClosingCard } from "./closing-rows";
import { CARD_PAYMENT_TAG } from "./credit-card";
import { createDefaultData, newAccount, newTransaction } from "./types";

const card = newAccount({
  name: "Visa",
  type: "credit_card",
  customType: null,
  currency: "UYU",
  balanceMinor: 0,
  excluded: false,
  archivedAt: null,
  cardClosingDay: 5,
  cardDueDay: 20,
});

const archivedCard = newAccount({
  ...card,
  name: "Vieja",
  archivedAt: "2026-01-01T00:00:00.000Z",
});

function makeTx(overrides: Partial<Parameters<typeof newTransaction>[0]>) {
  return newTransaction({
    accountId: card.id,
    date: "2026-12-01",
    amountMinor: -10000,
    payee: "Comercio",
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

describe("buildClosingRows", () => {
  it("builds one summary row per card and period with movements", () => {
    const data = createDefaultData();
    const liquid = newAccount({
      name: "Efectivo",
      type: "liquid",
      customType: null,
      currency: "UYU",
      balanceMinor: 0,
      excluded: false,
      archivedAt: null,
      cardClosingDay: null,
      cardDueDay: null,
    });
    data.accounts = [card, archivedCard, liquid];
    data.transactions = [
      makeTx({}),
      makeTx({
        accountId: card.id,
        amountMinor: 2500,
        tags: [CARD_PAYMENT_TAG],
      }),
      makeTx({ accountId: archivedCard.id }),
      makeTx({ accountId: liquid.id }),
    ];

    const rows = buildClosingRows(
      data,
      ["2026-12", "2027-01"],
      new Date(2026, 11, 10)
    );
    expect(rows["2027-01"]).toBeUndefined();
    expect(rows["2026-12"]).toHaveLength(1);
    expect(rows["2026-12"][0]).toMatchObject({
      accountId: card.id,
      accountName: "Visa",
      period: "2026-12",
      status: "closed_not_due",
      totalMinor: -10000,
      currency: "UYU",
    });
    expect(rows["2026-12"][0].detail.length).toBeGreaterThan(0);
  });

  it("uses the requested reference date for status and skips cards without activity", () => {
    const data = createDefaultData();
    data.accounts = [card];
    data.transactions = [makeTx({ date: "2026-12-01" })];

    expect(
      buildClosingRows(data, ["2026-12"], new Date(2026, 11, 1))["2026-12"][0]
        .status
    ).toBe("not_closed");
    expect(
      buildClosingRows(data, ["2026-12"], new Date(2026, 11, 25))["2026-12"][0]
        .status
    ).toBe("overdue");

    data.transactions = [];
    expect(buildClosingRows(data, ["2026-12"])).toEqual({});
  });

  it("can limit closing rows to one card", () => {
    const otherCard = newAccount({
      ...card,
      name: "Mastercard",
    });
    const data = createDefaultData();
    data.accounts = [card, otherCard];
    data.transactions = [
      makeTx({}),
      makeTx({ accountId: otherCard.id, date: "2026-12-02" }),
    ];

    const rows = buildClosingRows(
      data,
      ["2026-12"],
      new Date(2026, 11, 10),
      otherCard.id
    );
    expect(rows["2026-12"]).toHaveLength(1);
    expect(rows["2026-12"][0].accountId).toBe(otherCard.id);
  });
});

describe("resolveClosingCard", () => {
  const liquid = newAccount({
    name: "Efectivo",
    type: "liquid",
    customType: null,
    currency: "UYU",
    balanceMinor: 0,
    excluded: false,
    archivedAt: null,
    cardClosingDay: null,
    cardDueDay: null,
  });
  const cardWithoutSchedule = newAccount({
    ...card,
    name: "Sin ciclo",
    cardClosingDay: null,
    cardDueDay: null,
  });
  const accounts = [card, liquid, archivedCard, cardWithoutSchedule];

  it("returns the card only when the table is filtered to that single card", () => {
    expect(resolveClosingCard(accounts, {})).toBeNull();
    expect(resolveClosingCard(accounts, { accountId: liquid.id })).toBeNull();
    expect(
      resolveClosingCard(accounts, { accountId: archivedCard.id })
    ).toBeNull();
    expect(
      resolveClosingCard(accounts, { accountId: cardWithoutSchedule.id })
    ).toBeNull();
    expect(resolveClosingCard(accounts, { accountId: card.id })).toBe(card);
    expect(resolveClosingCard(accounts, { accountIds: [card.id] })).toBe(card);
    expect(
      resolveClosingCard(accounts, {
        accountId: card.id,
        accountIds: [card.id],
      })
    ).toBe(card);
    expect(
      resolveClosingCard(accounts, { accountIds: [card.id, liquid.id] })
    ).toBeNull();
    expect(
      resolveClosingCard(accounts, { accountTypes: ["credit_card"] })
    ).toBeNull();
    expect(
      resolveClosingCard(accounts, {
        accountId: card.id,
        accountTypes: ["credit_card"],
      })
    ).toBe(card);
    expect(
      resolveClosingCard(accounts, {
        accountId: card.id,
        accountTypes: ["liquid"],
      })
    ).toBeNull();
  });
});
