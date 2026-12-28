"use client";

import {
  CalendarClock,
  Copy,
  Ellipsis,
  Eye,
  EyeOff,
  HandCoins,
  Pencil,
  Scissors,
  Trash,
  Undo2,
  type LucideIcon,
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
import type {
  InlineTransactionValue,
  TransactionInlineField,
} from "@/lib/local/transaction-inline";
import type { LocalTransaction } from "@/lib/local/types";

const MENU_ICON_STROKE_WIDTH = 1.75;

function MenuIcon({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <Icon
      className="size-4"
      strokeWidth={MENU_ICON_STROKE_WIDTH}
      aria-hidden="true"
    />
  );
}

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
    rawValue: InlineTransactionValue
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
          <Ellipsis strokeWidth={MENU_ICON_STROKE_WIDTH} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => handlers.onEdit(tx)}>
          <MenuIcon icon={Pencil} />
          Editar
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => handlers.onDuplicate(tx)}>
          <MenuIcon icon={Copy} />
          Duplicar
        </DropdownMenuItem>
        {tx.isReceivable ? (
          <DropdownMenuItem onSelect={() => handlers.onToggleReceivable(tx)}>
            <MenuIcon icon={tx.receivableSettledAt ? Undo2 : HandCoins} />
            {tx.receivableSettledAt ? "Revertir cobro" : "Cobrar préstamo"}
          </DropdownMenuItem>
        ) : null}
        {installmentGroupOf(tx) ? (
          <DropdownMenuItem onSelect={() => handlers.onShowInstallments(tx)}>
            <MenuIcon icon={CalendarClock} />
            Ver cuotas
          </DropdownMenuItem>
        ) : null}
        {!tx.splitParentId &&
        !installmentGroupOf(tx) &&
        !tx.splitGroup?.startsWith("transfer-") ? (
          <DropdownMenuItem onSelect={() => handlers.onSplit(tx)}>
            <MenuIcon icon={Scissors} />
            Dividir
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem onSelect={() => handlers.onToggleExcluded(tx)}>
          <MenuIcon icon={tx.excluded ? Eye : EyeOff} />
          {tx.excluded ? "Incluir" : "Excluir"}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onSelect={() => handlers.onDelete(tx)}
        >
          <MenuIcon icon={Trash} />
          Eliminar
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
