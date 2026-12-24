import { convertMinor } from "@/lib/money";
import type {
  LocalAccount,
  LocalSettings,
  LocalWalletData,
} from "@/lib/local/types";
import type { WalletBalances } from "@/lib/local/adapters";

export interface SidebarAccountRow {
  account: LocalAccount;
  balanceMinor: number;
  showCurrencyCode: boolean;
}

export interface SidebarAccountGroup {
  key: string;
  label: string;
  quickAddType: string;
  accounts: SidebarAccountRow[];
  totalMinor: number | null;
}

function convertBalance(
  minor: number,
  currency: LocalAccount["currency"],
  settings: LocalSettings
): number | null {
  if (currency === settings.currency) return minor;
  const rate = settings.rates[currency];
  if (rate === undefined || rate <= 0) return null;
  return convertMinor(minor, rate);
}

export function buildSidebarAccountGroups(
  data: LocalWalletData,
  balances: WalletBalances
): SidebarAccountGroup[] {
  const active = data.accounts.filter((account) => !account.archivedAt);

  const customLabels: string[] = [];
  for (const type of data.accountTypes) {
    if (!customLabels.includes(type.label)) customLabels.push(type.label);
  }
  for (const account of active) {
    if (account.customType && !customLabels.includes(account.customType)) {
      customLabels.push(account.customType);
    }
  }

  const definitions: {
    key: string;
    label: string;
    quickAddType: string;
    match: (account: LocalAccount) => boolean;
  }[] = [
    {
      key: "liquid",
      label: "Líquidas",
      quickAddType: "liquid",
      match: (account) => account.type !== "credit_card" && !account.customType,
    },
    {
      key: "credit_card",
      label: "Tarjetas de crédito",
      quickAddType: "credit_card",
      match: (account) => account.type === "credit_card",
    },
    ...customLabels.map((label) => ({
      key: `custom:${label}`,
      label,
      quickAddType: `custom:${label}`,
      match: (account: LocalAccount) => account.customType === label,
    })),
  ];

  return definitions.map((definition) => {
    const accounts = active.filter(definition.match);
    let totalMinor: number | null = 0;
    const rows = accounts.map((account) => {
      const balanceMinor = balances.accountBalances[account.id] ?? 0;
      const converted = convertBalance(
        balanceMinor,
        account.currency,
        data.settings
      );
      if (converted === null) totalMinor = null;
      else if (totalMinor !== null) totalMinor += converted;
      return {
        account,
        balanceMinor,
        showCurrencyCode: account.currency !== data.settings.currency,
      };
    });
    return {
      key: definition.key,
      label: definition.label,
      quickAddType: definition.quickAddType,
      accounts: rows,
      totalMinor,
    };
  });
}
