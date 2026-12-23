"use client";

import { Badge } from "@/components/ui/badge";
import type { CalendarInsights } from "@/lib/local/dashboard";

const HEAT_LEVELS = [0, 0.12, 0.24, 0.36, 0.48, 0.62, 0.78, 1];

function intensityOf(amountMinor: number): number {
  const amount = amountMinor / 100;
  if (amount <= 0) return 0;
  if (amount <= 250) return 1;
  if (amount <= 500) return 2;
  if (amount <= 1000) return 3;
  if (amount <= 2000) return 4;
  if (amount <= 3500) return 5;
  if (amount <= 5000) return 6;
  return 7;
}

export function CalendarHeatmap({
  insights,
  today,
  format,
  onSelectDay,
}: {
  insights: CalendarInsights;
  today: string;
  format: (minor: number) => string;
  onSelectDay?: (date: string) => void;
}) {
  const [year, month] = insights.month.split("-").map(Number);
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const startOffset = firstWeekday === 0 ? 6 : firstWeekday - 1;
  const cells: (number | null)[] = [
    ...Array.from({ length: startOffset }, () => null),
    ...Array.from({ length: insights.daysInMonth }, (_, i) => i + 1),
  ];
  const maxWeekday = Math.max(
    ...insights.weekdayAvgs.map((w) => w.amountMinor),
    1
  );

  return (
    <div className="space-y-6">
      <div>
        <div className="text-muted-foreground mb-2 grid grid-cols-7 gap-1 text-center text-[11px] font-medium">
          {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((day, i) => {
            if (day === null)
              return <div key={`empty-${i}`} className="size-9" />;
            const amount = insights.dailyExpenseMinor[day] ?? 0;
            const level = intensityOf(amount);
            const date = `${insights.month}-${String(day).padStart(2, "0")}`;
            const isToday = date === today;
            return (
              <button
                key={date}
                type="button"
                disabled={amount <= 0 || !onSelectDay}
                onClick={() => onSelectDay?.(date)}
                title={
                  amount > 0
                    ? `${date}: ${format(amount)} en gastos`
                    : `${date}: sin gastos`
                }
                className="flex size-9 items-center justify-center rounded-md border text-xs tabular-nums transition-colors disabled:cursor-default"
                style={{
                  borderColor: isToday ? "var(--ring)" : "var(--border)",
                  backgroundColor:
                    level === 0
                      ? "var(--muted)"
                      : `color-mix(in oklab, var(--primary) ${Math.round(HEAT_LEVELS[level] * 100)}%, var(--card))`,
                  color:
                    level >= 5
                      ? "var(--primary-foreground)"
                      : "var(--foreground)",
                }}
              >
                {day}
              </button>
            );
          })}
        </div>
        <div className="text-muted-foreground mt-3 flex items-center justify-between text-[10px]">
          <span>Menos gastos</span>
          <div className="flex items-center gap-1">
            {HEAT_LEVELS.map((alpha, i) => (
              <span
                key={i}
                className="size-3 rounded-sm border"
                style={{
                  borderColor: "var(--border)",
                  backgroundColor:
                    i === 0
                      ? "var(--muted)"
                      : `color-mix(in oklab, var(--primary) ${Math.round(alpha * 100)}%, var(--card))`,
                }}
              />
            ))}
          </div>
          <span>Más gastos</span>
        </div>
      </div>

      <div className="space-y-4 border-t pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-muted-foreground text-xs">Gasto del mes</p>
            <p className="text-xl font-semibold tabular-nums">
              {format(insights.totalSpendMinor)}
            </p>
          </div>
          {insights.deltaPct !== null ? (
            <Badge
              variant={insights.deltaPct > 0 ? "destructive" : "secondary"}
            >
              {insights.deltaPct > 0 ? "▲" : "▼"}{" "}
              {Math.abs(insights.deltaPct).toFixed(1)}% vs mes anterior
            </Badge>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="text-muted-foreground">Al ritmo actual</span>
            <span className="tabular-nums">
              Día {insights.daysElapsed} de {insights.daysInMonth} ·{" "}
              {insights.pctElapsed.toFixed(0)}%
            </span>
          </div>
          <div className="bg-muted h-2 overflow-hidden rounded-full">
            <div
              className="h-full rounded-full"
              style={{
                width: `${Math.min(insights.pctElapsed, 100)}%`,
                backgroundColor: "var(--primary)",
              }}
            />
          </div>
          <p className="text-muted-foreground text-xs">
            Proyectado:{" "}
            <span className="text-foreground font-medium tabular-nums">
              {format(insights.projectedMinor)}
            </span>
            {insights.projDeltaPct !== null ? (
              <>
                {" "}
                · {insights.projDeltaPct > 0 ? "▲" : "▼"}{" "}
                {Math.abs(insights.projDeltaPct).toFixed(1)}% vs mes pasado
              </>
            ) : null}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
          {[
            {
              label: "Hoy / promedio",
              value: format(insights.todaySpendMinor),
              sub: `Promedio ${format(insights.avgDailyMinor)}/día`,
            },
            {
              label: "Día peak",
              value: insights.bestDay ? format(insights.bestAmountMinor) : "—",
              sub: insights.bestDay ? `Día ${insights.bestDay}` : "",
            },
            {
              label: "Racha sin gastos",
              value: String(insights.streak),
              sub: "días",
            },
            {
              label: "Semana",
              value: format(insights.weekAvgMinor),
              sub: "/día (lun–vie)",
            },
            {
              label: "Finde",
              value: format(insights.weekendAvgMinor),
              sub: "/día (sáb–dom)",
            },
            {
              label: "Días c/gasto",
              value: `${insights.daysWithExpense} de ${insights.daysInMonth}`,
              sub: "",
            },
          ].map((m) => (
            <div key={m.label} className="bg-muted/50 rounded-lg p-2">
              <p className="text-muted-foreground">{m.label}</p>
              <p className="text-sm font-semibold tabular-nums">{m.value}</p>
              {m.sub ? <p className="text-muted-foreground">{m.sub}</p> : null}
            </div>
          ))}
        </div>

        <div className="space-y-1.5">
          <p className="text-muted-foreground text-xs font-medium">
            Patrón semanal (promedio por gasto)
          </p>
          {insights.weekdayAvgs.map((w) => (
            <div key={w.name} className="flex items-center gap-2 text-xs">
              <span className="text-muted-foreground w-7">{w.name}</span>
              <div className="bg-muted h-2 flex-1 overflow-hidden rounded-full">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${(w.amountMinor / maxWeekday) * 100}%`,
                    backgroundColor: "var(--primary)",
                  }}
                />
              </div>
              <span className="w-20 text-right tabular-nums">
                {w.amountMinor > 0 ? format(w.amountMinor) : "—"}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
