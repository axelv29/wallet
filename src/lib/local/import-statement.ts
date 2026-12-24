import { isValidIsoDate } from "@/lib/domain/dates";
import { MAX_INT4 } from "@/lib/money";
import { computeDedupeHash } from "./backup";
import { ensureTag } from "./transaction-bulk";
import {
  newTransaction,
  type LocalCategory,
  type LocalPayee,
  type LocalTag,
  type LocalTransaction,
  type LocalWalletData,
} from "./types";

export type ImportField =
  | "ignore"
  | "date"
  | "payee"
  | "amount"
  | "debit"
  | "credit"
  | "category"
  | "notes"
  | "tags"
  | "installment";

export const IMPORT_FIELDS: { value: ImportField; label: string }[] = [
  { value: "ignore", label: "Ignorar" },
  { value: "date", label: "Fecha" },
  { value: "payee", label: "Beneficiario" },
  { value: "amount", label: "Monto (automático)" },
  { value: "debit", label: "Débito (gasto)" },
  { value: "credit", label: "Crédito (ingreso)" },
  { value: "category", label: "Categoría" },
  { value: "notes", label: "Notas" },
  { value: "tags", label: "Etiquetas" },
  { value: "installment", label: "Cuotas" },
];

export type StatementDateFormat =
  "auto" | "dd/mm/yyyy" | "dd/mm/yy" | "mm/dd/yyyy" | "yyyy-mm-dd";

export type StatementNumberFormat = "auto" | "es" | "en";

export interface ParsedStatement {
  rows: string[][];
  headers: string[];
  dataRows: string[][];
  separator?: string;
}

export interface ImportDraftIssue {
  row: number;
  message: string;
}

export interface BuiltImport {
  candidates: LocalTransaction[];
  issues: ImportDraftIssue[];
}

export interface CommitImportResult {
  data: LocalWalletData;
  imported: number;
  skipped: number;
  newCategories: string[];
  newTags: string[];
  newPayees: string[];
}

function normalizeHeader(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function detectCsvSeparator(text: string): string {
  const firstLine = text.split(/\r?\n/).find((line) => line.trim()) ?? "";
  const semicolons = (firstLine.match(/;/g) ?? []).length;
  const commas = (firstLine.match(/,/g) ?? []).length;
  const tabs = (firstLine.match(/\t/g) ?? []).length;
  if (tabs > semicolons && tabs > commas) return "\t";
  if (semicolons >= commas) return ";";
  return ",";
}

export function parseCsv(text: string, separator?: string): string[][] {
  const sep = separator ?? detectCsvSeparator(text);
  const lines: string[][] = [];
  let current: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
    } else if (ch === sep) {
      current.push(field.trim());
      field = "";
    } else if (ch === "\n") {
      current.push(field.trim());
      if (current.some((cell) => cell !== "")) lines.push(current);
      current = [];
      field = "";
    } else if (ch !== "\r") {
      field += ch;
    }
  }
  current.push(field.trim());
  if (current.some((cell) => cell !== "")) lines.push(current);
  return lines;
}

export function splitStatementRows(
  rows: string[][],
  hasHeader: boolean
): { headers: string[]; dataRows: string[][] } {
  if (rows.length === 0) return { headers: [], dataRows: [] };
  let width = 0;
  for (const row of rows) {
    row.forEach((cell, index) => {
      if (cell.trim() !== "") width = Math.max(width, index + 1);
    });
  }
  const normalized = rows.map((row) =>
    Array.from({ length: width }, (_, i) => (row[i] ?? "").trim())
  );
  if (!hasHeader) {
    return {
      headers: Array.from({ length: width }, (_, i) => `Columna ${i + 1}`),
      dataRows: normalized,
    };
  }
  return {
    headers: normalized[0].map((cell, i) => cell || `Columna ${i + 1}`),
    dataRows: normalized.slice(1),
  };
}

export function autoMapColumns(headers: string[]): Record<number, ImportField> {
  const mapping: Record<number, ImportField> = {};
  headers.forEach((header, index) => {
    const h = normalizeHeader(header);
    if (/fecha|fec\b|date|movimiento/.test(h)) mapping[index] = "date";
    else if (
      /beneficiari|payee|descripcion|descrip|detalle|concepto|razon/.test(h)
    )
      mapping[index] = "payee";
    else if (/monto|importe|valor|total|amount/.test(h))
      mapping[index] = "amount";
    else if (/debito|debe|debit|egreso|gasto|salida|retiro/.test(h))
      mapping[index] = "debit";
    else if (/credito|haber|credit|ingreso|deposito|entrada/.test(h))
      mapping[index] = "credit";
    else if (/categoria|category|categ/.test(h)) mapping[index] = "category";
    else if (/nota|note|obs|observacion|comentario/.test(h))
      mapping[index] = "notes";
    else if (/etiqueta|tag|tags/.test(h)) mapping[index] = "tags";
    else if (/cuota|installment|parcela/.test(h))
      mapping[index] = "installment";
    else mapping[index] = "ignore";
  });
  return mapping;
}

