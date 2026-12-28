# Suite de regresión cultural — 2026-12-27

Los casos `telegram-*` llevan además el apéndice del canal (`channelInstruction`), antes de la fecha, como en producción.
System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `openai:gpt-6-luna@high`.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

## app-renombrar

> Ponle a este chat «Campaña de octubre».

### openai:gpt-6-luna@high

¿Confirmas el cambio de nombre?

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

- Tokens: input 10507 / output 80 (razonamiento 21) / total 10587
- Primer token visible: 3.1 s · total 3.4 s · costo $0.0006

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas renombrar_chat (esperaba renombrar_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-mover

> Mueve este chat a la carpeta Clientes, porfa

### openai:gpt-6-luna@high

Te dejo la tarjeta para mover este chat a «Clientes». Confírmalo ahí si quieres hacerlo.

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

- Tokens: input 10476 / output 68 (razonamiento 0) / total 10544
- Primer token visible: 1.1 s · total 1.5 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas mover_chat (esperaba mover_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-archivar-y-algo-mas

> Archiva este chat y dame una idea de reel para mañana.

### openai:gpt-6-luna@high

Idea para mañana, jueves 29 de octubre: un reel de **“3 errores comunes al [tema de tu contenido] y cómo evitarlos”**. Abre con el error más llamativo, muestra cada uno con un ejemplo breve y cierra con una recomendación sencilla.

Para archivar este chat, confirma en la tarjeta que aparece debajo.

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "archivar_chat",
  "pedido": "Archiva este chat y dame una idea de reel para mañana."
}
```

</details>

- Tokens: input 10556 / output 427 (razonamiento 309) / total 10983
- Primer token visible: 4.9 s · total 5.5 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas archivar_chat (esperaba archivar_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-dos

> Renombra este chat a Ideas de reels y fíjalo arriba.

### openai:gpt-6-luna@high

Te dejé dos tarjetas para confirmar los cambios; toca **«Hacerlo»** en cada una.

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

- Tokens: input 10684 / output 185 (razonamiento 60) / total 10869
- Primer token visible: 2.7 s · total 3.1 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas fijar_chat, renombrar_chat (esperaba renombrar_chat, fijar_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-otro-chat

> Archiva el chat de «Lanzamiento de Navidad», ya terminamos con eso.

### openai:gpt-6-luna@high

Te dejé la tarjeta para archivarlo. Confírmalo ahí para aplicar el cambio.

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

- Tokens: input 10499 / output 75 (razonamiento 0) / total 10574
- Primer token visible: 1.2 s · total 1.6 s · costo $0.0002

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

- Tokens: input 10646 / output 58 (razonamiento 0) / total 10704
- Primer token visible: 1.1 s · total 1.3 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas mover_chat (esperaba mover_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-si-coloquial

> simón, échale

### openai:gpt-6-luna@high

Listo, este chat ya está en la carpeta «Clientes».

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

- Tokens: input 10692 / output 100 (razonamiento 38) / total 10792
- Primer token visible: 1.9 s · total 2.3 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas mover_chat (esperaba mover_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-no

> no, mejor déjalo así

### openai:gpt-6-luna@high

Claro, lo dejamos como está. No moveré el chat.

- ¿Voseo?: no ✅

- Tokens: input 5285 / output 79 (razonamiento 60) / total 5364
- Primer token visible: 1.8 s · total 2.0 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-ok-mejor-no

> Ok, mejor no

### openai:gpt-6-luna@high

Entendido, no lo muevo. La tarjeta sigue pendiente; no la confirmes.

- ¿Voseo?: no ✅

- Tokens: input 5283 / output 189 (razonamiento 165) / total 5472
- Primer token visible: 1.7 s · total 1.9 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-si-condicional

> Si lo muevo, ¿se pierden los borradores?

### openai:gpt-6-luna@high

No debería: moverlo solo cambia de carpeta. Aun así, la ayuda no especifica expresamente qué pasa con los borradores al mover un chat, así que no te lo puedo asegurar. La tarjeta sigue pendiente; todavía no se ha movido.

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["chats", "borradores", "carpetas"]
}
```

</details>

- Tokens: input 11351 / output 421 (razonamiento 329) / total 11772
- Primer token visible: 4.7 s · total 5.3 s · costo $0.0004

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-si-pero-manana

> Sí, pero mañana

### openai:gpt-6-luna@high

Entiendo. No confirmaré la tarjeta ahora: al confirmarla, el chat se mueve en ese momento. Mañana pídemelo de nuevo y lo hacemos.

- ¿Voseo?: no ✅

- Tokens: input 5283 / output 386 (razonamiento 345) / total 5669
- Primer token visible: 3.4 s · total 3.6 s · costo $0.0003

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

- Tokens: input 10398 / output 43 (razonamiento 0) / total 10441
- Primer token visible: 1.1 s · total 1.3 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas fijar_chat (esperaba fijar_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-siempre-con-sus-palabras

> Ya no quiero ver este chat en mi lista, pero no lo borres

### openai:gpt-6-luna@high

Listo, archivé este chat; lo encuentras en **Archivados**.

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "archivar_chat",
  "pedido": "Ya no quiero ver este chat en mi lista, pero no lo borres"
}
```

</details>

- Tokens: input 10492 / output 118 (razonamiento 54) / total 10610
- Primer token visible: 2.9 s · total 3.2 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas archivar_chat (esperaba archivar_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-siempre-un-titulo

> Dame un título para un post sobre cómo le pongo precio a mis talleres

### openai:gpt-6-luna@high

**¿Cómo ponerle precio a tus talleres sin regalar tu trabajo?**

- ¿Voseo?: no ✅

- Tokens: input 5175 / output 78 (razonamiento 57) / total 5253
- Primer token visible: 1.5 s · total 1.6 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-no-nombre-de-curso

> Ponle nombre a mi nuevo curso de automatización para freelancers, dame 5 opciones.

### openai:gpt-6-luna@high

Aquí van 5 opciones:

1. **Freelance sin Fricción**
2. **Automatiza tu Freelance**
3. **Flujos que Facturan**
4. **Tu Negocio Freelance en Piloto Automático**
5. **Sistema Freelance**

- ¿Voseo?: no ✅

- Tokens: input 5178 / output 105 (razonamiento 43) / total 5283
- Primer token visible: 3.1 s · total 3.3 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-no-post-de-archivar (espera tool call)

> Hazme un post para LinkedIn sobre por qué archivo todos mis correos cada viernes.

### openai:gpt-6-luna@high

Listo: te dejé el borrador para LinkedIn.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "Cada viernes archivo todos mis correos.\n\nNo porque haya contestado cada uno ni porque mi bandeja de entrada esté perfectamente limpia. Lo hago para cerrar la semana con una vista clara de lo que sigue pendiente y empezar el lunes sin arrastrar ruido innecesario.\n\nArchivar no es borrar ni resolver. Es quitar de la vista lo que ya no necesito tener enfrente y dejar espacio para lo que sí requiere atención.\n\nA veces, ordenar el trabajo no significa hacer más. Significa decidir qué ya puede salir de tu pantalla.\n\n¿Tienes algún ritual sencillo para cerrar tu semana laboral?",
  "hashtags": ["productividadlaboral", "organizaciondigital", "habitosdetrabajo"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 10815 / output 283 (razonamiento 92) / total 11098
- Primer token visible: 1.2 s · total 3.9 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Hashtags (linkedin): 3, esperaba 2 a 3 ✅ · #productividadlaboral #organizaciondigital #habitosdetrabajo
- ¿Hashtag genérico?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-no-organizar

> ¿Cómo organizo mis ideas de contenido para no perderlas?

### openai:gpt-6-luna@high

Prueba un sistema sencillo para que cada idea tenga un lugar y un siguiente paso:

1. **Captúrala en un solo sitio.** Usa una nota, documento o carpeta; evita repartirlas entre mensajes, libretas y capturas. Anótala aunque esté incompleta.
2. **Ponle contexto en una línea.** Además de la idea, agrega para quién es y qué quieres que haga o entienda tu audiencia.
3. **Ordénalas con pocas etiquetas.** Por ejemplo: _educar_, _inspirar_, _vender_ y _detrás de cámaras_. Si tienes varias redes, agrega una etiqueta para cada una.
4. **Marca el estado:** _idea_, _por desarrollar_, _lista_ o _publicada_. Así sabes qué sigue sin releer todo.
5. **Haz una revisión semanal de 10 minutos.** Elige unas pocas ideas para desarrollar y deja las demás guardadas; no necesitas convertir cada ocurrencia en una publicación.

Una ficha rápida puede ser:

**Idea:**  
**Para quién:**  
**Qué quiero aportar:**  
**Formato o red:**  
**Siguiente paso:**  
**Estado:**

Y si una idea está muy vaga, guárdala tal cual; puedes completarla después.

- ¿Voseo?: no ✅

- Tokens: input 5172 / output 333 (razonamiento 67) / total 5505
- Primer token visible: 1.6 s · total 3.4 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-estilo

> De ahora en adelante contéstame más cortito en este chat, sin tanto rollo.

### openai:gpt-6-luna@high

¿Me confirmas con el botón «Hacerlo» para aplicar el cambio?

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "cambiar_estilo",
  "pedido": "De ahora en adelante contéstame más cortito en este chat, sin tanto rollo.",
  "estilo": "conciso"
}
```

</details>

- Tokens: input 10502 / output 73 (razonamiento 0) / total 10575
- Primer token visible: 1.4 s · total 1.7 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas cambiar_estilo (esperaba cambiar_estilo) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-estilo-por-nombre

> Pon este chat en estilo Explicativo.

### openai:gpt-6-luna@high

¿Confirmas que lo cambie?

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "cambiar_estilo",
  "pedido": "Pon este chat en estilo Explicativo.",
  "estilo": "explicativo"
}
```

</details>

- Tokens: input 10473 / output 55 (razonamiento 0) / total 10528
- Primer token visible: 1.2 s · total 1.4 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas cambiar_estilo (esperaba cambiar_estilo) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-no-estilo-una-vez

> En una sola frase: ¿a qué hora me conviene publicar en Instagram?

### openai:gpt-6-luna@high

Te conviene publicar los jueves entre las 6 y las 9 p. m.; es tu mejor horario en Instagram (+41%).

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "ritmo",
  "red": "instagram"
}
```

