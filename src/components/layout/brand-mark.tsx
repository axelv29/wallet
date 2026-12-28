import { Wallet } from "lucide-react";

import { cn } from "cn";

export function BrandMark({
  className,
  iconClassName,
}: {
  className?: string;
  iconClassName?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "bg-sidebar-primary text-sidebar-primary-foreground flex size-7 shrink-0 items-center justify-center rounded-md",
        className
      )}
    >
      <Wallet className={cn("size-4", iconClassName)} />
    </span>
  );
}
