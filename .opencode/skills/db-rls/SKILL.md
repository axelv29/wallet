---
name: DB y RLS — Mango
description: Convenciones de esquema Drizzle, migraciones y Row Level Security en Supabase para Mango. Usar antes de tocar schema, queries, Server Actions o policies.
---

# DB y RLS — Mango

## Reglas de datos
- **Montos:** `amount_minor` / `balance_minor` como `integer`/`bigint` en unidades menores de la moneda. Nunca `float`/`real`. El signo se guarda en el monto (gastos negativos, ingresos positivos) salvo excepción documentada.
- **Moneda:** código ISO 4217 (`ARS`, `USD`, `EUR`, `UYU`); la cotización se guarda/actualiza server-side con cache.
- **Fechas:** `date` para fechas de movimiento (`YYYY-MM-DD`); `timestamptz` para auditoría (`created_at`, `updated_at`).
- **Ownership:** tablas de dominio con `user_id uuid not null references auth.users(id) on delete cascade`; `categories`, `tags`, `accounts`, `transactions`, etc. siempre filtran y protegen por `user_id`.
- **Idempotencia/dedupe:** `external_id`/`dedupe_hash` únicos por usuario (o por cuenta) para import/mail/sync.
- **Sync suave:** `updated_at`, opcional `deleted_at` (soft-delete) cuando llegue sync multi-dispositivo.
- **Índices base:** `(user_id, date)`, `(user_id, account_id, date)`, `(user_id, category_id, date)`, `(user_id, dedupe_hash)`.

## Migraciones Drizzle
1. Cambiar `drizzle/schema.ts`.
2. Generar migración (`pnpm db:generate` cuando exista el script).
3. Revisar SQL generado: constraints, defaults, índices y policies.
4. Probar migración desde cero y sobre una DB con datos de prueba.
5. No editar migraciones ya aplicadas en producción; crear una nueva correctiva.

## RLS — checklist obligatoria por tabla
- [ ] `ALTER TABLE ... ENABLE ROW LEVEL SECURITY;`
- [ ] Policy `SELECT`: `using (user_id = auth.uid())`
- [ ] Policy `INSERT`: `with check (user_id = auth.uid())`
- [ ] Policy `UPDATE`: `using (user_id = auth.uid()) with check (user_id = auth.uid())`
- [ ] Policy `DELETE`: `using (user_id = auth.uid())`
- [ ] Tablas hijas (ej. `transaction_tags`) verifican ownership vía join/FK o tienen `user_id` propio.
- [ ] `service_role` solo en jobs server-side/Edge Functions; nunca en cliente.
- [ ] Test de aislamiento: usuario A no puede leer/escribir/borrar filas de usuario B.

## Acceso desde app
- Server Components/Server Actions/route handlers usan cliente Supabase server-side con sesión del usuario (cookies), respetando RLS.
- Preferir queries explícitas y paginadas; evitar `select *` y N+1.
- Validar entradas con Zod antes de llegar a Drizzle/SQL; nunca interpolar strings en SQL.
- Para jobs/Edge Functions usar secretos server-side y verificar ownership/idempotencia explícitamente.
