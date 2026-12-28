"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";

import type { TransactionRowHandlers } from "./transaction-row-menu";
import type { TransactionFormDefaults } from "./transaction-form-dialog";
import { isValidIsoDate } from "@/lib/domain/dates";
import { useShell } from "@/components/layout/shell-provider";
import {
  computeWalletBalances,
  formatAmount,
  getAccountCurrency,
} from "@/lib/local/adapters";
import { currentMonth, todayIso } from "@/lib/local/credit-card";
import { evaluateAmountExpression } from "@/lib/local/expressions";
import {
  addTagToSelection,
  allSelectionExcluded,
  applyBulkEdit,
  applyCategoryToSelection,
  ensureTag,
  nextSelectAll,
  removeSelectedIds,
  toggleExcludedForSelection,
  toggleSelectGroup,
  toggleSelectedId,
  type BulkEditPatch,
} from "@/lib/local/transaction-bulk";
import {
  DEFAULT_TRANSACTION_SORT,
  computeTransactionTotals,
  countActiveFilters,
  createResetTransactionFilters,
  createTransactionViewFilters,
  filterAndSortTransactions,
  groupTransactionsByPeriod,
  nextTransactionSort,
  type TransactionGroupMode,
  type TransactionInitialFilters,
  type TransactionViewFilters,
} from "@/lib/local/transaction-filters";
import {
  deleteTransactionWithDependents,
  settleReceivable,
} from "@/lib/local/transactions-ops";
import {
  applyInlineTransactionPatch,
  isInlineTagsValue,
  type InlineTransactionValue,
  type TransactionInlineField,
} from "@/lib/local/transaction-inline";
import { buildClosingRows, resolveClosingCard } from "@/lib/local/closing-rows";
import type {
  LocalTag,
  LocalTransaction,
  LocalWalletData,
} from "@/lib/local/types";
import { useWallet } from "@/lib/local/wallet-provider";
import {
  hasExplicitPeriodFilter,
  transactionPeriodPatch,
} from "@/lib/shell/period";

