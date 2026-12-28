import { shiftIsoDays } from "@/lib/domain/calendar";
import {
  currencySchema,
  isoDateSchema,
  monthSchema,
  type Currency,
} from "@/lib/domain/schemas";
import { MAX_INT4, parseAmountToMinor } from "@/lib/money";
import { DEFAULT_TAG_COLOR } from "@/lib/design/palette";
import {
  createDefaultData,
  DEFAULT_VIEW_PREFS,
  type LocalAccount,
  type LocalAccountType,
  type LocalCategory,
  type LocalPayee,
  type LocalSettings,
  type LocalTag,
  type LocalTransaction,
  type LocalWalletData,
} from "./types";

export interface ImportReport {
  data: LocalWalletData;
  warnings: string[];
  stats: {
    accounts: number;
    transactions: number;
    categories: number;
    tags: number;
    payees: number;
    skippedTransactions: number;
  };
}

export type ImportMode = "replace" | "merge";

export interface V1BackupShape {
  version?: number;
  accounts?: unknown[];
  transactions?: unknown[];
  predefined?: {
    payees?: unknown[];
    account_types?: unknown[];
    categories?: unknown[];
    tags?: unknown[];
  };
  settings?: Record<string, unknown>;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function asMinor(value: unknown, currency: Currency = "UYU"): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    const minor = Math.round(value * 100);
    return Math.abs(minor) <= MAX_INT4 ? minor : null;
  }
  if (typeof value === "string") {
    return parseAmountToMinor(value, currency);
  }
  return null;
}

function asIsoDate(value: unknown): string | null {
  const str = asString(value).slice(0, 10);
  return isoDateSchema.safeParse(str).success ? str : null;
}

export function computeDedupeHash(tx: {
  date: string;
  accountId: string;
  amountMinor: number;
  payee: string;
  notes: string;
}): string {
  const raw = [
    tx.date,
    tx.accountId,
    tx.amountMinor,
    tx.payee.trim().toLowerCase(),
    tx.notes.trim().toLowerCase(),
  ].join("|");
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < raw.length; i++) {
    const code = raw.charCodeAt(i);
    h1 = Math.imul(h1 ^ code, 0x01000193) >>> 0;
    h2 = Math.imul(h2 + code + i, 0x85ebca6b) >>> 0;
  }
  return `${h1.toString(16).padStart(8, "0")}${h2.toString(16).padStart(8, "0")}`;
}

function normalizeCurrency(
  value: unknown,
  fallback: Currency = "UYU"
): Currency {
  const parsed = currencySchema.safeParse(value);
  return parsed.success ? parsed.data : fallback;
}

function normalizeSettings(
  raw: Record<string, unknown> | undefined,
  base: LocalSettings
): LocalSettings {
  if (!raw) return base;
  const currency = normalizeCurrency(raw.currency, base.currency);
  const viewPrefs: Record<string, boolean> = {};
  const rawViewPrefs = asRecord(raw.viewPrefs);
  if (rawViewPrefs) {
    for (const [key, value] of Object.entries(rawViewPrefs)) {
      if (typeof value === "boolean") viewPrefs[key] = value;
    }
  }
  const ratesRaw = asRecord(raw.rates);
  const rates: LocalSettings["rates"] = {};
  if (ratesRaw) {
    for (const [key, value] of Object.entries(ratesRaw)) {
      const cur = currencySchema.safeParse(key);
      if (cur.success && typeof value === "number" && value > 0) {
        rates[cur.data] = value;
      }
    }
  }
  const excludedBalanceCats = Array.isArray(raw.excludedBalanceCats)
    ? raw.excludedBalanceCats.filter(
        (x): x is string => typeof x === "string" && x.trim().length > 0
      )
    : base.excludedBalanceCats;
  return {
    currency,
    showSymbol:
      typeof raw.showSymbol === "boolean" ? raw.showSymbol : base.showSymbol,
    decimals:
      raw.decimals === 0 || raw.decimals === 2 ? raw.decimals : base.decimals,
    amountStyle:
      raw.amountStyle === "compact" || raw.amountStyle === "no-decimals"
        ? raw.amountStyle
        : "default",
    excludedBalanceCats,
    rates,
    viewPrefs: {
      ...DEFAULT_VIEW_PREFS,
      ...viewPrefs,
    },
  };
}

interface CardScheduleEntry {
  period: string;
  closing: string | null;
  due: string | null;
  closingDay: number | null;
  dueDay: number | null;
}

