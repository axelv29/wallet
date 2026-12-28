"use client";

import { toast } from "sonner";
import { CalendarClock, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import {
  DialogCard,
  DialogCardBody,
  DialogCardFooter,
  DialogCardHeader,
} from "@/components/ui/dialog-card";
import { FormSection } from "@/components/ui/form-layout";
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
  const summary =
    group.length > 0
      ? `${group.length} cuota(s) · Total ${formatAmount(totalMinor, data.settings)}`
      : "Este movimiento no pertenece a un grupo de cuotas.";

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
      <DialogCard className="sm:max-w-xl">
        <DialogCardHeader title="Detalle de cuotas" description={summary} />
        <DialogCardBody>
          <FormSection title="Cuotas">
            <p className="text-muted-foreground text-xs tabular-nums">
              {summary}
            </p>
            {group.length > 0 ? (
              <div className="border-border/60 divide-border/60 divide-y overflow-hidden rounded-lg border">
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
                    className="hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:ring-muted-foreground/20 flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset"
                  >
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <span className="flex min-w-0 items-center gap-2 text-sm font-medium">
                        <Badge variant="outline">
                          {index + 1}/{tx.installmentCount ?? group.length}
                        </Badge>
                        <span className="truncate">
                          {tx.payee || "Sin beneficiario"}
                        </span>
                      </span>
                      <span className="text-muted-foreground flex items-center gap-1 text-xs tabular-nums">
                        <CalendarClock className="size-3" /> {tx.date} ·{" "}
                        {data.accounts.find((a) => a.id === tx.accountId)
                          ?.name ?? "Cuenta eliminada"}
                      </span>
                    </div>
                    <span className="shrink-0 text-sm font-semibold tabular-nums">
                      {formatAmount(
                        tx.amountMinor,
                        data.settings,
                        getAccountCurrency(data, tx.accountId)
                      )}
                    </span>
                  </button>
                ))}
              </div>
            ) : null}
          </FormSection>
        </DialogCardBody>
        <DialogCardFooter className="sm:justify-between">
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
        </DialogCardFooter>
      </DialogCard>
    </Dialog>
  );
}
