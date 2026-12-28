"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRightIcon,
  ChartColumnIcon,
  CircleHelp,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  SettingsIcon,
  WalletIcon,
} from "lucide-react";

import { BrandMark } from "./brand-mark";
import { HelpDialog } from "./help-dialog";
import { SidebarAccounts } from "./sidebar-accounts";
import { SidebarPeriodSelect } from "./sidebar-period-select";
import { useShell } from "./shell-provider";
import { ThemeToggle } from "./theme-toggle";
import { SignOutButton } from "./sign-out-button";
import { brand } from "@/config/brand";
import { SIDEBAR_ELEMENT_ID } from "@/lib/shell/sidebar";
import { isSupabaseConfigured } from "@/server/supabase/config";
import { Button } from "@/components/ui/button";
import { computeWalletBalances, formatAmount } from "@/lib/local/adapters";
import { useWallet } from "@/lib/local/wallet-provider";
import { cn } from "cn";

const navItems = [
  { href: "/", label: "Estadísticas", icon: ChartColumnIcon },
  { href: "/transactions", label: "Movimientos", icon: ArrowLeftRightIcon },
  { href: "/accounts", label: "Cuentas", icon: WalletIcon },
] as const;

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav
      className="mt-3 flex flex-col gap-0.5"
      aria-label="Navegación principal"
    >
      {navItems.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground flex w-full items-center gap-2.5 rounded-none px-4 py-1.5 text-sm font-medium transition-colors",
              "focus-visible:ring-sidebar-ring focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset",
              active &&
                "bg-sidebar-accent text-sidebar-accent-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            )}
          >
            <item.icon className="size-4 shrink-0" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function SidebarContent({
  onNavigate,
  expanded,
  onToggle,
}: {
  onNavigate?: () => void;
  expanded?: boolean;
  onToggle?: () => void;
}) {
  const { data } = useWallet();
  const { openQuickAccount, openQuickTransaction } = useShell();
  const [helpOpen, setHelpOpen] = useState(false);
  const balances = useMemo(() => computeWalletBalances(data), [data]);
  const toggleLabel = expanded ? "Colapsar menú" : "Fijar menú abierto";

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center gap-2.5 px-4 pt-4 pb-3">
        <BrandMark />
        <span className="text-sm font-semibold tracking-tight">
          {brand.name}
        </span>
        {onToggle ? (
          <Button
            variant="ghost"
            size="icon-xs"
            className="text-subtle-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-foreground ml-auto"
            aria-label={toggleLabel}
            aria-controls={SIDEBAR_ELEMENT_ID}
            aria-expanded={expanded}
            title={toggleLabel}
            onClick={onToggle}
          >
            {expanded ? (
              <PanelLeftClose className="size-4" />
            ) : (
              <PanelLeftOpen className="size-4" />
            )}
          </Button>
        ) : null}
      </div>

      <div className="px-4 pb-2.5">
        <div className="text-muted-foreground text-sm font-medium">
          Patrimonio neto
        </div>
        <div
          className={cn(
            "mt-0.5 text-lg font-semibold tracking-tight tabular-nums",
            balances.netWorthMinor < 0 && "text-destructive"
          )}
        >
          {formatAmount(balances.netWorthMinor, data.settings)}
        </div>
        <SidebarPeriodSelect />
      </div>

      <SidebarNav onNavigate={onNavigate} />

      <div className="mt-10 min-h-0 flex-1 overflow-y-auto px-3 pb-3">
        <Suspense fallback={null}>
          <SidebarAccounts onNavigate={onNavigate} />
        </Suspense>
      </div>

      <div className="border-sidebar-border flex flex-col gap-0.5 border-t px-3 py-2">
        <Button
          variant="ghost"
          size="sm"
          className="text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground h-7 w-full justify-start gap-2 px-2 text-xs font-normal"
          onClick={() => {
            onNavigate?.();
            openQuickAccount();
          }}
        >
          <Plus className="size-3.5" /> Nueva cuenta
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground h-7 w-full justify-start gap-2 px-2 text-xs font-normal"
          onClick={() => {
            onNavigate?.();
            openQuickTransaction();
          }}
        >
          <Plus className="size-3.5" /> Nuevo movimiento
        </Button>
        <div className="border-sidebar-border/70 mt-1 flex items-center justify-between gap-2 border-t pt-1.5">
          <Link
            href="/settings"
            onClick={onNavigate}
            className="text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:ring-sidebar-ring flex items-center gap-2 rounded-md px-2 py-1.5 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none"
          >
            <SettingsIcon className="size-4" />
            Ajustes
          </Link>
          <div className="flex items-center gap-1">
            {isSupabaseConfigured() ? <SignOutButton /> : null}
            <Button
              variant="ghost"
              size="icon-sm"
              className="text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"
              aria-label="¿Cómo funciona?"
              title="¿Cómo funciona?"
              onClick={() => setHelpOpen(true)}
            >
              <CircleHelp className="size-4" />
            </Button>
            <ThemeToggle />
          </div>
        </div>
      </div>
      <HelpDialog open={helpOpen} onOpenChange={setHelpOpen} />
    </div>
  );
}
