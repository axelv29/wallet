"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDownRightIcon,
  ArrowUpRightIcon,
  CalendarDaysIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  EyeIcon,
  EyeOffIcon,
  PiggyBankIcon,
  PlusIcon,
  ReceiptTextIcon,
  WalletIcon,
} from "lucide-react";

import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { MetricCard } from "@/components/stats/metric-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  computeWalletBalances,
  formatAmount,
  getAccountCurrency,
} from "@/lib/local/adapters";
import { addMonths, currentMonth, todayIso } from "@/lib/local/credit-card";
import {
  computeDashboard,
  type DashboardPeriodType,
} from "@/lib/local/dashboard";
import { useWallet } from "@/lib/local/wallet-provider";

import { CalendarHeatmap } from "./calendar-heatmap";
import { DashboardDonut, SavingsRing, getCategoryColor } from "./donut-chart";
import { DashboardLineChart } from "./line-chart";

interface SectionFlags {
  resumen: boolean;
  categorias: boolean;
  actividad: boolean;
  calendario: boolean;
  cuentas: boolean;
}

const DEFAULT_SECTIONS: SectionFlags = {
  resumen: true,
  categorias: true,
  actividad: true,
  calendario: true,
  cuentas: true,
};

const SECTION_LABELS: Record<keyof SectionFlags, string> = {
  resumen: "Evolución y ahorro",
  categorias: "Distribución por categoría",
  actividad: "Actividad reciente y mayores movimientos",
  calendario: "Calendario e insights diarios",
  cuentas: "Tarjetas de cuentas",
};

function deltaText(
  current: number,
  previous: number,
  label: string
): string | undefined {
  if (!previous || previous === 0) return undefined;
  const change = ((current - previous) / Math.abs(previous)) * 100;
  const sign = change >= 0 ? "+" : "";
  return `${sign}${change.toFixed(0)}% vs ${label}`;
}

