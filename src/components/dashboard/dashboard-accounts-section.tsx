"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatAmount } from "@/lib/local/adapters";
import type { LocalAccount, LocalSettings } from "@/lib/local/types";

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
    <div className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">Cuentas</h2>
      {visibleAccounts.length === 0 ? (
        <p className="text-muted-foreground text-sm">
          No hay cuentas configuradas.
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visibleAccounts.map((account) => {
            const balance = accountBalances[account.id] ?? 0;
            return (
              <button
                key={account.id}
                type="button"
                onClick={() => onOpenAccount(account.id)}
                className="text-left"
              >
                <Card className="hover:border-primary/50 h-full transition-colors">
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-muted-foreground text-[10px] font-medium tracking-wide uppercase">
                        {account.type === "credit_card"
                          ? "Tarjeta de crédito"
                          : "Débito / Efectivo"}
                      </span>
                      <Badge variant="outline">{account.currency}</Badge>
                    </div>
                    <CardTitle className="text-base">{account.name}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground text-xs">Saldo</p>
                    <p
                      className={
                        balance < 0
                          ? "text-destructive text-xl font-semibold tabular-nums"
                          : "text-xl font-semibold tabular-nums"
                      }
                    >
                      {formatAmount(balance, settings, account.currency)}
                    </p>
                  </CardContent>
                </Card>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
