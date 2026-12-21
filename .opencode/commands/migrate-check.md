---
description: Verifica migraciones Drizzle, schema y RLS antes de cerrar un cambio de datos
---

Revisá el cambio de datos solicitado ($ARGUMENTS). Cargá la skill `db-rls` y verificá: schema Drizzle, SQL de migración, constraints/índices, policies RLS por tabla, tests de aislamiento entre usuarios, idempotencia de la migración y que no se editen migraciones ya aplicadas. Reportá problemas y corregilos si corresponde.
