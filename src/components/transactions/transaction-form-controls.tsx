"use client";

import { ArrowDownLeft, ArrowUpRight } from "lucide-react";

import { cn } from "@/lib/utils";

export { FormField, FormSection, SwitchRow } from "@/components/ui/form-layout";

export type TransactionSign = "expense" | "income";

export function SignToggle({
  value,
  onChange,
}: {
  value: TransactionSign;
  onChange: (value: TransactionSign) => void;
}) {
  // Botones con foco y tamaño consistentes; el estado activo levanta apenas
  // sobre la pista hundida, sin usar el azul genérico de un select nativo.
  return (
    <div
      role="radiogroup"
      aria-label="Tipo de movimiento"
      className="bg-muted grid h-8 grid-cols-2 gap-1 rounded-lg p-0.5"
    >
      <button
        type="button"
        role="radio"
        aria-checked={value === "expense"}
        onClick={() => onChange("expense")}
        className={cn(
          "focus-visible:ring-muted-foreground/20 inline-flex h-7 items-center justify-center gap-1.5 rounded-md text-xs font-medium transition-colors outline-none focus-visible:ring-2",
          value === "expense"
            ? "bg-card text-foreground shadow-card"
            : "text-muted-foreground hover:text-foreground"
        )}
      >
        <ArrowDownLeft
          className={cn(
            "size-3.5",
            value === "expense" ? "text-destructive" : undefined
          )}
        />
        Gasto
      </button>
      <button
        type="button"
        role="radio"
        aria-checked={value === "income"}
        onClick={() => onChange("income")}
        className={cn(
          "focus-visible:ring-muted-foreground/20 inline-flex h-7 items-center justify-center gap-1.5 rounded-md text-xs font-medium transition-colors outline-none focus-visible:ring-2",
          value === "income"
            ? "bg-card text-foreground shadow-card"
            : "text-muted-foreground hover:text-foreground"
        )}
      >
        <ArrowUpRight
          className={cn(
            "size-3.5",
            value === "income" ? "text-success" : undefined
          )}
        />
        Ingreso
      </button>
    </div>
  );
}
