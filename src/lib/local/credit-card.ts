import { parseIsoDate, shiftToNextBusinessDay } from "@/lib/domain/calendar";
import { monthSchema } from "@/lib/domain/schemas";
import type { LocalAccount, LocalTransaction } from "./types";

export const CARD_PAYMENT_TAG = "Pago de tarjeta";

export interface CardSchedulePeriod {
  period: string; // YYYY-MM, ciclo que cierra en este mes
  closingDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
}

export type ClosingStatusCode =
  "no_schedule" | "not_closed" | "paid" | "closed_not_due" | "overdue";

export interface ClosingStatusInfo {
  status: ClosingStatusCode;
  label: string;
  detail: string;
  days: number | null;
}

export function addMonths(month: string, delta: number): string {
  if (!monthSchema.safeParse(month).success) {
    throw new RangeError(`Mes inválido: ${month}`);
  }
  const [year, m] = month.split("-").map(Number);
  const total = year * 12 + (m - 1) + delta;
  const y = Math.floor(total / 12);
  const mm = (((total % 12) + 12) % 12) + 1;
  return `${y}-${String(mm).padStart(2, "0")}`;
}

export function todayIso(now: Date = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
}

export function currentMonth(now: Date = new Date()): string {
  return todayIso(now).slice(0, 7);
}

