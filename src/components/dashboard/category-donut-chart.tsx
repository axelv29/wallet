"use client";

import { Cell, Pie, PieChart } from "recharts";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import type { CategoryChartSlice } from "@/lib/ui/dashboard-charts";

const chartConfig = {
  amountMinor: { label: "Monto" },
} satisfies ChartConfig;

export function CategoryDonutChart({
  slices,
  totalMinor,
  totalLabel,
  format,
}: {
  slices: CategoryChartSlice[];
  totalMinor: number;
  totalLabel: string;
  format: (minor: number) => string;
}) {
  return (
    <div className="relative mx-auto h-52 w-52 max-w-full">
      {slices.length > 0 ? (
        <ChartContainer
          config={chartConfig}
          aria-label="Distribución por categoría"
          className="aspect-square h-full w-full"
        >
          <PieChart>
            <ChartTooltip
              cursor={false}
              content={
                <ChartTooltipContent
                  hideLabel
                  hideIndicator
                  className="min-w-48"
                  formatter={(_, __, item) => {
                    const datum = item.payload as CategoryChartSlice;
                    return (
                      <div className="flex w-full items-center justify-between gap-4">
                        <span className="text-muted-foreground flex items-center gap-1.5">
                          <span
                            className="size-2 shrink-0 rounded-full"
                            style={{ backgroundColor: datum.color }}
                          />
                          <span>
                            {datum.name}
                            {datum.categoryCount > 1
                              ? ` (${datum.categoryCount})`
                              : ""}
                          </span>
                        </span>
                        <span className="text-foreground font-medium whitespace-nowrap tabular-nums">
                          {format(datum.amountMinor)} · {datum.pct.toFixed(1)}%
                        </span>
                      </div>
                    );
                  }}
                />
              }
            />
            <Pie
              data={slices}
              dataKey="amountMinor"
              nameKey="name"
              innerRadius={58}
              outerRadius={84}
              paddingAngle={2}
              strokeWidth={0}
            >
              {slices.map((slice) => (
                <Cell key={slice.chartKey} fill={slice.color} />
              ))}
            </Pie>
          </PieChart>
        </ChartContainer>
      ) : (
        <div className="flex h-full w-full items-center justify-center">
          <div className="border-muted size-44 rounded-full border-[18px]" />
        </div>
      )}
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-muted-foreground text-xs">{totalLabel}</span>
        <span className="text-lg font-semibold tabular-nums">
          {format(totalMinor)}
        </span>
      </div>
    </div>
  );
}
