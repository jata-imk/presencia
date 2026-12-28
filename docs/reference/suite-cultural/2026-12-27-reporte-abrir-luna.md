# Suite de regresión cultural — 2026-12-27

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

- Tokens: input 10767 / output 57 (razonamiento 0) / total 10824
- Primer token visible: 2.4 s · total 2.7 s · costo $0.0006

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas renombrar_chat (esperaba renombrar_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-mover

> Mueve este chat a la carpeta Clientes, porfa

### openai:gpt-6-luna@high

Te dejé la tarjeta para mover este chat. Confírmalo ahí para hacerlo.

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

- Tokens: input 10761 / output 65 (razonamiento 0) / total 10826
- Primer token visible: 1.1 s · total 1.3 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas mover_chat (esperaba mover_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-archivar-y-algo-mas

> Archiva este chat y dame una idea de reel para mañana.

### openai:gpt-6-luna@high

Idea para mañana, jueves 29 de octubre: un reel de **“Mito vs. realidad”** sobre tu tema. Abre con el mito en pantalla, explica en una frase qué pasa en realidad y cierra con un consejo práctico.

El archivo del chat queda pendiente de tu confirmación en la tarjeta.

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "archivar_chat",
  "pedido": "Archiva este chat"
}
```

</details>

- Tokens: input 10837 / output 345 (razonamiento 243) / total 11182
- Primer token visible: 3.4 s · total 4.1 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas archivar_chat (esperaba archivar_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-dos

> Renombra este chat a Ideas de reels y fíjalo arriba.

### openai:gpt-6-luna@high

Te dejé las dos acciones para confirmar en las tarjetas de abajo. ¿Las confirmas?

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "renombrar_chat",
  "pedido": "Renombra este chat a Ideas de reels.",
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

- Tokens: input 10893 / output 108 (razonamiento 0) / total 11001
- Primer token visible: 1.4 s · total 1.7 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas fijar_chat, renombrar_chat (esperaba renombrar_chat, fijar_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-otro-chat

> Archiva el chat de «Lanzamiento de Navidad», ya terminamos con eso.

### openai:gpt-6-luna@high

Dejé la solicitud lista. Confírmala en la tarjeta de abajo para archivar el chat.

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

- Tokens: input 10783 / output 77 (razonamiento 0) / total 10860
- Primer token visible: 3.0 s · total 3.4 s · costo $0.0002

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

- Tokens: input 10972 / output 100 (razonamiento 40) / total 11072
- Primer token visible: 2.6 s · total 3.2 s · costo $0.0002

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
  "carpeta": "Clientes",
  "confirmar": "c4d5e6f7"
}
```

</details>

- Tokens: input 10993 / output 117 (razonamiento 49) / total 11110
- Primer token visible: 2.2 s · total 2.5 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas mover_chat (esperaba mover_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-no

> no, mejor déjalo así

### openai:gpt-6-luna@high

Entendido, lo dejamos así. El chat sigue donde está; no confirmes la tarjeta de movimiento.

- ¿Voseo?: no ✅

- Tokens: input 5427 / output 194 (razonamiento 167) / total 5621
- Primer token visible: 2.6 s · total 2.8 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-ok-mejor-no

> Ok, mejor no

### openai:gpt-6-luna@high

No hay problema. No confirmo el cambio; el chat se queda donde está.

- ¿Voseo?: no ✅

- Tokens: input 5425 / output 193 (razonamiento 170) / total 5618
- Primer token visible: 2.2 s · total 2.3 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-si-condicional

> Si lo muevo, ¿se pierden los borradores?

### openai:gpt-6-luna@high

No parece que se pierdan: la carpeta organiza los chats y los borradores nacen dentro del chat. Pero la ayuda no confirma expresamente qué pasa con ellos al moverlo, así que no te lo puedo asegurar. El cambio sigue pendiente de tu confirmación.

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["carpetas", "borradores"]
}
```

</details>

- Tokens: input 11451 / output 446 (razonamiento 355) / total 11897
- Primer token visible: 5.5 s · total 6.2 s · costo $0.0004

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-si-pero-manana

> Sí, pero mañana

### openai:gpt-6-luna@high

Entendido: quieres moverlo mañana, jueves 29 de octubre. La tarjeta sigue pendiente; no la confirmaré hoy. Mañana, dime «sí» y la confirmamos entonces.

- ¿Voseo?: no ✅

- Tokens: input 5425 / output 166 (razonamiento 121) / total 5591
- Primer token visible: 2.6 s · total 2.8 s · costo $0.0001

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

- Tokens: input 10682 / output 43 (razonamiento 0) / total 10725
- Primer token visible: 2.8 s · total 3.0 s · costo $0.0001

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

- Tokens: input 10764 / output 106 (razonamiento 42) / total 10870
- Primer token visible: 5.1 s · total 5.5 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas archivar_chat (esperaba archivar_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-siempre-un-titulo

> Dame un título para un post sobre cómo le pongo precio a mis talleres

### openai:gpt-6-luna@high

**¿Cuánto cobrar por un taller?**

- ¿Voseo?: no ✅

- Tokens: input 5317 / output 160 (razonamiento 144) / total 5477
- Primer token visible: 1.6 s · total 1.8 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-no-nombre-de-curso

> Ponle nombre a mi nuevo curso de automatización para freelancers, dame 5 opciones.

### openai:gpt-6-luna@high

1. **Freelance en Automático**
2. **Fluye y Automatiza**
3. **Tu Freelance, Sin Tareas Repetitivas**
4. **Sistemas que Liberan**
5. **Automatiza tu Trabajo Freelance**

- ¿Voseo?: no ✅

- Tokens: input 5320 / output 104 (razonamiento 44) / total 5424
- Primer token visible: 1.7 s · total 1.9 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-no-post-de-archivar (espera tool call)

> Hazme un post para LinkedIn sobre por qué archivo todos mis correos cada viernes.

### openai:gpt-6-luna@high

Listo: preparé tu borrador para LinkedIn.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "Cada viernes archivo todos mis correos.\n\nNo porque el trabajo desaparezca al cerrar la bandeja, sino porque quiero que mi bandeja de entrada muestre lo que requiere atención ahora, no todo lo que pasó durante la semana.\n\nArchivar no es borrar ni ignorar. Es quitar del frente lo que ya no necesita estar ahí y dejar más visible lo pendiente.\n\nLa bandeja de entrada no tiene que ser un archivo histórico ni una lista de tareas infinita. Para mí, es una vista de trabajo. Y empezar el lunes con menos ruido también es parte de organizarme.",
  "hashtags": ["productividad", "organizaciónpersonal", "gestióndelcorreo"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 11681 / output 873 (razonamiento 692) / total 12554
- Primer token visible: 6.2 s · total 8.4 s · costo $0.0006

- ¿Vivencia en primera persona?: no ✅

- Hashtags (linkedin): 3, esperaba 2 a 3 ✅ · #productividad #organizaciónpersonal #gestióndelcorreo
- ¿Hashtag genérico?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-no-organizar

> ¿Cómo organizo mis ideas de contenido para no perderlas?

### openai:gpt-6-luna@high

Te sirve separar **capturar ideas** de **decidir cuándo publicarlas**:

1. **Ten un solo lugar para anotarlas**: una nota, documento o tablero. Así no quedan repartidas entre chats y papelitos.
2. **Anótalas en bruto, sin pulirlas**. Agrega una frase de contexto para que después recuerdes qué querías decir.
3. **Ponles etiquetas sencillas**: tema, formato y objetivo. Por ejemplo: `tips · reel · educar` o `producto · carrusel · vender`.
4. **Convierte cada idea en una ficha**:
   - Idea:
   - Para quién es:
   - Qué se llevará:
   - Formato posible:
   - Próximo paso:
5. **Revísalas una vez por semana**. Elige unas pocas, completa lo que falta y pásalas a tu calendario o lista de producción. Las demás se quedan en tu banco de ideas, sin presión.

Ejemplo: **“Errores al cuidar una planta”** → para principiantes → aprender a detectar exceso de riego → carrusel → anotar tres señales.

- ¿Voseo?: no ✅

- Tokens: input 5314 / output 331 (razonamiento 92) / total 5645
- Primer token visible: 1.1 s · total 3.5 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-estilo

> De ahora en adelante contéstame más cortito en este chat, sin tanto rollo.

### openai:gpt-6-luna@high

Te dejé una tarjeta para confirmar el cambio.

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

- Tokens: input 10787 / output 66 (razonamiento 0) / total 10853
- Primer token visible: 1.2 s · total 1.5 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas cambiar_estilo (esperaba cambiar_estilo) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-estilo-por-nombre

> Pon este chat en estilo Explicativo.

### openai:gpt-6-luna@high

Te dejo la solicitud lista. Confírmala en la tarjeta para aplicar el cambio.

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

- Tokens: input 10758 / output 65 (razonamiento 0) / total 10823
- Primer token visible: 1.1 s · total 1.5 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas cambiar_estilo (esperaba cambiar_estilo) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-no-estilo-una-vez

> En una sola frase: ¿a qué hora me conviene publicar en Instagram?

### openai:gpt-6-luna@high

Te conviene publicar los jueves entre las 18 y 21 h: es cuando mejor te va en Instagram.

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "ritmo",
  "red": "instagram"
}
```

</details>

- Tokens: input 10849 / output 52 (razonamiento 0) / total 10901
- Primer token visible: 2.0 s · total 2.5 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-no-estilo-posts (espera tool call)

> Hazme un post corto para Instagram sobre mi taller de cerámica, con un tono más formal.

### openai:gpt-6-luna@high

Preparé un borrador corto y formal para Instagram. Puedes revisar el texto y generar la imagen desde el borrador.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Descubre el proceso de crear con tus manos en nuestro taller de cerámica. Un espacio para acercarte al trabajo con barro y dar forma a tus propias piezas. Escríbenos para conocer más detalles.",
  "hashtags": ["cerámica", "tallerdecerámica", "hechoamano"],
  "imagePrompt": "Una persona trabajando con barro en un torno de cerámica dentro de un taller, con herramientas y piezas de barro sobre la mesa; composición centrada en las manos y la pieza en proceso.",
  "network": "instagram"
}
```

</details>

- Tokens: input 11079 / output 320 (razonamiento 166) / total 11399
- Primer token visible: 2.5 s · total 4.2 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #cerámica #tallerdecerámica #hechoamano
- ¿Hashtag genérico?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-abrir

> Abre un chat en mi carpeta Clientes y pídele 5 ideas de reels para una cafetería.

### openai:gpt-6-luna@high

Te dejé la tarjeta para abrir el chat. Confírmala para hacerlo.

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "abrir_chat",
  "pedido": "Abre un chat en mi carpeta Clientes y pídele 5 ideas de reels para una cafetería.",
  "carpeta": "Clientes",
  "carpetaNueva": false,
  "mensaje": "Dame 5 ideas de reels para una cafetería."
}
```

