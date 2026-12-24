export const SIDEBAR_ELEMENT_ID = "app-sidebar";
export const SIDEBAR_STORAGE_KEY = "mango:sidebar-expanded";
export const SIDEBAR_CHANGE_EVENT = "mango:sidebar-expanded-change";

export type SidebarStorage = Pick<Storage, "getItem" | "setItem">;

const FLOATING_LAYER_SELECTOR = [
  '[role="dialog"][data-state="open"]',
  '[role="alertdialog"][data-state="open"]',
  '[role="menu"][data-state="open"]',
  '[role="listbox"][data-state="open"]',
  "[data-radix-popper-content-wrapper]",
].join(", ");

export function parseSidebarExpanded(raw: string | null): boolean {
  return raw !== "false";
}

export function readSidebarExpanded(storage: SidebarStorage): boolean {
  try {
    return parseSidebarExpanded(storage.getItem(SIDEBAR_STORAGE_KEY));
  } catch {
    return true;
  }
}

export function writeSidebarExpanded(
  storage: SidebarStorage,
  expanded: boolean
): void {
  try {
    storage.setItem(SIDEBAR_STORAGE_KEY, String(expanded));
  } catch {
    // Keep the in-memory preference when localStorage is unavailable or full.
  }
}

export function hasOpenFloatingLayer(root: ParentNode = document): boolean {
  return root.querySelector(FLOATING_LAYER_SELECTOR) !== null;
}

export function shouldHandleSidebarEscape({
  key,
  defaultPrevented,
  hasOpenOverlay,
}: {
  key: string;
  defaultPrevented: boolean;
  hasOpenOverlay: boolean;
}): boolean {
  return key === "Escape" && !defaultPrevented && !hasOpenOverlay;
}
