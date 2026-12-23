"use client";

import { Fragment, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  ArrowDownUp,
  CalendarClock,
  ChevronDown,
  ChevronRight,
  Columns3,
  Copy,
  Eye,
  EyeOff,
  HandCoins,
  MoreHorizontal,
  Pencil,
  Plus,
  Scissors,
  Search,
  SlidersHorizontal,
  Trash2,
  Undo2,
  X,
} from "lucide-react";

import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import {
  formatAmount,
  getAccountCurrency,
  computeWalletBalances,
} from "@/lib/local/adapters";
import {
  CARD_PAYMENT_TAG,
  currentMonth,
  getTransactionPeriod,
} from "@/lib/local/credit-card";
import {
  filterAndSortTransactions,
  type TransactionSortColumn,
  type TransactionViewFilters,
} from "@/lib/local/transaction-filters";
import {
  deleteTransactionWithDependents,
  getReceivableStatus,
  installmentGroupOf,
  settleReceivable,
} from "@/lib/local/transactions-ops";
import type { LocalTransaction, LocalWalletData } from "@/lib/local/types";
import { useWallet } from "@/lib/local/wallet-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { InstallmentsDialog } from "./installments-dialog";
import { SplitsDialog } from "./splits-dialog";
import {
  TransactionFormDialog,
  type TransactionFormDefaults,
} from "./transaction-form-dialog";

const COLUMN_LABELS: Record<string, string> = {
  showColDate: "Fecha",
  showColAccount: "Cuenta",
  showColPayee: "Beneficiario",
  showColCategory: "Categoría",
  showColInstallment: "Cuota",
  showColNotes: "Notas",
  showColTags: "Etiquetas",
  showColAmount: "Monto",
};

const SORT_LABELS: Record<TransactionSortColumn, string> = {
  date: "Fecha",
  amount: "Monto",
  payee: "Beneficiario",
  categoryName: "Categoría",
  account: "Cuenta",
};

function activeFilterCount(filters: TransactionViewFilters): number {
  let count = 0;
  if (filters.mode !== "month" || filters.month !== currentMonth()) count += 1;
  if (filters.accountId) count += 1;
  if (filters.categoryName) count += 1;
  if (filters.tag) count += 1;
  if (filters.sign && filters.sign !== "all") count += 1;
  if (filters.includeExcluded) count += 1;
  if (filters.showFuture === false) count += 1;
  return count;
}

function TxBadges({
  tx,
  tagColors,
}: {
  tx: LocalTransaction;
  tagColors: Map<string, string>;
}) {
  return (
    <span className="flex flex-wrap items-center gap-1">
      {tx.tags
        .filter((tag) => tag !== CARD_PAYMENT_TAG && tag !== "Oculto")
        .map((tag) => (
          <Badge
            key={tag}
            variant="outline"
            className="px-1.5 text-[10px]"
            style={
              tagColors.has(tag)
                ? { borderColor: tagColors.get(tag), color: tagColors.get(tag) }
                : undefined
            }
          >
            #{tag}
          </Badge>
        ))}
      {tx.tags.includes(CARD_PAYMENT_TAG) ? (
        <Badge variant="secondary" className="px-1.5 text-[10px]">
          Pago TC
        </Badge>
      ) : null}
      {tx.installmentCount && tx.installmentCount >= 2 ? (
        <Badge variant="outline" className="px-1.5 text-[10px]">
          <CalendarClock className="size-3" />
          {tx.installmentIndex ?? 1}/{tx.installmentCount}
        </Badge>
      ) : null}
      {tx.isReceivable ? (
        <Badge
          variant={
            getReceivableStatus(tx) === "overdue" ? "destructive" : "secondary"
          }
          className="px-1.5 text-[10px]"
        >
          <HandCoins className="size-3" />
          {getReceivableStatus(tx) === "settled"
            ? "Cobrado"
            : getReceivableStatus(tx) === "overdue"
              ? "Atrasado"
              : getReceivableStatus(tx) === "due_today"
                ? "Vence hoy"
                : "Por cobrar"}
        </Badge>
      ) : null}
      {tx.excluded ? (
        <Badge variant="outline" className="px-1.5 text-[10px] opacity-70">
          <EyeOff className="size-3" />
          Excluido
        </Badge>
      ) : null}
    </span>
  );
}

