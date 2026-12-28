"use client";

import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import {
  DialogCard,
  DialogCardBody,
  DialogCardFooter,
  DialogCardHeader,
} from "@/components/ui/dialog-card";
import { FormField, FormSection } from "@/components/ui/form-layout";
import { SearchableSelect } from "@/components/ui/searchable-select";
import type { LocalCategory } from "@/lib/local/types";

export function BulkCategoryDialog({
  open,
  onOpenChange,
  categories,
  value,
  onValueChange,
  selectedCount,
  onApply,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: LocalCategory[];
  value: string;
  onValueChange: (value: string) => void;
  selectedCount: number;
  onApply: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogCard className="sm:max-w-sm">
        <DialogCardHeader
          title="Cambiar categoría"
          description={`Se aplicará a ${selectedCount} movimiento(s) seleccionado(s).`}
        />
        <DialogCardBody>
          <FormSection title="Categoría">
            <p className="text-muted-foreground text-xs">
              Se aplicará a {selectedCount} movimiento(s) seleccionado(s).
            </p>
            <FormField label="Nueva categoría" htmlFor="bulk-category">
              <SearchableSelect
                id="bulk-category"
                value={value}
                onChange={onValueChange}
                options={categories.map((category) => ({
                  value: category.name,
                  label: category.name,
                }))}
                placeholder="Elegí una categoría"
              />
            </FormField>
          </FormSection>
        </DialogCardBody>
        <DialogCardFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={onApply}>Aplicar</Button>
        </DialogCardFooter>
      </DialogCard>
    </Dialog>
  );
}
