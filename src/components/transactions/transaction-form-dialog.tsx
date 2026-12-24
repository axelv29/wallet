"use client";

import { useState } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { formatAmount } from "@/lib/local/adapters";
import { DEFAULT_TAG_COLOR } from "@/lib/design/palette";
import {
  getClosingPeriodKey,
  isCreditCard,
  listCardSchedule,
  todayIso,
} from "@/lib/local/credit-card";
import { evaluateAmountExpression } from "@/lib/local/expressions";
import {
  addMonthsToIsoDate,
  generateInstallments,
  getInstallmentGroup,
} from "@/lib/local/transactions-ops";
import {
  newTransaction,
  type LocalTransaction,
  type LocalWalletData,
} from "@/lib/local/types";
import { useWallet } from "@/lib/local/wallet-provider";

export interface TransactionFormDefaults {
  date?: string;
  accountId?: string;
  amountMinor?: number;
  payee?: string;
  categoryName?: string;
}

export function TransactionFormDialog({
  open,
  onOpenChange,
  transaction,
  defaults,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  transaction?: LocalTransaction | null;
  defaults?: TransactionFormDefaults;
}) {
  const { data, update } = useWallet();
  const [date, setDate] = useState(todayIso());
  const [accountId, setAccountId] = useState("");
  const [payee, setPayee] = useState("");
  const [categoryName, setCategoryName] = useState("Sin asignar");
  const [sign, setSign] = useState<"expense" | "income">("expense");
  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [newTag, setNewTag] = useState("");
  const [excluded, setExcluded] = useState(false);
  const [isReceivable, setIsReceivable] = useState(false);
  const [debtor, setDebtor] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [closingPeriod, setClosingPeriod] = useState<string>("auto");
  const [installmentsEnabled, setInstallmentsEnabled] = useState(false);
  const [installmentCount, setInstallmentCount] = useState("3");
  const [installmentStart, setInstallmentStart] = useState("1");
  const [error, setError] = useState<string | null>(null);

  const activeAccounts = data.accounts.filter((a) => !a.archivedAt);
  const selectedAccount = activeAccounts.find((a) => a.id === accountId);
  const card =
    selectedAccount && isCreditCard(selectedAccount) ? selectedAccount : null;
  const derivedPeriod = card && date ? getClosingPeriodKey(date, card) : null;
  const periodOptions = card
    ? listCardSchedule(card, derivedPeriod ?? todayIso().slice(0, 7), 4).map(
        (s) => s.period
      )
    : [];

  function handleOpenChange(next: boolean) {
    if (next) {
      const tx = transaction;
      setDate(tx?.date ?? defaults?.date ?? todayIso());
      setAccountId(
        tx?.accountId ?? defaults?.accountId ?? activeAccounts[0]?.id ?? ""
      );
      setPayee(tx?.payee ?? defaults?.payee ?? "");
      setCategoryName(
        tx?.categoryName ?? defaults?.categoryName ?? "Sin asignar"
      );
      const initial = tx?.amountMinor ?? defaults?.amountMinor ?? 0;
      setSign(initial > 0 ? "income" : "expense");
      setAmount(
        initial !== 0
          ? (Math.abs(initial) / 100).toString().replace(".", ",")
          : ""
      );
      setNotes(tx?.notes ?? "");
      setTags(tx?.tags ?? []);
      setNewTag("");
      setExcluded(tx?.excluded ?? false);
      setIsReceivable(tx?.isReceivable ?? false);
      setDebtor(tx?.debtor ?? "");
      setDueDate(tx?.dueDate ?? "");
      setClosingPeriod(tx?.closingPeriod ?? "auto");
      setInstallmentsEnabled(
        Boolean(tx?.installmentCount && tx.installmentCount >= 2)
      );
      setInstallmentCount(String(tx?.installmentCount ?? 3));
      setInstallmentStart(String(tx?.installmentIndex ?? 1));
      setError(null);
    }
    onOpenChange(next);
  }

  function addPayee(label: string) {
    const name = label.trim();
    if (!name) return;
    update((current: LocalWalletData) =>
      current.payees.some((p) => p.name === name)
        ? current
        : {
            ...current,
            payees: [...current.payees, { id: crypto.randomUUID(), name }],
          }
    );
    setPayee(name);
  }

  function addCategory(label: string) {
    const name = label.trim();
    if (!name) return;
    update((current: LocalWalletData) =>
      current.categories.some((c) => c.name === name)
        ? current
        : {
            ...current,
            categories: [
              ...current.categories,
              { id: crypto.randomUUID(), name, icon: "tag" },
            ],
          }
    );
    setCategoryName(name);
  }

  function toggleTag(name: string) {
    setTags((current) =>
      current.includes(name)
        ? current.filter((t) => t !== name)
        : [...current, name]
    );
  }

  function createTag() {
    const name = newTag.trim();
    if (!name) return;
    update((current: LocalWalletData) =>
      current.tags.some((t) => t.name === name)
        ? current
        : {
            ...current,
            tags: [
              ...current.tags,
              { id: crypto.randomUUID(), name, color: DEFAULT_TAG_COLOR },
            ],
          }
    );
    if (!tags.includes(name)) setTags((current) => [...current, name]);
    setNewTag("");
  }

  const parsedMinor = amount.trim()
    ? evaluateAmountExpression(
        amount,
        selectedAccount?.currency ?? data.settings.currency
      )
    : null;
  const existingGroup = transaction
    ? getInstallmentGroup(data, transaction)
    : [];
  const totalCount = Number(installmentCount);
  const startIndex = Number(installmentStart);
  const countValid =
    Number.isInteger(totalCount) && totalCount >= 2 && totalCount <= 120;
  const startValid =
    Number.isInteger(startIndex) && startIndex >= 1 && startIndex <= totalCount;
  const perInstallment =
    countValid && parsedMinor !== null
      ? Math.floor(Math.abs(parsedMinor) / totalCount)
      : null;

  function save() {
    if (!accountId) {
      setError("Seleccioná una cuenta.");
      return;
    }
    if (parsedMinor === null || parsedMinor === 0) {
      setError("Ingresá un monto válido (acepta expresiones como 1200 + 350).");
      return;
    }
    if (installmentsEnabled && (!countValid || !startValid)) {
      setError("Cantidad de cuotas o cuota inicial inválida (2 a 120).");
      return;
    }
    const amountMinor =
      sign === "income" ? Math.abs(parsedMinor) : -Math.abs(parsedMinor);
    const resolvedPeriod =
      card && closingPeriod !== "auto" ? closingPeriod : null;
    const base: Omit<LocalTransaction, "id" | "createdAt" | "updatedAt"> = {
      accountId,
      date,
      amountMinor,
      payee: payee.trim(),
      categoryName: categoryName.trim() || "Sin asignar",
      notes: notes.trim(),
      tags,
      excluded,
      isReceivable,
      debtor: isReceivable ? debtor.trim() || null : null,
      dueDate: isReceivable && dueDate ? dueDate : null,
      receivableSettledAt: null,
      splitGroup: null,
      splitParentId: null,
      closingPeriod: resolvedPeriod,
      amountExpression: amount.trim() ? amount.trim() : null,
      installmentIndex: null,
      installmentCount: null,
      dedupeHash: null,
    };
    const now = new Date().toISOString();

    update((current: LocalWalletData) => {
      const withoutOldGroup = transaction
        ? current.transactions.filter(
            (tx) =>
              tx.id !== transaction.id &&
              !(
                existingGroup.length > 0 &&
                tx.splitGroup === existingGroup[0].splitGroup
              )
          )
        : current.transactions;

      if (installmentsEnabled) {
        const generated = generateInstallments(base, totalCount, startIndex);
        return { ...current, transactions: [...withoutOldGroup, ...generated] };
      }

      if (transaction) {
        const updated: LocalTransaction = {
          ...transaction,
          ...base,
          updatedAt: now,
        };
        return {
          ...current,
          transactions: [...withoutOldGroup, updated],
        };
      }
      return {
        ...current,
        transactions: [...withoutOldGroup, newTransaction(base)],
      };
    });
    toast.success(
      installmentsEnabled
        ? `${totalCount - startIndex + 1} cuotas creadas`
        : transaction
          ? "Movimiento actualizado"
          : "Movimiento creado"
    );
    handleOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {transaction ? "Editar movimiento" : "Nuevo movimiento"}
          </DialogTitle>
          <DialogDescription>
            Montos negativos = gasto, positivos = ingreso. Acepta expresiones
            aritméticas.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-2">
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="tx-date">Fecha</Label>
              <Input
                id="tx-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label>Cuenta</Label>
              <SearchableSelect
                value={accountId}
                onChange={(v) => {
                  setAccountId(v);
                  setClosingPeriod("auto");
                }}
                options={activeAccounts.map((a) => ({
                  value: a.id,
                  label: a.name,
                  hint: a.currency,
                }))}
                placeholder="Elegí una cuenta"
                emptyLabel="Creá una cuenta primero"
                className="w-full"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label>Beneficiario</Label>
              <SearchableSelect
                value={payee}
                onChange={setPayee}
                options={data.payees.map((p) => ({
                  value: p.name,
                  label: p.name,
                }))}
                placeholder="Buscar o crear"
                allowCreate
                onCreate={addPayee}
                className="w-full"
              />
            </div>
            <div className="grid gap-2">
              <Label>Categoría</Label>
              <SearchableSelect
                value={categoryName}
                onChange={setCategoryName}
                options={data.categories.map((c) => ({
                  value: c.name,
                  label: c.name,
                }))}
                placeholder="Sin asignar"
                allowCreate
                onCreate={addCategory}
                className="w-full"
              />
            </div>
          </div>

          <div className="grid gap-2">
            <Label>Tipo</Label>
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant={sign === "expense" ? "default" : "outline"}
                onClick={() => setSign("expense")}
              >
                Gasto
              </Button>
              <Button
                type="button"
                size="sm"
                variant={sign === "income" ? "default" : "outline"}
                onClick={() => setSign("income")}
              >
                Ingreso
              </Button>
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="tx-amount">Monto</Label>
            <Input
              id="tx-amount"
              inputMode="decimal"
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                setError(null);
              }}
              placeholder="0,00 o 100 + 50 * 2"
              autoComplete="off"
            />
            {parsedMinor !== null ? (
              <p className="text-muted-foreground text-xs tabular-nums">
                {formatAmount(
                  sign === "income"
                    ? Math.abs(parsedMinor)
                    : -Math.abs(parsedMinor),
                  data.settings,
                  selectedAccount?.currency ?? data.settings.currency
                )}
              </p>
            ) : null}
          </div>

          {card ? (
            <div className="grid gap-2">
              <Label>Período de cierre</Label>
              <Select value={closingPeriod} onValueChange={setClosingPeriod}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="auto">
                    Automático ({derivedPeriod ?? "según fecha"})
                  </SelectItem>
                  {periodOptions
                    .filter((p) => p !== derivedPeriod)
                    .map((p) => (
                      <SelectItem key={p} value={p}>
                        {p}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}

          <div className="rounded-lg border px-3 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="space-y-0.5">
                <Label htmlFor="tx-installments">Pagar en cuotas</Label>
                <p className="text-muted-foreground text-xs">
                  {existingGroup.length > 0 && installmentsEnabled
                    ? `Actualmente ${existingGroup.length} cuota(s) de ${existingGroup[0].installmentCount}.`
                    : "Divide el monto en cuotas mensuales."}
                </p>
              </div>
              <Switch
                id="tx-installments"
                checked={installmentsEnabled}
                onCheckedChange={setInstallmentsEnabled}
              />
            </div>
            {installmentsEnabled ? (
              <div className="mt-3 grid gap-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="grid gap-1.5">
                    <Label htmlFor="tx-installment-count">Cantidad</Label>
                    <Input
                      id="tx-installment-count"
                      type="number"
                      min={2}
                      max={120}
                      value={installmentCount}
                      onChange={(e) => setInstallmentCount(e.target.value)}
                    />
                  </div>
                  <div className="grid gap-1.5">
                    <Label htmlFor="tx-installment-start">Desde cuota</Label>
                    <Input
                      id="tx-installment-start"
                      type="number"
                      min={1}
                      max={countValid ? totalCount : 120}
                      value={installmentStart}
                      onChange={(e) => setInstallmentStart(e.target.value)}
                    />
                  </div>
                </div>
                {perInstallment !== null && countValid ? (
                  <div className="space-y-1.5">
                    <p className="text-muted-foreground text-xs tabular-nums">
                      {formatAmount(
                        sign === "income" ? perInstallment : -perInstallment,
                        data.settings,
                        selectedAccount?.currency ?? data.settings.currency
                      )}{" "}
                      por cuota ·{" "}
                      {totalCount - (startValid ? startIndex : 1) + 1} a generar
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {Array.from(
                        {
                          length: Math.min(
                            totalCount - (startValid ? startIndex : 1) + 1,
                            12
                          ),
                        },
                        (_, idx) => {
                          const offset = startValid
                            ? startIndex - 1 + idx
                            : idx;
                          return (
                            <Badge
                              key={idx}
                              variant="secondary"
                              className="text-[10px]"
                            >
                              {startValid ? startIndex + idx : idx + 1} ·{" "}
                              {addMonthsToIsoDate(date, offset).slice(0, 7)}
                            </Badge>
                          );
                        }
                      )}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>

          <div className="grid gap-2">
            <Label>Etiquetas</Label>
            <div className="flex flex-wrap gap-1.5">
              {data.tags.map((tag) => {
                const checked = tags.includes(tag.name);
                return (
                  <label
                    key={tag.id}
                    className="flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs"
                    style={
                      checked
                        ? {
                            borderColor: tag.color,
                            backgroundColor: `${tag.color}1a`,
                          }
                        : undefined
                    }
                  >
                    <Checkbox
                      checked={checked}
                      onCheckedChange={() => toggleTag(tag.name)}
                      className="size-3.5"
                    />
                    {tag.name}
                  </label>
                );
              })}
            </div>
            <div className="flex gap-2">
              <Input
                value={newTag}
                onChange={(e) => setNewTag(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    createTag();
                  }
                }}
                placeholder="Nueva etiqueta"
                className="h-8 text-xs"
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={createTag}
              >
                Agregar
              </Button>
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="tx-notes">Notas</Label>
            <Textarea
              id="tx-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="Detalle opcional"
            />
          </div>

          <div className="flex items-center justify-between rounded-lg border px-3 py-2">
            <div className="space-y-0.5">
              <Label htmlFor="tx-receivable">Préstamo / por cobrar</Label>
              <p className="text-muted-foreground text-xs">
                Se suma a la cobertura proyectada hasta cobrarse.
              </p>
            </div>
            <Switch
              id="tx-receivable"
              checked={isReceivable}
              onCheckedChange={setIsReceivable}
            />
          </div>

          {isReceivable ? (
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-2">
                <Label htmlFor="tx-debtor">Deudor</Label>
                <Input
                  id="tx-debtor"
                  value={debtor}
                  onChange={(e) => setDebtor(e.target.value)}
                  placeholder="Nombre"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="tx-due">Vencimiento</Label>
                <Input
                  id="tx-due"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>
            </div>
          ) : null}

          <div className="flex items-center justify-between rounded-lg border px-3 py-2">
            <div className="space-y-0.5">
              <Label htmlFor="tx-excluded">Excluir de totales</Label>
              <p className="text-muted-foreground text-xs">
                No affecta saldos ni estadísticas.
              </p>
            </div>
            <Switch
              id="tx-excluded"
              checked={excluded}
              onCheckedChange={setExcluded}
            />
          </div>

          {error ? (
            <p className="text-destructive text-sm" role="alert">
              {error}
            </p>
          ) : null}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={save}>Guardar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
