"use client";

import { EyeOff, Pencil, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

export function TransactionsBulkBar({
  selectedCount,
  onToggleExcluded,
  onOpenEdit,
  onOpenCategory,
  tagOpen,
  onTagOpenChange,
  tagValue,
  onTagValueChange,
  onApplyTag,
  onDelete,
  onCancel,
}: {
  selectedCount: number;
  onToggleExcluded: () => void;
  onOpenEdit: () => void;
  onOpenCategory: () => void;
  tagOpen: boolean;
  onTagOpenChange: (open: boolean) => void;
  tagValue: string;
  onTagValueChange: (value: string) => void;
  onApplyTag: () => void;
  onDelete: () => void;
  onCancel: () => void;
}) {
  return (
    <Card className="bg-muted/40">
      <CardContent className="flex flex-wrap gap-2 py-2.5">
        <span className="text-sm font-medium">
          {selectedCount} seleccionados
        </span>
        <Button size="sm" variant="outline" onClick={onToggleExcluded}>
          <EyeOff className="size-3.5" /> Excluir / incluir
        </Button>
        <Button size="sm" variant="outline" onClick={onOpenEdit}>
          <Pencil className="size-3.5" /> Editar…
        </Button>
        <Button size="sm" variant="outline" onClick={onOpenCategory}>
          Cambiar categoría
        </Button>
        <Popover open={tagOpen} onOpenChange={onTagOpenChange}>
          <PopoverTrigger asChild>
            <Button size="sm" variant="outline">
              Agregar etiqueta
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-64 space-y-2">
            <Label htmlFor="bulk-tag">Etiqueta</Label>
            <Input
              id="bulk-tag"
              value={tagValue}
              onChange={(e) => onTagValueChange(e.target.value)}
              placeholder="Nombre"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  onApplyTag();
                }
              }}
            />
            <Button size="sm" onClick={onApplyTag}>
              Aplicar
            </Button>
          </PopoverContent>
        </Popover>
        <Button size="sm" variant="destructive" onClick={onDelete}>
          <Trash2 className="size-3.5" /> Eliminar
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={onCancel}
          className="ml-auto"
        >
          Cancelar
        </Button>
      </CardContent>
    </Card>
  );
}
