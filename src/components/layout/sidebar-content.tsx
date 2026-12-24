"use client";

import { useMemo } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboardIcon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  ReceiptTextIcon,
  SettingsIcon,
  Sparkles,
} from "lucide-react";

import { SidebarAccounts } from "./sidebar-accounts";
import { SidebarPeriodSelect } from "./sidebar-period-select";
import { useShell } from "./shell-provider";
import { ThemeToggle } from "./theme-toggle";
import { SignOutButton } from "./sign-out-button";
import { brand } from "@/config/brand";
import { isSupabaseConfigured } from "@/server/supabase/config";
import { Button } from "@/components/ui/button";
import { computeWalletBalances, formatAmount } from "@/lib/local/adapters";
import { useWallet } from "@/lib/local/wallet-provider";
import { cn } from "cn";

const navItems = [
  { href: "/", label: "Este mes", icon: LayoutDashboardIcon },
  { href: "/transactions", label: "Movimientos", icon: ReceiptTextIcon },
] as const;

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function SidebarNav({
  collapsed,
  onNavigate,
}: {
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-1 px-3" aria-label="Navegación principal">
      {navItems.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            aria-label={collapsed ? item.label : undefined}
            title={collapsed ? item.label : undefined}
            className={cn(
              "text-sidebar-foreground/70 flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
              "focus-visible:ring-sidebar-ring focus-visible:ring-2 focus-visible:outline-none",
              collapsed && "justify-center px-0",
              active &&
                "bg-sidebar-accent text-sidebar-accent-foreground hover:bg-sidebar-accent"
            )}
          >
            <item.icon className="size-4 shrink-0" />
            {!collapsed ? item.label : null}
          </Link>
        );
      })}
    </nav>
  );
}

export function SidebarContent({
  onNavigate,
  collapsed = false,
  onToggleCollapse,
}: {
  onNavigate?: () => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}) {
  const { data, demoMode, enterDemoMode, exitDemoMode } = useWallet();
  const { openQuickTransaction } = useShell();
  const router = useRouter();
  const balances = useMemo(() => computeWalletBalances(data), [data]);

  const brandIcon = (
    <span
      aria-hidden="true"
      className="bg-sidebar-primary text-sidebar-primary-foreground flex size-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold"
    >
      {brand.name.charAt(0)}
    </span>
  );

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div
        className={cn(
          "flex items-center gap-2.5 px-4 pt-4 pb-3",
          collapsed && "flex-col gap-2 px-2"
        )}
      >
        {brandIcon}
        {!collapsed ? (
          <span className="text-base font-semibold tracking-tight">
            {brand.name}
          </span>
        ) : null}
        {onToggleCollapse ? (
          <Button
            variant="ghost"
            size="icon-xs"
            className={collapsed ? undefined : "ml-auto"}
            aria-label={collapsed ? "Expandir sidebar" : "Colapsar sidebar"}
            title={collapsed ? "Expandir sidebar" : "Colapsar sidebar"}
            onClick={onToggleCollapse}
          >
            {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
          </Button>
        ) : null}
      </div>

      {collapsed ? (
        <>
          <div className="flex flex-1 flex-col gap-2">
            <SidebarNav collapsed onNavigate={onNavigate} />
          </div>
          <div className="border-sidebar-border flex flex-col items-center gap-2 border-t p-3">
            <Link
              href="/settings"
              onClick={onNavigate}
              aria-label="Ajustes"
              title="Ajustes"
              className="text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-sidebar-ring flex size-8 items-center justify-center rounded-lg transition-colors focus-visible:ring-2 focus-visible:outline-none"
            >
              <SettingsIcon className="size-4" />
            </Link>
            <ThemeToggle />
            {isSupabaseConfigured() ? <SignOutButton /> : null}
          </div>
        </>
      ) : (
        <>
          <div className="px-3 pb-3">
            <div className="bg-surface-raised rounded-lg p-3">
              <div className="text-muted-foreground text-[11px] font-medium tracking-wide uppercase">
                Patrimonio neto
              </div>
              <div
                className={cn(
                  "mt-1 text-xl font-semibold tabular-nums",
                  balances.netWorthMinor < 0 && "text-destructive"
                )}
              >
                {formatAmount(balances.netWorthMinor, data.settings)}
              </div>
              <SidebarPeriodSelect />
            </div>
          </div>

          <div className="px-3 pb-3">
            <Button
              size="sm"
              className="w-full"
              onClick={() => {
                onNavigate?.();
                openQuickTransaction();
              }}
            >
              <Plus className="size-4" /> Nuevo movimiento
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="mt-2 w-full"
              onClick={() => {
                onNavigate?.();
                if (demoMode) {
                  exitDemoMode();
                  router.push("/");
                } else {
                  enterDemoMode();
                }
              }}
            >
              <Sparkles className="size-4" />
              {demoMode ? "Salir de ejemplo" : "Cuenta de ejemplo"}
            </Button>
          </div>

          <SidebarNav collapsed={false} onNavigate={onNavigate} />

          <div className="mt-3 min-h-0 flex-1 overflow-y-auto px-3 pb-3">
            <SidebarAccounts onNavigate={onNavigate} />
          </div>

          <div className="border-sidebar-border flex items-center justify-between gap-2 border-t p-3">
            <Link
              href="/settings"
              onClick={onNavigate}
              className="text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-sidebar-ring flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none"
            >
              <SettingsIcon className="size-4" />
              Ajustes
            </Link>
            <div className="flex items-center gap-1">
              {isSupabaseConfigured() ? <SignOutButton /> : null}
              <ThemeToggle />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
