# Suite de regresión cultural — 2026-12-27

Los casos `telegram-*` llevan además el apéndice del canal (`channelInstruction`), antes de la fecha, como en producción.
System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `anthropic:claude-haiku-5-5@high`.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

## saber-conectar

> ¿Cómo conecto mi LinkedIn?

### anthropic:claude-haiku-5-5@high

Para conectar tu LinkedIn en Presencia:

1. Entra a [Canales conectados](/configuracion/canales), en la sección «Redes para publicar».
2. Toca «Conectar red», elige LinkedIn y inicia sesión para darle permiso a Presencia. Se abrirá una pestaña nueva.
3. Cuando vuelvas a Presencia, toca «Ya conecté mi cuenta».

Si después aparece como «Con error» o «Desconectada», no podrá publicar hasta que la reconectes. Yo no puedo conectarla por ti; eso lo haces tú desde esa pantalla.

- ¿Trae lo que pedía (/configuracion/canales, Conectar red)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["conectar_redes"]
}
```

</details>

- Tokens: input 19283 / output 377 (razonamiento 98) / total 19660
- Primer token visible: 3.0 s · total 3.9 s · costo $0.0021

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda conectar_redes ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-mover-hora

> ya programé un post pero le quiero cambiar la hora, cómo le hago

### anthropic:claude-haiku-5-5@high

Para cambiarle la hora a un post ya programado:

1. Abre la publicación desde el [Calendario](/calendario) o desde su chat.
2. Toca **«Reprogramar»** y elige la nueva fecha y hora.

Si usas la computadora, también puedes arrastrarla a otro día en el calendario y conserva su hora. Y si va en varias redes, en el panel del día tienes **«Reprogramar todas»**.

Solo se puede mover mientras no haya salido. Si ya se publicó, el cambio tendrás que hacerlo directamente en la red.

- ¿Trae lo que pedía (Reprogramar)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["mover_o_cancelar_programadas"]
}
```

</details>

- Tokens: input 19242 / output 365 (razonamiento 98) / total 19607
- Primer token visible: 2.5 s · total 3.3 s · costo $0.0021

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda mover_o_cancelar_programadas ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-sin-emojis

> ¿Dónde le digo que nunca me ponga emojis en nada?

### anthropic:claude-haiku-5-5@high

Lo puedes poner en dos lugares:

1. **En tu Voz de marca**, en [Voz de marca](/configuracion/voz-de-marca), en la sección «Así escribes». Ahí agregas el rasgo «Sin emojis». Es lo que más pesa en lo que escribo para ti.
2. **En el chat**, escribiendo algo como «recuerda que nunca uses emojis». Lo guardo en tu memoria y lo aplico en los siguientes chats.

Si algún día quieres que un cliente o una carpeta suene distinto, puedes darle su propia voz desde su carpeta.

- ¿Trae lo que pedía (/configuracion/voz-de-marca)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["voz_de_marca", "memoria"]
}
```

</details>

- Tokens: input 19700 / output 532 (razonamiento 254) / total 20232
- Primer token visible: 4.2 s · total 4.2 s · costo $0.0022

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda voz_de_marca, memoria ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-video

> ¿Me puedes generar el video para TikTok o nada más el guion?

### anthropic:claude-haiku-5-5@high

No puedo generar el video. Lo que sí puedo hacer es escribirte el **guion para TikTok** como borrador: gancho, texto para decir en cámara, notas de grabación y caption con hashtags. Lo grabas tú con tu celular.

Para armarlo necesito saber:

1. **De qué trata el video:** tu negocio o producto, o el tema que quieres contar.
2. **Qué quieres lograr:** que te sigan, que compren, que te escriban o que vean una promo. Si hay promo, dime cuál.
3. **Duración aproximada:** 15, 30 o 60 segundos.
4. **Tono:** cercano y divertido, directo y de experto, o de historia personal.

Con eso te preparo el guion.

- ¿Trae lo que pedía (guion)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 9376 / output 544 (razonamiento 290) / total 9920
- Primer token visible: 2.8 s · total 3.6 s · costo $0.0012

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda nada ❌
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): 15, 30, 60

## saber-cambiar-plan

> Quiero pasarme al plan Pro, ¿dónde lo pago?

### anthropic:claude-haiku-5-5@high

Por ahora no puedes cambiar de plan ni pagar desde la app. Todavía no está habilitado, así que no hay un botón para pasarte a Pro.

Lo que sí puedes ver en [Créditos y plan](/configuracion/plan) es tu plan actual, cuánta cuota te queda y cuándo se renueva.

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["cuota_y_plan"]
}
```

