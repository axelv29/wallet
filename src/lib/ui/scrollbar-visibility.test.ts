import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  SCROLLBAR_REVEAL_MS,
  SCROLLBAR_VISIBLE_ATTRIBUTE,
  hasScrollableOverflow,
  installScrollbarVisibility,
  isNearBottomEdge,
  isNearRightEdge,
} from "./scrollbar-visibility";

const RECT = { left: 0, top: 0, right: 300, bottom: 100 };

function mockRect(element: Element) {
  vi.spyOn(element, "getBoundingClientRect").mockReturnValue({
    ...RECT,
    width: RECT.right - RECT.left,
    height: RECT.bottom - RECT.top,
    x: RECT.left,
    y: RECT.top,
    toJSON: () => ({}),
  } as DOMRect);
}

function createScroller() {
  const scroller = document.createElement("div");
  scroller.style.overflowY = "auto";
  const child = document.createElement("div");
  scroller.appendChild(child);
  document.body.appendChild(scroller);
  Object.defineProperty(scroller, "scrollHeight", {
    configurable: true,
    value: 500,
  });
  Object.defineProperty(scroller, "clientHeight", {
    configurable: true,
    value: 100,
  });
  Object.defineProperty(scroller, "scrollWidth", {
    configurable: true,
    value: 300,
  });
  Object.defineProperty(scroller, "clientWidth", {
    configurable: true,
    value: 300,
  });
  mockRect(scroller);
  return { scroller, child };
}

describe("scrollbar visibility helpers", () => {
  it("detects the right edge hover zone", () => {
    expect(isNearRightEdge(RECT, 295, 50)).toBe(true);
    expect(isNearRightEdge(RECT, 284, 50)).toBe(true);
    expect(isNearRightEdge(RECT, 283, 50)).toBe(false);
    expect(isNearRightEdge(RECT, 301, 50)).toBe(false);
    expect(isNearRightEdge(RECT, 295, 120)).toBe(false);
  });

  it("detects the bottom edge hover zone", () => {
    expect(isNearBottomEdge(RECT, 150, 95)).toBe(true);
    expect(isNearBottomEdge(RECT, 150, 84)).toBe(true);
    expect(isNearBottomEdge(RECT, 150, 83)).toBe(false);
    expect(isNearBottomEdge(RECT, 150, 101)).toBe(false);
    expect(isNearBottomEdge(RECT, 320, 95)).toBe(false);
  });

  it("requires scrollable overflow and excess content", () => {
    expect(hasScrollableOverflow(500, 100, "auto")).toBe(true);
    expect(hasScrollableOverflow(500, 100, "scroll")).toBe(true);
    expect(hasScrollableOverflow(500, 100, "overlay")).toBe(true);
    expect(hasScrollableOverflow(500, 100, "hidden")).toBe(false);
    expect(hasScrollableOverflow(500, 100, "visible")).toBe(false);
    expect(hasScrollableOverflow(100, 100, "auto")).toBe(false);
    expect(hasScrollableOverflow(101, 100, "auto")).toBe(false);
  });
});

describe("installScrollbarVisibility", () => {
  let cleanup: (() => void) | null = null;
  let rafCallback: FrameRequestCallback | null = null;

  beforeEach(() => {
    vi.useFakeTimers();
    rafCallback = null;
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
      rafCallback = callback;
      return 1;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {
      rafCallback = null;
    });
  });

  afterEach(() => {
    cleanup?.();
    cleanup = null;
    vi.useRealTimers();
    vi.restoreAllMocks();
    document.body.innerHTML = "";
    document.documentElement.removeAttribute(SCROLLBAR_VISIBLE_ATTRIBUTE);
  });

  function pointerMove(target: Element, x: number, y: number) {
    target.dispatchEvent(
      new MouseEvent("pointermove", { bubbles: true, clientX: x, clientY: y })
    );
    rafCallback?.(0);
  }

  it("reveals on scroll and hides after the idle delay", () => {
    const { scroller } = createScroller();
    cleanup = installScrollbarVisibility();

    scroller.dispatchEvent(new Event("scroll"));
    expect(scroller.hasAttribute(SCROLLBAR_VISIBLE_ATTRIBUTE)).toBe(true);

    vi.advanceTimersByTime(SCROLLBAR_REVEAL_MS - 100);
    expect(scroller.hasAttribute(SCROLLBAR_VISIBLE_ATTRIBUTE)).toBe(true);

    scroller.dispatchEvent(new Event("scroll"));
    vi.advanceTimersByTime(SCROLLBAR_REVEAL_MS - 100);
    expect(scroller.hasAttribute(SCROLLBAR_VISIBLE_ATTRIBUTE)).toBe(true);

    vi.advanceTimersByTime(100);
    expect(scroller.hasAttribute(SCROLLBAR_VISIBLE_ATTRIBUTE)).toBe(false);
  });

  it("reveals when hovering the scroll edge and hides on leave", () => {
    const { scroller, child } = createScroller();
    cleanup = installScrollbarVisibility();

    pointerMove(child, 295, 50);
    expect(scroller.hasAttribute(SCROLLBAR_VISIBLE_ATTRIBUTE)).toBe(true);

    pointerMove(child, 150, 50);
    expect(scroller.hasAttribute(SCROLLBAR_VISIBLE_ATTRIBUTE)).toBe(false);

    pointerMove(child, 295, 50);
    expect(scroller.hasAttribute(SCROLLBAR_VISIBLE_ATTRIBUTE)).toBe(true);

    document.documentElement.dispatchEvent(new Event("pointerleave"));
    expect(scroller.hasAttribute(SCROLLBAR_VISIBLE_ATTRIBUTE)).toBe(false);
  });

  it("cleans up reveal attributes on unmount", () => {
    const { scroller, child } = createScroller();
    cleanup = installScrollbarVisibility();

    scroller.dispatchEvent(new Event("scroll"));
    pointerMove(child, 295, 50);
    expect(scroller.hasAttribute(SCROLLBAR_VISIBLE_ATTRIBUTE)).toBe(true);

    cleanup();
    cleanup = null;
    expect(scroller.hasAttribute(SCROLLBAR_VISIBLE_ATTRIBUTE)).toBe(false);
  });

  it("marks the document root when the page scrolls", () => {
    cleanup = installScrollbarVisibility();

    document.dispatchEvent(new Event("scroll"));
    expect(
      document.documentElement.hasAttribute(SCROLLBAR_VISIBLE_ATTRIBUTE)
    ).toBe(true);

    vi.advanceTimersByTime(SCROLLBAR_REVEAL_MS);
    expect(
      document.documentElement.hasAttribute(SCROLLBAR_VISIBLE_ATTRIBUTE)
    ).toBe(false);
  });
});
