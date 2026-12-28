# Mango (Wallet v2) — Instrucciones para agentes

## Contexto
- **Producto:** tracker personal de gastos mensuales (tarjeta de crédito, débito, efectivo y otras cuentas) con estadísticas comparativas mes a mes.
- **Nombre de trabajo:** Mango (lunfardo uruguayo para dinero/plata). Tentativo: centralizar branding en `src/config/brand.ts` para permitir un rename final simple.
- **Estado:** reescritura v2 en curso sobre la rama `v2-rewrite`. La v1.0.0 (HTML/CSS/JS vanilla + `localStorage`) está preservada en `main` y en el tag `v1.0.0`. No romper ni hacer push a `main` sin confirmación.
- **Planificación privada:** `planning/`, `implementaciones.txt` y el plan de rediseño están **ignorados por Git**; no commitearlos, no exponerlos en el repo público y no referenciarlos desde código de producción. Si existen localmente, leer `planning/PROGRESS.md` y `planning/ROADMAP.md` antes de empezar y actualizar `PROGRESS.md` al cerrar cada tarea.

## Stack objetivo
- **Frontend/Server:** Next.js (App Router) + React + TypeScript estricto + Tailwind CSS + shadcn/ui + Radix + Lucide.
- **Backend:** Supabase (Auth con Google, PostgreSQL con RLS, Realtime opcional, Edge Functions + `pg_cron`).
- **Datos:** Drizzle ORM + migraciones SQL versionadas; Zod en boundaries; montos en unidades menores (`integer`), nunca floats.
- **Cliente:** Server Components/Server Actions para carga inicial y escrituras; TanStack Query solo para interacción/optimistic updates; charts con lazy loading.
- **Calidad:** Vitest + React Testing Library + Playwright, ESLint + Prettier, Sentry/CI en v2.3.
- **Deploy previsto:** Vercel (app) + Supabase (DB/Auth/Functions).

## Estructura objetivo
```txt
src/
  app/                  # rutas, layouts, pages, route handlers
  components/
    ui/                 # shadcn generado
    layout/             # shell, sidebar, mobile nav
    charts/
    transactions/
    accounts/
  server/
    db/                 # cliente Drizzle, schema y queries
    services/           # dominio puro: balances, ciclos CC, budgets, import
    repositories/
  lib/                  # validaciones Zod, formato, moneda, config
  hooks/
  config/brand.ts       # nombre/logo/textos de marca
drizzle/                # schema.ts + migrations/
tests/                  # unit/integration/e2e
```

## Comandos
Usar **pnpm** (disponible vía `corepack pnpm ...` si el shim no está activo):
- `pnpm dev` — desarrollo
- `pnpm build` / `pnpm start` — build y producción
- `pnpm lint` / `pnpm typecheck` — lint y tipos
- `pnpm test` / `pnpm test:e2e` — tests
- `pnpm db:generate` / `pnpm db:migrate` — migraciones Drizzle (se ajustan al script real del proyecto)
- Nunca ejecutar `git push`, `supabase db push` ni deploys sin confirmación explícita.

## Reglas de código y producto
- **Idea general:** server-first para datos sensibles; el cliente solo para interacción. La nube es la fuente de verdad; no usar `localStorage` como almacenamiento principal.
- **Seguridad/RLS:** toda tabla de dominio tiene `user_id` y políticas RLS; nunca usar `service_role` en el cliente. Tokens/secretos solo server-side. No reintroducir API keys de IA en el cliente ni la importación Gemini de v1.
- **Dominio:** gastos negativos e ingresos positivos en `amount_minor` (integer con signo), salvo que un ADR indique lo contrario; fechas ISO `YYYY-MM-DD`; dedupe por `external_id`/`dedupe_hash`; soft-delete cuando aplique sync.
- **UI:** usar exclusivamente tokens y componentes shadcn/ui; prohibidos estilos ad-hoc por pantalla. Mobile-first real (sheets/lists en mobile, tabla en desktop). Textos de UI en español; código, nombres de tablas/columnas y commits en inglés.
- **Identidad visual:** leer `docs/design-system.md`; tema neutral formal estilo shadcn en `src/app/globals.css` (OKLCH light/dark: blanco/negro/grises; solo `destructive` conserva rojo shadcn). Tipografía única `Geist` vía `next/font/google` en `src/app/layout.tsx` para títulos, cuerpo y números (`tabular-nums`), sin `font-heading` ni tamaños arbitrarios. Logo con `BrandMark` (ícono Lucide `Wallet`) en sidebar/topbar/login e `icon.svg` neutral. Shell inset: sidebar sobre `bg-sidebar` y panel principal `bg-background` separado con `rounded-xl border shadow-card` en desktop. Cards con borde y sombra `shadow-card`/`shadow-raised`/`shadow-pop`; KPI del dashboard como cards individuales estilo `dashboard-01`; gráficos y etiquetas en escala de grises. Prohibidos hex/rgb y escalas crudas de Tailwind (`text-emerald-600`, `bg-red-500`, `border-gray-200`): usar `text-success`, `text-destructive`, `bg-muted`, `border-border`, `text-muted-foreground`, `text-subtle-foreground`. Excepciones documentadas: `src/lib/design/palette.ts` (presets grises persistidos de etiquetas), logo Google en login, `viewport.themeColor` e `icon.svg`; gráficos pueden usar `style` con `var(--...)`/paleta. Etiquetas nuevas con `DEFAULT_TAG_COLOR`.
- **Validación:** Zod en Server Actions, route handlers y formularios; errores tipados y consistentes.
- **Idioma de trabajo:** explicaciones al usuario en español; código en inglés.
- **Ingesta de mails:** es v3.0, server-side, con aprobación manual obligatoria y parsers deterministas primero; no adelantarla.
- **Testing:** todo servicio de dominio nuevo lleva tests Vitest; flujos críticos (login, CRUD movimiento, presupuesto, import, dedupe) llevan E2E Playwright cuando aplique.