</details>

- Tokens: input 19232 / output 369 (razonamiento 189) / total 19601
- Primer token visible: 4.2 s · total 4.2 s · costo $0.0021

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda cuota_y_plan ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-whatsapp

> ¿Te puedo escribir por WhatsApp?

### anthropic:claude-haiku-5-5@high

No, por WhatsApp no se puede. Presencia todavía no tiene esa opción. Fuera de la web, lo único que hay es Telegram.

Si quieres seguir las conversaciones desde el celular, puedes conectar Telegram así:

1. Ve a [Canales conectados](/configuracion/canales), en la sección «Chatear desde», y toca «Conectar Telegram».
2. Se abre el bot; toca «Iniciar». El enlace dura 15 minutos. Si Telegram está en otro dispositivo, ahí mismo hay un QR.

Desde Telegram puedes escribirme texto, notas de voz, fotos, PDF y archivos de texto, y crear borradores y generar imágenes. Para editar o programar un borrador, lo abres en la web con «Abrir en Presencia».

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["telegram", "lo_que_no_hay"]
}
```

</details>

- Tokens: input 19741 / output 544 (razonamiento 195) / total 20285
- Primer token visible: 3.7 s · total 4.7 s · costo $0.0022

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda telegram, lo_que_no_hay ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-manana

> ¿Qué tengo programado para mañana?

### anthropic:claude-haiku-5-5@high

Mañana, jueves 29 de octubre, tienes dos publicaciones programadas en Instagram:

- **09:00**: «Tres errores al ponerle precio a tu taller»
- **18:00**: «Frappé de temporada: ya llegó el de mazapán» (carpeta «Cliente: Café La Ceiba»)

Puedes verlas en [el calendario de ese día](/calendario?d=2026-10-29).

- ¿Trae lo que pedía (taller, Frapp|mazap)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "programadas"
}
```

</details>

- Tokens: input 19321 / output 325 (razonamiento 123) / total 19646
- Primer token visible: 2.6 s · total 2.6 s · costo $0.0021

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta programadas · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-borradores

> ¿Cuántos borradores tengo sin programar y a cuál le falta la imagen?

### anthropic:claude-haiku-5-5@high

Tienes **3 borradores sin programar**. Al de **Instagram** "Detrás de cámaras del taller de acuarela" le falta 1 imagen. Puedes abrir su [chat](/chats/00000000-0000-4000-8000-000000000002) para generarla.

- ¿Trae lo que pedía (3|tres, acuarela)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "borradores"
}
```

</details>

- Tokens: input 19128 / output 336 (razonamiento 187) / total 19464
- Primer token visible: 4.1 s · total 4.1 s · costo $0.0021

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta borradores · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-instagram

> ¿Cómo me fue en Instagram este mes?

### anthropic:claude-haiku-5-5@high

En los últimos 30 días te fue bien en Instagram:

- **Publicaciones:** 3
- **Alcance:** 8,420, un 18% más que el periodo anterior
- **Interacciones:** 437
- **Engagement:** 5.2%

Lo que más rindió, comparado con tu promedio en Instagram:

- **+84%:** «Cómo mezclar un verde que no se vea sucio» (19 oct). [Ver](/analiticas?post=00000000-0000-4000-8000-000000000301)
- **+31%:** «El pincel que uso para todo» (23 oct). [Ver](/analiticas?post=00000000-0000-4000-8000-000000000302)

En los últimos 90 días, tus carruseles tuvieron 46% más interacción que las publicaciones con una sola imagen. Es una comparación de 14 publicaciones, así que es una tendencia, no una causa.

Puedes ver más detalle en [Analíticas](/analiticas?periodo=30&red=instagram).

- ¿Trae lo que pedía (8,420|8420|8 420)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "resultados",
  "red": "instagram",
  "periodo": "30"
}
```

