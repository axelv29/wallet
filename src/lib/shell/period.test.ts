import { describe, expect, it } from "vitest";

import {
  describePeriod,
  hasExplicitPeriodFilter,
  periodForDashboardType,
  periodFromPreset,
  presetOfPeriod,
  shiftPeriodMonth,
  transactionPeriodPatch,
} from "./period";

describe("shell period helpers", () => {
  it("maps presets to dashboard periods and back", () => {
    expect(periodFromPreset("this_month", "2026-12")).toEqual({
      type: "month",
      month: "2026-12",
    });
    expect(periodFromPreset("prev_month", "2026-01")).toEqual({
      type: "month",
      month: "2025-12",
    });
    expect(periodFromPreset("next_month", "2026-12")).toEqual({
      type: "month",
      month: "2027-01",
    });
    expect(periodFromPreset("last_3_months", "2026-12")).toEqual({
      type: "3m",
    });
    expect(periodFromPreset("last_6_months", "2026-12")).toEqual({
      type: "6m",
    });
    expect(periodFromPreset("all", "2026-12")).toEqual({ type: "all" });

    expect(presetOfPeriod({ type: "month", month: "2026-12" }, "2026-12")).toBe(
      "this_month"
    );
    expect(presetOfPeriod({ type: "month", month: "2026-11" }, "2026-12")).toBe(
      "prev_month"
    );
    expect(presetOfPeriod({ type: "month", month: "2027-01" }, "2026-12")).toBe(
      "next_month"
    );
    expect(
      presetOfPeriod({ type: "month", month: "2025-05" }, "2026-12")
    ).toBeNull();
    expect(
      presetOfPeriod(
        { type: "range", from: "2026-12-01", to: "2026-12-10" },
        "2026-12"
      )
    ).toBe("custom");
  });

  it("describes and shifts periods", () => {
    expect(
      describePeriod({ type: "month", month: "2026-12" }, "2026-12-22")
    ).toBe("Diciembre de 2026");
    expect(
      describePeriod(
        { type: "range", from: "2026-12-01", to: "2026-12-15" },
        "2026-12-22"
      )
    ).toBe("01/12/2026 – 15/12/2026");
    expect(
      shiftPeriodMonth({ type: "month", month: "2026-12" }, -1, "2026-12")
    ).toEqual({ type: "month", month: "2026-11" });
    expect(periodForDashboardType("3m", "2026-12")).toEqual({ type: "3m" });
    expect(periodForDashboardType("range", "2026-12")).toEqual({
      type: "range",
      from: "2026-12-01",
      to: "2026-12-31",
    });
    expect(
      periodForDashboardType("range", "2026-12", {
        from: "2026-12-01",
        to: "2026-12-10",
      })
    ).toEqual({
      type: "range",
      from: "2026-12-01",
      to: "2026-12-10",
    });
  });

  it("converts a shell period into transaction filters", () => {
    expect(
      transactionPeriodPatch(
        { type: "month", month: "2026-11" },
        "2026-12",
        "2026-12-22"
      )
    ).toEqual({ mode: "month", month: "2026-11" });
    expect(
      transactionPeriodPatch({ type: "3m" }, "2026-12", "2026-12-22")
    ).toEqual({ mode: "range", from: "2026-10-01", to: "2026-12-22" });
    expect(
      transactionPeriodPatch({ type: "6m" }, "2026-12", "2026-12-22")
    ).toEqual({ mode: "range", from: "2026-07-01", to: "2026-12-22" });
    expect(
      transactionPeriodPatch(
        { type: "range", from: "2026-12-01", to: "2026-12-10" },
        "2026-12",
        "2026-12-22"
      )
    ).toEqual({ mode: "range", from: "2026-12-01", to: "2026-12-10" });
    expect(
      transactionPeriodPatch({ type: "all" }, "2026-12", "2026-12-22")
    ).toEqual({ mode: "all" });
  });

  it("detects explicit period filters from URL or initial params", () => {
    expect(hasExplicitPeriodFilter({ accountId: "x" })).toBe(false);
    expect(hasExplicitPeriodFilter({ month: "2026-12" })).toBe(true);
    expect(hasExplicitPeriodFilter({ day: "2026-12-01" })).toBe(true);
    expect(hasExplicitPeriodFilter({ from: "2026-12-01" })).toBe(true);
  });
});
