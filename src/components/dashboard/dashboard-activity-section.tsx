"use client";

import { ReceiptTextIcon } from "lucide-react";

import { EmptyState } from "@/components/layout/empty-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
    <div className="divide-y">
      {items.map((tx) => (
        <button
          key={tx.id}
          type="button"
          className="hover:bg-muted/50 flex w-full items-center justify-between gap-3 rounded-md px-1 py-2 text-left"
          onClick={() => onSelectTransaction(tx)}
        >
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{tx.payee || "—"}</p>
            <p className="text-muted-foreground truncate text-xs">
              {fmtDate(tx.date)} · {tx.categoryName}
              {tx.notes ? ` · ${tx.notes}` : ""}
            </p>
          </div>
          <span
            className={
              negative
                ? "text-destructive shrink-0 text-sm font-semibold tabular-nums"
                : "text-success shrink-0 text-sm font-semibold tabular-nums"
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
            <TransactionList
              items={recent}
              negative
              formatNative={formatNative}
              fmtDate={fmtDate}
              onSelectTransaction={onSelectTransaction}
            />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <CardTitle>
            {topMode === "expense" ? "Mayores gastos" : "Mayores ingresos"}
          </CardTitle>
          <Button variant="outline" size="sm" onClick={onToggleTopMode}>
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
            <TransactionList
              items={topList}
              negative={topMode === "expense"}
              formatNative={formatNative}
              fmtDate={fmtDate}
              onSelectTransaction={onSelectTransaction}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
