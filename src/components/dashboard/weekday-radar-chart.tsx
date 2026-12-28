"use client";

import { PolarAngleAxis, PolarGrid, Radar, RadarChart } from "recharts";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import type { WeekdayAverage } from "@/lib/local/dashboard";

const chartConfig = {
  amountMinor: {
    label: "Promedio",
    color: "var(--chart-2)",
  },
} satisfies ChartConfig;

export function WeekdayRadarChart({
  weekdayAvgs,
  format,
}: {
  weekdayAvgs: WeekdayAverage[];
  format: (minor: number) => string;
}) {
  const hasData = weekdayAvgs.some((day) => day.amountMinor > 0);

  return (
    <div className="flex h-full min-w-0 flex-col">
      <div className="mb-2">
        <p className="text-sm font-medium">Patrón semanal</p>
        <p className="text-muted-foreground text-xs">
          Promedio de gasto por día
        </p>
      </div>
      {hasData ? (
        <ChartContainer
          config={chartConfig}
          aria-label="Patrón semanal de gastos por día"
          className="mx-auto h-[230px] w-full max-w-[280px]"
        >
          <RadarChart
            data={weekdayAvgs}
            margin={{ top: 8, right: 8, bottom: 8, left: 8 }}
          >
            <ChartTooltip
              cursor={false}
              content={
                <ChartTooltipContent
                  hideLabel
                  hideIndicator
                  formatter={(_, __, item) => {
                    const datum = item.payload as WeekdayAverage;
                    return (
                      <div className="flex w-full items-center justify-between gap-4">
                        <span className="text-muted-foreground">
                          {datum.name}
                        </span>
                        <span className="text-foreground font-medium tabular-nums">
                          {format(datum.amountMinor)}
                        </span>
                      </div>
                    );
                  }}
                />
              }
            />
            <PolarGrid stroke="var(--border)" />
            <PolarAngleAxis
              dataKey="name"
              tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
            />
            <Radar
              dataKey="amountMinor"
              stroke="var(--color-amountMinor)"
              fill="var(--color-amountMinor)"
              fillOpacity={0.25}
              strokeWidth={2}
              dot={{
                r: 2.5,
                fill: "var(--color-amountMinor)",
                strokeWidth: 0,
              }}
            />
          </RadarChart>
        </ChartContainer>
      ) : (
        <div className="text-muted-foreground flex h-[230px] items-center justify-center rounded-lg border border-dashed text-sm">
          Sin gastos este mes
        </div>
      )}
    </div>
  );
}
