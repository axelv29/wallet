import type { Metadata } from "next";

import { AccountsView } from "@/components/accounts/accounts-view";

export const metadata: Metadata = {
  title: "Cuentas",
};

export default function AccountsPage() {
  return (
    <div className="flex w-full flex-col gap-5 p-4 pb-24 md:gap-6 md:p-6 md:pb-8 xl:p-8">
      <AccountsView />
    </div>
  );
}
