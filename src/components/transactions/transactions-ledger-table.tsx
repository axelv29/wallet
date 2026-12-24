"use client";

import { Fragment } from "react";
import { ArrowDownUp, ChevronDown, ChevronRight } from "lucide-react";

import { TxBadges } from "./transaction-badges";
import {
  TransactionRowMenu,
  type TransactionRowHandlers,
} from "./transaction-row-menu";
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
  tagColors: Map<string, string>;
  accountsById: Map<string, LocalAccount>;
  formatTxAmount: (tx: LocalTransaction) => string;
  formatNet: (minor: number) => string;
  netMinor: number;
  handlers: TransactionRowHandlers;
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
  tagColors,
  accountsById,
  formatTxAmount,
  formatNet,
  netMinor,
  handlers,
}: TransactionsLedgerTableProps) {
  function renderChildRow(child: LocalTransaction) {
    return (
      <TableRow key={child.id} className="bg-muted/30 text-xs">
        <TableCell />
        {columns.showColDate !== false ? (
          <TableCell className="text-muted-foreground tabular-nums">
            ↳ {child.date}
          </TableCell>
        ) : null}
        {columns.showColAccount !== false ? <TableCell /> : null}
        <TableCell className="text-muted-foreground pl-6">
          {child.payee || "Desglose"}
        </TableCell>
        {columns.showColCategory !== false ? (
          <TableCell>{child.categoryName}</TableCell>
        ) : null}
        {columns.showColInstallment !== false ? <TableCell /> : null}
        {columns.showColNotes !== false ? (
          <TableCell className="text-muted-foreground max-w-40 truncate">
            {child.notes}
          </TableCell>
        ) : null}
        {columns.showColTags !== false ? (
          <TableCell>
            <TxBadges tx={child} tagColors={tagColors} />
          </TableCell>
        ) : null}
        {columns.showColAmount !== false ? (
          <TableCell className="text-right font-medium whitespace-nowrap tabular-nums">
            {formatTxAmount(child)}
          </TableCell>
        ) : null}
        <TableCell>
          <TransactionRowMenu tx={child} handlers={handlers} />
        </TableCell>
      </TableRow>
    );
  }

  return (
    <Table>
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
        {rows.map((tx) => {
          const children = childrenByParent[tx.id] ?? [];
          const expanded = expandedSplits.includes(tx.id);
          const account = accountsById.get(tx.accountId);
          const period = getTransactionPeriod(tx, account);
          return (
            <Fragment key={tx.id}>
              <TableRow
                data-state={selected.includes(tx.id) ? "selected" : undefined}
              >
                <TableCell>
                  <Checkbox
                    checked={selected.includes(tx.id)}
                    onCheckedChange={() => onToggleSelected(tx.id)}
                    aria-label="Seleccionar movimiento"
                  />
                </TableCell>
                {columns.showColDate !== false ? (
                  <TableCell className="whitespace-nowrap tabular-nums">
                    {children.length > 0 ? (
                      <button
                        type="button"
                        onClick={() => onToggleSplit(tx.id)}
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
                    {tx.date}
                  </TableCell>
                ) : null}
                {columns.showColAccount !== false ? (
                  <TableCell className="whitespace-nowrap">
                    {account?.name ?? "Cuenta eliminada"}
                  </TableCell>
                ) : null}
                <TableCell
                  className="cursor-pointer font-medium"
                  onClick={() => handlers.onEdit(tx)}
                >
                  {tx.payee || "—"}
                </TableCell>
                {columns.showColCategory !== false ? (
                  <TableCell className="whitespace-nowrap">
                    {tx.categoryName}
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
                  <TableCell className="text-muted-foreground max-w-40 truncate">
                    {tx.notes}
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
                    {formatTxAmount(tx)}
                  </TableCell>
                ) : null}
                <TableCell>
                  <TransactionRowMenu tx={tx} handlers={handlers} />
                </TableCell>
              </TableRow>
              {expanded ? children.map((child) => renderChildRow(child)) : null}
            </Fragment>
          );
        })}
      </TableBody>
      <TableFooter>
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
