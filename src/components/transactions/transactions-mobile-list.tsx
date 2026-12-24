"use client";

import { TxBadges } from "./transaction-badges";
import {
  TransactionRowMenu,
  type TransactionRowHandlers,
} from "./transaction-row-menu";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import type { LocalAccount, LocalTransaction } from "@/lib/local/types";

export function TransactionsMobileList({
  rows,
  selected,
  tagColors,
  accountsById,
  formatTxAmount,
  onToggleSelected,
  handlers,
}: {
  rows: LocalTransaction[];
  selected: string[];
  tagColors: Map<string, string>;
  accountsById: Map<string, LocalAccount>;
  formatTxAmount: (tx: LocalTransaction) => string;
  onToggleSelected: (id: string) => void;
  handlers: TransactionRowHandlers;
}) {
  return (
    <div className="flex flex-col gap-2 md:hidden">
      {rows.map((tx) => {
        const account = accountsById.get(tx.accountId);
        return (
          <Card key={tx.id}>
            <CardContent className="flex items-start gap-2 py-3">
              <Checkbox
                checked={selected.includes(tx.id)}
                onCheckedChange={() => onToggleSelected(tx.id)}
                className="mt-1"
                aria-label="Seleccionar movimiento"
              />
              <button
                type="button"
                onClick={() => handlers.onEdit(tx)}
                className="flex min-w-0 flex-1 flex-col gap-1 text-left"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="truncate font-medium">
                    {tx.payee || "Sin beneficiario"}
                  </span>
                  <span
                    className={`shrink-0 font-semibold tabular-nums ${
                      tx.amountMinor >= 0 ? "text-success" : ""
                    }`}
                  >
                    {formatTxAmount(tx)}
                  </span>
                </div>
                <span className="text-muted-foreground text-xs">
                  {tx.date} · {account?.name ?? "Cuenta eliminada"} ·{" "}
                  {tx.categoryName}
                </span>
                <TxBadges tx={tx} tagColors={tagColors} />
              </button>
              <TransactionRowMenu tx={tx} handlers={handlers} />
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
