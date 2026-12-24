import { describe, expect, it, vi } from "vitest";

import {
  hasOpenFloatingLayer,
  parseSidebarExpanded,
  readSidebarExpanded,
  shouldHandleSidebarEscape,
  writeSidebarExpanded,
  type SidebarStorage,
} from "./sidebar";

function memoryStorage(initial: string | null = null): SidebarStorage {
  let value = initial;
  return {
    getItem: () => value,
    setItem: (_key, next) => {
      value = next;
    },
  };
}

describe("sidebar preference storage", () => {
  it("defaults to expanded unless stored as false", () => {
    expect(parseSidebarExpanded(null)).toBe(true);
    expect(parseSidebarExpanded("true")).toBe(true);
    expect(parseSidebarExpanded("false")).toBe(false);
    expect(parseSidebarExpanded("other")).toBe(true);
  });

  it("reads and writes the expanded preference", () => {
    const storage = memoryStorage();
    expect(readSidebarExpanded(storage)).toBe(true);

    writeSidebarExpanded(storage, false);
    expect(readSidebarExpanded(storage)).toBe(false);

    writeSidebarExpanded(storage, true);
    expect(readSidebarExpanded(storage)).toBe(true);
  });

  it("falls back to expanded when storage reads throw", () => {
    const storage: SidebarStorage = {
      getItem: vi.fn(() => {
        throw new Error("blocked");
      }),
      setItem: vi.fn(),
    };
    expect(readSidebarExpanded(storage)).toBe(true);
  });

  it("ignores storage write failures", () => {
    const storage: SidebarStorage = {
      getItem: vi.fn(),
      setItem: vi.fn(() => {
        throw new Error("quota");
      }),
    };
    expect(() => writeSidebarExpanded(storage, false)).not.toThrow();
  });
});

describe("sidebar Escape handling", () => {
  it("ignores Escape already handled by an overlay", () => {
    expect(
      shouldHandleSidebarEscape({
        key: "Escape",
        defaultPrevented: true,
        hasOpenOverlay: false,
      })
    ).toBe(false);
    expect(
      shouldHandleSidebarEscape({
        key: "Escape",
        defaultPrevented: false,
        hasOpenOverlay: true,
      })
    ).toBe(false);
  });

  it("handles plain Escape only", () => {
    expect(
      shouldHandleSidebarEscape({
        key: "Escape",
        defaultPrevented: false,
        hasOpenOverlay: false,
      })
    ).toBe(true);
    expect(
      shouldHandleSidebarEscape({
        key: "Enter",
        defaultPrevented: false,
        hasOpenOverlay: false,
      })
    ).toBe(false);
  });

  it("detects open Radix floating layers", () => {
    const root = document.createElement("div");

    root.innerHTML = '<div role="dialog" data-state="closed"></div>';
    expect(hasOpenFloatingLayer(root)).toBe(false);

    root.innerHTML = '<div role="dialog" data-state="open"></div>';
    expect(hasOpenFloatingLayer(root)).toBe(true);

    root.innerHTML = '<div role="menu" data-state="open"></div>';
    expect(hasOpenFloatingLayer(root)).toBe(true);

    root.innerHTML = '<div role="listbox" data-state="open"></div>';
    expect(hasOpenFloatingLayer(root)).toBe(true);

    root.innerHTML = "<div data-radix-popper-content-wrapper></div>";
    expect(hasOpenFloatingLayer(root)).toBe(true);
  });
});
