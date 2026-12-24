import { describe, expect, it } from "vitest";

import { DEFAULT_TAG_COLOR } from "@/lib/design/palette";
import {
  addTagToSelection,
  allSelectionExcluded,
  applyCategoryToSelection,
  ensureTag,
  nextSelectAll,
  removeSelectedIds,
  toggleExcludedForSelection,
  toggleSelectGroup,
  toggleSelectedId,
} from "./transaction-bulk";
import {
  createDefaultData,
  newTransaction,
  type LocalTransaction,
} from "./types";

function makeTx(overrides: Partial<LocalTransaction> = {}): LocalTransaction {
  return newTransaction({
    accountId: "11111111-1111-4111-8111-111111111111",
    date: "2026-12-10",
    amountMinor: -10000,
    payee: "Tienda",
    categoryName: "Otros",
    notes: "",
    tags: [],
    isReceivable: false,
    debtor: null,
    dueDate: null,
    receivableSettledAt: null,
    excluded: false,
    splitGroup: null,
    splitParentId: null,
    closingPeriod: null,
    amountExpression: null,
    installmentIndex: null,
    installmentCount: null,
    dedupeHash: null,
    ...overrides,
  });
}

describe("transaction-bulk selection", () => {
  it("toggles, selects all visible and removes ids", () => {
    expect(toggleSelectedId([], "a")).toEqual(["a"]);
    expect(toggleSelectedId(["a", "b"], "a")).toEqual(["b"]);
    expect(nextSelectAll([], ["a", "b"])).toEqual(["a", "b"]);
    expect(nextSelectAll(["a", "b"], ["a", "b"])).toEqual([]);
    expect(removeSelectedIds(["a", "b", "c"], ["b"])).toEqual(["a", "c"]);
  });

  it("toggles excluded state based on whether all selected are excluded", () => {
    const a = makeTx({ excluded: false });
    const b = makeTx({ excluded: true });
    const c = makeTx({ excluded: false });
    const txs = [a, b, c];

    expect(allSelectionExcluded(txs, [b.id])).toBe(true);
    expect(allSelectionExcluded(txs, [a.id, b.id])).toBe(false);
    expect(allSelectionExcluded(txs, [])).toBe(false);

    const included = toggleExcludedForSelection(txs, [a.id, b.id]);
    expect(included.find((tx) => tx.id === a.id)?.excluded).toBe(true);
    expect(included.find((tx) => tx.id === b.id)?.excluded).toBe(true);
    expect(included.find((tx) => tx.id === c.id)?.excluded).toBe(false);

    const reverted = toggleExcludedForSelection(included, [a.id, b.id]);
    expect(reverted.find((tx) => tx.id === a.id)?.excluded).toBe(false);
    expect(reverted.find((tx) => tx.id === b.id)?.excluded).toBe(false);
  });
});

describe("transaction-bulk bulk mutations", () => {
  it("applies category to selected rows and falls back to Sin asignar", () => {
    const a = makeTx();
    const b = makeTx();
    const result = applyCategoryToSelection([a, b], [a.id], "Ocio");
    expect(result[0].categoryName).toBe("Ocio");
    expect(result[1].categoryName).toBe("Otros");

    const fallback = applyCategoryToSelection([a], [a.id], "  ");
    expect(fallback[0].categoryName).toBe("Sin asignar");
  });

  it("adds tags only once and creates missing tags with the default color", () => {
    const a = makeTx({ tags: ["Viaje"] });
    const b = makeTx();
    const result = addTagToSelection([a, b], [a.id, b.id], " Viaje ");
    expect(result[0].tags).toEqual(["Viaje"]);
    expect(result[1].tags).toEqual(["Viaje"]);
    expect(addTagToSelection([b], [b.id], "  ")[0].tags).toEqual([]);

    const data = createDefaultData();
    const existing = ensureTag(data.tags, "Oculto");
    expect(existing).toBe(data.tags);

    const added = ensureTag(data.tags, "Viaje");
    expect(added).toHaveLength(data.tags.length + 1);
    expect(added.at(-1)).toMatchObject({
      name: "Viaje",
      color: DEFAULT_TAG_COLOR,
    });
  });
});

describe("group selection", () => {
  it("selects and clears a whole group without touching other ids", () => {
    expect(toggleSelectGroup(["a"], ["a", "b"])).toEqual(["a", "b"]);
    expect(toggleSelectGroup(["x", "a", "b"], ["a", "b"])).toEqual(["x"]);
    expect(toggleSelectGroup([], [])).toEqual([]);
  });
});
