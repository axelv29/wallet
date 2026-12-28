"use client";

import { Fragment } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";

import {
  LedgerChildRow,
  LedgerTransactionRow,
} from "./transactions-ledger-rows";
import type { TransactionRowHandlers } from "./transaction-row-menu";
import { Badge } from "@/components/ui/badge";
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
import type { ClosingSummaryRow } from "@/lib/local/closing-rows";
import { getTransactionPeriod } from "@/lib/local/credit-card";
import type {
  TransactionGroupMode,
  TransactionPeriodGroup,
  TransactionSortColumn,
  TransactionViewSort,
} from "@/lib/local/transaction-filters";
import type { Currency } from "@/lib/domain/schemas";
import type {
  LocalAccount,
  LocalTag,
  LocalTransaction,
} from "@/lib/local/types";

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
  accounts: LocalAccount[];
  tags: LocalTag[];
  accountsById: Map<string, LocalAccount>;
  formatTxAmount: (tx: LocalTransaction) => string;
  formatNet: (minor: number) => string;
  netMinor: number;
  handlers: TransactionRowHandlers;
  payeeSuggestions: string[];
  categorySuggestions: string[];
  showClosingRows?: boolean;
  showClosingPeriod?: boolean;
  closingRows?: Record<string, ClosingSummaryRow[]>;
  formatClosingAmount?: (minor: number, currency: Currency) => string;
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
        {active ? (
          sort.direction === "asc" ? (
            <ArrowUp className="size-3" aria-label="Orden ascendente" />
          ) : (
            <ArrowDown className="size-3" aria-label="Orden descendente" />
          )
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
  accounts,
  tags,
  accountsById,
  formatTxAmount,
  formatNet,
  netMinor,
  handlers,
  payeeSuggestions,
  categorySuggestions,
  showClosingRows = true,
  showClosingPeriod = false,
  closingRows = {},
  formatClosingAmount,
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
    accounts,
    tags,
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
          showClosingPeriod={showClosingPeriod}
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

  function renderClosingRows(period: string) {
    if (!showClosingRows) return null;
    const rows = closingRows[period] ?? [];
    return rows.map((row) => (
      <TableRow
        key={`closing-${period}-${row.accountId}`}
        className="bg-muted/20 hover:bg-muted/20"
      >
        <TableCell />
        <TableCell colSpan={Math.max(1, visibleColumnCount - 1)}>
          <div className="text-muted-foreground flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="flex flex-wrap items-center gap-2">
              <Badge
                variant={row.status === "overdue" ? "destructive" : "outline"}
                className="px-1.5"
              >
                Cierre {row.accountName} · {row.statusLabel}
              </Badge>
              <span>{row.detail}</span>
            </span>
            <span className="text-foreground font-medium tabular-nums">
              {formatClosingAmount
                ? formatClosingAmount(row.totalMinor, row.currency)
                : row.totalMinor}
            </span>
          </div>
        </TableCell>
      </TableRow>
    ));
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
            <span className="text-sm font-semibold">{group.label}</span>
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
                {renderClosingRows(group.period)}
              </Fragment>
            ))
          : rows.map(renderRow)}
      </TableBody>
      <TableFooter className="bg-card sticky bottom-0 z-10">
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
