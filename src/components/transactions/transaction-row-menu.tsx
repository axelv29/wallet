"use client";

import {
  CalendarClock,
  Copy,
  Eye,
  EyeOff,
  HandCoins,
  MoreHorizontal,
  Pencil,
  Scissors,
  Trash2,
  Undo2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { installmentGroupOf } from "@/lib/local/transactions-ops";
import type { TransactionInlineField } from "@/lib/local/transaction-inline";
import type { LocalTransaction } from "@/lib/local/types";

export interface TransactionRowHandlers {
  onEdit: (tx: LocalTransaction) => void;
  onDuplicate: (tx: LocalTransaction) => void;
  onToggleReceivable: (tx: LocalTransaction) => void;
  onShowInstallments: (tx: LocalTransaction) => void;
  onSplit: (tx: LocalTransaction) => void;
  onToggleExcluded: (tx: LocalTransaction) => void;
  onDelete: (tx: LocalTransaction) => void;
  onInlineUpdate: (
    tx: LocalTransaction,
    field: TransactionInlineField,
    rawValue: string
  ) => boolean;
}

export function TransactionRowMenu({
  tx,
  handlers,
}: {
  tx: LocalTransaction;
  handlers: TransactionRowHandlers;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label="Opciones del movimiento"
        >
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => handlers.onEdit(tx)}>
          <Pencil />
          Editar
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => handlers.onDuplicate(tx)}>
          <Copy />
          Duplicar
        </DropdownMenuItem>
        {tx.isReceivable ? (
          <DropdownMenuItem onSelect={() => handlers.onToggleReceivable(tx)}>
            {tx.receivableSettledAt ? <Undo2 /> : <HandCoins />}
            {tx.receivableSettledAt ? "Revertir cobro" : "Cobrar préstamo"}
          </DropdownMenuItem>
        ) : null}
        {installmentGroupOf(tx) ? (
          <DropdownMenuItem onSelect={() => handlers.onShowInstallments(tx)}>
            <CalendarClock />
            Ver cuotas
          </DropdownMenuItem>
        ) : null}
        {!tx.splitParentId &&
        !installmentGroupOf(tx) &&
        !tx.splitGroup?.startsWith("transfer-") ? (
          <DropdownMenuItem onSelect={() => handlers.onSplit(tx)}>
            <Scissors />
            Dividir
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem onSelect={() => handlers.onToggleExcluded(tx)}>
          {tx.excluded ? <Eye /> : <EyeOff />}
          {tx.excluded ? "Incluir" : "Excluir"}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onSelect={() => handlers.onDelete(tx)}
        >
          <Trash2 />
          Eliminar
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
