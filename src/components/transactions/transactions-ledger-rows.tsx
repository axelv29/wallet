"use client";

import { ChevronDown, ChevronRight } from "lucide-react";

import { InlineEditCell } from "./inline-edit-cell";
import { TxBadges } from "./transaction-badges";
import {
  TransactionRowMenu,
  type TransactionRowHandlers,
} from "./transaction-row-menu";
import { Checkbox } from "@/components/ui/checkbox";
import { TableCell, TableRow } from "@/components/ui/table";
import { formatMinorForInlineInput } from "@/lib/local/transaction-inline";
import type { LocalAccount, LocalTransaction } from "@/lib/local/types";

export interface LedgerRowSharedProps {
  columns: Record<string, boolean>;
  tagColors: Map<string, string>;
  formatTxAmount: (tx: LocalTransaction) => string;
  handlers: TransactionRowHandlers;
  payeeSuggestions: string[];
  categorySuggestions: string[];
}

export function LedgerTransactionRow({
  tx,
  childrenCount,
  expanded,
  selected,
  account,
  period,
  columns,
  tagColors,
  formatTxAmount,
  handlers,
  onToggleSelected,
  onToggleSplit,
  payeeSuggestions,
  categorySuggestions,
}: LedgerRowSharedProps & {
  tx: LocalTransaction;
  childrenCount: number;
  expanded: boolean;
  selected: boolean;
  account?: LocalAccount;
  period: string | null;
  onToggleSelected: () => void;
  onToggleSplit: () => void;
}) {
  return (
    <TableRow data-state={selected ? "selected" : undefined}>
      <TableCell>
        <Checkbox
          checked={selected}
          onCheckedChange={onToggleSelected}
          aria-label="Seleccionar movimiento"
        />
      </TableCell>
      {columns.showColDate !== false ? (
        <TableCell className="whitespace-nowrap tabular-nums">
          {childrenCount > 0 ? (
            <button
              type="button"
              onClick={onToggleSplit}
              className="mr-1 inline-flex align-middle"
              aria-label="Ver desglose"
            >
              {expanded ? (
                <ChevronDown className="size-3.5" />
              ) : (
                <ChevronRight className="size-3.5" />
              )}
            </button>
          ) : null}
          <InlineEditCell
            value={tx.date}
            display={tx.date}
            type="date"
            ariaLabel="Fecha"
            inputClassName="w-32"
            onSave={(value) => handlers.onInlineUpdate(tx, "date", value)}
          />
        </TableCell>
      ) : null}
      {columns.showColAccount !== false ? (
        <TableCell className="whitespace-nowrap">
          {account?.name ?? "Cuenta eliminada"}
        </TableCell>
      ) : null}
      <TableCell className="font-medium">
        <InlineEditCell
          value={tx.payee}
          display={tx.payee || "—"}
          ariaLabel="Beneficiario"
          suggestions={payeeSuggestions}
          onSave={(value) => handlers.onInlineUpdate(tx, "payee", value)}
        />
      </TableCell>
      {columns.showColCategory !== false ? (
        <TableCell className="whitespace-nowrap">
          <InlineEditCell
            value={tx.categoryName}
            display={tx.categoryName}
            ariaLabel="Categoría"
            suggestions={categorySuggestions}
            onSave={(value) =>
              handlers.onInlineUpdate(tx, "categoryName", value)
            }
          />
        </TableCell>
      ) : null}
      {columns.showColInstallment !== false ? (
        <TableCell className="text-xs whitespace-nowrap tabular-nums">
          {tx.installmentCount
            ? `${tx.installmentIndex ?? 1}/${tx.installmentCount}`
            : period
              ? `Cierre ${period}`
              : ""}
        </TableCell>
      ) : null}
      {columns.showColNotes !== false ? (
        <TableCell className="text-muted-foreground max-w-44 truncate">
          <InlineEditCell
            value={tx.notes}
            display={tx.notes || "—"}
            ariaLabel="Notas"
            className="text-muted-foreground"
            onSave={(value) => handlers.onInlineUpdate(tx, "notes", value)}
          />
        </TableCell>
      ) : null}
      {columns.showColTags !== false ? (
        <TableCell>
          <TxBadges tx={tx} tagColors={tagColors} />
        </TableCell>
      ) : null}
      {columns.showColAmount !== false ? (
        <TableCell
          className={`text-right font-medium whitespace-nowrap tabular-nums ${
            tx.amountMinor >= 0 ? "text-success" : ""
          }`}
        >
          <InlineEditCell
            value={formatMinorForInlineInput(tx.amountMinor)}
            display={formatTxAmount(tx)}
            type="number"
            inputMode="decimal"
            align="right"
            ariaLabel="Monto"
            inputClassName="ml-auto w-28"
            onSave={(value) =>
              handlers.onInlineUpdate(tx, "amountMinor", value)
            }
          />
        </TableCell>
      ) : null}
      <TableCell>
        <TransactionRowMenu tx={tx} handlers={handlers} />
      </TableCell>
    </TableRow>
  );
}