export function useTransactionsController(
  initialFilters?: TransactionInitialFilters
) {
  const { data, update } = useWallet();
  const { period } = useShell();
  const today = todayIso();
  const todayMonth = currentMonth();
  const effectiveInitial = hasExplicitPeriodFilter(initialFilters)
    ? initialFilters
    : {
        ...initialFilters,
        ...transactionPeriodPatch(period, todayMonth, today),
      };
  const [filters, setFilters] = useState<TransactionViewFilters>(() =>
    createTransactionViewFilters({
      todayMonth,
      showFuture: data.settings.viewPrefs.showFutureTxs !== false,
      initial: effectiveInitial,
    })
  );
  const [showFilters, setShowFilters] = useState(false);
  const initialSignature = JSON.stringify(initialFilters ?? {});
  const [syncedInitialSignature, setSyncedInitialSignature] =
    useState(initialSignature);
  if (syncedInitialSignature !== initialSignature) {
    setSyncedInitialSignature(initialSignature);
    const nextInitial = hasExplicitPeriodFilter(initialFilters)
      ? initialFilters
      : {
          ...initialFilters,
          ...transactionPeriodPatch(period, todayMonth, today),
        };
    setFilters(
      createTransactionViewFilters({
        todayMonth,
        showFuture: data.settings.viewPrefs.showFutureTxs !== false,
        initial: nextInitial,
      })
    );
    setShowFilters(false);
  }
  const [syncedPeriod, setSyncedPeriod] = useState(period);
  if (syncedPeriod !== period) {
    setSyncedPeriod(period);
    setFilters((current) => ({
      ...current,
      ...transactionPeriodPatch(period, todayMonth, today),
    }));
  }
  const [sort, setSort] = useState(DEFAULT_TRANSACTION_SORT);
  const [groupBy, setGroupBy] = useState<TransactionGroupMode>("period");
  const [selected, setSelected] = useState<string[]>([]);
  const [expandedSplits, setExpandedSplits] = useState<string[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<LocalTransaction | null>(null);
  const [formDefaults, setFormDefaults] = useState<
    TransactionFormDefaults | undefined
  >();
  const [confirmDeleteIds, setConfirmDeleteIds] = useState<string[] | null>(
    null
  );
  const [bulkCategoryOpen, setBulkCategoryOpen] = useState(false);
  const [bulkEditOpen, setBulkEditOpen] = useState(false);
  const [bulkTagOpen, setBulkTagOpen] = useState(false);
  const [bulkCategory, setBulkCategory] = useState("Sin asignar");
  const [bulkTag, setBulkTag] = useState("");
  const [splitsTx, setSplitsTx] = useState<LocalTransaction | null>(null);
  const [installmentsTx, setInstallmentsTx] = useState<LocalTransaction | null>(
    null
  );

  const balances = useMemo(() => computeWalletBalances(data), [data]);
  const result = useMemo(
    () => filterAndSortTransactions(data, filters, sort),
    [data, filters, sort]
  );
  const groups = useMemo(
    () => groupTransactionsByPeriod(data, result.rows),
    [data, result.rows]
  );
  const accountsById = useMemo(
    () => new Map(data.accounts.map((a) => [a.id, a])),
    [data.accounts]
  );
  const activeAccounts = useMemo(
    () => data.accounts.filter((account) => !account.archivedAt),
    [data.accounts]
  );
  const closingCard = useMemo(
    () => resolveClosingCard(data.accounts, filters),
    [data.accounts, filters]
  );
  const closingRows = useMemo(
    () =>
      groupBy === "period" && closingCard
        ? buildClosingRows(
            data,
            groups.map((group) => group.period),
            new Date(),
            closingCard.id
          )
        : {},
    [data, groups, groupBy, closingCard]
  );
  const tagColors = useMemo(
    () => new Map(data.tags.map((t) => [t.name, t.color])),
    [data.tags]
  );
  const columns = data.settings.viewPrefs;
  const filterCount = countActiveFilters(filters, todayMonth);
  const allVisibleSelected =
    result.rows.length > 0 &&
    result.rows.every((tx) => selected.includes(tx.id));

  function patchFilters(patch: Partial<TransactionViewFilters>) {
    setFilters((current) => ({ ...current, ...patch }));
  }

  function resetFilters() {
    setFilters(
      createResetTransactionFilters(
        todayMonth,
        data.settings.viewPrefs.showFutureTxs !== false
      )
    );
  }

  function toggleColumn(key: string, checked: boolean) {
    update((current: LocalWalletData) => ({
      ...current,
      settings: {
        ...current.settings,
        viewPrefs: {
          ...current.settings.viewPrefs,
          [key]: checked,
        },
      },
    }));
  }

  function updateShowFuture(value: boolean) {
    patchFilters({ showFuture: value });
    update((current: LocalWalletData) => ({
      ...current,
      settings: {
        ...current.settings,
        viewPrefs: {
          ...current.settings.viewPrefs,
          showFutureTxs: value,
        },
      },
    }));
  }

  function toggleSort(column: Parameters<typeof nextTransactionSort>[1]) {
    setSort((current) => nextTransactionSort(current, column));
  }

  function openCreate(defaults?: TransactionFormDefaults) {
    setEditingTx(null);
    setFormDefaults(defaults);
    setFormOpen(true);
  }

  function openEdit(tx: LocalTransaction) {
    setEditingTx(tx);
    setFormDefaults(undefined);
    setFormOpen(true);
  }

  function duplicate(tx: LocalTransaction) {
    openCreate({
      date: tx.date,
      accountId: tx.accountId,
      amountMinor: tx.amountMinor,
      payee: tx.payee,
      categoryName: tx.categoryName,
    });
  }

  function toggleSelected(id: string) {
    setSelected((current) => toggleSelectedId(current, id));
  }

  function toggleSelectAll() {
    setSelected((current) =>
      nextSelectAll(
        current,
        result.rows.map((tx) => tx.id)
      )
    );
  }

  function toggleSplit(id: string) {
    setExpandedSplits((current) => toggleSelectedId(current, id));
  }

  function toggleGroupSelect(ids: string[]) {
    setSelected((current) => toggleSelectGroup(current, ids));
  }

  function computeGroupNet(rows: LocalTransaction[]) {
    return computeTransactionTotals(rows, data).netMinor;
  }

  function confirmDelete() {
    const ids = confirmDeleteIds ?? [];
    if (ids.length === 0) return;
    update((current: LocalWalletData) => ({
      ...current,
      transactions: ids.reduce(
        (txs, id) => deleteTransactionWithDependents(txs, id),
        current.transactions
      ),
    }));
    setSelected((current) => removeSelectedIds(current, ids));
    setConfirmDeleteIds(null);
    toast.success(
      ids.length === 1
        ? "Movimiento eliminado"
        : `${ids.length} movimientos eliminados`
    );
  }

  function toggleReceivable(tx: LocalTransaction) {
    update((current: LocalWalletData) => ({
      ...current,
      transactions: settleReceivable(current.transactions, tx.id),
    }));
    toast.success(
      tx.receivableSettledAt
        ? "Cobro revertido"
        : "Préstamo marcado como cobrado"
    );
  }

  function toggleExcluded(tx: LocalTransaction) {
    update((current: LocalWalletData) => ({
      ...current,
      transactions: current.transactions.map((item) =>
        item.id === tx.id ? { ...item, excluded: !item.excluded } : item
      ),
    }));
  }

  function bulkToggleExcluded() {
    const currentAllExcluded = allSelectionExcluded(result.rows, selected);
    update((current: LocalWalletData) => ({
      ...current,
      transactions: toggleExcludedForSelection(current.transactions, selected),
    }));
    toast.success(
      currentAllExcluded
        ? "Movimientos incluidos en totales"
        : "Movimientos excluidos"
    );
  }

  function applyBulkCategory() {
    update((current: LocalWalletData) => ({
      ...current,
      transactions: applyCategoryToSelection(
        current.transactions,
        selected,
        bulkCategory
      ),
    }));
    setBulkCategoryOpen(false);
    toast.success("Categoría actualizada");
  }

  function applyBulkTag() {
    const name = bulkTag.trim();
    if (!name) return;
    update((current: LocalWalletData) => ({
      ...current,
      tags: ensureTag(current.tags, name),
      transactions: addTagToSelection(current.transactions, selected, name),
    }));
    setBulkTagOpen(false);
    setBulkTag("");
    toast.success("Etiqueta agregada");
  }

  function applyBulkEdition(patch: BulkEditPatch) {
    const validAccountIds = activeAccounts.map((account) => account.id);
    update((current: LocalWalletData) => ({
      ...current,
      tags: patch.tags
        ? patch.tags.reduce<LocalTag[]>(
            (tags, name) => ensureTag(tags, name),
            current.tags
          )
        : current.tags,
      transactions: applyBulkEdit(current.transactions, selected, patch, {
        validAccountIds,
      }),
    }));
    setBulkEditOpen(false);
    toast.success(
      selected.length === 1
        ? "Movimiento actualizado"
        : `${selected.length} movimientos actualizados`
    );
  }

  function formatTxAmount(tx: LocalTransaction) {
    return formatAmount(
      tx.amountMinor,
      data.settings,
      getAccountCurrency(data, tx.accountId)
    );
  }

  function formatClosingAmount(
    minor: number,
    currency: Parameters<typeof formatAmount>[2]
  ) {
    return formatAmount(minor, data.settings, currency);
  }

  function updateInline(
    tx: LocalTransaction,
    field: TransactionInlineField,
    rawValue: InlineTransactionValue
  ): boolean {
    if (field === "accountId") {
      if (typeof rawValue !== "string") return false;
      const account = activeAccounts.find((item) => item.id === rawValue);
      if (!account) return false;
      update((current: LocalWalletData) => ({
        ...current,
        transactions: applyInlineTransactionPatch(current.transactions, tx.id, {
          accountId: account.id,
        }),
      }));
      return true;
    }
    if (field === "tags") {
      if (!isInlineTagsValue(rawValue)) return false;
      update((current: LocalWalletData) => ({
        ...current,
        tags: rawValue.reduce<LocalTag[]>(
          (tags, name) => ensureTag(tags, name),
          current.tags
        ),
        transactions: applyInlineTransactionPatch(current.transactions, tx.id, {
          tags: rawValue,
        }),
      }));
      return true;
    }
    if (typeof rawValue !== "string") return false;
    if (field === "date") {
      const date = rawValue.trim();
      if (!isValidIsoDate(date)) return false;
      update((current: LocalWalletData) => ({
        ...current,
        transactions: applyInlineTransactionPatch(current.transactions, tx.id, {
          date,
        }),
      }));
      return true;
    }
    if (field === "amountMinor") {
      const minor = evaluateAmountExpression(
        rawValue,
        getAccountCurrency(data, tx.accountId)
      );
      if (minor === null || minor === 0) return false;
      update((current: LocalWalletData) => ({
        ...current,
        transactions: applyInlineTransactionPatch(current.transactions, tx.id, {
          amountMinor: minor,
          amountExpression: rawValue.trim(),
        }),
      }));
      return true;
    }
    if (field === "categoryName") {
      const name = rawValue.trim() || "Sin asignar";
      if (name.length > 120) return false;
      update((current: LocalWalletData) => ({
        ...current,
        categories: current.categories.some((c) => c.name === name)
          ? current.categories
          : [
              ...current.categories,
              { id: crypto.randomUUID(), name, icon: "tag" },
            ],
        transactions: applyInlineTransactionPatch(current.transactions, tx.id, {
          categoryName: name,
        }),
      }));
      return true;
    }
    if (field === "payee") {
      const payee = rawValue.trim();
      if (payee.length > 200) return false;
      update((current: LocalWalletData) => ({
        ...current,
        transactions: applyInlineTransactionPatch(current.transactions, tx.id, {
          payee,
        }),
      }));
      return true;
    }
    if (field === "notes") {
      const notes = rawValue.trim();
      if (notes.length > 2000) return false;
      update((current: LocalWalletData) => ({
        ...current,
        transactions: applyInlineTransactionPatch(current.transactions, tx.id, {
          notes,
        }),
      }));
      return true;
    }
    return false;
  }

  function formatNet(minor: number) {
    return formatAmount(minor, data.settings);
  }

  const handlers: TransactionRowHandlers = {
    onEdit: openEdit,
    onDuplicate: duplicate,
    onToggleReceivable: toggleReceivable,
    onShowInstallments: setInstallmentsTx,
    onSplit: setSplitsTx,
    onToggleExcluded: toggleExcluded,
    onDelete: (tx) => setConfirmDeleteIds([tx.id]),
    onInlineUpdate: updateInline,
  };

  return {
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
    bulkEditOpen,
    setBulkEditOpen,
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
    activeAccounts,
    closingCard,
    closingRows,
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
    applyBulkEdition,
    formatTxAmount,
    formatClosingAmount,
    formatNet,
  };
}