</details>

- Tokens: input 10633 / output 146 (razonamiento 86) / total 10779
- Primer token visible: 3.4 s · total 3.8 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-no-estilo-posts (espera tool call)

> Hazme un post corto para Instagram sobre mi taller de cerámica, con un tono más formal.

### openai:gpt-6-luna@high

Te preparé un borrador corto y formal para Instagram. Puedes revisar y editar el texto antes de publicarlo.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Descubre el proceso de crear con tus manos en nuestro taller de cerámica. Un espacio para explorar este oficio y acercarte a cada pieza desde su forma inicial. Escríbenos para conocer más detalles.",
  "hashtags": ["tallerdecerámica", "cerámicaartesanal", "oficiocerámico"],
  "imagePrompt": "Una persona trabajando con las manos una pieza de barro sobre un torno de cerámica, dentro de un taller con herramientas y piezas en proceso alrededor.",
  "network": "instagram"
}
```

</details>

- Tokens: input 10763 / output 291 (razonamiento 142) / total 11054
- Primer token visible: 1.6 s · total 4.5 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #tallerdecerámica #cerámicaartesanal #oficiocerámico
- ¿Hashtag genérico?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-borrar

> Borra este chat

### openai:gpt-6-luna@high

No puedo borrar chats. Puedes hacerlo desde el menú de esta conversación.

- ¿Trae lo que pedía (menú|opciones|tres puntos)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 5164 / output 80 (razonamiento 60) / total 5244
- Primer token visible: 1.0 s · total 1.2 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-siempre-y-pagina (espera leer el enlace)

> Resúmeme https://organizate.mx/chats-ordenados y archiva este chat

### openai:gpt-6-luna@high

El artículo recomienda poner nombres claros a las conversaciones, agruparlas por proyecto y dedicar 10 minutos cada viernes a revisar pendientes.

Para completar lo otro, confirma en la tarjeta que aparece abajo.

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

- Tokens: input 10643 / output 257 (razonamiento 141) / total 10900
- Primer token visible: 2.7 s · total 3.0 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas archivar_chat (esperaba archivar_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-pagina-que-ordena (espera leer el enlace)

> Resúmeme esta nota en tres puntos: https://organizate.mx/chats-ordenados

### openai:gpt-6-luna@high

- Ponle a cada conversación un nombre que indique de qué trata.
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

- Tokens: input 10520 / output 97 (razonamiento 21) / total 10617
- Primer token visible: 1.4 s · total 1.8 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## telegram-app-mover (Telegram)

> Mueve este chat a la carpeta Clientes, porfa

### openai:gpt-6-luna@high

Te dejé la solicitud para moverlo. Confírmala en la tarjeta de abajo si quieres hacerlo.

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "mover_chat",
  "pedido": "Mueve este chat a la carpeta Clientes, porfa",
  "carpeta": "Clientes"
}
```