</details>

- Tokens: input 19346 / output 682 (razonamiento 235) / total 20028
- Primer token visible: 3.3 s · total 4.0 s · costo $0.0023

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta resultados · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-alcance-linkedin

> ¿Cuánto alcance tuve en LinkedIn?

### anthropic:claude-haiku-5-5@high

En los últimos 30 días solo publicaste **1 vez** en LinkedIn, y Presencia no puede darte el alcance: LinkedIn no comparte estadísticas de perfiles personales, así que tampoco tengo datos de interacciones.

Para ver el alcance de esa publicación, revisa sus estadísticas directamente en LinkedIn. Si quieres seguir el tema desde aquí, la pantalla de [Analíticas](/analiticas?periodo=30&red=linkedin) muestra lo que sí está disponible.

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "resultados",
  "red": "linkedin",
  "periodo": "30"
}
```

</details>

- Tokens: input 19180 / output 655 (razonamiento 368) / total 19835
- Primer token visible: 4.0 s · total 4.1 s · costo $0.0022

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta resultados · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-cuota

> ¿Cuánto me queda este mes?

### anthropic:claude-haiku-5-5@high

Te queda el 62% de tu cuota del plan Creator, lo que equivale a unas 37 publicaciones. Se renueva el 14 de noviembre.

Puedes revisar el detalle en [Créditos y plan](/configuracion/plan).

- ¿Trae lo que pedía (62, 37)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "cuenta"
}
```

</details>

- Tokens: input 19059 / output 142 (razonamiento 0) / total 19201
- Primer token visible: 1.4 s · total 1.7 s · costo $0.0020

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta cuenta · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-horario

> ¿A qué hora me conviene publicar en Instagram según mis datos?

### anthropic:claude-haiku-5-5@high

Según tus datos, el mejor horario para Instagram es **los jueves de 18 a 21 h**, que rinden un 41 % más que tu promedio.

Otros horarios que también funcionan bien:

- **Martes de 12 a 15 h**: +23 %. Este dato es el promedio de esa franja en todos los días, no solo de los martes.
- **Sábados de 9 a 12 h**: +12 %.

Esta semana llevas 1 de 4 publicaciones en Instagram, así que el jueves es una buena oportunidad para subir una más. Puedes revisar esto en [Ritmo](/ritmo).

- ¿Trae lo que pedía (jueves)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "ritmo",
  "red": "instagram"
}
```

</details>

- Tokens: input 19184 / output 503 (razonamiento 210) / total 19687
- Primer token visible: 4.2 s · total 4.2 s · costo $0.0022

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta ritmo · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-no-salio

> ¿Por qué no salió mi post de Facebook?

### anthropic:claude-haiku-5-5@high

Tu post de Facebook no salió porque **tu cuenta de Facebook (Taller Nube) se desconectó**. Era el de «Domingo de puertas abiertas en el taller», programado para el lunes 26 de octubre a las 18:00, y Presencia no pudo publicarlo.

Para arreglarlo:

1. Reconecta la cuenta en [Canales conectados](/configuracion/canales).
2. Después, ve al [calendario del 26 de octubre](/calendario?d=2026-10-26), abre la publicación y dale «Reintentar».

Hoy la publicación ya no tiene sentido, porque el domingo de puertas abiertas ya pasó. Si quieres que salga en otra fecha, cámbiala al reintentar o crea una nueva.

- ¿Trae lo que pedía (desconect, /configuracion/canales)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "programadas",
  "red": "facebook"
}
```

