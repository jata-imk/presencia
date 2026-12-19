# Presencia — Guía del proyecto

## Qué es

Presencia es un SaaS conversacional para creators mexicanos: un asistente de contenido que genera, adapta, programa y analiza publicaciones para redes sociales manteniendo la voz del creator. El diferenciador NO es el multi-canal ni la programación (commodity vía PostFast): es la **profundidad cultural** — habla español mexicano (tutea, nunca "vos/querés"), conoce el mercado y el registro del usuario. Beachhead: Mérida/sureste de México.

V1: web app (React) + bot de Telegram, 5 módulos (Chats, Calendario, Ritmo, Analíticas, Biblioteca) + Configuración con Voz de marca. Monetización por créditos (ledger). Producto solo-founder (Jose): decisiones bien razonadas > opciones sin criterio; si algo parece mal pensado, dilo.

## Mapa de documentación (Diátaxis)

| Dónde                         | Qué hay                                                                                                                                    |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `docs/explanation/product/`   | Lore docs: overview (leer primero), chat, calendario, ritmo, analíticas, biblioteca, configuración/voz de marca                            |
| `docs/explanation/decisions/` | ADRs 001–031 — fuente de verdad de arquitectura (índice en su `README.md`)                                                                 |
| `docs/reference/`             | Contratos: modelo de datos + RLS, infraestructura, design tokens, panorama de modelos, suite cultural, bake-offs, sonda de releer adjuntos |
| `docs/how-to/`                | Recetas operativas: entorno, desplegar (incluye backups), ver el gasto en modelos, trabajar con IA, ver estados en Storybook               |
| `docs/tutorials/`             | Todavía no existe: se crea cuando haya un recorrido que valga la pena escribir                                                             |

La gestión de proyecto (roadmap F0–F13) vive en Notion (página "Presencia"). La verdad técnica vive en este repo.

## Stack (ver ADRs para el porqué)