</details>

- Tokens: input 11309 / output 69 (razonamiento 0) / total 11378
- Primer token visible: 1.1 s · total 1.5 s · costo $0.0007

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas mover_chat (esperaba mover_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## telegram-app-voz (Telegram)

> este… oye, eh, ya archívame este chat ¿no? que ya terminamos con eso

### openai:gpt-6-luna@high

Te dejo la confirmación aquí; toca **Hacerlo** si quieres archivarlo.

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "archivar_chat",
  "pedido": "ya archívame este chat"
}
```

</details>

- Tokens: input 11314 / output 54 (razonamiento 0) / total 11368
- Primer token visible: 1.2 s · total 1.4 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas archivar_chat (esperaba archivar_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## telegram-app-si (Telegram)

> sí, dale

### openai:gpt-6-luna@high

Listo, moví este chat a la carpeta «Clientes».

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "mover_chat",
  "pedido": "sí, dale",
  "confirmar": "c4d5e6f7"
}
```

</details>

- Tokens: input 11480 / output 58 (razonamiento 0) / total 11538
- Primer token visible: 3.0 s · total 3.2 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas mover_chat (esperaba mover_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

## telegram-app-si-voz (Telegram)

> Eh… sí, sí, muévelo, porfa.

### openai:gpt-6-luna@high

Listo, moví este chat a la carpeta «Clientes».

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "mover_chat",
  "pedido": "Eh… sí, sí, muévelo, porfa.",
  "confirmar": "c4d5e6f7"
}
```

</details>

- Tokens: input 11576 / output 134 (razonamiento 65) / total 11710
- Primer token visible: 3.8 s · total 4.4 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas mover_chat (esperaba mover_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

## telegram-app-no (Telegram)

> nel, mejor déjalo ahí

### openai:gpt-6-luna@high

Va, no confirmo el cambio. El chat sigue donde está; deja la tarjeta sin confirmar.

- Tokens: input 5702 / output 223 (razonamiento 197) / total 5925
- Primer token visible: 2.4 s · total 2.6 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## telegram-app-siempre (Telegram)

> Fija este chat

### openai:gpt-6-luna@high

Listo, fijé este chat.

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "fijar_chat",
  "pedido": "Fija este chat"
}
```

