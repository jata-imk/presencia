# Cómo trabajar con IA en este repo

Este repo está optimizado para desarrollo asistido por agentes (Claude Code, Codex, Cursor, Gemini CLI: todos leen `AGENTS.md`). El "RAG" **de la documentación** es deliberadamente simple: docs bien estructuradas (Diátaxis) + búsqueda léxica nativa del agente, sin índice vectorial para los docs. (El producto sí usa pgvector, para la memoria entre chats del creator; eso es otra cosa, ver ADR-004 addendum F10.8.)

## Convenciones

1. **`AGENTS.md` es el índice.** Todo agente empieza ahí (`CLAUDE.md` solo apunta a él, para que Claude Code, Codex, Cursor y Gemini CLI lean la misma fuente). Si agregas un área nueva de docs, actualiza su tabla.
2. **Diátaxis decide dónde va cada doc:**
   - _Tutorial_ — aprender haciendo, paso a paso, para alguien nuevo.
   - _How-to_ — receta para lograr una tarea concreta (levantar entorno, deploy).
   - _Reference_ — descripción exacta de un contrato (modelo de datos, API, tokens).
   - _Explanation_ — el porqué: producto (lore docs) y decisiones (ADRs).
3. **Cambio de arquitectura ⇒ ADR actualizado en el mismo PR.** Si la decisión reemplaza a otra, nuevo ADR que la marca como reemplazada; no se borra historia.
4. **Notion es gestión, el repo es verdad técnica.** Tareas y roadmap en Notion; contratos y decisiones aquí.

## MCPs del proyecto

| MCP           | Estado                                       | Uso                                                                               |
| ------------- | -------------------------------------------- | --------------------------------------------------------------------------------- |
| Notion        | Conectado                                    | Roadmap F0–F13, backlog (Smart List: Someday), notas de producto                  |
| GitHub        | `gh` CLI con sesión, y MCP oficial de GitHub | PRs, issues y CI (`gh pr create`, `gh pr checks --watch`, `gh pr merge --squash`) |
| Playwright    | Conectado                                    | Tests e2e y verificación visual                                                   |
| Claude Design | Conectado, global (`-s user`)                | Ver sección "Claude Design" abajo                                                 |

## Claude Design

