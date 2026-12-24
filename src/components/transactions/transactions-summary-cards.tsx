"use client";

import { Card, CardContent } from "@/components/ui/card";

export function TransactionsSummaryCards({
  netWorthMinor,
  projectedMinor,
  incomeMinor,
  expenseMinor,
  format,
}: {
  netWorthMinor: number;
  projectedMinor: number;
  incomeMinor: number;
  expenseMinor: number;
  format: (minor: number) => string;
}) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Card>
        <CardContent className="flex flex-col gap-1 py-3">
          <span className="text-muted-foreground text-xs">Patrimonio</span>
          <span className="text-lg font-semibold tabular-nums">
            {format(netWorthMinor)}
          </span>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="flex flex-col gap-1 py-3">
          <span className="text-muted-foreground text-xs">
            Cobertura proyectada
          </span>
          <span className="text-lg font-semibold tabular-nums">
            {format(projectedMinor)}
          </span>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="flex flex-col gap-1 py-3">
          <span className="text-muted-foreground text-xs">
            Ingresos del filtro
          </span>
          <span className="text-success text-lg font-semibold tabular-nums">
            {format(incomeMinor)}
          </span>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="flex flex-col gap-1 py-3">
          <span className="text-muted-foreground text-xs">
            Gastos del filtro
          </span>
          <span className="text-lg font-semibold tabular-nums">
            {format(-expenseMinor)}
          </span>
        </CardContent>
      </Card>
    </div>
  );
}
