"use client";

import { useMemo, useState } from "react";
import { CalendarClock, CheckCircle2, Trash2 } from "lucide-react";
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
import { formatIsoShort } from "@/lib/domain/calendar";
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
import { cn } from "@/lib/utils";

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

  const currentSchedule = isCreditCard(account)
    ? getCardSchedule(account, currentMonth())
    : null;
  const scheduleMessage = currentSchedule
    ? `Cierre día ${account.cardClosingDay} hábil (${formatIsoShort(currentSchedule.closingDate)}) · Vencimiento día ${account.cardDueDay} hábil (${formatIsoShort(currentSchedule.dueDate)}). Los pagos se vinculan al período de cierre.`
    : "Configurá día de cierre y vencimiento en la cuenta para ver los ciclos.";

  return (
    <>
      <Dialog open={open && !payPeriod} onOpenChange={onOpenChange}>
        <DialogCard className="sm:max-w-xl">
          <DialogCardHeader
            title={`Ciclos de ${account.name}`}
            description={scheduleMessage}
          />
          <DialogCardBody>
            <FormSection title="Períodos" hint={scheduleMessage}>
              <p className="text-muted-foreground text-xs">{scheduleMessage}</p>
              {rows.length === 0 ? (
                <p className="text-muted-foreground py-6 text-center text-xs">
                  Configurá día de cierre y vencimiento en la cuenta para ver
                  los ciclos.
                </p>
              ) : (
                <div className="border-border/60 divide-border/60 divide-y overflow-hidden rounded-lg border">
                  {rows.map((row) => (
                    <div
                      key={row.period}
                      className="flex flex-wrap items-center justify-between gap-3 px-3 py-2.5"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className="flex items-center gap-1.5 text-sm font-medium">
                          <CalendarClock className="text-muted-foreground size-3.5" />
                          {row.period}
                          {row.status.status === "paid" ? (
                            <CheckCircle2 className="text-success size-3.5" />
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
                            onClick={() => setPayPeriod(row.period)}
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
                  ))}
                </div>
              )}
            </FormSection>
          </DialogCardBody>
        </DialogCard>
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
        <DialogCard className="sm:max-w-md">
          <DialogCardHeader
            title="Cancelar pagos"
            description={`Se eliminarán los pagos y multas del período ${confirmCancelPeriod} y se revertirá el débito en la cuenta de origen.`}
          />
          <DialogCardBody className="text-muted-foreground py-4 text-xs leading-relaxed">
            Se eliminarán los pagos y multas del período {confirmCancelPeriod} y
            se revertirá el débito en la cuenta de origen.
          </DialogCardBody>
          <DialogCardFooter>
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
          </DialogCardFooter>
        </DialogCard>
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

  const summaryDescription = `${account.name} · Deuda ${formatAmount(debtMinor, data.settings, account.currency)}${paidMinor > 0 ? ` · Pagado ${formatAmount(paidMinor, data.settings, account.currency)}` : ""}`;
  const sourceOptions = [
    ...sourceAccounts.map((acc) => ({ value: acc.id, label: acc.name })),
    { value: "other", label: "Otro medio" },
  ];

  return (
    <Dialog open={Boolean(period)} onOpenChange={handleOpenChange}>
      <DialogCard className="sm:max-w-md">
        <DialogCardHeader
          title={`Pagar ciclo ${period}`}
          description={summaryDescription}
        />
        {error ? <DialogCardError>{error}</DialogCardError> : null}
        <DialogCardBody>
          <FormSection title="Resumen">
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-muted/40 rounded-lg px-3 py-2">
                <p className="text-muted-foreground text-xs font-medium">
                  Restante
                </p>
                <p className="mt-0.5 text-base font-semibold tabular-nums">
                  {formatAmount(
                    remainingMinor,
                    data.settings,
                    account.currency
                  )}
                </p>
              </div>
              <div className="border-border/60 rounded-lg border px-3 py-2">
                <p className="text-muted-foreground text-xs font-medium">
                  Total del pago
                </p>
                <p className="mt-0.5 text-base font-semibold tabular-nums">
                  {formatAmount(
                    amountMinor + fineMinor,
                    data.settings,
                    account.currency
                  )}
                </p>
              </div>
            </div>
          </FormSection>

          <FormSection title="Datos del pago">
            <FormField label="Tipo de pago">
              <div
                role="radiogroup"
                aria-label="Tipo de pago"
                className="bg-muted grid h-8 grid-cols-2 gap-1 rounded-lg p-0.5"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={paymentType === "total"}
                  onClick={() => {
                    setPaymentType("total");
                    setError(null);
                  }}
                  className={cn(
                    "focus-visible:ring-muted-foreground/20 inline-flex h-7 items-center justify-center rounded-md text-xs font-medium transition-colors outline-none focus-visible:ring-2",
                    paymentType === "total"
                      ? "bg-card text-foreground shadow-card"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  Total
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={paymentType === "partial"}
                  onClick={() => {
                    setPaymentType("partial");
                    setPartialAmount(
                      remainingMinor > 0
                        ? (remainingMinor / 100).toString().replace(".", ",")
                        : ""
                    );
                    setError(null);
                  }}
                  className={cn(
                    "focus-visible:ring-muted-foreground/20 inline-flex h-7 items-center justify-center rounded-md text-xs font-medium transition-colors outline-none focus-visible:ring-2",
                    paymentType === "partial"
                      ? "bg-card text-foreground shadow-card"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  Parcial
                </button>
              </div>
            </FormField>
            {paymentType === "partial" ? (
              <FormField label="Monto a pagar" htmlFor="cc-pay-amount">
                <Input
                  id="cc-pay-amount"
                  inputMode="decimal"
                  value={partialAmount}
                  onChange={(e) => setPartialAmount(e.target.value)}
                  placeholder="0,00"
                  autoComplete="off"
                />
              </FormField>
            ) : null}
            <FormField label="Cuenta de origen" htmlFor="cc-pay-source">
              <SelectMenu
                id="cc-pay-source"
                value={effectiveSource}
                onChange={setSourceId}
                options={sourceOptions}
              />
            </FormField>
            <FormField label="Beneficiario" htmlFor="cc-pay-payee">
              <Input
                id="cc-pay-payee"
                value={effectivePayee}
                onChange={(e) => setPayee(e.target.value)}
                autoComplete="off"
              />
            </FormField>
            <FormField label="Notas" htmlFor="cc-pay-notes">
              <Input
                id="cc-pay-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                autoComplete="off"
              />
            </FormField>
          </FormSection>

          {isOverdue ? (
            <FormSection
              title="Recargo por mora"
              hint="Si el pago está fuera de fecha, podés aplicar una multa."
            >
              <SwitchRow
                id="cc-pay-fine"
                label="Multa por pago fuera de fecha"
                checked={applyFine}
                onCheckedChange={setApplyFine}
              >
                <Input
                  inputMode="decimal"
                  value={fineAmount}
                  onChange={(e) => setFineAmount(e.target.value)}
                  placeholder="0,00"
                  autoComplete="off"
                  aria-label="Monto de la multa"
                />
              </SwitchRow>
            </FormSection>
          ) : null}
        </DialogCardBody>
        <DialogCardFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={confirm}>Registrar pago</Button>
        </DialogCardFooter>
      </DialogCard>
    </Dialog>
  );
}
