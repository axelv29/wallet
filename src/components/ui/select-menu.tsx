"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { Check, ChevronDown } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export interface SelectMenuOption {
  value: string;
  label: string;
  hint?: string;
}

export interface SelectMenuProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly SelectMenuOption[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

export function SelectMenu({
  id,
  value,
  onChange,
  options,
  placeholder = "Seleccionar…",
  disabled = false,
  className,
}: SelectMenuProps) {
  const [open, setOpen] = useState(false);
  const itemRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const current = options.find((option) => option.value === value);
  const currentLabel = current?.label ?? value;

  function handleListKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const items = options
      .map((option) => itemRefs.current[option.value])
      .filter((item): item is HTMLButtonElement => Boolean(item));
    if (items.length === 0) return;

    const activeIndex = items.indexOf(
      document.activeElement as HTMLButtonElement
    );
    let nextIndex = activeIndex;
    if (event.key === "ArrowDown") {
      nextIndex = activeIndex < 0 ? 0 : (activeIndex + 1) % items.length;
    } else if (event.key === "ArrowUp") {
      nextIndex =
        activeIndex < 0
          ? items.length - 1
          : (activeIndex - 1 + items.length) % items.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = items.length - 1;
    } else {
      return;
    }
    event.preventDefault();
    items[nextIndex]?.focus();
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-haspopup="listbox"
          disabled={disabled}
          className={cn(
            "focus-visible:border-muted-foreground/50 focus-visible:ring-muted-foreground/15 h-8 w-full justify-between gap-2 px-2.5 font-normal focus-visible:ring-2",
            className
          )}
        >
          <span
            className={cn(
              "truncate text-sm",
              !currentLabel && "text-muted-foreground"
            )}
          >
            {currentLabel || placeholder}
          </span>
          <ChevronDown className="text-muted-foreground size-3.5 shrink-0" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={6}
        className="w-[--radix-popover-trigger-width] min-w-48 p-1"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          requestAnimationFrame(() => itemRefs.current[value]?.focus());
        }}
      >
        <div
          role="listbox"
          aria-label="Opciones"
          onKeyDown={handleListKeyDown}
          className="flex flex-col gap-0.5"
        >
          {options.map((option) => {
            const selected = option.value === value;
            return (
              <button
                key={option.value}
                ref={(node) => {
                  itemRefs.current[option.value] = node;
                }}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                }}
                className={cn(
                  "focus-visible:ring-muted-foreground/30 flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors outline-none focus-visible:ring-2",
                  selected
                    ? "bg-accent text-accent-foreground"
                    : "text-foreground hover:bg-muted focus-visible:bg-muted"
                )}
              >
                <span className="min-w-0 flex-1 truncate">{option.label}</span>
                {option.hint ? (
                  <span className="text-muted-foreground text-xs tabular-nums">
                    {option.hint}
                  </span>
                ) : null}
                <Check
                  className={cn(
                    "size-3.5 shrink-0",
                    selected ? "opacity-100" : "opacity-0"
                  )}
                />
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
