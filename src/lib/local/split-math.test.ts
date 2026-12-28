import { describe, expect, it } from "vitest";

import {
  computeSplitRemainder,
  distributeSplitAmounts,
  formatSplitInput,
  splitRemainderError,
} from "./split-math";

describe("split math", () => {
  it("computes the remainder from the other rows", () => {
    expect(computeSplitRemainder(10000, [3000, 2000])).toBe(5000);
    expect(computeSplitRemainder(10000, [])).toBe(10000);
    expect(computeSplitRemainder(10000, [12000])).toBe(-2000);
  });

  it("distributes equally leaving the remainder on the last row", () => {
    expect(distributeSplitAmounts(10000, 3)).toEqual([3333, 3333, 3334]);
    expect(distributeSplitAmounts(10000, 1)).toEqual([10000]);
    expect(distributeSplitAmounts(10000, 0)).toEqual([]);
  });

  it("reports negative remainders and formats inputs with comma decimals", () => {
    expect(splitRemainderError(0)).toBeNull();
    expect(splitRemainderError(-1)).toMatch(/negativo/);
    expect(formatSplitInput(1250)).toBe("12,5");
    expect(formatSplitInput(10000)).toBe("100");
  });
});
