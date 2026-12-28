"use client";

import { Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import {
  DialogCard,
  DialogCardBody,
  DialogCardFooter,
  DialogCardHeader,
} from "@/components/ui/dialog-card";

export function ConfirmDeleteDialog({
  open,
  onOpenChange,
  count,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  count: number;
  onConfirm: () => void;
}) {
  const message =
    "Esta acción no se puede deshacer. Si el movimiento tiene desgloses o cuotas, también se eliminarán.";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogCard className="sm:max-w-sm">
        <DialogCardHeader
          title={`Eliminar ${count === 1 ? "movimiento" : "movimientos"}`}
          description={message}
        />
        <DialogCardBody className="text-muted-foreground py-4 text-xs leading-relaxed">
          {message}
        </DialogCardBody>
        <DialogCardFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button variant="destructive" onClick={onConfirm}>
            <Trash2 className="size-4" /> Eliminar
          </Button>
        </DialogCardFooter>
      </DialogCard>
    </Dialog>
  );
}
