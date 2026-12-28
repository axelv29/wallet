"use client";

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MonthPicker } from "@/components/ui/month-picker";
import { addMonths } from "@/lib/local/credit-card";
import type { CalendarInsights as CalendarInsightsData } from "@/lib/local/dashboard";

import { CalendarHeatmap } from "./calendar-heatmap";
import { CalendarInsights } from "./calendar-insights";
import { WeekdayRadarChart } from "./weekday-radar-chart";

export function DashboardCalendarSection({
  calendar,
  calendarMonth,
  onCalendarMonthChange,
  today,
  format,
  onSelectDay,
}: {
  calendar: CalendarInsightsData;
  calendarMonth: string;
  onCalendarMonthChange: (month: string) => void;
  today: string;
  format: (minor: number) => string;
  onSelectDay: (date: string) => void;
}) {
  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
        <CardTitle>Calendario de gastos</CardTitle>
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="Mes anterior del calendario"
            onClick={() => onCalendarMonthChange(addMonths(calendarMonth, -1))}
          >
            <ChevronLeftIcon />
          </Button>
          <MonthPicker
            value={calendarMonth}
            onChange={onCalendarMonthChange}
            size="sm"
            aria-label="Mes del calendario"
            className="shadow-none"
          />
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="Mes siguiente del calendario"
            onClick={() => onCalendarMonthChange(addMonths(calendarMonth, 1))}
          >
            <ChevronRightIcon />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-[minmax(0,300px)_minmax(0,260px)_minmax(0,1fr)] 2xl:grid-cols-[minmax(0,340px)_minmax(0,280px)_minmax(0,1fr)]">
          <CalendarHeatmap
            insights={calendar}
            today={today}
            format={format}
            onSelectDay={onSelectDay}
          />

          <div className="min-w-0 md:border-l md:pl-6">
            <WeekdayRadarChart
              weekdayAvgs={calendar.weekdayAvgs}
              format={format}
            />
          </div>

          <div className="min-w-0 border-t pt-5 md:col-span-2 xl:col-span-1 xl:border-t-0 xl:border-l xl:pt-0 xl:pl-6">
            <CalendarInsights insights={calendar} format={format} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