export function LedgerChildRow({
  tx,
  columns,
  tagColors,
  formatTxAmount,
  handlers,
  payeeSuggestions,
  categorySuggestions,
}: LedgerRowSharedProps & { tx: LocalTransaction }) {
  return (
    <TableRow className="bg-muted/30 text-xs">
      <TableCell />
      {columns.showColDate !== false ? (
        <TableCell className="text-muted-foreground whitespace-nowrap tabular-nums">
          <InlineEditCell
            value={tx.date}
            display={`↳ ${tx.date}`}
            type="date"
            ariaLabel="Fecha del desglose"
            inputClassName="w-32"
            onSave={(value) => handlers.onInlineUpdate(tx, "date", value)}
          />
        </TableCell>
      ) : null}
      {columns.showColAccount !== false ? <TableCell /> : null}
      <TableCell className="text-muted-foreground pl-6">
        <InlineEditCell
          value={tx.payee}
          display={tx.payee || "Desglose"}
          ariaLabel="Beneficiario del desglose"
          suggestions={payeeSuggestions}
          onSave={(value) => handlers.onInlineUpdate(tx, "payee", value)}
        />
      </TableCell>
      {columns.showColCategory !== false ? (
        <TableCell>
          <InlineEditCell
            value={tx.categoryName}
            display={tx.categoryName}
            ariaLabel="Categoría del desglose"
            suggestions={categorySuggestions}
            onSave={(value) =>
              handlers.onInlineUpdate(tx, "categoryName", value)
            }
          />
        </TableCell>
      ) : null}
      {columns.showColInstallment !== false ? <TableCell /> : null}
      {columns.showColNotes !== false ? (
        <TableCell className="text-muted-foreground max-w-44 truncate">
          <InlineEditCell
            value={tx.notes}
            display={tx.notes || "—"}
            ariaLabel="Notas del desglose"
            onSave={(value) => handlers.onInlineUpdate(tx, "notes", value)}
          />
        </TableCell>
      ) : null}
      {columns.showColTags !== false ? (
        <TableCell>
          <TxBadges tx={tx} tagColors={tagColors} />
        </TableCell>
      ) : null}
      {columns.showColAmount !== false ? (
        <TableCell className="text-right font-medium whitespace-nowrap tabular-nums">
          <InlineEditCell
            value={formatMinorForInlineInput(tx.amountMinor)}
            display={formatTxAmount(tx)}
            type="number"
            inputMode="decimal"
            align="right"
            ariaLabel="Monto del desglose"
            inputClassName="ml-auto w-28"
            onSave={(value) =>
              handlers.onInlineUpdate(tx, "amountMinor", value)
            }
          />
        </TableCell>
      ) : null}
      <TableCell>
        <TransactionRowMenu tx={tx} handlers={handlers} />
      </TableCell>
    </TableRow>
  );
}