## Plan de rediseño vigente (R1–R8)
- **R1 (hecho):** identidad/design tokens v1, DM Sans, auditoría y limpieza de tokens, `docs/design-system.md` y auditoría de estructura en `planning/STRUCTURE_AUDIT.md`.
- **R2 (hecho):** `transactions-view` y `dashboard-view` partidos en subcomponentes + `use-transactions-controller`; filtros, orden, totales, selección y bulk en helpers puros testeados (`transaction-filters.ts`, `transaction-bulk.ts`, `formatDeltaText`).
- **R3 (hecho):** shell fiel v1 mejorado (sidebar colapsable con patrimonio neto, período compartido y quick-add por grupo; drawer mobile + barra superior + FAB; `ShellProvider`).
- **R4 (hecho):** tabla de movimientos: filtros por columna con operadores, edición inline accesible con sugerencias en Popover tokenizado, agrupación por período, selección de grupo, transferencias y **cuenta de ejemplo aislada en memoria** (no persiste cambios; al salir restaura los datos reales) (`a0d6680`, `eab8666` + fixes).
- **R5 (hecho):** dashboard/cuentas/ajustes con identidad y paridad funcional revisados; acciones de `PageHeader` con wrap mobile; botón de cuenta de ejemplo solo en Ajustes → Datos y respaldo (no en sidebar).
- **R6 (hecho):** importación determinista CSV/TSV/XLS/XLSX (`import-statement.ts` + `xlsx-reader.ts`): auto-mapeo de columnas, mapeo manual, formatos de fecha/número, vista previa, dedupe por hash, alta de categorías/etiquetas/beneficiarios y diálogo desde Movimientos; sin IA/Gemini (`a67c234`).
- **R7 (hecho):** QA desktop y mobile, pruebas de importación CSV y XLSX en navegador, `lint`, `typecheck`, `test` (105/105 en 20 archivos) y `build` OK; rediseño R1–R7 cerrado.
- **R8 (hecho):** rediseño visual y de layout pedido por el usuario: identidad “Mango editorial” (paleta cálida + acento mango, botones tinta cacao, Inter + DM Sans), cards sin borde con lift solo en clicables, franjas de resumen en vez de cards por métrica, `InfoHint` para explicaciones largas, `SettingsSection` plano, layout fluido sin `max-w`, tabla de Movimientos full-height con scroll interno, filtros cerrados por defecto (URL sigue aplicando), sidebar desktop flotante con hover/rueda/pin/Escape y `inert`, mobile Sheet/FAB; QA desktop/mobile y light/dark.
- **Descartes v1 aceptados:** import Gemini/API key en cliente; fallback silencioso de cotizaciones; tags mágicos por string; cobro de préstamo por heurística de nota; generador de paleta custom; borrado granular por tipo/rango (solo borrar todo con confirmación); drag tag a basura; cuentas creadas con lógica duplicada. **Excepción posterior:** la sidebar hover/pin volvió a pedido explícito del usuario en R8 (panel flotante, cerrada por defecto).
- **Decisiones:** mantener nombre Mango (`src/config/brand.ts`); Supabase/Auth/sync real queda para T2.5 (paso casi final), no adelantar. Regla de tamaño: componentes de dominio >~400 líneas se dividen.

## Flujo de trabajo por tarea
1. Leer `planning/PROGRESS.md` y la tarea asignada; confirmar criterios de aceptación.
2. Implementar cambios chicos y verificables.
3. Correr `pnpm lint`, `pnpm typecheck` y los tests relevantes.
4. Revisar con los subagentes `reviewer`/`security` cuando el cambio toque datos, auth o UI significativa.
5. Actualizar `planning/PROGRESS.md` (estado, fecha, commit, pendientes) y `CHANGELOG.md` si cambia comportamiento visible.
6. Commit convencional (`feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `test:`).

## Referencias
- Skills del proyecto: `design-system`, `db-rls`, `v1-parity-migration`.
- Agentes de apoyo: `reviewer`, `ui`, `backend-db`, `tester`, `security`.
- Documentación privada local: `planning/ROADMAP.md`, `planning/PROGRESS.md`, `planning/adr/`, `planning/wallet-v2-redesign-plan.md`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
