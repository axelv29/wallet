export function isSearchShortcut(
  key: string,
  ctrlKey: boolean,
  metaKey: boolean,
  altKey = false
): boolean {
  return (ctrlKey || metaKey) && !altKey && key.toLowerCase() === "k";
}

export function isSearchShortcutBlocked(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if ((target as HTMLElement).isContentEditable) return true;
  return Boolean(
    target.closest(
      '[role="dialog"], [role="alertdialog"], [role="menu"], [data-radix-popper-content-wrapper]'
    )
  );
}
