"use client";

import { EyeIcon, EyeOffIcon } from "lucide-react";
import { cn } from "cn";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { CategorySlice } from "@/lib/local/dashboard";
import {
  buildCategoryBreakdown,
  getCategoryColor,
} from "@/lib/ui/dashboard-charts";

import { CategoryDonutChart } from "./category-donut-chart";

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
  const { slices, topCategories, totalMinor } = buildCategoryBreakdown(
    categories,
    hidden
  );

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
          <div className="grid gap-5 sm:grid-cols-[minmax(0,200px)_minmax(0,1fr)] sm:items-start">
            <div className="min-w-0">
              <CategoryDonutChart
                slices={slices}
                totalMinor={totalMinor}
                totalLabel={
                  categoryMode === "expense" ? "Total gastos" : "Total ingresos"
                }
                format={format}
              />
              {slices.length > 0 ? (
                <ul
                  aria-label="Leyenda de categorías"
                  className="text-muted-foreground mt-3 flex flex-wrap justify-center gap-x-3 gap-y-1 text-xs"
                >
                  {slices.map((slice) => (
                    <li
                      key={slice.chartKey}
                      className="flex items-center gap-1.5"
                    >
                      <span
                        className="size-2 shrink-0 rounded-full"
                        style={{ backgroundColor: slice.color }}
                      />
                      <span>{slice.name}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-muted-foreground mt-3 text-center text-xs">
                  Todas las categorías están ocultas.
                </p>
              )}
            </div>

            <div className="flex min-w-0 flex-col gap-2.5">
              <p className="text-muted-foreground text-xs font-medium">
                Principales categorías
              </p>
              {topCategories.map((cat) => {
                const colorIndex = categories.findIndex(
                  (item) => item.name === cat.name
                );
                const isHidden = hidden.has(cat.name);
                return (
                  <div
                    key={cat.name}
                    className={cn(
                      "flex flex-col gap-1",
                      isHidden && "opacity-50"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2 text-sm">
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
                          <Badge variant="secondary">
                            {cat.changePct > 0 ? "↑" : "▼"}{" "}
                            {Math.abs(cat.changePct).toFixed(0)}%
                          </Badge>
                        ) : null}
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          aria-label={
                            isHidden
                              ? `Mostrar ${cat.name}`
                              : `Ocultar ${cat.name}`
                          }
                          onClick={() => onToggleHidden(cat.name)}
                        >
                          {isHidden ? <EyeOffIcon /> : <EyeIcon />}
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
