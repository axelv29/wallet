import { TAG_COLOR } from "@/lib/design/palette";
import { addMonths } from "./credit-card";
import { addMonthsToIsoDate } from "./transactions-ops";
import {
  createDefaultData,
  newAccount,
  newTransaction,
  type LocalAccount,
  type LocalPayee,
  type LocalTag,
  type LocalTransaction,
  type LocalWalletData,
} from "./types";

export const DEMO_RATE_USD = 40;

const DEMO_ID_PATTERN = /^00000000-0000-4000-8000-\d{12}$/;

function isDemoId(id: string): boolean {
  return DEMO_ID_PATTERN.test(id);
}

function demoId(sequence: number): string {
  return `00000000-0000-4000-8000-${String(sequence).padStart(12, "0")}`;
}

function shiftIsoDate(date: string, deltaDays: number): string {
  const [year, month, day] = date.split("-").map(Number);
  const next = new Date(Date.UTC(year, month - 1, day + deltaDays));
  return next.toISOString().slice(0, 10);
}

function dayInMonth(month: string, day: number): string {
  const [year, m] = month.split("-").map(Number);
  const lastDay = new Date(Date.UTC(year, m, 0)).getUTCDate();
  return `${month}-${String(Math.min(day, lastDay)).padStart(2, "0")}`;
}

const DEMO_ACCOUNT_IDS = {
  salary: demoId(1001),
  cash: demoId(1002),
  visa: demoId(1003),
  usd: demoId(1004),
  investment: demoId(1005),
} as const;

const DEMO_TAG_IDS = {
  work: demoId(2101),
  fixed: demoId(2102),
} as const;

function buildDemoAccounts(): LocalAccount[] {
  const make = (
    id: string,
    input: Omit<LocalAccount, "id" | "createdAt" | "updatedAt">
  ): LocalAccount => ({ ...newAccount(input), id });

  return [
    make(DEMO_ACCOUNT_IDS.salary, {
      name: "Cuenta Sueldo",
      type: "debit",
      customType: null,
      currency: "UYU",
      balanceMinor: 0,
      excluded: false,
      archivedAt: null,
      cardClosingDay: null,
      cardDueDay: null,
    }),
    make(DEMO_ACCOUNT_IDS.cash, {
      name: "Efectivo",
      type: "cash",
      customType: null,
      currency: "UYU",
      balanceMinor: 850_000,
      excluded: false,
      archivedAt: null,
      cardClosingDay: null,
      cardDueDay: null,
    }),
    make(DEMO_ACCOUNT_IDS.visa, {
      name: "Visa Santander",
      type: "credit_card",
      customType: null,
      currency: "UYU",
      balanceMinor: 0,
      excluded: false,
      archivedAt: null,
      cardClosingDay: 25,
      cardDueDay: 5,
    }),
    make(DEMO_ACCOUNT_IDS.usd, {
      name: "Ahorro USD",
      type: "debit",
      customType: null,
      currency: "USD",
      balanceMinor: 25_000,
      excluded: false,
      archivedAt: null,
      cardClosingDay: null,
      cardDueDay: null,
    }),
    make(DEMO_ACCOUNT_IDS.investment, {
      name: "Fondo Indexado",
      type: "other",
      customType: "Inversiones",
      currency: "UYU",
      balanceMinor: 5_000_000,
      excluded: false,
      archivedAt: null,
      cardClosingDay: null,
      cardDueDay: null,
    }),
  ];
}

