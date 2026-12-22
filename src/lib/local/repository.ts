import { localWalletDataSchema } from "./schema";
import type { LocalWalletData } from "./types";

export interface LocalWalletRepository {
  load(): Promise<LocalWalletData | null>;
  save(data: LocalWalletData): Promise<void>;
  clear(): Promise<void>;
}

const DB_NAME = "mango-wallet";
const STORE_NAME = "wallet-state";
const STATE_KEY = "wallet";

export class IndexedDbWalletRepository implements LocalWalletRepository {
  private dbPromise: Promise<IDBDatabase> | null = null;

  private open(): Promise<IDBDatabase> {
    if (this.dbPromise) return this.dbPromise;
    this.dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () =>
        reject(request.error ?? new Error("No se pudo abrir IndexedDB."));
    });
    return this.dbPromise;
  }

  async load(): Promise<LocalWalletData | null> {
    const db = await this.open();
    const raw = await new Promise<unknown>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const request = tx.objectStore(STORE_NAME).get(STATE_KEY);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () =>
        reject(request.error ?? new Error("No se pudo leer IndexedDB."));
    });
    if (raw == null) return null;
    return localWalletDataSchema.parse(raw) as LocalWalletData;
  }

  async save(data: LocalWalletData): Promise<void> {
    const parsed = localWalletDataSchema.parse(data) as LocalWalletData;
    const db = await this.open();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).put(parsed, STATE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(tx.error ?? new Error("No se pudo guardar en IndexedDB."));
    });
  }

  async clear(): Promise<void> {
    const db = await this.open();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).delete(STATE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(tx.error ?? new Error("No se pudo limpiar IndexedDB."));
    });
  }
}

export class MemoryWalletRepository implements LocalWalletRepository {
  private data: LocalWalletData | null;

  constructor(initial: LocalWalletData | null = null) {
    this.data = initial;
  }

  async load(): Promise<LocalWalletData | null> {
    return this.data
      ? (localWalletDataSchema.parse(this.data) as LocalWalletData)
      : null;
  }

  async save(data: LocalWalletData): Promise<void> {
    this.data = localWalletDataSchema.parse(data) as LocalWalletData;
  }

  async clear(): Promise<void> {
    this.data = null;
  }
}

export function createDefaultRepository(): LocalWalletRepository {
  if (typeof indexedDB !== "undefined") {
    return new IndexedDbWalletRepository();
  }
  return new MemoryWalletRepository();
}

export const defaultRepository = createDefaultRepository();
