"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
} from "@/components/ui/popover";
import { cn } from "cn";

export function InlineEditCell({
  value,
  display,
  ariaLabel,
  onSave,
  type = "text",
  inputMode,
  suggestions,
  align = "left",
  className,
  inputClassName,
}: {
  value: string;
  display: ReactNode;
  ariaLabel: string;
  onSave: (value: string) => boolean;
  type?: "text" | "date" | "number";
  inputMode?: "decimal" | "text";
  suggestions?: string[];
  align?: "left" | "right";
  className?: string;
  inputClassName?: string;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [invalid, setInvalid] = useState(false);
  const doneRef = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!editing) return;
    inputRef.current?.focus();
    inputRef.current?.select();
  }, [editing]);

  const normalizedDraft = draft.trim().toLowerCase();
  const matchingSuggestions = (suggestions ?? [])
    .filter(
      (item) => !normalizedDraft || item.toLowerCase().includes(normalizedDraft)
    )
    .slice(0, 8);
  const showSuggestions =
    editing &&
    matchingSuggestions.length > 0 &&
    !(
      matchingSuggestions.length === 1 &&
      matchingSuggestions[0].toLowerCase() === normalizedDraft
    );

  function begin() {
    doneRef.current = false;
    setDraft(value);
    setInvalid(false);
    setEditing(true);
  }

  function cancel() {
    doneRef.current = true;
    setInvalid(false);
    setEditing(false);
  }

  function finishWith(nextValue: string): boolean {
    const ok = onSave(nextValue);
    if (!ok) {
      doneRef.current = false;
      setInvalid(true);
      inputRef.current?.focus();
      return false;
    }
    setDraft(nextValue);
    setInvalid(false);
    setEditing(false);
    return true;
  }

  function chooseSuggestion(item: string) {
    if (doneRef.current) return;
    doneRef.current = true;
    finishWith(item);
  }

  function commit(fromBlur: boolean) {
    if (doneRef.current) return;
    if (draft === value) {
      doneRef.current = true;
      setInvalid(false);
      setEditing(false);
      return;
    }
    doneRef.current = true;
    const ok = finishWith(draft);
    if (!ok && fromBlur) {
      doneRef.current = false;
      setInvalid(false);
      setEditing(false);
    }
  }

  if (editing) {
    return (
      <Popover open={showSuggestions} onOpenChange={() => undefined}>
        <PopoverAnchor asChild>
          <Input
            ref={inputRef}
            type={type}
            step={type === "number" ? "0.01" : undefined}
            inputMode={inputMode ?? (type === "number" ? "decimal" : undefined)}
            value={draft}
            aria-label={ariaLabel}
            aria-invalid={invalid}
            autoComplete="off"
            onChange={(e) => {
              setDraft(e.target.value);
              setInvalid(false);
              doneRef.current = false;
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                commit(false);
              } else if (e.key === "Escape") {
                e.preventDefault();
                cancel();
              }
            }}
            onBlur={() => {
              if (!doneRef.current) commit(true);
            }}
            className={cn(
              "h-7 px-1.5 text-sm",
              align === "right" && "text-right tabular-nums",
              invalid && "border-destructive focus-visible:ring-destructive/20",
              inputClassName
            )}
          />
        </PopoverAnchor>
        <PopoverContent
          align="start"
          sideOffset={2}
          className="w-64 max-w-[80vw] gap-0 p-1"
          onOpenAutoFocus={(e) => e.preventDefault()}
          onCloseAutoFocus={(e) => e.preventDefault()}
          onInteractOutside={(e) => e.preventDefault()}
        >
          <div
            role="listbox"
            aria-label={`${ariaLabel} sugerencias`}
            className="max-h-48 overflow-y-auto"
          >
            {matchingSuggestions.map((item) => (
              <button
                key={item}
                type="button"
                role="option"
                aria-selected={item === draft}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => chooseSuggestion(item)}
                className={cn(
                  "hover:bg-muted focus-visible:bg-muted text-popover-foreground flex w-full items-center rounded-md px-2 py-1.5 text-left text-sm outline-none",
                  item === draft && "bg-muted"
                )}
              >
                {item}
              </button>
            ))}
          </div>
        </PopoverContent>
      </Popover>
    );
  }

  return (
    <button
      type="button"
      onDoubleClick={begin}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === "F2") {
          e.preventDefault();
          begin();
        }
      }}
      title={`${ariaLabel} · Doble clic para editar`}
      className={cn(
        "hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:ring-ring/40 block w-full truncate rounded px-0.5 text-left focus-visible:ring-2 focus-visible:outline-none",
        align === "right" && "text-right",
        className
      )}
    >
      {display}
    </button>
  );
}
