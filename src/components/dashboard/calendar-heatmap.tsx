"use client";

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

  return (
    <div className="min-w-0">
      <div className="text-muted-foreground grid grid-cols-7 gap-1.5 text-center text-xs font-medium">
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
                "focus-visible:ring-ring relative flex aspect-square w-full min-w-0 items-center justify-center rounded-md text-xs tabular-nums transition-[box-shadow,filter] duration-100 focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:outline-none",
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
      <div className="text-muted-foreground mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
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
  );
}
