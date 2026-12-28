"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Archive,
  ArrowUpRight,
  CalendarClock,
  CreditCard,
  Pencil,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/layout/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import {
  DialogCard,
  DialogCardBody,
  DialogCardFooter,
  DialogCardHeader,
} from "@/components/ui/dialog-card";
import { computeWalletBalances, formatAmount } from "@/lib/local/adapters";
import { isCreditCard } from "@/lib/local/credit-card";
import type { LocalAccount, LocalSettings } from "@/lib/local/types";
import { useWallet } from "@/lib/local/wallet-provider";
import { AccountFormDialog } from "./account-form-dialog";
import { BalanceAdjustmentDialog } from "./balance-adjustment-dialog";
import { CreditCardScheduleDialog } from "./credit-card-schedule-dialog";

const TYPE_LABELS: Record<string, string> = {
  liquid: "Líquida",
  cash: "Efectivo",
  debit: "Débito",
  credit_card: "Tarjeta de crédito",
  other: "Otra",
};

export function AccountsView() {
  const { data, update } = useWallet();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<LocalAccount | null>(null);
  const [adjusting, setAdjusting] = useState<LocalAccount | null>(null);
  const [schedule, setSchedule] = useState<LocalAccount | null>(null);
  const [deleting, setDeleting] = useState<LocalAccount | null>(null);
  const [showArchived, setShowArchived] = useState(false);

  const balances = useMemo(() => computeWalletBalances(data), [data]);
  const active = data.accounts.filter((a) => !a.archivedAt);
  const archived = data.accounts.filter((a) => Boolean(a.archivedAt));
  const cards = active.filter((a) => a.type === "credit_card");
  const others = active.filter((a) => a.type !== "credit_card");

  function toggleArchive(account: LocalAccount) {
    const archivedAt = account.archivedAt ? null : new Date().toISOString();
    update((current) => ({
      ...current,
      accounts: current.accounts.map((a) =>
        a.id === account.id
          ? { ...a, archivedAt, updatedAt: new Date().toISOString() }
          : a
      ),
    }));
    toast.success(archivedAt ? "Cuenta archivada" : "Cuenta restaurada");
  }

  function removeAccount(account: LocalAccount) {
    const hasTxs = data.transactions.some((tx) => tx.accountId === account.id);
    if (hasTxs) {
      toast.error(
        "La cuenta tiene movimientos: archivala para conservar el historial."
      );
      setDeleting(null);
      return;
    }
    update((current) => ({
      ...current,
      accounts: current.accounts.filter((a) => a.id !== account.id),
    }));
    setDeleting(null);
    toast.success("Cuenta eliminada");
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Cuentas"
        description="Saldos, tarjetas y ciclos de cierre."
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="size-4" />
            Nueva cuenta
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="Patrimonio neto"
          value={formatAmount(balances.netWorthMinor, data.settings)}
        />
        <SummaryCard
          label="Líquidos y tarjetas"
          value={formatAmount(balances.totalMinor, data.settings)}
        />
        <SummaryCard
          label="Por cobrar"
          value={formatAmount(balances.receivablesMinor, data.settings)}
        />
        <SummaryCard
          label="Saldo inicial"
          value={formatAmount(balances.initialMinor, data.settings)}
        />
      </div>

      {active.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="Todavía no hay cuentas"
          description="Creá tu primera cuenta o importá un backup de la v1 para arrancar con tus saldos y movimientos."
          action={
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus className="size-4" />
              Crear cuenta
            </Button>
          }
        />
      ) : (
        <div className="space-y-6">
          <AccountGroup
            title="Cuentas"
            accounts={others}
            balances={balances.accountBalances}
            settings={data.settings}
            onEdit={(acc) => {
              setEditing(acc);
              setFormOpen(true);
            }}
            onAdjust={setAdjusting}
            onArchive={toggleArchive}
            onDelete={setDeleting}
            txCounts={data.transactions}
          />
          <AccountGroup
            title="Tarjetas de crédito"
            accounts={cards}
            balances={balances.accountBalances}
            settings={data.settings}
            onEdit={(acc) => {
              setEditing(acc);
              setFormOpen(true);
            }}
            onAdjust={setAdjusting}
            onSchedule={setSchedule}
            onArchive={toggleArchive}
            onDelete={setDeleting}
            txCounts={data.transactions}
          />
        </div>
      )}

      {archived.length > 0 ? (
        <div className="space-y-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowArchived((v) => !v)}
          >
            <Archive className="size-4" />
            {showArchived
              ? `Ocultar archivadas (${archived.length})`
              : `Ver archivadas (${archived.length})`}
          </Button>
          {showArchived ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {archived.map((account) => (
                <Card key={account.id} className="opacity-75">
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2 text-base">
                      {account.name}
                      <Badge variant="secondary">Archivada</Badge>
                    </CardTitle>
                    <CardDescription>
                      {account.customType ??
                        TYPE_LABELS[account.type] ??
                        account.type}{" "}
                      · {account.currency}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex items-center gap-2">
                    <Button
                      size="xs"
                      variant="outline"
                      onClick={() => toggleArchive(account)}
                    >
                      <RotateCcw className="size-3.5" />
                      Restaurar
                    </Button>
                    <Button
                      size="xs"
                      variant="ghost"
                      onClick={() => {
                        setEditing(account);
                        setFormOpen(true);
                      }}
                    >
                      <Pencil className="size-3.5" />
                      Editar
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {formOpen ? (
        <AccountFormDialog
          key={editing?.id ?? "new"}
          open={formOpen}
          onOpenChange={setFormOpen}
          account={editing}
        />
      ) : null}
      {adjusting ? (
        <BalanceAdjustmentDialog
          open={Boolean(adjusting)}
          onOpenChange={(v) => !v && setAdjusting(null)}
          account={adjusting}
        />
      ) : null}
      {schedule ? (
        <CreditCardScheduleDialog
          open={Boolean(schedule)}
          onOpenChange={(v) => !v && setSchedule(null)}
          account={schedule}
        />
      ) : null}
      <Dialog
        open={Boolean(deleting)}
        onOpenChange={(v) => !v && setDeleting(null)}
      >
        <DialogCard className="sm:max-w-sm">
          <DialogCardHeader
            title="Eliminar cuenta"
            description={`¿Eliminar «${deleting?.name}»? Esta acción no se puede deshacer.`}
          />
          <DialogCardBody className="text-muted-foreground py-4 text-sm leading-relaxed">
            ¿Eliminar «{deleting?.name}»? Esta acción no se puede deshacer.
          </DialogCardBody>
          <DialogCardFooter>
            <Button variant="outline" onClick={() => setDeleting(null)}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={() => deleting && removeAccount(deleting)}
            >
              Eliminar
            </Button>
          </DialogCardFooter>
        </DialogCard>
      </Dialog>
    </div>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-card shadow-card rounded-xl border px-4 py-3.5">
      <p className="text-muted-foreground text-sm font-medium">{label}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight tabular-nums">
        {value}
      </p>
    </div>
  );
}

function AccountGroup({
  title,
  accounts,
  balances,
  settings,
  txCounts,
  onEdit,
  onAdjust,
  onSchedule,
  onArchive,
  onDelete,
}: {
  title: string;
  accounts: LocalAccount[];
  balances: Record<string, number>;
  settings: LocalSettings;
  txCounts: { accountId: string }[];
  onEdit: (account: LocalAccount) => void;
  onAdjust: (account: LocalAccount) => void;
  onSchedule?: (account: LocalAccount) => void;
  onArchive: (account: LocalAccount) => void;
  onDelete: (account: LocalAccount) => void;
}) {
  if (accounts.length === 0) return null;
  return (
    <section className="space-y-2.5">
      <h2 className="px-0.5 text-base font-semibold">{title}</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {accounts.map((account) => {
          const balance = balances[account.id] ?? 0;
          const card = isCreditCard(account);
          const txCount = txCounts.filter(
            (tx) => tx.accountId === account.id
          ).length;
          return (
            <Card
              key={account.id}
              className="hover:shadow-raised transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5"
            >
              <CardHeader className="pb-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 space-y-0.5">
                    <CardTitle className="flex items-center gap-2">
                      {card ? (
                        <CreditCard className="text-subtle-foreground size-4 shrink-0" />
                      ) : null}
                      <span className="truncate">{account.name}</span>
                    </CardTitle>
                    <CardDescription>
                      {account.customType ??
                        TYPE_LABELS[account.type] ??
                        account.type}{" "}
                      · {account.currency}
                    </CardDescription>
                  </div>
                  {account.excluded ? (
                    <Badge variant="secondary">Excluida</Badge>
                  ) : null}
                </div>
              </CardHeader>
              <CardContent className="space-y-3 pt-1">
                <div>
                  <p
                    className={
                      balance < 0
                        ? "text-destructive text-xl font-semibold tabular-nums"
                        : "text-xl font-semibold tabular-nums"
                    }
                  >
                    {formatAmount(balance, settings, account.currency)}
                  </p>
                  <p className="text-muted-foreground mt-0.5 text-xs">
                    Inicial:{" "}
                    {formatAmount(
                      account.balanceMinor,
                      settings,
                      account.currency
                    )}
                    {card
                      ? ` · Cierra día ${account.cardClosingDay} hábil / Vence día ${account.cardDueDay} hábil`
                      : ""}
                  </p>
                </div>
                <div className="border-border/70 flex flex-wrap items-center gap-1.5 border-t pt-2.5">
                  {card && onSchedule ? (
                    <Button
                      size="xs"
                      variant="outline"
                      onClick={() => onSchedule(account)}
                    >
                      <CalendarClock className="size-3.5" />
                      Ciclos
                    </Button>
                  ) : null}
                  <Button
                    size="xs"
                    variant="outline"
                    onClick={() => onAdjust(account)}
                  >
                    <SlidersHorizontal className="size-3.5" />
                    Ajustar
                  </Button>
                  <Button
                    size="icon-xs"
                    variant="ghost"
                    aria-label={`Editar ${account.name}`}
                    onClick={() => onEdit(account)}
                  >
                    <Pencil className="size-3.5" />
                  </Button>
                  <Button
                    size="icon-xs"
                    variant="ghost"
                    aria-label={`Archivar ${account.name}`}
                    onClick={() => onArchive(account)}
                  >
                    <Archive className="size-3.5" />
                  </Button>
                  <Button
                    size="icon-xs"
                    variant="ghost"
                    aria-label={`Eliminar ${account.name}`}
                    onClick={() => onDelete(account)}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                  <Button size="xs" variant="ghost" asChild className="ml-auto">
                    <Link href={`/transactions?accountId=${account.id}`}>
                      {txCount === 0 ? (
                        <>
                          <Wallet className="size-3.5" />
                          Sin movimientos
                        </>
                      ) : (
                        <>
                          {txCount} mov.
                          <ArrowUpRight className="size-3.5" />
                        </>
                      )}
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
