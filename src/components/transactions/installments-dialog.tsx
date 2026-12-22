"use client";

import { toast } from "sonner";
import { CalendarClock, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatAmount, getAccountCurrency } from "@/lib/local/adapters";
import { getInstallmentGroup } from "@/lib/local/transactions-ops";
import type { LocalTransaction, LocalWalletData } from "@/lib/local/types";
import { useWallet } from "@/lib/local/wallet-provider";

export function InstallmentsDialog({
  open,
  onOpenChange,
  transaction,
  onEditTransaction,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  transaction: LocalTransaction | null;
  onEditTransaction?: (tx: LocalTransaction) => void;
}) {
  const { data, update } = useWallet();
  const group = transaction ? getInstallmentGroup(data, transaction) : [];
  const totalMinor = group.reduce((sum, tx) => sum + tx.amountMinor, 0);

  function removeGroup() {
    if (!transaction) return;
    const target = transaction.splitGroup;
    if (!target) return;
    update((current: LocalWalletData) => ({
      ...current,
      transactions: current.transactions.filter((t) => t.splitGroup !== target),
    }));
    toast.success("Grupo de cuotas eliminado");
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Detalle de cuotas</DialogTitle>
          <DialogDescription>
            {group.length > 0
              ? `${group.length} cuota(s) · Total ${formatAmount(totalMinor, data.settings)}`
              : "Este movimiento no pertenece a un grupo de cuotas."}
          </DialogDescription>
        </DialogHeader>

        <div className="flex max-h-80 flex-col gap-2 overflow-y-auto py-2">
          {group.map((tx, index) => (
            <button
              key={tx.id}
              type="button"
              onClick={() => {
                if (onEditTransaction) {
                  onOpenChange(false);
                  onEditTransaction(tx);
                }
              }}
              className="hover:bg-muted/50 flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left"
            >
              <div className="flex flex-col gap-0.5">
                <span className="flex items-center gap-2 text-sm font-medium">
                  <Badge variant="outline">
                    {index + 1}/{tx.installmentCount ?? group.length}
                  </Badge>
                  {tx.payee || "Sin beneficiario"}
                </span>
                <span className="text-muted-foreground flex items-center gap-1 text-xs tabular-nums">
                  <CalendarClock className="size-3" /> {tx.date} ·{" "}
                  {data.accounts.find((a) => a.id === tx.accountId)?.name ??
                    "Cuenta eliminada"}
                </span>
              </div>
              <span className="font-semibold tabular-nums">
                {formatAmount(
                  tx.amountMinor,
                  data.settings,
                  getAccountCurrency(data, tx.accountId)
                )}
              </span>
            </button>
          ))}
        </div>

        <DialogFooter className="justify-between gap-2 sm:justify-between">
          {transaction?.splitGroup ? (
            <Button variant="destructive" onClick={removeGroup}>
              <Trash2 className="size-4" /> Eliminar grupo
            </Button>
          ) : (
            <span />
          )}
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cerrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
