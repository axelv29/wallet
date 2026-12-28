import { describe, expect, it } from "vitest";
import type { CategorySlice } from "@/lib/local/dashboard";
import {
  CATEGORY_TOP_LIMIT,
  OTHER_CATEGORY_COLOR,
  buildCategoryBreakdown,
  getCategoryColor,
} from "./dashboard-charts";

function slice(name: string, amountMinor: number): CategorySlice {
  return {
    name,
    icon: "tag",
    amountMinor,
    pct: 0,
    pctOfMax: 0,
    prevAmountMinor: 0,
    changePct: null,
  };
}

describe("dashboard chart helpers", () => {
  it("groups the tail into Otros and returns the top five for the list", () => {
    const categories = [
      slice("A", 500),
      slice("B", 400),
      slice("C", 300),
      slice("D", 200),
      slice("E", 100),
      slice("F", 50),
      slice("G", 25),
    ];
    const result = buildCategoryBreakdown(categories, new Set());

    expect(result.topCategories.map((c) => c.name)).toEqual([
      "A",
      "B",
      "C",
      "D",
      "E",
    ]);
    expect(result.totalMinor).toBe(1575);
    expect(result.slices).toHaveLength(CATEGORY_TOP_LIMIT + 1);
    expect(result.slices.slice(0, 5).map((s) => s.name)).toEqual([
      "A",
      "B",
      "C",
      "D",
      "E",
    ]);
    expect(result.slices[5]).toMatchObject({
      chartKey: "other-categories",
      name: "Otras categorías",
      amountMinor: 75,
      color: OTHER_CATEGORY_COLOR,
      categoryCount: 2,
    });
    expect(result.slices.reduce((sum, s) => sum + s.amountMinor, 0)).toBe(
      result.totalMinor
    );
  });

  it("does not add Otros when there are five or fewer categories", () => {
    const result = buildCategoryBreakdown(
      [slice("A", 300), slice("B", 100)],
      new Set()
    );
    expect(result.slices.map((s) => s.name)).toEqual(["A", "B"]);
    expect(result.slices.some((s) => s.categoryCount > 1)).toBe(false);
    expect(Number(result.slices[0].pct.toFixed(1))).toBe(75);
  });

  it("excludes hidden categories from the donut total but keeps them in the detail list", () => {
    const categories = [
      slice("A", 600),
      slice("B", 300),
      slice("C", 100),
      slice("D", 50),
      slice("E", 30),
      slice("F", 20),
    ];
    const result = buildCategoryBreakdown(categories, new Set(["A", "B", "C"]));

    expect(result.totalMinor).toBe(100);
    expect(result.slices.map((s) => s.name)).toEqual(["D", "E", "F"]);
    expect(result.topCategories.map((c) => c.name)).toEqual([
      "A",
      "B",
      "C",
      "D",
      "E",
    ]);
  });

  it("returns no slices when everything is hidden or there is no data", () => {
    expect(buildCategoryBreakdown([], new Set())).toEqual({
      slices: [],
      topCategories: [],
      totalMinor: 0,
    });
    const result = buildCategoryBreakdown([slice("A", 100)], new Set(["A"]));
    expect(result.slices).toEqual([]);
    expect(result.totalMinor).toBe(0);
    expect(result.topCategories).toHaveLength(1);
  });

  it("assigns stable colors by original category index", () => {
    const categories = [slice("A", 10), slice("B", 500), slice("C", 100)];
    const result = buildCategoryBreakdown(categories, new Set());
    expect(result.slices.map((s) => s.name)).toEqual(["B", "C", "A"]);
    expect(result.slices[0].colorIndex).toBe(1);
    expect(result.slices[0].color).toBe(getCategoryColor(1));
    expect(getCategoryColor(8)).toBe(getCategoryColor(0));
  });
});
