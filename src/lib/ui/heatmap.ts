export const HEAT_LEVEL_COUNT = 5;
export const HEAT_BUCKETS: readonly number[] = [0, 1, 2, 3, 4, 5];

const HEAT_MIX_PERCENTS = [0, 14, 26, 38, 48, 58];

/**
 * Intensidad relativa al día de mayor gasto del mes (escala 0–5).
 * 0 = sin gasto; 1–5 = quintiles crecientes del máximo mensual.
 */
export function heatBucket(amountMinor: number, maxMinor: number): number {
  if (amountMinor <= 0 || maxMinor <= 0) return 0;
  const ratio = amountMinor / maxMinor;
  if (ratio <= 0.2) return 1;
  if (ratio <= 0.4) return 2;
  if (ratio <= 0.6) return 3;
  if (ratio <= 0.8) return 4;
  return 5;
}

export function heatMixPercent(bucket: number): number {
  const clamped = Math.min(
    HEAT_LEVEL_COUNT,
    Math.max(0, Math.round(Number.isFinite(bucket) ? bucket : 0))
  );
  return HEAT_MIX_PERCENTS[clamped];
}

/** Fondo secuencial neutro (--chart-1) mezclado con la superficie de card. */
export function heatBackground(bucket: number): string {
  const percent = heatMixPercent(bucket);
  if (percent === 0) return "var(--muted)";
  return `color-mix(in oklab, var(--chart-1) ${percent}%, var(--card))`;
}
