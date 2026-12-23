import type { Metadata } from "next";

import { TransactionsView } from "@/components/transactions/transactions-view";
import type { TransactionViewFilters } from "@/lib/local/transaction-filters";

export const metadata: Metadata = {
  title: "Movimientos",
};

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const value = (key: string) =>
    typeof params[key] === "string" ? (params[key] as string) : undefined;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 md:p-8">
      <TransactionsView
        initialFilters={
          {
            accountId: value("accountId"),
            categoryName: value("categoryName"),
            month: value("month"),
            day: value("day"),
            search: value("q"),
            tag: value("tag"),
          } as Partial<TransactionViewFilters> & { day?: string }
        }
      />
    </div>
  );
}
