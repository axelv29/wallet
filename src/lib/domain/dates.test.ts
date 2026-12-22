import { describe, expect, it } from "vitest";

import { isValidIsoDate, monthRange } from "./dates";

describe("isValidIsoDate", () => {
  it("acepta fechas calendario válidas", () => {
    expect(isValidIsoDate("2026-12-22")).toBe(true);
    expect(isValidIsoDate("2024-02-29")).toBe(true);
  });

  it("rechaza formatos y fechas inexistentes", () => {
    expect(isValidIsoDate("2026-13-01")).toBe(false);
    expect(isValidIsoDate("2024-02-30")).toBe(false);
    expect(isValidIsoDate("22-12-2026")).toBe(false);
    expect(isValidIsoDate("2026-1-1")).toBe(false);
  });
});

describe("monthRange", () => {
  it("devuelve primer y último día del mes", () => {
    expect(monthRange("2026-12")).toEqual({
      start: "2026-12-01",
      end: "2026-12-31",
    });
    expect(monthRange("2024-02")).toEqual({
      start: "2024-02-01",
      end: "2024-02-29",
    });
    expect(monthRange("2026-04")).toEqual({
      start: "2026-04-01",
      end: "2026-04-30",
    });
  });

  it("rechaza meses inválidos", () => {
    expect(() => monthRange("2026-13")).toThrow(RangeError);
    expect(() => monthRange("2026-1")).toThrow(RangeError);
  });
});
