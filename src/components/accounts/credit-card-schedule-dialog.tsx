"use client";

import { useMemo, useState } from "react";
import { CalendarClock, CheckCircle2, Trash2 } from "lucide-react";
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
import { formatAmount } from "@/lib/local/adapters";
import {
  addMonths,
  CARD_PAYMENT_TAG,
  currentMonth,
  getBillingPeriods,
  getCardSchedule,
  getClosingPeriodTotal,
  getClosingStatus,
  getPaymentTotal,
  isCreditCard,
  listCardSchedule,
  todayIso,
} from "@/lib/local/credit-card";
import { evaluateAmountExpression } from "@/lib/local/expressions";
import {
  newTransaction,
  type LocalAccount,
  type LocalTransaction,
} from "@/lib/local/types";
import { useWallet } from "@/lib/local/wallet-provider";

export function CreditCardScheduleDialog({
  open,
  onOpenChange,
  account,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  account: LocalAccount;
}) {
  const { data, update } = useWallet();
  const [payPeriod, setPayPeriod] = useState<string | null>(null);
  const [confirmCancelPeriod, setConfirmCancelPeriod] = useState<string | null>(
    null
  );

  const periods = useMemo(() => {
    const generated = isCreditCard(account)
      ? listCardSchedule(account, addMonths(currentMonth(), 2), 7).map(
          (s) => s.period
        )
      : [];
    const fromTxs = getBillingPeriods(account, data.transactions);
    return [...new Set([...generated, ...fromTxs])].sort().reverse();
  }, [account, data.transactions]);

  const rows = periods.map((period) => {
    const schedule = getCardSchedule(account, period);
    const status = getClosingStatus(
      period,
      account,
      data.transactions,
      data.settings.excludedBalanceCats
    );
    const total = getClosingPeriodTotal(
      period,
      account,
      data.transactions,
      data.settings.excludedBalanceCats
    );
    const paid = getPaymentTotal(period, account, data.transactions);
    return {
      period,
      schedule,
      status,
      total,
      paid,
      remaining: Math.max(0, Math.abs(total) - paid),
    };
  });

  function cancelPayments(period: string) {
    update((current) => {
      const groups = new Set(
        current.transactions
          .filter(
            (tx) =>
              tx.accountId === account.id &&
              tx.closingPeriod === period &&
              tx.tags.includes(CARD_PAYMENT_TAG) &&
              tx.splitGroup
          )
          .map((tx) => tx.splitGroup as string)
      );
      return {
        ...current,
        transactions: current.transactions.filter((tx) => {
          if (tx.splitGroup && groups.has(tx.splitGroup)) return false;
          if (
            tx.accountId === account.id &&
            tx.closingPeriod === period &&
            tx.tags.includes(CARD_PAYMENT_TAG)
          ) {
            return false;
          }
          return true;
        }),
      };
    });
    toast.success("Pagos del período cancelados");
    setConfirmCancelPeriod(null);
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Ciclos de {account.name}</DialogTitle>
            <DialogDescription>
              Cierre día {account.cardClosingDay ?? "—"} · Vencimiento día{" "}
              {account.cardDueDay ?? "—"}. Los pagos se vinculan al período de
              cierre.
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-[60vh] space-y-2 overflow-y-auto py-2">
            {rows.length === 0 ? (
              <p className="text-muted-foreground py-6 text-center text-sm">
                Configurá día de cierre y vencimiento en la cuenta para ver los
                ciclos.
              </p>
            ) : (
              rows.map((row) => (
                <div
                  key={row.period}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2.5"
                >
                  <div className="space-y-0.5">
                    <p className="flex items-center gap-2 font-medium">
                      <CalendarClock className="text-muted-foreground size-4" />
                      {row.period}
                      {row.status.status === "paid" ? (
                        <CheckCircle2 className="size-4 text-emerald-600" />
                      ) : null}
                    </p>
                    <p className="text-muted-foreground text-xs">
                      {row.status.label}
                      {row.status.detail ? ` · ${row.status.detail}` : ""}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="text-right text-sm tabular-nums">
                      <p className="font-medium">
                        {formatAmount(
                          row.total,
                          data.settings,
                          account.currency
                        )}
                      </p>
                      {row.paid > 0 ? (
                        <p className="text-muted-foreground text-xs">
                          Pagado{" "}
                          {formatAmount(
                            row.paid,
                            data.settings,
                            account.currency
                          )}
                          {row.remaining > 0
                            ? ` · Restan ${formatAmount(
                                row.remaining,
                                data.settings,
                                account.currency
                              )}`
                            : ""}
                        </p>
                      ) : null}
                    </div>
                    {row.remaining > 0 && row.schedule ? (
                      <Button
                        size="xs"
                        onClick={() => {
                          onOpenChange(false);
                          setPayPeriod(row.period);
                        }}
                      >
                        Pagar
                      </Button>
                    ) : null}
                    {row.paid > 0 ? (
                      <Button
                        size="icon-xs"
                        variant="ghost"
                        aria-label={`Cancelar pagos de ${row.period}`}
                        onClick={() => setConfirmCancelPeriod(row.period)}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    ) : null}
                  </div>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>

      <PaymentDialog
        period={payPeriod}
        account={account}
        onClose={() => setPayPeriod(null)}
      />

      <Dialog
        open={Boolean(confirmCancelPeriod)}
        onOpenChange={(v) => !v && setConfirmCancelPeriod(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Cancelar pagos</DialogTitle>
            <DialogDescription>
              Se eliminarán los pagos y multas del período {confirmCancelPeriod}{" "}
              y se revertirá el débito en la cuenta de origen.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setConfirmCancelPeriod(null)}
            >
              Volver
            </Button>
            <Button
              variant="destructive"
              onClick={() =>
                confirmCancelPeriod && cancelPayments(confirmCancelPeriod)
              }
            >
              Eliminar pagos
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function PaymentDialog({
  period,
  account,
  onClose,
}: {
  period: string | null;
  account: LocalAccount;
  onClose: () => void;
}) {
  const { data, update } = useWallet();
  const [paymentType, setPaymentType] = useState<"total" | "partial">("total");
  const [partialAmount, setPartialAmount] = useState("");
  const [sourceId, setSourceId] = useState<string>("");
  const [applyFine, setApplyFine] = useState(false);
  const [fineAmount, setFineAmount] = useState("");
  const [payee, setPayee] = useState("");
  const [notes, setNotes] = useState("Pago de tarjeta");
  const [error, setError] = useState<string | null>(null);

  const sourceAccounts = data.accounts.filter(
    (a) => !a.archivedAt && a.id !== account.id && a.type !== "credit_card"
  );
  const effectiveSource = sourceId || sourceAccounts[0]?.id || "other";
  const effectivePayee =
    payee ||
    sourceAccounts.find((a) => a.id === effectiveSource)?.name ||
    "Pago TC";

  const debtMinor = period
    ? Math.abs(
        getClosingPeriodTotal(
          period,
          account,
          data.transactions,
          data.settings.excludedBalanceCats
        )
      )
    : 0;
  const paidMinor = period
    ? getPaymentTotal(period, account, data.transactions)
    : 0;
  const remainingMinor = Math.max(0, debtMinor - paidMinor);
  const isOverdue =
    period &&
    getClosingStatus(
      period,
      account,
      data.transactions,
      data.settings.excludedBalanceCats
    ).status === "overdue";

  const amountMinor =
    paymentType === "total"
      ? remainingMinor
      : (evaluateAmountExpression(partialAmount, account.currency) ?? 0);
  const fineMinor =
    applyFine && isOverdue
      ? (evaluateAmountExpression(fineAmount, account.currency) ?? 0)
      : 0;

  function handleOpenChange(next: boolean) {
    if (!next) {
      setPaymentType("total");
      setPartialAmount("");
      setSourceId("");
      setApplyFine(Boolean(isOverdue));
      setFineAmount("");
      setPayee("");
      setNotes("Pago de tarjeta");
      setError(null);
      onClose();
    }
  }

  function confirm() {
    if (!period) return;
    if (amountMinor <= 0) {
      setError("Ingresá un monto de pago mayor a cero.");
      return;
    }
    if (fineMinor < 0) {
      setError("La multa no puede ser negativa.");
      return;
    }
    const today = todayIso();
    const groupId = `pago-${crypto.randomUUID().slice(0, 8)}`;

    function makeTx(
      input: Omit<LocalTransaction, "id" | "createdAt" | "updatedAt">
    ) {
      return newTransaction(input);
    }

    update((current) => {
      const next: LocalTransaction[] = [...current.transactions];
      next.push(
        makeTx({
          accountId: account.id,
          date: today,
          amountMinor,
          payee: effectivePayee,
          categoryName: "Pagos",
          notes,
          tags: [CARD_PAYMENT_TAG],
          isReceivable: false,
          debtor: null,
          dueDate: null,
          receivableSettledAt: null,
          excluded: false,
          splitGroup: groupId,
          splitParentId: null,
          closingPeriod: period,
          amountExpression:
            paymentType === "partial" ? partialAmount.trim() || null : null,
          installmentIndex: null,
          installmentCount: null,
          dedupeHash: null,
        })
      );
      if (fineMinor > 0) {
        next.push(
          makeTx({
            accountId: account.id,
            date: today,
            amountMinor: fineMinor,
            payee: effectivePayee,
            categoryName: "Pagos",
            notes: "Multa por pago fuera de fecha",
            tags: [CARD_PAYMENT_TAG],
            isReceivable: false,
            debtor: null,
            dueDate: null,
            receivableSettledAt: null,
            excluded: false,
            splitGroup: groupId,
            splitParentId: null,
            closingPeriod: period,
            amountExpression: null,
            installmentIndex: null,
            installmentCount: null,
            dedupeHash: null,
          })
        );
      }
      if (effectiveSource !== "other" && effectiveSource !== account.id) {
        next.push(
          makeTx({
            accountId: effectiveSource,
            date: today,
            amountMinor: -(amountMinor + fineMinor),
            payee: account.name,
            categoryName: "Pagos",
            notes: `Pago TC ${account.name}`,
            tags: [CARD_PAYMENT_TAG],
            isReceivable: false,
            debtor: null,
            dueDate: null,
            receivableSettledAt: null,
            excluded: false,
            splitGroup: groupId,
            splitParentId: null,
            closingPeriod: null,
            amountExpression: null,
            installmentIndex: null,
            installmentCount: null,
            dedupeHash: null,
          })
        );
      }
      return { ...current, transactions: next };
    });
    toast.success("Pago registrado");
    handleOpenChange(false);
  }

  return (
    <Dialog open={Boolean(period)} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Pagar ciclo {period}</DialogTitle>
          <DialogDescription>
            {account.name} · Deuda{" "}
            {formatAmount(debtMinor, data.settings, account.currency)}
            {paidMinor > 0
              ? ` · Pagado ${formatAmount(paidMinor, data.settings, account.currency)}`
              : ""}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-2">
          <div className="bg-muted/50 flex items-center justify-between rounded-lg px-3 py-2 text-sm">
            <span className="text-muted-foreground">Restante</span>
            <span className="font-medium tabular-nums">
              {formatAmount(remainingMinor, data.settings, account.currency)}
            </span>
          </div>
          <div className="grid gap-2">
            <Label>Tipo de pago</Label>
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant={paymentType === "total" ? "default" : "outline"}
                onClick={() => {
                  setPaymentType("total");
                  setError(null);
                }}
              >
                Total
              </Button>
              <Button
                type="button"
                size="sm"
                variant={paymentType === "partial" ? "default" : "outline"}
                onClick={() => {
                  setPaymentType("partial");
                  setPartialAmount(
                    remainingMinor > 0
                      ? (remainingMinor / 100).toString().replace(".", ",")
                      : ""
                  );
                  setError(null);
                }}
              >
                Parcial
              </Button>
            </div>
          </div>
          {paymentType === "partial" ? (
            <div className="grid gap-2">
              <Label htmlFor="cc-pay-amount">Monto a pagar</Label>
              <Input
                id="cc-pay-amount"
                inputMode="decimal"
                value={partialAmount}
                onChange={(e) => setPartialAmount(e.target.value)}
                placeholder="0,00"
                autoComplete="off"
              />
            </div>
          ) : null}
          <div className="grid gap-2">
            <Label>Cuenta de origen</Label>
            <Select value={effectiveSource} onValueChange={setSourceId}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {sourceAccounts.map((acc) => (
                  <SelectItem key={acc.id} value={acc.id}>
                    {acc.name}
                  </SelectItem>
                ))}
                <SelectItem value="other">Otro medio</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="cc-pay-payee">Beneficiario</Label>
            <Input
              id="cc-pay-payee"
              value={effectivePayee}
              onChange={(e) => setPayee(e.target.value)}
              autoComplete="off"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="cc-pay-notes">Notas</Label>
            <Input
              id="cc-pay-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              autoComplete="off"
            />
          </div>
          {isOverdue ? (
            <div className="space-y-2 rounded-lg border px-3 py-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="cc-pay-fine">
                  Multa por pago fuera de fecha
                </Label>
                <Switch
                  id="cc-pay-fine"
                  checked={applyFine}
                  onCheckedChange={setApplyFine}
                />
              </div>
              {applyFine ? (
                <Input
                  inputMode="decimal"
                  value={fineAmount}
                  onChange={(e) => setFineAmount(e.target.value)}
                  placeholder="0,00"
                  autoComplete="off"
                />
              ) : null}
            </div>
          ) : null}
          <div className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm">
            <span className="text-muted-foreground">Total del pago</span>
            <span className="font-medium tabular-nums">
              {formatAmount(
                amountMinor + fineMinor,
                data.settings,
                account.currency
              )}
            </span>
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
          <Button onClick={confirm}>Registrar pago</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
