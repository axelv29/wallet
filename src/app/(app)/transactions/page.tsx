import type { Metadata } from "next";

import { TransactionsView } from "@/components/transactions/transactions-view";
import { parseTransactionInitialFilters } from "@/lib/local/transaction-url";

export const metadata: Metadata = {
  title: "Movimientos",
};

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;

  return (
    <div className="flex w-full flex-col gap-4 p-4 pb-24 md:p-6 md:pb-24 lg:h-[calc(100dvh-1rem)] lg:min-h-0 lg:overflow-hidden lg:pb-8 xl:px-8">
      <TransactionsView
        initialFilters={parseTransactionInitialFilters(params)}
      />
    </div>
  );
}
