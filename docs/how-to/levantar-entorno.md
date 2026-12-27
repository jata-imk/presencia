# Levantar el entorno de desarrollo

## Requisitos

- Node 22 (`nvm use` lee `.nvmrc`)
- pnpm 11 (`corepack enable` o instalar standalone)
- Git; `gh` CLI (`winget install GitHub.cli` + `gh auth login --web`)
- Docker — **en uno de los dos modos de abajo**, necesario a partir de F0

## Pasos

```bash
pnpm install        # instala workspaces + hooks de husky
pnpm lint           # ESLint en todos los packages
pnpm typecheck      # tsc --noEmit en todos los packages
pnpm format         # Prettier sobre todo el repo
pnpm --filter @presencia/api test   # tests de la API (requiere DB, ver abajo)
```

## Docker: dos modos

El proyecto usa Docker Compose (Postgres en dev; en prod además `app` y `worker`, detrás del profile `app`). El engine puede vivir en dos lugares:

### Modo A — Engine local (máquinas con Docker Desktop)

```bash
docker compose up -d postgres
```

### Modo B — Engine remoto en VPS vía SSH (máquinas sin Docker, como la PC principal actual)

No se instala el engine local; los contenedores corren en el VPS y se controlan por SSH:

```bash
# Opción 1 (recomendada): CLI de Docker local apuntando al engine remoto
docker context create vps --docker "host=ssh://usuario@ip-del-vps"
docker context use vps
docker compose up -d          # los contenedores corren en el VPS

# Opción 2: sin CLI local — clonar el repo en el VPS y correr compose allá
ssh usuario@ip-del-vps "cd presencia && docker compose up -d"
```

Para que la app local (o un cliente SQL) alcance el Postgres remoto, túnel SSH:

```bash
# El puerto local debe coincidir con POSTGRES_PORT del .env (hoy 5434)
ssh -N -L 5434:localhost:5434 usuario@ip-del-vps
# ahora localhost:5434 apunta al Postgres del VPS
```

Notas del modo B:

- Requiere llave SSH configurada (`ssh-keygen` + `ssh-copy-id`).
- La Opción 1 solo necesita el CLI (`docker` + plugin compose), no el engine — en Windows se puede instalar standalone sin Docker Desktop.
- El VPS cumple este rol naturalmente. Ahí conviven dos stacks del mismo `docker-compose.yml`: `presencia-dev` (solo Postgres, puerto 5434 — el del túnel de arriba) y `presencia-prod` (Postgres 5435 + `app` + `worker`). Dev/prod parity: mismo archivo, distinto `.env` y distinto profile.

## Base de datos y variables (desde F1)

