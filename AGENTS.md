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
- **Validación:** Zod en Server Actions, route handlers y formularios; errores tipados y consistentes.
- **Idioma de trabajo:** explicaciones al usuario en español; código en inglés.
- **Ingesta de mails:** es v3.0, server-side, con aprobación manual obligatoria y parsers deterministas primero; no adelantarla.
- **Testing:** todo servicio de dominio nuevo lleva tests Vitest; flujos críticos (login, CRUD movimiento, presupuesto, import, dedupe) llevan E2E Playwright cuando aplique.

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