export function TransactionsView({
  initialFilters,
}: {
  initialFilters?: Partial<TransactionViewFilters> & { day?: string };
}) {
  const { data, update } = useWallet();
  const todayMonth = currentMonth();
  const [filters, setFilters] = useState<TransactionViewFilters>({
    mode: initialFilters?.day ? "range" : "month",
    month: initialFilters?.month ?? todayMonth,
    from: initialFilters?.day ?? "",
    to: initialFilters?.day ?? "",
    accountId: initialFilters?.accountId ?? "",
    categoryName: initialFilters?.categoryName ?? "",
    tag: initialFilters?.tag ?? "",
    sign: "all",
    search: initialFilters?.search ?? "",
    includeExcluded: false,
    showFuture: data.settings.viewPrefs.showFutureTxs !== false,
  });
  const [showFilters, setShowFilters] = useState(
    Boolean(
      initialFilters?.accountId ||
      initialFilters?.categoryName ||
      initialFilters?.day ||
      initialFilters?.month ||
      initialFilters?.search
    )
  );
  const [sort, setSort] = useState<{
    column: TransactionSortColumn;
    direction: "asc" | "desc";
  }>({ column: "date", direction: "desc" });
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
  const accountsById = useMemo(
    () => new Map(data.accounts.map((a) => [a.id, a])),
    [data.accounts]
  );
  const tagColors = useMemo(
    () => new Map(data.tags.map((t) => [t.name, t.color])),
    [data.tags]
  );
  const columns = data.settings.viewPrefs;
  const filterCount = activeFilterCount(filters);
  const allVisibleSelected =
    result.rows.length > 0 &&
    result.rows.every((tx) => selected.includes(tx.id));

  function setFilter<K extends keyof TransactionViewFilters>(
    key: K,
    value: TransactionViewFilters[K]
  ) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  function toggleSort(column: TransactionSortColumn) {
    setSort((current) =>
      current.column === column
        ? { column, direction: current.direction === "asc" ? "desc" : "asc" }
        : { column, direction: column === "date" ? "desc" : "asc" }
    );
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
    setSelected((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );
  }

  function toggleSelectAll() {
    setSelected(allVisibleSelected ? [] : result.rows.map((tx) => tx.id));
  }

  function toggleSplit(id: string) {
    setExpandedSplits((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );
  }

  function confirmDelete() {
    const ids = confirmDeleteIds ?? [];
    if (ids.length === 0) return;
    const idSet = new Set(ids);
    update((current: LocalWalletData) => ({
      ...current,
      transactions: ids.reduce(
        (txs, id) => deleteTransactionWithDependents(txs, id),
        current.transactions
      ),
    }));
    setSelected((current) => current.filter((id) => !idSet.has(id)));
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

  function bulkToggleExcluded() {
    const idSet = new Set(selected);
    const currentAllExcluded = result.rows
      .filter((tx) => idSet.has(tx.id))
      .every((tx) => tx.excluded);
    update((current: LocalWalletData) => ({
      ...current,
      transactions: current.transactions.map((tx) =>
        idSet.has(tx.id) ? { ...tx, excluded: !currentAllExcluded } : tx
      ),
    }));
    toast.success(
      currentAllExcluded
        ? "Movimientos incluidos en totales"
        : "Movimientos excluidos"
    );
  }

  function applyBulkCategory() {
    const idSet = new Set(selected);
    update((current: LocalWalletData) => ({
      ...current,
      transactions: current.transactions.map((tx) =>
        idSet.has(tx.id)
          ? { ...tx, categoryName: bulkCategory || "Sin asignar" }
          : tx
      ),
    }));
    setBulkCategoryOpen(false);
    toast.success("Categoría actualizada");
  }

  function applyBulkTag() {
    const name = bulkTag.trim();
    if (!name) return;
    const idSet = new Set(selected);
    update((current: LocalWalletData) => ({
      ...current,
      tags: current.tags.some((t) => t.name === name)
        ? current.tags
        : [
            ...current.tags,
            { id: crypto.randomUUID(), name, color: "#94a3b8" },
          ],
      transactions: current.transactions.map((tx) =>
        idSet.has(tx.id) && !tx.tags.includes(name)
          ? { ...tx, tags: [...tx.tags, name] }
          : tx
      ),
    }));
    setBulkTagOpen(false);
    setBulkTag("");
    toast.success("Etiqueta agregada");
  }

  function renderAmount(tx: LocalTransaction) {
    return formatAmount(
      tx.amountMinor,
      data.settings,
      getAccountCurrency(data, tx.accountId)
    );
  }

  function renderRowMenu(tx: LocalTransaction) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label="Opciones del movimiento"
          >
            <MoreHorizontal className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => openEdit(tx)}>
            <Pencil className="size-4" /> Editar
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => duplicate(tx)}>
            <Copy className="size-4" /> Duplicar
          </DropdownMenuItem>
          {tx.isReceivable ? (
            <DropdownMenuItem onSelect={() => toggleReceivable(tx)}>
              {tx.receivableSettledAt ? (
                <>
                  <Undo2 className="size-4" /> Revertir cobro
                </>
              ) : (
                <>
                  <HandCoins className="size-4" /> Cobrar préstamo
                </>
              )}
            </DropdownMenuItem>
          ) : null}
          {installmentGroupOf(tx) ? (
            <DropdownMenuItem onSelect={() => setInstallmentsTx(tx)}>
              <CalendarClock className="size-4" /> Ver cuotas
            </DropdownMenuItem>
          ) : null}
          {!tx.splitParentId && !installmentGroupOf(tx) ? (
            <DropdownMenuItem onSelect={() => setSplitsTx(tx)}>
              <Scissors className="size-4" /> Dividir
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem
            onSelect={() =>
              update((current: LocalWalletData) => ({
                ...current,
                transactions: current.transactions.map((item) =>
                  item.id === tx.id
                    ? { ...item, excluded: !item.excluded }
                    : item
                ),
              }))
            }
          >
            {tx.excluded ? (
              <>
                <Eye className="size-4" /> Incluir en totales
              </>
            ) : (
              <>
                <EyeOff className="size-4" /> Excluir de totales
              </>
            )}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onSelect={() => setConfirmDeleteIds([tx.id])}
          >
            <Trash2 className="size-4" /> Eliminar
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  function renderChildRow(child: LocalTransaction) {
    return (
      <TableRow key={child.id} className="bg-muted/30 text-xs">
        <TableCell />
        {columns.showColDate ? (
          <TableCell className="text-muted-foreground tabular-nums">
            ↳ {child.date}
          </TableCell>
        ) : null}
        {columns.showColAccount ? <TableCell /> : null}
        <TableCell className="text-muted-foreground pl-6">
          {child.payee || "Desglose"}
        </TableCell>
        {columns.showColCategory ? (
          <TableCell className="text-muted-foreground">
            {child.categoryName}
          </TableCell>
        ) : null}
        {columns.showColInstallment ? <TableCell /> : null}
        {columns.showColNotes ? (
          <TableCell className="text-muted-foreground max-w-40 truncate">
            {child.notes}
          </TableCell>
        ) : null}
        {columns.showColTags ? (
          <TableCell>
            <TxBadges tx={child} tagColors={tagColors} />
          </TableCell>
        ) : null}
        {columns.showColAmount ? (
          <TableCell className="text-right font-medium tabular-nums">
            {renderAmount(child)}
          </TableCell>
        ) : null}
        <TableCell>{renderRowMenu(child)}</TableCell>
      </TableRow>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Movimientos"
        description="Registrá, filtrá y organizá todos tus ingresos y gastos"
        actions={
          <Button onClick={() => openCreate()}>
            <Plus className="size-4" /> Nuevo movimiento
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card>
          <CardContent className="flex flex-col gap-1 py-3">
            <span className="text-muted-foreground text-xs">Patrimonio</span>
            <span className="text-lg font-semibold tabular-nums">
              {formatAmount(balances.netWorthMinor, data.settings)}
            </span>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col gap-1 py-3">
            <span className="text-muted-foreground text-xs">
              Cobertura proyectada
            </span>
            <span className="text-lg font-semibold tabular-nums">
              {formatAmount(balances.projectedMinor, data.settings)}
            </span>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col gap-1 py-3">
            <span className="text-muted-foreground text-xs">
              Ingresos del filtro
            </span>
            <span className="text-lg font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
              {formatAmount(result.incomeMinor, data.settings)}
            </span>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col gap-1 py-3">
            <span className="text-muted-foreground text-xs">
              Gastos del filtro
            </span>
            <span className="text-lg font-semibold tabular-nums">
              {formatAmount(-result.expenseMinor, data.settings)}
            </span>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-44 flex-1">
          <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
          <Input
            value={filters.search ?? ""}
            onChange={(e) => setFilter("search", e.target.value)}
            placeholder="Buscar beneficiario, nota, etiqueta..."
            className="pl-8"
            aria-label="Buscar movimientos"
          />
        </div>
        <Button
          variant={showFilters ? "secondary" : "outline"}
          onClick={() => setShowFilters((v) => !v)}
        >
          <SlidersHorizontal className="size-4" /> Filtros
          {filterCount > 0 ? (
            <Badge variant="default" className="ml-1">
              {filterCount}
            </Badge>
          ) : null}
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline">
              <Columns3 className="size-4" /> Columnas
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Columnas visibles</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {Object.entries(COLUMN_LABELS).map(([key, label]) => (
              <DropdownMenuCheckboxItem
                key={key}
                checked={columns[key] !== false}
                onCheckedChange={(checked) =>
                  update((current: LocalWalletData) => ({
                    ...current,
                    settings: {
                      ...current.settings,
                      viewPrefs: {
                        ...current.settings.viewPrefs,
                        [key]: Boolean(checked),
                      },
                    },
                  }))
                }
              >
                {label}
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <Badge variant="secondary" className="tabular-nums">
          {result.rows.length}
        </Badge>
      </div>

      {showFilters ? (
        <Card>
          <CardContent className="grid gap-4 py-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="grid gap-2">
              <Label>Período</Label>
              <Select
                value={filters.mode}
                onValueChange={(v) =>
                  setFilter("mode", v as TransactionViewFilters["mode"])
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="month">Por mes</SelectItem>
                  <SelectItem value="range">Rango de fechas</SelectItem>
                  <SelectItem value="all">Todos</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {filters.mode === "month" ? (
              <div className="grid gap-2">
                <Label htmlFor="filter-month">Mes</Label>
                <Input
                  id="filter-month"
                  type="month"
                  value={filters.month ?? todayMonth}
                  onChange={(e) => setFilter("month", e.target.value)}
                />
              </div>
            ) : null}
            {filters.mode === "range" ? (
              <>
                <div className="grid gap-2">
                  <Label htmlFor="filter-from">Desde</Label>
                  <Input
                    id="filter-from"
                    type="date"
                    value={filters.from ?? ""}
                    onChange={(e) => setFilter("from", e.target.value)}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="filter-to">Hasta</Label>
                  <Input
                    id="filter-to"
                    type="date"
                    value={filters.to ?? ""}
                    onChange={(e) => setFilter("to", e.target.value)}
                  />
                </div>
              </>
            ) : null}
            <div className="grid gap-2">
              <Label>Cuenta</Label>
              <Select
                value={filters.accountId || "all"}
                onValueChange={(v) =>
                  setFilter("accountId", v === "all" ? "" : v)
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas</SelectItem>
                  {data.accounts.map((account) => (
                    <SelectItem key={account.id} value={account.id}>
                      {account.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Categoría</Label>
              <Select
                value={filters.categoryName || "all"}
                onValueChange={(v) =>
                  setFilter("categoryName", v === "all" ? "" : v)
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas</SelectItem>
                  {data.categories.map((category) => (
                    <SelectItem key={category.id} value={category.name}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Etiqueta</Label>
              <Select
                value={filters.tag || "all"}
                onValueChange={(v) => setFilter("tag", v === "all" ? "" : v)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas</SelectItem>
                  {data.tags.map((tag) => (
                    <SelectItem key={tag.id} value={tag.name}>
                      {tag.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Signo</Label>
              <Select
                value={filters.sign ?? "all"}
                onValueChange={(v) =>
                  setFilter("sign", v as TransactionViewFilters["sign"])
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  <SelectItem value="expense">Gastos</SelectItem>
                  <SelectItem value="income">Ingresos</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center justify-between rounded-lg border px-3 py-2">
              <Label htmlFor="filter-excluded">Incluir excluidos</Label>
              <Switch
                id="filter-excluded"
                checked={Boolean(filters.includeExcluded)}
                onCheckedChange={(v) => setFilter("includeExcluded", v)}
              />
            </div>
            <div className="flex items-center justify-between rounded-lg border px-3 py-2">
              <Label htmlFor="filter-future">Mostrar cuotas futuras</Label>
              <Switch
                id="filter-future"
                checked={filters.showFuture !== false}
                onCheckedChange={(v) => {
                  setFilter("showFuture", v);
                  update((current: LocalWalletData) => ({
                    ...current,
                    settings: {
                      ...current.settings,
                      viewPrefs: {
                        ...current.settings.viewPrefs,
                        showFutureTxs: v,
                      },
                    },
                  }));
                }}
              />
            </div>
            <div className="flex items-end">
              <Button
                variant="ghost"
                className="w-full"
                onClick={() =>
                  setFilters({
                    mode: "month",
                    month: todayMonth,
                    from: "",
                    to: "",
                    accountId: "",
                    categoryName: "",
                    tag: "",
                    sign: "all",
                    search: "",
                    includeExcluded: false,
                    showFuture: data.settings.viewPrefs.showFutureTxs !== false,
                  })
                }
              >
                <X className="size-4" /> Limpiar filtros
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {selected.length > 0 ? (
        <Card className="bg-muted/40">
          <CardContent className="flex flex-wrap items-center gap-2 py-2.5">
            <span className="text-sm font-medium">
              {selected.length} seleccionados
            </span>
            <Button size="sm" variant="outline" onClick={bulkToggleExcluded}>
              <EyeOff className="size-4" /> Excluir / incluir
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setBulkCategoryOpen(true)}
            >
              Cambiar categoría
            </Button>
            <Popover open={bulkTagOpen} onOpenChange={setBulkTagOpen}>
              <PopoverTrigger asChild>
                <Button size="sm" variant="outline">
                  Agregar etiqueta
                </Button>
              </PopoverTrigger>
              <PopoverContent align="start">
                <Label htmlFor="bulk-tag">Etiqueta</Label>
                <Input
                  id="bulk-tag"
                  value={bulkTag}
                  onChange={(e) => setBulkTag(e.target.value)}
                  placeholder="Nombre"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      applyBulkTag();
                    }
                  }}
                />
                <Button size="sm" onClick={applyBulkTag}>
                  Aplicar
                </Button>
              </PopoverContent>
            </Popover>
            <Button
              size="sm"
              variant="destructive"
              onClick={() => setConfirmDeleteIds(selected)}
            >
              <Trash2 className="size-4" /> Eliminar
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="ml-auto"
              onClick={() => setSelected([])}
            >
              Cancelar
            </Button>
          </CardContent>
        </Card>
      ) : null}

      {result.unconvertedCount > 0 ? (
        <p className="text-muted-foreground text-xs">
          {result.unconvertedCount} movimiento(s) en otra moneda sin tasa de
          cambio configurada no se incluyeron en los totales.
        </p>
      ) : null}

      {result.rows.length === 0 ? (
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
      ) : (
        <>
          <Card className="hidden overflow-hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-8">
                    <Checkbox
                      checked={allVisibleSelected}
                      onCheckedChange={toggleSelectAll}
                      aria-label="Seleccionar todos"
                    />
                  </TableHead>
                  <SortableHead
                    label="Fecha"
                    column="date"
                    sort={sort}
                    onSort={toggleSort}
                    visible={columns.showColDate !== false}
                  />
                  <SortableHead
                    label="Cuenta"
                    column="account"
                    sort={sort}
                    onSort={toggleSort}
                    visible={columns.showColAccount !== false}
                  />
                  <SortableHead
                    label="Beneficiario"
                    column="payee"
                    sort={sort}
                    onSort={toggleSort}
                  />
                  <SortableHead
                    label="Categoría"
                    column="categoryName"
                    sort={sort}
                    onSort={toggleSort}
                    visible={columns.showColCategory !== false}
                  />
                  {columns.showColInstallment !== false ? (
                    <TableHead>Cuota</TableHead>
                  ) : null}
                  {columns.showColNotes !== false ? (
                    <TableHead>Notas</TableHead>
                  ) : null}
                  {columns.showColTags !== false ? (
                    <TableHead>Etiquetas</TableHead>
                  ) : null}
                  <SortableHead
                    label="Monto"
                    column="amount"
                    sort={sort}
                    onSort={toggleSort}
                    align="right"
                    visible={columns.showColAmount !== false}
                  />
                  <TableHead className="w-10" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {result.rows.map((tx) => {
                  const children = result.childrenByParent[tx.id] ?? [];
                  const expanded = expandedSplits.includes(tx.id);
                  const account = accountsById.get(tx.accountId);
                  const period = getTransactionPeriod(tx, account);
                  return (
                    <Fragment key={tx.id}>
                      <TableRow
                        data-state={
                          selected.includes(tx.id) ? "selected" : undefined
                        }
                      >
                        <TableCell>
                          <Checkbox
                            checked={selected.includes(tx.id)}
                            onCheckedChange={() => toggleSelected(tx.id)}
                            aria-label="Seleccionar movimiento"
                          />
                        </TableCell>
                        {columns.showColDate !== false ? (
                          <TableCell className="whitespace-nowrap tabular-nums">
                            {children.length > 0 ? (
                              <button
                                type="button"
                                onClick={() => toggleSplit(tx.id)}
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
                          onClick={() => openEdit(tx)}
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
                              tx.amountMinor >= 0
                                ? "text-emerald-600 dark:text-emerald-400"
                                : ""
                            }`}
                          >
                            {renderAmount(tx)}
                          </TableCell>
                        ) : null}
                        <TableCell>{renderRowMenu(tx)}</TableCell>
                      </TableRow>
                      {expanded
                        ? children.map((child) => renderChildRow(child))
                        : null}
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
                      {formatAmount(result.netMinor, data.settings)}
                    </TableCell>
                  ) : null}
                  <TableCell />
                </TableRow>
              </TableFooter>
            </Table>
          </Card>

          <div className="flex flex-col gap-2 md:hidden">
            {result.rows.map((tx) => {
              const account = accountsById.get(tx.accountId);
              return (
                <Card key={tx.id}>
                  <CardContent className="flex items-start gap-2 py-3">
                    <Checkbox
                      checked={selected.includes(tx.id)}
                      onCheckedChange={() => toggleSelected(tx.id)}
                      className="mt-1"
                      aria-label="Seleccionar movimiento"
                    />
                    <button
                      type="button"
                      onClick={() => openEdit(tx)}
                      className="flex min-w-0 flex-1 flex-col gap-1 text-left"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="truncate font-medium">
                          {tx.payee || "Sin beneficiario"}
                        </span>
                        <span
                          className={`shrink-0 font-semibold tabular-nums ${
                            tx.amountMinor >= 0
                              ? "text-emerald-600 dark:text-emerald-400"
                              : ""
                          }`}
                        >
                          {renderAmount(tx)}
                        </span>
                      </div>
                      <span className="text-muted-foreground text-xs">
                        {tx.date} · {account?.name ?? "Cuenta eliminada"} ·{" "}
                        {tx.categoryName}
                      </span>
                      <TxBadges tx={tx} tagColors={tagColors} />
                    </button>
                    {renderRowMenu(tx)}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </>
      )}

      <TransactionFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        transaction={editingTx}
        defaults={formDefaults}
      />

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

      <Dialog open={bulkCategoryOpen} onOpenChange={setBulkCategoryOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cambiar categoría</DialogTitle>
            <DialogDescription>
              Se aplicará a {selected.length} movimiento(s) seleccionado(s).
            </DialogDescription>
          </DialogHeader>
          <Select value={bulkCategory} onValueChange={setBulkCategory}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {data.categories.map((category) => (
                <SelectItem key={category.id} value={category.name}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setBulkCategoryOpen(false)}
            >
              Cancelar
            </Button>
            <Button onClick={applyBulkCategory}>Aplicar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={confirmDeleteIds !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmDeleteIds(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Eliminar{" "}
              {confirmDeleteIds?.length === 1 ? "movimiento" : "movimientos"}
            </DialogTitle>
            <DialogDescription>
              Esta acción no se puede deshacer. Si el movimiento tiene desgloses
              o cuotas, también se eliminarán.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDeleteIds(null)}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={confirmDelete}>
              <Trash2 className="size-4" /> Eliminar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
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
  sort: { column: TransactionSortColumn; direction: "asc" | "desc" };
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
