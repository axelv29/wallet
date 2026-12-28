"use client";

import { useMemo, useState } from "react";
import { Check, ChevronsUpDown, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export interface SelectOption {
  value: string;
  label: string;
  hint?: string;
}

interface SearchableSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: readonly SelectOption[];
  placeholder?: string;
  emptyLabel?: string;
  allowCreate?: boolean;
  onCreate?: (label: string) => void;
  disabled?: boolean;
  className?: string;
  id?: string;
}

export function SearchableSelect({
  value,
  onChange,
  options,
  placeholder = "Seleccionar…",
  emptyLabel = "Sin resultados",
  allowCreate = false,
  onCreate,
  disabled = false,
  className,
  id,
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const normalized = query.trim().toLowerCase();

  const filtered = useMemo(
    () =>
      normalized
        ? options.filter(
            (o) =>
              o.label.toLowerCase().includes(normalized) ||
              o.hint?.toLowerCase().includes(normalized)
          )
        : options,
    [options, normalized]
  );

  const current = options.find((o) => o.value === value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          className={cn(
            "focus-visible:border-muted-foreground/50 focus-visible:ring-muted-foreground/15 w-full justify-between font-normal focus-visible:ring-2",
            className
          )}
        >
          <span className={cn("truncate", !current && "text-muted-foreground")}>
            {current?.label || value || placeholder}
          </span>
          <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[--radix-popover-trigger-width] p-0"
        align="start"
      >
        <div className="p-2">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar…"
            className="h-8"
            autoFocus
          />
        </div>
        <div className="max-h-60 overflow-y-auto px-1 pb-1">
          {filtered.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => {
                onChange(option.value);
                setOpen(false);
                setQuery("");
              }}
              className="hover:bg-accent flex w-full items-center justify-between rounded-sm px-2 py-1.5 text-left text-sm"
            >
              <span className="truncate">{option.label}</span>
              <div className="flex items-center gap-2">
                {option.hint && (
                  <span className="text-muted-foreground text-xs">
                    {option.hint}
                  </span>
                )}
                <Check
                  className={cn(
                    "size-4 shrink-0",
                    option.value === value ? "opacity-100" : "opacity-0"
                  )}
                />
              </div>
            </button>
          ))}
          {filtered.length === 0 && !allowCreate && (
            <p className="text-muted-foreground px-2 py-4 text-center text-sm">
              {emptyLabel}
            </p>
          )}
          {allowCreate &&
            query.trim() &&
            !options.some((o) => o.label.toLowerCase() === normalized) && (
              <button
                type="button"
                onClick={() => {
                  onCreate?.(query.trim());
                  setOpen(false);
                  setQuery("");
                }}
                className="text-primary hover:bg-accent flex w-full items-center gap-2 rounded-sm px-2 py-2 text-left text-sm"
              >
                <Plus className="size-4" />
                Crear «{query.trim()}»
              </button>
            )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
