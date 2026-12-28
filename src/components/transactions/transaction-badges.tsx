"use client";

import { CalendarClock, EyeOff, HandCoins } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { CARD_PAYMENT_TAG } from "@/lib/local/credit-card";
import { getReceivableStatus } from "@/lib/local/transactions-ops";
import type { LocalTransaction } from "@/lib/local/types";

export function TxBadges({
  tx,
}: {
  tx: LocalTransaction;
  tagColors: Map<string, string>;
}) {
  const status = getReceivableStatus(tx);

  return (
    <span className="flex flex-wrap items-center gap-1">
      {tx.tags
        .filter((tag) => tag !== CARD_PAYMENT_TAG && tag !== "Oculto")
        .map((tag) => (
          <Badge key={tag} variant="outline" className="px-1.5">
            #{tag}
          </Badge>
        ))}
      {tx.tags.includes(CARD_PAYMENT_TAG) ? (
        <Badge variant="secondary" className="px-1.5">
          Pago TC
        </Badge>
      ) : null}
      {tx.installmentCount && tx.installmentCount >= 2 ? (
        <Badge variant="outline" className="px-1.5">
          <CalendarClock className="size-3" />
          {tx.installmentIndex ?? 1}/{tx.installmentCount}
        </Badge>
      ) : null}
      {tx.isReceivable ? (
        <Badge
          variant={status === "overdue" ? "destructive" : "secondary"}
          className="px-1.5"
        >
          <HandCoins className="size-3" />
          {status === "settled"
            ? "Cobrado"
            : status === "overdue"
              ? "Atrasado"
              : status === "due_today"
                ? "Vence hoy"
                : "Por cobrar"}
        </Badge>
      ) : null}
      {tx.excluded ? (
        <Badge variant="outline" className="px-1.5 opacity-70">
          <EyeOff className="size-3" />
          Excluido
        </Badge>
      ) : null}
    </span>
  );
}
