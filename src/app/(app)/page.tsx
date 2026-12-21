import {
  ArrowDownRightIcon,
  ArrowUpRightIcon,
  ReceiptTextIcon,
  WalletIcon,
} from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { MetricCard } from "@/components/stats/metric-card";
import { brand } from "@/config/brand";

export default function MonthPage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-4 md:p-8">
      <PageHeader
        title="Este mes"
        description={`Resumen del mes en ${brand.defaultCurrency} · los datos aparecerán cuando conectes tu cuenta`}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Ingresos"
          value="—"
          icon={ArrowUpRightIcon}
          tone="positive"
        />
        <MetricCard
          label="Gastos"
          value="—"
          icon={ArrowDownRightIcon}
          tone="negative"
        />
        <MetricCard label="Balance" value="—" icon={WalletIcon} />
        <MetricCard label="Movimientos" value="0" icon={ReceiptTextIcon} />
      </div>

      <div className="text-muted-foreground rounded-xl border border-dashed p-8 text-center text-sm">
        El detalle de movimientos del mes aparecerá aquí una vez que haya datos
        guardados en la nube.
      </div>
    </div>
  );
}
