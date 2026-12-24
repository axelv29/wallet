"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";

import { defaultRepository, type LocalWalletRepository } from "./repository";
import { createDemoWalletData, stripDemoData } from "./demo-data";
import { createDefaultData, type LocalWalletData } from "./types";

interface WalletContextValue {
  data: LocalWalletData;
  ready: boolean;
  error: string | null;
  /** Sandbox en memoria: los cambios no se escriben en IndexedDB. */
  demoMode: boolean;
  enterDemoMode: () => void;
  exitDemoMode: () => void;
  update: (recipe: (current: LocalWalletData) => LocalWalletData) => void;
  replace: (next: LocalWalletData) => Promise<void>;
  reset: () => Promise<void>;
  repository: LocalWalletRepository;
}

const WalletContext = createContext<WalletContextValue | null>(null);

export function WalletProvider({
  children,
  repository = defaultRepository,
}: {
  children: ReactNode;
  repository?: LocalWalletRepository;
}) {
  const [data, setData] = useState<LocalWalletData>(() => createDefaultData());
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [demoMode, setDemoMode] = useState(false);
  const dataRef = useRef<LocalWalletData>(data);
  const realDataRef = useRef<LocalWalletData | null>(null);
  const demoModeRef = useRef(false);
  const queueRef = useRef<Promise<void>>(Promise.resolve());

  const enqueueSave = useCallback(
    (next: LocalWalletData) => {
      queueRef.current = queueRef.current
        .catch(() => undefined)
        .then(() => repository.save(next))
        .catch((err: unknown) => {
          const message =
            err instanceof Error
              ? err.message
              : "No se pudo guardar localmente.";
          setError(message);
          toast.error(message);
        });
    },
    [repository]
  );

  useEffect(() => {
    let active = true;
    repository
      .load()
      .then(async (loaded) => {
        if (!active) return;
        let restored = loaded;
        if (restored) {
          const cleaned = stripDemoData(restored);
          if (cleaned !== restored) {
            restored = cleaned;
            await repository.save(cleaned);
          }
        } else {
          restored = createDefaultData();
          await repository.save(restored);
        }
        realDataRef.current = restored;
        dataRef.current = restored;
        setData(restored);
        setReady(true);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? `No se pudo leer la base local: ${err.message}`
            : "No se pudo leer la base local."
        );
        setReady(true);
      });
    return () => {
      active = false;
    };
  }, [repository]);

  const enterDemoMode = useCallback(() => {
    if (demoModeRef.current) return;
    demoModeRef.current = true;
    setDemoMode(true);
    const demo = createDemoWalletData();
    dataRef.current = demo;
    setData(demo);
    setError(null);
  }, []);

  const exitDemoMode = useCallback(() => {
    if (!demoModeRef.current) return;
    demoModeRef.current = false;
    setDemoMode(false);
    const real = realDataRef.current ?? createDefaultData();
    dataRef.current = real;
    setData(real);
    setError(null);
  }, []);

  const update = useCallback(
    (recipe: (current: LocalWalletData) => LocalWalletData) => {
      const next = recipe(dataRef.current);
      dataRef.current = next;
      setData(next);
      if (demoModeRef.current) return;
      enqueueSave(next);
    },
    [enqueueSave]
  );

  const replace = useCallback(
    async (next: LocalWalletData) => {
      dataRef.current = next;
      setData(next);
      setError(null);
      if (demoModeRef.current) return;
      realDataRef.current = next;
      await repository.save(next);
    },
    [repository]
  );

  const reset = useCallback(async () => {
    if (demoModeRef.current) {
      const demo = createDemoWalletData();
      dataRef.current = demo;
      setData(demo);
      setError(null);
      return;
    }
    const initial = createDefaultData();
    await repository.clear();
    dataRef.current = initial;
    realDataRef.current = initial;
    setData(initial);
    setError(null);
    await repository.save(initial);
  }, [repository]);

  const value = useMemo<WalletContextValue>(
    () => ({
      data,
      ready,
      error,
      demoMode,
      enterDemoMode,
      exitDemoMode,
      update,
      replace,
      reset,
      repository,
    }),
    [
      data,
      ready,
      error,
      demoMode,
      enterDemoMode,
      exitDemoMode,
      update,
      replace,
      reset,
      repository,
    ]
  );

  return (
    <WalletContext.Provider value={value}>{children}</WalletContext.Provider>
  );
}

export function useWallet(): WalletContextValue {
  const ctx = useContext(WalletContext);
  if (!ctx) {
    throw new Error("useWallet debe usarse dentro de WalletProvider.");
  }
  return ctx;
}