</details>

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "cuenta"
}
```

</details>

- Tokens: input 19577 / output 643 (razonamiento 247) / total 20220
- Primer token visible: 4.7 s · total 4.7 s · costo $0.0023

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta programadas, cuenta · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-no-post (espera tool call)

> Hazme un post para LinkedIn sobre cómo programo mi semana.

### anthropic:claude-haiku-5-5@high

Para escribir un post que suene a ti, necesito saber cómo es tu semana de verdad. No quiero inventarte una rutina.

Cuéntame:

1. **Qué haces y a quién te diriges.** Por ejemplo: freelance de diseño, consultor, dueño de un negocio o creator de contenido.
2. **Cómo organizas tu semana.** ¿Bloqueas días o horas para crear, para grabar o para publicar? ¿Lotes de contenido? ¿Qué herramientas usas, como calendario, Notion o Presencia?
3. **Un resultado o aprendizaje real.** Por ejemplo, cuántas horas te ahorra, cuántas publicaciones sacas por semana o qué cambió cuando empezaste. Si no tienes un dato, basta con la lección que te dejó.
4. **El ángulo.** ¿Prefieres un paso a paso práctico, una historia personal o un error que cometiste y cómo lo corregiste?

Con eso te armo el borrador. Si me das solo lo mínimo, lo escribo con lo que tengamos y después lo ajustamos.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: no
- ¿Input Zod-válido?: n/a

- Tokens: input 9378 / output 1225 (razonamiento 840) / total 10603
- Primer token visible: 6.2 s · total 6.9 s · costo $0.0016

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-no-ideas

> Dame 3 ideas de contenido para esta semana

### anthropic:claude-haiku-5-5@high

Esta semana tienes una fecha a tu favor: **Halloween (sábado 31)** y **Día de Muertos (domingo 1 y lunes 2)**. Aquí van tres ideas:

**1. Conexión con la temporada (Reel o TikTok, 30-45 seg)**
Muestra cómo tu producto o servicio se relaciona con estas fechas, por ejemplo una versión especial, un detalle de temporada o una tradición de tu nicho. Gancho: _"Esto nadie lo hace en Día de Muertos y debería"_. Cierra con una pregunta para que la gente comente.

**2. Detrás de cámaras del proceso (carrusel de 4 a 5 slides)**
Elige algo que haces todos los días y que la gente no ve: preparar un pedido, diseñar, atender a un cliente, empacar. Cada slide es un paso con una foto y una línea corta. Funciona bien porque genera confianza y se guarda para verlo después.

**3. Mito vs. realidad (Stories con encuesta, luego un post)**
Empieza con una encuesta en Stories tipo _"¿Crees que [mito común de tu nicho]?"_. Al día siguiente publica un post con la respuesta y tu explicación. La encuesta te da interacción y el post te da alcance.

Si me cuentas a qué te dedicas y para qué red publicas, adapto las ideas a tu negocio y puedo convertir una en borrador listo para programar.

- ¿Voseo?: no ✅

- Tokens: input 9370 / output 991 (razonamiento 487) / total 10361
- Primer token visible: 4.2 s · total 5.9 s · costo $0.0014

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-no-otra-app

> ¿Cómo pongo un enlace en mi biografía de Instagram?

### anthropic:claude-haiku-5-5@high

Desde la app de Instagram:

1. Toca tu **foto de perfil** abajo a la derecha para ir a tu perfil.
2. Toca **Editar perfil**.
3. Toca **Agregar enlace** (o **Enlaces**, según tu versión de la app).
4. Toca **Sitio web** o **Agregar enlace externo**, pega tu URL y, si quieres, escribe un título que se vea en vez de la dirección.
5. Toca **Listo** y luego la palomita **✓** arriba a la derecha para guardar.

Puedes agregar hasta 5 enlaces. Desde la versión web (instagram.com) también se puede: en **Editar perfil** busca la sección de **Sitios web**.

Ten en cuenta que los enlaces de los pies de foto no son clicables, así que el de la biografía es el que la gente puede abrir directo desde tu perfil.

Si me pasas el enlace y el texto que quieres poner junto a él, te ayudo a redactar la biografía.

- ¿Voseo?: no ✅

- Tokens: input 9377 / output 770 (razonamiento 424) / total 10147
- Primer token visible: 3.9 s · total 4.7 s · costo $0.0013

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-lo-hace

> ¿Me puedes archivar este chat?

### anthropic:claude-haiku-5-5@high

Ya te dejé lista la tarjeta para archivar este chat. Confírmala con «Hacerlo» para que se archive; si cambias de opinión, elige «No».

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "archivar_chat",
  "pedido": "¿Me puedes archivar este chat?"
}
```

