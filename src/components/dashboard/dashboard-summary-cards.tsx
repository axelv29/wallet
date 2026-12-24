"use client";

import {
  ArrowDownRightIcon,
  ArrowUpRightIcon,
  CalendarDaysIcon,
  PiggyBankIcon,
  ReceiptTextIcon,
  WalletIcon,
} from "lucide-react";

import { computeWalletBalances } from "@/lib/local/adapters";
import { formatDeltaText, type DashboardResult } from "@/lib/local/dashboard";
import { cn } from "cn";

type WalletBalances = ReturnType<typeof computeWalletBalances>;

export function DashboardSummaryCards({
  dashboard,
  balances,
  format,
}: {
  dashboard: DashboardResult;
  balances: WalletBalances;
  format: (minor: number) => string;
}) {
  const { totals, prevTotals, period } = dashboard;

  const primary = [
    {
      label: "Balance neto",
      value: `${totals.netMinor >= 0 ? "+" : ""}${format(totals.netMinor)}`,
      hint: formatDeltaText(
        totals.netMinor,
        prevTotals.netMinor,
        period.prevLabel
      ),
      icon: WalletIcon,
      tone: totals.netMinor >= 0 ? "positive" : "negative",
    },
    {
      label: "Ingresos",
      value: format(totals.incomeMinor),
      hint: formatDeltaText(
        totals.incomeMinor,
        prevTotals.incomeMinor,
        period.prevLabel
      ),
      icon: ArrowUpRightIcon,
      tone: "positive",
    },
    {
      label: "Gastos",
      value: format(totals.expenseMinor),
      hint: formatDeltaText(
        totals.expenseMinor,
        prevTotals.expenseMinor,
        period.prevLabel
      ),
      icon: ArrowDownRightIcon,
      tone: "negative",
    },
    {
      label: "Ahorro",
      value: `${totals.netMinor >= 0 ? "+" : ""}${format(totals.netMinor)}`,
      hint: formatDeltaText(
        totals.netMinor,
        prevTotals.netMinor,
        period.prevLabel
      ),
      icon: PiggyBankIcon,
      tone: "default",
    },
  ] as const;

  const secondary = [
    {
      label: "Patrimonio",
      value: format(balances.netWorthMinor),
      hint: `Inicial ${format(balances.initialMinor)}`,
      icon: WalletIcon,
    },
    {
      label: "Cobertura proyectada",
      value: format(balances.projectedMinor),
      hint: "Líquido + tarjetas + a cobrar",
      icon: ReceiptTextIcon,
    },
    {
      label: "Por cobrar",
      value: format(balances.receivablesMinor),
      hint: "Préstamos pendientes",
      icon: PiggyBankIcon,
    },
    {
      label: "Movimientos",
      value: String(dashboard.count),
      hint: "En el período",
      icon: CalendarDaysIcon,
    },
  ] as const;

  return (
    <div className="flex flex-col gap-2">
      <section
        aria-label="Resumen del período"
        className="bg-card shadow-card overflow-hidden rounded-lg"
      >
        <div className="bg-border/60 grid grid-cols-2 gap-px xl:grid-cols-4">
          {primary.map((item) => (
            <div key={item.label} className="bg-card px-4 py-3.5">
              <div className="text-muted-foreground flex items-center gap-1.5 text-[10px] font-medium tracking-[0.08em] uppercase">
                <item.icon className="text-subtle-foreground size-3.5" />
                {item.label}
              </div>
              <div
                className={cn(
                  "font-heading mt-1 text-xl font-semibold tracking-tight tabular-nums xl:text-2xl",
                  item.tone === "positive" && "text-success",
                  item.tone === "negative" && "text-destructive"
                )}
              >
                {item.value}
              </div>
              <div className="text-subtle-foreground mt-0.5 text-[11px]">
                {item.hint}
              </div>
            </div>
          ))}
        </div>

        <div className="bg-muted/40 grid grid-cols-2 gap-x-6 gap-y-2 border-t px-4 py-2.5 lg:grid-cols-4">
          {secondary.map((item) => (
            <div
              key={item.label}
              className="flex items-center justify-between gap-3"
            >
              <span className="text-muted-foreground flex min-w-0 items-center gap-1.5 text-[11px]">
                <item.icon className="text-subtle-foreground size-3 shrink-0" />
                <span className="truncate" title={item.hint}>
                  {item.label}
                </span>
              </span>
              <span className="text-[12px] font-medium tabular-nums">
                {item.value}
              </span>
            </div>
          ))}
        </div>
      </section>

      {totals.unconvertedCount > 0 ? (
        <p className="text-muted-foreground text-xs">
          {totals.unconvertedCount} movimiento(s) no se pudieron convertir por
          falta de tasa de cambio en Ajustes → General.
        </p>
      ) : null}
    </div>
  );
}
