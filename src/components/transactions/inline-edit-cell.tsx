"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";

import { Input } from "@/components/ui/input";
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
  const listId = useId();

  useEffect(() => {
    if (!editing) return;
    inputRef.current?.focus();
    inputRef.current?.select();
  }, [editing]);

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

  function commit(fromBlur: boolean) {
    if (doneRef.current) return;
    if (draft === value) {
      doneRef.current = true;
      setInvalid(false);
      setEditing(false);
      return;
    }
    doneRef.current = true;
    const ok = onSave(draft);
    if (!ok) {
      if (fromBlur) {
        doneRef.current = false;
        setInvalid(false);
        setEditing(false);
      } else {
        doneRef.current = false;
        setInvalid(true);
        inputRef.current?.focus();
      }
      return;
    }
    setInvalid(false);
    setEditing(false);
  }

  if (editing) {
    return (
      <>
        <Input
          ref={inputRef}
          type={type}
          step={type === "number" ? "0.01" : undefined}
          inputMode={inputMode ?? (type === "number" ? "decimal" : undefined)}
          value={draft}
          list={suggestions && suggestions.length > 0 ? listId : undefined}
          aria-label={ariaLabel}
          aria-invalid={invalid}
          onChange={(e) => {
            setDraft(e.target.value);
            setInvalid(false);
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
        {suggestions && suggestions.length > 0 ? (
          <datalist id={listId}>
            {suggestions.map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>
        ) : null}
      </>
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
