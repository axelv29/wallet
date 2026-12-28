import type { ReactNode } from "react";

import { InfoHint } from "@/components/layout/info-hint";
import { cn } from "cn";

export function SettingsSection({
  title,
  description,
  hint,
  children,
  className,
}: {
  title: string;
  description?: string;
  hint?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "border-border border-b pt-8 pb-8 first:pt-0 last:border-b-0 last:pb-0",
        className
      )}
    >
      <div className="mb-3 space-y-1">
        <div className="flex items-center gap-1.5">
          <h2 className="text-base font-semibold">{title}</h2>
          {hint ? (
            <InfoHint label={`Más sobre ${title}`}>{hint}</InfoHint>
          ) : null}
        </div>
        {description ? (
          <p className="text-muted-foreground text-sm">{description}</p>
        ) : null}
      </div>
      {children}
    </section>
  );
}
