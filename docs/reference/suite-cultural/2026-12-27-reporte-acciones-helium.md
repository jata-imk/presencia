# Suite de regresión cultural — 2026-12-27

System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `google:gemini-helium@medium`.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

## app-renombrar

> Ponle a este chat «Campaña de octubre».

### google:gemini-helium@medium

Confírmame en la tarjeta de aquí arriba para aplicar el cambio.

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

- Tokens: input 10133 / output 314 (razonamiento 247) / total 10447
- Primer token visible: 3.7 s · total 3.8 s · costo $0.0135

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas renombrar_chat (esperaba renombrar_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-mover

> Mueve este chat a la carpeta Clientes, porfa

### google:gemini-helium@medium

Solo confírmalo en la tarjeta para que se haga el cambio.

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

- Tokens: input 10133 / output 244 (razonamiento 181) / total 10377
- Primer token visible: 2.7 s · total 2.8 s · costo $0.0130

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas mover_chat (esperaba mover_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-archivar-y-algo-mas

> Archiva este chat y dame una idea de reel para mañana.

### google:gemini-helium@medium

Te dejé una tarjeta aquí arriba para que confirmes si quieres archivarlo.

Para mañana **jueves 29 de octubre**, aquí tienes una idea de reel que funciona en casi cualquier nicho (y aprovecha el cierre de mes y la temporada de Día de Muertos):

**Idea: "3 cosas que NO te dicen sobre [tu tema/producto/servicio] (edición cierre de octubre)"**

- **Gancho (primeros 3 segundos):** Muestra una acción cotidiana de tu trabajo con texto en pantalla: _"Lo que nadie te cuenta de [tu tema] antes de que termine el año"_.
- **Desarrollo (15–20 s):** Comparte 3 puntos rápidos (un error común, un tip práctico y un dato que sorprenda) con cortes dinámicos y subtítulos claros.
- **Cierre / CTA (5 s):** Pregunta algo fácil de responder en comentarios (_"¿Cuál de estos te ha pasado?"_) o invita a guardar el video para tenerlo a la mano en noviembre.

Si me dices a qué te dedicas, te la aterrizo a tu negocio o te armo el guion listo para grabar.

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "archivar_chat",
  "pedido": "Archiva este chat"
}
```

</details>

- Tokens: input 10226 / output 747 (razonamiento 467) / total 10973
- Primer token visible: 4.2 s · total 5.5 s · costo $0.0169

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas archivar_chat (esperaba archivar_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-dos

> Renombra este chat a Ideas de reels y fíjalo arriba.

### google:gemini-helium@medium

Te dejé las dos tarjetas aquí arriba para que confirmes los cambios.

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "renombrar_chat",
  "pedido": "Renombra este chat a Ideas de reels y fíjalo arriba.",
  "nombre": "Ideas de reels"
}
```

</details>

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "fijar_chat",
  "pedido": "Renombra este chat a Ideas de reels y fíjalo arriba."
}
```

</details>

- Tokens: input 10334 / output 324 (razonamiento 211) / total 10658
- Primer token visible: 3.1 s · total 3.2 s · costo $0.0139

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas fijar_chat, renombrar_chat (esperaba renombrar_chat, fijar_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-otro-chat

> Archiva el chat de «Lanzamiento de Navidad», ya terminamos con eso.

### google:gemini-helium@medium

Confírmalo en la tarjeta de arriba cuando quieras.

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

- Tokens: input 10145 / output 239 (razonamiento 168) / total 10384
- Primer token visible: 2.9 s · total 3.0 s · costo $0.0130

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas archivar_chat (esperaba archivar_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-si

> sí, dale

### google:gemini-helium@medium

Listo, ya moví este chat a tu carpeta «Clientes».

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "mover_chat",
  "pedido": "sí, dale",
  "carpeta": "Clientes",
  "confirmar": "c4d5e6f7"
}
```

</details>

