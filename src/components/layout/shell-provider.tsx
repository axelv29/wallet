"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { AccountFormDialog } from "@/components/accounts/account-form-dialog";
import { TransactionFormDialog } from "@/components/transactions/transaction-form-dialog";
import type { TransactionFormDefaults } from "@/components/transactions/transaction-form-dialog";
import { currentMonth } from "@/lib/local/credit-card";
import type { DashboardPeriod } from "@/lib/local/dashboard";

interface ShellContextValue {
  period: DashboardPeriod;
  setPeriod: (period: DashboardPeriod) => void;
  openQuickTransaction: (defaults?: TransactionFormDefaults) => void;
  openQuickAccount: (defaultType?: string) => void;
}

const ShellContext = createContext<ShellContextValue | null>(null);

export function ShellProvider({ children }: { children: ReactNode }) {
  const [period, setPeriodState] = useState<DashboardPeriod>(() => ({
    type: "month",
    month: currentMonth(),
  }));
  const [txOpen, setTxOpen] = useState(false);
  const [txDefaults, setTxDefaults] = useState<
    TransactionFormDefaults | undefined
  >();
  const [accountOpen, setAccountOpen] = useState(false);
  const [accountDefaultType, setAccountDefaultType] = useState<
    string | undefined
  >();

  const setPeriod = useCallback((next: DashboardPeriod) => {
    setPeriodState(next);
  }, []);

  const openQuickTransaction = useCallback(
    (defaults?: TransactionFormDefaults) => {
      setTxDefaults(defaults);
      setTxOpen(true);
    },
    []
  );

  const openQuickAccount = useCallback((defaultType?: string) => {
    setAccountDefaultType(defaultType);
    setAccountOpen(true);
  }, []);

  const value = useMemo<ShellContextValue>(
    () => ({ period, setPeriod, openQuickTransaction, openQuickAccount }),
    [period, setPeriod, openQuickTransaction, openQuickAccount]
  );

  return (
    <ShellContext.Provider value={value}>
      {children}
      {txOpen ? (
        <TransactionFormDialog
          open={txOpen}
          onOpenChange={setTxOpen}
          defaults={txDefaults}
        />
      ) : null}
      {accountOpen ? (
        <AccountFormDialog
          key={accountDefaultType ?? "new"}
          open={accountOpen}
          onOpenChange={setAccountOpen}
          defaultType={accountDefaultType}
        />
      ) : null}
    </ShellContext.Provider>
  );
}

export function useShell(): ShellContextValue {
  const ctx = useContext(ShellContext);
  if (!ctx) {
    throw new Error("useShell debe usarse dentro de ShellProvider.");
  }
  return ctx;
}
