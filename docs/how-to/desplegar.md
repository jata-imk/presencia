# Desplegar en el VPS

Receta operativa del deploy de V1. El **por qué** de esta forma está en
[ADR-020](../explanation/decisions/adr-020-topologia-de-deploy.md); la máquina y los puertos, en
[infraestructura.md](../reference/infraestructura.md).

Resumen: CI construye la imagen y la publica en GHCR; el VPS solo hace `pull`. El nginx que administra
CloudPanel expone `presencia.josetejero.com` y habla con el contenedor `app` por loopback.

## Qué vive dónde

| Pieza                | Dónde                        | Versionado                                          |
| -------------------- | ---------------------------- | --------------------------------------------------- |
| `docker-compose.yml` | `/opt/presencia` en el VPS   | **Sí**, viene del repo — no editarlo allá           |
| `.env`               | `/opt/presencia` en el VPS   | **No**: tiene secretos. Su índice es `.env.example` |
| Imagen               | `ghcr.io/jata-imk/presencia` | La publica `release.yml`                            |

Cada stack en su propia carpeta: `env_file: .env` del compose se resuelve **relativo a la carpeta del
archivo**, así que dos stacks en la misma carpeta compartirían el `.env`. El stack de dev (Postgres en 5434) vive aparte del de prod (5435 + `app` + `worker`).

Para comprobar que el compose del VPS está al día:

```bash
cd /opt/presencia
curl -fsSL https://raw.githubusercontent.com/jata-imk/presencia/main/docker-compose.yml \
  | diff - docker-compose.yml && echo "IGUAL al repo"
```

## Alta del entorno (una vez)

### 1. Postgres

```bash
sudo mkdir -p /opt/presencia && cd /opt/presencia
sudo curl -fsSLO https://raw.githubusercontent.com/jata-imk/presencia/main/docker-compose.yml
```

`.env` inicial (los passwords con `openssl rand -hex 24`: en base64 los `/`, `+` y `=` rompen las URLs
de conexión):

```
POSTGRES_USER=presencia
POSTGRES_PASSWORD=...
POSTGRES_DB=presencia
POSTGRES_PORT=5435
APP_PORT=3001
```

```bash
chmod 600 .env
sudo docker compose -p presencia-prod up -d
sudo docker compose -p presencia-prod ps
```

**Siempre `-p presencia-prod`.** Sin `-p`, compose usa el nombre de la carpeta, y si coincide con el del
stack de dev recrea sus contenedores con el `.env` equivocado.

### 2. Migraciones y roles

Las migraciones corren **desde la laptop** por túnel SSH: `drizzle-kit` es `devDependency` y no viaja en
la imagen de producción.

```bash
ssh -N -L 5435:localhost:5435 usuario@vps
```

En el repo, con el rol owner (la variable de la shell gana sobre el `.env` local):

```bash
DATABASE_URL=postgres://presencia:...@localhost:5435/presencia \
  pnpm --filter @presencia/api db:migrate
```

Las migraciones crean `presencia_app` y `presencia_jobs` **sin password** (un
password en SQL versionado sería un secreto commiteado). Se asignan en el VPS y se escriben en el `.env`
como URLs completas. El host es `postgres:5432`, el nombre del servicio dentro de la red de compose, no
`localhost:5435`:

```bash
cd /opt/presencia
APP_PW=$(openssl rand -hex 24)
JOBS_PW=$(openssl rand -hex 24)
SQL="ALTER ROLE presencia_app PASSWORD '$APP_PW';"
SQL="$SQL ALTER ROLE presencia_jobs PASSWORD '$JOBS_PW';"
sudo docker compose -p presencia-prod exec -T postgres \
  psql -U presencia -d presencia -v ON_ERROR_STOP=1 -c "$SQL"
H="@postgres:5432/presencia"
echo "APP_DATABASE_URL=postgres://presencia_app:$APP_PW$H" | sudo tee -a .env >/dev/null
echo "JOBS_DATABASE_URL=postgres://presencia_jobs:$JOBS_PW$H" | sudo tee -a .env >/dev/null
unset APP_PW JOBS_PW H SQL
```

### 3. El resto del `.env`

La API valida su entorno al arrancar (`apps/api/src/env.ts`) y se mata si falta algo. Además de lo de
arriba:

```
BETTER_AUTH_SECRET=<openssl rand -base64 32>
BETTER_AUTH_URL=https://presencia.josetejero.com
WEB_URL=https://presencia.josetejero.com

AI_MODEL=openai:gpt-6-luna@high,google:gemini-helium@medium,anthropic:claude-haiku-5-5@high
AI_MODEL_CHAT=openai:gpt-6-luna@high,google:gemini-helium@medium,anthropic:claude-haiku-5-5@high
AI_MODEL_UTILITY=openai:gpt-6-luna@low,google:gemini-3.8-flash@low
AI_MODEL_ADAPT=openai:gpt-6-luna@high,google:gemini-helium@medium,anthropic:claude-haiku-5-5@high
AI_MODEL_SUMMARY=openai:gpt-6-luna@high,google:gemini-3.8-flash@low
AI_MODEL_TRENDS=google:gemini-helium,google:gemini-3.8-flash
AI_MODEL_IMAGE=openai:gpt-image-2.6-sunburst,google:gemini-nano-banana-3
OPENAI_API_KEY=...
GOOGLE_GENERATIVE_AI_API_KEY=...
ANTHROPIC_API_KEY=...

ZEPTOMAIL_TOKEN=...
MAIL_FROM=no-reply@josetejero.com

PUBLISHING_PROVIDER=upload_post
UPLOAD_POST_API_KEY=...

WEB_SEARCH_PROVIDER=brave
BRAVE_SEARCH_API_KEY=...

# Telegram (F11): ver "4c. Bot de Telegram"
TELEGRAM_BOT_TOKEN=...
TELEGRAM_MODE=webhook
TELEGRAM_WEBHOOK_SECRET=<openssl rand -hex 32>
GROQ_API_KEY=...

# Apps externas (F12.9): ver "4e. Apps externas"
COMPOSIO_API_KEY=...
```

Cada modelo de una cadena (F10.7, ADR-004) necesita la key de su proveedor: un respaldo sin key no truena
hasta el día que se cae el principal, así que `env.ts` la exige al arrancar. `AI_FALLBACK_SIMULATE` es
solo de dev y en producción mata el arranque.

Con `AI_MODEL_CHAT`, `AI_MODEL_UTILITY`, `AI_MODEL_ADAPT` y `AI_MODEL_SUMMARY` puestas, ninguna tarea usa `AI_MODEL`: es la
red de la que quede sin setear. Por eso lleva la misma cadena del chat, con respaldos; si fuera un modelo
solo, una variable que falte caería en un modelo sin respaldo.

Sobran en prod: `DEEPSEEK_API_KEY` (DeepSeek quedó fuera de las cadenas en F10.7), `OPENROUTER_BASE_URL`
(solo para apuntar a otra URL) y las keys de cualquier proveedor que no esté en ninguna variable de modelo.
`AI_MODEL_IMAGE_ALT` es obsoleta (F10.7): si sigue en el `.env` de prod, entra segunda en
`AI_MODEL_IMAGE` con un aviso en el log. Hay que quitarla y poner ese modelo en la lista. Ojo: todo lo que esté en `AI_MODEL_IMAGE` es respaldo **y** opción que el creator
puede elegir, por su nombre: no hay forma de tener un respaldo que el creator no pueda elegir.

Cuatro cosas que se olvidan y muerden:

- **`WEB_SEARCH_PROVIDER` tampoco (F10.10).** Con `fake`, "busca en la web" contesta un resultado de
  mentira: el modelo lo dice, pero el creator no recibe nada real. Sin la variable, el default es `fake`,
  y `env.ts` no deja arrancar la API en producción con él.
- **`PUBLISHING_PROVIDER` no puede ser `fake` en prod.** El provider falso guarda los posts programados
  en memoria del proceso, y el `worker` corre en OTRO proceso: su mapa estaría vacío y la reconciliación
  marcaría **fallida toda card programada** (ADR-008).
- **Telegram en prod es webhook, siempre (F11).** Con `TELEGRAM_BOT_TOKEN` puesto, `env.ts` no deja
  arrancar la API con `TELEGRAM_MODE=polling` en producción, ni en webhook sin `TELEGRAM_WEBHOOK_SECRET`
  (32 a 256 caracteres de `[A-Za-z0-9_-]`), ni sin las keys de la cadena de transcripción
  (`AI_MODEL_TRANSCRIBE`; con la de default, `GROQ_API_KEY` y `OPENAI_API_KEY`).
- **No definir `PORT`.** El contenedor tiene que seguir escuchando en 3000; el puerto del host lo fija
  `APP_PORT`.
- **No definir `WORKER_INLINE` ni `NODE_ENV`.** El compose los fija (`false` y `production`) en los dos
  servicios, y `environment` gana sobre `env_file`. `NODE_ENV` es lo que enciende el servido del SPA: con
  otro valor el sitio respondería 404 en `/` mientras `/api` sigue sano.

El `.env` del paso 1 debe terminar con salto de línea antes de los `tee -a` del paso 2, o la primera URL
se pega al final de `APP_PORT=3001`. Para asegurarlo: `printf '\n' | sudo tee -a .env >/dev/null`.