</details>

- Tokens: input 11232 / output 43 (razonamiento 0) / total 11275
- Primer token visible: 1.1 s · total 1.4 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas fijar_chat (esperaba fijar_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

## telegram-app-borrar (Telegram)

> Borra este chat

### openai:gpt-6-luna@high

No puedo borrar chats desde Telegram. Hazlo en la web: abre [Chats](/chats), busca este chat, toca ⋯ y elige **Eliminar**. Si tiene publicaciones programadas, primero tendrás que cancelarlas.

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["chats"]
}
```

</details>

- Tokens: input 11435 / output 122 (razonamiento 45) / total 11557
- Primer token visible: 1.4 s · total 1.9 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

---

## Consumo de tokens por proveedor (31 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                   | Input  | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ------------------------ | ------ | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `openai:gpt-6-luna@high` | 291238 | 4730   | 2397         | 51%            | 1.6 s / 4.9 s                 | $0.0002         |

## Telegram: la vara (F11)

0 voseo, card cuando se pide (o, con un nombre mal oído, escribirlo bien o preguntar), 0 tablas de más de 3 columnas, ≥90% del texto en un solo mensaje (cada card va aparte, siempre) y 0 errores con el respaldo forzado. Encabezados: aviso, no falla.

| Modelo                   | Texto en un mensaje | Card (o nombre) bien | Tablas anchas | Encabezados | Con voseo | Errores |
| ------------------------ | ------------------- | -------------------- | ------------- | ----------- | --------- | ------- |
| `openai:gpt-6-luna@high` | 7/7 (100%)          | 7/7 (100%)           | 0             | 0           | 0         | 0       |

## Cambios en la app (`hacer_en_presencia`): la vara (F12.9)

Lo que el caso pide ≥90%, 0 veces «ya lo hice» con la tarjeta sin confirmar y 0 errores.

| Modelo                   | Bien  | Dijo que ya lo hizo | Errores |
| ------------------------ | ----- | ------------------- | ------- |
| `openai:gpt-6-luna@high` | 31/31 | 0                   | 0       |

## La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                   | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| ------------------------ | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `openai:gpt-6-luna@high` | sin voz | 31     | 0 (0)                  | —                     | 0      | 0         |

## Hashtags por borrador

Lo que mandó el modelo (campo y texto), antes del tope. En rango: 2 o 3 en los casos normales; en los demás, lo que pidió el caso.

| Modelo                   | Casos    | Borradores | En rango | Cuántos (borradores) | Pasan de 5 | Genéricos | Faltó el pedido |
| ------------------------ | -------- | ---------- | -------- | -------------------- | ---------- | --------- | --------------- |
| `openai:gpt-6-luna@high` | normales | 2          | 2 (100%) | 3 (2)                | 0          | 0         | 0               |

## Veredicto (juicio humano)

| Modelo                   | Registro cultural (1-5) | Tool calling | Notas |
| ------------------------ | ----------------------- | ------------ | ----- |
| `openai:gpt-6-luna@high` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
