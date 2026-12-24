import { monthSchema } from "@/lib/domain/schemas";

const MONTH_NAMES_LONG = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];

const MONTH_NAMES_SHORT = [
  "Ene",
  "Feb",
  "Mar",
  "Abr",
  "May",
  "Jun",
  "Jul",
  "Ago",
  "Sep",
  "Oct",
  "Nov",
  "Dic",
];

export interface MonthOption {
  /** Two-digit month value: "01" through "12". */
  value: string;
  label: string;
  shortLabel: string;
}

export const MONTH_OPTIONS: readonly MonthOption[] = MONTH_NAMES_LONG.map(
  (label, index) => ({
    value: String(index + 1).padStart(2, "0"),
    label: label.charAt(0).toUpperCase() + label.slice(1),
    shortLabel: MONTH_NAMES_SHORT[index],
  })
);

export function parseMonthValue(value: string): {
  year: number;
  month: number;
} {
  if (!monthSchema.safeParse(value).success) {
    throw new RangeError(`Mes inválido: ${value}`);
  }
  const [year, month] = value.split("-").map(Number);
  return { year, month };
}

export function monthValue(year: number, month: number): string {
  const safeYear = Math.trunc(year);
  const safeMonth = Math.min(12, Math.max(1, Math.trunc(month)));
  return `${String(safeYear).padStart(4, "0")}-${String(safeMonth).padStart(2, "0")}`;
}

/** Etiqueta larga en español, p. ej. "Diciembre de 2026". */
export function formatMonthLabel(value: string): string {
  const { year, month } = parseMonthValue(value);
  const name = MONTH_NAMES_LONG[month - 1];
  return `${name.charAt(0).toUpperCase() + name.slice(1)} de ${year}`;
}