1. Copia `.env.example` a `.env` y llena las variables (desde F8.5 además `JOBS_DATABASE_URL`; las de F1: `APP_DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `WEB_URL`, `GOOGLE_GENERATIVE_AI_API_KEY`, `ZEPTOMAIL_TOKEN`, `MAIL_FROM`; desde F3 además las de IA multi-proveedor, ver abajo).
2. Aplica migraciones (rol owner): `pnpm --filter @presencia/api db:migrate`.
3. **Una sola vez por entorno**, asigna password al rol de runtime (la migración 0001 crea los roles sin password a propósito — un password en SQL versionado sería un secreto commiteado):

   ```sql
   ALTER ROLE presencia_app WITH PASSWORD 'el-password-de-tu-.env';
   ALTER ROLE presencia_jobs WITH PASSWORD 'otro-password-de-tu-.env';  -- desde F8.5
   ```

   `APP_DATABASE_URL` debe conectar con `presencia_app` (sujeto a RLS); `JOBS_DATABASE_URL` con `presencia_jobs`, dueño de la cola; `DATABASE_URL` (owner) queda solo para migraciones.

4. `pnpm dev` levanta api (puerto 3000) y web (5173, con proxy `/api` → 3000). La API lee `.env` de la raíz vía `tsx --env-file`.

   Si el 3000 ya está ocupado por otra app, pon `PORT=3001` en el `.env` (o en el shell, `PORT=3001 pnpm dev`): la API escucha ahí y el proxy de Vite lo sigue.

5. `pnpm --filter @presencia/api test` corre los tests de la API (vitest). El test de RLS (`src/db/rls.spec.ts`, DoD de F2) conecta contra la base real como `presencia_app` usando el mismo `.env` — necesita la DB alcanzable (túnel o compose local). Si hay un worker dev prendido (la API con `WORKER_INLINE`, el default, o `dev:worker`), `cards.service.spec` se niega a correr: el cron `cards.reconcile` barre la misma base y marcaba como fallidas las cards de los tests. Levanta la API con `WORKER_INLINE=false` y sin `dev:worker` para tener las dos cosas a la vez.
6. `pnpm --filter @presencia/api seed:dev` crea la cuenta de desarrollo:

   ```
   correo:     dev@presencia.local
   contraseña: presencia-dev-1234
   ```

   Llega verificada y con el onboarding cerrado —los dos gates que en dev no se pueden pasar de otra forma, porque el correo de verificación no tiene dónde llegar— más una voz de marca y cinco chats de ejemplo: uno fijado, uno dentro de una carpeta, uno archivado y dos sueltos, para poder recorrer el sidebar completo sin preparar datos a mano. `-- --reset` la borra y la recrea.

   Preferí esta cuenta antes que tus datos reales cuando pruebes algo: es desechable y no hay que restaurarla después. El script se niega a correr si `APP_DATABASE_URL` no apunta a localhost o al túnel.

## Jobs en background (desde F8, ADR-008)

La cola es pg-boss sobre el mismo Postgres, en el schema `pgboss` (lo crea la migración `0016`; las tablas de adentro las administra la librería). No hay servicio nuevo que instalar.

- **En dev el worker corre DENTRO del proceso de la API.** Lo controla `WORKER_INLINE`, que viene en `true` por default: con `pnpm dev` ya tienes la cola andando y no hay nada más que levantar.

  La razón no es comodidad. `FakePublishingProvider` (el provider de dev, `PUBLISHING_PROVIDER=fake`) guarda los posts programados en memoria del proceso. Un worker aparte tendría ese mapa vacío, no reconocería ninguna `provider_ref` y la reconciliación marcaría como **fallida toda card programada**.

- **`pnpm --filter @presencia/api dev:worker`** levanta el worker como proceso aparte, que es la forma que tendrá en prod (ADR-008: misma imagen, distinto entrypoint — `main.ts` vs `worker.ts`). Úsalo solo con un proveedor real y con `WORKER_INLINE=false`, si no vas a tener dos procesos consumiendo la misma cola.

- **Qué mirar cuando algo no corre.** Todo el estado vive en tablas:

  ```sql
  select name, cron, timezone from pgboss.schedule;                    -- qué está agendado
  select name, state, created_on, output from pgboss.job
    order by created_on desc limit 20;                                 -- qué corrió y cómo salió
  ```

  Un job que falla queda con `state = 'failed'` y el error en `output` — esa es la "visibilidad que un crontab no da" del ADR.

- **La cola conecta con su propio rol**, `presencia_jobs`, por `JOBS_DATABASE_URL` — no con `presencia_app`. Es el dueño de todo el schema `pgboss` (migración `0020`), y tiene que serlo: pg-boss migra sus tablas al arrancar y eso exige ser su dueño. Sin esa variable, la API no arranca (fail-fast de `env.ts`).

  **Si tu base de dev es anterior a F8.5**, al aplicar `0020` las tablas de la cola pasan de `presencia_app` a `presencia_jobs`. Para confirmar que no quedó ninguna atrás (tiene que devolver cero filas):

  ```sql
  select tablename, tableowner from pg_tables
   where schemaname = 'pgboss' and tableowner <> 'presencia_jobs';
  ```

  Esta consulta y las de "Qué mirar cuando algo no corre" corren con el rol owner o con `presencia_jobs`: `presencia_app` ya no tiene acceso a `pgboss`.

- **En el deploy** el `docker-compose.yml` fija `WORKER_INLINE=false` en los dos contenedores, y el `worker` corre `node dist/worker.js`. Los dos usan el mismo `JOBS_DATABASE_URL`. La receta completa está en [desplegar.md](./desplegar.md).

## IA multi-proveedor (desde F3, ADR-004)

- El modelo activo se elige con `AI_MODEL` (formato `proveedor:modelo`). Proveedores soportados: `google`, `openai`, `anthropic`, `deepseek`, `minimax`, `kimi`, y `groq` solo para transcribir (ej. `google:gemini-3.6-flash`, `openai:gpt-6-luna`, `deepseek:deepseek-v4-flash`). Cambiar de proveedor = editar la variable y reiniciar el proceso (`pnpm dev` en local, reciclar contenedor en prod).
- **Esfuerzo de razonamiento (F10.7):** cualquier variable de modelo de texto acepta `@esfuerzo` al final, `openai:gpt-6-luna@high`, con `none`, `minimal`, `low`, `medium`, `high` o `xhigh`. Sin `@` corre el default del proveedor. Un nivel que no existe truena al boot; uno que el modelo no tiene (Gemini 3.8 no tiene `minimal`) lo ajusta el SDK al más cercano y lo avisa en el log. Las variables de imagen no lo aceptan.
- **Cadena de respaldo (F10.7):** las variables de texto aceptan varios modelos separados por coma, `openai:gpt-6-luna@high,google:gemini-3.8-flash@medium`. El primero es el principal; si su proveedor se cae (5xx, timeout, red, 429, sin saldo), responde el siguiente sin que el creator lo note, y `ai_usage_events.fallback_from` lo deja anotado. Un 400 nunca cae al siguiente. Para verlo en dev: `AI_FALLBACK_SIMULATE=openai` en el `.env` finge caído a OpenAI. Ojo: `pnpm dev` (turbo) no pasa variables del proceso a la API; para un override de una sola corrida usa `pnpm --filter @presencia/api dev`.
- Solo la API key del proveedor de `AI_MODEL` es obligatoria; las demás (`OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `DEEPSEEK_API_KEY`, `MINIMAX_API_KEY`, `KIMI_API_KEY`, y desde F10.7 `XAI_API_KEY` y `OPENROUTER_API_KEY` para imágenes; `GROQ_API_KEY`, solo si este entorno transcribe notas de voz —bot de Telegram encendido o `AI_MODEL_TRANSCRIBE` puesta— con Groq en la cadena, que es el default; sin eso, el micrófono del chat contesta que no pudo) son opcionales — sin key, ese proveedor no se registra y la suite lo salta con aviso.
- Suite de regresión cultural: `pnpm --filter @presencia/api suite:cultural` corre los prompts de `apps/api/scripts/cultural-suite/` contra los modelos de `AI_SUITE_MODELS` (o el trío default) y deja el reporte en `docs/reference/suite-cultural/`.
- **Routing por tarea (F4.5):** `AI_MODEL_CHAT`, `AI_MODEL_UTILITY`, `AI_MODEL_ADAPT`, `AI_MODEL_SUMMARY` son opcionales — cada una sobreescribe `AI_MODEL` para su tier (chat / titulares y compactar historial / adaptar posts, destilar voz y anotar la memoria / redactar el resumen de memoria). Sin setear, esa tarea usa `AI_MODEL` igual que antes de F4.5. Mismo fail-fast: si la seteas, su proveedor necesita la API key correspondiente al boot. `AiService.resolveForTask(task)` es el único punto donde esto se lee — el call site declara su tarea, nunca se infiere. Desde F11, `AI_MODEL_TRANSCRIBE` es la cadena de las notas de voz (default: Groq con respaldo de OpenAI).

