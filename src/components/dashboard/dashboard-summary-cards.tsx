"use client";

import {
  ArrowDownRightIcon,
  ArrowUpRightIcon,
  CalendarDaysIcon,
  MinusIcon,
  PiggyBankIcon,
  ReceiptTextIcon,
  TrendingDownIcon,
  TrendingUpIcon,
  WalletIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { computeWalletBalances } from "@/lib/local/adapters";
import { formatDeltaText, type DashboardResult } from "@/lib/local/dashboard";

type WalletBalances = ReturnType<typeof computeWalletBalances>;

function percentChange(current: number, previous: number) {
  if (!previous) return null;
  return ((current - previous) / Math.abs(previous)) * 100;
}

function DeltaBadge({ value }: { value: number | null }) {
  const Icon =
    value === null || value === 0
      ? MinusIcon
      : value > 0
        ? TrendingUpIcon
        : TrendingDownIcon;

  return (
    <Badge
      variant="outline"
      className="text-muted-foreground border-border bg-background/60 gap-1 tabular-nums shadow-none"
    >
      <Icon className="size-3" />
      {value === null ? "—" : `${value > 0 ? "+" : ""}${value.toFixed(0)}%`}
    </Badge>
  );
}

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
      description: "Ingresos menos gastos del período",
      delta: percentChange(totals.netMinor, prevTotals.netMinor),
      icon: WalletIcon,
    },
    {
      label: "Ingresos",
      value: format(totals.incomeMinor),
      hint: formatDeltaText(
        totals.incomeMinor,
        prevTotals.incomeMinor,
        period.prevLabel
      ),
      description: "Total acreditado en el período",
      delta: percentChange(totals.incomeMinor, prevTotals.incomeMinor),
      icon: ArrowUpRightIcon,
    },
    {
      label: "Gastos",
      value: format(totals.expenseMinor),
      hint: formatDeltaText(
        totals.expenseMinor,
        prevTotals.expenseMinor,
        period.prevLabel
      ),
      description: "Total debitado en el período",
      delta: percentChange(totals.expenseMinor, prevTotals.expenseMinor),
      icon: ArrowDownRightIcon,
    },
    {
      label: "Ahorro",
      value: `${totals.netMinor >= 0 ? "+" : ""}${format(totals.netMinor)}`,
      hint: formatDeltaText(
        totals.netMinor,
        prevTotals.netMinor,
        period.prevLabel
      ),
      description: "Resultado del período",
      delta: percentChange(totals.netMinor, prevTotals.netMinor),
      icon: PiggyBankIcon,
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
    <div className="flex flex-col gap-3">
      <section
        aria-label="Resumen del período"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {primary.map((item) => (
          <Card key={item.label} className="gap-3">
            <CardHeader className="gap-1.5">
              <CardDescription className="flex items-center gap-1.5 text-sm">
                <item.icon className="size-4 shrink-0" />
                {item.label}
              </CardDescription>
              <CardAction>
                <DeltaBadge value={item.delta} />
              </CardAction>
              <CardTitle className="text-2xl font-semibold tracking-tight tabular-nums @[250px]/card:text-3xl">
                {item.value}
              </CardTitle>
            </CardHeader>
            <CardFooter className="bg-muted/40 flex-col items-start gap-0.5 py-2.5 text-sm">
              <div className="flex items-center gap-1.5 font-medium">
                {item.delta === null || item.delta === 0 ? (
                  <MinusIcon className="size-3.5" />
                ) : item.delta > 0 ? (
                  <TrendingUpIcon className="size-3.5" />
                ) : (
                  <TrendingDownIcon className="size-3.5" />
                )}
                <span>{item.hint ?? "Sin comparación previa"}</span>
              </div>
              <span className="text-muted-foreground text-xs">
                {item.description}
              </span>
            </CardFooter>
          </Card>
        ))}
      </section>

      <Card className="gap-0 py-0">
        <div className="bg-border/60 grid grid-cols-2 gap-px lg:grid-cols-4">
          {secondary.map((item) => (
            <div
              key={item.label}
              className="bg-card flex items-center justify-between gap-3 px-4 py-3"
            >
              <span
                className="text-muted-foreground flex min-w-0 items-center gap-1.5 text-xs"
                title={item.hint}
              >
                <item.icon className="text-muted-foreground size-3.5 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              <span className="text-sm font-medium tabular-nums">
                {item.value}
              </span>
            </div>
          ))}
        </div>
      </Card>

      {totals.unconvertedCount > 0 ? (
        <p className="text-muted-foreground text-xs">
          {totals.unconvertedCount} movimiento(s) no se pudieron convertir por
          falta de tasa de cambio en Ajustes → General.
        </p>
      ) : null}
    </div>
  );
}
