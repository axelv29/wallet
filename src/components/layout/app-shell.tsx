"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { MenuIcon, Plus, Sparkles, Undo2 } from "lucide-react";

import { useShell } from "@/components/layout/shell-provider";
import { SidebarContent } from "@/components/layout/sidebar-content";
import { brand } from "@/config/brand";
import { Button } from "@/components/ui/button";
import { useWallet } from "@/lib/local/wallet-provider";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "cn";

export function AppShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const router = useRouter();
  const { openQuickTransaction } = useShell();
  const { demoMode, exitDemoMode } = useWallet();

  return (
    <div className="bg-background flex min-h-dvh">
      <aside
        className={cn(
          "bg-sidebar text-sidebar-foreground border-sidebar-border sticky top-0 hidden h-dvh shrink-0 border-r transition-[width] duration-200 md:flex md:flex-col",
          collapsed ? "w-16" : "w-64"
        )}
      >
        <SidebarContent
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((value) => !value)}
        />
      </aside>

      <header className="bg-background/90 fixed inset-x-0 top-0 z-40 flex h-14 items-center gap-1 border-b px-2 backdrop-blur md:hidden">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label="Abrir menú">
              <MenuIcon />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-72 gap-0 p-0">
            <SheetTitle className="sr-only">Menú de navegación</SheetTitle>
            <SidebarContent onNavigate={() => setOpen(false)} />
          </SheetContent>
        </Sheet>
        <span
          aria-hidden="true"
          className="bg-sidebar-primary text-sidebar-primary-foreground flex size-7 items-center justify-center rounded-md text-xs font-bold"
        >
          {brand.name.charAt(0)}
        </span>
        <span className="text-base font-semibold tracking-tight">
          {brand.name}
        </span>
        <Button
          variant="ghost"
          size="icon-sm"
          className="ml-auto"
          aria-label="Nuevo movimiento"
          onClick={() => openQuickTransaction()}
        >
          <Plus />
        </Button>
      </header>

      <main className="min-w-0 flex-1 pt-14 pb-16 md:pt-0 md:pb-0">
        {demoMode ? (
          <div className="bg-warning-soft border-b px-4 py-2 md:sticky md:top-0 md:z-30">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-xs sm:text-sm">
                <Sparkles className="text-warning size-4 shrink-0" />
                <span>
                  <strong>Cuenta de ejemplo:</strong> podés editar todo, pero
                  los cambios no se guardan y se descartan al salir.
                </span>
              </span>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  exitDemoMode();
                  router.push("/");
                }}
              >
                <Undo2 className="size-3.5" /> Volver a mis cuentas
              </Button>
            </div>
          </div>
        ) : null}
        {children}
      </main>

      <Button
        size="icon-lg"
        aria-label="Nuevo movimiento"
        onClick={() => openQuickTransaction()}
        className="shadow-pop fixed right-5 bottom-5 z-40 size-14 rounded-full md:hidden"
      >
        <Plus className="size-6" />
      </Button>
    </div>
  );
}