## Imágenes sin gastar

Con `IMAGE_PROVIDER=fake` las imágenes son un PNG de un solo color, sin red y sin costo. `IMAGE_FAKE_DELAY_MS` es lo que tarda en "dibujar", para alcanzar a ver el estado generando. Lo que se escriba en la descripción provoca cada caso:

| En la descripción | Qué pasa                                                                                                                               |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `[bloquear]`      | El generador se niega: sale el aviso de rechazo y no se cobra                                                                          |
| `[fallar]`        | Lanza, como un proveedor caído                                                                                                         |
| `[respaldo]`      | Dibuja, pero firma como el siguiente de `AI_MODEL_IMAGE`: sale «La hizo X: Y no respondió». Necesita dos generadores o más en la lista |

## Telegram (desde F11, ADR-030)

Sin `TELEGRAM_BOT_TOKEN` el canal está apagado: la API arranca igual y Configuración no muestra Telegram. Para trabajar con el bot:

1. **Un bot de dev, aparte del de prod.** Un bot no puede tener webhook (prod) y polling (dev) a la vez, y si los dos procesos usan el mismo token se pisan. En [@BotFather](https://t.me/BotFather): `/newbot`, activar los **temas** (Threaded Mode) y "Allow Groups" apagado. El de Jose es `@presencia_dev_bot`.
2. **En el `.env`:** `TELEGRAM_BOT_TOKEN` y `TELEGRAM_MODE=polling` (el default), más las keys de la cadena de transcripción (`AI_MODEL_TRANSCRIBE`; con la de default, `GROQ_API_KEY` y `OPENAI_API_KEY`), que `env.ts` exige con el token.
3. `pnpm dev`. El log dice `[telegram] @<bot> escuchando por polling`. Para vincular tu cuenta: Configuración → Canales conectados → Conectar Telegram.

Lo que conviene saber:

- **Sin URL pública, sin botones a localhost:** Telegram rechaza un botón URL que apunte a `localhost`, así que en dev "Abrir en Presencia" sale como enlace en el texto.
- **`tsx watch` y el 409:** el módulo corta un arranque a medias al recargar, pero un watcher fantasma (ver la memoria del proyecto sobre `tsx watch`) sigue leyendo con el mismo token, y Telegram contesta 409 al segundo. Matar los `node` con `tsx`/`main.ts` y volver a levantar.
- **El micrófono de la web pide https o `localhost`:** abriendo el dev server desde el teléfono por la IP de la red, el navegador no lo da y la caja dice que no puede grabar.
- **Probar los respaldos:** `AI_FALLBACK_SIMULATE=openai` (chat) o `=groq` (notas de voz) finge caído a ese proveedor; responde el siguiente y `ai_usage_events.fallback_from` lo anota.
- **La búsqueda en dev es de mentira** si `WEB_SEARCH_PROVIDER` no está (`fake`): no es un bug del bot.
- **La sonda** con un bot real (lo que validó los temas, los drafts y el HTML en el PR1): `pnpm --filter @presencia/api sonda:telegram`.
- **Sin cel a la mano:** `seed:dev` siembra el chat "Nota de voz desde Telegram" (en "Estados del turno"), con la etiqueta de la nota y el ícono de canal en Recientes.

## VS Code

Al abrir el repo, VS Code sugiere las extensiones de `.vscode/extensions.json` (ESLint, Prettier, Tailwind, Docker, GitLens, Error Lens, EditorConfig, Mermaid). Acepta instalarlas: format-on-save y fix-on-save ya están configurados en `.vscode/settings.json`.