### 4. Backup diario (opcional, pero recomendado antes del primer usuario)

Crear en Cloudflare R2 un bucket privado (`presencia-backups`), una **lifecycle rule** que borre objetos
de más de 30 días, y un **API Token** con permiso _Object Read & Write_ acotado a ese bucket.

El rol de lectura lo crea la migración `0021` sin password. En el VPS:

```bash
cd /opt/presencia
BACKUP_PW=$(openssl rand -hex 24)
sudo docker compose -p presencia-prod exec -T postgres \
  psql -U presencia -d presencia -v ON_ERROR_STOP=1 \
  -c "ALTER ROLE presencia_backup PASSWORD '$BACKUP_PW';"
echo "BACKUP_DATABASE_URL=postgres://presencia_backup:$BACKUP_PW@postgres:5432/presencia" \
  | sudo tee -a .env >/dev/null
unset BACKUP_PW
```

Y las cuatro de R2 (el endpoint lleva tu Account ID):

```
S3_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com
S3_BUCKET=presencia-backups
S3_ACCESS_KEY_ID=...
S3_SECRET_ACCESS_KEY=...
```

**Todo o nada:** con algunas de las cinco y otras no, la API **no arranca**. Es deliberado: el modo de
fallo peligroso es creer que hay respaldo y que el job nunca se haya registrado.

### 4b. Assets de Biblioteca (obligatorio desde F10)

Las imágenes de las cards viven en R2, nunca en el disco del contenedor (ADR-011). Con
`NODE_ENV=production` —que el compose fija en el stack de prod— la API **no arranca** sin esto. El
stack de dev del VPS no corre la app (solo Postgres), así que no lleva estas variables; la API de dev,
en la laptop, usa disco local.

1. Crear en R2 un bucket privado `presencia-assets`, **sin** lifecycle rule (los assets viven lo que viva
   la cuenta).
2. Darle al API Token del paso 4 permiso _Object Read & Write_ también sobre ese bucket. Es el mismo
   token: la API usa un solo par de credenciales para los dos buckets.
3. Agregar al `.env` (el endpoint y las credenciales ya están si hiciste el paso 4; si no, agrega esas
   tres también):

```
ASSETS_STORAGE=r2
ASSETS_S3_BUCKET=presencia-assets
```

Para comprobarlo: subir una imagen a una card en borrador y abrirla. El `<img>` pide
`/api/assets/<id>/content`, que responde un 302 hacia `<account-id>.r2.cloudflarestorage.com`.

### 4c. Bot de Telegram (F11, ADR-030)

Sin `TELEGRAM_BOT_TOKEN` el canal está apagado: la API arranca igual y Configuración no muestra la
sección "Chatear desde". Para encenderlo:

