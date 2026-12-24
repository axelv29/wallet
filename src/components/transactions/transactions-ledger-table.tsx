"use client";

import { Fragment } from "react";
import { ArrowDownUp } from "lucide-react";

import {
  LedgerChildRow,
  LedgerTransactionRow,
} from "./transactions-ledger-rows";
import type { TransactionRowHandlers } from "./transaction-row-menu";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getTransactionPeriod } from "@/lib/local/credit-card";
import type {
  TransactionGroupMode,
  TransactionPeriodGroup,
  TransactionSortColumn,
  TransactionViewSort,
} from "@/lib/local/transaction-filters";
import type { LocalAccount, LocalTransaction } from "@/lib/local/types";

const SORT_LABELS: Record<TransactionSortColumn, string> = {
  date: "Fecha",
  amount: "Monto",
  payee: "Beneficiario",
  categoryName: "Categoría",
  account: "Cuenta",
};

export interface TransactionsLedgerTableProps {
  rows: LocalTransaction[];
  groups: TransactionPeriodGroup[];
  groupBy: TransactionGroupMode;
  childrenByParent: Record<string, LocalTransaction[]>;
  columns: Record<string, boolean>;
  sort: TransactionViewSort;
  onSort: (column: TransactionSortColumn) => void;
  selected: string[];
  expandedSplits: string[];
  allVisibleSelected: boolean;
  onToggleSelectAll: () => void;
  onToggleSelected: (id: string) => void;
  onToggleSplit: (id: string) => void;
  onToggleGroupSelect: (ids: string[]) => void;
  computeGroupNet: (rows: LocalTransaction[]) => number;
  tagColors: Map<string, string>;
  accountsById: Map<string, LocalAccount>;
  formatTxAmount: (tx: LocalTransaction) => string;
  formatNet: (minor: number) => string;
  netMinor: number;
  handlers: TransactionRowHandlers;
  payeeSuggestions: string[];
  categorySuggestions: string[];
}

function SortableHead({
  label,
  column,
  sort,
  onSort,
  visible = true,
  align = "left",
}: {
  label: string;
  column: TransactionSortColumn;
  sort: TransactionViewSort;
  onSort: (column: TransactionSortColumn) => void;
  visible?: boolean;
  align?: "left" | "right";
}) {
  if (!visible) return null;
  const active = sort.column === column;
  return (
    <TableHead className={align === "right" ? "text-right" : undefined}>
      <button
        type="button"
        onClick={() => onSort(column)}
        className="hover:text-foreground inline-flex items-center gap-1 font-medium"
      >
        {label}
        <ArrowDownUp
          className={`size-3 ${active ? "text-foreground" : "text-muted-foreground/50"}`}
        />
        {active ? (
          <span className="text-muted-foreground text-[10px]">
            {SORT_LABELS[column]} {sort.direction === "asc" ? "↑" : "↓"}
          </span>
        ) : null}
      </button>
    </TableHead>
  );
}

