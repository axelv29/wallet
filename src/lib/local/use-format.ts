"use client";

import { useMemo } from "react";

import type { Currency } from "@/lib/domain/schemas";
import { parseAmountToMinor } from "@/lib/money";
import { formatAmount } from "./adapters";
import { useWallet } from "./wallet-provider";

export function useMoneyFormat() {
  const { data } = useWallet();
  const settings = data.settings;

  return useMemo(
    () => ({
      settings,
      format: (minor: number, currency?: Currency) =>
        formatAmount(minor, settings, currency),
      parse: (input: string, currency?: Currency) =>
        parseAmountToMinor(input, currency ?? settings.currency),
    }),
    [settings]
  );
}
