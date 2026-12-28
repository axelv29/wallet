"use client";

import { Badge } from "@/components/ui/badge";
import type { CalendarInsights } from "@/lib/local/dashboard";

export function CalendarInsights({
  insights,
  format,
}: {
  insights: CalendarInsights;
  format: (minor: number) => string;
}) {
  return (
    <div className="min-w-0 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-muted-foreground text-xs font-medium">
            Gasto del mes
          </p>
          <p className="text-2xl leading-tight font-semibold tabular-nums">
            {format(insights.totalSpendMinor)}
          </p>
        </div>
        {insights.deltaPct !== null ? (
          <Badge variant="secondary">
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

      <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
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
          <div key={m.label} className="bg-muted/50 rounded-lg px-2.5 py-2">
            <p className="text-muted-foreground text-xs">{m.label}</p>
            <p className="text-sm font-semibold tabular-nums">{m.value}</p>
            {m.sub ? (
              <p className="text-muted-foreground text-xs">{m.sub}</p>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
