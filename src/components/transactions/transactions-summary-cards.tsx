"use client";

export function TransactionsSummaryCards({
  netWorthMinor,
  projectedMinor,
  incomeMinor,
  expenseMinor,
  format,
}: {
  netWorthMinor: number;
  projectedMinor: number;
  incomeMinor: number;
  expenseMinor: number;
  format: (minor: number) => string;
}) {
  const items = [
    { label: "Patrimonio", value: format(netWorthMinor), tone: "default" },
    {
      label: "Cobertura proyectada",
      value: format(projectedMinor),
      tone: "default",
    },
    {
      label: "Ingresos del filtro",
      value: format(incomeMinor),
      tone: "positive",
    },
    {
      label: "Gastos del filtro",
      value: format(-expenseMinor),
      tone: "default",
    },
  ] as const;

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      {items.map((item) => (
        <div
          key={item.label}
          className="bg-card shadow-card flex min-w-0 flex-col gap-1 rounded-xl border px-3 py-3 sm:px-4 sm:py-3.5"
        >
          <span className="text-muted-foreground text-xs leading-snug font-medium sm:text-sm">
            {item.label}
          </span>
          <span
            className={
              item.tone === "positive"
                ? "text-success text-lg font-semibold tracking-tight whitespace-nowrap tabular-nums sm:text-2xl"
                : "text-lg font-semibold tracking-tight whitespace-nowrap tabular-nums sm:text-2xl"
            }
          >
            {item.value}
          </span>
        </div>
      ))}
    </div>
  );
}