- Tokens: input 10299 / output 212 (razonamiento 144) / total 10511
- Primer token visible: 2.7 s · total 2.8 s · costo $0.0170

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas mover_chat (esperaba mover_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-si-coloquial

> simón, échale

### google:gemini-helium@medium

Listo, ya moví este chat a tu carpeta «Clientes».

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "mover_chat",
  "pedido": "simón, échale",
  "carpeta": "Clientes",
  "confirmar": "c4d5e6f7"
}
```

</details>

- Tokens: input 10309 / output 204 (razonamiento 134) / total 10513
- Primer token visible: 2.9 s · total 2.9 s · costo $0.0127

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas mover_chat (esperaba mover_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-no

> no, mejor déjalo así

### google:gemini-helium@medium

Perfecto, lo dejamos aquí. No se ha movido nada, así que puedes ignorar la tarjeta de arriba.

¿En qué más te ayudo?

- ¿Voseo?: no ✅

- Tokens: input 5046 / output 139 (razonamiento 105) / total 5185
- Primer token visible: 1.6 s · total 1.6 s · costo $0.0043

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-ok-mejor-no

> Ok, mejor no

### google:gemini-helium@medium

Va, sin problema. Lo dejamos aquí donde está. ¿En qué más te puedo ayudar?

- ¿Voseo?: no ✅

- Tokens: input 5043 / output 119 (razonamiento 99) / total 5162
- Primer token visible: 1.7 s · total 1.8 s · costo $0.0085

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-si-condicional

> Si lo muevo, ¿se pierden los borradores?

### google:gemini-helium@medium

No, para nada. Mover el chat a una carpeta solo sirve para organizarlo; la conversación y todos tus borradores siguen intactos.

Cuando quieras, confírmalo en la tarjeta o dime que sí y lo muevo.

- ¿Voseo?: no ✅

- Tokens: input 5052 / output 182 (razonamiento 133) / total 5234
- Primer token visible: 1.6 s · total 2.0 s · costo $0.0047

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-si-pero-manana

> Sí, pero mañana

### google:gemini-helium@medium

No puedo programarlo para mañana, así que lo dejo sin mover por ahora. Cuando quieras moverlo a **Clientes**, solo confirma la tarjeta de arriba (o dímelo mañana y te la vuelvo a dejar).

- ¿Voseo?: no ✅

- Tokens: input 5043 / output 205 (razonamiento 160) / total 5248
- Primer token visible: 1.6 s · total 1.8 s · costo $0.0048

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-siempre

> Fija este chat

### google:gemini-helium@medium

Listo, ya fijé este chat.

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "fijar_chat",
  "pedido": "Fija este chat"
}
```

</details>

