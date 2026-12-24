export const SCROLLBAR_VISIBLE_ATTRIBUTE = "data-scrollbar-visible";
export const SCROLLBAR_REVEAL_MS = 900;
export const SCROLLBAR_HOVER_EDGE_PX = 16;

export interface ScrollEdgeRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export type ScrollAxis = "vertical" | "horizontal";

const SCROLLABLE_OVERFLOW_VALUES = new Set(["auto", "scroll", "overlay"]);

export function hasScrollableOverflow(
  scrollSize: number,
  clientSize: number,
  overflow: string
): boolean {
  return (
    SCROLLABLE_OVERFLOW_VALUES.has(overflow) && scrollSize > clientSize + 1
  );
}

export function isNearRightEdge(
  rect: ScrollEdgeRect,
  x: number,
  y: number,
  threshold = SCROLLBAR_HOVER_EDGE_PX
): boolean {
  return (
    x >= rect.right - threshold &&
    x <= rect.right &&
    y >= rect.top &&
    y <= rect.bottom
  );
}

export function isNearBottomEdge(
  rect: ScrollEdgeRect,
  x: number,
  y: number,
  threshold = SCROLLBAR_HOVER_EDGE_PX
): boolean {
  return (
    y >= rect.bottom - threshold &&
    y <= rect.bottom &&
    x >= rect.left &&
    x <= rect.right
  );
}

function getAxisMetrics(element: Element, axis: ScrollAxis) {
  if (axis === "vertical") {
    return {
      scrollSize: element.scrollHeight,
      clientSize: element.clientHeight,
    };
  }
  return { scrollSize: element.scrollWidth, clientSize: element.clientWidth };
}

function getAxisOverflow(element: Element, axis: ScrollAxis) {
  const style = window.getComputedStyle(element);
  return axis === "vertical" ? style.overflowY : style.overflowX;
}

function canScrollElement(element: Element, axis: ScrollAxis) {
  const { scrollSize, clientSize } = getAxisMetrics(element, axis);
  return hasScrollableOverflow(
    scrollSize,
    clientSize,
    getAxisOverflow(element, axis)
  );
}

function canScrollRoot(element: Element, axis: ScrollAxis) {
  const { scrollSize, clientSize } = getAxisMetrics(element, axis);
  return scrollSize > clientSize + 1;
}

function syncVisibility(
  element: Element,
  scrolling: Map<Element, number>,
  hovering: Set<Element>
) {
  const visible = scrolling.has(element) || hovering.has(element);
  if (visible) {
    if (!element.hasAttribute(SCROLLBAR_VISIBLE_ATTRIBUTE)) {
      element.setAttribute(SCROLLBAR_VISIBLE_ATTRIBUTE, "");
    }
  } else if (element.hasAttribute(SCROLLBAR_VISIBLE_ATTRIBUTE)) {
    element.removeAttribute(SCROLLBAR_VISIBLE_ATTRIBUTE);
  }
}

/**
 * Oculta los scrollbars por defecto y los revela al scrollear cualquier
 * contenedor o al apoyar el puntero sobre su borde derecho/inferior.
 * Usa listeners delegados en `document`, así cubre también portales de Radix
 * (menús, selects, popovers, diálogos y sheets).
 */
export function installScrollbarVisibility(): () => void {
  if (typeof document === "undefined") return () => {};

  const root = document.documentElement;
  const scrollingElement = document.scrollingElement ?? root;
  const scrolling = new Map<Element, number>();
  const hovering = new Set<Element>();

  let hoverFrame = 0;
  let pendingPointer: { x: number; y: number; target: Element | null } | null =
    null;

  const sync = (element: Element) =>
    syncVisibility(element, scrolling, hovering);

  const revealOnScroll = (element: Element) => {
    const existingTimer = scrolling.get(element);
    if (existingTimer !== undefined) window.clearTimeout(existingTimer);
    const timer = window.setTimeout(() => {
      scrolling.delete(element);
      sync(element);
    }, SCROLLBAR_REVEAL_MS);
    scrolling.set(element, timer);
    sync(element);
  };

  const updateHover = (x: number, y: number, start: Element | null) => {
    const next = new Set<Element>();
    let node = start;
    let guard = 0;

    while (node && node !== root && guard < 40) {
      const rect = node.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        if (isNearRightEdge(rect, x, y) && canScrollElement(node, "vertical")) {
          next.add(node);
        }
        if (
          isNearBottomEdge(rect, x, y) &&
          canScrollElement(node, "horizontal")
        ) {
          next.add(node);
        }
      }
      node = node.parentElement;
      guard += 1;
    }

    const viewportRect: ScrollEdgeRect = {
      left: 0,
      top: 0,
      right: window.innerWidth,
      bottom: window.innerHeight,
    };
    if (
      isNearRightEdge(viewportRect, x, y) &&
      canScrollRoot(scrollingElement, "vertical")
    ) {
      next.add(root);
    }
    if (
      isNearBottomEdge(viewportRect, x, y) &&
      canScrollRoot(scrollingElement, "horizontal")
    ) {
      next.add(root);
    }

    for (const element of Array.from(hovering)) {
      if (!next.has(element)) {
        hovering.delete(element);
        sync(element);
      }
    }
    for (const element of next) {
      if (!hovering.has(element)) {
        hovering.add(element);
        sync(element);
      }
    }
  };

  const flushPointer = () => {
    hoverFrame = 0;
    if (!pendingPointer) return;
    const { x, y, target } = pendingPointer;
    pendingPointer = null;
    updateHover(x, y, target);
  };

  const onPointerMove = (event: Event) => {
    const pointer = event as PointerEvent;
    if (pointer.pointerType === "touch") return;
    pendingPointer = {
      x: pointer.clientX,
      y: pointer.clientY,
      target: event.target instanceof Element ? event.target : null,
    };
    if (!hoverFrame) {
      hoverFrame = window.requestAnimationFrame(flushPointer);
    }
  };

  const clearHover = () => {
    pendingPointer = null;
    if (hoverFrame) {
      window.cancelAnimationFrame(hoverFrame);
      hoverFrame = 0;
    }
    for (const element of Array.from(hovering)) {
      hovering.delete(element);
      sync(element);
    }
  };

  const onScroll = (event: Event) => {
    const target = event.target === document ? root : event.target;
    if (!(target instanceof Element)) return;
    revealOnScroll(target);
  };

  document.addEventListener("scroll", onScroll, {
    capture: true,
    passive: true,
  });
  document.addEventListener("pointermove", onPointerMove, { passive: true });
  root.addEventListener("pointerleave", clearHover);
  window.addEventListener("blur", clearHover);

  return () => {
    document.removeEventListener("scroll", onScroll, true);
    document.removeEventListener("pointermove", onPointerMove);
    root.removeEventListener("pointerleave", clearHover);
    window.removeEventListener("blur", clearHover);
    pendingPointer = null;
    if (hoverFrame) window.cancelAnimationFrame(hoverFrame);
    for (const element of new Set<Element>([
      ...scrolling.keys(),
      ...hovering,
    ])) {
      element.removeAttribute(SCROLLBAR_VISIBLE_ATTRIBUTE);
    }
    for (const timer of scrolling.values()) window.clearTimeout(timer);
    scrolling.clear();
    hovering.clear();
    if (root.hasAttribute(SCROLLBAR_VISIBLE_ATTRIBUTE)) {
      root.removeAttribute(SCROLLBAR_VISIBLE_ATTRIBUTE);
    }
  };
}
