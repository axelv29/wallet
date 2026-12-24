"use client";

import { useState } from "react";
import { CalendarDays, CalendarRange, ChevronDown } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
            className="text-muted-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-foreground mt-1 -ml-2 h-7 max-w-[calc(100%+0.5rem)] justify-start gap-1.5 px-2 text-xs font-normal"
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
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Fecha personalizada</DialogTitle>
            <DialogDescription>
              Elegí un rango de fechas para el dashboard y los movimientos.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="shell-period-from">Desde</Label>
              <Input
                id="shell-period-from"
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="shell-period-to">Hasta</Label>
              <Input
                id="shell-period-to"
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
              />
            </div>
          </div>
          {error ? (
            <p className="text-destructive text-sm" role="alert">
              {error}
            </p>
          ) : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setCustomOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={applyCustomRange}>Aplicar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