function asCardDay(value: unknown): number | null {
  const day =
    typeof value === "number"
      ? value
      : typeof value === "string" && value.trim() !== ""
        ? Number(value)
        : NaN;
  return Number.isInteger(day) && day >= 1 && day <= 31 ? day : null;
}

function isoDay(iso: string | null): number | null {
  return iso ? Number(iso.slice(8, 10)) : null;
}

function parseCardSchedule(raw: unknown): CardScheduleEntry[] {
  const record = asRecord(raw);
  if (!record) return [];
  const entries: CardScheduleEntry[] = [];
  for (const [period, value] of Object.entries(record)) {
    if (!monthSchema.safeParse(period).success) continue;
    const entry = asRecord(value);
    if (!entry) continue;
    const closing = asIsoDate(entry.closing);
    const due = asIsoDate(entry.due);
    const closingDay = isoDay(closing) ?? asCardDay(entry.closing);
    const dueDay = isoDay(due) ?? asCardDay(entry.due);
    if (closingDay === null && dueDay === null) continue;
    entries.push({ period, closing, due, closingDay, dueDay });
  }
  return entries.sort((a, b) => b.period.localeCompare(a.period));
}

/** Equivale a computeDefaultDates de v1 para detectar fechas manuales. */
function v1DefaultDays(
  ds: Record<string, unknown>,
  period: string
): { closingDay: number; dueDay: number } | null {
  const closingDay = asCardDay(ds.closing_day ?? ds.closingDay);
  const rawOffset = ds.due_offset ?? ds.dueOffset;
  if (
    closingDay === null ||
    typeof rawOffset !== "number" ||
    !Number.isInteger(rawOffset) ||
    rawOffset < 0
  ) {
    return null;
  }
  const [year, month] = period.split("-").map(Number);
  const total = year * 12 + (month - 1) + (ds.next_month ? 1 : 0);
  const y = Math.floor(total / 12);
  const m = (((total % 12) + 12) % 12) + 1;
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const closingIso = `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(
    Math.min(closingDay, lastDay)
  ).padStart(2, "0")}`;
  const dueIso = shiftIsoDays(closingIso, rawOffset);
  return {
    closingDay: Number(closingIso.slice(8, 10)),
    dueDay: Number(dueIso.slice(8, 10)),
  };
}

function deriveCardDays(acc: Record<string, unknown>): {
  closingDay: number | null;
  dueDay: number | null;
  warning: string | null;
} {
  const entries = parseCardSchedule(acc.card_schedule ?? acc.cardSchedule);
  const ds = asRecord(acc.default_schedule ?? acc.defaultSchedule);
  const legacyClosing = asCardDay(acc.card_closing_day ?? acc.cardClosingDay);
  const legacyDue = asCardDay(acc.card_due_day ?? acc.cardDueDay);
  const dsActive = Boolean(ds?.active);
  const dsClosing = asCardDay(ds?.closing_day ?? ds?.closingDay);
  const rawOffset = ds?.due_offset ?? ds?.dueOffset;
  const dsOffset =
    typeof rawOffset === "number" &&
    Number.isInteger(rawOffset) &&
    rawOffset >= 0 &&
    rawOffset <= 60
      ? rawOffset
      : null;
  const ref = entries[0] ?? null;

  let closingDay: number | null = null;
  let dueDay: number | null = null;

  if (dsActive && dsClosing !== null) {
    closingDay = dsClosing;
    if (dsOffset !== null) {
      let baseClosing = ref?.closing ?? null;
      if (!baseClosing) {
        const month = ref?.period ?? new Date().toISOString().slice(0, 7);
        const [year, monthNumber] = month.split("-").map(Number);
        const lastDay = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
        baseClosing = `${month}-${String(Math.min(dsClosing, lastDay)).padStart(
          2,
          "0"
        )}`;
      }
      dueDay = isoDay(shiftIsoDays(baseClosing, dsOffset));
    }
    if (dueDay === null) dueDay = ref?.dueDay ?? legacyDue;
  } else if (ref) {
    closingDay = ref.closingDay;
    dueDay = ref.dueDay;
  } else {
    closingDay = legacyClosing;
    dueDay = legacyDue;
  }
  if (closingDay === null) closingDay = legacyClosing;
  if (dueDay === null) dueDay = legacyDue;

  let warning: string | null = null;
  if (closingDay !== null && dueDay !== null && entries.length > 0) {
    let hasManualDates = false;
    if (!dsActive) {
      hasManualDates = true;
    } else if (ds) {
      for (const entry of entries) {
        if (entry.closingDay === null || entry.dueDay === null) continue;
        const expected = v1DefaultDays(ds, entry.period);
        if (
          expected &&
          (entry.closingDay !== expected.closingDay ||
            entry.dueDay !== expected.dueDay)
        ) {
          hasManualDates = true;
          break;
        }
      }
    }
    if (hasManualDates) {
      warning = `Se importó la tarjeta "${asString(acc.name)}" con cierre día ${closingDay} y vencimiento día ${dueDay} hábiles; los ajustes manuales de fechas por período de v1 no se conservan.`;
    }
  }

  return { closingDay, dueDay, warning };
}

