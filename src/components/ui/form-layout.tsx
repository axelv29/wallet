"use client";

import type { ReactNode } from "react";

import { InfoHint } from "@/components/layout/info-hint";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

export function FormSection({
  title,
  hint,
  children,
  className,
}: {
  title: string;
  hint?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "border-border/60 border-t py-4 first:border-t-0 first:pt-0 last:pb-0",
        className
      )}
    >
      <div className="mb-3 flex items-center gap-1.5">
        <h3 className="text-muted-foreground text-xs font-medium">{title}</h3>
        {hint ? (
          <InfoHint label={`Más sobre ${title.toLowerCase()}`}>{hint}</InfoHint>
        ) : null}
      </div>
      <div className="grid gap-3">{children}</div>
    </section>
  );
}

export function FormField({
  label,
  htmlFor,
  hint,
  children,
  className,
}: {
  label: string;
  htmlFor?: string;
  hint?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("grid gap-1.5", className)}>
      <div className="flex min-h-4 items-center gap-1.5">
        <Label htmlFor={htmlFor} className="text-sm font-medium">
          {label}
        </Label>
        {hint ? (
          <InfoHint label={`Más sobre ${label.toLowerCase()}`}>{hint}</InfoHint>
        ) : null}
      </div>
      {children}
    </div>
  );
}

export function SwitchRow({
  id,
  label,
  hint,
  checked,
  onCheckedChange,
  children,
  className,
}: {
  id: string;
  label: string;
  hint?: ReactNode;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("grid gap-3", className)}>
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-1.5">
          <Label htmlFor={id} className="text-sm font-medium">
            {label}
          </Label>
          {hint ? (
            <InfoHint label={`Más sobre ${label.toLowerCase()}`}>
              {hint}
            </InfoHint>
          ) : null}
        </div>
        <Switch id={id} checked={checked} onCheckedChange={onCheckedChange} />
      </div>
      {checked && children ? (
        <div className="grid gap-3">{children}</div>
      ) : null}
    </div>
  );
}
