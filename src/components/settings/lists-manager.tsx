"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DEFAULT_TAG_COLOR, TAG_COLOR_PRESETS } from "@/lib/design/palette";
import { useWallet } from "@/lib/local/wallet-provider";
type EntityKind = "categories" | "tags" | "payees" | "accountTypes";

interface Entity {
  kind: EntityKind;
  id: string;
  name: string;
  icon?: string;
  color?: string;
}

const ICON_PRESETS = [
  "utensils",
  "shopping-cart",
  "car",
  "home",
  "zap",
  "heart",
  "sparkles",
  "shirt",
  "smartphone",
  "gift",
  "credit-card",
  "arrow-left-right",
  "sliders-horizontal",
  "circle-dashed",
  "tag",
];

export function ListsManager() {
  const { data, update } = useWallet();
  const [editing, setEditing] = useState<Entity | null>(null);
  const [draftName, setDraftName] = useState("");
  const [draftIcon, setDraftIcon] = useState("tag");
  const [draftColor, setDraftColor] = useState<string>(DEFAULT_TAG_COLOR);

  function openNew(kind: EntityKind) {
    setEditing({
      kind,
      id: "",
      name: "",
      icon: "tag",
      color: DEFAULT_TAG_COLOR,
    });
    setDraftName("");
    setDraftIcon("tag");
    setDraftColor(DEFAULT_TAG_COLOR);
  }

  function openEdit(entity: Entity) {
    setEditing(entity);
    setDraftName(entity.name);
    if (entity.kind === "categories" && entity.icon) setDraftIcon(entity.icon);
    if (entity.kind === "tags" && entity.color) setDraftColor(entity.color);
  }

  function save() {
    if (!editing) return;
    const name = draftName.trim();
    if (!name) {
      toast.error("Escribí un nombre.");
      return;
    }
    const { kind, id, name: oldName } = editing;
    update((current) => {
      if (kind === "categories") {
        const list = id
          ? current.categories.map((c) =>
              c.id === id ? { ...c, name, icon: draftIcon } : c
            )
          : [
              ...current.categories,
              { id: crypto.randomUUID(), name, icon: draftIcon },
            ];
        return { ...current, categories: list };
      }
      if (kind === "tags") {
        const list = id
          ? current.tags.map((t) =>
              t.id === id ? { ...t, name, color: draftColor } : t
            )
          : [
              ...current.tags,
              { id: crypto.randomUUID(), name, color: draftColor },
            ];
        const transactions =
          oldName && oldName !== name
            ? current.transactions.map((tx) => ({
                ...tx,
                tags: tx.tags.map((t) => (t === oldName ? name : t)),
              }))
            : current.transactions;
        return { ...current, tags: list, transactions };
      }
      if (kind === "payees") {
        const list = id
          ? current.payees.map((p) => (p.id === id ? { ...p, name } : p))
          : [...current.payees, { id: crypto.randomUUID(), name }];
        const transactions = oldName
          ? current.transactions.map((tx) => ({
              ...tx,
              payee: tx.payee === oldName ? name : tx.payee,
            }))
          : current.transactions;
        return { ...current, payees: list, transactions };
      }
      const list = id
        ? current.accountTypes.map((t) =>
            t.id === id ? { ...t, label: name } : t
          )
        : [...current.accountTypes, { id: crypto.randomUUID(), label: name }];
      return { ...current, accountTypes: list };
    });
    toast.success(id ? "Actualizado." : "Agregado.");
    setEditing(null);
  }

  function remove(entity: Entity) {
    const { kind, id, name } = entity;
    update((current) => {
      if (kind === "categories") {
        return {
          ...current,
          categories: current.categories.filter((c) => c.id !== id),
          settings: {
            ...current.settings,
            excludedBalanceCats: current.settings.excludedBalanceCats.filter(
              (c) => c !== name
            ),
          },
        };
      }
      if (kind === "tags") {
        return {
          ...current,
          tags: current.tags.filter((t) => t.id !== id),
          transactions: current.transactions.map((tx) => ({
            ...tx,
            tags: tx.tags.filter((t) => t !== name),
          })),
        };
      }
      if (kind === "payees") {
        return {
          ...current,
          payees: current.payees.filter((p) => p.id !== id),
        };
      }
      return {
        ...current,
        accountTypes: current.accountTypes.filter((t) => t.id !== id),
      };
    });
    toast.success("Eliminado.");
  }

  function renderRows(kind: EntityKind) {
    const items: Entity[] =
      kind === "categories"
        ? data.categories.map((c) => ({
            kind,
            id: c.id,
            name: c.name,
            icon: c.icon,
          }))
        : kind === "tags"
          ? data.tags.map((t) => ({
              kind,
              id: t.id,
              name: t.name,
              color: t.color,
            }))
          : kind === "payees"
            ? data.payees.map((p) => ({ kind, id: p.id, name: p.name }))
            : data.accountTypes.map((t) => ({ kind, id: t.id, name: t.label }));

    if (items.length === 0) {
      return (
        <p className="text-muted-foreground py-6 text-center text-sm">
          Sin elementos.
        </p>
      );
    }

    return (
      <div className="divide-y rounded-md border">
        {items.map((entity) => (
          <div
            key={entity.id}
            className="flex items-center justify-between gap-2 px-3 py-2"
          >
            <div className="flex min-w-0 items-center gap-2">
              {entity.kind === "tags" && (
                <span
                  className="size-3 shrink-0 rounded-full"
                  style={{ backgroundColor: entity.color }}
                />
              )}
              <span className="truncate text-sm">{entity.name}</span>
            </div>
            <div className="flex shrink-0 gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label="Editar"
                onClick={() => openEdit(entity)}
              >
                <Pencil className="size-3.5" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label="Eliminar"
                onClick={() => remove(entity)}
              >
                <Trash2 className="text-destructive size-3.5" />
              </Button>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Listas</CardTitle>
        <CardDescription>
          Categorías, etiquetas, beneficiarios y tipos de cuenta personalizados.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="categories">
          <TabsList className="flex w-full flex-wrap">
            <TabsTrigger value="categories">
              Categorías ({data.categories.length})
            </TabsTrigger>
            <TabsTrigger value="tags">
              Etiquetas ({data.tags.length})
            </TabsTrigger>
            <TabsTrigger value="payees">
              Beneficiarios ({data.payees.length})
            </TabsTrigger>
            <TabsTrigger value="accountTypes">
              Tipos ({data.accountTypes.length})
            </TabsTrigger>
          </TabsList>
          {(["categories", "tags", "payees", "accountTypes"] as const).map(
            (kind) => (
              <TabsContent key={kind} value={kind} className="space-y-3 pt-3">
                <div className="flex justify-end">
                  <Button type="button" size="sm" onClick={() => openNew(kind)}>
                    <Plus className="mr-1 size-4" /> Agregar
                  </Button>
                </div>
                {renderRows(kind)}
              </TabsContent>
            )
          )}
        </Tabs>
      </CardContent>

      <Dialog
        open={Boolean(editing)}
        onOpenChange={(open) => !open && setEditing(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing?.id ? "Editar" : "Agregar"}{" "}
              {editing?.kind === "categories"
                ? "categoría"
                : editing?.kind === "tags"
                  ? "etiqueta"
                  : editing?.kind === "payees"
                    ? "beneficiario"
                    : "tipo de cuenta"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="list-name">Nombre</Label>
              <Input
                id="list-name"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                autoFocus
              />
            </div>
            {editing?.kind === "categories" && (
              <div className="space-y-1">
                <Label>Ícono</Label>
                <div className="flex flex-wrap gap-1">
                  {ICON_PRESETS.map((icon) => (
                    <Button
                      key={icon}
                      type="button"
                      size="xs"
                      variant={draftIcon === icon ? "default" : "outline"}
                      onClick={() => setDraftIcon(icon)}
                      title={icon}
                    >
                      {icon.slice(0, 6)}
                    </Button>
                  ))}
                </div>
              </div>
            )}
            {editing?.kind === "tags" && (
              <div className="space-y-1">
                <Label>Color</Label>
                <div className="flex flex-wrap items-center gap-2">
                  {TAG_COLOR_PRESETS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setDraftColor(color)}
                      aria-label={color}
                      className="size-6 rounded-full border-2"
                      style={{
                        backgroundColor: color,
                        borderColor:
                          draftColor === color
                            ? "var(--foreground)"
                            : "transparent",
                      }}
                    />
                  ))}
                  <Input
                    type="color"
                    value={draftColor}
                    onChange={(e) => setDraftColor(e.target.value)}
                    className="h-8 w-12 p-0"
                  />
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditing(null)}
            >
              Cancelar
            </Button>
            <Button type="button" onClick={save}>
              Guardar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