export function importV1Backup(
  raw: V1BackupShape | unknown,
  mode: ImportMode = "replace",
  current: LocalWalletData = createDefaultData()
): ImportReport {
  const backup = asRecord(raw);
  if (
    !backup ||
    !Array.isArray(backup.accounts) ||
    !Array.isArray(backup.transactions)
  ) {
    throw new Error(
      "El archivo no parece ser un backup válido de Wallet o Mango."
    );
  }

  const warnings: string[] = [];
  if (backup.settings && asRecord(backup.settings)?.geminiKey) {
    warnings.push(
      "Se omitió la clave de Gemini por seguridad (no se migra a v2)."
    );
  }

  const isV2 = typeof backup.version === "number" && backup.version >= 2;
  const settings = normalizeSettings(
    asRecord(backup.settings) ?? undefined,
    mode === "replace" ? current.settings : { ...current.settings }
  );
  const base: LocalWalletData =
    mode === "replace"
      ? { ...createDefaultData(), settings }
      : {
          ...current,
          settings: normalizeSettings(
            asRecord(backup.settings) ?? undefined,
            current.settings
          ),
        };

  const now = new Date().toISOString();
  const accountIdMap = new Map<string, string>();
  const accounts: LocalAccount[] = mode === "replace" ? [] : [...base.accounts];
  const existingAccountByName = new Map(
    accounts.map((a) => [`${a.name}|${a.type}`, a] as const)
  );

  for (const rawAcc of backup.accounts) {
    const acc = asRecord(rawAcc);
    if (!acc) continue;
    const name = asString(acc.name);
    const oldId = asString(acc.id);
    if (!name) {
      warnings.push("Cuenta omitida: sin nombre.");
      continue;
    }
    const typeRaw = asString(acc.type) || "liquid";
    const type: LocalAccount["type"] =
      typeRaw === "credit_card" ||
      typeRaw === "liquid" ||
      typeRaw === "cash" ||
      typeRaw === "debit" ||
      typeRaw === "other"
        ? typeRaw
        : "other";
    const customType =
      asString(acc.custom_type ?? acc.customType) ||
      (typeRaw !== type ? typeRaw : null) ||
      null;
    const currency = normalizeCurrency(
      acc.currency,
      settings.currency as Currency
    );
    const balanceMinor =
      asMinor(acc.balance_minor ?? acc.balance ?? 0, currency) ?? 0;
    const cardDays = type === "credit_card" ? deriveCardDays(acc) : null;
    const closingDay = cardDays?.closingDay ?? null;
    const dueDay = cardDays?.dueDay ?? null;
    if (cardDays?.warning) warnings.push(cardDays.warning);

    let target: LocalAccount | undefined;
    if (mode === "merge") {
      target = existingAccountByName.get(`${name}|${type}`);
    }
    if (target) {
      if (isV2 && oldId) accountIdMap.set(oldId, target.id);
      continue;
    }
    const created: LocalAccount = {
      id: isV2 && /^[0-9a-f-]{36}$/i.test(oldId) ? oldId : crypto.randomUUID(),
      name,
      type,
      customType,
      currency,
      balanceMinor,
      excluded: Boolean(acc.excluded),
      archivedAt: typeof acc.archived_at === "string" ? acc.archived_at : null,
      cardClosingDay: closingDay,
      cardDueDay: dueDay,
      createdAt: typeof acc.created_at === "string" ? acc.created_at : now,
      updatedAt: typeof acc.updated_at === "string" ? acc.updated_at : now,
    };
    accounts.push(created);
    existingAccountByName.set(`${created.name}|${created.type}`, created);
    if (oldId) accountIdMap.set(oldId, created.id);
  }

  const predefined = asRecord(backup.predefined) ?? {};
  const categories: LocalCategory[] =
    mode === "replace" ? [] : [...base.categories];
  const categoryNames = new Set(categories.map((c) => c.name));
  for (const rawCat of Array.isArray(predefined.categories)
    ? predefined.categories
    : []) {
    const name =
      typeof rawCat === "string"
        ? rawCat.trim()
        : asString(asRecord(rawCat)?.name);
    if (!name || categoryNames.has(name)) continue;
    const icon =
      typeof rawCat === "object"
        ? asString(asRecord(rawCat)?.icon) || "tag"
        : "tag";
    categories.push({ id: crypto.randomUUID(), name, icon });
    categoryNames.add(name);
  }

  const tags: LocalTag[] = mode === "replace" ? [] : [...base.tags];
  const tagNames = new Set(tags.map((t) => t.name));
  for (const rawTag of Array.isArray(predefined.tags) ? predefined.tags : []) {
    const rec =
      typeof rawTag === "string" ? { name: rawTag } : asRecord(rawTag);
    const name = asString(rec?.name);
    if (!name || tagNames.has(name)) continue;
    const color = asString(rec?.color);
    tags.push({
      id: crypto.randomUUID(),
      name,
      color: /^#[0-9a-fA-F]{6}$/.test(color) ? color : DEFAULT_TAG_COLOR,
    });
    tagNames.add(name);
  }

  const payees: LocalPayee[] = mode === "replace" ? [] : [...base.payees];
  const payeeNames = new Set(payees.map((p) => p.name));
  for (const rawPayee of Array.isArray(predefined.payees)
    ? predefined.payees
    : []) {
    const name =
      typeof rawPayee === "string"
        ? rawPayee.trim()
        : asString(asRecord(rawPayee)?.name);
    if (!name || payeeNames.has(name)) continue;
    payees.push({ id: crypto.randomUUID(), name });
    payeeNames.add(name);
  }

  const accountTypes: LocalAccountType[] =
    mode === "replace" ? [] : [...base.accountTypes];
  for (const rawType of Array.isArray(predefined.account_types)
    ? predefined.account_types
    : []) {
    const rec = asRecord(rawType);
    const label = asString(rec?.label);
    if (!label || accountTypes.some((t) => t.label === label)) continue;
    accountTypes.push({ id: crypto.randomUUID(), label });
  }

  const transactions: LocalTransaction[] =
    mode === "replace" ? [] : [...base.transactions];
  const dedupeSet = new Set(
    transactions.map((t) => t.dedupeHash).filter((h): h is string => Boolean(h))
  );
  const oldTxIdMap = new Map<string, string>();
  const installmentGroupMap = new Map<string, string>();
  let skippedTransactions = 0;

  for (const rawTx of backup.transactions) {
    const tx = asRecord(rawTx);
    if (!tx) {
      skippedTransactions++;
      continue;
    }
    const date = asIsoDate(tx.date);
    const oldAccountId = asString(tx.account_id ?? tx.accountId);
    const accountId = accountIdMap.get(oldAccountId) ?? oldAccountId;
    const currency =
      accounts.find((a) => a.id === accountId)?.currency ?? settings.currency;
    const amountMinor = asMinor(
      tx.amount_minor ?? tx.amountMinor ?? tx.amount,
      currency
    );
    if (
      !date ||
      !amountMinor ||
      amountMinor === 0 ||
      !accounts.some((a) => a.id === accountId)
    ) {
      skippedTransactions++;
      warnings.push(
        `Movimiento omitido (${asString(tx.date) || "sin fecha"}): fecha, monto o cuenta inválida.`
      );
      continue;
    }

    const oldTxId = asString(tx.id);
    const id =
      isV2 && /^[0-9a-f-]{36}$/i.test(oldTxId) ? oldTxId : crypto.randomUUID();
    const splitParentOld = asString(tx.split_parent_id ?? tx.splitParentId);
    const splitParentId = splitParentOld
      ? (oldTxIdMap.get(splitParentOld) ??
        (isV2 && /^[0-9a-f-]{36}$/i.test(splitParentOld)
          ? splitParentOld
          : null))
      : null;
    const splitGroup = asString(tx.split_group ?? tx.splitGroup) || null;
    const installmentGroupOld = asString(tx.installment_group);
    let splitGroupResolved = splitGroup;
    if (installmentGroupOld) {
      let group = installmentGroupMap.get(installmentGroupOld);
      if (!group) {
        group = crypto.randomUUID().slice(0, 8);
        installmentGroupMap.set(installmentGroupOld, group);
      }
      splitGroupResolved = splitGroupResolved ?? `cuotas-${group}`;
    }

    const payee = asString(tx.payee);
    const notes = asString(tx.notes);
    const dedupeHash =
      asString(tx.dedupe_hash ?? tx.dedupeHash) ||
      computeDedupeHash({ date, accountId, amountMinor, payee, notes });
    if (mode === "merge" && dedupeSet.has(dedupeHash)) {
      skippedTransactions++;
      continue;
    }
    dedupeSet.add(dedupeHash);

    const dueDate = asIsoDate(tx.due_date ?? tx.dueDate);
    const tags = Array.isArray(tx.tags)
      ? tx.tags.filter(
          (t): t is string => typeof t === "string" && t.trim().length > 0
        )
      : [];
    const receivableSettledAt =
      asString(tx.receivable_settled_at ?? tx.receivableSettledAt) || null;

    const created: LocalTransaction = {
      id,
      accountId,
      date,
      amountMinor,
      payee,
      categoryName:
        asString(tx.category_name ?? tx.categoryName) || "Sin asignar",
      notes,
      tags,
      isReceivable: Boolean(tx.is_receivable ?? tx.isReceivable),
      debtor: asString(tx.debtor) || null,
      dueDate,
      receivableSettledAt,
      excluded: Boolean(tx.excluded),
      splitGroup: splitGroupResolved,
      splitParentId,
      closingPeriod: monthSchema.safeParse(
        asString(tx.closing_period ?? tx.closingPeriod)
      ).success
        ? asString(tx.closing_period ?? tx.closingPeriod)
        : null,
      amountExpression:
        asString(tx.amount_expression ?? tx.amountExpression) || null,
      installmentIndex:
        typeof tx.installment_index === "number"
          ? Math.round(tx.installment_index)
          : null,
      installmentCount:
        typeof tx.installment_total === "number"
          ? Math.round(tx.installment_total)
          : null,
      dedupeHash,
      createdAt: asString(tx.created_at ?? tx.createdAt) || now,
      updatedAt: asString(tx.updated_at ?? tx.updatedAt) || now,
    };
    transactions.push(created);
    if (oldTxId) oldTxIdMap.set(oldTxId, created.id);
  }

  return {
    data: {
      version: 1,
      accounts,
      categories,
      tags,
      payees,
      accountTypes,
      transactions,
      coveragePayments:
        isV2 && Array.isArray(backup.coveragePayments)
          ? (backup.coveragePayments.filter(
              (p) => asRecord(p) && typeof asRecord(p)?.accountId === "string"
            ) as LocalWalletData["coveragePayments"])
          : mode === "replace"
            ? []
            : base.coveragePayments,
      settings,
    },
    warnings,
    stats: {
      accounts: accounts.length,
      transactions: transactions.length,
      categories: categories.length,
      tags: tags.length,
      payees: payees.length,
      skippedTransactions,
    },
  };
}

export interface ExportBackupOptions {
  from?: string | null;
  to?: string | null;
}

export function exportWalletBackup(
  data: LocalWalletData,
  options: ExportBackupOptions = {}
): Record<string, unknown> {
  const transactions = data.transactions.filter((tx) => {
    if (options.from && tx.date < options.from) return false;
    if (options.to && tx.date > options.to) return false;
    return true;
  });
  return {
    app: "mango",
    version: 2,
    exportDate: new Date().toISOString(),
    dateFilter: { from: options.from ?? null, to: options.to ?? null },
    accounts: data.accounts,
    transactions,
    predefined: {
      payees: data.payees,
      categories: data.categories,
      tags: data.tags,
      account_types: data.accountTypes,
    },
    settings: data.settings,
    coveragePayments: data.coveragePayments,
  };
}

export function downloadBackup(
  data: LocalWalletData,
  options: ExportBackupOptions = {}
): void {
  const json = JSON.stringify(exportWalletBackup(data, options), null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const today = new Date().toISOString().slice(0, 10);
  const a = document.createElement("a");
  a.href = url;
  a.download = `mango-backup-${today}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