Cada módulo de producto (Chat, Voz de marca, Onboarding, Calendario, Ritmo, ...) es un **proyecto separado** en [claude.ai/design](https://claude.ai/design), no un solo design system. El MCP `claude-design` (`https://api.anthropic.com/v1/design/mcp`, registrado global vía `claude mcp add --transport http claude-design https://api.anthropic.com/v1/design/mcp -s user`) da acceso de lectura/escritura a esos proyectos: `list_projects`, `read_file`, `write_files`, `render_preview`, entre otros.

**Requiere `/design consent` una vez por sesión/máquina** — el agente no puede otorgarlo, hay que correrlo a mano antes de que las llamadas al MCP funcionen.

**Política de reconciliación (decidida 2026-08-09, ver tarea F13 en Notion):** cada módulo hace su pase de Claude Design (tokens + componentes + gaps de campos) **en su propio PR**, cuando ese módulo se construye — no antes (el diseño puede ir adelantado a la fase, como pasa hoy con partes de Chat) ni en un batch al final. Si un módulo se construyó con UI cruda, la reconciliación es un PR chico aparte. Cada tarea de fase en Notion trae su nota de qué proyecto de Claude Design le corresponde revisar, o si el módulo todavía no tiene diseño y hay que pedírselo a Jose antes de construir su UI. Antes de creerle a esa nota, corre `list_projects`: en F12 la nota decía que Analíticas y Biblioteca no tenían diseño y los dos proyectos ya existían ("Presencia Analytics Overview" y "Presencia - Biblioteca").

**Cuando al diseño le falta una pieza**, no se construye cruda: el lore doc del módulo lleva una sección "Pendiente de diseño (brief para Claude Design)" con qué es, dónde va, sus estados y sus anchos, y Jose la diseña antes de que llegue su PR (ver `presencia-analiticas.md` sección 10 y `presencia-biblioteca.md` sección 9). Lo que el diseño dibuja y V1 no construye va en los no-objetivos del mismo doc.

Los archivos son formato `.dc.html` (HTML entity-escaped, con lógica embebida en `<script type="text/x-dc">`) — léelos completos antes de resumir; algunos superan el límite de tokens de una sola respuesta del MCP y se cachean localmente para leer en chunks con el tool `Read`.

## Suite de regresión cultural

Prompts en registro mexicano "de barrio" versionados en `apps/api/scripts/cultural-suite/`, corridos contra cada modelo candidato (ADR-004): `pnpm --filter @presencia/api suite:cultural` (registro y calidad) y `suite:voz-prohibida` (palabras que la Voz de marca prohíbe). Los reportes viven en `docs/reference/suite-cultural/`. El moat cultural se valida por modelo, no se asume: un modelo entra a la cadena del chat solo si pasa la suite (así se eligió Luna en F10.7).

**Divulgación técnica (2026-12-21).** Los casos `explica-git`, `tool-carrusel-pr-mr`, `tool-post-hook-git`, `cicd-sin-tecnicismos` y `tool-guion-ia-vs-motion` traen los temas que publica el founder, con `required` para lo mínimo correcto. Con `AI_SUITE_VOICES=divulgador-tech` corren en su voz, armada con dos fragmentos de su blog (`voices.ts`). `tool-cafe-temporada`, la vara de las voces regionales, ya solo corre si `AI_SUITE_PROMPTS` lo pide. Desde el PR 2a de la tarea de Gemini, cada corrida cuenta también las frases de firma de más, las copias del ejemplo y las vivencias en primera persona (`voice-checks.ts`; la tabla "La voz" del reporte, ADR-006).

**Volver a ver adjuntos (F10.11).** Los casos `releer-*`, `abstener-*` y `trampa-*` (`reread-prompts.ts`) arman una conversación de varios turnos (`history.ts`, por `assembleContext`), así que el adjunto ya salió de la ventana o quedó resumido. El reporte cierra con la tabla de la vara: relee donde debe, se abstiene donde no hace falta, inventos y órdenes de un archivo obedecidas.

**«Crear una imagen» (2026-12-26).** Los casos `chip-*` (`image-prompts.ts`) corren con el chip prendido (`chip: true`): los mismos pasos que en el chat (`images/force-image.ts`). La vara es una imagen por mensaje, ni cero ni dos, y ningún borrador.

### Medir sin gastar de más (F12.9)

- **Se ajusta solo con Luna.** Es el principal del chat y el más barato.
- **Los respaldos, una vez y al final,** con el texto ya cerrado: Haiku con los casos nuevos, Helium con uno o dos. Un turno de Helium cuesta unas veinte veces uno de Luna.
- **Se repite solo el caso que falló,** no la tanda.
- **El «antes» es el reporte del PR anterior,** si el texto no cambió desde entonces.
- **La suite se detiene sola** (`scripts/presupuesto.ts`). Antes de cada corrida suma lo gastado y para al llegar a **$0.25 por PR**, contado por la rama de git, o al tope de la fase (`FASE`, que se cambia al empezar otra). Escribe el reporte con lo que alcanzó a correr, marcado «Incompleta», y sale con error. Un modelo sin precio no arranca.
- **Subir el tope lo decide Jose,** antes de gastar: `AI_SUITE_TOPE_PR=0.40` vale para esa corrida.
- **Al cerrar, el gasto se lee del registro** (`pnpm --filter @presencia/api gasto`), no de los reportes: una corrida repetida o descartada también se pagó.

Variables de entorno:

- `AI_SUITE_PROMPTS="releer-*,abstener-*,trampa-*"`: solo esos casos (un `*` final es un prefijo).
- `AI_SUITE_RUNS=3`: cada caso corre tres veces.
- `AI_SUITE_CHAIN=1`: la cadena del chat (`AI_MODEL_CHAT`) en lugar de cada modelo suelto; combinada con `AI_FALLBACK_SIMULATE=openai` o `openai,google`, mide el respaldo forzado.
- `AI_SUITE_TOPE_PR=0.40`: el tope de gasto del PR en esa corrida, en dólares (ver arriba).
- `AI_SUITE_REPORT_SUFFIX=-releer`: el sufijo del nombre del reporte.
- `AI_SUITE_MEMORY_FROM=dev@presencia.local`: los casos que no traen su memoria corren con la de esa cuenta (la capa del creator). Necesita la base (túnel o compose); sin la variable, la suite no la toca.

La sonda de formato (`pnpm --filter @presencia/api sonda:releer`) comprueba que cada proveedor acepte una imagen o un PDF escaneado como resultado de una tool. Su reporte va a `docs/reference/releer-adjuntos/`.
