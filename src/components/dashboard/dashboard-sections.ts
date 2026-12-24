export interface SectionFlags {
  resumen: boolean;
  categorias: boolean;
  actividad: boolean;
  calendario: boolean;
  cuentas: boolean;
}

export const DEFAULT_SECTIONS: SectionFlags = {
  resumen: true,
  categorias: true,
  actividad: true,
  calendario: true,
  cuentas: true,
};

export const SECTION_LABELS: Record<keyof SectionFlags, string> = {
  resumen: "Evolución y ahorro",
  categorias: "Distribución por categoría",
  actividad: "Actividad reciente y mayores movimientos",
  calendario: "Calendario e insights diarios",
  cuentas: "Tarjetas de cuentas",
};
