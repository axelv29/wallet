"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  CreditCard,
  Layers,
  Plus,
  Wallet,
  type LucideIcon,
} from "lucide-react";

import { useShell } from "@/components/layout/shell-provider";
import { Button } from "@/components/ui/button";
import { formatAmount, computeWalletBalances } from "@/lib/local/adapters";
import { useWallet } from "@/lib/local/wallet-provider";
import { buildSidebarAccountGroups } from "@/lib/shell/accounts";
import { cn } from "cn";

function GroupIcon({ groupKey }: { groupKey: string }): LucideIcon {
  if (groupKey === "liquid") return Wallet;
  if (groupKey === "credit_card") return CreditCard;
  return Layers;
}

export function SidebarAccounts({ onNavigate }: { onNavigate?: () => void }) {
  const { data } = useWallet();
  const { openQuickAccount } = useShell();
  const balances = useMemo(() => computeWalletBalances(data), [data]);
  const groups = useMemo(
    () => buildSidebarAccountGroups(data, balances),
    [data, balances]
  );

  return (
    <div className="flex flex-col gap-3">
      {groups.map((group) => {
        const Icon = GroupIcon({ groupKey: group.key });
        return (
          <div key={group.key} className="flex flex-col gap-0.5">
            <div className="flex items-center justify-between gap-2 px-2">
              <span className="text-muted-foreground/80 flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.08em] uppercase">
                <Icon className="text-subtle-foreground size-3" />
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
                  className="size-5"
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
                          "hover:bg-sidebar-accent/60 hover:text-sidebar-foreground flex items-center justify-between gap-2 rounded-md px-2 py-1 text-[12.5px] transition-colors",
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
        );
      })}
      <Button
        variant="ghost"
        size="sm"
        className="text-muted-foreground hover:text-foreground h-7 w-full justify-start px-2 text-xs"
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
