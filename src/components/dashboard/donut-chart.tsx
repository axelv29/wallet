"use client";

export function SavingsRing({
  incomeMinor,
  expenseMinor,
  savingsMinor,
  savingsPct,
  format,
}: {
  incomeMinor: number;
  expenseMinor: number;
  savingsMinor: number;
  savingsPct: number;
  format: (minor: number) => string;
}) {
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const expenseLen =
    incomeMinor > 0
      ? Math.min(1, expenseMinor / incomeMinor) * circumference
      : 0;
  const savingsLen =
    incomeMinor > 0
      ? Math.max(0, Math.min(1, savingsMinor / incomeMinor)) * circumference
      : 0;

  return (
    <div className="space-y-4">
      <div className="relative mx-auto size-44">
        <svg
          viewBox="0 0 120 120"
          className="size-full -rotate-90"
          role="img"
          aria-label="Proporción de ahorro"
        >
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            className="stroke-muted"
            strokeWidth={12}
          />
          {expenseLen > 2 ? (
            <circle
              cx="60"
              cy="60"
              r={radius}
              fill="none"
              stroke="var(--chart-2)"
              strokeWidth={12}
              strokeDasharray={`${expenseLen} ${circumference - expenseLen}`}
            />
          ) : null}
          {savingsLen > 2 ? (
            <circle
              cx="60"
              cy="60"
              r={radius}
              fill="none"
              stroke="var(--chart-4)"
              strokeWidth={12}
              strokeDasharray={`${savingsLen} ${circumference - savingsLen}`}
              strokeDashoffset={-(expenseLen + 1)}
            />
          ) : null}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-semibold tabular-nums">
            {savingsPct.toFixed(0)}%
          </span>
          <span className="text-muted-foreground text-xs">Ahorro</span>
        </div>
      </div>
      <div className="space-y-2 text-sm">
        {[
          { label: "Ingresos", value: incomeMinor, color: "var(--chart-1)" },
          { label: "Gastos", value: expenseMinor, color: "var(--chart-2)" },
          { label: "Ahorro", value: savingsMinor, color: "var(--chart-4)" },
        ].map((row) => (
          <div key={row.label} className="flex items-center justify-between">
            <span className="text-muted-foreground flex items-center gap-1.5">
              <span
                className="size-2 rounded-full"
                style={{ backgroundColor: row.color }}
              />
              {row.label}
            </span>
            <span className="font-medium tabular-nums">
              {format(row.value)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
