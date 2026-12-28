"use client";

import { TxBadges } from "./transaction-badges";
import {
  TransactionRowMenu,
  type TransactionRowHandlers,
} from "./transaction-row-menu";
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
    <div className="divide-border bg-card shadow-card flex flex-col divide-y overflow-hidden rounded-xl border lg:hidden">
      {rows.map((tx) => {
        const account = accountsById.get(tx.accountId);
        return (
          <div
            key={tx.id}
            className="hover:bg-muted/40 flex items-start gap-2 px-3 py-2.5 transition-colors"
          >
            <Checkbox
              checked={selected.includes(tx.id)}
              onCheckedChange={() => onToggleSelected(tx.id)}
              className="mt-0.5"
              aria-label="Seleccionar movimiento"
            />
            <button
              type="button"
              onClick={() => handlers.onEdit(tx)}
              className="flex min-w-0 flex-1 flex-col gap-0.5 text-left"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="truncate text-sm font-medium">
                  {tx.payee || "Sin beneficiario"}
                </span>
                <span
                  className={`shrink-0 text-sm font-medium tabular-nums ${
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
          </div>
        );
      })}
    </div>
  );
}
