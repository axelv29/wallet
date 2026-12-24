/**
 * Paleta de etiquetas (datos persistidos en `LocalTag.color`).
 * Los colores de la interfaz viven en los tokens de `src/app/globals.css`;
 * este módulo solo centraliza los valores preseleccionables que se guardan
 * en IndexedDB para las etiquetas de usuario.
 */
export const TAG_COLOR = {
  accent: "#5b52f5",
  positive: "#16a34a",
  warning: "#c47b0a",
  pink: "#db2777",
  blue: "#2563eb",
  violet: "#7c3aed",
  teal: "#0f766e",
  neutral: "#64748b",
} as const;

export const TAG_COLOR_PRESETS: string[] = Object.values(TAG_COLOR);

export const DEFAULT_TAG_COLOR = TAG_COLOR.neutral;
