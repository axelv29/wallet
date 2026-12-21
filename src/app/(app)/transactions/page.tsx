import type { Metadata } from "next";
import { ReceiptTextIcon } from "lucide-react";

import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = {
  title: "Movimientos",
};

export default function TransactionsPage() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 md:p-8">
      <PageHeader
        title="Movimientos"
        description="Todos tus ingresos y gastos, con filtros y búsqueda"
      />
      <EmptyState
        icon={ReceiptTextIcon}
        title="Todavía no hay movimientos"
        description="Cuando conectes tu cuenta de Supabase vas a poder crear, importar y editar movimientos."
      />
    </div>
  );
}
