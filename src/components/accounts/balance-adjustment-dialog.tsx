"use client";

import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import {
  DialogCard,
  DialogCardBody,
  DialogCardError,
  DialogCardFooter,
  DialogCardHeader,
} from "@/components/ui/dialog-card";
import { FormField, FormSection } from "@/components/ui/form-layout";
import { Input } from "@/components/ui/input";
import { computeWalletBalances, formatAmount } from "@/lib/local/adapters";
import { evaluateAmountExpression } from "@/lib/local/expressions";
import { todayIso } from "@/lib/local/credit-card";
import {
  newTransaction,
  type LocalAccount,
  type LocalWalletData,
} from "@/lib/local/types";
import { useWallet } from "@/lib/local/wallet-provider";

export function BalanceAdjustmentDialog({
  open,
  onOpenChange,
  account,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  account: LocalAccount;
}) {
  const { data, update } = useWallet();
  const [target, setTarget] = useState("");
  const [error, setError] = useState<string | null>(null);

  const currentMinor =
    computeWalletBalances(data).accountBalances[account.id] ?? 0;
  const targetMinor = target.trim()
    ? evaluateAmountExpression(target, account.currency)
    : null;
  const diffMinor = targetMinor !== null ? targetMinor - currentMinor : null;

  function handleOpenChange(next: boolean) {
    if (next) {
      setTarget("");
      setError(null);
    }
    onOpenChange(next);
  }

  function apply() {
    if (diffMinor === null || diffMinor === 0) {
      setError("Ingresá un saldo destino distinto del actual.");
      return;
    }
    const tx = newTransaction({
      accountId: account.id,
      date: todayIso(),
      amountMinor: diffMinor,
      payee: "Balanceo de cuenta",
      categoryName: "Ajuste de saldo",
      notes: "",
      tags: [],
      isReceivable: false,
      debtor: null,
      dueDate: null,
      receivableSettledAt: null,
      excluded: false,
      splitGroup: null,
      splitParentId: null,
      closingPeriod: null,
      amountExpression: target.trim().length > 0 ? target.trim() : null,
      installmentIndex: null,
      installmentCount: null,
      dedupeHash: null,
    });
    update((current: LocalWalletData) => ({
      ...current,
      transactions: [...current.transactions, tx],
    }));
    toast.success("Saldo ajustado");
    handleOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogCard className="sm:max-w-md">
        <DialogCardHeader
          title={`Ajustar saldo · ${account.name}`}
          description="Se crea un movimiento de «Ajuste de saldo» con la diferencia para que el saldo quede exacto."
        />
        {error ? <DialogCardError>{error}</DialogCardError> : null}
        <DialogCardBody>
          <FormSection title="Saldo">
            <div className="bg-muted/40 flex items-center justify-between rounded-lg px-3 py-2 text-sm">
              <span className="text-muted-foreground">Saldo actual</span>
              <span className="font-medium tabular-nums">
                {formatAmount(currentMinor, data.settings, account.currency)}
              </span>
            </div>
            <FormField
              label="Saldo destino"
              htmlFor="adjust-target"
              hint="Acepta expresiones como 12500 + 300."
            >
              <Input
                id="adjust-target"
                inputMode="decimal"
                value={target}
                onChange={(e) => {
                  setTarget(e.target.value);
                  setError(null);
                }}
                placeholder="0,00 o una expresión"
                autoComplete="off"
              />
            </FormField>
            {diffMinor !== null && diffMinor !== 0 ? (
              <div className="border-border/60 flex items-center justify-between rounded-lg border px-3 py-2 text-sm">
                <span className="text-muted-foreground">
                  Movimiento a crear
                </span>
                <span
                  className={
                    diffMinor > 0
                      ? "text-success font-medium tabular-nums"
                      : "text-destructive font-medium tabular-nums"
                  }
                >
                  {diffMinor > 0 ? "+" : ""}
                  {formatAmount(diffMinor, data.settings, account.currency)}
                </span>
              </div>
            ) : null}
          </FormSection>
        </DialogCardBody>
        <DialogCardFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={apply}>Aplicar ajuste</Button>
        </DialogCardFooter>
      </DialogCard>
    </Dialog>
  );
}
