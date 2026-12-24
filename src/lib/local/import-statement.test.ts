import { describe, expect, it } from "vitest";

import { localWalletDataSchema } from "./schema";
import { createDefaultData, newAccount } from "./types";
import {
  autoMapColumns,
  buildImportCandidates,
  commitStatementImport,
  parseCsv,
  parseInstallment,
  parseStatementDate,
  parseStatementNumber,
  splitStatementRows,
} from "./import-statement";

describe("statement import parsing", () => {
  it("parses quoted CSV with auto separator and splits headers", () => {
    const rows = parseCsv(
      'Fecha;Beneficiario;Monto;Notas\r\n23/12/2026;"Tienda, Inglesa";-1.234,56;"Compra; semanal"\r\n'
    );
    expect(rows).toEqual([
      ["Fecha", "Beneficiario", "Monto", "Notas"],
      ["23/12/2026", "Tienda, Inglesa", "-1.234,56", "Compra; semanal"],
    ]);
    expect(parseCsv("a\tb\n1\t2")).toEqual([
      ["a", "b"],
      ["1", "2"],
    ]);
    const split = splitStatementRows(rows, true);
    expect(split.headers).toEqual(["Fecha", "Beneficiario", "Monto", "Notas"]);
    expect(split.dataRows).toHaveLength(1);
    expect(splitStatementRows(rows, false).headers).toEqual([
      "Columna 1",
      "Columna 2",
      "Columna 3",
      "Columna 4",
    ]);
  });

  it("auto-maps Spanish and English headers", () => {
    expect(
      autoMapColumns([
        "Fecha",
        "Descripción",
        "Débito",
        "Crédito",
        "Categoría",
        "Observaciones",
        "Cuota",
        "Saldo",
      ])
    ).toEqual({
      0: "date",
      1: "payee",
      2: "debit",
      3: "credit",
      4: "category",
      5: "notes",
      6: "installment",
      7: "ignore",
    });
  });

  it("parses dates in common formats and rejects invalid dates", () => {
    expect(parseStatementDate("2026-12-23")).toBe("2026-12-23");
    expect(parseStatementDate("23/12/2026")).toBe("2026-12-23");
    expect(parseStatementDate("23/12/26", "dd/mm/yy")).toBe("2026-12-23");
    expect(parseStatementDate("12/23/2026", "mm/dd/yyyy")).toBe("2026-12-23");
    expect(parseStatementDate("2026/12/23")).toBe("2026-12-23");
    expect(parseStatementDate("23 dic 2026")).toBe("2026-12-23");
    expect(parseStatementDate("31/02/2026")).toBeNull();
    expect(parseStatementDate("")).toBeNull();
  });

  it("parses localized numbers including currency symbols and negatives", () => {
    expect(parseStatementNumber("-1.234,56", "auto")).toBe(-1234.56);
    expect(parseStatementNumber("$ 1,234.56", "auto")).toBe(1234.56);
    expect(parseStatementNumber("(50,25)", "auto")).toBe(-50.25);
    expect(parseStatementNumber("1.234,56", "es")).toBe(1234.56);
    expect(parseStatementNumber("1,234.56", "en")).toBe(1234.56);
    expect(parseStatementNumber("abc", "auto")).toBeNull();
    expect(parseStatementNumber("", "auto")).toBeNull();
  });

  it("parses installment markers", () => {
    expect(parseInstallment("3/6")).toEqual({ index: 3, total: 6 });
    expect(parseInstallment("Cuota 2 de 12")).toEqual({ index: 2, total: 12 });
    expect(parseInstallment("4 de 9 cuotas")).toEqual({ index: 4, total: 9 });
    expect(parseInstallment("sin cuotas")).toBeNull();
    expect(parseInstallment("0/6")).toBeNull();
    expect(parseInstallment("7/6")).toBeNull();
  });
});

describe("statement import mapping and commit", () => {
  function built() {
    const headers = [
      "Fecha",
      "Beneficiario",
      "Débito",
      "Crédito",
      "Categoría",
      "Etiquetas",
      "Cuotas",
    ];
    const rows = [
      [
        "23/12/2026",
        "SUPERMERCADO DEVOTO",
        "1500,50",
        "",
        "Café",
        "Casa;Semanal",
        "",
      ],
      ["22/12/2026", "SUELDO", "", "120000", "", "Fijo", ""],
      ["20/12/2026", "TIENDAMIA", "8300", "", "Tecnología", "", "1/6"],
      ["fecha mala", "Malo", "100", "", "", "", ""],
      ["21/12/2026", "Cero", "0", "", "", "", ""],
    ];
    const split = splitStatementRows([headers, ...rows], true);
    const mapping = autoMapColumns(split.headers);
    return buildImportCandidates(split.dataRows, mapping, {
      accountId: "11111111-1111-4111-8111-111111111111",
      accountCurrency: "UYU",
    });
  }

  it("builds candidates from mapped columns and reports invalid rows", () => {
    const { candidates, issues } = built();
    expect(candidates).toHaveLength(3);
    expect(issues).toHaveLength(2);
    expect(candidates[0]).toMatchObject({
      date: "2026-12-23",
      amountMinor: -150050,
      payee: "Supermercado Devoto",
      categoryName: "Café",
      tags: ["Casa", "Semanal"],
    });
    expect(candidates[1]).toMatchObject({
      amountMinor: 12000000,
      payee: "Sueldo",
      categoryName: "Sin asignar",
    });
    expect(candidates[2]).toMatchObject({
      installmentIndex: 1,
      installmentCount: 6,
    });
    expect(candidates.every((tx) => Boolean(tx.dedupeHash))).toBe(true);
  });

  it("commits candidates, adds lists and dedupes by hash", () => {
    const base = createDefaultData();
    const account = newAccount({
      name: "Cuenta",
      type: "debit",
      currency: "UYU",
      balanceMinor: 0,
      excluded: false,
      archivedAt: null,
      cardClosingDay: null,
      cardDueDay: null,
    });
    base.accounts.push(account);
    const { candidates } = built();
    const first = commitStatementImport(base, candidates);
    expect(first.imported).toBe(3);
    expect(first.skipped).toBe(0);
    expect(first.newCategories).toEqual(["Café"]);
    expect(first.newTags).toEqual(["Casa", "Semanal", "Fijo"]);
    expect(first.newPayees).toContain("Supermercado Devoto");
    expect(first.data.transactions).toHaveLength(3);

    const second = commitStatementImport(first.data, candidates);
    expect(second.imported).toBe(0);
    expect(second.skipped).toBe(3);
    expect(second.data.transactions).toHaveLength(3);
    expect(localWalletDataSchema.safeParse(second.data).success).toBe(true);
  });
});
