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
    <div className="bg-border/60 shadow-card grid grid-cols-2 gap-px overflow-hidden rounded-lg lg:grid-cols-4">
      {items.map((item) => (
        <div
          key={item.label}
          className="bg-card flex flex-col gap-0.5 px-4 py-3"
        >
          <span className="text-muted-foreground text-[11px] font-medium tracking-wide uppercase">
            {item.label}
          </span>
          <span
            className={
              item.tone === "positive"
                ? "text-success font-heading text-lg font-semibold tabular-nums"
                : "font-heading text-lg font-semibold tabular-nums"
            }
          >
            {item.value}
          </span>
        </div>
      ))}
    </div>
  );
}
