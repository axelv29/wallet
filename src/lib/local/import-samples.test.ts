import { describe, expect, it } from "vitest";

import {
  autoMapColumns,
  buildImportCandidates,
  parseCsv,
  splitStatementRows,
} from "./import-statement";
import { getImportSample, IMPORT_SAMPLES } from "./import-samples";

describe("import samples", () => {
  it("exposes bank and credit card samples with stable files", () => {
    expect(IMPORT_SAMPLES.map((sample) => sample.id)).toEqual([
      "bank",
      "credit",
    ]);
    expect(getImportSample("bank").fileName).toMatch(/bancario\.csv$/);
    expect(getImportSample("credit").fileName).toMatch(/credito\.csv$/);
    expect(() => getImportSample("missing" as never)).toThrow();
  });

  it("bank sample maps automatically and builds candidates", () => {
    const sample = getImportSample("bank");
    const split = splitStatementRows(parseCsv(sample.csv), true);
    expect(split.dataRows).toHaveLength(4);
    const mapping = autoMapColumns(split.headers);
    expect(Object.values(mapping)).toEqual(
      expect.arrayContaining(["date", "payee", "amount", "category", "notes"])
    );
    const built = buildImportCandidates(split.dataRows, mapping, {
      accountId: "11111111-1111-4111-8111-111111111111",
      accountCurrency: "UYU",
      dateFormat: "auto",
      numberFormat: "auto",
    });
    expect(built.candidates).toHaveLength(4);
    expect(built.candidates[0]).toMatchObject({
      date: "2026-03-05",
      payee: "Supermercado El Sol",
      amountMinor: -245050,
      categoryName: "Alimentos",
    });
    expect(built.candidates[2].amountMinor).toBe(8500000);
  });

  it("credit card sample keeps installments and tags", () => {
    const sample = getImportSample("credit");
    const split = splitStatementRows(parseCsv(sample.csv), true);
    expect(split.dataRows).toHaveLength(4);
    const mapping = autoMapColumns(split.headers);
    const built = buildImportCandidates(split.dataRows, mapping, {
      accountId: "11111111-1111-4111-8111-111111111111",
      accountCurrency: "UYU",
      dateFormat: "auto",
      numberFormat: "auto",
    });
    expect(built.candidates).toHaveLength(4);
    expect(built.candidates[0]).toMatchObject({
      date: "2026-03-08",
      payee: "Electrónica Centro",
      amountMinor: -1800000,
      installmentIndex: 3,
      installmentCount: 6,
    });
    expect(built.candidates[1].tags).toEqual(["Salidas", "Fin de semana"]);
  });
});
