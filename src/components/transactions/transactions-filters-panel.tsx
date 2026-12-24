"use client";

import { X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MonthPicker } from "@/components/ui/month-picker";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { TransactionsColumnFilters } from "./transactions-column-filters";
import type { TransactionViewFilters } from "@/lib/local/transaction-filters";
import type { LocalAccount, LocalCategory, LocalTag } from "@/lib/local/types";

export function TransactionsFiltersPanel({
  filters,
  todayMonth,
  accounts,
  categories,
  tags,
  onPatch,
  onReset,
  onShowFutureChange,
}: {
  filters: TransactionViewFilters;
  todayMonth: string;
  accounts: LocalAccount[];
  categories: LocalCategory[];
  tags: LocalTag[];
  onPatch: (patch: Partial<TransactionViewFilters>) => void;
  onReset: () => void;
  onShowFutureChange: (value: boolean) => void;
}) {
  return (
    <div className="bg-card shadow-card flex flex-col gap-4 rounded-lg p-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-6">
        <div className="grid gap-2">
          <Label>Período</Label>
          <Select
            value={filters.mode}
            onValueChange={(v) =>
              onPatch({ mode: v as TransactionViewFilters["mode"] })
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
            <MonthPicker
              id="filter-month"
              value={filters.month ?? todayMonth}
              onChange={(month) => onPatch({ month })}
              aria-label="Mes"
              className="w-full"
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
                onChange={(e) => onPatch({ from: e.target.value })}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="filter-to">Hasta</Label>
              <Input
                id="filter-to"
                type="date"
                value={filters.to ?? ""}
                onChange={(e) => onPatch({ to: e.target.value })}
              />
            </div>
          </>
        ) : null}
        <div className="grid gap-2">
          <Label>Cuenta</Label>
          <Select
            value={filters.accountId || "all"}
            onValueChange={(v) => onPatch({ accountId: v === "all" ? "" : v })}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas</SelectItem>
              {accounts.map((account) => (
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
              onPatch({ categoryName: v === "all" ? "" : v })
            }
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas</SelectItem>
              {categories.map((category) => (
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
            onValueChange={(v) => onPatch({ tag: v === "all" ? "" : v })}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas</SelectItem>
              {tags.map((tag) => (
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
              onPatch({ sign: v as TransactionViewFilters["sign"] })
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
        <div className="bg-muted/40 flex items-center justify-between rounded-md px-2.5 py-1.5">
          <Label htmlFor="filter-excluded" className="text-[13px] font-normal">
            Incluir excluidos
          </Label>
          <Switch
            id="filter-excluded"
            checked={Boolean(filters.includeExcluded)}
            onCheckedChange={(v) => onPatch({ includeExcluded: v })}
          />
        </div>
        <div className="bg-muted/40 flex items-center justify-between rounded-md px-2.5 py-1.5">
          <Label htmlFor="filter-future" className="text-[13px] font-normal">
            Mostrar cuotas futuras
          </Label>
          <Switch
            id="filter-future"
            checked={filters.showFuture !== false}
            onCheckedChange={onShowFutureChange}
          />
        </div>
        <div className="flex items-end">
          <Button variant="ghost" onClick={onReset} className="w-full">
            <X className="size-4" /> Limpiar filtros
          </Button>
        </div>
      </div>
      <TransactionsColumnFilters filters={filters} onPatch={onPatch} />
    </div>
  );
}
