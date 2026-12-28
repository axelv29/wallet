"use client";

import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import {
  DialogCard,
  DialogCardBody,
  DialogCardFooter,
  DialogCardHeader,
} from "@/components/ui/dialog-card";
import { brand } from "@/config/brand";

const STEPS = [
  {
    title: "Creá tus cuentas",
    text: "Agregá cuentas líquidas o tarjetas de crédito con su saldo inicial. Si cargás día de cierre y vencimiento en una tarjeta, vas a ver el resumen y estado de cada período.",
  },
  {
    title: "Registrá movimientos",
    text: "Cargá gastos e ingresos desde Nuevo movimiento o Transferir. Podés usar expresiones matemáticas en el monto, cuotas, etiquetas y divisiones en varias categorías.",
  },
  {
    title: "Organizá y editá",
    text: "Usá categorías y etiquetas para clasificar. En la tabla de Movimientos podés editar celdas con doble clic, seleccionar varios movimientos y aplicar cambios por lote.",
  },
  {
    title: "Revisá tus estadísticas",
    text: "En Estadísticas vas a ver la evolución mensual, gastos e ingresos por categoría, cobertura y patrimonio. Cambiá el período desde el menú lateral para comparar.",
  },
];

export function HelpDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogCard className="sm:max-w-lg">
        <DialogCardHeader
          title={`¿Cómo funciona ${brand.name}?`}
          description="Guía rápida para empezar a registrar tus movimientos."
        />
        <DialogCardBody>
          <ol className="flex flex-col gap-4">
            {STEPS.map((step, index) => (
              <li key={step.title} className="flex gap-3">
                <span className="bg-muted text-foreground flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums">
                  {index + 1}
                </span>
                <div className="flex flex-col gap-0.5">
                  <h3 className="text-sm font-medium">{step.title}</h3>
                  <p className="text-muted-foreground text-xs leading-relaxed">
                    {step.text}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </DialogCardBody>
        <DialogCardFooter>
          <Button onClick={() => onOpenChange(false)}>Entendido</Button>
        </DialogCardFooter>
      </DialogCard>
    </Dialog>
  );
}
