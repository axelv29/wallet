"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Plus, Scissors, Trash2 } from "lucide-react";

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
import { formatAmount } from "@/lib/local/adapters";
import { evaluateAmountExpression } from "@/lib/local/expressions";
import {
  commitSplits,
  getSplitChildren,
  type SplitDraft,
} from "@/lib/local/transactions-ops";
import type { LocalTransaction, LocalWalletData } from "@/lib/local/types";
import { useWallet } from "@/lib/local/wallet-provider";

interface DraftRow extends SplitDraft {
  key: string;
  input: string;
}

function toDraft(child: LocalTransaction): DraftRow {
  return {
    key: child.id,
    amountMinor: Math.abs(child.amountMinor),
    input: (Math.abs(child.amountMinor) / 100).toString().replace(".", ","),
    notes: child.notes,
    tags: [...child.tags],
    categoryName: child.categoryName,
  };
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
  const assignedMinor = rows.reduce((sum, row) => sum + row.amountMinor, 0);
  const remainingMinor = totalMinor - assignedMinor;

  function handleOpenChange(next: boolean) {
    if (next && parent) {
      const children = getSplitChildren(data.transactions, parent.id);
      setRows(
        children.length > 0
          ? children.map(toDraft)
          : [
              {
                key: crypto.randomUUID(),
                amountMinor: 0,
                input: "",
                notes: "",
                tags: [],
                categoryName: parent.categoryName,
              },
            ]
      );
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
    updateRow(row.key, {
      input,
      amountMinor: minor === null ? 0 : Math.abs(minor),
    });
  }

  function distributeEqually() {
    if (rows.length === 0 || totalMinor === 0) return;
    const per = Math.floor(totalMinor / rows.length);
    setRows((current) =>
      current.map((row, index) => {
        const amountMinor =
          index === current.length - 1
            ? totalMinor - per * (current.length - 1)
            : per;
        return {
          ...row,
          amountMinor,
          input: (amountMinor / 100).toString().replace(".", ","),
        };
      })
    );
    setError(null);
  }

  function addRow() {
    setRows((current) => [
      ...current,
      {
        key: crypto.randomUUID(),
        amountMinor: 0,
        input: "",
        notes: "",
        tags: [],
        categoryName: parent?.categoryName ?? "Sin asignar",
      },
    ]);
  }

  function removeRow(key: string) {
    setRows((current) =>
      current.length <= 1 ? current : current.filter((row) => row.key !== key)
    );
  }

  function save() {
    if (!parent) return;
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
    if (assignedMinor !== totalMinor) {
      setError(
        `El desglose debe sumar ${formatAmount(totalMinor, data.settings, currency)}; falta o sobra ${formatAmount(Math.abs(remainingMinor), data.settings, currency)}.`
      );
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

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Desglosar movimiento</DialogTitle>
          <DialogDescription>
            {parent
              ? `${parent.payee || "Movimiento"} · ${parent.date} · Total ${formatAmount(totalMinor, data.settings, currency)}`
              : ""}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-3 py-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-muted-foreground text-xs">
              Asignado:{" "}
              <strong className="text-foreground tabular-nums">
                {formatAmount(assignedMinor, data.settings, currency)}
              </strong>{" "}
              ·{" "}
              {remainingMinor === 0
                ? "Completo"
                : `Restante ${formatAmount(remainingMinor, data.settings, currency)}`}
            </span>
            <div className="flex gap-2">
              <Button size="xs" variant="outline" onClick={distributeEqually}>
                Distribuir igual
              </Button>
              <Button size="xs" variant="outline" onClick={addRow}>
                <Plus className="size-3.5" /> Agregar fila
              </Button>
            </div>
          </div>

          {rows.map((row, index) => (
            <div
              key={row.key}
              className="flex flex-col gap-2 rounded-lg border p-3"
            >
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline">{index + 1}</Badge>
                <div className="w-32">
                  <Label
                    htmlFor={`split-amount-${row.key}`}
                    className="sr-only"
                  >
                    Monto
                  </Label>
                  <Input
                    id={`split-amount-${row.key}`}
                    inputMode="decimal"
                    value={row.input}
                    onChange={(e) => changeAmount(row, e.target.value)}
                    placeholder="0,00"
                    className="text-right tabular-nums"
                  />
                </div>
                <div className="min-w-36 flex-1">
                  <Label
                    htmlFor={`split-category-${row.key}`}
                    className="sr-only"
                  >
                    Categoría
                  </Label>
                  <Select
                    value={row.categoryName}
                    onValueChange={(v) =>
                      updateRow(row.key, { categoryName: v })
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {data.categories.map((category) => (
                        <SelectItem key={category.id} value={category.name}>
                          {category.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button
                  size="icon-xs"
                  variant="ghost"
                  onClick={() => removeRow(row.key)}
                  aria-label="Quitar fila"
                  disabled={rows.length <= 1}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Input
                  value={row.notes}
                  onChange={(e) =>
                    updateRow(row.key, { notes: e.target.value })
                  }
                  placeholder="Nota del desglose"
                  className="min-w-40 flex-1"
                  aria-label="Nota del desglose"
                />
                <div className="flex flex-wrap items-center gap-2">
                  {data.tags.map((tag) => (
                    <label
                      key={tag.id}
                      className="flex items-center gap-1 text-xs"
                    >
                      <Checkbox
                        checked={row.tags.includes(tag.name)}
                        onCheckedChange={(checked) =>
                          updateRow(row.key, {
                            tags: checked
                              ? [...row.tags, tag.name]
                              : row.tags.filter((name) => name !== tag.name),
                          })
                        }
                      />
                      #{tag.name}
                    </label>
                  ))}
                </div>
              </div>
            </div>
          ))}

          {error ? (
            <p className="text-destructive text-sm" role="alert">
              {error}
            </p>
          ) : null}
        </div>

        <DialogFooter className="justify-between gap-2 sm:justify-between">
          <Button variant="ghost" onClick={clearSplits}>
            <Scissors className="size-4" /> Quitar divisiones
          </Button>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button onClick={save}>Guardar desglose</Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
