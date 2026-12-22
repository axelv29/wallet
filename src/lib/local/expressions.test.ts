import { describe, expect, it } from "vitest";

import { evaluateAmountExpression } from "./expressions";

describe("evaluateAmountExpression", () => {
  it("resuelve operaciones básicas con precedencia", () => {
    expect(evaluateAmountExpression("100 + 50 * 2")).toBe(20000);
    expect(evaluateAmountExpression("(100 + 50) * 2")).toBe(30000);
    expect(evaluateAmountExpression("100 - 25 - 5")).toBe(7000);
    expect(evaluateAmountExpression("450 / 2")).toBe(22500);
  });

  it("acepta decimales y miles en formato uruguayo", () => {
    expect(evaluateAmountExpression("1.234,56")).toBe(123456);
    expect(evaluateAmountExpression("12,5 * 2")).toBe(2500);
    expect(evaluateAmountExpression("1.234 + 100")).toBe(133400);
    expect(evaluateAmountExpression("-1.234,50")).toBe(-123450);
  });

  it("rechaza expresiones inválidas, división por cero y desbordes", () => {
    expect(evaluateAmountExpression("")).toBeNull();
    expect(evaluateAmountExpression("1 + ")).toBeNull();
    expect(evaluateAmountExpression("10 / 0")).toBeNull();
    expect(evaluateAmountExpression("alert(1)")).toBeNull();
    expect(evaluateAmountExpression("1e309")).toBeNull();
    expect(evaluateAmountExpression("999999999 * 999999999")).toBeNull();
  });
});
