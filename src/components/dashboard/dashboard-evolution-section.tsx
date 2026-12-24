"use client";

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
    <Card>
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
          <span className="text-muted-foreground min-w-[110px] text-center text-xs font-medium">
            {dashboard.monthlySeries[5]?.label ?? ""}
          </span>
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
      <CardContent className="grid gap-0 p-0 lg:grid-cols-[minmax(0,1fr)_240px]">
        <div className="p-4 md:p-5">
          <DashboardLineChart
            points={dashboard.monthlySeries}
            format={format}
          />
        </div>
        <div className="border-t p-4 md:p-5 lg:border-t-0 lg:border-l">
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
