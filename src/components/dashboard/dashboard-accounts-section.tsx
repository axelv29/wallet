"use client";

import { formatAmount } from "@/lib/local/adapters";
import type { LocalAccount, LocalSettings } from "@/lib/local/types";
import { cn } from "cn";

export function DashboardAccountsSection({
  accounts,
  accountBalances,
  settings,
  onOpenAccount,
}: {
  accounts: LocalAccount[];
  accountBalances: Record<string, number>;
  settings: LocalSettings;
  onOpenAccount: (accountId: string) => void;
}) {
  const visibleAccounts = accounts.filter(
    (account) => !account.archivedAt && !account.excluded
  );

  return (
    <div className="flex flex-col gap-2.5">
      <h2 className="font-heading text-[15px] font-semibold">Cuentas</h2>
      {visibleAccounts.length === 0 ? (
        <p className="text-muted-foreground text-[13px]">
          No hay cuentas configuradas.
        </p>
      ) : (
        <div className="bg-border/60 shadow-card grid gap-px overflow-hidden rounded-lg sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visibleAccounts.map((account) => {
            const balance = accountBalances[account.id] ?? 0;
            return (
              <button
                key={account.id}
                type="button"
                onClick={() => onOpenAccount(account.id)}
                className="bg-card hover:bg-secondary/40 group flex flex-col gap-1 px-4 py-3 text-left transition-colors"
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="truncate text-[13px] font-medium">
                    {account.name}
                  </span>
                  <span className="text-subtle-foreground text-[10px] font-medium tracking-wide uppercase">
                    {account.currency}
                  </span>
                </span>
                <span className="text-muted-foreground text-[10px] tracking-[0.06em] uppercase">
                  {account.type === "credit_card"
                    ? "Tarjeta de crédito"
                    : "Débito / Efectivo"}
                </span>
                <span
                  className={cn(
                    "font-heading mt-0.5 text-lg font-semibold tabular-nums",
                    balance < 0 && "text-destructive"
                  )}
                >
                  {formatAmount(balance, settings, account.currency)}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
