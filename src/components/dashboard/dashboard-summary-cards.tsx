"use client";

import {
  ArrowDownRightIcon,
  ArrowUpRightIcon,
  CalendarDaysIcon,
  PiggyBankIcon,
  ReceiptTextIcon,
  WalletIcon,
} from "lucide-react";

import { MetricCard } from "@/components/stats/metric-card";
import { computeWalletBalances } from "@/lib/local/adapters";
import { formatDeltaText, type DashboardResult } from "@/lib/local/dashboard";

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

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Balance neto"
          value={`${totals.netMinor >= 0 ? "+" : ""}${format(totals.netMinor)}`}
          hint={formatDeltaText(
            totals.netMinor,
            prevTotals.netMinor,
            period.prevLabel
          )}
          icon={WalletIcon}
          tone={totals.netMinor >= 0 ? "positive" : "negative"}
        />
        <MetricCard
          label="Ingresos"
          value={format(totals.incomeMinor)}
          hint={formatDeltaText(
            totals.incomeMinor,
            prevTotals.incomeMinor,
            period.prevLabel
          )}
          icon={ArrowUpRightIcon}
          tone="positive"
        />
        <MetricCard
          label="Gastos"
          value={format(totals.expenseMinor)}
          hint={formatDeltaText(
            totals.expenseMinor,
            prevTotals.expenseMinor,
            period.prevLabel
          )}
          icon={ArrowDownRightIcon}
          tone="negative"
        />
        <MetricCard
          label="Ahorro"
          value={`${totals.netMinor >= 0 ? "+" : ""}${format(totals.netMinor)}`}
          hint={formatDeltaText(
            totals.netMinor,
            prevTotals.netMinor,
            period.prevLabel
          )}
          icon={PiggyBankIcon}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Patrimonio"
          value={format(balances.netWorthMinor)}
          hint={`Inicial ${format(balances.initialMinor)}`}
          icon={WalletIcon}
        />
        <MetricCard
          label="Cobertura proyectada"
          value={format(balances.projectedMinor)}
          hint="Líquido + tarjetas + a cobrar"
          icon={ReceiptTextIcon}
        />
        <MetricCard
          label="Por cobrar"
          value={format(balances.receivablesMinor)}
          hint="Préstamos pendientes"
          icon={PiggyBankIcon}
        />
        <MetricCard
          label="Movimientos"
          value={String(dashboard.count)}
          hint="En el período"
          icon={CalendarDaysIcon}
        />
      </div>

      {totals.unconvertedCount > 0 ? (
        <p className="text-muted-foreground text-xs">
          {totals.unconvertedCount} movimiento(s) no se pudieron convertir por
          falta de tasa de cambio en Ajustes → General.
        </p>
      ) : null}
    </>
  );
}
