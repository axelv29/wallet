"use client";

import type { ReactNode } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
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
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const router = useRouter();
  const { openQuickTransaction } = useShell();
  const { demoMode, exitDemoMode } = useWallet();

  const clearCloseTimer = useCallback(() => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  }, []);

  const openSidebar = useCallback(() => {
    clearCloseTimer();
    setSidebarOpen(true);
  }, [clearCloseTimer]);

  const scheduleClose = useCallback(() => {
    clearCloseTimer();
    if (pinned) return;
    closeTimer.current = setTimeout(() => setSidebarOpen(false), 180);
  }, [clearCloseTimer, pinned]);

  useEffect(() => {
    if (!sidebarOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setPinned(false);
        setSidebarOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [sidebarOpen]);

  useEffect(() => clearCloseTimer, [clearCloseTimer]);

  return (
    <div className="bg-background flex min-h-dvh">
      <button
        type="button"
        aria-label="Mostrar menú"
        aria-expanded={sidebarOpen}
        onMouseEnter={openSidebar}
        onPointerEnter={openSidebar}
        onMouseLeave={scheduleClose}
        onFocus={openSidebar}
        onWheel={openSidebar}
        onClick={openSidebar}
        className="group fixed inset-y-0 left-0 z-40 hidden w-4 cursor-default focus-visible:outline-none md:block"
      >
        <span
          aria-hidden="true"
          className="bg-border group-hover:bg-primary/50 group-focus-visible:bg-primary/70 pointer-events-none absolute top-1/2 left-1 flex h-10 w-1 -translate-y-1/2 rounded-full transition-all duration-200 group-hover:h-16 group-focus-visible:h-16"
        />
      </button>

      <div
        aria-hidden={!sidebarOpen}
        inert={!sidebarOpen}
        onMouseEnter={openSidebar}
        onMouseLeave={scheduleClose}
        onFocus={openSidebar}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node)) {
            scheduleClose();
          }
        }}
        className={cn(
          "bg-sidebar text-sidebar-foreground border-sidebar-border shadow-pop fixed inset-y-3 left-3 z-50 hidden w-64 overflow-hidden rounded-xl border transition-[transform,opacity,visibility] duration-200 md:flex md:flex-col",
          sidebarOpen
            ? "visible translate-x-0 opacity-100"
            : "invisible -translate-x-[calc(100%+1rem)] opacity-0"
        )}
      >
        <SidebarContent
          pinned={pinned}
          onTogglePin={() => {
            if (pinned) {
              setPinned(false);
              scheduleClose();
            } else {
              setPinned(true);
              openSidebar();
            }
          }}
        />
      </div>

      <header className="bg-background/90 fixed inset-x-0 top-0 z-40 flex h-14 items-center gap-1 border-b px-2 backdrop-blur md:hidden">
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label="Abrir menú">
              <MenuIcon />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-72 gap-0 p-0">
            <SheetTitle className="sr-only">Menú de navegación</SheetTitle>
            <SidebarContent onNavigate={() => setMobileOpen(false)} />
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

      <main
        className={cn(
          "min-w-0 flex-1 pt-14 pb-16 transition-[padding-left] duration-200 md:pt-0 md:pb-0",
          pinned && "md:pl-[17.5rem]"
        )}
      >
        {demoMode ? (
          <div className="bg-warning-soft border-b px-4 py-2 md:sticky md:top-0 md:z-30">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-xs sm:text-sm">
                <Sparkles className="text-warning size-4 shrink-0" />
                <span>
                  <strong>Cuenta de ejemplo:</strong> podés editar, pero los
                  cambios se descartan al salir.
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
