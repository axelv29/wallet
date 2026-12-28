"use client";

import type { ReactNode } from "react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useRouter } from "next/navigation";
import { MenuIcon, Plus, Undo2 } from "lucide-react";

import { BrandMark } from "@/components/layout/brand-mark";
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
import {
  hasOpenFloatingLayer,
  parseSidebarExpanded,
  readSidebarExpanded,
  SIDEBAR_CHANGE_EVENT,
  SIDEBAR_ELEMENT_ID,
  SIDEBAR_STORAGE_KEY,
  shouldHandleSidebarEscape,
  writeSidebarExpanded,
} from "@/lib/shell/sidebar";

let sidebarExpandedMemory: boolean | null = null;

function getSidebarExpanded() {
  if (sidebarExpandedMemory !== null) return sidebarExpandedMemory;
  try {
    return readSidebarExpanded(window.localStorage);
  } catch {
    return true;
  }
}

function setSidebarExpandedPreference(next: boolean) {
  sidebarExpandedMemory = next;
  try {
    writeSidebarExpanded(window.localStorage, next);
  } catch {
    // Keep the in-memory preference when localStorage is unavailable.
  }
  window.dispatchEvent(new Event(SIDEBAR_CHANGE_EVENT));
}

function subscribeSidebarExpanded(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== SIDEBAR_STORAGE_KEY) return;
    sidebarExpandedMemory = parseSidebarExpanded(event.newValue);
    onChange();
  };
  window.addEventListener(SIDEBAR_CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(SIDEBAR_CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

export function AppShell({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const expanded = useSyncExternalStore(
    subscribeSidebarExpanded,
    getSidebarExpanded,
    () => true
  );
  const [hoverOpen, setHoverOpen] = useState(false);
  const [triggerFocused, setTriggerFocused] = useState(false);
  const [motionEnabled, setMotionEnabled] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const asideRef = useRef<HTMLElement>(null);
  const ignoreTriggerFocus = useRef(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const router = useRouter();
  const { openQuickTransaction } = useShell();
  const { demoMode, exitDemoMode } = useWallet();
  const visible = expanded || hoverOpen;

  const clearCloseTimer = useCallback(() => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  }, []);

  const focusTriggerWithoutOpening = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    ignoreTriggerFocus.current = true;
    trigger.focus();
    ignoreTriggerFocus.current = false;
  }, []);

  const restoreFocusAfterCollapse = useCallback(() => {
    if (!asideRef.current?.contains(document.activeElement)) return;
    window.setTimeout(() => {
      const active = document.activeElement;
      if (active === document.body || asideRef.current?.contains(active)) {
        focusTriggerWithoutOpening();
      }
    }, 0);
  }, [focusTriggerWithoutOpening]);

  const openHover = useCallback(() => {
    clearCloseTimer();
    setMotionEnabled(true);
    if (!expanded) setHoverOpen(true);
  }, [clearCloseTimer, expanded]);

  const canAutoClose = useCallback(() => {
    if (expanded) return false;
    if (hasOpenFloatingLayer()) return false;
    return !asideRef.current?.contains(document.activeElement);
  }, [expanded]);

  const scheduleClose = useCallback(() => {
    clearCloseTimer();
    if (!canAutoClose()) return;
    closeTimer.current = setTimeout(() => {
      closeTimer.current = null;
      if (!canAutoClose()) return;
      setHoverOpen(false);
    }, 180);
  }, [clearCloseTimer, canAutoClose]);

  const toggleSidebar = useCallback(() => {
    clearCloseTimer();
    setMotionEnabled(true);
    if (expanded) {
      restoreFocusAfterCollapse();
      setHoverOpen(false);
      setSidebarExpandedPreference(false);
    } else {
      setHoverOpen(true);
      setSidebarExpandedPreference(true);
    }
  }, [clearCloseTimer, expanded, restoreFocusAfterCollapse]);

  const handleTriggerFocus = useCallback(() => {
    setTriggerFocused(true);
    if (ignoreTriggerFocus.current) return;
    openHover();
  }, [openHover]);

  const handleTriggerBlur = useCallback(() => {
    setTriggerFocused(false);
    scheduleClose();
  }, [scheduleClose]);

  useEffect(() => {
    if (!hoverOpen || expanded) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        !shouldHandleSidebarEscape({
          key: event.key,
          defaultPrevented: event.defaultPrevented,
          hasOpenOverlay: hasOpenFloatingLayer(),
        })
      ) {
        return;
      }
      clearCloseTimer();
      restoreFocusAfterCollapse();
      setHoverOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [hoverOpen, expanded, clearCloseTimer, restoreFocusAfterCollapse]);

  useEffect(() => clearCloseTimer, [clearCloseTimer]);

  return (
    <div className="bg-sidebar flex min-h-dvh">
      <button
        ref={triggerRef}
        type="button"
        aria-label="Mostrar menú"
        aria-controls={SIDEBAR_ELEMENT_ID}
        aria-expanded={visible}
        tabIndex={visible && !triggerFocused ? -1 : 0}
        aria-hidden={visible && !triggerFocused}
        onMouseEnter={openHover}
        onPointerEnter={openHover}
        onMouseLeave={scheduleClose}
        onFocus={handleTriggerFocus}
        onBlur={handleTriggerBlur}
        onWheel={openHover}
        onClick={openHover}
        className={cn(
          "group fixed inset-y-0 left-0 z-40 hidden w-3 cursor-default focus-visible:outline-none md:block",
          visible && "pointer-events-none"
        )}
      >
        <span
          aria-hidden="true"
          className="bg-border group-hover:bg-primary/50 group-focus-visible:bg-primary/70 pointer-events-none absolute top-1/2 left-0 flex h-10 w-1 -translate-y-1/2 rounded-full transition-all duration-200 group-hover:h-16 group-focus-visible:h-16"
        />
      </button>

      <aside
        id={SIDEBAR_ELEMENT_ID}
        ref={asideRef}
        aria-hidden={!visible}
        inert={!visible}
        onMouseEnter={openHover}
        onMouseLeave={scheduleClose}
        onFocus={openHover}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node)) {
            scheduleClose();
          }
        }}
        className={cn(
          "bg-sidebar text-sidebar-foreground relative z-40 hidden h-dvh shrink-0 self-start overflow-hidden motion-reduce:transition-none md:sticky md:top-0 md:block",
          motionEnabled &&
            "transition-[width] duration-200 ease-out motion-reduce:transition-none",
          visible ? "w-64" : "w-0"
        )}
      >
        <div className="flex h-full w-64 flex-col">
          <SidebarContent expanded={expanded} onToggle={toggleSidebar} />
        </div>
      </aside>

      <header className="bg-background fixed inset-x-0 top-0 z-40 flex h-14 items-center gap-1 border-b px-2 md:hidden">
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
        <BrandMark />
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
          "bg-background md:shadow-card relative min-w-0 flex-1 pt-14 pb-16 md:my-2 md:mr-2 md:min-h-[calc(100dvh-1rem)] md:rounded-xl md:border md:pt-0 md:pb-0",
          visible ? "md:ml-0" : "md:ml-2",
          motionEnabled &&
            "motion-reduce:transition-none md:transition-[margin-left] md:duration-200 md:ease-out"
        )}
      >
        {demoMode ? (
          <div className="bg-warning-soft border-b px-4 py-2 md:sticky md:top-0 md:z-30">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-xs sm:text-sm">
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
