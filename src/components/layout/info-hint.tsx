"use client";

import { useState, type ReactNode } from "react";
import { InfoIcon } from "lucide-react";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "cn";

export function InfoHint({
  label,
  children,
  side = "top",
  align = "start",
  className,
}: {
  label: string;
  children: ReactNode;
  side?: "top" | "right" | "bottom" | "left";
  align?: "start" | "center" | "end";
  className?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label={label}
              className={cn(
                "text-subtle-foreground hover:text-foreground focus-visible:ring-ring inline-flex size-4 shrink-0 items-center justify-center rounded-full transition-colors focus-visible:ring-2 focus-visible:outline-none",
                className
              )}
            >
              <InfoIcon className="size-3.5" />
            </button>
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent
          side={side}
          className="max-w-72 text-xs leading-relaxed"
        >
          {children}
        </TooltipContent>
      </Tooltip>
      <PopoverContent
        side={side}
        align={align}
        className="text-muted-foreground w-72 text-xs leading-relaxed"
      >
        {children}
      </PopoverContent>
    </Popover>
  );
}
