"use client";

import { useState } from "react";
import { Check, Plus } from "lucide-react";

import { TxBadges } from "./transaction-badges";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { CARD_PAYMENT_TAG } from "@/lib/local/credit-card";
import type { LocalTag, LocalTransaction } from "@/lib/local/types";
import { cn } from "@/lib/utils";

const SYSTEM_TAGS = new Set([CARD_PAYMENT_TAG, "Oculto"]);

export function InlineTagsCell({
  tx,
  tags,
  tagColors,
  onSave,
}: {
  tx: LocalTransaction;
  tags: LocalTag[];
  tagColors: Map<string, string>;
  onSave: (tags: string[]) => boolean;
}) {
  const [open, setOpen] = useState(false);
  const [newTag, setNewTag] = useState("");
  const systemTags = tx.tags.filter((tag) => SYSTEM_TAGS.has(tag));
  const editableTags = tx.tags.filter((tag) => !SYSTEM_TAGS.has(tag));
  const tagNames = Array.from(
    new Set([...tags.map((tag) => tag.name), ...editableTags])
  ).filter((name) => !SYSTEM_TAGS.has(name));

  function save(nextEditable: string[]) {
    const normalized = nextEditable
      .map((name) => name.trim())
      .filter((name) => name.length > 0);
    const deduped = Array.from(new Set(normalized));
    onSave([...systemTags, ...deduped]);
  }

  function toggle(name: string) {
    save(
      editableTags.includes(name)
        ? editableTags.filter((tag) => tag !== name)
        : [...editableTags, name]
    );
  }

  function createTag() {
    const name = newTag.trim();
    if (!name) return;
    if (!tagNames.includes(name)) {
      save([...editableTags, name]);
    } else if (!editableTags.includes(name)) {
      toggle(name);
    }
    setNewTag("");
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setNewTag("");
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          title="Etiquetas · Clic para editar"
          className="hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:ring-ring/40 block w-full rounded px-0.5 text-left focus-visible:ring-2 focus-visible:outline-none"
        >
          <TxBadges tx={tx} tagColors={tagColors} />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64 space-y-2 p-2">
        <div
          role="group"
          aria-label="Etiquetas"
          className="flex max-h-52 flex-wrap gap-1.5 overflow-y-auto"
        >
          {tagNames.length === 0 ? (
            <p className="text-muted-foreground px-1 py-1 text-xs">
              Sin etiquetas
            </p>
          ) : (
            tagNames.map((name) => {
              const checked = editableTags.includes(name);
              return (
                <button
                  key={name}
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  onClick={() => toggle(name)}
                  className={cn(
                    "focus-visible:ring-muted-foreground/20 focus-visible:ring-offset-popover inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-colors outline-none focus-visible:ring-2 focus-visible:ring-offset-1",
                    checked
                      ? "border-foreground bg-muted text-foreground"
                      : "border-border text-muted-foreground hover:border-input hover:text-foreground"
                  )}
                >
                  {name}
                  {checked ? <Check className="size-3" /> : null}
                </button>
              );
            })
          )}
        </div>
        <div className="flex items-center gap-1.5 border-t pt-2">
          <Input
            value={newTag}
            onChange={(e) => setNewTag(e.target.value)}
            placeholder="Nueva etiqueta"
            aria-label="Nueva etiqueta"
            className="h-8"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                createTag();
              }
            }}
          />
          <Button
            size="icon-xs"
            variant="outline"
            onClick={createTag}
            aria-label="Agregar etiqueta"
            disabled={!newTag.trim()}
          >
            <Plus className="size-3.5" />
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
