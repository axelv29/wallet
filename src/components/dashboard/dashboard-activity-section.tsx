"use client";

import { ReceiptTextIcon } from "lucide-react";

import { EmptyState } from "@/components/layout/empty-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { LocalTransaction } from "@/lib/local/types";

function TransactionList({
  items,
  negative,
  formatNative,
  fmtDate,
  onSelectTransaction,
}: {
  items: LocalTransaction[];
  negative: boolean;
  formatNative: (accountId: string, minor: number) => string;
  fmtDate: (date: string) => string;
  onSelectTransaction: (tx: LocalTransaction) => void;
}) {
  return (
    <div className="divide-border divide-y">
      {items.map((tx) => (
        <button
          key={tx.id}
          type="button"
          className="hover:bg-muted/40 flex w-full items-center justify-between gap-3 rounded-md px-1.5 py-2 text-left transition-colors"
          onClick={() => onSelectTransaction(tx)}
        >
          <div className="min-w-0">
            <p className="truncate text-[13px] font-medium">
              {tx.payee || "—"}
            </p>
            <p className="text-muted-foreground truncate text-[11px]">
              {fmtDate(tx.date)} · {tx.categoryName}
              {tx.notes ? ` · ${tx.notes}` : ""}
            </p>
          </div>
          <span
            className={
              negative
                ? "text-destructive shrink-0 text-[13px] font-semibold tabular-nums"
                : "text-success shrink-0 text-[13px] font-semibold tabular-nums"
            }
          >
            {negative ? "-" : "+"}
            {formatNative(tx.accountId, Math.abs(tx.amountMinor))}
          </span>
        </button>
      ))}
    </div>
  );
}

export function DashboardActivitySection({
  recent,
  topExpenses,
  topIncomes,
  topMode,
  onToggleTopMode,
  onSelectTransaction,
  formatNative,
  fmtDate,
}: {
  recent: LocalTransaction[];
  topExpenses: LocalTransaction[];
  topIncomes: LocalTransaction[];
  topMode: "expense" | "income";
  onToggleTopMode: () => void;
  onSelectTransaction: (tx: LocalTransaction) => void;
  formatNative: (accountId: string, minor: number) => string;
  fmtDate: (date: string) => string;
}) {
  const topList = topMode === "expense" ? topExpenses : topIncomes;

  return (
    <Card className="h-full gap-0 py-0">
      <CardContent className="grid gap-0 p-0 md:grid-cols-2">
        <section className="min-w-0 p-4 md:p-5">
          <h2 className="font-heading mb-3 text-[15px] font-semibold">
            Actividad reciente
          </h2>
          {recent.length === 0 ? (
            <EmptyState
              icon={ReceiptTextIcon}
              title="Sin movimientos"
              description="Todavía no hay movimientos en este período."
            />
          ) : (
            <TransactionList
              items={recent}
              negative
              formatNative={formatNative}
              fmtDate={fmtDate}
              onSelectTransaction={onSelectTransaction}
            />
          )}
        </section>

        <section className="min-w-0 border-t p-4 md:border-t-0 md:border-l md:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="font-heading text-[15px] font-semibold">
              {topMode === "expense" ? "Mayores gastos" : "Mayores ingresos"}
            </h2>
            <Button variant="ghost" size="xs" onClick={onToggleTopMode}>
              {topMode === "expense" ? "Ver ingresos" : "Ver gastos"}
            </Button>
          </div>
          {topList.length === 0 ? (
            <p className="text-muted-foreground text-[13px]">
              Sin {topMode === "expense" ? "gastos" : "ingresos"} en este
              período.
            </p>
          ) : (
            <TransactionList
              items={topList}
              negative={topMode === "expense"}
              formatNative={formatNative}
              fmtDate={fmtDate}
              onSelectTransaction={onSelectTransaction}
            />
          )}
        </section>
      </CardContent>
    </Card>
  );
}