export function DashboardView() {
  const { data, ready } = useWallet();
  const router = useRouter();
  const today = todayIso();
  const thisMonth = currentMonth();

  const [periodType, setPeriodType] = useState<DashboardPeriodType>("month");
  const [month, setMonth] = useState(thisMonth);
  const [selectedAccounts, setSelectedAccounts] = useState<string[]>([]);
  const [chartMonth, setChartMonth] = useState(thisMonth);
  const [calendarMonth, setCalendarMonth] = useState(thisMonth);
  const [categoryMode, setCategoryMode] = useState<"expense" | "income">(
    "expense"
  );
  const [hiddenExpense, setHiddenExpense] = useState<string[]>([]);
  const [hiddenIncome, setHiddenIncome] = useState<string[]>([]);
  const [topMode, setTopMode] = useState<"expense" | "income">("expense");
  const [sections, setSections] = useState<SectionFlags>(DEFAULT_SECTIONS);

  const accountIds = selectedAccounts.length ? selectedAccounts : null;

  const balances = useMemo(() => computeWalletBalances(data), [data]);
  const dashboard = useMemo(
    () =>
      computeDashboard(data, {
        period: { type: periodType, month },
        accountIds,
        chartMonth,
        calendarMonth,
        today,
      }),
    [data, periodType, month, accountIds, chartMonth, calendarMonth, today]
  );

  const format = (minor: number) => formatAmount(minor, data.settings);
  const formatNative = (txAccountId: string, minor: number) =>
    formatAmount(minor, data.settings, getAccountCurrency(data, txAccountId));
  const fmtDate = (date: string) =>
    new Date(`${date}T00:00:00`).toLocaleDateString("es-UY", {
      day: "2-digit",
      month: "short",
    });

  const hiddenSet = new Set(
    categoryMode === "expense" ? hiddenExpense : hiddenIncome
  );
  const toggleCategory = (name: string) => {
    const setter =
      categoryMode === "expense" ? setHiddenExpense : setHiddenIncome;
    setter((current) =>
      current.includes(name)
        ? current.filter((n) => n !== name)
        : [...current, name]
    );
  };

  const categories = useMemo(() => {
    const hidden = new Set(
      categoryMode === "expense" ? hiddenExpense : hiddenIncome
    );
    return dashboard.categories
      .filter((c) => !hidden.has(c.name))
      .sort((a, b) => b.amountMinor - a.amountMinor);
  }, [dashboard.categories, categoryMode, hiddenExpense, hiddenIncome]);

  const goTransactions = (params: Record<string, string>) => {
    const qs = new URLSearchParams(params).toString();
    router.push(qs ? `/transactions?${qs}` : "/transactions");
  };

  if (!ready) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-9 w-48" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  const activePeriodLabel =
    periodType === "month" ? dashboard.period.label : dashboard.period.label;
  const recent = dashboard.recent;
  const topList =
    topMode === "expense" ? dashboard.topExpenses : dashboard.topIncomes;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Este mes"
        description={`Resumen de ${activePeriodLabel} en ${data.settings.currency}. Datos guardados localmente en este dispositivo.`}
        actions={
          <>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  <EyeIcon data-icon="inline-start" />
                  Secciones
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64">
                <DropdownMenuLabel>Secciones visibles</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {(Object.keys(SECTION_LABELS) as (keyof SectionFlags)[]).map(
                  (key) => (
                    <DropdownMenuCheckboxItem
                      key={key}
                      checked={sections[key]}
                      onCheckedChange={(checked) =>
                        setSections((s) => ({ ...s, [key]: Boolean(checked) }))
                      }
                    >
                      {SECTION_LABELS[key]}
                    </DropdownMenuCheckboxItem>
                  )
                )}
              </DropdownMenuContent>
            </DropdownMenu>
            <Button size="sm" onClick={() => router.push("/transactions")}>
              <PlusIcon data-icon="inline-start" />
              Movimientos
            </Button>
          </>
        }
      />

      <Card>
        <CardContent className="flex flex-col gap-4 py-4">
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={periodType}
              onValueChange={(value) =>
                setPeriodType(value as DashboardPeriodType)
              }
            >
              <SelectTrigger className="w-[170px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="month">Mes</SelectItem>
                <SelectItem value="3m">Últimos 3 meses</SelectItem>
                <SelectItem value="6m">Últimos 6 meses</SelectItem>
                <SelectItem value="all">Histórico</SelectItem>
              </SelectContent>
            </Select>

            {periodType === "month" ? (
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="icon-sm"
                  aria-label="Mes anterior"
                  onClick={() => setMonth(addMonths(month, -1))}
                >
                  <ChevronLeftIcon />
                </Button>
                <Input
                  type="month"
                  value={month}
                  onChange={(e) => {
                    if (e.target.value) setMonth(e.target.value);
                  }}
                  className="w-[150px]"
                  aria-label="Mes"
                />
                <Button
                  variant="outline"
                  size="icon-sm"
                  aria-label="Mes siguiente"
                  onClick={() => setMonth(addMonths(month, 1))}
                >
                  <ChevronRightIcon />
                </Button>
              </div>
            ) : null}

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  <WalletIcon data-icon="inline-start" />
                  {selectedAccounts.length === 0
                    ? "Todas las cuentas"
                    : `${selectedAccounts.length} cuenta${selectedAccounts.length === 1 ? "" : "s"}`}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-64">
                <DropdownMenuLabel>Filtrar por cuentas</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {data.accounts.filter((a) => !a.archivedAt).length === 0 ? (
                  <DropdownMenuItem disabled>Sin cuentas</DropdownMenuItem>
                ) : (
                  data.accounts
                    .filter((a) => !a.archivedAt)
                    .map((account) => {
                      const checked = selectedAccounts.includes(account.id);
                      return (
                        <DropdownMenuCheckboxItem
                          key={account.id}
                          checked={checked}
                          onCheckedChange={(value) =>
                            setSelectedAccounts((current) =>
                              value
                                ? [...current, account.id]
                                : current.filter((id) => id !== account.id)
                            )
                          }
                        >
                          {account.name}
                        </DropdownMenuCheckboxItem>
                      );
                    })
                )}
                {selectedAccounts.length > 0 ? (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onSelect={() => setSelectedAccounts([])}>
                      Limpiar filtro de cuentas
                    </DropdownMenuItem>
                  </>
                ) : null}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Balance neto"
          value={`${dashboard.totals.netMinor >= 0 ? "+" : ""}${format(dashboard.totals.netMinor)}`}
          hint={deltaText(
            dashboard.totals.netMinor,
            dashboard.prevTotals.netMinor,
            dashboard.period.prevLabel
          )}
          icon={WalletIcon}
          tone={dashboard.totals.netMinor >= 0 ? "positive" : "negative"}
        />
        <MetricCard
          label="Ingresos"
          value={format(dashboard.totals.incomeMinor)}
          hint={deltaText(
            dashboard.totals.incomeMinor,
            dashboard.prevTotals.incomeMinor,
            dashboard.period.prevLabel
          )}
          icon={ArrowUpRightIcon}
          tone="positive"
        />
        <MetricCard
          label="Gastos"
          value={format(dashboard.totals.expenseMinor)}
          hint={deltaText(
            dashboard.totals.expenseMinor,
            dashboard.prevTotals.expenseMinor,
            dashboard.period.prevLabel
          )}
          icon={ArrowDownRightIcon}
          tone="negative"
        />
        <MetricCard
          label="Ahorro"
          value={`${dashboard.totals.netMinor >= 0 ? "+" : ""}${format(dashboard.totals.netMinor)}`}
          hint={deltaText(
            dashboard.totals.netMinor,
            dashboard.prevTotals.netMinor,
            dashboard.period.prevLabel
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

      {dashboard.totals.unconvertedCount > 0 ? (
        <p className="text-muted-foreground text-xs">
          {dashboard.totals.unconvertedCount} movimiento(s) no se pudieron
          convertir por falta de tasa de cambio en Ajustes → General.
        </p>
      ) : null}

      {sections.resumen ? (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
              <CardTitle>Evolución mensual</CardTitle>
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="icon-sm"
                  aria-label="Mes anterior del gráfico"
                  onClick={() => setChartMonth(addMonths(chartMonth, -1))}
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
                  onClick={() => setChartMonth(addMonths(chartMonth, 1))}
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
      ) : null}

      {sections.categorias ? (
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
            <CardTitle>
              {categoryMode === "expense"
                ? "Distribución de gastos"
                : "Distribución de ingresos"}
            </CardTitle>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                setCategoryMode((m) => (m === "expense" ? "income" : "expense"))
              }
            >
              {categoryMode === "expense" ? "Ver ingresos" : "Ver gastos"}
            </Button>
          </CardHeader>
          <CardContent>
            {dashboard.categories.length === 0 ? (
              <p className="text-muted-foreground text-sm">
                Sin datos en este período.
              </p>
            ) : (
              <div className="grid gap-6 lg:grid-cols-[200px_1fr]">
                <div className="flex items-center justify-center">
                  <DashboardDonut
                    slices={dashboard.categories}
                    hidden={hiddenSet}
                    format={format}
                    totalLabel={
                      categoryMode === "expense"
                        ? "Total gastos"
                        : "Total ingresos"
                    }
                  />
                </div>
                <div className="flex flex-col gap-3">
                  {categories.length === 0 ? (
                    <p className="text-muted-foreground text-sm">
                      Todas las categorías están ocultas.
                    </p>
                  ) : null}
                  {categories.map((cat) => {
                    const original = dashboard.categories.find(
                      (c) => c.name === cat.name
                    )!;
                    const colorIndex = dashboard.categories.indexOf(original);
                    return (
                      <div key={cat.name} className="flex flex-col gap-1">
                        <div className="flex items-center justify-between gap-2 text-sm">
                          <button
                            type="button"
                            onClick={() =>
                              goTransactions({
                                month:
                                  periodType === "month" ? month : thisMonth,
                                categoryName: cat.name,
                              })
                            }
                            className="flex min-w-0 flex-1 items-center gap-2 text-left hover:underline"
                            title={`Ver movimientos de ${cat.name}`}
                          >
                            <span
                              className="size-2.5 shrink-0 rounded-full"
                              style={{
                                backgroundColor: getCategoryColor(colorIndex),
                              }}
                            />
                            <span className="truncate">{cat.name}</span>
                          </button>
                          <div className="flex shrink-0 items-center gap-2">
                            <span className="text-muted-foreground text-xs tabular-nums">
                              {cat.pct.toFixed(0)}%
                            </span>
                            <span className="font-medium tabular-nums">
                              {format(cat.amountMinor)}
                            </span>
                            {cat.changePct !== null ? (
                              <Badge
                                variant={
                                  (categoryMode === "expense" &&
                                    cat.changePct > 0) ||
                                  (categoryMode === "income" &&
                                    cat.changePct < 0)
                                    ? "destructive"
                                    : "secondary"
                                }
                              >
                                {cat.changePct > 0 ? "↑" : "▼"}{" "}
                                {Math.abs(cat.changePct).toFixed(0)}%
                              </Badge>
                            ) : null}
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              aria-label={
                                hiddenSet.has(cat.name)
                                  ? `Mostrar ${cat.name}`
                                  : `Ocultar ${cat.name}`
                              }
                              onClick={() => toggleCategory(cat.name)}
                            >
                              {hiddenSet.has(cat.name) ? (
                                <EyeOffIcon />
                              ) : (
                                <EyeIcon />
                              )}
                            </Button>
                          </div>
                        </div>
                        <div className="bg-muted h-1.5 overflow-hidden rounded-full">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${cat.pctOfMax}%`,
                              backgroundColor: getCategoryColor(colorIndex),
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      ) : null}

      {sections.actividad ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Actividad reciente</CardTitle>
            </CardHeader>
            <CardContent>
              {recent.length === 0 ? (
                <EmptyState
                  icon={ReceiptTextIcon}
                  title="Sin movimientos"
                  description="Todavía no hay movimientos en este período."
                />
              ) : (
                <div className="divide-y">
                  {recent.map((tx) => (
                    <button
                      key={tx.id}
                      type="button"
                      className="hover:bg-muted/50 flex w-full items-center justify-between gap-3 rounded-md px-1 py-2 text-left"
                      onClick={() =>
                        goTransactions({
                          accountId: tx.accountId,
                          month: tx.date.slice(0, 7),
                        })
                      }
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {tx.payee || "—"}
                        </p>
                        <p className="text-muted-foreground truncate text-xs">
                          {fmtDate(tx.date)} · {tx.categoryName}
                          {tx.notes ? ` · ${tx.notes}` : ""}
                        </p>
                      </div>
                      <span
                        className={
                          tx.amountMinor < 0
                            ? "text-destructive shrink-0 text-sm font-semibold tabular-nums"
                            : "text-success shrink-0 text-sm font-semibold tabular-nums"
                        }
                      >
                        {tx.amountMinor > 0 ? "+" : "-"}
                        {formatNative(tx.accountId, Math.abs(tx.amountMinor))}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <CardTitle>
                {topMode === "expense" ? "Mayores gastos" : "Mayores ingresos"}
              </CardTitle>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setTopMode((m) => (m === "expense" ? "income" : "expense"))
                }
              >
                {topMode === "expense" ? "Ver ingresos" : "Ver gastos"}
              </Button>
            </CardHeader>
            <CardContent>
              {topList.length === 0 ? (
                <p className="text-muted-foreground text-sm">
                  Sin {topMode === "expense" ? "gastos" : "ingresos"} en este
                  período.
                </p>
              ) : (
                <div className="divide-y">
                  {topList.map((tx) => (
                    <button
                      key={tx.id}
                      type="button"
                      className="hover:bg-muted/50 flex w-full items-center justify-between gap-3 rounded-md px-1 py-2 text-left"
                      onClick={() =>
                        goTransactions({
                          accountId: tx.accountId,
                          month: tx.date.slice(0, 7),
                        })
                      }
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {tx.payee || "—"}
                        </p>
                        <p className="text-muted-foreground truncate text-xs">
                          {fmtDate(tx.date)} · {tx.categoryName}
                        </p>
                      </div>
                      <span
                        className={
                          topMode === "expense"
                            ? "text-destructive shrink-0 text-sm font-semibold tabular-nums"
                            : "text-success shrink-0 text-sm font-semibold tabular-nums"
                        }
                      >
                        {topMode === "expense" ? "-" : "+"}
                        {formatNative(tx.accountId, Math.abs(tx.amountMinor))}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      ) : null}

      {sections.calendario ? (
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
            <CardTitle>Calendario de gastos</CardTitle>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon-sm"
                aria-label="Mes anterior del calendario"
                onClick={() => setCalendarMonth(addMonths(calendarMonth, -1))}
              >
                <ChevronLeftIcon />
              </Button>
              <Input
                type="month"
                value={calendarMonth}
                onChange={(e) => {
                  if (e.target.value) setCalendarMonth(e.target.value);
                }}
                className="w-[150px]"
                aria-label="Mes del calendario"
              />
              <Button
                variant="outline"
                size="icon-sm"
                aria-label="Mes siguiente del calendario"
                onClick={() => setCalendarMonth(addMonths(calendarMonth, 1))}
              >
                <ChevronRightIcon />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <CalendarHeatmap
              insights={dashboard.calendar}
              today={today}
              format={format}
              onSelectDay={(date) =>
                goTransactions({ month: date.slice(0, 7), day: date })
              }
            />
          </CardContent>
        </Card>
      ) : null}

      {sections.cuentas ? (
        <div className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">Cuentas</h2>
          {data.accounts.filter((a) => !a.archivedAt && !a.excluded).length ===
          0 ? (
            <p className="text-muted-foreground text-sm">
              No hay cuentas configuradas.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {data.accounts
                .filter((a) => !a.archivedAt && !a.excluded)
                .map((account) => {
                  const balance = balances.accountBalances[account.id] ?? 0;
                  return (
                    <button
                      key={account.id}
                      type="button"
                      onClick={() => goTransactions({ accountId: account.id })}
                      className="text-left"
                    >
                      <Card className="hover:border-primary/50 h-full transition-colors">
                        <CardHeader>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-muted-foreground text-[10px] font-medium tracking-wide uppercase">
                              {account.type === "credit_card"
                                ? "Tarjeta de crédito"
                                : "Débito / Efectivo"}
                            </span>
                            <Badge variant="outline">{account.currency}</Badge>
                          </div>
                          <CardTitle className="text-base">
                            {account.name}
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <p className="text-muted-foreground text-xs">Saldo</p>
                          <p
                            className={
                              balance < 0
                                ? "text-destructive text-xl font-semibold tabular-nums"
                                : "text-xl font-semibold tabular-nums"
                            }
                          >
                            {formatAmount(
                              balance,
                              data.settings,
                              account.currency
                            )}
                          </p>
                        </CardContent>
                      </Card>
                    </button>
                  );
                })}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