1. **Un bot de prod, aparte del de dev.** En [@BotFather](https://t.me/BotFather): `/newbot`, y en su
   configuración activar los **temas** (Threaded Mode) y **permitir que los usuarios creen temas**. Un
   tema es un chat de Presencia: sin temas, todo cae en una sola conversación. "Allow Groups" apagado: el
   bot solo atiende chats privados.
2. **Las variables** del paso 3: el token, `TELEGRAM_MODE=webhook`, el secret (generado en el VPS con
   `openssl rand -hex 32`, que nunca sale de ahí) y `GROQ_API_KEY`. `AI_MODEL_TRANSCRIBE` es opcional (el
   default es Groq con respaldo de OpenAI).
3. **Desplegar** (`up -d`). La app registra el webhook sola, y también el menú de comandos: no hay que
   ponerlos a mano en BotFather.

Ojo: cualquier reinicio de `app` con el token puesto enciende el bot.

### 4d. Alertas de operación (obligatorio desde F12.8, ADR-031)

Con `NODE_ENV=production` la API **no arranca** sin un canal para las alertas de operación: el worker
avisa por ahí cuando un job falla. **Agrégalo al `.env` antes del `pull`** de la imagen que trae F12.8.

```
# Telegram (recomendado): sale con TELEGRAM_BOT_TOKEN, directo desde el worker
OPS_TELEGRAM_CHAT_ID=<tu chat_id>
# Respaldo si Telegram falla (token revocado, red)
OPS_ALERT_EMAIL=<tu correo>
```

Tu `chat_id` es el `external_id` de tu vínculo activo de Telegram (`select external_id from
channel_links where status = 'active'` como owner), o el que te da @userinfobot. Antes de escribirte,
el bot necesita que tú le hayas escrito una vez (cualquier mensaje).

Para probar la cadena completa sin romper un job real, desde la laptop contra dev:
`pnpm --filter @presencia/api ops:vigilar -- --fallar` (con `OPS_TELEGRAM_CHAT_ID` en el `.env` local).

**El vigilante de afuera.** Lo que un job no puede avisar de sí mismo —que el worker, el VPS o el
backup no corrieron— lo vigilan dos servicios gratuitos. Regla: la ausencia se vigila afuera, el fallo
adentro (ADR-031).

1. **[Healthchecks.io](https://healthchecks.io)**, dos checks (en cada uno, _Integrations_: Telegram y/o
   correo):
   - `presencia-worker`: periodo **5 min**, gracia **10 min**. Su URL de ping va a
     `HEALTHCHECK_WORKER_URL`; `ops.watch` le pega al final de cada pase.
   - `presencia-backup`: periodo **1 día**, gracia **2 h** (≈26 h sin respaldo). Su URL va a
     `HEALTHCHECK_BACKUP_URL`; el backup le pega al subir el dump, y a `/fail` si truena.
2. **[UptimeRobot](https://uptimerobot.com)**, un monitor HTTP(S) cada 5 min sobre
   `https://<dominio>/api/health`. Desde F12.8 revisa la base: sin base, 503.
3. **Auto-recarga** en las consolas de **OpenAI**, **Anthropic** y **Google AI Studio**: ninguno expone
   el saldo por API, así que el "avísame antes de llegar a cero" es que no lleguen a cero. La prueba
   diaria (`ops.probe`, 08:00 en Mérida) llama a cada eslabón de cada cadena sin respaldo y avisa si
   alguno no contesta.

Para probar el vigilante: `docker compose -p presencia-prod stop worker` → Healthchecks avisa en ≤15
min, una vez; `start worker` → avisa que volvió.

### 4e. Apps externas (F12.9, ADR-035)

Sin `COMPOSIO_API_KEY` la API arranca igual y Configuración › Apps conectadas dice que no está
disponible. Para encenderlas:

1. **Un proyecto de Composio solo para prod**, aparte del de dev, en su [panel](https://dashboard.composio.dev/).
2. **La llave, limitada** a lo que usa: _Auth configs_ y _Connected accounts_
   en leer y escribir; _Toolkits_ y _Tools_ en leer; _Session management_ y _Session tool execution_ para
   usarlas desde el chat (PR9). Va en `COMPOSIO_API_KEY`.
3. **El verificador**, en _Settings › General › Configuration_ del proyecto:
   `https://<dominio>/configuracion/apps`. **Sin él, en producción toda conexión se rechaza y se retira**:
   es lo que impide que alguien ligue la cuenta de otra persona. El log lo dice con
   `falta el verificador en el panel de Composio`.
4. Aplicar las migraciones (`0090`) antes de reiniciar.

Para comprobarlo: conectar Notion, ver el nombre de la cuenta en la lista, desconectarla y revisar en
los ajustes de Notion que «Composio» ya no aparece.

**Si Composio tiene un incidente:** quitar la llave del `.env` y reiniciar, revocar las conexiones y la
llave en su panel, y avisar a los creators (ADR-035).

### 5. El vhost de CloudPanel

Sitio tipo **Reverse Proxy** hacia `http://127.0.0.1:3001`, y certificado de Let's Encrypt (el DNS tiene
que resolver antes de pedirlo).

Después hay que editar el vhost (**Sites → el sitio → Vhost**). CloudPanel no genera un `location /api/`:
manda todo a una _named location_ con placeholders que él rellena, y ahí van los ajustes. **No tocar
los `{{placeholders}}`**; los comentarios con `#` sí sobreviven a guardar y a renovar el certificado.

**1. Apagar el buffering.** nginx acumula la respuesta por default —la plantilla incluso trae
`proxy_buffers`—, y el chat es streaming (ADR-006): sin esto la respuesta del modelo aparece completa de
golpe al final, o se corta. Dentro de `location @reverse_proxy`, después de `proxy_http_version 1.1;`:

```nginx
    # Presencia: el chat es SSE; sin esto la respuesta llega de golpe al final.
    proxy_buffering off;
    proxy_cache off;
```

Los timeouts de la plantilla (900 s) alcanzan para un turno de chat: `proxy_read_timeout` cuenta entre
lecturas sucesivas, y los fragmentos del modelo llegan muy por debajo de eso. **Solos no alcanzarían
para un stream ocioso**: `GET /api/stream` (F8.6) puede pasar horas sin un solo evento. Por eso la app
manda un `event: ping` cada 20 s a toda conexión abierta (`HEARTBEAT_MS` en
`realtime/stream-registry.service.ts`), y el timeout del vhost no hace falta tocarlo.

**2. Compresión.** nginx no comprime lo que viene de un `proxy_pass` salvo que se le diga (`gzip_proxied`
viene en `off`), y el SPA sale de ahí. A nivel de `server`:

```nginx
  # Presencia: text/javascript es obligatorio — así sirve Express los .js, y
  # con solo application/javascript el bundle viaja sin comprimir.
  gzip on;
  gzip_proxied any;
  gzip_min_length 1024;
  gzip_types text/css text/javascript application/javascript application/json image/svg+xml;
```

Medido en el primer deploy: el bundle pasa de 1,001 KB a 308 KB (70%), el CSS de 49.6 KB a 10.1 KB.

**3. Tamaño de las subidas (F10.9).** Los adjuntos del chat llegan hasta 25 MB (la imagen de una card,
10 MB), y nginx rechaza con su propio 413 lo que pase de `client_max_body_size`: el creator vería un
error genérico en vez del "tu archivo pesa…" de la app. En el VPS, CloudPanel lo fija en **64M a nivel
global** (`/etc/nginx/nginx.conf`, bloque `http`), y los sitios lo heredan; el `5048M` de
`sites-enabled/custom-domain.conf` es de otro `server` (el del panel) y no aplica a Presencia. Para
revisarlo:

```bash
sudo grep -rn client_max_body_size /etc/nginx/
```

64M ya alcanza, pero va explícito en el vhost de Presencia, a nivel de `server` (verificado con Jose el
2026-10-18): así no depende de un default que una actualización de CloudPanel podría cambiar, y una
subida enorme se corta en nginx en vez de cruzar hasta Node, que la leería para tirarla.

```nginx
  # --- Presencia: adjuntos del chat de hasta 25 MB (la app tiene su propio tope). ---
  client_max_body_size 30m;
```

La app además emite `X-Accel-Buffering: no` en el stream del chat y en `GET /api/stream`, así que el
buffering queda apagado por los dos lados aunque el vhost cambie.

**Comprobar el stream de eventos en prod** (con la sesión abierta en el navegador): en DevTools → Network,
la petición `stream` queda en _pending_ con tipo `eventsource`, y en su pestaña _EventStream_ aparece un
`ping` cada 20 s. Si al cabo de 15 minutos sin actividad sigue siendo la misma petición, el heartbeat hace
su trabajo. Si se reabre sola (cada 15 minutos por el proxy, o cada ~50 s por el watchdog del cliente),
algo entre medio se está comiendo el stream.

## Desplegar una versión

```bash
cd /opt/presencia
sudo docker compose -p presencia-prod --profile app pull
sudo docker compose -p presencia-prod --profile app up -d
sudo docker compose -p presencia-prod --profile app ps
```

Si la versión trae migraciones, se aplican **antes** del `up`, con el túnel al 5435 y el comando del
paso 2.

**Espera a que _Release_ termine antes del `pull`.** La imagen se publica unos minutos después del merge
(CI y luego _Release_, en GitHub Actions). Un `pull` antes baja la versión anterior sin avisar: pasó con
el primer deploy de F11. Para saber qué commit corre el contenedor:

```bash
sudo docker inspect --format '{{index .Config.Labels "org.opencontainers.image.revision"}}' \
  $(sudo docker compose -p presencia-prod ps -q app)
```

**Un índice nuevo sobre una tabla grande** (como `0063_canales_del_chat`, F11) bloquea las escrituras a
esa tabla mientras se construye: el migrador de drizzle corre cada migración en una transacción, donde
`CREATE INDEX CONCURRENTLY` no se puede. Hoy son milisegundos. Con millones de filas, la migración se
escribe con `CREATE INDEX IF NOT EXISTS` y el índice se crea antes a mano con `CONCURRENTLY` y el mismo
nombre; la migración queda en un no-op.

Sin `APP_IMAGE` en el `.env` se despliega `latest`, que es la punta de `main` con CI en verde. Para
**volver a una versión anterior** no hace falta reconstruir: se fija el tag exacto y se repite `pull` +
`up -d`.

```
APP_IMAGE=ghcr.io/jata-imk/presencia:sha-3accbd5
```

## Postgres con pgvector (una vez, F10.8)

Desde F10.8, Postgres corre con la imagen propia `ghcr.io/jata-imk/presencia-postgres:pg17.10-pgvector0.8.7` (Alpine + pgvector, addendum de ADR-020) en vez de `postgres:17-alpine`. Es Alpine, como antes, así que el volumen de datos sirve tal cual: no hay que reindexar ni restaurar.

- **La publica `release.yml` en su primer release después del merge:** hay que esperar a que ese workflow termine en verde.
- **El tag es inmutable:** nunca se republica. Por eso un deploy normal de la app, que también hace `pull` de postgres, no recrea la base.
- **Subir Postgres o pgvector es un tag nuevo,** en los `ARG` de `docker/postgres/Dockerfile` y en el default de `docker-compose.yml`; CI exige que coincidan. Se despliega con estos mismos pasos.

Primero en **dev** y, ya probado, en **prod**. En cada stack, desde su carpeta y con su `-p`:

1. **Respaldo antes de tocar nada:**
   ```bash
   sudo docker compose -p presencia-prod exec -T postgres pg_dump -U presencia -Fc presencia > ~/antes-de-pgvector.dump
   ```
2. **El `docker-compose.yml` nuevo**, que ya apunta a la imagen:
   ```bash
   sudo curl -fsSLO https://raw.githubusercontent.com/jata-imk/presencia/main/docker-compose.yml
   ```
3. **Bajar la imagen y recrear Postgres** (unos segundos sin base):
   ```bash
   sudo docker compose -p presencia-prod pull postgres
   sudo docker compose -p presencia-prod up -d postgres
   ```
   Si el pull falla con `denied`, el paquete `presencia-postgres` nació privado en GHCR. Se cambia una vez a público en Package settings, como el de la app.
4. **Reiniciar app y worker** (solo en prod, que es donde corren). Recrear la base corta sus conexiones a la mitad, incluidos el LISTEN del stream de eventos y los locks de pg-boss. Los dos reconectan solos, pero reiniciarlos deja todo en un estado conocido, sin depender de que cada reconexión salga bien:
   ```bash
   sudo docker compose -p presencia-prod --profile app up -d --force-recreate app worker
   ```
5. **Verificar.** El primer comando tiene que mostrar `vector | 0.8.7` (la extensión la crea después una migración); el segundo, la app viva:
   ```bash
   sudo docker compose -p presencia-prod exec postgres psql -U presencia -d presencia \
     -c "SELECT name, default_version FROM pg_available_extensions WHERE name = 'vector'"
   curl -s https://presencia.josetejero.com/api/health
   ```

## Memoria entre chats: indexar lo que ya existía (una vez, F10.8)

La migración `0048` crea `memory_chunks` vacía. Desde el deploy, cada respuesta nueva se indexa sola (job `memory.index`), pero los chats que ya existían no. Para que la memoria los encuentre, Jose corre el script una vez **desde su máquina**, como las migraciones: con el túnel al 5435 y la base y las keys de prod en las variables de la shell, que ganan sobre el `.env`:

```powershell
$env:APP_DATABASE_URL = "postgres://presencia_app:<contraseña>@localhost:5435/presencia"
pnpm --filter @presencia/api memoria:reindexar
Remove-Item Env:APP_DATABASE_URL
```

- **Es `APP_DATABASE_URL`, no `DATABASE_URL`** (esa es la de las migraciones). Si solo se cambia la otra, el script corre contra dev sin quejarse.
- La primera línea que imprime es la base: en prod tiene que decir `localhost:5435`. Si dice `5434`, es dev: `Ctrl+C`.
- Las keys de los modelos que falten salen del `.env`. Para usar las de prod, se ponen igual, con `$env:`.

- Imprime cuántos intercambios indexó por usuario. Es idempotente: correrlo otra vez solo indexa lo que falte. Sirve también si el worker estuvo caído y se quedaron respuestas sin indexar.
- Cuesta centavos: ~500 tokens por intercambio a $0.15/M.
- Si se cambia `AI_MODEL_EMBEDDING`, se corre con `-- --modelo-nuevo`: borra los vectores del modelo anterior y los arma de nuevo.

## Resumen de memoria: leer los chats que ya existían (una vez, F12.7)

La migración `0079` crea `memory_entries` vacía. Desde el deploy, cada chat que se queda quieto se lee solo (job `memory.distill`), pero los que ya existían no, hasta que alguien les vuelva a escribir. Igual que arriba, Jose corre esto una vez desde su máquina:

```powershell
$env:APP_DATABASE_URL = "postgres://presencia_app:<contraseña>@localhost:5435/presencia"
pnpm --filter @presencia/api memoria:destilar
Remove-Item Env:APP_DATABASE_URL
```

- **Con las migraciones hasta la `0082`:** traen la pantalla donde el creator lee y corrige lo que se anotó (Configuración › Voz de marca › Memoria). Antes de ella no se corre.
- Lee los chats del más viejo al más nuevo. Imprime cuántos revisó y cuántos cambios hizo por usuario, nunca el contenido. Se puede repetir: solo lee lo que falte.
- Respeta «Recordar entre chats» apagada, «Borrar todo lo que recuerdo» y lo que se olvidó con una carpeta.
- Es una llamada de `AI_MODEL_ADAPT` por chat (~1,000 tokens más los de la conversación, hasta ~15,000). No se le cobra al creator.

## Verificar

```bash
sudo docker compose -p presencia-prod --profile app ps
sudo docker compose -p presencia-prod logs --tail=30 worker

curl -s https://presencia.josetejero.com/api/health
curl -sI https://presencia.josetejero.com/calendario | head -1

# El bundle tiene que viajar comprimido (debe imprimir "content-encoding: gzip")
curl -sI -H 'Accept-Encoding: gzip' https://presencia.josetejero.com/ | grep -i content-encoding
```

El `ps` debe mostrar `app` como `healthy` (desde F12.8 eso incluye que alcance Postgres) y el `worker` sin reinicios. La ruta profunda tiene que
devolver 200, no 404: es el fallback del SPA.

El streaming se comprueba con el chat abierto en el navegador: el texto aparece palabra por palabra. Si
sale completo de golpe, falta el `proxy_buffering off`.

**Telegram** (si hay token):

```bash
# El log del arranque: "[telegram] @<bot> recibe por webhook en https://…/api/telegram/webhook"
sudo docker compose -p presencia-prod logs app | grep -i telegram

# El webhook registrado: url correcta, pending_update_count 0 y sin last_error_*
TOKEN=$(sudo grep '^TELEGRAM_BOT_TOKEN=' .env | cut -d= -f2-)
curl -s "https://api.telegram.org/bot$TOKEN/getWebhookInfo"; echo
unset TOKEN

# Sin el secret, 401 (200 o 201 = el webhook acepta a cualquiera: parar y revisar)
curl -s -o /dev/null -w "%{http_code}\n" -X POST \
  https://presencia.josetejero.com/api/telegram/webhook -H 'content-type: application/json' -d '{}'
```

Y de humo, desde el cel: `/start` al bot sin vincular contesta cómo conectarse; conectar desde
Configuración → Canales conectados (la página cambia sola a "Conectado"); un mensaje en un tema nuevo
crea su chat en la web.

**El backup no está verificado hasta que se restaura — y no alcanza con que vuelvan los datos.**
Restaurar como superusuario prueba que los datos están; no prueba que **la app pueda usarlos**. El
superusuario se salta permisos y RLS, así que una base restaurada sin sus `GRANT` pasa esa prueba y
después devuelve `permission denied` a cada request. Por eso la comprobación de abajo pregunta por los
permisos **de los roles de la app**. Una vez, y después de cada cambio que toque el dump:

```bash
cd /opt/presencia

# 1. Bajar el dump desde R2 y meterlo al contenedor (/tmp de adentro no es /tmp del host)
sudo docker compose -p presencia-prod cp presencia-<fecha>.dump postgres:/tmp/prueba.dump

# 2. Restaurar en una base desechable, CON dueños y permisos
sudo docker compose -p presencia-prod exec -T postgres \
  psql -U presencia -d postgres -c "CREATE DATABASE restore_test;"
sudo docker compose -p presencia-prod exec -T postgres \
  pg_restore -U presencia -d restore_test /tmp/prueba.dump

# 3. ¿Puede usarla la app? Cada línea tiene que decir t
#    SELECT e INSERT por separado: con 'SELECT, INSERT' en una sola llamada,
#    has_table_privilege da t si el rol tiene CUALQUIERA de los dos.
sudo docker compose -p presencia-prod exec -T postgres psql -U presencia -d restore_test -tA -c \
  "select has_table_privilege('presencia_app', 'public.chats', 'SELECT')
      and has_table_privilege('presencia_app', 'public.chats', 'INSERT');"
#    exists() y no un select directo: si el schema no volvió, un select sobre
#    pg_namespace no devuelve nada, que se lee como "sin problemas".
sudo docker compose -p presencia-prod exec -T postgres psql -U presencia -d restore_test -tA -c \
  "select exists (select 1 from pg_namespace
      where nspname = 'pgboss' and nspowner = 'presencia_jobs'::regrole);"

# 4. Limpiar (el archivo es una copia completa de producción)
sudo docker compose -p presencia-prod exec -T postgres \
  psql -U presencia -d postgres -c "DROP DATABASE restore_test;"
sudo docker compose -p presencia-prod exec -T postgres rm -f /tmp/prueba.dump
rm -f presencia-<fecha>.dump
```

Si el paso 3 da `f`, el dump no trae permisos y un restore real dejaría la app sin acceso.

**Dumps de antes del 2026-09-16.** Hasta ese día el backup se hacía con `--no-owner --no-privileges`, y
esos archivos se llaman igual que los nuevos (`presencia-<fecha>.dump`): restaurados con esta receta, el
paso 3 da `f`. Después de desplegar el arreglo hay que correr un backup a mano para no depender de uno
viejo. Si en una emergencia solo hubiera uno de esos, los permisos se reaplican a mano con el SQL de las
migraciones `0001`, `0016`, `0020` y `0021` — **no** con `db:migrate`, que ve todo aplicado y no corre nada.

**Restaurar en un servidor nuevo.** El dump guarda **a quién** pertenece cada objeto y **quién** tiene
permiso, pero no crea los roles: esos son del cluster, no de la base. Si faltan, `pg_restore` falla al
asignarlos. Antes de restaurar, con el superusuario:

```sql
CREATE ROLE presencia_app LOGIN;
CREATE ROLE presencia_jobs LOGIN;
CREATE ROLE presencia_backup LOGIN BYPASSRLS;
GRANT pg_read_all_data TO presencia_backup;
```

**Un dump de antes de la migración `0022` necesita además `CREATE ROLE presencia_worker;`**, el rol
que esa migración borró. No es cosmético: ese dump crea la policy `worker_scan` con `TO presencia_app,
presencia_worker`, y si el rol falta `pg_restore` se salta la policy **entera**. El barrido de
reconciliación deja de ver cards en silencio (RLS devuelve cero filas, no un error), y `0022` tampoco la
repone: al no encontrar el rol, no hace nada. Con el rol creado, el siguiente `db:migrate` aplica `0022`
y lo borra como en cualquier otro entorno. Para confirmar: `select roles from pg_policies where
policyname = 'worker_scan';` debe devolver una fila.

Y después, los passwords como en el paso 2 del alta del entorno. **No correr `db:migrate` para esto:** la
base restaurada ya trae su historial de migraciones y no volvería a crear nada.

El estado de los jobs vive en tablas, y se consulta con el rol owner o con `presencia_jobs`
(`presencia_app` no tiene acceso al schema `pgboss`):

```sql
select name, cron, timezone from pgboss.schedule;
select name, state, created_on, output from pgboss.job order by created_on desc limit 20;
```

## Cuando algo falla

| Síntoma                                | Dónde mirar                                                                                                                          |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| 502 en el navegador                    | El contenedor `app` no está arriba o no escucha en 3001: `ps` y `logs app`                                                           |
| `app` reinicia en bucle                | Falta una variable del `.env`: `logs app` la nombra (fail-fast de `env.ts`)                                                          |
| `worker` reinicia en bucle             | La cola no arrancó. Casi siempre `JOBS_DATABASE_URL` mal, o su rol sin password                                                      |
| Llegó una alerta de operación          | Su título nombra la cola: la query de `pgboss.job` de arriba trae el `output` completo                                               |
| Healthchecks: `presencia-worker` caído | `ps` y `logs worker`: el worker no corre, o `ops.watch` truena (su error llega como alerta)                                          |
| Healthchecks: `presencia-backup` caído | `logs worker \| grep backups.daily`; sin línea a las 08:00 UTC, el job ni se agendó (config S3)                                      |
| Alerta "Prueba diaria: …"              | Dice el motivo (saldo, key, modelo retirado): recargar, rotar la key o cambiar la cadena en el `.env`. `sonda:proveedores` la repite |
| UptimeRobot: `/api/health` en 503      | La app no alcanza la base: `ps` (¿`postgres` arriba?) y `logs app \| grep health`                                                    |
| `app` no arranca tras F12.8            | Falta `OPS_TELEGRAM_CHAT_ID` u `OPS_ALERT_EMAIL` (paso 4d)                                                                           |
| El chat llega de golpe al final        | Falta `proxy_buffering off` en el vhost                                                                                              |
| `manifest unknown` en el `pull`        | Ese tag no existe: revisar el run de _Release_ en Actions                                                                            |
| `denied` / `unauthorized` en el `pull` | El paquete quedó privado: _Packages → presencia → Package settings → Change visibility → Public_                                     |
| El bot no contesta                     | `getWebhookInfo` (`last_error_message`) y `logs app \| grep -i telegram`                                                             |
| `getWebhookInfo` con error 401         | El secret del `.env` cambió sin reiniciar `app`: el webhook se registró con el anterior                                              |
| Configuración no muestra Telegram      | Sin `TELEGRAM_BOT_TOKEN`, o el bot no arrancó todavía (reintenta solo: ver `logs app`)                                               |
| Lo nuevo del merge no aparece          | El `pull` fue antes de que _Release_ publicara: revisar el commit del contenedor y repetir                                           |
