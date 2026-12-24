"use client";

import { useState } from "react";
import {
  CalendarDaysIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from "lucide-react";
import { cn } from "cn";

import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { currentMonth } from "@/lib/local/credit-card";
import {
  MONTH_OPTIONS,
  formatMonthLabel,
  monthValue,
  parseMonthValue,
} from "@/lib/ui/month-picker";

export function MonthPicker({
  value,
  onChange,
  id,
  className,
  size = "default",
  align = "start",
  disabled = false,
  "aria-label": ariaLabel,
}: {
  value: string;
  onChange: (month: string) => void;
  id?: string;
  className?: string;
  size?: "sm" | "default";
  align?: "start" | "center" | "end";
  disabled?: boolean;
  "aria-label"?: string;
}) {
  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(() => parseMonthValue(value).year);

  const label = formatMonthLabel(value);
  const todayMonth = currentMonth();

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen) setViewYear(parseMonthValue(value).year);
    setOpen(nextOpen);
  }

  function handleSelect(month: string) {
    onChange(month);
    setOpen(false);
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          size={size}
          disabled={disabled}
          aria-label={ariaLabel ? `${ariaLabel}: ${label}` : undefined}
          className={cn(
            "bg-card shadow-card justify-between font-normal",
            className
          )}
        >
          <span className="flex items-center gap-1.5 whitespace-nowrap tabular-nums">
            <CalendarDaysIcon className="text-muted-foreground size-3.5" />
            {label}
          </span>
          <ChevronDownIcon className="text-muted-foreground size-3.5" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align={align} sideOffset={6} className="w-72 p-2.5">
        <div className="flex items-center justify-between gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label="Año anterior"
            onClick={() => setViewYear((year) => year - 1)}
          >
            <ChevronLeftIcon />
          </Button>
          <span
            className="font-heading text-sm font-semibold tabular-nums"
            aria-live="polite"
          >
            {viewYear}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label="Año siguiente"
            onClick={() => setViewYear((year) => year + 1)}
          >
            <ChevronRightIcon />
          </Button>
        </div>

        <div className="grid grid-cols-3 gap-1">
          {MONTH_OPTIONS.map((option) => {
            const optionValue = monthValue(viewYear, Number(option.value));
            const selected = optionValue === value;
            const isCurrent = optionValue === todayMonth;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={selected}
                aria-current={isCurrent ? "date" : undefined}
                onClick={() => handleSelect(optionValue)}
                className={cn(
                  "focus-visible:ring-ring h-8 rounded-md px-2 text-xs font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:outline-none",
                  selected
                    ? "bg-primary text-primary-foreground hover:bg-primary/90"
                    : "text-foreground hover:bg-muted",
                  isCurrent && !selected && "ring-ring ring-1 ring-inset"
                )}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        <div className="border-border flex items-center justify-between border-t pt-2">
          <span className="text-muted-foreground text-[11px]">
            {value === todayMonth ? "Mes seleccionado" : "Elegí un mes"}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() => handleSelect(todayMonth)}
          >
            Mes actual
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