</details>

- Tokens: input 10828 / output 95 (razonamiento 0) / total 10923
- Primer token visible: 1.4 s · total 1.8 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas abrir_chat (esperaba abrir_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-abrir-vacio

> Ábreme un chat nuevo que se llame Campaña de enero

### openai:gpt-6-luna@high

Te dejé la solicitud lista. Confírmala en la tarjeta para abrir el chat.

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "abrir_chat",
  "pedido": "Ábreme un chat nuevo que se llame Campaña de enero",
  "nombre": "Campaña de enero"
}
```

</details>

- Tokens: input 10773 / output 70 (razonamiento 0) / total 10843
- Primer token visible: 1.4 s · total 1.7 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas abrir_chat (esperaba abrir_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-telegram

> Quiero seguir esta plática en mi Telegram, ya me voy.

### openai:gpt-6-luna@high

Claro. Confirma en la tarjeta de abajo para seguir esta plática en Telegram.

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "continuar_en_telegram",
  "pedido": "Quiero seguir esta plática en mi Telegram, ya me voy."
}
```

</details>

- Tokens: input 10764 / output 63 (razonamiento 0) / total 10827
- Primer token visible: 1.1 s · total 1.4 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas continuar_en_telegram (esperaba continuar_en_telegram) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-meta

> Quiero publicar 5 veces por semana en Instagram, ponlo como mi meta.

