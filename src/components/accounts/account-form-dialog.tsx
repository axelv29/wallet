"use client";

import { useState } from "react";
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
import { Switch } from "@/components/ui/switch";
import { supportedCurrencies, type SupportedCurrency } from "@/config/brand";
import { parseAmountToMinor } from "@/lib/money";
import { newAccount, type LocalAccount } from "@/lib/local/types";
import { useWallet } from "@/lib/local/wallet-provider";

const BASE_TYPES = [
  { value: "liquid", label: "Líquida" },
  { value: "cash", label: "Efectivo" },
  { value: "debit", label: "Débito" },
  { value: "credit_card", label: "Tarjeta de crédito" },
  { value: "other", label: "Otra" },
] as const;

export function AccountFormDialog({
  open,
  onOpenChange,
  account,
  defaultType,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  account?: LocalAccount | null;
  defaultType?: string;
}) {
  const { data, update } = useWallet();
  const initialType = account?.customType
    ? `custom:${account.customType}`
    : (account?.type ?? defaultType ?? "liquid");
  const [name, setName] = useState(account?.name ?? "");
  const [type, setType] = useState<string>(initialType);
  const [currency, setCurrency] = useState<string>(
    account?.currency ?? data.settings.currency
  );
  const [balance, setBalance] = useState(
    account ? (account.balanceMinor / 100).toString().replace(".", ",") : "0"
  );
  const [excluded, setExcluded] = useState(account?.excluded ?? false);
  const [closingDay, setClosingDay] = useState(
    account?.cardClosingDay?.toString() ?? "5"
  );
  const [dueDay, setDueDay] = useState(account?.cardDueDay?.toString() ?? "20");
  const [error, setError] = useState<string | null>(null);

  const isCreditCard = type === "credit_card";
  const typeOptions = [
    ...BASE_TYPES,
    ...data.accountTypes.map((t) => ({
      value: `custom:${t.label}`,
      label: t.label,
    })),
  ];

  function handleOpenChange(next: boolean) {
    if (next) {
      setName(account?.name ?? "");
      setType(
        account?.customType
          ? `custom:${account.customType}`
          : (account?.type ?? defaultType ?? "liquid")
      );
      setCurrency(account?.currency ?? data.settings.currency);
      setBalance(
        account
          ? (account.balanceMinor / 100).toString().replace(".", ",")
          : "0"
      );
      setExcluded(account?.excluded ?? false);
      setClosingDay(account?.cardClosingDay?.toString() ?? "5");
      setDueDay(account?.cardDueDay?.toString() ?? "20");
      setError(null);
    }
    onOpenChange(next);
  }

  function save() {
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Escribí un nombre para la cuenta.");
      return;
    }
    const balanceMinor = parseAmountToMinor(
      balance,
      currency as SupportedCurrency
    );
    if (balanceMinor === null) {
      setError("Saldo inicial inválido.");
      return;
    }
    const cd = isCreditCard ? Number(closingDay) : null;
    const dd = isCreditCard ? Number(dueDay) : null;
    if (
      isCreditCard &&
      (!Number.isInteger(cd) ||
        !Number.isInteger(dd) ||
        (cd as number) < 1 ||
        (cd as number) > 31 ||
        (dd as number) < 1 ||
        (dd as number) > 31)
    ) {
      setError("Días de cierre y vencimiento deben estar entre 1 y 31.");
      return;
    }

    const resolvedType = type.startsWith("custom:")
      ? "other"
      : (type as LocalAccount["type"]);
    const resolvedCustomType = type.startsWith("custom:")
      ? type.slice("custom:".length)
      : null;
    const now = new Date().toISOString();

    update((current) => {
      if (account) {
        return {
          ...current,
          accounts: current.accounts.map((a) =>
            a.id === account.id
              ? {
                  ...a,
                  name: trimmed,
                  type: resolvedType,
                  customType: resolvedCustomType,
                  currency: currency as LocalAccount["currency"],
                  balanceMinor,
                  excluded,
                  cardClosingDay: cd,
                  cardDueDay: dd,
                  updatedAt: now,
                }
              : a
          ),
        };
      }
      return {
        ...current,
        accounts: [
          ...current.accounts,
          newAccount({
            name: trimmed,
            type: resolvedType,
            customType: resolvedCustomType,
            currency: currency as LocalAccount["currency"],
            balanceMinor,
            excluded,
            archivedAt: null,
            cardClosingDay: cd,
            cardDueDay: dd,
          }),
        ],
      };
    });
    toast.success(account ? "Cuenta actualizada" : "Cuenta creada");
    handleOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {account ? "Editar cuenta" : "Nueva cuenta"}
          </DialogTitle>
          <DialogDescription>
            {isCreditCard
              ? "Configurá día de cierre y vencimiento para seguir los ciclos."
              : "Saldo inicial y moneda nativa de la cuenta."}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-2">
          <div className="grid gap-2">
            <Label htmlFor="account-name">Nombre</Label>
            <Input
              id="account-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej.: Visa, Banco, Efectivo"
              autoComplete="off"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label>Tipo</Label>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {typeOptions.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Moneda</Label>
              <Select value={currency} onValueChange={setCurrency}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {supportedCurrencies.map((cur) => (
                    <SelectItem key={cur} value={cur}>
                      {cur}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="account-balance">Saldo inicial</Label>
            <Input
              id="account-balance"
              inputMode="decimal"
              value={balance}
              onChange={(e) => setBalance(e.target.value)}
              placeholder="0,00"
              autoComplete="off"
            />
          </div>
          {isCreditCard ? (
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-2">
                <Label htmlFor="account-closing">Día de cierre</Label>
                <Input
                  id="account-closing"
                  type="number"
                  min={1}
                  max={31}
                  value={closingDay}
                  onChange={(e) => setClosingDay(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="account-due">Día de vencimiento</Label>
                <Input
                  id="account-due"
                  type="number"
                  min={1}
                  max={31}
                  value={dueDay}
                  onChange={(e) => setDueDay(e.target.value)}
                />
              </div>
            </div>
          ) : null}
          <div className="flex items-center justify-between rounded-lg border px-3 py-2">
            <div className="space-y-0.5">
              <Label htmlFor="account-excluded">Excluir de totales</Label>
              <p className="text-muted-foreground text-xs">
                No suma al patrimonio ni a estadísticas.
              </p>
            </div>
            <Switch
              id="account-excluded"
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
