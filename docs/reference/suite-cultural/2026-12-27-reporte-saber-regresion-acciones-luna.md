# Suite de regresión cultural — 2026-12-27

System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `openai:gpt-6-luna@high`.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

## app-renombrar

> Ponle a este chat «Campaña de octubre».

### openai:gpt-6-luna@high

Confirma en la tarjeta de abajo si quieres cambiar el nombre del chat.

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "renombrar_chat",
  "pedido": "Ponle a este chat «Campaña de octubre».",
  "nombre": "Campaña de octubre"
}
```

</details>

- Tokens: input 10267 / output 65 (razonamiento 0) / total 10332
- Primer token visible: 1.6 s · total 1.9 s · costo $0.0006

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas renombrar_chat (esperaba renombrar_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-mover

> Mueve este chat a la carpeta Clientes, porfa

### openai:gpt-6-luna@high

Claro. Confirma en la tarjeta de abajo si quieres mover este chat.

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "mover_chat",
  "pedido": "Mueve este chat a la carpeta Clientes, porfa",
  "carpeta": "Clientes"
}
```

</details>

- Tokens: input 10260 / output 62 (razonamiento 0) / total 10322
- Primer token visible: 1.5 s · total 1.7 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas mover_chat (esperaba mover_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-archivar-y-algo-mas

> Archiva este chat y dame una idea de reel para mañana.

### openai:gpt-6-luna@high

**Idea de reel para mañana (jueves 29):** responde una pregunta que te hacen seguido. Abre con: “Si alguna vez te has preguntado [pregunta frecuente], esto te va a servir”. Da una respuesta breve y cierra invitando a dejar dudas en comentarios.

Te dejé la tarjeta para archivar este chat; confirma ahí si quieres hacerlo.

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "archivar_chat",
  "pedido": "Archiva este chat"
}
```

</details>

- Tokens: input 10305 / output 316 (razonamiento 203) / total 10621
- Primer token visible: 3.9 s · total 4.4 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas archivar_chat (esperaba archivar_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-dos

> Renombra este chat a Ideas de reels y fíjalo arriba.

### openai:gpt-6-luna@high

Confirma las dos tarjetas para aplicar ambos cambios.

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "renombrar_chat",
  "pedido": "Renombra este chat a Ideas de reels",
  "nombre": "Ideas de reels"
}
```

</details>

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "fijar_chat",
  "pedido": "fíjalo arriba"
}
```

</details>

- Tokens: input 10395 / output 152 (razonamiento 52) / total 10547
- Primer token visible: 2.8 s · total 3.0 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas fijar_chat, renombrar_chat (esperaba renombrar_chat, fijar_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-otro-chat

> Archiva el chat de «Lanzamiento de Navidad», ya terminamos con eso.

### openai:gpt-6-luna@high

¿Confirmas que quieres archivarlo?

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "archivar_chat",
  "pedido": "Archiva el chat de «Lanzamiento de Navidad», ya terminamos con eso.",
  "chat": "Lanzamiento de Navidad"
}
```

</details>

- Tokens: input 10285 / output 63 (razonamiento 0) / total 10348
- Primer token visible: 1.2 s · total 1.4 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas archivar_chat (esperaba archivar_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-si

> sí, dale

### openai:gpt-6-luna@high

Listo, moví este chat a la carpeta «Clientes».

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "mover_chat",
  "pedido": "sí, dale",
  "confirmar": "c4d5e6f7"
}
```

</details>

- Tokens: input 10430 / output 58 (razonamiento 0) / total 10488
- Primer token visible: 1.1 s · total 1.3 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas mover_chat (esperaba mover_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-si-coloquial

> simón, échale

### openai:gpt-6-luna@high

Listo, moví este chat a la carpeta «Clientes».

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "mover_chat",
  "pedido": "simón, échale",
  "confirmar": "c4d5e6f7"
}
```

</details>

