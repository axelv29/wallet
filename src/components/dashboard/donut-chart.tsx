"use client";

import type { CategorySlice } from "@/lib/local/dashboard";

const COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "var(--primary)",
  "var(--success)",
  "var(--warning)",
];

export function getCategoryColor(index: number): string {
  return COLORS[index % COLORS.length];
}

export function DashboardDonut({
  slices,
  hidden,
  format,
  totalLabel,
}: {
  slices: CategorySlice[];
  hidden: Set<string>;
  format: (minor: number) => string;
  totalLabel: string;
}) {
  const visible = slices.filter((s) => !hidden.has(s.name));
  const total = visible.reduce((sum, s) => sum + s.amountMinor, 0);
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const arcs = visible.map((slice) => {
    const length = total > 0 ? (slice.amountMinor / total) * circumference : 0;
    return {
      slice,
      color: getCategoryColor(slices.indexOf(slice)),
      length,
      dashOffset: -visible
        .slice(0, visible.indexOf(slice))
        .reduce(
          (sum, prev) =>
            sum + (total > 0 ? (prev.amountMinor / total) * circumference : 0),
          0
        ),
    };
  });

  return (
    <div className="relative mx-auto size-40 2xl:size-44">
      <svg
        viewBox="0 0 120 120"
        className="size-full -rotate-90"
        role="img"
        aria-label={totalLabel}
      >
        <circle
          cx={60}
          cy={60}
          r={radius}
          fill="none"
          className="stroke-muted"
          strokeWidth={14}
        />
        {arcs.map((arc) => (
          <circle
            key={arc.slice.name}
            cx={60}
            cy={60}
            r={radius}
            fill="none"
            stroke={arc.color}
            strokeWidth={14}
            strokeDasharray={`${Math.max(0, arc.length - 1.5)} ${circumference}`}
            strokeDashoffset={arc.dashOffset}
          />
        ))}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-muted-foreground text-[10px] uppercase">
          {totalLabel}
        </span>
        <span className="text-base font-semibold tabular-nums">
          {format(total)}
        </span>
      </div>
    </div>
  );
}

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
            cx={60}
            cy={60}
            r={radius}
            fill="none"
            className="stroke-muted"
            strokeWidth={12}
          />
          {expenseLen > 2 ? (
            <circle
              cx={60}
              cy={60}
              r={radius}
              fill="none"
              stroke="var(--destructive)"
              strokeWidth={12}
              strokeDasharray={`${expenseLen} ${circumference - expenseLen}`}
            />
          ) : null}
          {savingsLen > 2 ? (
            <circle
              cx={60}
              cy={60}
              r={radius}
              fill="none"
              stroke="var(--success)"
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
          <span className="text-muted-foreground text-[10px] uppercase">
            Ahorro
          </span>
        </div>
      </div>
      <div className="space-y-2 text-sm">
        {[
          { label: "Ingresos", value: incomeMinor, color: "var(--success)" },
          { label: "Gastos", value: expenseMinor, color: "var(--destructive)" },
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
