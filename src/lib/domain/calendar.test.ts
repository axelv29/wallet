import { describe, expect, it } from "vitest";

import {
  buildMonthGrid,
  formatIsoShort,
  formatMonthLabel,
  isBusinessDay,
  parseIsoDate,
  shiftCalendarMonth,
  shiftIsoDays,
  shiftIsoMonths,
  shiftToNextBusinessDay,
  todayIsoDate,
  weekdayMondayFirst,
} from "./calendar";

describe("calendar helpers", () => {
  it("parses and validates ISO dates", () => {
    expect(parseIsoDate("2026-12-24")).toEqual({
      year: 2026,
      month: 12,
      day: 24,
    });
    expect(parseIsoDate("2026-02-30")).toBeNull();
    expect(parseIsoDate("24/12/2026")).toBeNull();
  });

  it("shifts days across month and year boundaries", () => {
    expect(shiftIsoDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(shiftIsoDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(shiftIsoDays("2028-03-01", -1)).toBe("2028-02-29");
  });

  it("moves weekend dates to the next business day", () => {
    expect(isBusinessDay("2026-12-04")).toBe(true);
    expect(isBusinessDay("2026-12-05")).toBe(false);
    expect(isBusinessDay("2026-12-06")).toBe(false);
    expect(isBusinessDay("bad-date")).toBe(false);
    expect(shiftToNextBusinessDay("2026-12-05")).toBe("2026-12-07");
    expect(shiftToNextBusinessDay("2026-12-06")).toBe("2026-12-07");
    expect(shiftToNextBusinessDay("2026-12-04")).toBe("2026-12-04");
    expect(shiftToNextBusinessDay("bad-date")).toBe("bad-date");
  });

  it("shifts months keeping the day clamped to month length", () => {
    expect(shiftIsoMonths("2026-01-31", 1)).toBe("2026-02-28");
    expect(shiftIsoMonths("2026-03-31", -1)).toBe("2026-02-28");
    expect(shiftIsoMonths("2026-12-15", 1)).toBe("2027-01-15");
    expect(shiftIsoMonths("2026-01-15", -1)).toBe("2025-12-15");
  });

  it("normalizes calendar month shifts", () => {
    expect(shiftCalendarMonth(2026, 1, -1)).toEqual({ year: 2025, month: 12 });
    expect(shiftCalendarMonth(2026, 12, 1)).toEqual({ year: 2027, month: 1 });
  });

  it("builds a Monday-first month grid including adjacent days", () => {
    // Diciembre 2026 empieza martes y tiene 31 días.
    const grid = buildMonthGrid(2026, 12);
    expect(grid.length % 7).toBe(0);
    expect(grid[0]).toEqual({
      iso: "2026-11-30",
      day: 30,
      inCurrentMonth: false,
    });
    expect(grid[1]).toEqual({
      iso: "2026-12-01",
      day: 1,
      inCurrentMonth: true,
    });
    expect(grid).toContainEqual({
      iso: "2026-12-31",
      day: 31,
      inCurrentMonth: true,
    });
    expect(grid[grid.length - 1]?.iso.startsWith("2027-01-")).toBe(true);
  });

  it("handles leap years in the month grid", () => {
    const grid = buildMonthGrid(2028, 2);
    const februaryDays = grid.filter((day) => day.inCurrentMonth);
    expect(februaryDays).toHaveLength(29);
    expect(weekdayMondayFirst("2026-12-24")).toBe(3);
  });

  it("formats dates and months in es-UY", () => {
    expect(formatIsoShort("2026-12-24")).toMatch(/24\s+dic/i);
    expect(formatMonthLabel(2026, 12)).toMatch(/diciembre/i);
    expect(formatIsoShort("not-a-date")).toBe("not-a-date");
  });

  it("returns local today as ISO", () => {
    expect(todayIsoDate(new Date(2026, 11, 24, 10, 30))).toBe("2026-12-24");
  });
});
