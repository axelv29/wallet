import { describe, expect, it } from "vitest";

import {
  computeDedupeHash,
  exportWalletBackup,
  importV1Backup,
} from "./backup";
import { createDefaultData } from "./types";

const v1Backup = {
  version: 1,
  accounts: [
    {
      id: "acc-1",
      name: "BROU",
      type: "liquid",
      currency: "UYU",
      balance: 15000,
      excluded: false,
    },
    {
      id: "acc-2",
      name: "Visa",
      type: "credit_card",
      currency: "UYU",
      balance: 0,
      excluded: false,
      card_closing_day: 5,
      card_due_day: 15,
    },
  ],
  transactions: [
    {
      id: "tx-1",
      date: "2026-11-03",
      account_id: "acc-1",
      payee: "Supermercado",
      category_name: "Supermercado",
      amount: -1234.5,
      notes: "Compra",
      tags: ["Oculto"],
      is_receivable: false,
      excluded: false,
    },
    {
      id: "tx-2",
      date: "2026-11-10",
      account_id: "acc-2",
      payee: "Cuota 1",
      category_name: "Tecnología",
      amount: -2000,
      notes: "",
      tags: [],
      installment_group: "grp-1",
      installment_total: 3,
      installment_index: 1,
    },
    {
      id: "tx-3",
      date: "bad-date",
      account_id: "acc-1",
      amount: -100,
    },
  ],
  predefined: {
    categories: [{ name: "Mascotas", icon: "paw" }],
    tags: [{ name: "Viaje", color: "#3b82f6" }],
    payees: ["Panadería"],
    account_types: [{ id: "custom-1", label: "Billetera" }],
  },
  settings: {
    currency: "UYU",
    showSymbol: true,
    decimals: 2,
    amountStyle: "default",
    excludedBalanceCats: ["Transferencias", "Ajuste de saldo", "Pagos"],
    geminiKey: "secreto-no-migrar",
    viewPrefs: { showColNotes: false },
  },
};

describe("importV1Backup", () => {
  it("migra cuentas, movimientos, listas y settings a modelo v2", () => {
    const report = importV1Backup(v1Backup, "replace");
    expect(report.stats.accounts).toBe(2);
    expect(report.stats.transactions).toBe(2);
    expect(report.stats.skippedTransactions).toBe(1);
    expect(report.warnings.some((w) => w.includes("Gemini"))).toBe(true);

    expect(report.data.settings.currency).toBe("UYU");
    expect(report.data.settings.viewPrefs.showColNotes).toBe(false);
    expect(report.data.settings.viewPrefs.showColDate).toBe(true);

    const brou = report.data.accounts.find((a) => a.name === "BROU");
    const visa = report.data.accounts.find((a) => a.name === "Visa");
    expect(brou?.balanceMinor).toBe(1500000);
    expect(visa?.cardClosingDay).toBe(5);
    expect(visa?.cardDueDay).toBe(15);

    const expense = report.data.transactions.find(
      (t) => t.payee === "Supermercado"
    );
    expect(expense?.amountMinor).toBe(-123450);
    expect(expense?.accountId).toBe(brou?.id);
    expect(expense?.tags).toEqual(["Oculto"]);
    expect(expense?.dedupeHash).toBeTruthy();

    const installment = report.data.transactions.find(
      (t) => t.payee === "Cuota 1"
    );
    expect(installment?.installmentIndex).toBe(1);
    expect(installment?.installmentCount).toBe(3);
    expect(installment?.splitGroup).toMatch(/^cuotas-/);

    expect(report.data.categories.some((c) => c.name === "Mascotas")).toBe(
      true
    );
    expect(report.data.tags.some((t) => t.name === "Viaje")).toBe(true);
    expect(report.data.payees.some((p) => p.name === "Panadería")).toBe(true);
    expect(report.data.accountTypes.some((t) => t.label === "Billetera")).toBe(
      true
    );
  });

  it("en modo merge deduplica movimientos por hash y conserva datos previos", () => {
    const current = createDefaultData();
    const first = importV1Backup(v1Backup, "replace");
    const merged = importV1Backup(v1Backup, "merge", first.data);
    expect(merged.data.accounts).toHaveLength(first.data.accounts.length);
    expect(merged.data.transactions).toHaveLength(
      first.data.transactions.length
    );
    // 1 movimiento inválido + 2 duplicados por hash
    expect(merged.stats.skippedTransactions).toBe(3);
    expect(current.accounts).toHaveLength(0);
  });

  it("rechaza archivos que no son backup", () => {
    expect(() => importV1Backup({ hola: "mundo" })).toThrow(/backup válido/);
  });

  it("exporta backup v2 con filtro de fechas y dedupe hash estable", () => {
    const data = importV1Backup(v1Backup, "replace").data;
    const exported = exportWalletBackup(data, { from: "2026-11-05" });
    const txs = exported.transactions as { date: string }[];
    expect(txs).toHaveLength(1);
    expect(txs[0].date).toBe("2026-11-10");
    expect(
      computeDedupeHash({
        date: "2026-11-03",
        accountId: "acc",
        amountMinor: -100,
        payee: "A",
        notes: "",
      })
    ).toBe(
      computeDedupeHash({
        date: "2026-11-03",
        accountId: "acc",
        amountMinor: -100,
        payee: "A",
        notes: "",
      })
    );
  });
});