const MONTHS: Record<string, string> = {
  ene: "01",
  jan: "01",
  feb: "02",
  mar: "03",
  abr: "04",
  apr: "04",
  may: "05",
  jun: "06",
  jul: "07",
  ago: "08",
  aug: "08",
  sep: "09",
  oct: "10",
  nov: "11",
  dic: "12",
  dec: "12",
};

function parseTextMonth(value: string): string | null {
  const cleaned = value.replace(/[/.]/g, "-").trim();
  const match = cleaned.match(
    /^(\d{1,2})[\s-]+([a-zA-Záéíóú]{3,})[\s-]+(\d{2,4})$/
  );
  if (match) {
    const month = MONTHS[match[2].toLowerCase().slice(0, 3)];
    let year = match[3];
    if (year.length === 2) year = String(Number(year) + 2000);
    if (month) {
      const iso = `${year}-${month}-${match[1].padStart(2, "0")}`;
      return isValidIsoDate(iso) ? iso : null;
    }
  }
  const match2 = cleaned.match(
    /^([a-zA-Záéíóú]{3,})[\s-]+(\d{1,2})[\s-]+(\d{2,4})$/
  );
  if (match2) {
    const month = MONTHS[match2[1].toLowerCase().slice(0, 3)];
    let year = match2[3];
    if (year.length === 2) year = String(Number(year) + 2000);
    if (month) {
      const iso = `${year}-${month}-${match2[2].padStart(2, "0")}`;
      return isValidIsoDate(iso) ? iso : null;
    }
  }
  return null;
}

export function parseStatementDate(
  value: string,
  format: StatementDateFormat = "auto"
): string | null {
  const raw = value.trim();
  if (!raw) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return isValidIsoDate(raw) ? raw : null;
  }

  if (format === "dd/mm/yyyy" || format === "dd/mm/yy") {
    const parts = raw.split(/[\/\-.]/);
    if (parts.length !== 3) return null;
    let year = Number(parts[2]);
    if (parts[2].length === 2 || format === "dd/mm/yy") {
      year = year < 100 ? year + 2000 : year;
    }
    const iso = `${year}-${parts[1].padStart(2, "0")}-${parts[0].padStart(2, "0")}`;
    return isValidIsoDate(iso) ? iso : null;
  }
  if (format === "mm/dd/yyyy") {
    const parts = raw.split(/[\/\-.]/);
    if (parts.length !== 3) return null;
    const year = Number(parts[2]);
    const iso = `${year}-${parts[0].padStart(2, "0")}-${parts[1].padStart(2, "0")}`;
    return isValidIsoDate(iso) ? iso : null;
  }
  if (format === "yyyy-mm-dd") {
    const parts = raw.split(/[\/\-.]/);
    if (parts.length !== 3) return null;
    const iso = `${parts[0]}-${parts[1].padStart(2, "0")}-${parts[2].padStart(2, "0")}`;
    return isValidIsoDate(iso) ? iso : null;
  }

  // auto
  if (/^\d{4}[\/.]\d{1,2}[\/.]\d{1,2}$/.test(raw)) {
    const parts = raw.split(/[\/.]/);
    const iso = `${parts[0]}-${parts[1].padStart(2, "0")}-${parts[2].padStart(2, "0")}`;
    return isValidIsoDate(iso) ? iso : null;
  }
  if (/^\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}$/.test(raw)) {
    const parts = raw.split(/[\/\-.]/);
    let year = Number(parts[2]);
    if (parts[2].length === 2) year += 2000;
    const iso = `${year}-${parts[1].padStart(2, "0")}-${parts[0].padStart(2, "0")}`;
    return isValidIsoDate(iso) ? iso : null;
  }
  if (/^\d{8}$/.test(raw)) {
    const firstFour = Number(raw.slice(0, 4));
    const iso =
      firstFour > 1900 && firstFour < 2100
        ? `${raw.slice(0, 4)}-${raw.slice(4, 6)}-${raw.slice(6, 8)}`
        : `${raw.slice(4, 8)}-${raw.slice(2, 4)}-${raw.slice(0, 2)}`;
    return isValidIsoDate(iso) ? iso : null;
  }
  // Excel serial date fallback (1900 date system).
  if (/^\d{5}$/.test(raw)) {
    const serial = Number(raw);
    if (serial > 20000 && serial < 80000) {
      const date = new Date(Date.UTC(1899, 11, 30) + serial * 86_400_000);
      const iso = date.toISOString().slice(0, 10);
      return isValidIsoDate(iso) ? iso : null;
    }
  }
  return parseTextMonth(raw);
}