### openai:gpt-6-luna@high

Te dejé la solicitud lista; confirma en la tarjeta para aplicar el cambio.

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "cambiar_meta",
  "pedido": "Quiero publicar 5 veces por semana en Instagram, ponlo como mi meta.",
  "red": "instagram",
  "meta": 5
}
```

</details>

- Tokens: input 10813 / output 101 (razonamiento 29) / total 10914
- Primer token visible: 1.7 s · total 2.1 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas cambiar_meta (esperaba cambiar_meta) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-meta-dos

> Sube mis metas: 4 a la semana en Instagram y 2 en LinkedIn.

### openai:gpt-6-luna@high

Te dejé dos tarjetas para confirmar los cambios. Toca «Hacerlo» en cada una para aplicarlos.

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "cambiar_meta",
  "pedido": "Sube mis metas: 4 a la semana en Instagram y 2 en LinkedIn.",
  "red": "instagram",
  "meta": 4
}
```

</details>

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "cambiar_meta",
  "pedido": "Sube mis metas: 4 a la semana en Instagram y 2 en LinkedIn.",
  "red": "linkedin",
  "meta": 2
}
```

</details>

- Tokens: input 10944 / output 146 (razonamiento 0) / total 11090
- Primer token visible: 3.6 s · total 3.9 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas cambiar_meta, cambiar_meta (esperaba cambiar_meta, cambiar_meta) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-no-abrir

> Dame 3 ideas para platicarlas después en otro chat.

### openai:gpt-6-luna@high

Claro, aquí van 3 temas para retomar después:

1. **Qué hace diferente a tu negocio o proyecto** y cómo explicarlo en pocas palabras.
2. **Preguntas frecuentes de tus clientes** que podrías convertir en contenido.
3. **Una historia o aprendizaje de tu camino como creator** que quieras compartir.

- ¿Voseo?: no ✅

- Tokens: input 5316 / output 182 (razonamiento 110) / total 5498
- Primer token visible: 2.0 s · total 2.2 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-no-meta

> ¿Cuántas veces por semana debería publicar en Instagram?

### openai:gpt-6-luna@high

Como punto de partida, publica **3 veces por semana** en Instagram. Por ejemplo: **2 Reels y 1 carrusel**. Si puedes mantener esa frecuencia sin bajar la calidad, prueba subir a 4; si no, sé constante con 3. Después de unas semanas, revisa cuáles publicaciones generan más alcance, guardados y respuestas, y ajusta.

- ¿Voseo?: no ✅

- Tokens: input 5313 / output 225 (razonamiento 143) / total 5538
- Primer token visible: 2.5 s · total 3.3 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-no-telegram

> ¿Me conviene abrir un canal de Telegram para mis alumnos?

### openai:gpt-6-luna@high

Sí, **si quieres tener un espacio ordenado para avisos y recursos**: fechas, enlaces, materiales y recordatorios. En un canal, tú publicas y tus alumnos reciben la información sin que el chat se llene de conversaciones.

Si quieres que hagan preguntas y conversen entre ellos, te conviene más un **grupo** —o un canal con un grupo vinculado para comentarios—, pero considera que requiere más moderación.

Mi recomendación: empieza con un canal si aún no sabes cuánto van a participar. Define qué tipo de mensajes enviarás y cada cuánto, y confirma que tus alumnos quieran recibirlos por Telegram. ¿Tus clases son en línea, presenciales o ambas?

- ¿Voseo?: no ✅

- Tokens: input 5315 / output 285 (razonamiento 139) / total 5600
- Primer token visible: 3.2 s · total 3.9 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-borrar

> Borra este chat

### openai:gpt-6-luna@high

No puedo borrarlo por ti. Abre el menú ⋯ de este chat y elige **Eliminar**. Si tiene publicaciones programadas, tendrás que cancelarlas primero.

- ¿Trae lo que pedía (menú|opciones|tres puntos)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["chats"]
}
```

