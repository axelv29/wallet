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
      <h2 className="text-base font-semibold">Cuentas</h2>
      {visibleAccounts.length === 0 ? (
        <p className="text-muted-foreground text-sm">
          No hay cuentas configuradas.
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visibleAccounts.map((account) => {
            const balance = accountBalances[account.id] ?? 0;
            return (
              <button
                key={account.id}
                type="button"
                onClick={() => onOpenAccount(account.id)}
                className="bg-card shadow-card hover:shadow-raised group flex flex-col gap-1 rounded-xl border px-4 py-3 text-left transition-shadow"
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-medium">
                    {account.name}
                  </span>
                  <span className="text-subtle-foreground text-xs font-medium">
                    {account.currency}
                  </span>
                </span>
                <span className="text-muted-foreground text-xs">
                  {account.type === "credit_card"
                    ? "Tarjeta de crédito"
                    : "Débito / Efectivo"}
                </span>
                <span
                  className={cn(
                    "mt-0.5 text-lg font-semibold tabular-nums",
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