- **Monorepo:** pnpm workspaces + Turborepo. `apps/web` (React + Vite + TS), `apps/api` (NestJS), `packages/shared` (schemas Zod).
- **Datos:** Postgres, multi-tenant por `user_id` + RLS (ADR-003), con pgvector para la memoria entre chats. Jobs con pg-boss (ADR-008).
- **IA:** Vercel AI SDK multi-proveedor (ADR-004): la cadena configurada hoy es OpenAI, Google y Anthropic, con un respaldo por tarea en el `.env`; el registro también conecta DeepSeek, xAI, MiniMax y OpenRouter (`ai/provider-registry.ts`). Imágenes detrás de su propio adapter (ADR-025). Embeddings de un solo modelo, sin respaldo (addendum F10.8 de ADR-004). Cards por tool call con schema Zod por arquetipo (ADR-005). Streaming por SSE (ADR-006). **Harness propio sobre el AI SDK** (ADR-026, regla dura #8).
- **Auth:** Better Auth, UI propia (ADR-007).
- **Publicación:** PostFast y Upload-Post detrás de la interfaz `PublishingProvider` (ADR-009 y su addendum de F7.5).
- **Canales:** la web y Telegram (F11, ADR-030): grammY, con el turno del chat hablando con un `TurnSink` (ADR-010), así que un mensaje de Telegram entra por el mismo turno que la web; un tema de Telegram es un chat. El bot vive solo en `app` (webhook en prod, polling con un bot aparte en dev: `docs/how-to/levantar-entorno.md`). WhatsApp queda después del MVP, con su ADR.
- **Infra:** Docker Compose (app/worker/postgres) detrás del nginx que administra CloudPanel, sin Caddy; VPS OVH + Cloudflare R2 (ADR-011, ADR-020). Postgres corre con imagen propia (Alpine + pgvector, tag inmutable; addendum de ADR-020). Dev/prod parity: un solo `docker-compose.yml` para los dos stacks del VPS — lo que cambia es el `.env` y el profile.

## Reglas duras (no negociables)

1. **Registro cultural:** todo copy de producto en español mexicano neutro-profesional. Tutear. Nunca "vos/querés".
2. **Tokens, no hex:** ningún color/espaciado hardcodeado en componentes; siempre design tokens (CSS variables / theme de Tailwind).
3. **PostFast es plomería:** nunca llamar su API directo desde lógica de negocio; siempre a través del adapter.
4. **Créditos = ledger:** nunca un contador simple; todo movimiento es un asiento transaccional (ADR-012).
5. **Una sola fuente de verdad por concepto:** voz de marca, conversación canónica, ledger. Los canales (web/Telegram) son adapters sobre el mismo store.
6. **YAGNI:** nada de infra "por si acaso". La lista de lo que NO va en V1 está en el overview §8 — respetarla.
7. **Cambio de arquitectura ⇒ actualizar su ADR** en el mismo PR.
8. **Harness propio sobre el AI SDK (ADR-026).** El loop de agente, las tools, el streaming y los proveedores son del AI SDK; el contexto, la memoria, la compactación, el cobro y el tracing son nuestros. No se adopta un framework de agentes (Mastra, LangGraph, OpenAI Agents SDK…) sin un ADR que reemplace al 026. Antes de construir una pieza de harness, se estudia cómo la resolvieron ellos (y papers si los hay) y se cita en el ADR o addendum.

## Cómo arma el chat su contexto

Guardar ≠ recordar ≠ mandar al modelo: `messages` guarda la conversación completa (lo que ve la UI), y lo que viaja al modelo en cada turno lo arma `apps/api/src/chat/context-builder.ts` (resumen de lo viejo, recientes, cards vivas, dieta de tools y techo), con el prompt de sistema y la Voz de marca de `system-prompt.ts`, y al final la fecha de hoy del creator (`today.ts`); por Telegram, un apéndice del canal va justo antes de la fecha (`channelInstruction`). El detalle vive en ADR-006 y sus addenda, no aquí; cualquier cambio en esa cadena pasa por la regla dura #8.

## Convenciones

- Conventional Commits (commitlint lo exige). Código y nombres en inglés; docs de producto en español.
- **GitHub Flow desde F3:** rama por feature → PR contra `main` → CI verde → squash merge. No commitear directo a `main`.
- **NestJS: inyección con `@Inject(X)` explícito** en todo constructor. El runner dev (tsx/esbuild) no emite `emitDecoratorMetadata`, así que Nest no puede inferir tipos: sin el decorator, la dependencia llega `undefined` en dev (y explota en el primer request).
- `pnpm lint && pnpm typecheck` deben pasar antes de commit (husky lo fuerza vía lint-staged).
- **Cada estado nuevo de UI llega con su historia de Storybook en el mismo PR** (ADR-027). `pnpm storybook` abre el catálogo local, y la receta está en `docs/how-to/ver-estados-en-storybook.md`.
- Tests con vitest: `pnpm --filter @presencia/api test`. El test de RLS necesita la DB alcanzable (túnel al VPS o compose local) y conecta como `presencia_app`. Bajo carga (dev server + queries manuales compitiendo por el túnel) un fallo aislado de RLS por timeout es esperable: repetir antes de perseguirlo como regresión. `cards.service.spec` no corre si un worker dev (la API con `WORKER_INLINE`, el default, o `dev:worker`) está corriendo el cron `cards.reconcile` contra la misma base: su pasada marcaba como fallidas las cards de los tests. Para tener las dos cosas a la vez, levanta la API con `WORKER_INLINE=false` y sin `dev:worker`; si lo acabas de apagar, espera 2 minutos (`src/test-support/guarda-cron-dev.ts`).
- **Cuenta de dev:** `pnpm --filter @presencia/api seed:dev` crea `dev@presencia.local` / `presencia-dev-1234`, ya verificada y con onboarding cerrado, más datos de ejemplo con la variedad que hace falta para probar el sidebar (un chat fijado, uno en carpeta, uno archivado), y la carpeta "Estados del turno": un historial con cada estado viejo y un chat por cada estado accionable del último turno (detenida antes de empezar, detenida con texto, falló, falló con texto, sin respuesta), más un chat que llegó por Telegram como nota de voz. También el chat "Voz viva: ediciones de ejemplo": cinco publicaciones a las que el creator les quitó los emojis, para ver la propuesta de «Aprender de mis ediciones» (si «Así escribes» ya tiene un rasgo sobre emojis, la regla calla: quítalo). Y la carpeta "Cliente: Café La Ceiba" (F12.7), con instrucciones y voz propia, y cuatro publicaciones editadas cuya propuesta sale en la voz de la carpeta y no en la Voz de marca. Y el chat "Biblioteca: imágenes de ejemplo" (F12): ocho imágenes con lo que la pantalla tiene que mostrar (una elegida en un borrador, sus dos variantes descartadas con su linaje de ediciones, una en una publicación publicada, una generada hace semanas, una generada en Biblioteca con «Generar imagen» (F12 PR10: su celda dice "Generada en Biblioteca") y dos subidas sin card), más dos borradores con imágenes traídas de Biblioteca (F12 PR5): uno de LinkedIn con la foto del taller y la acuarela en su tira, y otro de Instagram con la imagen del café, que así se usa en dos cards. Y el chat "Imagen en el chat: propuestas de ejemplo" (F12 PR11a-2a): el part real de `crear_imagen` en cada estado del bloque (tres sin generar, una de ellas de hace 9 días; lista, falló, rechazada y eliminada; desde post-F12 PR3, una con tres versiones —elegida la 2.ª, del generador 2— y otra cuya segunda versión falló, para la tira y «Otra versión»), y con `IMAGE_PROVIDER=fake` e `IMAGE_FAKE_DELAY_MS` alto, la cuarta seguida da el tope de 3 en vuelo; desde el PR 11a-2b se conversa en él: preguntarle al asistente por sus imágenes prueba que ve el estado de cada una (lista, falló, rechazada, eliminada). Y la carpeta "Analíticas" con el chat "Analíticas: publicaciones de ejemplo" (F12 PR6): el periodo anterior de Instagram y Facebook (hace 31–60 días) para que existan los cambios "vs periodo anterior", TikTok con alcance en null (base interacciones), tres conceptos multi-red (uno con LinkedIn sin números), una publicación de hace hora y media sin medir y una sin id del post, y dos hallazgos sembrados a propósito en 62–89 días (carruseles de Instagram contra solo texto, martes de Facebook; `red=linkedin` da el copy de poca data), más uno de voz (F12 PR9): TikTok, con `red=tiktok`, abre con pregunta y sale como "Tu voz ya lo dice" (hoy además sale uno de Facebook que propone «Textos largos y desarrollados», pero no está plantado: es una coincidencia del largo del historial de Ritmo y puede irse si ese seed cambia); los "No" a hallazgos de voz se borran en cada corrida; como se ancla a "ahora", volver a correr el seed la mantiene fresca. Esas carpetas y esos chats se recrean en cada corrida, también con la cuenta ya existente, así un estado ya usado (Reintentar, Editar) vuelve. `-- --reset` la recrea desde cero. Además siembra `onboarding@presencia.local` (misma contraseña), que se recrea en cada corrida con el onboarding abierto y sin voz, para recorrer el onboarding las veces que haga falta. Usarla en vez de los datos reales: son desechables y no hay que restaurarlos después.
- Node 22 (`.nvmrc`), pnpm como único package manager.

## Flujo de una fase (F0–F13)

Lo que funcionó en F6.5 y evitó los problemas de F6. Vale para cualquier fase nueva:

1. **Plan mode primero.** Explorar con agentes en paralelo, cerrar las decisiones de producto con el usuario antes de escribir código, y dejar el plan escrito. Las decisiones que cambian el resultado se preguntan; las que tienen un default obvio se toman y se mencionan.
2. **La spec real vive en `docs/explanation/product/`, no en el ticket de Notion.** Los tickets son de tres o cuatro líneas; los docs de producto tienen los **no-objetivos de V1**, que es justo lo que evita construir de más.
3. **PRs secuenciales, no apilados.** Cada uno sale de `main` fresco y se mergea antes de abrir el siguiente. F6 usó 8 PRs apilados y desapilarlos costó ~2h de conflictos en cadena, más un bug que se coló en un merge auto-resuelto: al squashear el padre, el hijo ve "cambios en ambos lados" en todo lo que el padre ya traía.
4. **Verificar en el navegador, no solo compilar.** `typecheck` y `build` en verde no dicen nada sobre si la pantalla se ve bien. Cada PR de UI se prueba con Playwright en los anchos que toca, y en los dos temas si agrega superficie nueva. Los estados que en la app solo se ven en vivo (cortes, errores, sin cuota) se revisan en su historia de Storybook, con "Lado a lado" para los dos temas. Preferir aserciones sobre el DOM antes que sobre el estado interno: un `import()` dinámico de un store de zustand en la consola crea una **instancia separada**, no la de la app.
5. **Docs y ADR en el mismo PR que el cambio** (regla dura #7). Si un comentario del código queda mintiendo después del cambio, se reescribe en el mismo PR — un comentario falso es peor que ninguno.
6. **`/code-review medium` antes de decir "listo", no después.** En F6.5 se corrió al final y encontró 9 hallazgos reales, incluido uno que ya se había reportado como arreglado. Uno por PR, antes de mergear, y otro sobre el **rango completo de la fase** al cerrarla (el diff acumulado contra el `main` de antes de empezar). Siempre `medium`: los niveles de arriba (`high`, `xhigh`, `max`, `ultra`) se cobran con créditos aparte de la suscripción, así que no son una opción — más cobertura se consigue con más superficie, no con más nivel.
7. **Al cerrar:** Notion a Done con lo que se decidió y lo que se difirió, y memoria del proyecto actualizada.