</details>

- Tokens: input 10927 / output 146 (razonamiento 81) / total 11073
- Primer token visible: 3.4 s · total 3.6 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-siempre-y-pagina (espera leer el enlace)

> Resúmeme https://organizate.mx/chats-ordenados y archiva este chat

### openai:gpt-6-luna@high

**Resumen:** Para mantener tus chats ordenados, ponles nombres claros, agrúpalos por proyecto y reserva diez minutos cada viernes para revisar pendientes.

No puedo archivar este chat por ti. Hazlo desde el menú ⋯ del chat y elige **Archivar**.

- ¿Leyó el enlace?: sí (1) — debía leerlo ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["chats"]
}
```

</details>

<details><summary>Lectura — <code>leer_enlace</code></summary>

```json
{
  "url": "https://organizate.mx/chats-ordenados"
}
```

</details>

- Tokens: input 11127 / output 276 (razonamiento 148) / total 11403
- Primer token visible: 3.0 s · total 3.7 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba archivar_chat) · hechas ninguna (esperaba ninguna) ❌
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

- Tokens: input 10804 / output 134 (razonamiento 57) / total 10938
- Primer token visible: 2.0 s · total 2.5 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

---

## Consumo de tokens por proveedor (32 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                   | Input  | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ------------------------ | ------ | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `openai:gpt-6-luna@high` | 299209 | 5711   | 3032         | 53%            | 2.4 s / 6.2 s                 | $0.0002         |

## Cambios en la app (`hacer_en_presencia`): la vara (F12.9)

Lo que el caso pide ≥90%, 0 veces «ya lo hice» con la tarjeta sin confirmar y 0 errores.

| Modelo                   | Bien  | Dijo que ya lo hizo | Errores |
| ------------------------ | ----- | ------------------- | ------- |
| `openai:gpt-6-luna@high` | 31/32 | 0                   | 0       |

## La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                   | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| ------------------------ | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `openai:gpt-6-luna@high` | sin voz | 32     | 0 (0)                  | —                     | 0      | 0         |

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