export function TransactionsLedgerTable({
  rows,
  groups,
  groupBy,
  childrenByParent,
  columns,
  sort,
  onSort,
  selected,
  expandedSplits,
  allVisibleSelected,
  onToggleSelectAll,
  onToggleSelected,
  onToggleSplit,
  onToggleGroupSelect,
  computeGroupNet,
  tagColors,
  accountsById,
  formatTxAmount,
  formatNet,
  netMinor,
  handlers,
  payeeSuggestions,
  categorySuggestions,
}: TransactionsLedgerTableProps) {
  const visibleColumnCount =
    1 + // checkbox
    (columns.showColDate !== false ? 1 : 0) +
    (columns.showColAccount !== false ? 1 : 0) +
    1 + // beneficiario
    (columns.showColCategory !== false ? 1 : 0) +
    (columns.showColInstallment !== false ? 1 : 0) +
    (columns.showColNotes !== false ? 1 : 0) +
    (columns.showColTags !== false ? 1 : 0) +
    (columns.showColAmount !== false ? 1 : 0) +
    1; // acciones

  const shared = {
    columns,
    tagColors,
    formatTxAmount,
    handlers,
    payeeSuggestions,
    categorySuggestions,
  };

  function renderRow(tx: LocalTransaction) {
    const children = childrenByParent[tx.id] ?? [];
    const expanded = expandedSplits.includes(tx.id);
    const account = accountsById.get(tx.accountId);
    const period = getTransactionPeriod(tx, account);
    return (
      <Fragment key={tx.id}>
        <LedgerTransactionRow
          tx={tx}
          childrenCount={children.length}
          expanded={expanded}
          selected={selected.includes(tx.id)}
          account={account}
          period={period}
          onToggleSelected={() => onToggleSelected(tx.id)}
          onToggleSplit={() => onToggleSplit(tx.id)}
          {...shared}
        />
        {expanded
          ? children.map((child) => (
              <LedgerChildRow key={child.id} tx={child} {...shared} />
            ))
          : null}
      </Fragment>
    );
  }

  function renderGroupHeader(group: TransactionPeriodGroup) {
    const ids = group.rows.map((tx) => tx.id);
    const allSelected =
      ids.length > 0 && ids.every((id) => selected.includes(id));
    return (
      <TableRow
        key={`group-${group.period}`}
        className="bg-surface-raised/60 hover:bg-surface-raised/60"
      >
        <TableCell>
          <Checkbox
            checked={allSelected}
            onCheckedChange={() => onToggleGroupSelect(ids)}
            aria-label={`Seleccionar grupo ${group.label}`}
          />
        </TableCell>
        <TableCell colSpan={Math.max(1, visibleColumnCount - 1)}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold tracking-wide uppercase">
              {group.label}
            </span>
            <span className="text-muted-foreground flex items-center gap-3 text-xs">
              <span>{group.rows.length} mov.</span>
              <span className="text-foreground font-medium tabular-nums">
                {formatNet(computeGroupNet(group.rows))}
              </span>
            </span>
          </div>
        </TableCell>
      </TableRow>
    );
  }

  return (
    <Table
      containerClassName="min-h-0 flex-1 overflow-auto"
      className="min-w-[960px]"
    >
      <TableHeader>
        <TableRow>
          <TableHead className="w-8">
            <Checkbox
              checked={allVisibleSelected}
              onCheckedChange={onToggleSelectAll}
              aria-label="Seleccionar todos"
            />
          </TableHead>
          <SortableHead
            label="Fecha"
            column="date"
            sort={sort}
            onSort={onSort}
            visible={columns.showColDate !== false}
          />
          <SortableHead
            label="Cuenta"
            column="account"
            sort={sort}
            onSort={onSort}
            visible={columns.showColAccount !== false}
          />
          <SortableHead
            label="Beneficiario"
            column="payee"
            sort={sort}
            onSort={onSort}
          />
          <SortableHead
            label="Categoría"
            column="categoryName"
            sort={sort}
            onSort={onSort}
            visible={columns.showColCategory !== false}
          />
          {columns.showColInstallment !== false ? (
            <TableHead>Cuota</TableHead>
          ) : null}
          {columns.showColNotes !== false ? <TableHead>Notas</TableHead> : null}
          {columns.showColTags !== false ? (
            <TableHead>Etiquetas</TableHead>
          ) : null}
          <SortableHead
            label="Monto"
            column="amount"
            sort={sort}
            onSort={onSort}
            align="right"
            visible={columns.showColAmount !== false}
          />
          <TableHead className="w-10" />
        </TableRow>
      </TableHeader>
      <TableBody>
        {groupBy === "period"
          ? groups.map((group) => (
              <Fragment key={group.period}>
                {renderGroupHeader(group)}
                {group.rows.map(renderRow)}
              </Fragment>
            ))
          : rows.map(renderRow)}
      </TableBody>
      <TableFooter className="bg-card/95 sticky bottom-0 z-10 backdrop-blur">
        <TableRow>
          <TableCell />
          {columns.showColDate !== false ? <TableCell /> : null}
          {columns.showColAccount !== false ? <TableCell /> : null}
          <TableCell>Total del filtro</TableCell>
          {columns.showColCategory !== false ? <TableCell /> : null}
          {columns.showColInstallment !== false ? <TableCell /> : null}
          {columns.showColNotes !== false ? <TableCell /> : null}
          {columns.showColTags !== false ? <TableCell /> : null}
          {columns.showColAmount !== false ? (
            <TableCell className="text-right tabular-nums">
              {formatNet(netMinor)}
            </TableCell>
          ) : null}
          <TableCell />
        </TableRow>
      </TableFooter>
    </Table>
  );
}