function buildDemoTransactions(today: string): LocalTransaction[] {
  const todayMonth = today.slice(0, 7);
  const prevMonth = addMonths(todayMonth, -1);
  const prev2Month = addMonths(todayMonth, -2);
  const nowIso = new Date().toISOString();
  let seq = 3000;

  type TxOverrides = Partial<
    Omit<LocalTransaction, "id" | "createdAt" | "updatedAt">
  > &
    Pick<
      LocalTransaction,
      "accountId" | "date" | "amountMinor" | "payee" | "categoryName"
    >;

  const make = (overrides: TxOverrides): LocalTransaction => {
    seq += 1;
    const base = newTransaction({
      notes: "",
      tags: [],
      isReceivable: false,
      debtor: null,
      dueDate: null,
      receivableSettledAt: null,
      excluded: false,
      splitGroup: null,
      splitParentId: null,
      closingPeriod: null,
      amountExpression: null,
      installmentIndex: null,
      installmentCount: null,
      dedupeHash: null,
      ...overrides,
    });
    return { ...base, id: demoId(seq) };
  };

  const salary = DEMO_ACCOUNT_IDS.salary;
  const cash = DEMO_ACCOUNT_IDS.cash;
  const visa = DEMO_ACCOUNT_IDS.visa;

  const transactions: LocalTransaction[] = [
    // Mes actual
    make({
      accountId: salary,
      date: dayInMonth(todayMonth, 1),
      amountMinor: 12_000_000,
      payee: "Sueldo",
      categoryName: "Otros",
      notes: "Sueldo mensual",
      tags: ["Fijo"],
    }),
    make({
      accountId: salary,
      date: dayInMonth(todayMonth, 3),
      amountMinor: -2_800_000,
      payee: "Alquiler",
      categoryName: "Hogar",
      notes: "Alquiler del mes",
      tags: ["Fijo"],
    }),
    make({
      accountId: salary,
      date: shiftIsoDate(today, -4),
      amountMinor: 1_850_000,
      payee: "Estudio Contable",
      categoryName: "Otros",
      notes: "Trabajo freelance",
      tags: ["Trabajo"],
    }),
    make({
      accountId: salary,
      date: dayInMonth(todayMonth, 8),
      amountMinor: -198_000,
      payee: "UTE",
      categoryName: "Servicios",
      notes: "Luz",
      tags: ["Fijo"],
    }),
    make({
      accountId: salary,
      date: dayInMonth(todayMonth, 9),
      amountMinor: -125_000,
      payee: "Antel",
      categoryName: "Servicios",
      notes: "Internet y móvil",
      tags: ["Fijo"],
    }),
    make({
      accountId: salary,
      date: dayInMonth(todayMonth, 10),
      amountMinor: -89_000,
      payee: "OSE",
      categoryName: "Servicios",
      notes: "Agua",
      tags: ["Fijo"],
    }),
    make({
      accountId: salary,
      date: shiftIsoDate(today, -12),
      amountMinor: -21_900,
      payee: "Spotify",
      categoryName: "Ocio",
      notes: "Suscripción mensual",
    }),
    make({
      accountId: salary,
      date: shiftIsoDate(today, -7),
      amountMinor: -230_000,
      payee: "Farmacia",
      categoryName: "Salud",
      notes: "Medicamentos",
    }),
    make({
      accountId: salary,
      date: shiftIsoDate(today, -5),
      amountMinor: -318_000,
      payee: "Devoto",
      categoryName: "Supermercado",
      notes: "Compra de la semana",
    }),
    make({
      accountId: cash,
      date: shiftIsoDate(today, -1),
      amountMinor: -65_000,
      payee: "La Pasiva",
      categoryName: "Alimentación",
      notes: "Almuerzo",
    }),
    make({
      accountId: cash,
      date: today,
      amountMinor: -22_000,
      payee: "Café Brasilero",
      categoryName: "Alimentación",
      notes: "Café con leche",
    }),
    make({
      accountId: visa,
      date: shiftIsoDate(today, -6),
      amountMinor: -245_000,
      payee: "Ancap",
      categoryName: "Transporte",
      notes: "Nafta",
    }),
    make({
      accountId: visa,
      date: shiftIsoDate(today, -2),
      amountMinor: -432_000,
      payee: "Tienda Inglesa",
      categoryName: "Supermercado",
      notes: "Compra semanal",
    }),
    make({
      accountId: visa,
      date: shiftIsoDate(today, -3),
      amountMinor: -160_000,
      payee: "Cine Life",
      categoryName: "Ocio",
      notes: "Entradas",
    }),
    make({
      accountId: visa,
      date: shiftIsoDate(today, -8),
      amountMinor: -329_000,
      payee: "Zara",
      categoryName: "Ropa",
      notes: "Campera",
    }),
    make({
      accountId: visa,
      date: shiftIsoDate(today, -2),
      amountMinor: -275_000,
      payee: "Sushi Bar",
      categoryName: "Alimentación",
      notes: "Cena",
    }),
    make({
      accountId: salary,
      date: shiftIsoDate(today, -11),
      amountMinor: -1_600_000,
      payee: "Ahorro USD",
      categoryName: "Transferencias",
      notes: "Transferencia a cuenta USD",
      excluded: true,
    }),
    make({
      accountId: cash,
      date: shiftIsoDate(today, -14),
      amountMinor: 50_000,
      payee: "Ajuste de caja",
      categoryName: "Ajuste de saldo",
      notes: "Diferencia de efectivo",
      excluded: true,
    }),
    make({
      accountId: salary,
      date: shiftIsoDate(today, -4),
      amountMinor: -1_850_000,
      payee: "Pago Visa",
      categoryName: "Pagos",
      notes: "Pago tarjeta",
      tags: ["Pago de tarjeta"],
    }),
    make({
      accountId: salary,
      date: shiftIsoDate(today, -9),
      amountMinor: -500_000,
      payee: "Préstamo a Martín",
      categoryName: "Otros",
      notes: "Le presté para la bici",
      isReceivable: true,
      debtor: "Martín",
      dueDate: shiftIsoDate(today, 7),
    }),
    make({
      accountId: salary,
      date: shiftIsoDate(today, -28),
      amountMinor: -300_000,
      payee: "Préstamo a Lucía",
      categoryName: "Otros",
      notes: "Salida compartida",
      isReceivable: true,
      debtor: "Lucía",
      dueDate: shiftIsoDate(today, -12),
      receivableSettledAt: nowIso,
    }),
    // Mes anterior
    make({
      accountId: salary,
      date: dayInMonth(prevMonth, 1),
      amountMinor: 11_500_000,
      payee: "Sueldo",
      categoryName: "Otros",
      notes: "Sueldo mensual",
      tags: ["Fijo"],
    }),
    make({
      accountId: salary,
      date: dayInMonth(prevMonth, 3),
      amountMinor: -2_800_000,
      payee: "Alquiler",
      categoryName: "Hogar",
      notes: "Alquiler del mes",
      tags: ["Fijo"],
    }),
    make({
      accountId: salary,
      date: shiftIsoDate(today, -34),
      amountMinor: 1_200_000,
      payee: "Estudio Contable",
      categoryName: "Otros",
      notes: "Trabajo freelance",
      tags: ["Trabajo"],
    }),
    make({
      accountId: visa,
      date: shiftIsoDate(today, -32),
      amountMinor: -520_000,
      payee: "Tienda Inglesa",
      categoryName: "Supermercado",
      notes: "Compra mensual",
    }),
    make({
      accountId: salary,
      date: shiftIsoDate(today, -30),
      amountMinor: -210_000,
      payee: "UTE",
      categoryName: "Servicios",
      notes: "Luz",
      tags: ["Fijo"],
    }),
    make({
      accountId: cash,
      date: shiftIsoDate(today, -36),
      amountMinor: -190_000,
      payee: "Cine Life",
      categoryName: "Ocio",
      notes: "Salida",
    }),
    // Hace dos meses
    make({
      accountId: salary,
      date: dayInMonth(prev2Month, 1),
      amountMinor: 11_500_000,
      payee: "Sueldo",
      categoryName: "Otros",
      notes: "Sueldo mensual",
      tags: ["Fijo"],
    }),
    make({
      accountId: salary,
      date: dayInMonth(prev2Month, 3),
      amountMinor: -2_800_000,
      payee: "Alquiler",
      categoryName: "Hogar",
      notes: "Alquiler del mes",
      tags: ["Fijo"],
    }),
    make({
      accountId: visa,
      date: shiftIsoDate(today, -62),
      amountMinor: -450_000,
      payee: "Devoto",
      categoryName: "Supermercado",
      notes: "Compra mensual",
    }),
  ];

  // Compra en 6 cuotas (la primera cae en el mes actual y las siguientes
  // quedan como cuotas futuras visibles en el filtro "Todos").
  const installmentDate = shiftIsoDate(today, -1);
  const installmentGroup = "cuotas-demo-notebook";
  for (let index = 1; index <= 6; index++) {
    transactions.push(
      make({
        accountId: visa,
        date: addMonthsToIsoDate(installmentDate, index - 1),
        amountMinor: -830_000,
        payee: "TiendaMia",
        categoryName: "Tecnología",
        notes: "Notebook Lenovo en 6 cuotas",
        splitGroup: installmentGroup,
        installmentIndex: index,
        installmentCount: 6,
      })
    );
  }

  // Compra dividida entre tres personas.
  const splitDate = shiftIsoDate(today, -6);
  const splitParent = make({
    accountId: visa,
    date: splitDate,
    amountMinor: -480_000,
    payee: "Parrilla El Palenque",
    categoryName: "Ocio",
    notes: "Cena con amigos",
    splitGroup: `sg-${demoId(3049)}`,
  });
  transactions.push(splitParent);
  for (const label of ["Juan", "Ana", "Yo"]) {
    transactions.push(
      make({
        accountId: visa,
        date: splitDate,
        amountMinor: -160_000,
        payee: "Parrilla El Palenque",
        categoryName: "Ocio",
        notes: `Parte de ${label}`,
        splitGroup: splitParent.splitGroup,
        splitParentId: splitParent.id,
      })
    );
  }

  return transactions;
}

