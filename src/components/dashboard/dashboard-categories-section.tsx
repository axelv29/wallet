"use client";

import { EyeIcon, EyeOffIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { CategorySlice } from "@/lib/local/dashboard";

import { DashboardDonut, getCategoryColor } from "./donut-chart";

export function DashboardCategoriesSection({
  categories,
  hidden,
  categoryMode,
  onToggleMode,
  onToggleHidden,
  onGoCategory,
  format,
}: {
  categories: CategorySlice[];
  hidden: Set<string>;
  categoryMode: "expense" | "income";
  onToggleMode: () => void;
  onToggleHidden: (name: string) => void;
  onGoCategory: (name: string) => void;
  format: (minor: number) => string;
}) {
  const visible = categories
    .filter((c) => !hidden.has(c.name))
    .sort((a, b) => b.amountMinor - a.amountMinor);

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
        <CardTitle>
          {categoryMode === "expense"
            ? "Distribución de gastos"
            : "Distribución de ingresos"}
        </CardTitle>
        <Button variant="outline" size="sm" onClick={onToggleMode}>
          {categoryMode === "expense" ? "Ver ingresos" : "Ver gastos"}
        </Button>
      </CardHeader>
      <CardContent>
        {categories.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            Sin datos en este período.
          </p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-[minmax(0,170px)_minmax(0,1fr)] sm:items-start 2xl:grid-cols-[190px_minmax(0,1fr)]">
            <div className="flex min-w-0 items-center justify-center">
              <DashboardDonut
                slices={categories}
                hidden={hidden}
                format={format}
                totalLabel={
                  categoryMode === "expense" ? "Total gastos" : "Total ingresos"
                }
              />
            </div>
            <div className="flex min-w-0 flex-col gap-2.5">
              {visible.length === 0 ? (
                <p className="text-muted-foreground text-sm">
                  Todas las categorías están ocultas.
                </p>
              ) : null}
              {visible.map((cat) => {
                const original = categories.find((c) => c.name === cat.name)!;
                const colorIndex = categories.indexOf(original);
                return (
                  <div key={cat.name} className="flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2 text-[13px]">
                      <button
                        type="button"
                        onClick={() => onGoCategory(cat.name)}
                        className="flex min-w-0 flex-1 items-center gap-1.5 text-left hover:underline"
                        title={`Ver movimientos de ${cat.name}`}
                      >
                        <span
                          className="size-2.5 shrink-0 rounded-full"
                          style={{
                            backgroundColor: getCategoryColor(colorIndex),
                          }}
                        />
                        <span className="truncate">{cat.name}</span>
                      </button>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <span className="text-muted-foreground w-8 text-right text-xs tabular-nums">
                          {cat.pct.toFixed(0)}%
                        </span>
                        <span className="font-medium whitespace-nowrap tabular-nums">
                          {format(cat.amountMinor)}
                        </span>
                        {cat.changePct !== null ? (
                          <Badge
                            variant={
                              (categoryMode === "expense" &&
                                cat.changePct > 0) ||
                              (categoryMode === "income" && cat.changePct < 0)
                                ? "destructive"
                                : "secondary"
                            }
                          >
                            {cat.changePct > 0 ? "↑" : "▼"}{" "}
                            {Math.abs(cat.changePct).toFixed(0)}%
                          </Badge>
                        ) : null}
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          aria-label={
                            hidden.has(cat.name)
                              ? `Mostrar ${cat.name}`
                              : `Ocultar ${cat.name}`
                          }
                          onClick={() => onToggleHidden(cat.name)}
                        >
                          {hidden.has(cat.name) ? <EyeOffIcon /> : <EyeIcon />}
                        </Button>
                      </div>
                    </div>
                    <div className="bg-muted h-1.5 overflow-hidden rounded-full">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${cat.pctOfMax}%`,
                          backgroundColor: getCategoryColor(colorIndex),
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
