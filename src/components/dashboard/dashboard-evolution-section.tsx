"use client";

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MonthPicker } from "@/components/ui/month-picker";
import { addMonths } from "@/lib/local/credit-card";
import type { DashboardResult } from "@/lib/local/dashboard";

import { DashboardEvolutionChart } from "./dashboard-evolution-chart";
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
      <CardContent className="grid gap-0 p-0 lg:grid-cols-[minmax(0,1fr)_280px] 2xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 p-4 pt-0 md:p-5 md:pt-0">
          <DashboardEvolutionChart
            points={dashboard.monthlySeries}
            format={format}
          />
        </div>
        <div className="flex flex-col justify-center border-t p-4 pt-4 md:p-5 md:pt-4 lg:border-t-0 lg:border-l lg:pt-0">
          <p className="text-muted-foreground mb-3 text-xs font-medium">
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
