"use client";

import { useState } from "react";
import { ArrowLeftRight } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatAmount } from "@/lib/local/adapters";
import { todayIso } from "@/lib/local/credit-card";
import { evaluateAmountExpression } from "@/lib/local/expressions";
import {
  convertTransferAmount,
  createTransferTransactions,
} from "@/lib/local/transfers";
import { useWallet } from "@/lib/local/wallet-provider";

export function TransferDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { data, update } = useWallet();
  const activeAccounts = data.accounts.filter((a) => !a.archivedAt);
  const firstFrom = activeAccounts[0]?.id ?? "";
  const firstTo =
    activeAccounts.find((account) => account.id !== firstFrom)?.id ?? "";

  const [date, setDate] = useState(todayIso());
  const [fromId, setFromId] = useState(firstFrom);
  const [toId, setToId] = useState(firstTo);
  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);

  const fromAccount = activeAccounts.find((a) => a.id === fromId);
  const toAccount = activeAccounts.find((a) => a.id === toId);
  const parsed = amount.trim()
    ? evaluateAmountExpression(
        amount,
        fromAccount?.currency ?? data.settings.currency
      )
    : null;
  const converted =
    fromAccount && toAccount && parsed && parsed > 0
      ? convertTransferAmount(
          fromAccount.currency,
          toAccount.currency,
          parsed,
          data.settings
        )
      : null;

  function save() {
    if (!fromAccount || !toAccount) {
      setError("Elegí cuenta de origen y destino.");
      return;
    }
    if (fromAccount.id === toAccount.id) {
      setError("Las cuentas de origen y destino deben ser distintas.");
      return;
    }
    if (!parsed || parsed <= 0) {
      setError("Ingresá un monto mayor a cero.");
      return;
    }
    if (converted === null) {
      setError(
        "Falta la tasa de cambio entre estas monedas. Configurala en Ajustes → General."
      );
      return;
    }
    const created = createTransferTransactions({
      fromAccount,
      toAccount,
      date,
      amountMinor: parsed,
      toAmountMinor: converted,
      notes: notes.trim(),
      tags: [],
    });
    update((current) => ({
      ...current,
      transactions: [...current.transactions, ...created],
    }));
    toast.success("Transferencia registrada");
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Transferencia entre cuentas</DialogTitle>
          <DialogDescription>
            Crea un movimiento negativo en la cuenta de origen y uno positivo en
            la de destino, ambos en la categoría Transferencias.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-2">
          <div className="grid gap-2">
            <Label htmlFor="transfer-date">Fecha</Label>
            <Input
              id="transfer-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label>Desde</Label>
              <Select
                value={fromId}
                onValueChange={(value) => {
                  setFromId(value);
                  if (value === toId) {
                    setToId(
                      activeAccounts.find((a) => a.id !== value)?.id ?? ""
                    );
                  }
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {activeAccounts.map((account) => (
                    <SelectItem key={account.id} value={account.id}>
                      {account.name} · {account.currency}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Hacia</Label>
              <Select value={toId} onValueChange={setToId}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {activeAccounts.map((account) => (
                    <SelectItem key={account.id} value={account.id}>
                      {account.name} · {account.currency}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="transfer-amount">
              Monto {fromAccount ? `(${fromAccount.currency})` : ""}
            </Label>
            <Input
              id="transfer-amount"
              inputMode="decimal"
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                setError(null);
              }}
              placeholder="0,00"
              autoComplete="off"
            />
            {fromAccount && toAccount && parsed && parsed > 0 ? (
              converted !== null ? (
                <p className="text-muted-foreground text-xs tabular-nums">
                  Llegan{" "}
                  {formatAmount(converted, data.settings, toAccount.currency)} a{" "}
                  {toAccount.name}.
                </p>
              ) : (
                <p className="text-warning text-xs">
                  Falta la tasa de cambio para convertir entre estas monedas.
                </p>
              )
            ) : null}
          </div>
          <div className="grid gap-2">
            <Label htmlFor="transfer-notes">Notas</Label>
            <Input
              id="transfer-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ej.: Ahorro mensual"
              autoComplete="off"
            />
          </div>
          {error ? (
            <p className="text-destructive text-sm" role="alert">
              {error}
            </p>
          ) : null}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={save}>
            <ArrowLeftRight className="size-4" /> Transferir
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
