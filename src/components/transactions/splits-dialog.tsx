"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Check, Plus, Scissors, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import {
  DialogCard,
  DialogCardBody,
  DialogCardError,
  DialogCardFooter,
  DialogCardHeader,
} from "@/components/ui/dialog-card";
import { FormSection } from "@/components/ui/form-layout";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { formatAmount } from "@/lib/local/adapters";
import { evaluateAmountExpression } from "@/lib/local/expressions";
import {
  computeSplitRemainder,
  distributeSplitAmounts,
  formatSplitInput,
  splitRemainderError,
} from "@/lib/local/split-math";
import {
  commitSplits,
  getSplitChildren,
  type SplitDraft,
} from "@/lib/local/transactions-ops";
import type { LocalTransaction, LocalWalletData } from "@/lib/local/types";
import { useWallet } from "@/lib/local/wallet-provider";
import { cn } from "@/lib/utils";

interface DraftRow extends SplitDraft {
  key: string;
  input: string;
}

function toDraft(child: LocalTransaction): DraftRow {
  return {
    key: child.id,
    amountMinor: Math.abs(child.amountMinor),
    input: formatSplitInput(Math.abs(child.amountMinor)),
    notes: child.notes,
    tags: [...child.tags],
    categoryName: child.categoryName,
  };
}

function syncRemainder(rows: DraftRow[], totalMinor: number): DraftRow[] {
  if (rows.length === 0) return rows;
  const remainder = computeSplitRemainder(
    totalMinor,
    rows.slice(0, -1).map((row) => row.amountMinor)
  );
  return rows.map((row, index) =>
    index === rows.length - 1
      ? {
          ...row,
          amountMinor: remainder,
          input: formatSplitInput(remainder),
        }
      : row
  );
}

