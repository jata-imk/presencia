# ADR-003 · Multi-tenancy: shared schema + Row-Level Security

**Decisión:** Una sola base Postgres, aislamiento lógico por columna `user_id` en cada tabla + políticas RLS como defensa en profundidad.

**Razón:** Los tenants son creators individuales (SaaS de consumo). Es el estándar de la industria. RLS hace que la base rebote fugas aunque un query olvide el `WHERE`.

**Descartado:**

- VPS por cliente — caro (~$30/cliente/mes), infierno operativo, nada del producto requiere cómputo aislado.
- Schema/DB por tenant — para B2B enterprise, no aplica.

**Ver también:** [`docs/reference/modelo-de-datos.md`](../../reference/modelo-de-datos.md) — dónde muerde el RLS tabla por tabla. El aislamiento se verifica con `apps/api/src/db/rls.spec.ts` (corre como `presencia_app` contra la base real).

## Addendum (F12.9 PR7, 2026-12-29) — leer una fila por su token, sin tenant

La página de un chat compartido (ADR-034) la abre alguien sin cuenta, así que no hay `user_id` que fijar. `DbService.runWithShareToken` abre una transacción de solo lectura con `app.share_token` y con `app.user_id` en un centinela propio, `ffffffff-…`. No reusa el nil del barrido, porque ese abre las políticas `worker_scan`.

`chat_shares` tiene dos políticas: `tenant_isolation`, para su dueño, y `public_link`, solo `SELECT`, que deja ver la fila cuyo token es el pedido. En esa transacción las demás tablas con RLS dan cero filas. `rls.spec.ts` lo prueba. Las de Better Auth, como `users`, no tienen RLS: ahí lo que protege es que ese camino no las consulta.
