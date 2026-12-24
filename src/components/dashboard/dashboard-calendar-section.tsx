"use client";

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MonthPicker } from "@/components/ui/month-picker";
import { addMonths } from "@/lib/local/credit-card";
import type { CalendarInsights } from "@/lib/local/dashboard";

import { CalendarHeatmap } from "./calendar-heatmap";

export function DashboardCalendarSection({
  calendar,
  calendarMonth,
  onCalendarMonthChange,
  today,
  format,
  onSelectDay,
}: {
  calendar: CalendarInsights;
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
        <CalendarHeatmap
          insights={calendar}
          today={today}
          format={format}
          onSelectDay={onSelectDay}
        />
      </CardContent>
    </Card>
  );
}
