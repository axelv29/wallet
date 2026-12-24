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
        "border-border border-b pb-6 last:border-b-0 last:pb-0",
        className
      )}
    >
      <div className="mb-3 space-y-1">
        <div className="flex items-center gap-1.5">
          <h2 className="font-heading text-[15px] font-semibold">{title}</h2>
          {hint ? (
            <InfoHint label={`Más sobre ${title}`}>{hint}</InfoHint>
          ) : null}
        </div>
        {description ? (
          <p className="text-muted-foreground text-[13px]">{description}</p>
        ) : null}
      </div>
      {children}
    </section>
  );
}
