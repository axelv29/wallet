import { describe, expect, it } from "vitest";

import { localWalletDataSchema } from "./schema";
import { createDefaultData } from "./types";
import { MemoryWalletRepository } from "./repository";

describe("MemoryWalletRepository y schema local", () => {
  it("guarda, valida y recupera datos sin pérdida", async () => {
    const repo = new MemoryWalletRepository();
    expect(await repo.load()).toBeNull();
    const data = createDefaultData();
    await repo.save(data);
    const loaded = await repo.load();
    expect(loaded?.settings.currency).toBe("UYU");
    expect(loaded?.categories.length).toBe(data.categories.length);
    expect(localWalletDataSchema.safeParse(loaded).success).toBe(true);
    await repo.clear();
    expect(await repo.load()).toBeNull();
  });
});
