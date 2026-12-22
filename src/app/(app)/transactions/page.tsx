import type { Metadata } from "next";

import { TransactionsView } from "@/components/transactions/transactions-view";

export const metadata: Metadata = {
  title: "Movimientos",
};

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<{ accountId?: string }>;
}) {
  const { accountId } = await searchParams;
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 md:p-8">
      <TransactionsView initialAccountId={accountId} />
    </div>
  );
}
