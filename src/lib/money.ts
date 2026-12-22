import { brand, type SupportedCurrency } from "@/config/brand";

export type { SupportedCurrency };

export const MINOR_DECIMALS = 2;
export const MAX_INT4 = 2_147_483_647;

const CURRENCY_DECIMALS: Record<SupportedCurrency, number> = {
  ARS: 2,
  USD: 2,
  EUR: 2,
  UYU: 2,
};

export function getMinorFactor(
  currency: SupportedCurrency = brand.defaultCurrency
): number {
  return 10 ** CURRENCY_DECIMALS[currency];
}

export function isValidMinor(value: number): boolean {
  return Number.isSafeInteger(value) && Math.abs(value) <= MAX_INT4;
}

function stripThousands(
  whole: string,
  thousandSep: string | null
): string | null {
  if (!whole) return null;

  if (thousandSep && whole.includes(thousandSep)) {
    const escaped = thousandSep === "." ? "\\." : thousandSep;
    const grouping = new RegExp(`^\\d{1,3}(?:${escaped}\\d{3})+$`);
    if (!grouping.test(whole)) return null;
    return whole.split(thousandSep).join("");
  }

  return /^\d+$/.test(whole) ? whole : null;
}

/**
 * Parsea un monto escrito por una persona a unidades menores (enteros).
 * Acepta formato es-AR ("1.234,56") y decimal con punto ("1234.56").
 * Devuelve null si el formato es inválido o el resultado excede int4.
 */
export function parseAmountToMinor(
  input: string,
  currency: SupportedCurrency = brand.defaultCurrency
): number | null {
  const decimals = CURRENCY_DECIMALS[currency];
  const raw = input
    .trim()
    .replace(/\u00a0/g, "")
    .replace(/\s+/g, "");
  if (!raw) return null;

  const match = /^([+-])?(\d[\d.,]*)$/.exec(raw);
  if (!match) return null;

  const sign = match[1] === "-" ? -1 : 1;
  const body = match[2];

  const lastComma = body.lastIndexOf(",");
  const lastDot = body.lastIndexOf(".");

  let wholeRaw: string;
  let fracRaw = "";
  let thousandSep: string | null = null;

  if (lastComma !== -1 && lastDot !== -1) {
    const decimalSep = lastComma > lastDot ? "," : ".";
    thousandSep = decimalSep === "," ? "." : ",";
    const parts = body.split(decimalSep);
    if (parts.length !== 2) return null;
    [wholeRaw, fracRaw] = parts;
  } else if (lastComma !== -1) {
    thousandSep = ".";
    const parts = body.split(",");
    if (parts.length !== 2) return null;
    [wholeRaw, fracRaw] = parts;
    if (fracRaw.length === 0) return null;
  } else if (lastDot !== -1) {
    const parts = body.split(".");
    if (
      parts.length === 2 &&
      parts[1].length >= 1 &&
      parts[1].length <= decimals
    ) {
      [wholeRaw, fracRaw] = parts;
    } else {
      thousandSep = ".";
      wholeRaw = body;
    }
  } else {
    wholeRaw = body;
  }

  const whole = stripThousands(wholeRaw, thousandSep);
  if (whole === null) return null;

  if (!/^\d+$/.test(fracRaw) && fracRaw.length > 0) return null;
  if (fracRaw.length > decimals) return null;

  const fraction = Number(fracRaw.padEnd(decimals, "0"));
  const minor = Number(whole) * 10 ** decimals + fraction;

  if (!Number.isSafeInteger(minor) || minor > MAX_INT4) return null;

  const signed = sign * minor;
  return signed === 0 ? 0 : signed;
}

export function formatMinor(
  minor: number,
  currency: SupportedCurrency = brand.defaultCurrency,
  locale: string = brand.locale
): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
  }).format(minor / getMinorFactor(currency));
}

export function formatMinorAmount(
  minor: number,
  locale: string = brand.locale
): string {
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: MINOR_DECIMALS,
    maximumFractionDigits: MINOR_DECIMALS,
  }).format(minor / 10 ** MINOR_DECIMALS);
}

function roundHalfAwayFromZero(value: number): number {
  return Math.sign(value) * Math.round(Math.abs(value));
}

/**
 * Convierte unidades menores entre monedas con una tasa major→major
 * (1 unidad de origen = rate unidades de destino) y redondea a entero.
 */
export function convertMinor(amountMinor: number, rate: number): number {
  if (!Number.isSafeInteger(amountMinor)) {
    throw new RangeError("El monto en unidades menores debe ser un entero.");
  }
  if (!Number.isFinite(rate) || rate <= 0) {
    throw new RangeError("La tasa de cambio debe ser un número mayor a 0.");
  }

  const converted = roundHalfAwayFromZero(amountMinor * rate);
  if (!Number.isSafeInteger(converted)) {
    throw new RangeError("El monto convertido está fuera de rango.");
  }
  return converted;
}
