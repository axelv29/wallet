"use client";

import { useEffect, useRef } from "react";
import { Columns3, List, Search, SlidersHorizontal } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  isSearchShortcut,
  isSearchShortcutBlocked,
} from "@/lib/domain/keyboard";
import type { TransactionGroupMode } from "@/lib/local/transaction-filters";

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

export function TransactionsToolbar({
  search,
  onSearchChange,
  showFilters,
  onToggleFilters,
  filterCount,
  columns,
  onToggleColumn,
  groupBy,
  onGroupByChange,
  rowCount,
  showFilterButton = true,
}: {
  search: string;
  onSearchChange: (value: string) => void;
  showFilters: boolean;
  onToggleFilters: () => void;
  filterCount: number;
  columns: Record<string, boolean>;
  onToggleColumn: (key: string, checked: boolean) => void;
  groupBy: TransactionGroupMode;
  onGroupByChange: (mode: TransactionGroupMode) => void;
  rowCount: number;
  showFilterButton?: boolean;
}) {
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (
        !isSearchShortcut(event.key, event.ctrlKey, event.metaKey, event.altKey)
      )
        return;
      if (isSearchShortcutBlocked(event.target)) return;
      event.preventDefault();
      searchRef.current?.focus();
      searchRef.current?.select();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative min-w-44 flex-1">
        <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
        <Input
          ref={searchRef}
          id="transactions-search"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              if (search) onSearchChange("");
              e.currentTarget.blur();
            }
          }}
          placeholder="Buscar movimientos..."
          className="pl-8"
          aria-label="Buscar movimientos"
          aria-keyshortcuts="Control+K Meta+K"
        />
      </div>
      {showFilterButton ? (
        <Button
          variant={showFilters ? "secondary" : "outline"}
          onClick={onToggleFilters}
        >
          <SlidersHorizontal className="size-4" /> Filtros
          {filterCount > 0 ? (
            <Badge variant="default" className="ml-1">
              {filterCount}
            </Badge>
          ) : null}
        </Button>
      ) : null}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline">
            <List className="size-4" /> Agrupar
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>Agrupar movimientos</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuRadioGroup
            value={groupBy}
            onValueChange={(value) =>
              onGroupByChange(value as TransactionGroupMode)
            }
          >
            <DropdownMenuRadioItem value="period">
              Por período de cierre / mes
            </DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="none">
              Sin agrupar
            </DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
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
                onToggleColumn(key, Boolean(checked))
              }
            >
              {label}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <Badge variant="secondary" className="tabular-nums">
        {rowCount}
      </Badge>
    </div>
  );
}
