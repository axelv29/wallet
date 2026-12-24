import { DEFAULT_TAG_COLOR } from "@/lib/design/palette";
import type { LocalTag, LocalTransaction } from "./types";

export function toggleSelectedId(selected: string[], id: string): string[] {
  return selected.includes(id)
    ? selected.filter((item) => item !== id)
    : [...selected, id];
}

export function nextSelectAll(
  selected: string[],
  visibleIds: string[]
): string[] {
  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selected.includes(id));
  return allVisibleSelected ? [] : visibleIds;
}

export function removeSelectedIds(selected: string[], ids: string[]): string[] {
  const idSet = new Set(ids);
  return selected.filter((id) => !idSet.has(id));
}

export function toggleSelectGroup(
  selected: string[],
  groupIds: string[]
): string[] {
  const groupSet = new Set(groupIds);
  const allSelected =
    groupIds.length > 0 && groupIds.every((id) => selected.includes(id));
  if (allSelected) {
    return selected.filter((id) => !groupSet.has(id));
  }
  return Array.from(new Set([...selected, ...groupIds]));
}

/** Indica si todos los movimientos seleccionados están excluidos de totales. */
export function allSelectionExcluded(
  transactions: LocalTransaction[],
  ids: string[]
): boolean {
  const idSet = new Set(ids);
  const selected = transactions.filter((tx) => idSet.has(tx.id));
  return selected.length > 0 && selected.every((tx) => tx.excluded);
}

export function toggleExcludedForSelection(
  transactions: LocalTransaction[],
  ids: string[]
): LocalTransaction[] {
  const idSet = new Set(ids);
  const nextExcluded = !allSelectionExcluded(transactions, ids);
  return transactions.map((tx) =>
    idSet.has(tx.id) ? { ...tx, excluded: nextExcluded } : tx
  );
}

export function applyCategoryToSelection(
  transactions: LocalTransaction[],
  ids: string[],
  categoryName: string
): LocalTransaction[] {
  const idSet = new Set(ids);
  const nextCategory = categoryName.trim() || "Sin asignar";
  return transactions.map((tx) =>
    idSet.has(tx.id) ? { ...tx, categoryName: nextCategory } : tx
  );
}

/** Agrega una etiqueta existente a la lista de tags sin duplicarla. */
export function ensureTag(
  tags: LocalTag[],
  name: string,
  color: string = DEFAULT_TAG_COLOR
): LocalTag[] {
  const normalized = name.trim();
  if (!normalized || tags.some((tag) => tag.name === normalized)) return tags;
  return [...tags, { id: crypto.randomUUID(), name: normalized, color }];
}

export function addTagToSelection(
  transactions: LocalTransaction[],
  ids: string[],
  tagName: string
): LocalTransaction[] {
  const name = tagName.trim();
  if (!name) return transactions;
  const idSet = new Set(ids);
  return transactions.map((tx) =>
    idSet.has(tx.id) && !tx.tags.includes(name)
      ? { ...tx, tags: [...tx.tags, name] }
      : tx
  );
}
