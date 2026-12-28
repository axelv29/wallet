const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export interface IsoDateParts {
  year: number;
  month: number;
  day: number;
}

export interface CalendarDay {
  iso: string;
  day: number;
  inCurrentMonth: boolean;
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function partsToIso(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, "0")}-${pad2(month)}-${pad2(day)}`;
}

export function todayIsoDate(now: Date = new Date()): string {
  return partsToIso(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

export function parseIsoDate(value: string): IsoDateParts | null {
  const match = ISO_DATE_PATTERN.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

export function shiftIsoDays(iso: string, delta: number): string {
  const parts = parseIsoDate(iso);
  if (!parts) return iso;
  const date = new Date(
    Date.UTC(parts.year, parts.month - 1, parts.day + delta)
  );
  return partsToIso(
    date.getUTCFullYear(),
    date.getUTCMonth() + 1,
    date.getUTCDate()
  );
}

export function shiftIsoMonths(iso: string, delta: number): string {
  const parts = parseIsoDate(iso);
  if (!parts) return iso;
  const total = parts.year * 12 + (parts.month - 1) + delta;
  const year = Math.floor(total / 12);
  const month = (((total % 12) + 12) % 12) + 1;
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return partsToIso(year, month, Math.min(parts.day, lastDay));
}

/** Día hábil = lunes a viernes (sin feriados). */
export function isBusinessDay(iso: string): boolean {
  const parts = parseIsoDate(iso);
  if (!parts) return false;
  const weekday = new Date(
    Date.UTC(parts.year, parts.month - 1, parts.day)
  ).getUTCDay();
  return weekday !== 0 && weekday !== 6;
}

/** Si la fecha cae sábado o domingo, la corre al lunes siguiente. */
export function shiftToNextBusinessDay(iso: string): string {
  if (!parseIsoDate(iso)) return iso;
  let current = iso;
  for (let i = 0; i < 7 && !isBusinessDay(current); i++) {
    current = shiftIsoDays(current, 1);
  }
  return current;
}

/** Desplaza un mes calendario (`month` 1-12) y normaliza el año. */
export function shiftCalendarMonth(
  year: number,
  month: number,
  delta: number
): { year: number; month: number } {
  const total = year * 12 + (month - 1) + delta;
  return {
    year: Math.floor(total / 12),
    month: (((total % 12) + 12) % 12) + 1,
  };
}

/** Día de la semana con lunes = 0 … domingo = 6. */
export function weekdayMondayFirst(iso: string): number {
  const parts = parseIsoDate(iso);
  if (!parts) return 0;
  return (
    (new Date(Date.UTC(parts.year, parts.month - 1, parts.day)).getUTCDay() +
      6) %
    7
  );
}

/**
 * Grilla mensual con lunes como primer día. Incluye días de los meses
 * vecinos necesarios para completar la última semana.
 */
export function buildMonthGrid(year: number, month: number): CalendarDay[] {
  const firstWeekday =
    (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cellCount = Math.ceil((firstWeekday + daysInMonth) / 7) * 7;

  return Array.from({ length: cellCount }, (_, index) => {
    const date = new Date(
      Date.UTC(year, month - 1, 1 + (index - firstWeekday))
    );
    return {
      iso: partsToIso(
        date.getUTCFullYear(),
        date.getUTCMonth() + 1,
        date.getUTCDate()
      ),
      day: date.getUTCDate(),
      inCurrentMonth: date.getUTCMonth() === month - 1,
    };
  });
}

const SHORT_DATE_FORMATTER = new Intl.DateTimeFormat("es-UY", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const LONG_DATE_FORMATTER = new Intl.DateTimeFormat("es-UY", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const MONTH_FORMATTER = new Intl.DateTimeFormat("es-UY", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

function utcDate(iso: string): Date | null {
  const parts = parseIsoDate(iso);
  if (!parts) return null;
  return new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
}

export function formatIsoShort(iso: string): string {
  const date = utcDate(iso);
  if (!date) return iso;
  return SHORT_DATE_FORMATTER.format(date).replace(/\./g, "");
}

export function formatIsoLong(iso: string): string {
  const date = utcDate(iso);
  if (!date) return iso;
  return LONG_DATE_FORMATTER.format(date);
}

export function formatMonthLabel(year: number, month: number): string {
  return MONTH_FORMATTER.format(new Date(Date.UTC(year, month - 1, 1)));
}
