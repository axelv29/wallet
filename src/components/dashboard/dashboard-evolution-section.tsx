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
    <div className="grid gap-4 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <CardTitle>Evolución mensual</CardTitle>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon-sm"
              aria-label="Mes anterior del gráfico"
              onClick={() => onChartMonthChange(addMonths(chartMonth, -1))}
            >
              <ChevronLeftIcon />
            </Button>
            <span className="min-w-[110px] text-center text-xs font-medium">
              {dashboard.monthlySeries[5]?.label ?? ""}
            </span>
            <Button
              variant="outline"
              size="icon-sm"
              aria-label="Mes siguiente del gráfico"
              onClick={() => onChartMonthChange(addMonths(chartMonth, 1))}
            >
              <ChevronRightIcon />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <DashboardLineChart
            points={dashboard.monthlySeries}
            format={format}
          />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Ahorro del período</CardTitle>
        </CardHeader>
        <CardContent>
          <SavingsRing
            incomeMinor={dashboard.totals.incomeMinor}
            expenseMinor={dashboard.totals.expenseMinor}
            savingsMinor={dashboard.totals.netMinor}
            savingsPct={dashboard.savingsPct}
            format={format}
          />
        </CardContent>
      </Card>
    </div>
  );
}
