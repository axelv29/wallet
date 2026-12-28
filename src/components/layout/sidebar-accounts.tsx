"use client";

import { Fragment, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatAmount, computeWalletBalances } from "@/lib/local/adapters";
import {
  parseCsvParam,
  buildTransactionsHref,
} from "@/lib/local/transaction-url";
import { useWallet } from "@/lib/local/wallet-provider";
import { buildSidebarAccountGroups } from "@/lib/shell/accounts";
import { cn } from "cn";

export function SidebarAccounts({ onNavigate }: { onNavigate?: () => void }) {
  const { data } = useWallet();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const balances = useMemo(() => computeWalletBalances(data), [data]);
  const groups = useMemo(
    () => buildSidebarAccountGroups(data, balances),
    [data, balances]
  );
  const [collapsedGroups, setCollapsedGroups] = useState<
    Record<string, boolean>
  >({});

  const onTransactions = pathname === "/transactions";
  const currentAccountId = onTransactions
    ? (searchParams.get("accountId") ?? "")
    : "";
  const currentAccountIds = onTransactions
    ? parseCsvParam(searchParams.get("accountIds") ?? undefined)
    : [];
  const currentAccountTypes = onTransactions
    ? parseCsvParam(searchParams.get("accountTypes") ?? undefined)
    : [];
  const showBalances = data.settings.viewPrefs.showAccountBalances !== false;

  function toggleGroup(key: string) {
    setCollapsedGroups((current) => ({
      ...current,
      [key]: !current[key],
    }));
  }

  function toggleAccountMulti(accountId: string) {
    const base =
      currentAccountIds.length > 0
        ? currentAccountIds
        : currentAccountId
          ? [currentAccountId]
          : [];
    const next = base.includes(accountId)
      ? base.filter((id) => id !== accountId)
      : [...base, accountId];
    return buildTransactionsHref({
      accountIds: next,
      accountTypes: currentAccountTypes,
    });
  }

  function toggleTypeMulti(key: string) {
    const next = currentAccountTypes.includes(key)
      ? currentAccountTypes.filter((item) => item !== key)
      : [...currentAccountTypes, key];
    return buildTransactionsHref({
      accountId: currentAccountId || undefined,
      accountIds: currentAccountIds,
      accountTypes: next,
    });
  }

  return (
    <div className="flex flex-col">
      {groups.map((group, index) => {
        const collapsed = Boolean(collapsedGroups[group.key]);
        const accountsId = `sidebar-accounts-${group.key}`;
        const toggleLabel = collapsed
          ? `Expandir cuentas de ${group.label}`
          : `Minimizar cuentas de ${group.label}`;
        const typeActive = currentAccountTypes.includes(group.key);

        return (
          <Fragment key={group.key}>
            {index >= 0 ? (
              <div
                role="separator"
                aria-hidden="true"
                className="bg-border/60 mx-2 my-2.5 h-px"
              />
            ) : null}
            <div className="flex flex-col gap-0.5">
              <div className="flex items-center justify-between gap-1 px-2">
                <Link
                  href={buildTransactionsHref({ accountTypes: [group.key] })}
                  onClick={(event) => {
                    if (event.metaKey || event.ctrlKey) {
                      event.preventDefault();
                      const href = toggleTypeMulti(group.key);
                      onNavigate?.();
                      router.push(href);
                      return;
                    }
                    onNavigate?.();
                  }}
                  aria-current={typeActive ? "page" : undefined}
                  className={cn(
                    "text-muted-foreground hover:text-sidebar-foreground focus-visible:ring-sidebar-ring flex min-w-0 flex-1 items-center gap-1.5 rounded px-0.5 py-0.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none",
                    typeActive &&
                      "text-sidebar-foreground underline underline-offset-4"
                  )}
                  title="Filtrar por tipo · Ctrl/Cmd+clic para multi-selección"
                >
                  <span className="truncate">{group.label}</span>
                </Link>
                <div className="flex items-center gap-0.5">
                  {showBalances && group.totalMinor !== null ? (
                    <span className="text-subtle-foreground text-xs tabular-nums">
                      {formatAmount(group.totalMinor, data.settings)}
                    </span>
                  ) : null}
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    className="text-sidebar-foreground/50 hover:bg-sidebar-accent hover:text-sidebar-foreground aria-expanded:text-sidebar-foreground/50 size-5 aria-expanded:bg-transparent"
                    aria-label={toggleLabel}
                    title={toggleLabel}
                    aria-expanded={!collapsed}
                    aria-controls={accountsId}
                    onClick={() => toggleGroup(group.key)}
                  >
                    {collapsed ? (
                      <ChevronRight className="size-3.5" />
                    ) : (
                      <ChevronDown className="size-3.5" />
                    )}
                  </Button>
                </div>
              </div>
              <div
                id={accountsId}
                hidden={collapsed}
                className="flex flex-col gap-0.5"
              >
                {group.accounts.length === 0 ? (
                  <p className="text-subtle-foreground px-2 text-xs">
                    Sin cuentas
                  </p>
                ) : (
                  <ul className="flex flex-col gap-0.5">
                    {group.accounts.map(
                      ({ account, balanceMinor, showCurrencyCode }) => {
                        const active =
                          currentAccountId === account.id ||
                          currentAccountIds.includes(account.id);
                        return (
                          <li key={account.id}>
                            <Link
                              href={`/transactions?accountId=${account.id}`}
                              onClick={(event) => {
                                if (event.metaKey || event.ctrlKey) {
                                  event.preventDefault();
                                  onNavigate?.();
                                  router.push(toggleAccountMulti(account.id));
                                  return;
                                }
                                onNavigate?.();
                              }}
                              aria-current={active ? "page" : undefined}
                              className={cn(
                                "hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:bg-sidebar-accent focus-visible:ring-sidebar-ring flex items-center justify-between gap-2 rounded-md px-2 py-1 text-sm transition-colors focus-visible:ring-2 focus-visible:outline-none",
                                active &&
                                  "bg-sidebar-accent text-sidebar-foreground font-medium",
                                account.excluded && "opacity-60"
                              )}
                            >
                              <span className="flex min-w-0 items-center gap-1.5">
                                <span className="truncate">{account.name}</span>
                                {showCurrencyCode ? (
                                  <span className="text-subtle-foreground text-xs">
                                    {account.currency}
                                  </span>
                                ) : null}
                                {account.excluded ? (
                                  <span className="bg-warning-soft text-warning rounded px-1 text-xs font-medium">
                                    Excluida
                                  </span>
                                ) : null}
                              </span>
                              {showBalances ? (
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
                              ) : null}
                            </Link>
                          </li>
                        );
                      }
                    )}
                  </ul>
                )}
              </div>
            </div>
          </Fragment>
        );
      })}
    </div>
  );
}
