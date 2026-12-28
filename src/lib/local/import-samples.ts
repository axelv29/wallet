export type ImportSampleId = "bank" | "credit";

export interface ImportSample {
  id: ImportSampleId;
  label: string;
  fileName: string;
  csv: string;
}

export const IMPORT_SAMPLES: ImportSample[] = [
  {
    id: "bank",
    label: "Ejemplo extracto bancario",
    fileName: "ejemplo-extracto-bancario.csv",
    csv: `Fecha,Descripción,Importe,Categoría,Notas
05/03/2026,Supermercado El Sol,-2450.50,Alimentos,Compra semanal
10/03/2026,Alquiler marzo,-28000.00,Vivienda,Transferencia
25/03/2026,Sueldo marzo,85000.00,Ingresos,
28/03/2026,Nafta,-3200.00,Transporte,Carga completa
`,
  },
  {
    id: "credit",
    label: "Ejemplo tarjeta de crédito",
    fileName: "ejemplo-tarjeta-credito.csv",
    csv: `Fecha,Descripción,Monto,Cuotas,Etiquetas
08/03/2026,Electrónica Centro,-18000.00,3/6,Compra grande
12/03/2026,Restaurante La Esquina,-3200.00,,\"Salidas, Fin de semana\"
15/03/2026,Supermercado El Sol,-5400.00,,Super
22/03/2026,Pago tarjeta,15000.00,,
`,
  },
];

export function getImportSample(id: ImportSampleId): ImportSample {
  const sample = IMPORT_SAMPLES.find((item) => item.id === id);
  if (!sample) throw new Error(`Unknown import sample: ${id}`);
  return sample;
}