function buildDemoWalletData(today: string): {
  accounts: LocalAccount[];
  transactions: LocalTransaction[];
  demoTags: LocalTag[];
  demoPayees: LocalPayee[];
} {
  const accounts = buildDemoAccounts();
  const transactions = buildDemoTransactions(today);
  const demoPayees: LocalPayee[] = [];
  const seen = new Set<string>();
  let payeeSeq = 5000;
  for (const tx of transactions) {
    if (!tx.payee || seen.has(tx.payee)) continue;
    seen.add(tx.payee);
    payeeSeq += 1;
    demoPayees.push({ id: demoId(payeeSeq), name: tx.payee });
  }
  return {
    accounts,
    transactions,
    demoTags: [
      { id: DEMO_TAG_IDS.work, name: "Trabajo", color: TAG_COLOR.blue },
      { id: DEMO_TAG_IDS.fixed, name: "Fijo", color: TAG_COLOR.warning },
    ],
    demoPayees,
  };
}

export function hasDemoData(data: LocalWalletData): boolean {
  return data.accounts.some(
    (account) => account.id === DEMO_ACCOUNT_IDS.salary
  );
}

export function createDemoWalletData(
  today: string = new Date().toISOString().slice(0, 10)
): LocalWalletData {
  return addDemoData(createDefaultData(), today);
}