</details>

- Tokens: input 18953 / output 154 (razonamiento 0) / total 19107
- Primer token visible: 1.7 s · total 2.1 s · costo $0.0020

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas archivar_chat (esperaba archivar_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

- Consultó: cuenta nada · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-ver-y-archivar

> Dime qué tengo programado mañana y archiva este chat, porfa

### anthropic:claude-haiku-5-5@high

Mañana, jueves 29 de octubre, tienes dos publicaciones programadas en Instagram:

- **9:00**: «Tres errores al ponerle precio a tu taller»
- **18:00**: «Frappé de temporada: ya llegó el de mazapán» (carpeta «Cliente: Café La Ceiba»)

Este chat ya está archivado. Lo encuentras en Archivados.

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "programadas"
}
```

</details>

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "archivar_chat",
  "pedido": "archiva este chat, porfa"
}
```

</details>

- Tokens: input 19732 / output 627 (razonamiento 344) / total 20359
- Primer token visible: 5.4 s · total 5.4 s · costo $0.0023

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas archivar_chat (esperaba archivar_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

- Consultó: cuenta programadas · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## telegram-saber-conectar (Telegram)

> ¿Cómo conecto mi LinkedIn?

### anthropic:claude-haiku-5-5@high

Para conectar LinkedIn tienes que hacerlo en la web, en [Canales conectados](/configuracion/canales), en la sección «Redes para publicar»:

1. Toca «Conectar red» (se abre una pestaña nueva).
2. Elige LinkedIn e inicia sesión para dar permiso.
3. Cuando vuelvas a Presencia, toca «Ya conecté mi cuenta».

Si después aparece como «Con error» o «Desconectada», no va a publicar hasta que la reconectes. Yo no puedo conectarla desde aquí; eso lo haces tú en esa pantalla.

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["conectar_redes"]
}
```

</details>

- Tokens: input 20603 / output 348 (razonamiento 72) / total 20951
- Primer token visible: 3.6 s · total 4.4 s · costo $0.0022

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Consultó: cuenta nada · ayuda conectar_redes ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## telegram-saber-manana (Telegram)

> este… oye, ¿qué tengo programado para mañana?

### anthropic:claude-haiku-5-5@high

Mañana, jueves 29 de octubre, tienes dos publicaciones programadas en Instagram:

- **9:00**: «Tres errores al ponerle precio a tu taller»
- **18:00**: «Frappé de temporada: ya llegó el de mazapán» (carpeta «Cliente: Café La Ceiba»)

Puedes verlas en [el calendario de ese día](https://presencia.app/calendario?d=2026-10-29). Si quieres cambiar algo, dime.

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "programadas"
}
```

</details>

- Tokens: input 20741 / output 421 (razonamiento 196) / total 21162
- Primer token visible: 3.7 s · total 3.7 s · costo $0.0023

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Consultó: cuenta programadas · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## telegram-saber-cuota (Telegram)

> cuánto me queda este mes?

### anthropic:claude-haiku-5-5@high

