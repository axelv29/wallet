"use client";

import { useState } from "react";
import { Check } from "lucide-react";

import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import type { LocalAccount } from "@/lib/local/types";
import { cn } from "@/lib/utils";

export function InlineAccountCell({
  accountId,
  accounts,
  onSave,
}: {
  accountId: string;
  accounts: LocalAccount[];
  onSave: (accountId: string) => boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const current = accounts.find((account) => account.id === accountId);
  const normalized = query.trim().toLowerCase();
  const matching = accounts.filter(
    (account) => !normalized || account.name.toLowerCase().includes(normalized)
  );

  function choose(id: string) {
    if (id !== accountId) onSave(id);
    setOpen(false);
    setQuery("");
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setQuery("");
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          title="Cuenta · Clic para editar"
          className="hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:ring-ring/40 block w-full truncate rounded px-0.5 text-left focus-visible:ring-2 focus-visible:outline-none"
        >
          {current?.name ?? "Cuenta eliminada"}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64 space-y-2 p-2">
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar cuenta..."
          aria-label="Buscar cuenta"
          className="h-8"
          autoFocus
        />
        <div
          role="listbox"
          aria-label="Cuentas"
          className="max-h-56 overflow-y-auto"
        >
          {matching.length === 0 ? (
            <p className="text-muted-foreground px-2 py-1.5 text-xs">
              Sin cuentas
            </p>
          ) : (
            matching.map((account) => {
              const selected = account.id === accountId;
              return (
                <button
                  key={account.id}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => choose(account.id)}
                  className={cn(
                    "hover:bg-muted focus-visible:bg-muted text-popover-foreground flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-sm outline-none",
                    selected && "bg-muted"
                  )}
                >
                  <span className="truncate">
                    {account.name}{" "}
                    <span className="text-muted-foreground text-xs">
                      {account.currency}
                    </span>
                  </span>
                  {selected ? <Check className="size-3.5" /> : null}
                </button>
              );
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
