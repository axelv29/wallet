import { describe, expect, it } from "vitest";

import { isSearchShortcut, isSearchShortcutBlocked } from "./keyboard";

describe("keyboard helpers", () => {
  it("detects Ctrl/Cmd+K without Alt", () => {
    expect(isSearchShortcut("k", true, false)).toBe(true);
    expect(isSearchShortcut("K", false, true)).toBe(true);
    expect(isSearchShortcut("k", true, false, true)).toBe(false);
    expect(isSearchShortcut("k", false, false)).toBe(false);
    expect(isSearchShortcut("j", true, false)).toBe(false);
  });

  it("blocks the shortcut inside inputs and floating layers", () => {
    expect(isSearchShortcutBlocked(null)).toBe(false);
    expect(isSearchShortcutBlocked(document.createElement("div"))).toBe(false);
    expect(isSearchShortcutBlocked(document.createElement("input"))).toBe(true);
    const dialog = document.createElement("div");
    dialog.setAttribute("role", "dialog");
    const child = document.createElement("span");
    dialog.appendChild(child);
    expect(isSearchShortcutBlocked(child)).toBe(true);
  });
});
