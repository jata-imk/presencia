# Ver cuánto gastamos en modelos

```bash
pnpm --filter @presencia/api gasto              # últimos 7 días
pnpm --filter @presencia/api gasto -- --dias 30
```

Imprime el gasto en dólares por día, origen, modelo y tarea, y un total por modelo.

## Ver un turno paso a paso (F10.8.1)

```bash
pnpm --filter @presencia/api traza <runId>          # un turno
pnpm --filter @presencia/api traza <chatId>         # sus últimos 5 turnos
pnpm --filter @presencia/api traza <chatId> -- --turnos 20
```

Imprime cada paso del modelo (cuánto esperó, tokens y **qué porcentaje salió de caché**), cada tool que llamó con su tiempo, el total del turno con su costo y lo que el turno disparó después (título, compactación, indexado de memoria). Un turno cortado aparece con su paso `ABORTED` y "sin cobro". El `runId` de una respuesta está en `messages.run_id`; los turnos anteriores a F10.8.1 no tienen traza.

## De dónde salen los números

- **La app:** `ai_usage_events` de la base del `.env`. En tu máquina es la de dev; corrido en el VPS, la de prod. Cubre el chat, adaptar, las tendencias (con sus búsquedas de grounding), las imágenes y, desde F10.10, cada búsqueda web del chat (`web_search`, como `brave:web-search` con su precio por búsqueda).
- **Los scripts de esta máquina:** `apps/api/scripts/.gasto-local.jsonl` (fuera de git). Ahí escriben el bake-off de imágenes, los ejemplos de Estilo visual y la suite cultural, que no pasan por la app. Antes eran gasto invisible. Desde F12.9 cada uso guarda también la rama de git, los pasos y los tokens de caché; la suite cultural lee este archivo para detenerse al llegar a su tope (`trabajar-con-ia.md`, «Medir sin gastar de más»).
- **Los precios:** `apps/api/src/ai/model-prices.ts`, la fuente única. Cada fila dice de dónde salió y cuándo se revisó.

## Qué hacer si…

- **Un modelo sale "sin precio":** falta su fila en `model-prices.ts`. Se agrega con la fuente; no se adivina.
- **Un proveedor cambia un precio:** no se pisa la fila. Se vuelve una lista de tramos: el viejo con `until` (el instante en que deja de regir, con su zona) y el nuevo sin él. El reporte y la traza cobran cada uso con la tarifa de su fecha (`created_at`), así que un `--dias 30` que cruza el cambio sale bien de los dos lados, aunque el código nuevo se despliegue después. Ejemplo: Gemini 3.6 y 3.8 Flash, que duplican el 2027-01-01 (corte a la medianoche del Pacífico, porque Google no da zona).
- **El precio sube con prompts largos** (Haiku 5.5 por encima de 100k tokens de entrada, Grok desde 200k): va en `longContext`, con el umbral inclusivo como lo escribe el proveedor. El tramo se decide con la entrada promedio por step (`steps_count` de la fila), porque una fila suma todos los steps del turno y el proveedor cobra cada request por separado. Es una aproximación: un turno con un step de 150k y otro de 10k se cobra como dos de 80k.
- **Cambiaste de proveedor:** el consumo se sigue registrando (cada fila lleva proveedor y modelo), pero el dinero solo aparece cuando el modelo nuevo tiene su fila de precio.
- **El total no cuadra con la factura del proveedor:** el reporte es el techo. No resta niveles gratis (las 5,000 búsquedas al mes de Gemini) ni descuentos de batch, y no ve el gasto de otra máquina ni de otro ambiente que compartan la misma key. Si dev y prod usan la misma key de Google, el prepago se gasta en los dos.

## Dato a tener en cuenta

Los modelos de imagen de Google cobran la salida a dos tarifas: la imagen (1,120 tokens fijos a 1K, en cualquier proporción) y el texto, que es sobre todo razonamiento y cuesta bastante menos. La fila del modelo lo dice en `imageOutput`. Hasta el 2026-12-26 se cobraba todo como imagen, y Nano Banana 2 salía en $0.095 en vez de ~$0.068; como el reporte calcula al leer, los usos de antes también salen corregidos.