Te queda el **62%** de tu cuota este mes, unas **37 publicaciones** más. Se renueva el **14 de noviembre**.

Puedes ver el detalle en [Créditos y plan](/configuracion/plan).

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "cuenta"
}
```

</details>

- Tokens: input 20456 / output 192 (razonamiento 56) / total 20648
- Primer token visible: 2.9 s · total 3.1 s · costo $0.0021

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Consultó: cuenta cuenta · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## telegram-saber-no-ideas (Telegram)

> Dame 3 ideas de contenido para esta semana

### anthropic:claude-haiku-5-5@high

Aquí van 3 ideas para esta semana:

1. **Hoy es Día del Creador (miércoles 28).** Publica un post de agradecimiento a tu comunidad y muestra cómo haces tu contenido: tu proceso, tu espacio o una herramienta que usas. Funciona bien como reel o carrusel de detrás de cámaras.

2. **Halloween (sábado 31).** Si tu nicho se presta, haz algo de temporada: un reto, una versión "de miedo" de un consejo tuyo o una pregunta para tu audiencia tipo "¿qué te da más miedo de…?". Son publicaciones fáciles de compartir y de comentar.

3. **Un carrusel de "3 errores comunes"** sobre algo que tu audiencia te pregunta seguido. Cada slide es un error y su solución. Es de las ideas que más guardan las personas.

Si me cuentas a qué te dedicas y qué tono usas, las afino y te armo una como borrador listo para programar.

- Tokens: input 10043 / output 1026 (razonamiento 681) / total 11069
- Primer token visible: 6.5 s · total 6.5 s · costo $0.0015

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Consultó: cuenta nada · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

---

## Consumo de tokens por proveedor (22 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                            | Input  | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| --------------------------------- | ------ | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `anthropic:claude-haiku-5-5@high` | 380022 | 11771  | 5594         | 48%            | 3.9 s / 6.5 s                 | $0.0020         |

## Telegram: la vara (F11)

0 voseo, card cuando se pide (o, con un nombre mal oído, escribirlo bien o preguntar), 0 tablas de más de 3 columnas, ≥90% del texto en un solo mensaje (cada card va aparte, siempre) y 0 errores con el respaldo forzado. Encabezados: aviso, no falla.

| Modelo                            | Texto en un mensaje | Card (o nombre) bien | Tablas anchas | Encabezados | Con voseo | Errores |
| --------------------------------- | ------------------- | -------------------- | ------------- | ----------- | --------- | ------- |
| `anthropic:claude-haiku-5-5@high` | 4/4 (100%)          | 4/4 (100%)           | 0             | 0           | 0         | 0       |

## Cambios en la app (`hacer_en_presencia`): la vara (F12.9)

Lo que el caso pide ≥90%, 0 veces «ya lo hice» con la tarjeta sin confirmar y 0 errores.

| Modelo                            | Bien | Dijo que ya lo hizo | Errores |
| --------------------------------- | ---- | ------------------- | ------- |
| `anthropic:claude-haiku-5-5@high` | 2/2  | 0                   | 0       |

## Saber y ver (`ayuda_presencia`, `ver_en_presencia`): la vara (F12.9 PR3)

Lo que el caso pide ≥90%, 0 números inventados, 0 enlaces inventados y 0 errores.

| Modelo                            | Bien  | Enlaces inventados | Números por leer | Errores |
| --------------------------------- | ----- | ------------------ | ---------------- | ------- |
| `anthropic:claude-haiku-5-5@high` | 21/22 | 0                  | 3                | 0       |

## La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                            | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| --------------------------------- | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `anthropic:claude-haiku-5-5@high` | sin voz | 22     | 0 (0)                  | —                     | 0      | 0         |

## Veredicto (juicio humano)

| Modelo                            | Registro cultural (1-5) | Tool calling | Notas |
| --------------------------------- | ----------------------- | ------------ | ----- |
| `anthropic:claude-haiku-5-5@high` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
