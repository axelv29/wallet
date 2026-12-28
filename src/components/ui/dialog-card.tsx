"use client";

import type { ComponentProps, ReactNode } from "react";
import { X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export function DialogCard({
  className,
  children,
  ...props
}: ComponentProps<typeof DialogContent>) {
  return (
    <DialogContent
      showCloseButton={false}
      className={cn(
        "flex max-h-[90dvh] w-[calc(100%-1.5rem)] flex-col gap-0 overflow-hidden p-0",
        className
      )}
      {...props}
    >
      {children}
    </DialogContent>
  );
}

export function DialogCardHeader({
  title,
  description,
  children,
  className,
}: {
  title: ReactNode;
  description: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <DialogHeader
      className={cn(
        "border-border/60 relative shrink-0 border-b px-5 py-4 pr-14",
        className
      )}
    >
      <DialogTitle className="text-base font-semibold">{title}</DialogTitle>
      <DialogDescription className="sr-only">{description}</DialogDescription>
      {children}
      <DialogClose asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="absolute top-3 right-3"
          aria-label="Cerrar"
        >
          <X className="size-4" />
        </Button>
      </DialogClose>
    </DialogHeader>
  );
}

export function DialogCardBody({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("min-h-0 flex-1 overflow-y-auto px-5 py-4", className)}
      {...props}
    />
  );
}

export function DialogCardError({ children }: { children: ReactNode }) {
  return (
    <p
      role="alert"
      className="bg-destructive-soft text-destructive border-destructive/20 shrink-0 border-b px-5 py-2 text-xs"
    >
      {children}
    </p>
  );
}

export function DialogCardFooter({
  className,
  ...props
}: ComponentProps<typeof DialogFooter>) {
  return (
    <DialogFooter
      className={cn(
        "border-border/60 bg-muted/30 mx-0 mb-0 shrink-0 flex-col gap-2 rounded-none border-t px-5 py-3 sm:flex-row sm:justify-end [&>button]:w-full sm:[&>button]:w-auto",
        className
      )}
      {...props}
    />
  );
}
