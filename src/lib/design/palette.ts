/**
 * Paleta de etiquetas (datos persistidos en `LocalTag.color`).
 * Los colores de la interfaz viven en los tokens de `src/app/globals.css`;
 * este módulo solo centraliza los valores preseleccionables que se guardan
 * en IndexedDB para las etiquetas de usuario. Escala neutra de grises.
 */
export const TAG_COLOR = {
  accent: "#525252",
  positive: "#5c5c5c",
  warning: "#666666",
  pink: "#707070",
  blue: "#7a7a7a",
  violet: "#858585",
  teal: "#8f8f8f",
  neutral: "#737373",
} as const;

export const TAG_COLOR_PRESETS: string[] = Object.values(TAG_COLOR);

export const DEFAULT_TAG_COLOR = TAG_COLOR.neutral;
