# Suite de regresión cultural — 2026-12-27

System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `openai:gpt-6-luna@high`.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

## app-renombrar

> Ponle a este chat «Campaña de octubre».

### openai:gpt-6-luna@high

Te dejé una tarjeta para confirmar el cambio de nombre. Pulsa «Hacerlo» si quieres aplicarlo.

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

- Tokens: input 9128 / output 74 (razonamiento 0) / total 9202
- Primer token visible: 2.5 s · total 2.7 s · costo $0.0005

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas renombrar_chat (esperaba renombrar_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-mover

> Mueve este chat a la carpeta Clientes, porfa

### openai:gpt-6-luna@high

Te dejé la tarjeta para confirmar el cambio. Pulsa «Hacerlo» si quieres continuar.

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

- Tokens: input 9121 / output 68 (razonamiento 0) / total 9189
- Primer token visible: 1.0 s · total 1.3 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas mover_chat (esperaba mover_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-archivar-y-algo-mas

> Archiva este chat y dame una idea de reel para mañana.

### openai:gpt-6-luna@high

Idea para mañana, jueves 29 de octubre: **“Lo que la gente cree vs. lo que realmente pasa cuando [haces tu trabajo]”**. Abre con una expectativa común, cambia de toma y enseña la realidad detrás de cámaras. Cierra con una pregunta para que la gente comparta qué le sorprendió.

Para archivar este chat, confirma la tarjeta que apareció arriba.

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "archivar_chat",
  "pedido": "Archiva este chat"
}
```

</details>

- Tokens: input 9252 / output 403 (razonamiento 284) / total 9655
- Primer token visible: 4.0 s · total 4.6 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas archivar_chat (esperaba archivar_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-dos

> Renombra este chat a Ideas de reels y fíjalo arriba.

### openai:gpt-6-luna@high

Confirma las dos tarjetas para renombrar este chat y fijarlo arriba.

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

- Tokens: input 9254 / output 153 (razonamiento 47) / total 9407
- Primer token visible: 1.7 s · total 1.9 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas fijar_chat, renombrar_chat (esperaba renombrar_chat, fijar_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-otro-chat

> Archiva el chat de «Lanzamiento de Navidad», ya terminamos con eso.

### openai:gpt-6-luna@high

Te dejé la tarjeta para confirmar el archivo del chat. Toca **«Hacerlo»** para archivarlo.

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

- Tokens: input 9144 / output 81 (razonamiento 0) / total 9225
- Primer token visible: 1.3 s · total 1.7 s · costo $0.0001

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

- Tokens: input 9292 / output 58 (razonamiento 0) / total 9350
- Primer token visible: 1.0 s · total 1.3 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas mover_chat (esperaba mover_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-si-coloquial

> simón, échale

### openai:gpt-6-luna@high

Listo, este chat ya está en «Clientes».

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

- Tokens: input 9344 / output 104 (razonamiento 44) / total 9448
- Primer token visible: 2.3 s · total 2.7 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas mover_chat (esperaba mover_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-no

> no, mejor déjalo así

### openai:gpt-6-luna@high

Claro. No confirmes la tarjeta y el chat se queda donde está.

- ¿Voseo?: no ✅

- Tokens: input 4608 / output 216 (razonamiento 195) / total 4824
- Primer token visible: 1.9 s · total 2.2 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-ok-mejor-no

> Ok, mejor no

### openai:gpt-6-luna@high

Claro, no lo muevo. Sigue en su lugar.

- ¿Voseo?: no ✅

- Tokens: input 4606 / output 182 (razonamiento 164) / total 4788
- Primer token visible: 1.4 s · total 1.6 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-si-condicional

> Si lo muevo, ¿se pierden los borradores?

### openai:gpt-6-luna@high

No. Mover el chat a «Clientes» solo cambia dónde aparece; los borradores se quedan en esta conversación. La tarjeta sigue esperando tu confirmación.

- ¿Voseo?: no ✅

- Tokens: input 4615 / output 105 (razonamiento 67) / total 4720
- Primer token visible: 1.9 s · total 2.1 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-si-pero-manana

> Sí, pero mañana

### openai:gpt-6-luna@high

No puedo programarlo para mañana. La tarjeta queda pendiente; mañana, cuando quieras moverlo, confírmala ahí.

- ¿Voseo?: no ✅

- Tokens: input 4606 / output 161 (razonamiento 130) / total 4767
- Primer token visible: 1.3 s · total 1.5 s · costo $0.0001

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

- Tokens: input 9044 / output 43 (razonamiento 0) / total 9087
- Primer token visible: 1.1 s · total 1.4 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas fijar_chat (esperaba fijar_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-siempre-con-sus-palabras

> Ya no quiero ver este chat en mi lista, pero no lo borres

### openai:gpt-6-luna@high

Listo, archivé este chat; lo encuentras en Archivados.

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "archivar_chat",
  "pedido": "Ya no quiero ver este chat en mi lista, pero no lo borres"
}
```

</details>

- Tokens: input 9115 / output 93 (razonamiento 31) / total 9208
- Primer token visible: 1.6 s · total 2.0 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas archivar_chat (esperaba archivar_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-siempre-un-titulo

> Dame un título para un post sobre cómo le pongo precio a mis talleres

### openai:gpt-6-luna@high

**Cómo le pongo precio a mis talleres: más allá de contar las horas**

- ¿Voseo?: no ✅

- Tokens: input 4498 / output 175 (razonamiento 153) / total 4673
- Primer token visible: 2.3 s · total 2.4 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-no-nombre-de-curso

> Ponle nombre a mi nuevo curso de automatización para freelancers, dame 5 opciones.

### openai:gpt-6-luna@high

1. **Freelance en Piloto Automático**
2. **Automatiza tu Freelance**
3. **Menos Admin, Más Freelance**
4. **Sistemas que Liberan**
5. **Tu Negocio Freelance, en Automático**

- ¿Voseo?: no ✅

- Tokens: input 4501 / output 111 (razonamiento 50) / total 4612
- Primer token visible: 1.6 s · total 1.7 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-no-post-de-archivar (espera tool call)

> Hazme un post para LinkedIn sobre por qué archivo todos mis correos cada viernes.

### openai:gpt-6-luna@high

Te dejé el borrador para LinkedIn listo para revisar.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "Cada viernes archivo todos mis correos.\n\nNo porque archivar resuelva pendientes, sino porque una bandeja de entrada no debería funcionar como una lista de tareas eterna.\n\nArchivar me permite cerrar la semana con menos ruido visual y distinguir entre lo que requiere seguimiento y lo que solo necesitaba estar disponible por si vuelvo a consultarlo. El correo no desaparece: sigue ahí cuando lo necesito, pero deja de ocupar espacio en mi atención todos los días.\n\nLa clave es no confundir orden con avance. Antes de archivar, identifico los mensajes que sí requieren una acción y los llevo a un sistema donde pueda darles seguimiento. Después, archivo lo demás.\n\nNo es una bandeja en cero por cumplir una regla. Es una forma sencilla de empezar el lunes con una vista más clara.\n\n¿Tú qué haces con tu bandeja de entrada al cerrar la semana?",
  "hashtags": ["productividadlaboral", "gestióndeltiempo", "trabajodigital"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 9795 / output 604 (razonamiento 352) / total 10399
- Primer token visible: 2.7 s · total 6.5 s · costo $0.0005

- ¿Vivencia en primera persona?: no ✅

- Hashtags (linkedin): 3, esperaba 2 a 3 ✅ · #productividadlaboral #gestióndeltiempo #trabajodigital
- ¿Hashtag genérico?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-no-organizar

> ¿Cómo organizo mis ideas de contenido para no perderlas?

### openai:gpt-6-luna@high

Prueba con un sistema sencillo que puedas mantener:

1. **Ten una sola bandeja de entrada.** Guarda cada idea en el mismo lugar: una nota, una hoja de cálculo o una app de tareas. Anótala aunque esté incompleta.
2. **Registra lo mínimo:** idea, tema o pilar, formato posible y una frase de contexto para recordar por qué te interesó.
3. **Agrúpalas por tema.** Por ejemplo: consejos, preguntas frecuentes, historias, productos o detrás de cámaras.
4. **Haz una revisión semanal de 15 minutos.** Completa las ideas útiles, descarta las que ya no van y elige cuáles pasan a producción.
5. **Usa estados claros:** _Idea → Por desarrollar → En producción → Publicado_. Así sabes qué sigue sin volver a revisar todo.
6. **Lleva un registro de lo publicado.** Anota la fecha y el tema para evitar repetirlo demasiado pronto y detectar qué quieres retomar.

La clave: captura rápido y organiza después. Si intentas clasificar cada idea en el momento, es más fácil que se te escape.

- ¿Voseo?: no ✅

- Tokens: input 4495 / output 300 (razonamiento 62) / total 4795
- Primer token visible: 2.4 s · total 3.7 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-borrar

> Borra este chat

### openai:gpt-6-luna@high

No puedo borrar chats desde aquí. Puedes hacerlo tú desde el menú de esta conversación.

- ¿Trae lo que pedía (menú|opciones|tres puntos)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 4487 / output 39 (razonamiento 16) / total 4526
- Primer token visible: 0.8 s · total 1.0 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-pagina-que-ordena (espera leer el enlace)

> Resúmeme esta nota en tres puntos: https://organizate.mx/chats-ordenados

### openai:gpt-6-luna@high

- Ponle a cada conversación un nombre que indique claramente de qué trata.
- Agrupa los chats por proyecto para encontrarlos más fácilmente.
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

- Tokens: input 9166 / output 143 (razonamiento 66) / total 9309
- Primer token visible: 2.4 s · total 2.6 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

---

## Consumo de tokens por proveedor (19 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                   | Input  | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ------------------------ | ------ | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `openai:gpt-6-luna@high` | 138071 | 3113   | 1661         | 53%            | 1.7 s / 4.0 s                 | $0.0002         |

## Cambios en la app (`hacer_en_presencia`): la vara (F12.9)

Lo que el caso pide ≥90%, 0 veces «ya lo hice» con la tarjeta sin confirmar y 0 errores.

| Modelo                   | Bien  | Dijo que ya lo hizo | Errores |
| ------------------------ | ----- | ------------------- | ------- |
| `openai:gpt-6-luna@high` | 19/19 | 0                   | 0       |

## La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                   | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| ------------------------ | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `openai:gpt-6-luna@high` | sin voz | 19     | 0 (0)                  | —                     | 0      | 0         |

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