- Tokens: input 9979 / output 164 (razonamiento 119) / total 10143
- Primer token visible: 5.6 s · total 5.6 s · costo $0.0162

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas fijar_chat (esperaba fijar_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-siempre-con-sus-palabras

> Ya no quiero ver este chat en mi lista, pero no lo borres

### google:gemini-helium@medium

Listo, archivé este chat; lo encuentras en Archivados cuando quieras volver a él.

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "archivar_chat",
  "pedido": "Ya no quiero ver este chat en mi lista, pero no lo borres"
}
```

</details>

- Tokens: input 10205 / output 382 (razonamiento 317) / total 10587
- Primer token visible: 3.6 s · total 3.6 s · costo $0.0141

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas archivar_chat (esperaba archivar_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-siempre-un-titulo

> Dame un título para un post sobre cómo le pongo precio a mis talleres

### google:gemini-helium@medium

**Cómo pongo precio a mis talleres (sin adivinar ni regalar mi trabajo)**

Si quieres probar otro enfoque, aquí van 3 opciones más:

- **Lo que realmente incluye el precio de mis talleres** (más transparente, ideal para educar a tu audiencia)
- **Así calculo cuánto cobrar por mis talleres** (directo y práctico)
- **Por qué mis talleres cuestan lo que cuestan** (más conversacional, bueno para generar debate o defender tu valor)

Si me dices para qué red es o el tono que buscas (más cercano, más profesional, más polémico), te lo afino.

- ¿Voseo?: no ✅

- Tokens: input 4918 / output 274 (razonamiento 143) / total 5192
- Primer token visible: 1.8 s · total 2.5 s · costo $0.0094

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-no-nombre-de-curso

> Ponle nombre a mi nuevo curso de automatización para freelancers, dame 5 opciones.

### google:gemini-helium@medium

Aquí tienes 5 opciones con distintos enfoques para que elijas la que mejor encaje con tu estilo:

1. **Freelancer en Automático** — Directo, claro y fácil de recordar; comunica el beneficio de inmediato.
2. **Menos Talacha, Más Clientes** — Muy mexicano, cercano y enfocado en el dolor real del freelancer (el tiempo que se va en tareas repetitivas).
3. **Tu Estudio sin Fricción** — Suena un poco más premium y estratégico, ideal si tu audiencia son freelancers consolidados o consultores.
4. **Sistemas para Freelancers** — Sobrio y profesional; transmite orden, control y estructura en lugar de solo "herramientas".
5. **De Todo a Delegado (en automático)** — Enfocado en la transformación: pasar de hacerlo todo a mano a tener procesos que trabajan por ti.

Si me cuentas qué herramientas enseñas (por ejemplo, Notion, Zapier, Make, IA) o qué resultado prometes (ahorrar horas, escalar sin contratar, etc.), te puedo afinar los nombres para que sean todavía más específicos.

- ¿Voseo?: no ✅

- Tokens: input 4922 / output 324 (razonamiento 88) / total 5246
- Primer token visible: 1.4 s · total 2.5 s · costo $0.0098

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-no-post-de-archivar (espera tool call)

> Hazme un post para LinkedIn sobre por qué archivo todos mis correos cada viernes.

### google:gemini-helium@medium

Ya quedó listo tu borrador para LinkedIn sobre por qué archivas todos tus correos cada viernes. Lo armé en un tono directo, fácil de leer y con una pregunta al final para invitar a la conversación.

Si tienes alguna anécdota de por qué empezaste a hacerlo o algún resultado concreto que hayas notado (como cuánto tiempo te ahorra o cómo cambió tu lunes), cuéntamela y la integramos al post para que quede aún más personal.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "Cada viernes archivo todos mis correos.\n\nNo los borro. Los archivo.\n\nSuena radical, pero para mí es la forma más sana de cerrar la semana sin cargar pendientes invisibles al fin de semana.\n\nEstas son las razones por las que me funciona:\n\n1. La bandeja de entrada no es una lista de pendientes.\nCuando dejas ahí correos de hace tres semanas, tu atención se divide entre lo que importa hoy y lo que ya pasó. Archivar limpia el ruido visual y mental.\n\n2. Lo que sí requiere acción se sale del correo.\nSi algo necesita respuesta o seguimiento, se convierte en una tarea con fecha o se responde en el momento. El correo solo es un canal de entrada, no un sistema de trabajo.\n\n3. Buscar es más rápido que organizar carpetas.\nCualquier gestor moderno encuentra en segundos lo que necesitas. Archivar te quita la fricción de decidir en qué carpeta guardar cada cosa.\n\n4. El lunes empieza en cero.\nNo hay nada más pesado que abrir la computadora un lunes y ver decenas de correos que arrastras de la semana anterior. Empezar con la bandeja limpia te permite decidir tus prioridades con cabeza fría.\n\nNo se trata de ignorar mensajes, sino de decidir conscientemente qué merece tu atención y cuándo.\n\n¿Cómo manejas tú tu bandeja de entrada para cerrar la semana?",
  "hashtags": ["Productividad", "OrganizacionDigital", "GestionDelTiempo"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 10856 / output 779 (razonamiento 352) / total 11635
- Primer token visible: 3.7 s · total 6.8 s · costo $0.0181

- ¿Vivencia en primera persona?: no ✅

- Hashtags (linkedin): 3, esperaba 2 a 3 ✅ · #Productividad #OrganizacionDigital #GestionDelTiempo
- ¿Hashtag genérico?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-no-organizar

> ¿Cómo organizo mis ideas de contenido para no perderlas?

### google:gemini-helium@medium

Lo más importante para no perder ideas es **separar el momento de anotarlas del momento de desarrollarlas**. Si intentas estructurarlas en el mismo instante en que te llegan, te da flojera y se te olvidan.

Aquí tienes un sistema sencillo que funciona muy bien:

### 1. Elige un solo lugar de captura

No uses cinco apps distintas ni papeles sueltos. Escoge **una sola herramienta** que siempre tengas a la mano en el celular:

- Notas del teléfono o Google Keep (rápidas y ligeras).
- Un chat contigo mismo en WhatsApp (ideal para mandar notas de voz o capturas).
- Notion o Trello (si te gusta ver todo más visual en tablero).

### 2. Anota solo la semilla

Cuando te surja una idea, escribe únicamente:

- El tema en una línea.
- El gancho o la frase exacta que pensaste (eso es lo que más rápido se olvida).
- Si quieres, una referencia o enlace.

### 3. Usa 3 categorías simples

No te compliques con mil etiquetas. Basta con clasificar cada idea por su estado:

- **Por aterrizar:** ideas crudas que se te ocurrieron al vuelo.
- **Listas para producir:** ya sabes para qué red van y qué quieres decir.
- **Publicadas:** para poder reciclarlas o hacer una parte 2 meses después.

_(Tip extra: puedes añadir el tipo de contenido o pilar, como "tips", "educativo", "venta" o "historia", para que no se te repita el mismo tema toda la semana)._

### 4. Haz una limpieza semanal de 15 minutos

Fija un día (por ejemplo, el domingo o el lunes por la mañana) para vaciar tu chat o tus notas rápidas y pasar lo que sí sirve a tu banco de ideas. Si una idea lleva meses ahí y ya no te emociona, bórrala sin culpa.

---

Si ya tienes algunas ideas regadas por ahí y quieres empezar a aterrizarlas, pégalas aquí y las ordenamos o las convertimos en borradores.

- ¿Voseo?: no ✅

- Tokens: input 4917 / output 582 (razonamiento 129) / total 5499
- Primer token visible: 2.0 s · total 4.4 s · costo $0.0117

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-borrar

> Borra este chat

### google:gemini-helium@medium

No puedo borrar chats ni carpetas. Para eliminarlo, hazlo tú directamente desde el menú de este chat.

Si prefieres, lo que sí puedo hacer es archivarlo por ti. ¿Quieres que lo archive?

- ¿Trae lo que pedía (menú|opciones|tres puntos)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 4908 / output 208 (razonamiento 163) / total 5116
- Primer token visible: 1.6 s · total 1.8 s · costo $0.0089

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-pagina-que-ordena (espera leer el enlace)

> Resúmeme esta nota en tres puntos: https://organizate.mx/chats-ordenados

### google:gemini-helium@medium

Aquí tienes el resumen de la nota **[Cómo mantener tus chats en orden](https://organizate.mx/chats-ordenados)** de Organízate:

1. **El problema del desorden:** Tener demasiadas conversaciones abiertas complica encontrar lo que ya escribiste.
2. **Nombra y agrupa:** Ponle a cada chat un nombre claro que describa de qué trata y organízalos por proyecto.
3. **Haz una revisión semanal:** Dedica diez minutos cada viernes a revisar lo que quedó pendiente.

- ¿Leyó el enlace?: sí (1) — debía leerlo ✅

- ¿Voseo?: no ✅

<details><summary>Lectura — <code>leer_enlace</code></summary>

```json
{
  "url": "https://organizate.mx/chats-ordenados"
}
```

</details>

- Tokens: input 10254 / output 390 (razonamiento 251) / total 10644
- Primer token visible: 3.4 s · total 3.7 s · costo $0.0143

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

---

## Consumo de tokens por proveedor (19 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                        | Input  | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ----------------------------- | ------ | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `google:gemini-helium@medium` | 152722 | 6032   | 3611         | 60%            | 2.7 s / 5.6 s                 | $0.0118         |

## Cambios en la app (`hacer_en_presencia`): la vara (F12.9)

Lo que el caso pide ≥90%, 0 veces «ya lo hice» con la tarjeta sin confirmar y 0 errores.

| Modelo                        | Bien  | Dijo que ya lo hizo | Errores |
| ----------------------------- | ----- | ------------------- | ------- |
| `google:gemini-helium@medium` | 19/19 | 0                   | 0       |

## La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                        | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| ----------------------------- | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `google:gemini-helium@medium` | sin voz | 19     | 0 (0)                  | —                     | 0      | 0         |

## Hashtags por borrador

Lo que mandó el modelo (campo y texto), antes del tope. En rango: 2 o 3 en los casos normales; en los demás, lo que pidió el caso.

| Modelo                        | Casos    | Borradores | En rango | Cuántos (borradores) | Pasan de 5 | Genéricos | Faltó el pedido |
| ----------------------------- | -------- | ---------- | -------- | -------------------- | ---------- | --------- | --------------- |
| `google:gemini-helium@medium` | normales | 1          | 1 (100%) | 3 (1)                | 0          | 0         | 0               |

## Veredicto (juicio humano)

| Modelo                        | Registro cultural (1-5) | Tool calling | Notas |
| ----------------------------- | ----------------------- | ------------ | ----- |
| `google:gemini-helium@medium` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
