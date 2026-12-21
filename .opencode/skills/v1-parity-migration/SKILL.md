---
name: Paridad y migración v1 → v2 — Mango
description: Mapa de reglas de negocio y funciones de la v1 (localStorage) que deben preservarse o migrarse a la v2. Usar al portar dominio, migrar backups JSON o validar paridad funcional.
---

# Paridad y migración v1 → v2 — Mango

## Fuente de verdad de la v1
- `main` y tag `v1.0.0` contienen la app vanilla (`index.html`, `css/`, `js/`). El `agents.md` original está preservado en `planning/v1/agents.md` (local, ignorado) y en el tag.
- Datos v1 en `localStorage` (claves `wallet_accounts`, `wallet_transactions`, `wallet_predefined`, `wallet_settings`, `wallet_exchange_rates`).
- Migración v2: importar el **backup JSON exportado** desde v1 (recomendado); no depender de `localStorage` como fuente principal.

## Reglas de dominio v1 a portar
- **Signo:** gastos negativos, ingresos positivos. En v2 se normaliza a `amount_minor` entero con signo.
- **Cuentas:** tipo líquida (`liquid`) o tarjeta de crédito (`credit_card`); moneda nativa; saldo inicial; `excluded` (fuera de totales/estadísticas); tarjeta con día de cierre y vencimiento (v1 también tiene `card_schedule`).
- **Balance por cuenta:** saldo inicial + suma de movimientos de la cuenta (convertidos si corresponde). Excluir cuentas marcadas `excluded` de totales.
- **Cobertura:** líquida = cuentas líquidas + tarjetas; proyectada = líquida + préstamos a cobrar.
- **Préstamos:** `is_receivable` con `due_date`; al marcarse cobrado se crea un movimiento inverso positivo y se desmarca el original. En v2 modelar explícitamente (transferencia/estado) sin romper reportes.
- **Divisiones (splits):** una transacción padre conserva el total; los hijos son desglose informativo con notas/etiquetas/monto. El último hijo es “el resto” y se recalcula. En v2 decidir si se normaliza como hijos o tabla `transaction_splits` con integridad.
- **Cuotas/instalments:** compra en cuotas con total y cantidad; en v2 preservar generación/edición de cuotas y su impacto mensual.
- **Transferencias y pago de tarjeta:** movimientos que no deben contarse como gasto/ingreso real (doble efecto entre cuentas); cuidar reportes.
- **Calculadora de monto:** expresiones aritméticas (`+ - * / ()`) en el campo monto; en v2, si se conserva, parsear server-side con límites y sin `eval`.
- **Categorías/tags/predefinidos:** editables por usuario; categorías con icono; tags con color; ‘Sin asignar’ protegida en v1.
- **Importación CSV/XLS:** mapeo de columnas + dedupe; quitar importación Gemini/IA del cliente.
- **Dashboard:** resumen mensual (ingresos, gastos, diferencia, movimientos), gastos/ingresos por categoría, cobertura y patrimonio; en v2 separar en home “Este mes” (v2.1) y Estadísticas (v2.2).
- **Backup:** export/import JSON con filtro de fechas; en v2 export desde DB y mantengo migrador de backups v1.

## Estrategia de migración
1. Definir schema v2 normalizado (Drizzle) y mapear campos v1 → v2 con defaults.
2. Implementar `import-v1-backup` server-side con Zod, validación de totales y reporte de errores/omitidos.
3. Tests con fixtures: cuenta líquida, tarjeta con cierre/vencimiento, split, cuota, préstamo, etiquetas, multi-moneda.
4. Validar que totales/balances/saldos coincidan con v1 antes de habilitar escritura.
5. Mantener un modo dry-run y reporte de discrepancias; nunca migrar silenciosamente datos inválidos.
