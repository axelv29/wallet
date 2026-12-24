"use client";

import { Fragment, useMemo } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";

import { useShell } from "@/components/layout/shell-provider";
import { Button } from "@/components/ui/button";
import { formatAmount, computeWalletBalances } from "@/lib/local/adapters";
import { useWallet } from "@/lib/local/wallet-provider";
import { buildSidebarAccountGroups } from "@/lib/shell/accounts";
import { cn } from "cn";

export function SidebarAccounts({ onNavigate }: { onNavigate?: () => void }) {
  const { data } = useWallet();
  const { openQuickAccount } = useShell();
  const balances = useMemo(() => computeWalletBalances(data), [data]);
  const groups = useMemo(
    () => buildSidebarAccountGroups(data, balances),
    [data, balances]
  );

  return (
    <div className="flex flex-col">
      {groups.map((group, index) => (
        <Fragment key={group.key}>
          {index > 0 ? (
            <div
              role="separator"
              aria-hidden="true"
              className="bg-border/60 mx-2 my-2.5 h-px"
            />
          ) : null}
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center justify-between gap-2 px-2">
              <span className="text-muted-foreground flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.08em] uppercase">
                {group.label}
              </span>
              <div className="flex items-center gap-0.5">
                {group.totalMinor !== null ? (
                  <span className="text-subtle-foreground text-[10px] tabular-nums">
                    {formatAmount(group.totalMinor, data.settings)}
                  </span>
                ) : null}
                <Button
                  variant="ghost"
                  size="icon-xs"
                  className="text-subtle-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-foreground size-5"
                  aria-label={`Nueva cuenta en ${group.label}`}
                  title={`Nueva cuenta en ${group.label}`}
                  onClick={() => {
                    onNavigate?.();
                    openQuickAccount(group.quickAddType);
                  }}
                >
                  <Plus className="size-3" />
                </Button>
              </div>
            </div>
            {group.accounts.length === 0 ? (
              <p className="text-subtle-foreground px-2 text-xs">Sin cuentas</p>
            ) : (
              <ul className="flex flex-col gap-0.5">
                {group.accounts.map(
                  ({ account, balanceMinor, showCurrencyCode }) => (
                    <li key={account.id}>
                      <Link
                        href={`/transactions?accountId=${account.id}`}
                        onClick={onNavigate}
                        className={cn(
                          "hover:bg-sidebar-accent/45 hover:text-sidebar-foreground focus-visible:bg-sidebar-accent/45 focus-visible:ring-sidebar-ring flex items-center justify-between gap-2 rounded-md px-2 py-1 text-[12.5px] transition-colors focus-visible:ring-2 focus-visible:outline-none",
                          account.excluded && "opacity-60"
                        )}
                      >
                        <span className="flex min-w-0 items-center gap-1.5">
                          <span className="truncate">{account.name}</span>
                          {showCurrencyCode ? (
                            <span className="text-subtle-foreground text-[10px]">
                              {account.currency}
                            </span>
                          ) : null}
                          {account.excluded ? (
                            <span className="bg-warning-soft text-warning rounded px-1 text-[9px] font-medium">
                              Excluida
                            </span>
                          ) : null}
                        </span>
                        <span
                          className={cn(
                            "shrink-0 text-xs tabular-nums",
                            balanceMinor < 0
                              ? "text-destructive"
                              : "text-muted-foreground"
                          )}
                        >
                          {formatAmount(
                            balanceMinor,
                            data.settings,
                            account.currency
                          )}
                        </span>
                      </Link>
                    </li>
                  )
                )}
              </ul>
            )}
          </div>
        </Fragment>
      ))}
      <Button
        variant="ghost"
        size="sm"
        className="text-muted-foreground hover:bg-sidebar-accent/45 hover:text-sidebar-foreground mt-2 h-7 w-full justify-start px-2 text-xs font-normal"
        onClick={() => {
          onNavigate?.();
          openQuickAccount();
        }}
      >
        <Plus className="size-3.5" /> Nueva cuenta
      </Button>
    </div>
  );
}
