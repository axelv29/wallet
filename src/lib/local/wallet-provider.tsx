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
import { addDemoData } from "./demo-data";
import { createDefaultData, type LocalWalletData } from "./types";

const DEV_DEMO_FLAG = "mango:dev-demo-seeded";

interface WalletContextValue {
  data: LocalWalletData;
  ready: boolean;
  error: string | null;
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
  const dataRef = useRef<LocalWalletData>(data);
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
        let initial = loaded ?? createDefaultData();
        if (!loaded) {
          await repository.save(initial);
        }
        const canAutoSeed =
          process.env.NODE_ENV === "development" &&
          initial.accounts.length === 0 &&
          initial.transactions.length === 0 &&
          typeof window !== "undefined" &&
          window.localStorage.getItem(DEV_DEMO_FLAG) !== "1";
        if (canAutoSeed) {
          initial = addDemoData(initial);
          try {
            window.localStorage.setItem(DEV_DEMO_FLAG, "1");
          } catch {
            // Si el navegador bloquea localStorage, el seed sigue siendo válido.
          }
          await repository.save(initial);
        }
        dataRef.current = initial;
        setData(initial);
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

  const update = useCallback(
    (recipe: (current: LocalWalletData) => LocalWalletData) => {
      const next = recipe(dataRef.current);
      dataRef.current = next;
      setData(next);
      enqueueSave(next);
    },
    [enqueueSave]
  );

  const replace = useCallback(
    async (next: LocalWalletData) => {
      dataRef.current = next;
      setData(next);
      setError(null);
      await repository.save(next);
    },
    [repository]
  );

  const reset = useCallback(async () => {
    const initial = createDefaultData();
    await repository.clear();
    dataRef.current = initial;
    setData(initial);
    setError(null);
    await repository.save(initial);
  }, [repository]);

  const value = useMemo<WalletContextValue>(
    () => ({ data, ready, error, update, replace, reset, repository }),
    [data, ready, error, update, replace, reset, repository]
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