function daysInMonth(month: string): number {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

function clampDay(month: string, day: number): string {
  return String(Math.min(day, daysInMonth(month))).padStart(2, "0");
}

/**
 * Resuelve el día del mes al siguiente día hábil (lun-vie). Si el día no
 * existe en el mes (ej. 31 en febrero), primero lo limita al último día.
 */
function resolveMonthBusinessDay(month: string, day: number): string {
  const iso = `${month}-${clampDay(month, day)}`;
  return shiftToNextBusinessDay(iso);
}

export function isCreditCard(account: LocalAccount): boolean {
  return (
    account.type === "credit_card" &&
    account.cardClosingDay !== null &&
    account.cardDueDay !== null
  );
}

/**
 * Cierre = día configurado ajustado al siguiente día hábil del mes del
 * período. Un movimiento pertenece al primer cierre efectivo >= su fecha.
 */
export function getClosingPeriodKey(
  date: string,
  account: LocalAccount
): string | null {
  if (!isCreditCard(account)) return null;
  if (!parseIsoDate(date)) return null;
  const month = date.slice(0, 7);
  if (!monthSchema.safeParse(month).success) return null;
  const previousMonth = addMonths(month, -1);
  const previousClosing = getCardSchedule(account, previousMonth)?.closingDate;
  if (previousClosing && date <= previousClosing) return previousMonth;
  const currentClosing = getCardSchedule(account, month)?.closingDate;
  if (currentClosing && date <= currentClosing) return month;
  return addMonths(month, 1);
}

export function getCardSchedule(
  account: LocalAccount,
  period: string
): CardSchedulePeriod | null {
  if (!isCreditCard(account)) return null;
  if (!monthSchema.safeParse(period).success) return null;
  const closingDay = account.cardClosingDay as number;
  const dueDay = account.cardDueDay as number;
  const closingDate = resolveMonthBusinessDay(period, closingDay);
  // Vence en el mismo mes del cierre si el día es posterior al de cierre;
  // si no, en el mes siguiente. Ambos extremos se ajustan a día hábil.
  let dueMonth = dueDay > closingDay ? period : addMonths(period, 1);
  let dueDate = resolveMonthBusinessDay(dueMonth, dueDay);
  for (let i = 0; i < 12 && dueDate <= closingDate; i++) {
    dueMonth = addMonths(dueMonth, 1);
    dueDate = resolveMonthBusinessDay(dueMonth, dueDay);
  }
  return { period, closingDate, dueDate };
}

/** Genera `count` períodos terminando en `endMonth` (o mes actual). */
export function listCardSchedule(
  account: LocalAccount,
  endMonth: string = currentMonth(),
  count = 6
): CardSchedulePeriod[] {
  const result: CardSchedulePeriod[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const sch = getCardSchedule(account, addMonths(endMonth, -i));
    if (sch) result.push(sch);
  }
  return result;
}

export function getTransactionPeriod(
  tx: LocalTransaction,
  account?: LocalAccount
): string | null {
  if (tx.closingPeriod) return tx.closingPeriod;
  if (account) return getClosingPeriodKey(tx.date, account);
  return monthSchema.safeParse(tx.date.slice(0, 7)).success
    ? tx.date.slice(0, 7)
    : null;
}

/** Períodos con movimientos (o pagos) de la tarjeta, más recientes primero. */
export function getBillingPeriods(
  account: LocalAccount,
  transactions: LocalTransaction[]
): string[] {
  const periods = new Set<string>();
  for (const tx of transactions) {
    if (tx.accountId !== account.id || tx.splitParentId) continue;
    const period = getTransactionPeriod(tx, account);
    if (period) periods.add(period);
  }
  return [...periods].sort().reverse();
}

/** Suma firmada de consumos del ciclo en moneda nativa de la tarjeta. */
export function getClosingPeriodTotal(
  period: string,
  account: LocalAccount,
  transactions: LocalTransaction[],
  excludedBalanceCats: string[] = []
): number {
  return transactions.reduce((sum, tx) => {
    if (tx.accountId !== account.id || tx.splitParentId) return sum;
    if (getTransactionPeriod(tx, account) !== period) return sum;
    if (tx.tags.includes(CARD_PAYMENT_TAG)) return sum;
    if (tx.excluded || excludedBalanceCats.includes(tx.categoryName))
      return sum;
    return sum + tx.amountMinor;
  }, 0);
}

/** Suma positiva de pagos etiquetados del ciclo. */
export function getPaymentTotal(
  period: string,
  account: LocalAccount,
  transactions: LocalTransaction[]
): number {
  return transactions.reduce((sum, tx) => {
    if (tx.accountId !== account.id || tx.splitParentId) return sum;
    if (tx.isReceivable || !tx.tags.includes(CARD_PAYMENT_TAG)) return sum;
    if (getTransactionPeriod(tx, account) !== period) return sum;
    return sum + Math.max(0, tx.amountMinor);
  }, 0);
}

export function getClosingStatus(
  period: string,
  account: LocalAccount,
  transactions: LocalTransaction[],
  excludedBalanceCats: string[] = [],
  now: Date = new Date()
): ClosingStatusInfo {
  const sch = getCardSchedule(account, period);
  if (!sch) {
    return {
      status: "no_schedule",
      label: "Sin configurar",
      detail: "",
      days: null,
    };
  }
  const closing = new Date(`${sch.closingDate}T12:00:00`);
  const due = new Date(`${sch.dueDate}T12:00:00`);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const detail = `Cierre: ${Number(sch.closingDate.slice(8, 10))}/${Number(
    sch.closingDate.slice(5, 7)
  )} · Vence: ${Number(sch.dueDate.slice(8, 10))}/${Number(
    sch.dueDate.slice(5, 7)
  )}`;

  const paidMinor = getPaymentTotal(period, account, transactions);
  const debtMinor = Math.abs(
    getClosingPeriodTotal(period, account, transactions, excludedBalanceCats)
  );

  if (today < closing) {
    const days = Math.ceil((closing.getTime() - today.getTime()) / 864e5);
    return {
      status: "not_closed",
      label: `Faltan ${days} día${days !== 1 ? "s" : ""} para el cierre`,
      detail,
      days,
    };
  }
  if (debtMinor > 0 && paidMinor >= debtMinor) {
    return { status: "paid", label: "Pagado", detail, days: null };
  }
  if (today <= due) {
    const days = Math.ceil((due.getTime() - today.getTime()) / 864e5);
    return {
      status: "closed_not_due",
      label: `Faltan ${days} día${days !== 1 ? "s" : ""} para el vencimiento`,
      detail,
      days,
    };
  }
  const days = Math.ceil((today.getTime() - due.getTime()) / 864e5);
  return {
    status: "overdue",
    label: `Venció hace ${days} día${days !== 1 ? "s" : ""}`,
    detail,
    days,
  };
}
