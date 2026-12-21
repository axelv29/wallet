export const brand = {
  name: "Mango",
  shortName: "Mango",
  tagline: "Tus gastos del mes, claros y bajo control.",
  description:
    "Organizá tus cuentas, movimientos y presupuestos mensuales en un solo lugar.",
  locale: "es-AR",
  defaultCurrency: "ARS",
  defaultTimezone: "America/Argentina/Buenos_Aires",
} as const;

export const supportedCurrencies = ["ARS", "USD", "EUR", "UYU"] as const;

export type SupportedCurrency = (typeof supportedCurrencies)[number];
