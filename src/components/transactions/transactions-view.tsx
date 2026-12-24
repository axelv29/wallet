"use client";

import { useState } from "react";
import { ArrowLeftRight, FileSpreadsheet, Plus, Search } from "lucide-react";

import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { BulkCategoryDialog } from "./bulk-category-dialog";
import { ConfirmDeleteDialog } from "./confirm-delete-dialog";
import { ImportStatementDialog } from "./import-statement-dialog";
import { InstallmentsDialog } from "./installments-dialog";
import { SplitsDialog } from "./splits-dialog";
import { TransactionFormDialog } from "./transaction-form-dialog";
import { TransferDialog } from "./transfer-dialog";
import { TransactionsBulkBar } from "./transactions-bulk-bar";
import { TransactionsFiltersPanel } from "./transactions-filters-panel";
import { TransactionsLedgerTable } from "./transactions-ledger-table";
import { TransactionsMobileList } from "./transactions-mobile-list";
import { TransactionsSummaryCards } from "./transactions-summary-cards";
import { TransactionsToolbar } from "./transactions-toolbar";
import { useTransactionsController } from "./use-transactions-controller";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { TransactionInitialFilters } from "@/lib/local/transaction-filters";

export function TransactionsView({
  initialFilters,
}: {
  initialFilters?: TransactionInitialFilters;
}) {
  const [transferOpen, setTransferOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const {
    data,
    todayMonth,
    filters,
    showFilters,
    setShowFilters,
    sort,
    groupBy,
    setGroupBy,
    selected,
    setSelected,
    expandedSplits,
    formOpen,
    setFormOpen,
    editingTx,
    formDefaults,
    confirmDeleteIds,
    setConfirmDeleteIds,
    bulkCategoryOpen,
    setBulkCategoryOpen,
    bulkTagOpen,
    setBulkTagOpen,
    bulkCategory,
    setBulkCategory,
    bulkTag,
    setBulkTag,
    splitsTx,
    setSplitsTx,
    installmentsTx,
    setInstallmentsTx,
    balances,
    result,
    groups,
    accountsById,
    tagColors,
    columns,
    filterCount,
    allVisibleSelected,
    handlers,
    patchFilters,
    resetFilters,
    toggleColumn,
    updateShowFuture,
    toggleSort,
    openCreate,
    openEdit,
    toggleSelected,
    toggleSelectAll,
    toggleSplit,
    toggleGroupSelect,
    computeGroupNet,
    confirmDelete,
    bulkToggleExcluded,
    applyBulkCategory,
    applyBulkTag,
    formatTxAmount,
    formatNet,
  } = useTransactionsController(initialFilters);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <PageHeader
        title="Movimientos"
        actions={
          <>
            <Button variant="outline" onClick={() => setImportOpen(true)}>
              <FileSpreadsheet className="size-4" /> Importar
            </Button>
            <Button variant="outline" onClick={() => setTransferOpen(true)}>
              <ArrowLeftRight className="size-4" /> Transferir
            </Button>
            <Button onClick={() => openCreate()}>
              <Plus className="size-4" /> Nuevo movimiento
            </Button>
          </>
        }
      />

      <TransactionsSummaryCards
        netWorthMinor={balances.netWorthMinor}
        projectedMinor={balances.projectedMinor}
        incomeMinor={result.incomeMinor}
        expenseMinor={result.expenseMinor}
        format={(minor) => formatNet(minor)}
      />

      <TransactionsToolbar
        search={filters.search ?? ""}
        onSearchChange={(search) => patchFilters({ search })}
        showFilters={showFilters}
        onToggleFilters={() => setShowFilters((v) => !v)}
        filterCount={filterCount}
        columns={columns}
        onToggleColumn={toggleColumn}
        groupBy={groupBy}
        onGroupByChange={setGroupBy}
        rowCount={result.rows.length}
      />

      {showFilters ? (
        <TransactionsFiltersPanel
          filters={filters}
          todayMonth={todayMonth}
          accounts={data.accounts}
          categories={data.categories}
          tags={data.tags}
          onPatch={patchFilters}
          onReset={resetFilters}
          onShowFutureChange={updateShowFuture}
        />
      ) : null}

      {selected.length > 0 ? (
        <TransactionsBulkBar
          selectedCount={selected.length}
          onToggleExcluded={bulkToggleExcluded}
          onOpenCategory={() => setBulkCategoryOpen(true)}
          tagOpen={bulkTagOpen}
          onTagOpenChange={setBulkTagOpen}
          tagValue={bulkTag}
          onTagValueChange={setBulkTag}
          onApplyTag={applyBulkTag}
          onDelete={() => setConfirmDeleteIds(selected)}
          onCancel={() => setSelected([])}
        />
      ) : null}

      {result.unconvertedCount > 0 ? (
        <p className="text-muted-foreground text-xs">
          {result.unconvertedCount} movimiento(s) en otra moneda sin tasa de
          cambio configurada no se incluyeron en los totales.
        </p>
      ) : null}

      {result.rows.length === 0 ? (
        <div className="flex min-h-0 flex-1 items-center justify-center">
          <EmptyState
            icon={Search}
            title="No hay movimientos para este filtro"
            description="Ajustá los filtros o registrá un nuevo movimiento para empezar."
            action={
              <Button onClick={() => openCreate()}>
                <Plus className="size-4" /> Nuevo movimiento
              </Button>
            }
          />
        </div>
      ) : (
        <>
          <Card className="hidden min-h-0 flex-1 flex-col gap-0 overflow-hidden py-0 lg:flex">
            <TransactionsLedgerTable
              rows={result.rows}
              groups={groups}
              groupBy={groupBy}
              childrenByParent={result.childrenByParent}
              columns={columns}
              sort={sort}
              onSort={toggleSort}
              selected={selected}
              expandedSplits={expandedSplits}
              allVisibleSelected={allVisibleSelected}
              onToggleSelectAll={toggleSelectAll}
              onToggleSelected={toggleSelected}
              onToggleSplit={toggleSplit}
              onToggleGroupSelect={toggleGroupSelect}
              computeGroupNet={computeGroupNet}
              tagColors={tagColors}
              accountsById={accountsById}
              formatTxAmount={formatTxAmount}
              formatNet={formatNet}
              netMinor={result.netMinor}
              handlers={handlers}
              payeeSuggestions={data.payees.map((payee) => payee.name)}
              categorySuggestions={data.categories.map(
                (category) => category.name
              )}
            />
          </Card>

          <TransactionsMobileList
            rows={result.rows}
            selected={selected}
            tagColors={tagColors}
            accountsById={accountsById}
            formatTxAmount={formatTxAmount}
            onToggleSelected={toggleSelected}
            handlers={handlers}
          />
        </>
      )}

      {formOpen ? (
        <TransactionFormDialog
          key={editingTx?.id ?? "new"}
          open={formOpen}
          onOpenChange={setFormOpen}
          transaction={editingTx}
          defaults={formDefaults}
        />
      ) : null}

      {transferOpen ? (
        <TransferDialog open={transferOpen} onOpenChange={setTransferOpen} />
      ) : null}

      {importOpen ? (
        <ImportStatementDialog open={importOpen} onOpenChange={setImportOpen} />
      ) : null}

      <SplitsDialog
        open={splitsTx !== null}
        onOpenChange={(open) => {
          if (!open) setSplitsTx(null);
        }}
        transaction={splitsTx}
      />

      <InstallmentsDialog
        open={installmentsTx !== null}
        onOpenChange={(open) => {
          if (!open) setInstallmentsTx(null);
        }}
        transaction={installmentsTx}
        onEditTransaction={openEdit}
      />

      <BulkCategoryDialog
        open={bulkCategoryOpen}
        onOpenChange={setBulkCategoryOpen}
        categories={data.categories}
        value={bulkCategory}
        onValueChange={setBulkCategory}
        selectedCount={selected.length}
        onApply={applyBulkCategory}
      />

      <ConfirmDeleteDialog
        open={confirmDeleteIds !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmDeleteIds(null);
        }}
        count={confirmDeleteIds?.length ?? 0}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
