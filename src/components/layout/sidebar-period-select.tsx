"use client";

import { useState } from "react";
import { CalendarDays, CalendarRange, ChevronDown } from "lucide-react";

import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { Dialog } from "@/components/ui/dialog";
import {
  DialogCard,
  DialogCardBody,
  DialogCardError,
  DialogCardFooter,
  DialogCardHeader,
} from "@/components/ui/dialog-card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FormField, FormSection } from "@/components/ui/form-layout";
import { useShell } from "@/components/layout/shell-provider";
import { monthRange } from "@/lib/domain/dates";
import { getPeriodRange } from "@/lib/local/dashboard";
import { todayIso } from "@/lib/local/credit-card";
import {
  SHELL_PERIOD_OPTIONS,
  describePeriod,
  periodFromPreset,
  presetOfPeriod,
  type ShellPeriodPreset,
} from "@/lib/shell/period";

export function SidebarPeriodSelect() {
  const { period, setPeriod } = useShell();
  const [customOpen, setCustomOpen] = useState(false);
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [error, setError] = useState<string | null>(null);

  const today = todayIso();
  const todayMonth = today.slice(0, 7);
  const activePreset = presetOfPeriod(period, todayMonth);
  const label = describePeriod(period, today);

  function openCustomRange() {
    const range = getPeriodRange(period, today);
    if (range.from && range.to) {
      setCustomFrom(range.from);
      setCustomTo(range.to);
    } else {
      const month = monthRange(todayMonth);
      setCustomFrom(month.start);
      setCustomTo(month.end);
    }
    setError(null);
    setCustomOpen(true);
  }

  function choosePreset(value: string) {
    setPeriod(
      periodFromPreset(
        value as Exclude<ShellPeriodPreset, "custom">,
        todayMonth
      )
    );
  }

  function applyCustomRange() {
    if (!customFrom || !customTo) {
      setError("Elegí fecha desde y hasta.");
      return;
    }
    if (customFrom > customTo) {
      setError("La fecha desde no puede ser posterior a la fecha hasta.");
      return;
    }
    setPeriod({ type: "range", from: customFrom, to: customTo });
    setCustomOpen(false);
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground -mx-4 mt-1 h-7 w-[calc(100%+2rem)] justify-between gap-2 rounded-none px-4 text-xs font-normal"
          >
            <span className="flex min-w-0 items-center gap-1.5">
              <CalendarDays className="size-3.5 shrink-0" />
              <span className="truncate text-xs">{label}</span>
            </span>
            <ChevronDown className="size-3.5 shrink-0 opacity-60" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-56">
          <DropdownMenuRadioGroup
            value={activePreset ?? undefined}
            onValueChange={choosePreset}
          >
            {SHELL_PERIOD_OPTIONS.map((option) => (
              <DropdownMenuRadioItem key={option.value} value={option.value}>
                {option.label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={openCustomRange}>
            <CalendarRange className="size-4" />
            Fecha personalizada...
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={customOpen} onOpenChange={setCustomOpen}>
        <DialogCard className="sm:max-w-md">
          <DialogCardHeader
            title="Fecha personalizada"
            description="Elegí un rango de fechas para el dashboard y los movimientos."
          />
          {error ? <DialogCardError>{error}</DialogCardError> : null}
          <DialogCardBody>
            <FormSection title="Rango de fechas">
              <div className="grid grid-cols-2 gap-3">
                <FormField label="Desde" htmlFor="shell-period-from">
                  <DatePicker
                    id="shell-period-from"
                    value={customFrom}
                    onChange={setCustomFrom}
                  />
                </FormField>
                <FormField label="Hasta" htmlFor="shell-period-to">
                  <DatePicker
                    id="shell-period-to"
                    value={customTo}
                    onChange={setCustomTo}
                  />
                </FormField>
              </div>
            </FormSection>
          </DialogCardBody>
          <DialogCardFooter>
            <Button variant="outline" onClick={() => setCustomOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={applyCustomRange}>Aplicar</Button>
          </DialogCardFooter>
        </DialogCard>
      </Dialog>
    </>
  );
}
