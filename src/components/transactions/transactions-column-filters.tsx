"use client";

import { Plus, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  TRANSACTION_FILTER_COLUMNS,
  columnFilterKind,
  createColumnFilter,
  operatorsForColumn,
  type TransactionColumnFilter,
  type TransactionColumnFilterOperator,
  type TransactionFilterColumn,
  type TransactionViewFilters,
} from "@/lib/local/transaction-filters";

export function TransactionsColumnFilters({
  filters,
  onPatch,
}: {
  filters: TransactionViewFilters;
  onPatch: (patch: Partial<TransactionViewFilters>) => void;
}) {
  const list = filters.columnFilters ?? [];

  function updateFilter(id: string, patch: Partial<TransactionColumnFilter>) {
    onPatch({
      columnFilters: list.map((filter) =>
        filter.id === id ? { ...filter, ...patch } : filter
      ),
    });
  }

  function addFilter() {
    onPatch({
      columnFilters: [...list, createColumnFilter(crypto.randomUUID())],
    });
  }

  function removeFilter(id: string) {
    onPatch({ columnFilters: list.filter((filter) => filter.id !== id) });
  }

  function changeColumn(id: string, column: TransactionFilterColumn) {
    updateFilter(id, {
      column,
      operator: operatorsForColumn(column)[0].value,
      value: "",
    });
  }

  return (
    <div className="border-t pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-medium">Filtros por columna</p>
          <p className="text-muted-foreground text-xs">
            Se combinan con los filtros generales y la búsqueda.
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={addFilter}>
          <Plus className="size-3.5" /> Agregar filtro
        </Button>
      </div>

      {list.length === 0 ? (
        <p className="text-muted-foreground mt-3 text-xs">
          Sin filtros por columna. Podés filtrar monto, fecha, beneficiario,
          notas, etiquetas, categoría, cuenta o cierre TC.
        </p>
      ) : (
        <div className="mt-3 flex flex-col gap-2">
          {list.map((filter, index) => {
            const kind = columnFilterKind(filter.column);
            const operators = operatorsForColumn(filter.column);
            return (
              <div
                key={filter.id}
                className="grid gap-2 sm:grid-cols-[minmax(120px,1fr)_minmax(100px,0.8fr)_minmax(140px,1.4fr)_auto]"
              >
                <Select
                  value={filter.column}
                  onValueChange={(value) =>
                    changeColumn(filter.id, value as TransactionFilterColumn)
                  }
                >
                  <SelectTrigger
                    className="w-full"
                    aria-label={`Columna filtro ${index + 1}`}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TRANSACTION_FILTER_COLUMNS.map((column) => (
                      <SelectItem key={column.value} value={column.value}>
                        {column.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select
                  value={filter.operator}
                  onValueChange={(value) =>
                    updateFilter(filter.id, {
                      operator: value as TransactionColumnFilterOperator,
                    })
                  }
                >
                  <SelectTrigger
                    className="w-full"
                    aria-label={`Operador filtro ${index + 1}`}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {operators.map((operator) => (
                      <SelectItem key={operator.value} value={operator.value}>
                        {operator.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input
                  type={
                    kind === "number"
                      ? "number"
                      : kind === "date"
                        ? "date"
                        : "text"
                  }
                  step={kind === "number" ? "0.01" : undefined}
                  inputMode={kind === "number" ? "decimal" : undefined}
                  placeholder={
                    filter.column === "closingPeriod"
                      ? "YYYY-MM"
                      : kind === "number"
                        ? "0,00"
                        : "Valor..."
                  }
                  value={filter.value}
                  onChange={(e) =>
                    updateFilter(filter.id, { value: e.target.value })
                  }
                  aria-label={`Valor filtro ${index + 1}`}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => removeFilter(filter.id)}
                  aria-label={`Eliminar filtro ${index + 1}`}
                >
                  <X />
                </Button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
