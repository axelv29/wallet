"use client";

import { Area, AreaChart, CartesianGrid, XAxis } from "recharts";

import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import type { MonthlyPoint } from "@/lib/local/dashboard";
import { formatMonthLabel } from "@/lib/ui/month-picker";

const SERIES = [
  { key: "incomeMinor", label: "Ingresos", color: "var(--chart-1)" },
  { key: "expenseMinor", label: "Gastos", color: "var(--chart-2)" },
  { key: "savingsMinor", label: "Ahorro", color: "var(--chart-4)" },
] as const;

const chartConfig = {
  incomeMinor: { label: "Ingresos", color: "var(--chart-1)" },
  expenseMinor: { label: "Gastos", color: "var(--chart-2)" },
  savingsMinor: { label: "Ahorro", color: "var(--chart-4)" },
} satisfies ChartConfig;

export function DashboardEvolutionChart({
  points,
  format,
}: {
  points: MonthlyPoint[];
  format: (minor: number) => string;
}) {
  return (
    <ChartContainer
      config={chartConfig}
      aria-label="Evolución mensual de ingresos, gastos y ahorro"
      className="aspect-auto h-[280px] w-full"
    >
      <AreaChart
        data={points}
        margin={{ top: 8, right: 4, left: 4, bottom: 0 }}
        accessibilityLayer
      >
        <defs>
          {SERIES.map((series) => (
            <linearGradient
              key={series.key}
              id={`fill-${series.key}`}
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop
                offset="5%"
                stopColor={`var(--color-${series.key})`}
                stopOpacity={0.45}
              />
              <stop
                offset="95%"
                stopColor={`var(--color-${series.key})`}
                stopOpacity={0.05}
              />
            </linearGradient>
          ))}
        </defs>
        <CartesianGrid vertical={false} stroke="var(--border)" />
        <XAxis
          dataKey="label"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          interval={0}
        />
        <ChartTooltip
          cursor={false}
          content={
            <ChartTooltipContent
              indicator="dot"
              labelFormatter={(_, payload) => {
                const point = payload?.[0]?.payload as MonthlyPoint | undefined;
                return point ? formatMonthLabel(point.month) : "";
              }}
              formatter={(value, name, item) => {
                const key = String(name ?? item?.dataKey ?? "");
                const series = chartConfig[key as keyof typeof chartConfig];
                return (
                  <div className="flex w-full items-center justify-between gap-4">
                    <span className="text-muted-foreground flex items-center gap-1.5">
                      <span
                        className="size-2 shrink-0 rounded-[2px]"
                        style={{ backgroundColor: series?.color }}
                      />
                      {series?.label ?? key}
                    </span>
                    <span className="text-foreground font-medium tabular-nums">
                      {format(Number(value))}
                    </span>
                  </div>
                );
              }}
            />
          }
        />
        {SERIES.map((series) => (
          <Area
            key={series.key}
            dataKey={series.key}
            type="monotone"
            fill={`url(#fill-${series.key})`}
            stroke={`var(--color-${series.key})`}
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4, strokeWidth: 0 }}
          />
        ))}
        <ChartLegend content={<ChartLegendContent />} />
      </AreaChart>
    </ChartContainer>
  );
}