export function parseStatementNumber(
  value: string,
  format: StatementNumberFormat = "auto"
): number | null {
  let s = value.trim();
  if (!s) return null;
  const negativeByParens = /^\(.*\)$/.test(s);
  s = s.replace(/[()]/g, "");
  s = s.replace(/[^\d,.\-+]/g, "");
  if (!s || s === "-" || s === "+" || s === "." || s === ",") return null;
  const hasMinus = s.startsWith("-");
  s = s.replace(/^[+-]/, "");
  if (!s) return null;

  if (format === "es") {
    s = s.replace(/\./g, "").replace(",", ".");
  } else if (format === "en") {
    s = s.replace(/,/g, "");
  } else {
    const lastDot = s.lastIndexOf(".");
    const lastComma = s.lastIndexOf(",");
    if (lastDot !== -1 && lastComma !== -1) {
      if (lastComma > lastDot) s = s.replace(/\./g, "").replace(",", ".");
      else s = s.replace(/,/g, "");
    } else if (lastComma !== -1) {
      const parts = s.split(",");
      if (parts.length === 2 && parts[1].length <= 2) {
        s = s.replace(",", ".");
      } else {
        s = s.replace(/,/g, "");
      }
    } else if (lastDot !== -1) {
      const parts = s.split(".");
      if (parts.length === 2 && parts[1].length === 3 && parts[0].length <= 3) {
        s = parts.join("");
      } else if (
        parts.length > 2 &&
        parts.slice(1).every((p) => p.length === 3)
      ) {
        s = parts.join("");
      }
    }
  }
  const parsed = Number(s);
  if (!Number.isFinite(parsed)) return null;
  return negativeByParens || hasMinus ? -Math.abs(parsed) : parsed;
}

export function parseInstallment(
  value: string | null | undefined
): { index: number; total: number } | null {
  if (!value) return null;
  const text = value.trim();
  const patterns = [
    /(\d+)\s*\/\s*(\d+)/,
    /cuota\s+(\d+)\s+de\s+(\d+)/i,
    /(\d+)\s+de\s+(\d+)\s+cuotas?/i,
  ];
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (!match) continue;
    const index = Number(match[1]);
    const total = Number(match[2]);
    if (
      Number.isInteger(index) &&
      Number.isInteger(total) &&
      total >= 2 &&
      total <= 120 &&
      index >= 1 &&
      index <= total
    ) {
      return { index, total };
    }
  }
  return null;
}

export function titleCase(value: string): string {
  return value
    .trim()
    .replace(/\s+/g, " ")
    .replace(/\S+/g, (word) => {
      if (word.length <= 2 && word === word.toUpperCase()) return word;
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    });
}

