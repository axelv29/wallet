"use client";

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MonthPicker } from "@/components/ui/month-picker";
import { addMonths } from "@/lib/local/credit-card";
import type { DashboardResult } from "@/lib/local/dashboard";

import { DashboardLineChart } from "./line-chart";
import { SavingsRing } from "./donut-chart";

export function DashboardEvolutionSection({
  dashboard,
  chartMonth,
  onChartMonthChange,
  format,
}: {
  dashboard: DashboardResult;
  chartMonth: string;
  onChartMonthChange: (month: string) => void;
  format: (minor: number) => string;
}) {
  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
        <CardTitle>Evolución mensual</CardTitle>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Mes anterior del gráfico"
            onClick={() => onChartMonthChange(addMonths(chartMonth, -1))}
          >
            <ChevronLeftIcon />
          </Button>
          <MonthPicker
            value={chartMonth}
            onChange={onChartMonthChange}
            size="sm"
            aria-label="Mes del gráfico"
            className="shadow-none"
          />
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Mes siguiente del gráfico"
            onClick={() => onChartMonthChange(addMonths(chartMonth, 1))}
          >
            <ChevronRightIcon />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="grid flex-1 gap-0 p-0 lg:grid-cols-[minmax(0,1fr)_220px] 2xl:grid-cols-[minmax(0,1fr)_240px]">
        <div className="flex min-w-0 flex-col justify-center p-4 md:p-5">
          <DashboardLineChart
            points={dashboard.monthlySeries}
            format={format}
          />
        </div>
        <div className="flex flex-col justify-center border-t p-4 md:p-5 lg:border-t-0 lg:border-l">
          <p className="text-muted-foreground mb-3 text-[10px] font-medium tracking-[0.08em] uppercase">
            Ahorro del período
          </p>
          <SavingsRing
            incomeMinor={dashboard.totals.incomeMinor}
            expenseMinor={dashboard.totals.expenseMinor}
            savingsMinor={dashboard.totals.netMinor}
            savingsPct={dashboard.savingsPct}
            format={format}
          />
        </div>
      </CardContent>
    </Card>
  );
}
