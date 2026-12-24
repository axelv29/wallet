import { describe, expect, it } from "vitest";
import {
  MONTH_OPTIONS,
  formatMonthLabel,
  monthValue,
  parseMonthValue,
} from "./month-picker";

describe("month picker helpers", () => {
  it("lists the twelve months with two-digit values", () => {
    expect(MONTH_OPTIONS).toHaveLength(12);
    expect(MONTH_OPTIONS[0]).toEqual({
      value: "01",
      label: "Enero",
      shortLabel: "Ene",
    });
    expect(MONTH_OPTIONS[11]).toEqual({
      value: "12",
      label: "Diciembre",
      shortLabel: "Dic",
    });
  });

  it("formats the full Spanish label with year", () => {
    expect(formatMonthLabel("2026-12")).toBe("Diciembre de 2026");
    expect(formatMonthLabel("2026-01")).toBe("Enero de 2026");
  });

  it("parses and builds month values", () => {
    expect(parseMonthValue("2026-03")).toEqual({ year: 2026, month: 3 });
    expect(monthValue(2026, 3)).toBe("2026-03");
    expect(monthValue(2026, 12)).toBe("2026-12");
    expect(monthValue(2026, 99)).toBe("2026-12");
    expect(monthValue(2026, 0)).toBe("2026-01");
  });

  it("rejects malformed month values", () => {
    expect(() => parseMonthValue("2026-13")).toThrow(RangeError);
    expect(() => parseMonthValue("2026-1")).toThrow(RangeError);
  });
});
