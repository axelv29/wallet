"use client";

import { useState } from "react";
import { ArrowLeftRight, Check } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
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
import { SelectMenu } from "@/components/ui/select-menu";
import { formatAmount } from "@/lib/local/adapters";
import { todayIso } from "@/lib/local/credit-card";
import { evaluateAmountExpression } from "@/lib/local/expressions";
import {
  convertTransferAmount,
  createTransferTransactions,
} from "@/lib/local/transfers";
import { useWallet } from "@/lib/local/wallet-provider";
import { cn } from "@/lib/utils";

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
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const availableTags = data.tags.filter(
    (tag) => tag.name !== "Pago de tarjeta" && tag.name !== "Oculto"
  );

  const fromAccount = activeAccounts.find((a) => a.id === fromId);
  const toAccount = activeAccounts.find((a) => a.id === toId);
  const accountOptions = activeAccounts.map((account) => ({
    value: account.id,
    label: `${account.name} · ${account.currency}`,
  }));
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
      tags: selectedTags,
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
      <DialogCard className="sm:max-w-md">
        <DialogCardHeader
          title="Transferencia entre cuentas"
          description="Crea un movimiento negativo en la cuenta de origen y uno positivo en la de destino, ambos en la categoría Transferencias."
        />
        {error ? <DialogCardError>{error}</DialogCardError> : null}
        <DialogCardBody>
          <FormSection title="Transferencia">
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Fecha" htmlFor="transfer-date">
                <DatePicker
                  id="transfer-date"
                  value={date}
                  onChange={setDate}
                />
              </FormField>
              <FormField
                label={`Monto ${fromAccount ? `(${fromAccount.currency})` : ""}`}
                htmlFor="transfer-amount"
              >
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
                      {formatAmount(
                        converted,
                        data.settings,
                        toAccount.currency
                      )}{" "}
                      a {toAccount.name}.
                    </p>
                  ) : (
                    <p className="text-warning text-xs">
                      Falta la tasa de cambio para convertir entre estas
                      monedas.
                    </p>
                  )
                ) : null}
              </FormField>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Desde" htmlFor="transfer-from">
                <SelectMenu
                  id="transfer-from"
                  value={fromId}
                  onChange={(value) => {
                    setFromId(value);
                    if (value === toId) {
                      setToId(
                        activeAccounts.find((a) => a.id !== value)?.id ?? ""
                      );
                    }
                  }}
                  options={accountOptions}
                />
              </FormField>
              <FormField label="Hacia" htmlFor="transfer-to">
                <SelectMenu
                  id="transfer-to"
                  value={toId}
                  onChange={setToId}
                  options={accountOptions}
                />
              </FormField>
            </div>
          </FormSection>

          <FormSection title="Notas">
            <FormField label="Notas" htmlFor="transfer-notes">
              <Input
                id="transfer-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ej.: Ahorro mensual"
                autoComplete="off"
              />
            </FormField>
          </FormSection>

          {availableTags.length > 0 ? (
            <FormSection title="Etiquetas">
              <div
                className="flex flex-wrap items-center gap-1.5"
                role="group"
                aria-label="Etiquetas de la transferencia"
              >
                {availableTags.map((tag) => {
                  const checked = selectedTags.includes(tag.name);
                  return (
                    <button
                      key={tag.id}
                      type="button"
                      role="checkbox"
                      aria-checked={checked}
                      onClick={() =>
                        setSelectedTags((current) =>
                          checked
                            ? current.filter((name) => name !== tag.name)
                            : [...current, tag.name]
                        )
                      }
                      className={cn(
                        "focus-visible:ring-muted-foreground/20 focus-visible:ring-offset-popover inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-colors outline-none focus-visible:ring-2 focus-visible:ring-offset-1",
                        checked
                          ? "border-foreground bg-muted text-foreground"
                          : "border-border text-muted-foreground hover:border-input hover:text-foreground"
                      )}
                    >
                      <span
                        className="bg-muted-foreground size-1.5 rounded-full"
                        aria-hidden="true"
                      />
                      {tag.name}
                      {checked ? <Check className="size-3" /> : null}
                    </button>
                  );
                })}
              </div>
            </FormSection>
          ) : null}
        </DialogCardBody>
        <DialogCardFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={save}>
            <ArrowLeftRight className="size-4" /> Transferir
          </Button>
        </DialogCardFooter>
      </DialogCard>
    </Dialog>
  );
}