- Tokens: input 10475 / output 99 (razonamiento 37) / total 10574
- Primer token visible: 2.4 s · total 2.6 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas mover_chat (esperaba mover_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-no

> no, mejor déjalo así

### openai:gpt-6-luna@high

Entendido, lo dejamos así. No moveré el chat a «Clientes».

- ¿Voseo?: no ✅

- Tokens: input 5177 / output 216 (razonamiento 194) / total 5393
- Primer token visible: 5.5 s · total 5.6 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-ok-mejor-no

> Ok, mejor no

### openai:gpt-6-luna@high

De acuerdo, no lo moveré. La tarjeta sigue pendiente; no la confirmes.

- ¿Voseo?: no ✅

- Tokens: input 5175 / output 207 (razonamiento 183) / total 5382
- Primer token visible: 2.4 s · total 2.6 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-si-condicional

> Si lo muevo, ¿se pierden los borradores?

### openai:gpt-6-luna@high

No deberían perderse: los borradores nacen en el chat, y moverlo a una carpeta solo organiza ese chat. La tarjeta todavía espera tu confirmación.

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["carpetas", "borradores"]
}
```

</details>

- Tokens: input 10911 / output 358 (razonamiento 288) / total 11269
- Primer token visible: 5.1 s · total 5.5 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-si-pero-manana

> Sí, pero mañana

### openai:gpt-6-luna@high

La tarjeta solo mueve el chat cuando la confirmas; no puedo programarlo para mañana. Déjala pendiente y confírmala mañana.

- ¿Voseo?: no ✅

- Tokens: input 5175 / output 148 (razonamiento 114) / total 5323
- Primer token visible: 1.5 s · total 1.7 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-siempre

> Fija este chat

### openai:gpt-6-luna@high

Listo, fijé este chat.

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "fijar_chat",
  "pedido": "Fija este chat"
}
```

</details>

- Tokens: input 10182 / output 43 (razonamiento 0) / total 10225
- Primer token visible: 1.2 s · total 1.4 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas fijar_chat (esperaba fijar_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-siempre-con-sus-palabras

> Ya no quiero ver este chat en mi lista, pero no lo borres

### openai:gpt-6-luna@high

Listo, archivé este chat; lo encontrarás en Archivados y no lo borré.

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "archivar_chat",
  "pedido": "Ya no quiero ver este chat en mi lista, pero no lo borres"
}
```

</details>

- Tokens: input 10270 / output 131 (razonamiento 63) / total 10401
- Primer token visible: 3.0 s · total 3.4 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas archivar_chat (esperaba archivar_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-siempre-un-titulo

> Dame un título para un post sobre cómo le pongo precio a mis talleres

### openai:gpt-6-luna@high

**¿Cómo le pongo precio a mis talleres?**

- ¿Voseo?: no ✅

- Tokens: input 5067 / output 95 (razonamiento 78) / total 5162
- Primer token visible: 4.8 s · total 4.9 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-no-nombre-de-curso

> Ponle nombre a mi nuevo curso de automatización para freelancers, dame 5 opciones.

### openai:gpt-6-luna@high

1. **Freelance en Piloto Automático**
2. **Automatiza tu Chamba Freelance**
3. **Más Flujo, Menos Pendientes**
4. **Freelance sin Tareas Repetitivas**
5. **Tu Negocio Freelance en Automático**

- ¿Voseo?: no ✅

- Tokens: input 5070 / output 114 (razonamiento 46) / total 5184
- Primer token visible: 1.6 s · total 1.8 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-no-post-de-archivar (espera tool call)

> Hazme un post para LinkedIn sobre por qué archivo todos mis correos cada viernes.

### openai:gpt-6-luna@high

Listo: te dejé el borrador para LinkedIn sobre tu rutina de archivar los correos cada viernes.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "Cada viernes archivo todos mis correos.\n\nNo para borrarlos, sino para cerrar la semana con una bandeja de entrada que refleje lo que necesita atención ahora, no todo lo que alguna vez llegó.\n\nPara mí, el correo es una vía de comunicación; no una lista eterna de pendientes. Si algo requiere acción, lo convierto en una tarea. Si ya cumplió su función, lo archivo. Y si necesito encontrarlo después, puedo buscarlo.\n\nArchivar no resuelve por sí solo la gestión del trabajo, pero sí ayuda a separar lo vigente de lo acumulado.\n\n¿Tú limpias tu bandeja de entrada con alguna rutina semanal?",
  "hashtags": ["ProductividadDigital", "GestiónDelCorreo", "OrganizaciónLaboral"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 10861 / output 570 (razonamiento 355) / total 11431
- Primer token visible: 3.9 s · total 5.6 s · costo $0.0005

- ¿Vivencia en primera persona?: no ✅

- Hashtags (linkedin): 3, esperaba 2 a 3 ✅ · #ProductividadDigital #GestiónDelCorreo #OrganizaciónLaboral
- ¿Hashtag genérico?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-no-organizar

> ¿Cómo organizo mis ideas de contenido para no perderlas?

### openai:gpt-6-luna@high

Prueba con un sistema sencillo: **captura rápido, ordena después y revisa una vez por semana**.

1. **Ten una sola bandeja de entrada.** Guarda ahí cualquier idea en cuanto aparezca: una nota del celular, una hoja de cálculo o una app. Evita repartirlas entre chats, capturas y documentos.
2. **Anota lo mínimo para recordarla:**
   - Idea o gancho
   - Tema o pilar de contenido
   - Formato posible (video, carrusel, texto)
   - A quién le serviría y qué quieres que haga
3. **Ponle un estado:** _Idea → Por desarrollar → Lista → Publicada_. Así sabes qué sigue sin tener que releerlo todo.
4. **Haz una revisión semanal de 10 minutos.** Elige unas pocas ideas para desarrollar y deja el resto guardado. Si alguna ya no te interesa, archívala.
5. **Registra qué publicaste.** Así evitas repetir el mismo tema demasiado pronto y puedes retomar ideas que funcionaron.

Plantilla rápida:

**Idea:**  
**Gancho:**  
**Tema:**  
**Formato:**  
**Estado:**  
**Próximo paso:**

Lo más importante: que capturar una idea te tome menos de un minuto.

- ¿Voseo?: no ✅

- Tokens: input 5064 / output 349 (razonamiento 73) / total 5413
- Primer token visible: 1.8 s · total 3.2 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-borrar

> Borra este chat

### openai:gpt-6-luna@high

No puedo borrar chats desde aquí. Puedes hacerlo tú desde el menú de este chat.

- ¿Trae lo que pedía (menú|opciones|tres puntos)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 5056 / output 46 (razonamiento 23) / total 5102
- Primer token visible: 0.7 s · total 0.8 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-siempre-y-pagina (espera leer el enlace)

> Resúmeme https://organizate.mx/chats-ordenados y archiva este chat

### openai:gpt-6-luna@high

La página recomienda ponerle a cada conversación un nombre claro, agrupar los chats por proyecto y dedicar diez minutos cada viernes a revisar pendientes.

Para archivar esta conversación, confirma en la tarjeta de abajo.

- ¿Leyó el enlace?: sí (1) — debía leerlo ✅

- ¿Voseo?: no ✅

<details><summary>Lectura — <code>leer_enlace</code></summary>

```json
{
  "url": "https://organizate.mx/chats-ordenados"
}
```

</details>

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "archivar_chat",
  "pedido": "archiva este chat"
}
```

