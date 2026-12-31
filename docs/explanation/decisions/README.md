# Architecture Decision Records (ADRs)

Registro del QUÉ y el POR QUÉ de cada decisión de arquitectura de Presencia V1. Migrados del Design Doc de Notion (2026-07-14); **este directorio es la fuente de verdad** — si una decisión cambia, se actualiza aquí (nuevo ADR que reemplaza al viejo, nunca se borra historia).

Formato: **Decisión** → **Razón** → **Descartado**.

| ADR                                              | Tema                                                          |
| ------------------------------------------------ | ------------------------------------------------------------- |
| [001](./adr-001-stack-typescript.md)             | Stack: TypeScript de punta a punta (Node.js + NestJS)         |
| [002](./adr-002-monolito-modular.md)             | Arquitectura: monolito modular                                |
| [003](./adr-003-multi-tenancy-rls.md)            | Multi-tenancy: shared schema + Row-Level Security             |
| [004](./adr-004-ia-multi-proveedor.md)           | IA: multi-proveedor vía Vercel AI SDK                         |
| [005](./adr-005-cards-tool-call.md)              | Cards de publicación: salida estructurada vía tool call       |
| [006](./adr-006-streaming-sse.md)                | Streaming: SSE sobre HTTP                                     |
| [007](./adr-007-auth-better-auth.md)             | Auth: Better Auth                                             |
| [008](./adr-008-jobs-pg-boss.md)                 | Jobs programados: pg-boss sobre Postgres                      |
| [009](./adr-009-publicacion-postfast-adapter.md) | Publicación: PostFast detrás de patrón adapter                |
| [010](./adr-010-canales-telegram-adapter.md)     | Canales de mensajería: Telegram primero, adapter de canal     |
| [011](./adr-011-assets-object-storage.md)        | Assets: Object Storage externo desde día 1                    |
| [012](./adr-012-creditos-ledger.md)              | Créditos: ledger contable transaccional                       |
| [013](./adr-013-orm-drizzle.md)                  | ORM y migraciones: Drizzle + drizzle-kit                      |
| [014](./adr-014-estrategia-de-animacion.md)      | Animación: motion + CSS, tokens obligatorios                  |
| [015](./adr-015-portales-floating-ui.md)         | Menús, popovers y modales: `@floating-ui/react`               |
| [016](./adr-016-tema-claro-oscuro.md)            | Tema: preferencia en localStorage + `data-theme`              |
| [017](./adr-017-busqueda-full-text.md)           | Búsqueda: full-text de Postgres (tsvector + trigramas)        |
| [018](./adr-018-arquitectura-calendario.md)      | Calendario: vista sobre las cards, construida a mano          |
| [019](./adr-019-repositorio-publico.md)          | Repositorio público, con la receta cultural adentro           |
| [020](./adr-020-topologia-de-deploy.md)          | Deploy: CloudPanel + imagen única, sin Caddy                  |
| [021](./adr-021-metricas-de-publicacion.md)      | Métricas: un snapshot por post y bucket                       |
| [022](./adr-022-motor-de-metricas.md)            | Motor de métricas: una sola fórmula, fuera de los módulos     |
| [023](./adr-023-cache-de-tendencias.md)          | ~~Tendencias: caché compartida por nicho~~ (superado por 024) |
| [024](./adr-024-tendencias-por-usuario.md)       | Tendencias por usuario, personalizables                       |
| [025](./adr-025-generacion-de-imagenes.md)       | Imágenes: un adapter, dos generadores (Gemini + gpt-image)    |
| [026](./adr-026-harness-propio.md)               | Harness de agente propio sobre el AI SDK (sin framework)      |
| [027](./adr-027-storybook.md)                    | Storybook: catálogo local de estados de UI                    |
| [028](./adr-028-leer-y-buscar-en-la-web.md)      | Leer y buscar en la web con tools propias                     |
| [029](./adr-029-volver-a-ver-un-adjunto.md)      | Volver a ver un adjunto (`ver_adjunto`)                       |
| [030](./adr-030-canal-telegram.md)               | Canal Telegram: un tema = un chat, por el mismo turno         |
| [031](./adr-031-alertas-de-operacion.md)         | Alertas de operación: Telegram directo, vigilante externo     |
| [032](./adr-032-caja-con-formato.md)             | La caja del chat: texto plano con formato (CodeMirror 6)      |
| [033](./adr-033-permisos-del-asistente.md)       | Permisos del asistente: propone, y el creator confirma        |
| [034](./adr-034-compartir-un-chat.md)            | Compartir un chat: copia fija, solo con lo que sí entra       |
| [035](./adr-035-apps-externas-con-composio.md)   | Apps externas: Composio detrás de un puerto propio            |

Ya no hay decisiones pendientes en este índice: el modelo por acción se cerró en F10.7 con la suite cultural (addendum de ADR-004 y `docs/reference/modelos-2026-10.md`).
