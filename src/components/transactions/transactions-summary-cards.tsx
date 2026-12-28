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
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((item) => (
        <div
          key={item.label}
          className="bg-card shadow-card flex flex-col gap-1 rounded-xl border px-4 py-3.5"
        >
          <span className="text-muted-foreground text-sm font-medium">
            {item.label}
          </span>
          <span
            className={
              item.tone === "positive"
                ? "text-success text-2xl font-semibold tracking-tight tabular-nums"
                : "text-2xl font-semibold tracking-tight tabular-nums"
            }
          >
            {item.value}
          </span>
        </div>
      ))}
    </div>
  );
}
