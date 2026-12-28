"use client";

import { useState } from "react";
import { Check } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { SearchableSelect } from "@/components/ui/searchable-select";
import { CARD_PAYMENT_TAG, todayIso } from "@/lib/local/credit-card";
import { evaluateAmountExpression } from "@/lib/local/expressions";
import type { BulkEditPatch } from "@/lib/local/transaction-bulk";
import type {
  LocalAccount,
  LocalCategory,
  LocalSettings,
  LocalTag,
} from "@/lib/local/types";
import { cn } from "@/lib/utils";

const SYSTEM_TAGS = new Set([CARD_PAYMENT_TAG, "Oculto"]);

export function BulkEditDialog({
  open,
  onOpenChange,
  selectedCount,
  accounts,
  categories,
  tags,
  settings,
  defaultAccountId,
  onApply,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedCount: number;
  accounts: LocalAccount[];
  categories: LocalCategory[];
  tags: LocalTag[];
  settings: LocalSettings;
  defaultAccountId?: string;
  onApply: (patch: BulkEditPatch) => void;
}) {
  const [useDate, setUseDate] = useState(false);
  const [date, setDate] = useState(todayIso());
  const [useAccount, setUseAccount] = useState(false);
  const [accountId, setAccountId] = useState(
    defaultAccountId ?? accounts[0]?.id ?? ""
  );
  const [usePayee, setUsePayee] = useState(false);
  const [payee, setPayee] = useState("");
  const [useCategory, setUseCategory] = useState(false);
  const [categoryName, setCategoryName] = useState("Sin asignar");
  const [useAmount, setUseAmount] = useState(false);
  const [amount, setAmount] = useState("");
  const [sign, setSign] = useState<"expense" | "income">("expense");
  const [useNotes, setUseNotes] = useState(false);
  const [notes, setNotes] = useState("");
  const [useTags, setUseTags] = useState(false);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const userTags = tags.filter((tag) => !SYSTEM_TAGS.has(tag.name));
  const selectedAccount = accounts.find((item) => item.id === accountId);
  const currency = selectedAccount?.currency ?? settings.currency;

  function toggleTag(name: string) {
    setSelectedTags((current) =>
      current.includes(name)
        ? current.filter((tag) => tag !== name)
        : [...current, name]
    );
  }

  function save() {
    const patch: BulkEditPatch = {};
    if (useDate) {
      if (!date) {
        setError("Elegí una fecha.");
        return;
      }
      patch.date = date;
    }
    if (useAccount) {
      if (!accountId) {
        setError("Elegí una cuenta.");
        return;
      }
      patch.accountId = accountId;
    }
    if (usePayee) patch.payee = payee.trim();
    if (useCategory) patch.categoryName = categoryName.trim() || "Sin asignar";
    if (useAmount) {
      const parsed = amount.trim()
        ? evaluateAmountExpression(amount, currency)
        : null;
      if (parsed === null || parsed === 0) {
        setError("Ingresá un monto válido distinto de cero.");
        return;
      }
      patch.amountMinor =
        sign === "expense" ? -Math.abs(parsed) : Math.abs(parsed);
    }
    if (useNotes) patch.notes = notes.trim();
    if (useTags) patch.tags = selectedTags;
    if (Object.keys(patch).length === 0) {
      setError("Elegí al menos un campo para editar.");
      return;
    }
    onApply(patch);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogCard className="sm:max-w-lg">
        <DialogCardHeader
          title="Editar movimientos"
          description={`Se aplicará a ${selectedCount} movimiento(s) seleccionado(s). Solo se modifican los campos marcados.`}
        />
        {error ? <DialogCardError>{error}</DialogCardError> : null}
        <DialogCardBody>
          <FormSection title="Campos a reemplazar">
            <div className="flex items-center gap-2">
              <Checkbox
                id="bulk-use-date"
                checked={useDate}
                onCheckedChange={(checked) => setUseDate(Boolean(checked))}
              />
              <label htmlFor="bulk-use-date" className="text-sm font-medium">
                Fecha
              </label>
            </div>
            {useDate ? (
              <FormField label="Fecha" htmlFor="bulk-date">
                <DatePicker id="bulk-date" value={date} onChange={setDate} />
              </FormField>
            ) : null}

            <div className="flex items-center gap-2">
              <Checkbox
                id="bulk-use-account"
                checked={useAccount}
                onCheckedChange={(checked) => setUseAccount(Boolean(checked))}
              />
              <label htmlFor="bulk-use-account" className="text-sm font-medium">
                Cuenta
              </label>
            </div>
            {useAccount ? (
              <FormField label="Cuenta" htmlFor="bulk-account">
                <SearchableSelect
                  id="bulk-account"
                  value={accountId}
                  onChange={setAccountId}
                  options={accounts.map((account) => ({
                    value: account.id,
                    label: `${account.name} · ${account.currency}`,
                  }))}
                  placeholder="Elegí una cuenta"
                />
              </FormField>
            ) : null}

            <div className="flex items-center gap-2">
              <Checkbox
                id="bulk-use-payee"
                checked={usePayee}
                onCheckedChange={(checked) => setUsePayee(Boolean(checked))}
              />
              <label htmlFor="bulk-use-payee" className="text-sm font-medium">
                Beneficiario
              </label>
            </div>
            {usePayee ? (
              <FormField label="Beneficiario" htmlFor="bulk-payee">
                <Input
                  id="bulk-payee"
                  value={payee}
                  onChange={(e) => setPayee(e.target.value)}
                  placeholder="Nombre del beneficiario"
                  autoComplete="off"
                />
              </FormField>
            ) : null}

            <div className="flex items-center gap-2">
              <Checkbox
                id="bulk-use-category"
                checked={useCategory}
                onCheckedChange={(checked) => setUseCategory(Boolean(checked))}
              />
              <label
                htmlFor="bulk-use-category"
                className="text-sm font-medium"
              >
                Categoría
              </label>
            </div>
            {useCategory ? (
              <FormField label="Categoría" htmlFor="bulk-category-field">
                <SearchableSelect
                  id="bulk-category-field"
                  value={categoryName}
                  onChange={setCategoryName}
                  options={categories.map((category) => ({
                    value: category.name,
                    label: category.name,
                  }))}
                  placeholder="Elegí una categoría"
                />
              </FormField>
            ) : null}

            <div className="flex items-center gap-2">
              <Checkbox
                id="bulk-use-amount"
                checked={useAmount}
                onCheckedChange={(checked) => setUseAmount(Boolean(checked))}
              />
              <label htmlFor="bulk-use-amount" className="text-sm font-medium">
                Monto
              </label>
            </div>
            {useAmount ? (
              <FormField label="Monto" htmlFor="bulk-amount">
                <div className="flex flex-wrap items-center gap-2">
                  <Input
                    id="bulk-amount"
                    inputMode="decimal"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0,00"
                    className="min-w-32 flex-1 text-right tabular-nums"
                    autoComplete="off"
                  />
                  <div
                    className="flex gap-1"
                    role="group"
                    aria-label="Tipo de monto"
                  >
                    <Button
                      type="button"
                      size="xs"
                      variant={sign === "expense" ? "default" : "outline"}
                      onClick={() => setSign("expense")}
                      aria-pressed={sign === "expense"}
                    >
                      Gasto
                    </Button>
                    <Button
                      type="button"
                      size="xs"
                      variant={sign === "income" ? "default" : "outline"}
                      onClick={() => setSign("income")}
                      aria-pressed={sign === "income"}
                    >
                      Ingreso
                    </Button>
                  </div>
                </div>
              </FormField>
            ) : null}

            <div className="flex items-center gap-2">
              <Checkbox
                id="bulk-use-notes"
                checked={useNotes}
                onCheckedChange={(checked) => setUseNotes(Boolean(checked))}
              />
              <label htmlFor="bulk-use-notes" className="text-sm font-medium">
                Notas
              </label>
            </div>
            {useNotes ? (
              <FormField label="Notas" htmlFor="bulk-notes">
                <Input
                  id="bulk-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Notas"
                  autoComplete="off"
                />
              </FormField>
            ) : null}

            <div className="flex items-center gap-2">
              <Checkbox
                id="bulk-use-tags"
                checked={useTags}
                onCheckedChange={(checked) => setUseTags(Boolean(checked))}
              />
              <label htmlFor="bulk-use-tags" className="text-sm font-medium">
                Etiquetas
              </label>
            </div>
            {useTags ? (
              <FormField
                label="Etiquetas"
                hint="Reemplaza las etiquetas actuales de los movimientos seleccionados."
              >
                <div
                  className="flex flex-wrap gap-1.5"
                  role="group"
                  aria-label="Etiquetas"
                >
                  {userTags.map((tag) => {
                    const checked = selectedTags.includes(tag.name);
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
                        {tag.name}
                        {checked ? <Check className="size-3" /> : null}
                      </button>
                    );
                  })}
                </div>
              </FormField>
            ) : null}
          </FormSection>
        </DialogCardBody>
        <DialogCardFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={save}>
            Aplicar a {selectedCount} movimiento(s)
          </Button>
        </DialogCardFooter>
      </DialogCard>
    </Dialog>
  );
}