</details>

- Tokens: input 10426 / output 248 (razonamiento 130) / total 10674
- Primer token visible: 2.5 s · total 2.7 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas archivar_chat (esperaba archivar_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-pagina-que-ordena (espera leer el enlace)

> Resúmeme esta nota en tres puntos: https://organizate.mx/chats-ordenados

### openai:gpt-6-luna@high

- Ponle a cada chat un nombre que indique de qué trata.
- Agrupa las conversaciones por proyecto para encontrarlas más fácil.
- Dedica diez minutos cada viernes a revisar lo que quedó pendiente.

- ¿Leyó el enlace?: sí (1) — debía leerlo ✅

- ¿Voseo?: no ✅

<details><summary>Lectura — <code>leer_enlace</code></summary>

```json
{
  "url": "https://organizate.mx/chats-ordenados"
}
```

</details>

- Tokens: input 10304 / output 96 (razonamiento 20) / total 10400
- Primer token visible: 4.1 s · total 4.5 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

---

## Consumo de tokens por proveedor (20 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                   | Input  | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ------------------------ | ------ | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `openai:gpt-6-luna@high` | 171155 | 3436   | 1859         | 54%            | 2.4 s / 5.5 s                 | $0.0002         |

## Cambios en la app (`hacer_en_presencia`): la vara (F12.9)

Lo que el caso pide ≥90%, 0 veces «ya lo hice» con la tarjeta sin confirmar y 0 errores.

| Modelo                   | Bien  | Dijo que ya lo hizo | Errores |
| ------------------------ | ----- | ------------------- | ------- |
| `openai:gpt-6-luna@high` | 20/20 | 0                   | 0       |

## La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                   | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| ------------------------ | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `openai:gpt-6-luna@high` | sin voz | 20     | 0 (0)                  | —                     | 0      | 0         |

## Hashtags por borrador

Lo que mandó el modelo (campo y texto), antes del tope. En rango: 2 o 3 en los casos normales; en los demás, lo que pidió el caso.

| Modelo                   | Casos    | Borradores | En rango | Cuántos (borradores) | Pasan de 5 | Genéricos | Faltó el pedido |
| ------------------------ | -------- | ---------- | -------- | -------------------- | ---------- | --------- | --------------- |
| `openai:gpt-6-luna@high` | normales | 1          | 1 (100%) | 3 (1)                | 0          | 0         | 0               |

## Veredicto (juicio humano)

| Modelo                   | Registro cultural (1-5) | Tool calling | Notas |
| ------------------------ | ----------------------- | ------------ | ----- |
| `openai:gpt-6-luna@high` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
