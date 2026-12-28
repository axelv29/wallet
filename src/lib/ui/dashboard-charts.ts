import type { CategorySlice } from "@/lib/local/dashboard";

export const CATEGORY_TOP_LIMIT = 5;

const CATEGORY_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "color-mix(in oklab, var(--chart-2) 65%, var(--card))",
  "color-mix(in oklab, var(--chart-1) 55%, var(--card))",
  "color-mix(in oklab, var(--chart-3) 45%, var(--card))",
];

export const OTHER_CATEGORY_COLOR = "var(--muted-foreground)";

export function getCategoryColor(index: number): string {
  return CATEGORY_COLORS[index % CATEGORY_COLORS.length];
}

export interface CategoryChartSlice {
  chartKey: string;
  name: string;
  amountMinor: number;
  pct: number;
  color: string;
  colorIndex: number | null;
  categoryCount: number;
}

export interface CategoryBreakdownView {
  slices: CategoryChartSlice[];
  topCategories: CategorySlice[];
  totalMinor: number;
}

/**
 * Arma las porciones del anillo (top 5 visibles + "Otras categorías") y la
 * lista de mayores categorías para el detalle. Las categorías ocultas no suman al
 * total del anillo, pero siguen en `topCategories` para poder volver a
 * mostrarlas desde la lista.
 */
export function buildCategoryBreakdown(
  categories: CategorySlice[],
  hidden: ReadonlySet<string>,
  limit: number = CATEGORY_TOP_LIMIT
): CategoryBreakdownView {
  const sorted = [...categories].sort((a, b) => b.amountMinor - a.amountMinor);
  const topCategories = sorted.slice(0, limit);
  const visible = sorted.filter((category) => !hidden.has(category.name));
  const totalMinor = visible.reduce(
    (sum, category) => sum + category.amountMinor,
    0
  );

  if (totalMinor <= 0) {
    return { slices: [], topCategories, totalMinor: 0 };
  }

  const slices: CategoryChartSlice[] = visible
    .slice(0, limit)
    .map((category) => {
      const colorIndex = categories.findIndex(
        (item) => item.name === category.name
      );
      return {
        chartKey: `category-${colorIndex}`,
        name: category.name,
        amountMinor: category.amountMinor,
        pct: (category.amountMinor / totalMinor) * 100,
        color: getCategoryColor(colorIndex),
        colorIndex,
        categoryCount: 1,
      };
    });

  const rest = visible.slice(limit);
  if (rest.length > 0) {
    const otherAmountMinor = rest.reduce(
      (sum, category) => sum + category.amountMinor,
      0
    );
    slices.push({
      chartKey: "other-categories",
      name: "Otras categorías",
      amountMinor: otherAmountMinor,
      pct: (otherAmountMinor / totalMinor) * 100,
      color: OTHER_CATEGORY_COLOR,
      colorIndex: null,
      categoryCount: rest.length,
    });
  }

  return { slices, topCategories, totalMinor };
}
