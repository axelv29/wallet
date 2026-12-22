import { describe, expect, it } from "vitest";

import {
  MAX_INT4,
  convertMinor,
  formatMinorAmount,
  isValidMinor,
  parseAmountToMinor,
} from "./money";

describe("parseAmountToMinor", () => {
  it("parsea enteros como unidades menores", () => {
    expect(parseAmountToMinor("100")).toBe(10000);
    expect(parseAmountToMinor("0")).toBe(0);
  });

  it("parsea formato es-AR con punto de miles y coma decimal", () => {
    expect(parseAmountToMinor("1.234,56")).toBe(123456);
    expect(parseAmountToMinor("12.345.678,9")).toBe(1234567890);
    expect(parseAmountToMinor("-50,25")).toBe(-5025);
  });

  it("parsea decimal con punto", () => {
    expect(parseAmountToMinor("1234.56")).toBe(123456);
    expect(parseAmountToMinor("0.5")).toBe(50);
    expect(parseAmountToMinor("+10.99")).toBe(1099);
  });

  it("parsea formato en-US con coma de miles y punto decimal", () => {
    expect(parseAmountToMinor("1,234.56")).toBe(123456);
  });

  it("interpreta un punto con 3 dígitos como separador de miles", () => {
    expect(parseAmountToMinor("1.234")).toBe(123400);
  });

  it("rechaza formatos inválidos", () => {
    expect(parseAmountToMinor("")).toBeNull();
    expect(parseAmountToMinor("abc")).toBeNull();
    expect(parseAmountToMinor("1,2,3")).toBeNull();
    expect(parseAmountToMinor("12.3456")).toBeNull();
    expect(parseAmountToMinor("1,,00")).toBeNull();
    expect(parseAmountToMinor("1.23.456")).toBeNull();
    expect(parseAmountToMinor("1234,567")).toBeNull();
  });

  it("rechaza montos fuera del rango int4", () => {
    expect(parseAmountToMinor("21474836.48")).toBeNull();
    expect(parseAmountToMinor("21474836.47")).toBe(MAX_INT4);
  });
});

describe("formatMinorAmount", () => {
  it("formatea con separadores es-UY y dos decimales", () => {
    const output = formatMinorAmount(123456).replace(/\u00a0/g, " ");
    expect(output.replace(/\u00a0/g, " ")).toBe("1.234,56");
  });
});

describe("convertMinor", () => {
  it("convierte con tasa y redondea a entero", () => {
    expect(convertMinor(1000, 1.5)).toBe(1500);
    expect(convertMinor(1, 0.5)).toBe(1);
    expect(convertMinor(-1, 0.5)).toBe(-1);
    expect(convertMinor(-1000, 2)).toBe(-2000);
  });

  it("rechaza tasas inválidas y montos no enteros", () => {
    expect(() => convertMinor(100, 0)).toThrow(RangeError);
    expect(() => convertMinor(100, -1)).toThrow(RangeError);
    expect(() => convertMinor(100, Number.NaN)).toThrow(RangeError);
    expect(() => convertMinor(10.5, 1)).toThrow(RangeError);
  });
});

describe("isValidMinor", () => {
  it("valida enteros dentro del rango int4", () => {
    expect(isValidMinor(0)).toBe(true);
    expect(isValidMinor(MAX_INT4)).toBe(true);
    expect(isValidMinor(-MAX_INT4)).toBe(true);
    expect(isValidMinor(MAX_INT4 + 1)).toBe(false);
    expect(isValidMinor(1.5)).toBe(false);
  });
});
