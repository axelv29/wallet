"use client";

import { useState } from "react";
import { Check, Plus, X } from "lucide-react";
import { toast } from "sonner";

import {
  FormField,
  FormSection,
  SignToggle,
  SwitchRow,
  type TransactionSign,
} from "./transaction-form-controls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { SelectMenu } from "@/components/ui/select-menu";
import { Textarea } from "@/components/ui/textarea";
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
  type LocalAccount,
  type LocalTransaction,
  type LocalWalletData,
} from "@/lib/local/types";
import { useWallet } from "@/lib/local/wallet-provider";
import { cn } from "@/lib/utils";

export interface TransactionFormDefaults {
  date?: string;
  accountId?: string;
  amountMinor?: number;
  payee?: string;
  categoryName?: string;
}

function buildInitialFormState(
  transaction: LocalTransaction | null | undefined,
  defaults: TransactionFormDefaults | undefined,
  activeAccounts: LocalAccount[]
) {
  const amountMinor = transaction?.amountMinor ?? defaults?.amountMinor ?? 0;
  return {
    date: transaction?.date ?? defaults?.date ?? todayIso(),
    accountId:
      transaction?.accountId ??
      defaults?.accountId ??
      activeAccounts[0]?.id ??
      "",
    payee: transaction?.payee ?? defaults?.payee ?? "",
    categoryName:
      transaction?.categoryName ?? defaults?.categoryName ?? "Sin asignar",
    sign: (amountMinor > 0 ? "income" : "expense") as TransactionSign,
    amount:
      amountMinor !== 0
        ? (Math.abs(amountMinor) / 100).toString().replace(".", ",")
        : "",
    notes: transaction?.notes ?? "",
    tags: transaction?.tags ?? [],
    excluded: transaction?.excluded ?? false,
    isReceivable: transaction?.isReceivable ?? false,
    debtor: transaction?.debtor ?? "",
    dueDate: transaction?.dueDate ?? "",
    closingPeriod: transaction?.closingPeriod ?? "auto",
    installmentsEnabled: Boolean(
      transaction?.installmentCount && transaction.installmentCount >= 2
    ),
    installmentCount: String(transaction?.installmentCount ?? 3),
    installmentStart: String(transaction?.installmentIndex ?? 1),
  };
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
  const activeAccounts = data.accounts.filter((a) => !a.archivedAt);
  const initial = buildInitialFormState(transaction, defaults, activeAccounts);
  const [date, setDate] = useState(initial.date);
  const [accountId, setAccountId] = useState(initial.accountId);
  const [payee, setPayee] = useState(initial.payee);
  const [categoryName, setCategoryName] = useState(initial.categoryName);
  const [sign, setSign] = useState<TransactionSign>(initial.sign);
  const [amount, setAmount] = useState(initial.amount);
  const [notes, setNotes] = useState(initial.notes);
  const [tags, setTags] = useState<string[]>(initial.tags);
  const [newTag, setNewTag] = useState("");
  const [excluded, setExcluded] = useState(initial.excluded);
  const [isReceivable, setIsReceivable] = useState(initial.isReceivable);
  const [debtor, setDebtor] = useState(initial.debtor);
  const [dueDate, setDueDate] = useState(initial.dueDate);
  const [closingPeriod, setClosingPeriod] = useState<string>(
    initial.closingPeriod
  );
  const [installmentsEnabled, setInstallmentsEnabled] = useState(
    initial.installmentsEnabled
  );
  const [installmentCount, setInstallmentCount] = useState(
    initial.installmentCount
  );
  const [installmentStart, setInstallmentStart] = useState(
    initial.installmentStart
  );
  const [error, setError] = useState<string | null>(null);

  const selectedAccount = activeAccounts.find((a) => a.id === accountId);
  const currency = selectedAccount?.currency ?? data.settings.currency;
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
      const nextState = buildInitialFormState(
        transaction,
        defaults,
        activeAccounts
      );
      setDate(nextState.date);
      setAccountId(nextState.accountId);
      setPayee(nextState.payee);
      setCategoryName(nextState.categoryName);
      setSign(nextState.sign);
      setAmount(nextState.amount);
      setNotes(nextState.notes);
      setTags(nextState.tags);
      setNewTag("");
      setExcluded(nextState.excluded);
      setIsReceivable(nextState.isReceivable);
      setDebtor(nextState.debtor);
      setDueDate(nextState.dueDate);
      setClosingPeriod(nextState.closingPeriod);
      setInstallmentsEnabled(nextState.installmentsEnabled);
      setInstallmentCount(nextState.installmentCount);
      setInstallmentStart(nextState.installmentStart);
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
    ? evaluateAmountExpression(amount, currency)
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

  const generatedCount = totalCount - (startValid ? startIndex : 1) + 1;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="flex max-h-[90dvh] w-[calc(100%-1.5rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg"
      >
        <DialogHeader className="border-border/60 relative shrink-0 border-b px-5 py-4 pr-14">
          <DialogTitle className="text-base font-semibold">
            {transaction ? "Editar movimiento" : "Nuevo movimiento"}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {transaction
              ? "Ajustá los datos del movimiento."
              : "Completá los datos para registrar el movimiento."}
          </DialogDescription>
          <DialogClose asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="absolute top-3 right-3"
              aria-label="Cerrar"
            >
              <X className="size-4" />
            </Button>
          </DialogClose>
        </DialogHeader>

        {error ? (
          <p
            role="alert"
            className="bg-destructive-soft text-destructive border-destructive/20 shrink-0 border-b px-5 py-2 text-xs"
          >
            {error}
          </p>
        ) : null}

        <form
          id="transaction-form"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            save();
          }}
          className="min-h-0 flex-1 overflow-y-auto px-5 py-4"
        >
          <FormSection title="Movimiento">
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Fecha" htmlFor="tx-date">
                <DatePicker id="tx-date" value={date} onChange={setDate} />
              </FormField>
              <FormField label="Tipo">
                <SignToggle value={sign} onChange={setSign} />
              </FormField>
            </div>

            <FormField
              label="Monto"
              htmlFor="tx-amount"
              hint="Acepta expresiones aritméticas simples, como 1200 + 350 o 100 * 2."
            >
              <div className="relative">
                <Input
                  id="tx-amount"
                  inputMode="decimal"
                  value={amount}
                  onChange={(event) => {
                    setAmount(event.target.value);
                    setError(null);
                  }}
                  placeholder="0,00"
                  autoComplete="off"
                  className="h-11 pr-14 text-xl font-semibold tabular-nums"
                />
                <span className="text-muted-foreground pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs font-medium">
                  {currency}
                </span>
              </div>
              {parsedMinor !== null ? (
                <p
                  className={cn(
                    "text-xs tabular-nums",
                    sign === "income" ? "text-success" : "text-destructive"
                  )}
                >
                  {formatAmount(
                    sign === "income"
                      ? Math.abs(parsedMinor)
                      : -Math.abs(parsedMinor),
                    data.settings,
                    currency
                  )}
                </p>
              ) : null}
            </FormField>

            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Cuenta" htmlFor="tx-account">
                <SearchableSelect
                  id="tx-account"
                  value={accountId}
                  onChange={(value) => {
                    setAccountId(value);
                    setClosingPeriod("auto");
                    setError(null);
                  }}
                  options={activeAccounts.map((account) => ({
                    value: account.id,
                    label: account.name,
                    hint: account.currency,
                  }))}
                  placeholder="Elegí una cuenta"
                  emptyLabel="Creá una cuenta primero"
                  className="w-full"
                />
              </FormField>
              <FormField label="Categoría" htmlFor="tx-category">
                <SearchableSelect
                  id="tx-category"
                  value={categoryName}
                  onChange={setCategoryName}
                  options={data.categories.map((category) => ({
                    value: category.name,
                    label: category.name,
                  }))}
                  placeholder="Sin asignar"
                  allowCreate
                  onCreate={addCategory}
                  className="w-full"
                />
              </FormField>
            </div>

            <FormField label="Beneficiario" htmlFor="tx-payee">
              <SearchableSelect
                id="tx-payee"
                value={payee}
                onChange={setPayee}
                options={data.payees.map((item) => ({
                  value: item.name,
                  label: item.name,
                }))}
                placeholder="Buscar o crear"
                allowCreate
                onCreate={addPayee}
                className="w-full"
              />
            </FormField>

            {card ? (
              <FormField
                label="Período de cierre"
                htmlFor="tx-closing-period"
                hint="Se calcula según la fecha y el cierre de la tarjeta. Podés forzar otro período."
              >
                <SelectMenu
                  id="tx-closing-period"
                  value={closingPeriod}
                  onChange={setClosingPeriod}
                  options={[
                    {
                      value: "auto",
                      label: `Automático (${derivedPeriod ?? "según fecha"})`,
                    },
                    ...periodOptions
                      .filter((period) => period !== derivedPeriod)
                      .map((period) => ({
                        value: period,
                        label: period,
                      })),
                  ]}
                />
              </FormField>
            ) : null}
          </FormSection>

          <FormSection title="Cuotas">
            <SwitchRow
              id="tx-installments"
              label="Pagar en cuotas"
              hint="Divide el monto en cuotas mensuales iguales."
              checked={installmentsEnabled}
              onCheckedChange={setInstallmentsEnabled}
            >
              {existingGroup.length > 0 ? (
                <p className="text-muted-foreground text-xs">
                  Actualmente {existingGroup.length} cuota(s) de{" "}
                  {existingGroup[0].installmentCount}.
                </p>
              ) : null}
              <div className="grid grid-cols-2 gap-3">
                <FormField label="Cantidad" htmlFor="tx-installment-count">
                  <Input
                    id="tx-installment-count"
                    type="number"
                    min={2}
                    max={120}
                    value={installmentCount}
                    onChange={(event) =>
                      setInstallmentCount(event.target.value)
                    }
                  />
                </FormField>
                <FormField label="Desde cuota" htmlFor="tx-installment-start">
                  <Input
                    id="tx-installment-start"
                    type="number"
                    min={1}
                    max={countValid ? totalCount : 120}
                    value={installmentStart}
                    onChange={(event) =>
                      setInstallmentStart(event.target.value)
                    }
                  />
                </FormField>
              </div>
              {perInstallment !== null && countValid ? (
                <div className="bg-muted/50 grid gap-2 rounded-lg px-3 py-2.5">
                  <p className="text-muted-foreground text-xs tabular-nums">
                    <span className="text-foreground font-medium">
                      {formatAmount(
                        sign === "income" ? perInstallment : -perInstallment,
                        data.settings,
                        currency
                      )}
                    </span>{" "}
                    por cuota · {generatedCount} a generar
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {Array.from(
                      { length: Math.min(generatedCount, 12) },
                      (_, idx) => {
                        const offset = startValid ? startIndex - 1 + idx : idx;
                        return (
                          <Badge
                            key={idx}
                            variant="secondary"
                            className="bg-card font-normal tabular-nums"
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
            </SwitchRow>
          </FormSection>

          <FormSection title="Etiquetas y notas">
            <div className="grid gap-1.5">
              <Label
                id="tx-tags-label"
                className="text-muted-foreground text-xs font-medium"
              >
                Etiquetas
              </Label>
              {data.tags.length > 0 ? (
                <div
                  role="group"
                  aria-labelledby="tx-tags-label"
                  className="flex flex-wrap gap-1.5"
                >
                  {data.tags.map((tag) => {
                    const checked = tags.includes(tag.name);
                    return (
                      <button
                        key={tag.id}
                        type="button"
                        role="checkbox"
                        aria-checked={checked}
                        onClick={() => toggleTag(tag.name)}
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
              ) : (
                <p className="text-subtle-foreground text-xs">
                  Todavía no hay etiquetas.
                </p>
              )}
              <div className="flex gap-2">
                <Input
                  value={newTag}
                  onChange={(event) => setNewTag(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      createTag();
                    }
                  }}
                  placeholder="Nueva etiqueta"
                  aria-label="Nueva etiqueta"
                  className="h-8 flex-1 text-sm"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-8"
                  onClick={createTag}
                  disabled={!newTag.trim()}
                >
                  <Plus className="size-3.5" />
                  Agregar
                </Button>
              </div>
            </div>

            <FormField label="Notas" htmlFor="tx-notes">
              <Textarea
                id="tx-notes"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                rows={2}
                placeholder="Detalle opcional"
                className="min-h-16 resize-none"
              />
            </FormField>
          </FormSection>

          <FormSection title="Opciones">
            <SwitchRow
              id="tx-receivable"
              label="Préstamo / por cobrar"
              hint="Se suma a la cobertura proyectada hasta cobrarse."
              checked={isReceivable}
              onCheckedChange={setIsReceivable}
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField label="Deudor" htmlFor="tx-debtor">
                  <Input
                    id="tx-debtor"
                    value={debtor}
                    onChange={(event) => setDebtor(event.target.value)}
                    placeholder="Nombre"
                  />
                </FormField>
                <FormField label="Vencimiento" htmlFor="tx-due">
                  <DatePicker
                    id="tx-due"
                    value={dueDate}
                    onChange={setDueDate}
                    placeholder="Sin vencimiento"
                    clearable
                  />
                </FormField>
              </div>
            </SwitchRow>
            <SwitchRow
              id="tx-excluded"
              label="Excluir de totales"
              hint="No afecta saldos ni estadísticas."
              checked={excluded}
              onCheckedChange={setExcluded}
              className="border-border/60 border-t pt-3"
            />
          </FormSection>
        </form>

        <DialogFooter className="border-border/60 bg-muted/30 mx-0 mb-0 shrink-0 flex-col gap-2 rounded-none border-t px-5 py-3 sm:flex-row sm:justify-end [&>button]:w-full sm:[&>button]:w-auto">
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
          >
            Cancelar
          </Button>
          <Button type="submit" form="transaction-form">
            {transaction ? "Guardar cambios" : "Guardar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