export function buildImportCandidates(
  rows: string[][],
  mapping: Record<number, ImportField>,
  options: {
    accountId: string;
    accountCurrency: "UYU" | "ARS" | "USD" | "EUR";
    dateFormat?: StatementDateFormat;
    numberFormat?: StatementNumberFormat;
  }
): BuiltImport {
  const candidates: LocalTransaction[] = [];
  const issues: ImportDraftIssue[] = [];
  const dateFormat = options.dateFormat ?? "auto";
  const numberFormat = options.numberFormat ?? "auto";

  rows.forEach((row, rowIndex) => {
    const rowNumber = rowIndex + 2;
    if (!row.some((cell) => cell.trim() !== "")) return;
    let date: string | null = null;
    let payee = "";
    let categoryName = "";
    let notes = "";
    let tags: string[] = [];
    let installmentText = "";
    let amount = 0;
    let hasAmount = false;

    for (const [columnIndexRaw, field] of Object.entries(mapping)) {
      const value = (row[Number(columnIndexRaw)] ?? "").trim();
      if (!value || field === "ignore") continue;
      switch (field) {
        case "date":
          date = parseStatementDate(value, dateFormat);
          break;
        case "payee":
          payee = titleCase(value);
          break;
        case "amount": {
          const parsed = parseStatementNumber(value, numberFormat);
          if (parsed !== null) {
            amount += parsed;
            hasAmount = true;
          }
          break;
        }
        case "debit": {
          const parsed = parseStatementNumber(value, numberFormat);
          if (parsed !== null && parsed !== 0) {
            amount -= Math.abs(parsed);
            hasAmount = true;
          }
          break;
        }
        case "credit": {
          const parsed = parseStatementNumber(value, numberFormat);
          if (parsed !== null && parsed !== 0) {
            amount += Math.abs(parsed);
            hasAmount = true;
          }
          break;
        }
        case "category":
          categoryName = titleCase(value);
          break;
        case "notes":
          notes = value;
          break;
        case "tags":
          tags = value
            .split(/[,;|]/)
            .map((tag) => tag.trim())
            .filter(Boolean);
          break;
        case "installment":
          installmentText = value;
          break;
      }
    }

    if (!date) {
      issues.push({ row: rowNumber, message: "Fecha inválida u omitida." });
      return;
    }
    if (!hasAmount || amount === 0) {
      issues.push({ row: rowNumber, message: "Monto inválido o cero." });
      return;
    }
    const amountMinor = Math.round(amount * 100);
    if (
      !Number.isSafeInteger(amountMinor) ||
      Math.abs(amountMinor) > MAX_INT4
    ) {
      issues.push({ row: rowNumber, message: "Monto fuera de rango." });
      return;
    }
    const finalPayee = payee || "Sin asignar";
    const finalCategory = categoryName || "Sin asignar";
    let installment = parseInstallment(installmentText);
    if (!installment) {
      installment = parseInstallment(notes) ?? parseInstallment(finalPayee);
    }
    const dedupeHash = computeDedupeHash({
      date,
      accountId: options.accountId,
      amountMinor,
      payee: finalPayee,
      notes,
    });
    const tx = newTransaction({
      accountId: options.accountId,
      date,
      amountMinor,
      payee: finalPayee,
      categoryName: finalCategory,
      notes,
      tags,
      isReceivable: false,
      debtor: null,
      dueDate: null,
      receivableSettledAt: null,
      excluded: false,
      splitGroup: null,
      splitParentId: null,
      closingPeriod: null,
      amountExpression: null,
      installmentIndex: installment?.index ?? null,
      installmentCount: installment?.total ?? null,
      dedupeHash,
    });
    candidates.push(tx);
  });

  return { candidates, issues };
}

export function commitStatementImport(
  current: LocalWalletData,
  candidates: LocalTransaction[]
): CommitImportResult {
  const existingHashes = new Set(
    current.transactions
      .map((tx) => tx.dedupeHash)
      .filter((hash): hash is string => Boolean(hash))
  );
  const transactions: LocalTransaction[] = [];
  let skipped = 0;

  for (const candidate of candidates) {
    if (candidate.dedupeHash && existingHashes.has(candidate.dedupeHash)) {
      skipped += 1;
      continue;
    }
    if (candidate.dedupeHash) existingHashes.add(candidate.dedupeHash);
    transactions.push(candidate);
  }

  const categories: LocalCategory[] = [...current.categories];
  const categoryNames = new Set(categories.map((c) => c.name));
  const newCategories: string[] = [];
  for (const tx of transactions) {
    if (categoryNames.has(tx.categoryName)) continue;
    categoryNames.add(tx.categoryName);
    newCategories.push(tx.categoryName);
    categories.push({
      id: crypto.randomUUID(),
      name: tx.categoryName,
      icon: "tag",
    });
  }

  let tags: LocalTag[] = [...current.tags];
  const newTags: string[] = [];
  for (const tx of transactions) {
    for (const tagName of tx.tags) {
      if (tags.some((tag) => tag.name === tagName)) continue;
      const next = ensureTag(tags, tagName);
      if (next !== tags) newTags.push(tagName);
      tags = next;
    }
  }

  const payees: LocalPayee[] = [...current.payees];
  const payeeNames = new Set(payees.map((p) => p.name));
  const newPayees: string[] = [];
  for (const tx of transactions) {
    if (!tx.payee || tx.payee === "Sin asignar" || payeeNames.has(tx.payee)) {
      continue;
    }
    payeeNames.add(tx.payee);
    newPayees.push(tx.payee);
    payees.push({ id: crypto.randomUUID(), name: tx.payee });
  }

  return {
    data: {
      ...current,
      categories,
      tags,
      payees,
      transactions: [...current.transactions, ...transactions],
    },
    imported: transactions.length,
    skipped,
    newCategories,
    newTags,
    newPayees,
  };
}
