import type { Metadata } from "next";
import { WalletIcon } from "lucide-react";

import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = {
  title: "Cuentas",
};

export default function AccountsPage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-4 md:p-8">
      <PageHeader
        title="Cuentas"
        description="Efectivo, débito, tarjetas de crédito y otras cuentas"
      />
      <EmptyState
        icon={WalletIcon}
        title="Sin cuentas todavía"
        description="Creá tu primera cuenta para empezar a registrar movimientos y ver el estado del mes."
      />
    </div>
  );
}
