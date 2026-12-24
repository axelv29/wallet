import { describe, expect, it } from "vitest";
import {
  HEAT_BUCKETS,
  HEAT_LEVEL_COUNT,
  heatBackground,
  heatBucket,
  heatMixPercent,
} from "./heatmap";

describe("heatmap helpers", () => {
  it("returns bucket 0 for days without spend or empty max", () => {
    expect(heatBucket(0, 10_000)).toBe(0);
    expect(heatBucket(-500, 10_000)).toBe(0);
    expect(heatBucket(500, 0)).toBe(0);
  });

  it("scales intensity relative to the month maximum in five steps", () => {
    expect(heatBucket(1_000, 10_000)).toBe(1);
    expect(heatBucket(2_000, 10_000)).toBe(1);
    expect(heatBucket(2_001, 10_000)).toBe(2);
    expect(heatBucket(4_000, 10_000)).toBe(2);
    expect(heatBucket(6_000, 10_000)).toBe(3);
    expect(heatBucket(8_000, 10_000)).toBe(4);
    expect(heatBucket(9_999, 10_000)).toBe(5);
    expect(heatBucket(10_000, 10_000)).toBe(5);
  });

  it("uses the same bucket for the maximum day regardless of currency scale", () => {
    expect(heatBucket(250, 250)).toBe(5);
    expect(heatBucket(250_000_000, 250_000_000)).toBe(5);
  });

  it("builds a sequential mango ramp with bounded mix percentages", () => {
    expect(HEAT_LEVEL_COUNT).toBe(5);
    expect(HEAT_BUCKETS).toEqual([0, 1, 2, 3, 4, 5]);
    expect(heatMixPercent(0)).toBe(0);
    expect(heatMixPercent(6)).toBe(58);
    expect(heatBackground(0)).toBe("var(--muted)");
    expect(heatBackground(3)).toBe(
      "color-mix(in oklab, var(--chart-1) 38%, var(--card))"
    );
    expect(heatMixPercent(5)).toBeLessThanOrEqual(60);
  });
});
