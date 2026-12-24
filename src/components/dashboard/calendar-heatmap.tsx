"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "cn";
import type { CalendarInsights } from "@/lib/local/dashboard";
import { HEAT_BUCKETS, heatBackground, heatBucket } from "@/lib/ui/heatmap";

const WEEKDAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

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
  const maxDailyMinor = Math.max(
    0,
    ...Object.values(insights.dailyExpenseMinor)
  );
  const maxWeekday = Math.max(
    ...insights.weekdayAvgs.map((w) => w.amountMinor),
    1
  );

  return (
    <div className="grid gap-5 md:grid-cols-[minmax(0,280px)_minmax(0,1fr)] md:gap-6 2xl:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
      <div className="min-w-0">
        <div className="text-muted-foreground grid grid-cols-7 gap-1.5 text-center text-[11px] font-medium">
          {WEEKDAYS.map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>
        <div className="mt-1.5 grid grid-cols-7 gap-1.5">
          {cells.map((day, i) => {
            if (day === null) {
              return (
                <div
                  key={`empty-${i}`}
                  aria-hidden="true"
                  className="aspect-square"
                />
              );
            }
            const amount = insights.dailyExpenseMinor[day] ?? 0;
            const bucket = heatBucket(amount, maxDailyMinor);
            const date = `${insights.month}-${String(day).padStart(2, "0")}`;
            const isToday = date === today;
            const interactive = amount > 0 && Boolean(onSelectDay);
            const detail =
              amount > 0
                ? `${date}: ${format(amount)} en gastos`
                : `${date}: sin gastos`;

            return (
              <button
                key={date}
                type="button"
                disabled={!interactive}
                onClick={() => onSelectDay?.(date)}
                title={detail}
                aria-label={interactive ? `${detail}. Ver movimientos` : detail}
                aria-current={isToday ? "date" : undefined}
                className={cn(
                  "focus-visible:ring-ring relative flex aspect-square w-full min-w-0 items-center justify-center rounded-md text-[11px] tabular-nums transition-[box-shadow,filter] duration-100 focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:outline-none",
                  amount > 0
                    ? "text-foreground font-medium"
                    : "text-muted-foreground",
                  interactive
                    ? "cursor-pointer hover:z-10 hover:brightness-95"
                    : "cursor-default",
                  bucket === 5 && "font-semibold",
                  isToday && "ring-ring ring-offset-card ring-2 ring-offset-2"
                )}
                style={{ backgroundColor: heatBackground(bucket) }}
              >
                {day}
              </button>
            );
          })}
        </div>
        <div className="text-muted-foreground mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px]">
          <span>Menos gastos</span>
          <span className="flex items-center gap-1" aria-hidden="true">
            {HEAT_BUCKETS.map((bucket) => (
              <span
                key={bucket}
                className="size-3.5 rounded-[4px]"
                style={{ backgroundColor: heatBackground(bucket) }}
              />
            ))}
          </span>
          <span>Más gastos</span>
          {maxDailyMinor > 0 ? (
            <span className="ml-auto tabular-nums">
              Máx. {format(maxDailyMinor)}/día
            </span>
          ) : null}
        </div>
      </div>

      <div className="min-w-0 space-y-4 border-t pt-4 md:border-t-0 md:border-l md:pt-0 md:pl-6">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-muted-foreground text-[10px] font-medium tracking-[0.08em] uppercase">
              Gasto del mes
            </p>
            <p className="font-heading text-2xl leading-tight font-semibold tabular-nums">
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
          <div className="flex justify-between gap-2 text-xs">
            <span className="text-muted-foreground">Al ritmo actual</span>
            <span className="text-right tabular-nums">
              Día {insights.daysElapsed} de {insights.daysInMonth} ·{" "}
              {insights.pctElapsed.toFixed(0)}%
            </span>
          </div>
          <div className="bg-muted h-2 overflow-hidden rounded-full">
            <div
              className="h-full rounded-full"
              style={{
                width: `${Math.min(insights.pctElapsed, 100)}%`,
                backgroundColor: "var(--chart-1)",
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

        <div className="grid grid-cols-2 gap-2 text-xs lg:grid-cols-3 xl:grid-cols-2 2xl:grid-cols-3">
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
            <div key={m.label} className="bg-muted/50 rounded-md px-2.5 py-2">
              <p className="text-muted-foreground text-[11px]">{m.label}</p>
              <p className="text-[13px] font-semibold tabular-nums">
                {m.value}
              </p>
              {m.sub ? (
                <p className="text-muted-foreground text-[10px]">{m.sub}</p>
              ) : null}
            </div>
          ))}
        </div>

        <div className="space-y-1.5">
          <p className="text-muted-foreground text-[10px] font-medium tracking-[0.08em] uppercase">
            Patrón semanal (promedio por gasto)
          </p>
          {insights.weekdayAvgs.map((w) => (
            <div key={w.name} className="flex items-center gap-2 text-xs">
              <span className="text-muted-foreground w-7 shrink-0">
                {w.name}
              </span>
              <div className="bg-muted h-2 min-w-0 flex-1 overflow-hidden rounded-full">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${(w.amountMinor / maxWeekday) * 100}%`,
                    backgroundColor: "var(--primary)",
                  }}
                />
              </div>
              <span className="w-20 shrink-0 text-right tabular-nums">
                {w.amountMinor > 0 ? format(w.amountMinor) : "—"}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
