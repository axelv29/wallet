"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { EyeIcon, PlusIcon } from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import {
  computeWalletBalances,
  formatAmount,
  getAccountCurrency,
} from "@/lib/local/adapters";
import { useShell } from "@/components/layout/shell-provider";
import { currentMonth, todayIso } from "@/lib/local/credit-card";
import { computeDashboard } from "@/lib/local/dashboard";
import { useWallet } from "@/lib/local/wallet-provider";

import { DashboardAccountsSection } from "./dashboard-accounts-section";
import { DashboardActivitySection } from "./dashboard-activity-section";
import { DashboardCalendarSection } from "./dashboard-calendar-section";
import { DashboardCategoriesSection } from "./dashboard-categories-section";
import { DashboardControls } from "./dashboard-controls";
import { DashboardEvolutionSection } from "./dashboard-evolution-section";
import { DashboardSummaryCards } from "./dashboard-summary-cards";
import {
  DEFAULT_SECTIONS,
  SECTION_LABELS,
  type SectionFlags,
} from "./dashboard-sections";

export function DashboardView() {
  const { data, ready } = useWallet();
  const { period, setPeriod } = useShell();
  const router = useRouter();
  const today = todayIso();
  const thisMonth = currentMonth();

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
        period,
        accountIds,
        chartMonth,
        calendarMonth,
        today,
      }),
    [data, period, accountIds, chartMonth, calendarMonth, today]
  );

  const format = (minor: number) => formatAmount(minor, data.settings);
  const formatNative = (txAccountId: string, minor: number) =>
    formatAmount(minor, data.settings, getAccountCurrency(data, txAccountId));
  const fmtDate = (date: string) =>
    new Date(`${date}T00:00:00`).toLocaleDateString("es-UY", {
      day: "2-digit",
      month: "short",
    });

  const hiddenSet = useMemo(
    () => new Set(categoryMode === "expense" ? hiddenExpense : hiddenIncome),
    [categoryMode, hiddenExpense, hiddenIncome]
  );

  function toggleCategoryHidden(name: string) {
    const setter =
      categoryMode === "expense" ? setHiddenExpense : setHiddenIncome;
    setter((current) =>
      current.includes(name)
        ? current.filter((n) => n !== name)
        : [...current, name]
    );
  }

  function toggleAccount(accountId: string, checked: boolean) {
    setSelectedAccounts((current) =>
      checked
        ? current.includes(accountId)
          ? current
          : [...current, accountId]
        : current.filter((id) => id !== accountId)
    );
  }

  function goTransactions(params: Record<string, string>) {
    const qs = new URLSearchParams(params).toString();
    router.push(qs ? `/transactions?${qs}` : "/transactions");
  }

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

  const pageTitle =
    period.type === "month" && (period.month ?? thisMonth) === thisMonth
      ? "Este mes"
      : "Dashboard";

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={pageTitle}
        description={`Resumen de ${dashboard.period.label} en ${data.settings.currency}. Datos guardados localmente en este dispositivo.`}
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

      <DashboardControls
        period={period}
        accounts={data.accounts}
        selectedAccounts={selectedAccounts}
        onPeriodChange={setPeriod}
        onToggleAccount={toggleAccount}
        onClearAccounts={() => setSelectedAccounts([])}
      />

      <DashboardSummaryCards
        dashboard={dashboard}
        balances={balances}
        format={format}
      />

      {sections.resumen ? (
        <DashboardEvolutionSection
          dashboard={dashboard}
          chartMonth={chartMonth}
          onChartMonthChange={setChartMonth}
          format={format}
        />
      ) : null}

      {sections.categorias ? (
        <DashboardCategoriesSection
          categories={dashboard.categories}
          hidden={hiddenSet}
          categoryMode={categoryMode}
          onToggleMode={() =>
            setCategoryMode((m) => (m === "expense" ? "income" : "expense"))
          }
          onToggleHidden={toggleCategoryHidden}
          onGoCategory={(name) =>
            goTransactions({
              month:
                period.type === "month"
                  ? (period.month ?? thisMonth)
                  : thisMonth,
              categoryName: name,
            })
          }
          format={format}
        />
      ) : null}

      {sections.actividad ? (
        <DashboardActivitySection
          recent={dashboard.recent}
          topExpenses={dashboard.topExpenses}
          topIncomes={dashboard.topIncomes}
          topMode={topMode}
          onToggleTopMode={() =>
            setTopMode((m) => (m === "expense" ? "income" : "expense"))
          }
          onSelectTransaction={(tx) =>
            goTransactions({
              accountId: tx.accountId,
              month: tx.date.slice(0, 7),
            })
          }
          formatNative={formatNative}
          fmtDate={fmtDate}
        />
      ) : null}

      {sections.calendario ? (
        <DashboardCalendarSection
          calendar={dashboard.calendar}
          calendarMonth={calendarMonth}
          onCalendarMonthChange={setCalendarMonth}
          today={today}
          format={format}
          onSelectDay={(date) =>
            goTransactions({ month: date.slice(0, 7), day: date })
          }
        />
      ) : null}

      {sections.cuentas ? (
        <DashboardAccountsSection
          accounts={data.accounts}
          accountBalances={balances.accountBalances}
          settings={data.settings}
          onOpenAccount={(accountId) => goTransactions({ accountId })}
        />
      ) : null}
    </div>
  );
}