/**
 * Quita elementos con IDs determinísticos de la demo (por ejemplo si una
 * versión anterior los persistió en IndexedDB). Los datos propios del usuario
 * se conservan intactos.
 */
export function stripDemoData(data: LocalWalletData): LocalWalletData {
  const demoAccountIds = new Set(
    data.accounts.filter((account) => isDemoId(account.id)).map((a) => a.id)
  );
  const hasDemo =
    demoAccountIds.size > 0 ||
    data.transactions.some((tx) => isDemoId(tx.id)) ||
    data.tags.some((tag) => isDemoId(tag.id)) ||
    data.payees.some((payee) => isDemoId(payee.id)) ||
    data.accountTypes.some((type) => isDemoId(type.id)) ||
    data.coveragePayments.some((payment) => isDemoId(payment.id));
  if (!hasDemo) return data;

  return {
    ...data,
    accounts: data.accounts.filter((account) => !isDemoId(account.id)),
    transactions: data.transactions.filter(
      (tx) =>
        !isDemoId(tx.id) &&
        !demoAccountIds.has(tx.accountId) &&
        !isDemoId(tx.splitParentId ?? "")
    ),
    tags: data.tags.filter((tag) => !isDemoId(tag.id)),
    payees: data.payees.filter((payee) => !isDemoId(payee.id)),
    accountTypes: data.accountTypes.filter((type) => !isDemoId(type.id)),
    coveragePayments: data.coveragePayments.filter(
      (payment) =>
        !isDemoId(payment.id) &&
        !demoAccountIds.has(payment.accountId) &&
        !isDemoId(payment.sourceAccountId ?? "")
    ),
  };
}

/**
 * Agrega cuentas, movimientos y listas de ejemplo sin duplicar los elementos
 * ya presentes (IDs determinísticos). No pisa datos ni preferencias actuales;
 * solo completa la tasa USD si faltaba para convertir la cuenta de ahorro.
 */
export function addDemoData(
  current: LocalWalletData,
  today: string = new Date().toISOString().slice(0, 10)
): LocalWalletData {
  const demo = buildDemoWalletData(today);
  const accountIds = new Set(current.accounts.map((account) => account.id));
  const transactionIds = new Set(
    current.transactions.map((transaction) => transaction.id)
  );
  const tagNames = new Set(current.tags.map((tag) => tag.name));
  const payeeNames = new Set(current.payees.map((payee) => payee.name));
  const accountTypeLabels = new Set(
    current.accountTypes.map((type) => type.label)
  );

  const newAccounts = demo.accounts.filter((a) => !accountIds.has(a.id));
  const newTransactions = demo.transactions.filter(
    (tx) => !transactionIds.has(tx.id)
  );
  const newTags = demo.demoTags.filter((tag) => !tagNames.has(tag.name));
  const newPayees = demo.demoPayees.filter(
    (payee) => !payeeNames.has(payee.name)
  );
  const newAccountTypes = accountTypeLabels.has("Inversiones")
    ? []
    : [{ id: demoId(2001), label: "Inversiones" }];

  return {
    ...current,
    accounts: [...current.accounts, ...newAccounts],
    transactions: [...current.transactions, ...newTransactions],
    tags: [...current.tags, ...newTags],
    payees: [...current.payees, ...newPayees],
    accountTypes: [...current.accountTypes, ...newAccountTypes],
    settings: {
      ...current.settings,
      rates: {
        ...current.settings.rates,
        ...(current.settings.rates.USD === undefined
          ? { USD: DEMO_RATE_USD }
          : {}),
      },
    },
  };
}
