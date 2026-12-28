"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  buildMonthGrid,
  formatIsoLong,
  formatIsoShort,
  formatMonthLabel,
  parseIsoDate,
  shiftCalendarMonth,
  shiftIsoDays,
  shiftIsoMonths,
  todayIsoDate,
} from "@/lib/domain/calendar";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["lu", "ma", "mi", "ju", "vi", "sá", "do"];

function startOfWeekOffset(iso: string): number {
  const parts = parseIsoDate(iso);
  if (!parts) return 0;
  return (
    (new Date(Date.UTC(parts.year, parts.month - 1, parts.day)).getUTCDay() +
      6) %
    7
  );
}

export interface DatePickerProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  clearable?: boolean;
  disabled?: boolean;
  className?: string;
}

export function DatePicker({
  id,
  value,
  onChange,
  placeholder = "Elegí una fecha",
  clearable = false,
  disabled = false,
  className,
}: DatePickerProps) {
  const today = todayIsoDate();
  const initialParts = parseIsoDate(value) ?? parseIsoDate(today);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState({
    year: initialParts?.year ?? 2026,
    month: initialParts?.month ?? 1,
  });
  const [focusIso, setFocusIso] = useState(value || today);
  const dayRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (next) {
      const base = value || todayIsoDate();
      const parts = parseIsoDate(base) ?? parseIsoDate(todayIsoDate());
      setFocusIso(base);
      if (parts) setView({ year: parts.year, month: parts.month });
    }
  }

  function selectIso(iso: string) {
    onChange(iso);
    setOpen(false);
  }

  function focusDay(iso: string) {
    const parts = parseIsoDate(iso);
    if (parts) setView({ year: parts.year, month: parts.month });
    setFocusIso(iso);
    requestAnimationFrame(() => dayRefs.current[iso]?.focus());
  }

  function changeMonth(delta: number) {
    const anchor = focusIso || value || todayIsoDate();
    const next = shiftIsoMonths(anchor, delta);
    const parts = parseIsoDate(next);
    if (!parts) return;
    setView(shiftCalendarMonth(view.year, view.month, delta));
    setFocusIso(next);
  }

  function handleGridKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const current = focusIso || value || todayIsoDate();
    let next: string | null = null;

    switch (event.key) {
      case "ArrowLeft":
        next = shiftIsoDays(current, -1);
        break;
      case "ArrowRight":
        next = shiftIsoDays(current, 1);
        break;
      case "ArrowUp":
        next = shiftIsoDays(current, -7);
        break;
      case "ArrowDown":
        next = shiftIsoDays(current, 7);
        break;
      case "Home":
        next = shiftIsoDays(current, -startOfWeekOffset(current));
        break;
      case "End":
        next = shiftIsoDays(current, 6 - startOfWeekOffset(current));
        break;
      case "PageUp": {
        event.preventDefault();
        changeMonth(-1);
        return;
      }
      case "PageDown": {
        event.preventDefault();
        changeMonth(1);
        return;
      }
      default:
        return;
    }

    event.preventDefault();
    if (next) focusDay(next);
  }

  const days = buildMonthGrid(view.year, view.month);
  const todayValue = todayIsoDate();

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-haspopup="dialog"
          disabled={disabled}
          className={cn(
            "focus-visible:border-muted-foreground/50 focus-visible:ring-muted-foreground/15 h-8 w-full justify-between gap-2 px-2.5 font-normal focus-visible:ring-2",
            className
          )}
        >
          <span className="flex min-w-0 items-center gap-2">
            <CalendarDays className="text-muted-foreground size-3.5" />
            <span
              className={cn(
                "truncate text-sm",
                !value && "text-muted-foreground"
              )}
            >
              {value ? formatIsoShort(value) : placeholder}
            </span>
          </span>
          <ChevronDown className="text-muted-foreground size-3.5" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={6}
        className="w-72 p-0"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          requestAnimationFrame(() => dayRefs.current[focusIso]?.focus());
        }}
      >
        <div className="flex items-center justify-between px-2 pt-2 pb-1">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Mes anterior"
            onClick={() => changeMonth(-1)}
          >
            <ChevronLeft className="size-4" />
          </Button>
          <span
            className="text-sm font-semibold first-letter:uppercase"
            aria-live="polite"
          >
            {formatMonthLabel(view.year, view.month)}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Mes siguiente"
            onClick={() => changeMonth(1)}
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
        <div
          className="text-muted-foreground grid grid-cols-7 gap-1 px-3 pb-1 text-center text-xs font-medium"
          aria-hidden="true"
        >
          {WEEKDAYS.map((weekday) => (
            <span key={weekday}>{weekday}</span>
          ))}
        </div>
        <div
          role="group"
          aria-label="Días del mes"
          onKeyDown={handleGridKeyDown}
          className="grid grid-cols-7 gap-1 px-3 pb-3"
        >
          {days.map((day) => {
            const selected = day.iso === value;
            const isToday = day.iso === todayValue;
            return (
              <button
                key={day.iso}
                ref={(node) => {
                  dayRefs.current[day.iso] = node;
                }}
                type="button"
                tabIndex={day.iso === focusIso ? 0 : -1}
                aria-label={formatIsoLong(day.iso)}
                aria-pressed={selected}
                aria-current={isToday ? "date" : undefined}
                onClick={() => selectIso(day.iso)}
                onFocus={() => setFocusIso(day.iso)}
                className={cn(
                  "focus-visible:ring-muted-foreground/30 focus-visible:ring-offset-popover inline-flex size-8 items-center justify-center rounded-md text-sm tabular-nums transition-colors outline-none focus-visible:ring-2 focus-visible:ring-offset-1",
                  !day.inCurrentMonth && "text-subtle-foreground",
                  !selected &&
                    day.inCurrentMonth &&
                    "text-foreground hover:bg-muted",
                  !selected &&
                    !day.inCurrentMonth &&
                    "hover:bg-muted hover:text-foreground",
                  isToday &&
                    !selected &&
                    "text-accent-foreground ring-ring/50 font-semibold ring-1 ring-inset",
                  selected &&
                    "bg-primary text-primary-foreground hover:bg-primary/90 font-medium"
                )}
              >
                {day.day}
              </button>
            );
          })}
        </div>
        <div className="border-border/60 flex items-center justify-end gap-1 border-t p-2">
          {clearable && value ? (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              className="text-muted-foreground"
              onClick={() => selectIso("")}
            >
              Limpiar
            </Button>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            size="xs"
            className="text-accent-foreground hover:bg-accent hover:text-accent-foreground"
            onClick={() => selectIso(todayIsoDate())}
          >
            Hoy
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
