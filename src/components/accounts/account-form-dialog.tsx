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
import { FormField, FormSection, SwitchRow } from "@/components/ui/form-layout";
import { Input } from "@/components/ui/input";
import { SelectMenu } from "@/components/ui/select-menu";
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
  const currencyOptions = supportedCurrencies.map((cur) => ({
    value: cur,
    label: cur,
  }));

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
      <DialogCard className="sm:max-w-md">
        <DialogCardHeader
          title={account ? "Editar cuenta" : "Nueva cuenta"}
          description={
            isCreditCard
              ? "Configurá día de cierre y vencimiento para seguir los ciclos."
              : "Saldo inicial y moneda nativa de la cuenta."
          }
        />
        {error ? <DialogCardError>{error}</DialogCardError> : null}
        <DialogCardBody>
          <FormSection title="Cuenta">
            <FormField label="Nombre" htmlFor="account-name">
              <Input
                id="account-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej.: Visa, Banco, Efectivo"
                autoComplete="off"
              />
            </FormField>
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Tipo" htmlFor="account-type">
                <SelectMenu
                  id="account-type"
                  value={type}
                  onChange={setType}
                  options={typeOptions}
                />
              </FormField>
              <FormField label="Moneda" htmlFor="account-currency">
                <SelectMenu
                  id="account-currency"
                  value={currency}
                  onChange={setCurrency}
                  options={currencyOptions}
                />
              </FormField>
            </div>
          </FormSection>

          <FormSection title="Saldo y opciones">
            <FormField
              label="Saldo inicial"
              htmlFor="account-balance"
              hint="Se usa como punto de partida para calcular el saldo actual."
            >
              <Input
                id="account-balance"
                inputMode="decimal"
                value={balance}
                onChange={(e) => setBalance(e.target.value)}
                placeholder="0,00"
                autoComplete="off"
              />
            </FormField>
            {isCreditCard ? (
              <div className="grid grid-cols-2 gap-3">
                <FormField
                  label="Día de cierre"
                  htmlFor="account-closing"
                  hint="Día del mes en que cierra el ciclo; si cae fin de semana, se corre al siguiente día hábil."
                >
                  <Input
                    id="account-closing"
                    type="number"
                    min={1}
                    max={31}
                    value={closingDay}
                    onChange={(e) => setClosingDay(e.target.value)}
                  />
                </FormField>
                <FormField
                  label="Día de vencimiento"
                  htmlFor="account-due"
                  hint="Día del mes en que vence el pago; también se ajusta al siguiente día hábil."
                >
                  <Input
                    id="account-due"
                    type="number"
                    min={1}
                    max={31}
                    value={dueDay}
                    onChange={(e) => setDueDay(e.target.value)}
                  />
                </FormField>
              </div>
            ) : null}
            <SwitchRow
              id="account-excluded"
              label="Excluir de totales"
              hint="No suma al patrimonio ni a estadísticas."
              checked={excluded}
              onCheckedChange={setExcluded}
            />
          </FormSection>
        </DialogCardBody>
        <DialogCardFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={save}>Guardar</Button>
        </DialogCardFooter>
      </DialogCard>
    </Dialog>
  );
}