export function SplitsDialog({
  open,
  onOpenChange,
  transaction,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  transaction: LocalTransaction | null;
}) {
  const { data, update } = useWallet();
  const [rows, setRows] = useState<DraftRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  const parent = transaction
    ? (data.transactions.find((t) => t.id === transaction.id) ?? transaction)
    : null;
  const totalMinor = parent ? Math.abs(parent.amountMinor) : 0;
  const currency = data.settings.currency;
  const otherMinor = rows.slice(0, Math.max(0, rows.length - 1));
  const remainderMinor = computeSplitRemainder(
    totalMinor,
    otherMinor.map((row) => row.amountMinor)
  );
  const assignedMinor = totalMinor - remainderMinor;

  function handleOpenChange(next: boolean) {
    if (next && parent) {
      const total = Math.abs(parent.amountMinor);
      const children = getSplitChildren(data.transactions, parent.id);
      const initial: DraftRow[] =
        children.length > 0
          ? children.map(toDraft)
          : [
              {
                key: crypto.randomUUID(),
                amountMinor: total,
                input: formatSplitInput(total),
                notes: "",
                tags: [],
                categoryName: parent.categoryName,
              },
            ];
      setRows(syncRemainder(initial, total));
      setError(null);
    }
    onOpenChange(next);
  }

  function updateRow(key: string, patch: Partial<DraftRow>) {
    setRows((current) =>
      current.map((row) => (row.key === key ? { ...row, ...patch } : row))
    );
  }

  function changeAmount(row: DraftRow, input: string) {
    const minor = input.trim()
      ? evaluateAmountExpression(input, currency)
      : null;
    setRows((current) => {
      const next = current.map((item) =>
        item.key === row.key
          ? {
              ...item,
              input,
              amountMinor: minor === null ? 0 : Math.abs(minor),
            }
          : item
      );
      return syncRemainder(next, totalMinor);
    });
  }

  function distributeEqually() {
    if (rows.length === 0 || totalMinor === 0) return;
    setRows((current) => {
      const amounts = distributeSplitAmounts(totalMinor, current.length);
      return current.map((row, index) => ({
        ...row,
        amountMinor: amounts[index] ?? 0,
        input: formatSplitInput(amounts[index] ?? 0),
      }));
    });
    setError(null);
  }

  function addRow() {
    setRows((current) => {
      const newRow: DraftRow = {
        key: crypto.randomUUID(),
        amountMinor: 0,
        input: "",
        notes: "",
        tags: [],
        categoryName: parent?.categoryName ?? "Sin asignar",
      };
      if (current.length === 0) return [newRow];
      const next = [
        ...current.slice(0, -1),
        newRow,
        current[current.length - 1]!,
      ];
      return syncRemainder(next, totalMinor);
    });
  }

  function removeRow(key: string) {
    setRows((current) => {
      if (current.length <= 1) return current;
      if (current[current.length - 1]?.key === key) return current;
      return syncRemainder(
        current.filter((row) => row.key !== key),
        totalMinor
      );
    });
  }

  function save() {
    if (!parent) return;
    if (rows.length < 2) {
      setError("Agregá al menos una fila para dividir el movimiento.");
      return;
    }
    const remainderError = splitRemainderError(remainderMinor);
    if (remainderError) {
      setError(
        `${remainderError} El desglose supera el total por ${formatAmount(Math.abs(remainderMinor), data.settings, currency)}.`
      );
      return;
    }
    const valid = rows.filter((row) => row.amountMinor > 0);
    if (valid.length === 0) {
      setError("Agregá al menos un desglose con monto mayor a cero.");
      return;
    }
    if (
      valid.some(
        (row) =>
          row.input.trim() &&
          evaluateAmountExpression(row.input, currency) === null
      )
    ) {
      setError("Revisá los montos ingresados.");
      return;
    }
    update((current: LocalWalletData) => ({
      ...current,
      transactions: commitSplits(
        current.transactions,
        parent.id,
        valid.map((row) => ({
          amountMinor: row.amountMinor,
          notes: row.notes,
          tags: row.tags,
          categoryName: row.categoryName,
        }))
      ),
    }));
    toast.success("Desglose guardado");
    onOpenChange(false);
  }

  function clearSplits() {
    if (!parent) return;
    update((current: LocalWalletData) => ({
      ...current,
      transactions: current.transactions
        .filter((t) => t.splitParentId !== parent.id)
        .map((t) => (t.id === parent.id ? { ...t, splitGroup: null } : t)),
    }));
    toast.success("Desglose eliminado");
    onOpenChange(false);
  }

  const categoryOptions = data.categories.map((category) => ({
    value: category.name,
    label: category.name,
  }));
  const summary = parent
    ? `${parent.payee || "Movimiento"} · ${parent.date} · Total ${formatAmount(totalMinor, data.settings, currency)}`
    : "";
  const statusText =
    remainderMinor < 0
      ? `Excedido por ${formatAmount(Math.abs(remainderMinor), data.settings, currency)}`
      : remainderMinor === 0
        ? "Completo"
        : `Resto ${formatAmount(remainderMinor, data.settings, currency)}`;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogCard className="sm:max-w-2xl">
        <DialogCardHeader title="Desglosar movimiento" description={summary} />
        {error ? <DialogCardError>{error}</DialogCardError> : null}

        <DialogCardBody>
          <FormSection title="Distribución">
            <div className="bg-muted/40 flex flex-wrap items-center justify-between gap-2 rounded-lg px-3 py-2">
              <span className="text-muted-foreground text-xs">
                Asignado:{" "}
                <strong className="text-foreground tabular-nums">
                  {formatAmount(assignedMinor, data.settings, currency)}
                </strong>{" "}
                · {statusText}
              </span>
              <div className="flex flex-wrap gap-2">
                <Button size="xs" variant="outline" onClick={distributeEqually}>
                  Distribuir igual
                </Button>
                <Button size="xs" variant="outline" onClick={addRow}>
                  <Plus className="size-3.5" /> Agregar fila
                </Button>
              </div>
            </div>

            <div className="border-border/60 divide-border/60 divide-y overflow-hidden rounded-lg border">
              {rows.map((row, index) => {
                const isRemainder = index === rows.length - 1;
                return (
                  <div key={row.key} className="grid gap-2.5 p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline">{index + 1}</Badge>
                      {isRemainder ? (
                        <Badge variant="secondary">Resto</Badge>
                      ) : null}
                      <div className="w-32">
                        <Label
                          htmlFor={`split-amount-${row.key}`}
                          className="sr-only"
                        >
                          {isRemainder ? "Resto calculado" : "Monto"}
                        </Label>
                        <Input
                          id={`split-amount-${row.key}`}
                          inputMode="decimal"
                          value={row.input}
                          onChange={(e) => changeAmount(row, e.target.value)}
                          readOnly={isRemainder}
                          aria-readonly={isRemainder || undefined}
                          placeholder="0,00"
                          className={cn(
                            "text-right tabular-nums",
                            isRemainder &&
                              "bg-muted text-muted-foreground focus-visible:ring-0"
                          )}
                        />
                      </div>
                      <div className="min-w-36 flex-1">
                        <Label
                          htmlFor={`split-category-${row.key}`}
                          className="sr-only"
                        >
                          Categoría
                        </Label>
                        <SearchableSelect
                          id={`split-category-${row.key}`}
                          value={row.categoryName}
                          onChange={(v) =>
                            updateRow(row.key, { categoryName: v })
                          }
                          options={categoryOptions}
                          placeholder="Categoría"
                        />
                      </div>
                      <Button
                        size="icon-xs"
                        variant="ghost"
                        onClick={() => removeRow(row.key)}
                        aria-label="Quitar fila"
                        disabled={rows.length <= 1 || isRemainder}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Input
                        value={row.notes}
                        onChange={(e) =>
                          updateRow(row.key, { notes: e.target.value })
                        }
                        placeholder="Nota del desglose"
                        className="min-w-40 flex-1"
                        aria-label="Nota del desglose"
                      />
                      {data.tags.length > 0 ? (
                        <div
                          className="flex flex-wrap items-center gap-1.5"
                          role="group"
                          aria-label="Etiquetas del desglose"
                        >
                          {data.tags.map((tag) => {
                            const checked = row.tags.includes(tag.name);
                            return (
                              <button
                                key={tag.id}
                                type="button"
                                role="checkbox"
                                aria-checked={checked}
                                onClick={() =>
                                  updateRow(row.key, {
                                    tags: checked
                                      ? row.tags.filter(
                                          (name) => name !== tag.name
                                        )
                                      : [...row.tags, tag.name],
                                  })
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
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          </FormSection>
        </DialogCardBody>

        <DialogCardFooter className="sm:justify-between">
          <Button
            variant="ghost"
            onClick={clearSplits}
            className="order-3 sm:order-1"
          >
            <Scissors className="size-4" /> Quitar divisiones
          </Button>
          <div className="order-1 flex w-full flex-col gap-2 sm:order-2 sm:w-auto sm:flex-row">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button onClick={save}>Guardar desglose</Button>
          </div>
        </DialogCardFooter>
      </DialogCard>
    </Dialog>
  );
}
