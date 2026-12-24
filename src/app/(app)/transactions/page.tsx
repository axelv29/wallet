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
    <div className="flex w-full flex-col gap-4 p-4 pb-24 md:p-6 md:pb-24 lg:h-dvh lg:min-h-0 lg:overflow-hidden lg:pb-8 xl:px-8">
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
