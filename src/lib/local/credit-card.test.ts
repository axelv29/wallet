import { describe, expect, it } from "vitest";

import {
  addMonths,
  CARD_PAYMENT_TAG,
  getBillingPeriods,
  getCardSchedule,
  getClosingPeriodKey,
  getClosingPeriodTotal,
  getClosingStatus,
  getPaymentTotal,
  isCreditCard,
  listCardSchedule,
} from "./credit-card";
import { newAccount, newTransaction, type LocalTransaction } from "./types";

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

function tx(input: {
  date: string;
  amountMinor: number;
  tags?: string[];
  categoryName?: string;
  excluded?: boolean;
  splitParentId?: string | null;
  closingPeriod?: string | null;
}): LocalTransaction {
  return newTransaction({
    accountId: card.id,
    date: input.date,
    amountMinor: input.amountMinor,
    payee: "Comercio",
    categoryName: input.categoryName ?? "Otros",
    notes: "",
    tags: input.tags ?? [],
    isReceivable: false,
    debtor: null,
    dueDate: null,
    receivableSettledAt: null,
    excluded: input.excluded ?? false,
    splitGroup: null,
    splitParentId: input.splitParentId ?? null,
    closingPeriod: input.closingPeriod ?? null,
    amountExpression: null,
    installmentIndex: null,
    installmentCount: null,
    dedupeHash: null,
  });
}

describe("credit card cycles", () => {
  it("suma meses sin desbordar", () => {
    expect(addMonths("2026-12", 1)).toBe("2027-01");
    expect(addMonths("2026-01", -1)).toBe("2025-12");
    expect(addMonths("2026-06", -12)).toBe("2025-06");
    expect(() => addMonths("2026-13", 1)).toThrow(RangeError);
  });

  it("asigna el período de cierre según día hábil de cierre", () => {
    expect(isCreditCard(card)).toBe(true);
    expect(getClosingPeriodKey("2026-12-05", card)).toBe("2026-12");
    expect(getClosingPeriodKey("2026-12-07", card)).toBe("2026-12");
    expect(getClosingPeriodKey("2026-12-08", card)).toBe("2027-01");
    expect(getClosingPeriodKey("2026-01-31", card)).toBe("2026-02");
  });

  it("deriva cierre y vencimiento ajustados a día hábil", () => {
    // Dic 2026: el 5 es sábado (cierra el 7) y el 20 es domingo (vence el 21).
    expect(getCardSchedule(card, "2026-12")).toEqual({
      period: "2026-12",
      closingDate: "2026-12-07",
      dueDate: "2026-12-21",
    });
    const tight = { ...card, cardClosingDay: 25, cardDueDay: 5 };
    expect(getCardSchedule(tight, "2026-12")).toEqual({
      period: "2026-12",
      closingDate: "2026-12-25",
      dueDate: "2027-01-05",
    });
    // Feb 2026: el 28 es sábado; el cierre 31 se corre al lunes 2 de marzo.
    const feb = { ...card, cardClosingDay: 31, cardDueDay: 28 };
    expect(getCardSchedule(feb, "2026-02")).toEqual({
      period: "2026-02",
      closingDate: "2026-03-02",
      dueDate: "2026-03-30",
    });
    expect(getClosingPeriodKey("2026-03-01", feb)).toBe("2026-02");
    expect(getClosingPeriodKey("2026-03-02", feb)).toBe("2026-02");
    expect(getClosingPeriodKey("2026-03-03", feb)).toBe("2026-03");
    // Si el vencimiento resuelto queda antes o igual al cierre, pasa al mes siguiente.
    const sameDay = { ...card, cardClosingDay: 30, cardDueDay: 31 };
    expect(getCardSchedule(sameDay, "2026-02")).toEqual({
      period: "2026-02",
      closingDate: "2026-03-02",
      dueDate: "2026-03-31",
    });
    expect(listCardSchedule(card, "2026-12", 3).map((s) => s.period)).toEqual([
      "2026-10",
      "2026-11",
      "2026-12",
    ]);
  });

  it("totaliza consumos del ciclo y exclude pagos, excluidos, categorías e hijos de split", () => {
    const txs = [
      tx({ date: "2026-12-01", amountMinor: -10000 }),
      tx({ date: "2026-12-08", amountMinor: -5000 }), // período 2027-01
      tx({ date: "2026-12-03", amountMinor: 10000, tags: [CARD_PAYMENT_TAG] }),
      tx({ date: "2026-12-02", amountMinor: -3000, excluded: true }),
      tx({
        date: "2026-12-02",
        amountMinor: -2000,
        categoryName: "Transferencias",
      }),
      tx({ date: "2026-12-04", amountMinor: -1500, splitParentId: "parent" }),
      tx({ date: "2026-12-04", amountMinor: -4000, closingPeriod: "2026-12" }),
    ];
    expect(getBillingPeriods(card, txs)).toEqual(["2027-01", "2026-12"]);
    expect(
      getClosingPeriodTotal("2026-12", card, txs, ["Transferencias"])
    ).toBe(-14000);
    expect(getClosingPeriodTotal("2027-01", card, txs)).toBe(-5000);
  });

  it("calcula pagos y estados del cierre", () => {
    const txs = [
      tx({ date: "2026-12-01", amountMinor: -10000 }),
      tx({ date: "2026-12-03", amountMinor: 4000, tags: [CARD_PAYMENT_TAG] }),
    ];
    expect(getPaymentTotal("2026-12", card, txs)).toBe(4000);
    expect(
      getClosingStatus("2026-12", card, txs, [], new Date(2026, 11, 1)).status
    ).toBe("not_closed");
    expect(
      getClosingStatus("2026-12", card, txs, [], new Date(2026, 11, 10)).status
    ).toBe("closed_not_due");
    expect(
      getClosingStatus("2026-12", card, txs, [], new Date(2026, 11, 25)).status
    ).toBe("overdue");
    expect(
      getClosingStatus(
        "2026-12",
        card,
        [
          ...txs,
          tx({
            date: "2026-12-04",
            amountMinor: 6000,
            tags: [CARD_PAYMENT_TAG],
          }),
        ],
        [],
        new Date(2026, 11, 25)
      ).status
    ).toBe("paid");
  });
});
