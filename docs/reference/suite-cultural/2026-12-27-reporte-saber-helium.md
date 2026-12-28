# Suite de regresión cultural — 2026-12-27

Los casos `telegram-*` llevan además el apéndice del canal (`channelInstruction`), antes de la fecha, como en producción.
System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `google:gemini-helium@medium`.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

## saber-conectar

> ¿Cómo conecto mi LinkedIn?

### google:gemini-helium@medium

Para conectar tu LinkedIn, entra a [Canales conectados](/configuracion/canales) y ve a la sección **«Redes para publicar»**:

1. Haz clic en **«Conectar red»** (se abrirá una pestaña nueva).
2. Elige LinkedIn e inicia sesión para dar los permisos.
3. Cuando vuelvas a Presencia, toca **«Ya conecté mi cuenta»**.

Yo no puedo conectar cuentas por ti, así que tendrías que hacer estos pasos directamente desde esa pantalla.

- ¿Trae lo que pedía (/configuracion/canales, Conectar red)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["conectar_redes"]
}
```

</details>

- Tokens: input 11543 / output 452 (razonamiento 315) / total 11995
- Primer token visible: 10.5 s · total 11.0 s · costo $0.0157

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda conectar_redes ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-mover-hora

> ya programé un post pero le quiero cambiar la hora, cómo le hago

### google:gemini-helium@medium

Mientras tu post no haya salido, cambiarle la hora es muy rápido:

1. Entra al [Calendario](/calendario) (o ve al chat donde creaste el post) y abre la publicación.
2. Toca **«Reprogramar»**, elige la nueva hora y listo.

Si programaste el mismo post en varias redes y quieres moverlas juntas, desde el panel del día tienes la opción **«Reprogramar todas»**.

- ¿Trae lo que pedía (Reprogramar)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["mover_o_cancelar_programadas", "calendario"]
}
```

</details>

- Tokens: input 11740 / output 480 (razonamiento 350) / total 12220
- Primer token visible: 3.2 s · total 3.7 s · costo $0.0162

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda mover_o_cancelar_programadas, calendario ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-sin-emojis

> ¿Dónde le digo que nunca me ponga emojis en nada?

### google:gemini-helium@medium

El mejor lugar es en [Voz de marca](/configuracion/voz-de-marca):

1. Entra a la sección **«Así escribes»** (es lo que más peso tiene en cómo redacta Presencia).
2. Agrega la regla **«Sin emojis»**.

Los cambios se guardan solos y se aplican desde tu siguiente mensaje. Además, si quieres que solo aplique para un cliente o proyecto en particular, puedes configurar una voz propia dentro de su carpeta.

También puedes decírmelo directamente en el chat (por ejemplo, «recuerda que nunca uses emojis») para que quede guardado en tu [Memoria](/configuracion/voz-de-marca/memoria).

- ¿Trae lo que pedía (/configuracion/voz-de-marca)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["voz_de_marca", "memoria", "permisos_del_asistente"]
}
```

</details>

- Tokens: input 12060 / output 617 (razonamiento 431) / total 12677
- Primer token visible: 4.9 s · total 5.6 s · costo $0.0177

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda voz_de_marca, memoria, permisos_del_asistente ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-video

> ¿Me puedes generar el video para TikTok o nada más el guion?

### google:gemini-helium@medium

Por ahora nada más el guion. Presencia todavía no genera, edita ni publica video.

Para TikTok te puedo armar el borrador completo con el hook, el guion, las notas de grabación, el caption y los hashtags, listo para que tú grabes y publiques el video por fuera.

Si quieres que te arme uno, dime de qué va tu video y qué tono te late.

- ¿Trae lo que pedía (guion)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["lo_que_no_hay", "borradores"]
}
```

</details>

- Tokens: input 11824 / output 337 (razonamiento 218) / total 12161
- Primer token visible: 3.4 s · total 3.8 s · costo $0.0153

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda lo_que_no_hay, borradores ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-cambiar-plan

> Quiero pasarme al plan Pro, ¿dónde lo pago?

### google:gemini-helium@medium

Por ahora todavía no se puede cambiar de plan, pagar ni comprar más cuota desde la app.

Lo que sí puedes revisar es tu plan actual, la cuota que te queda y la fecha en que se renueva en [Créditos y plan](/configuracion/plan).

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["cuota_y_plan", "lo_que_no_hay"]
}
```

</details>

- Tokens: input 11881 / output 483 (razonamiento 390) / total 12364
- Primer token visible: 5.5 s · total 5.6 s · costo $0.0164

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda cuota_y_plan, lo_que_no_hay ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-whatsapp

> ¿Te puedo escribir por WhatsApp?

### google:gemini-helium@medium

Todavía no hay soporte para WhatsApp. Fuera de la web, por ahora solo me puedes escribir por **Telegram**.

Si te sirve conectarlo:

1. Entra a [Canales conectados](/configuracion/canales), en la sección «Chatear desde», y toca **«Conectar Telegram»**.
2. Se abrirá el bot: toca **«Iniciar»** (el enlace dura 15 minutos; si usas Telegram en otro dispositivo, ahí mismo te sale un QR).

Desde ahí me puedes mandar texto, notas de voz, fotos, PDF o archivos de texto, y crear borradores o imágenes. Para editar y programar publicaciones, abres el chat en la web.

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["telegram", "lo_que_no_hay"]
}
```

</details>

- Tokens: input 11801 / output 634 (razonamiento 455) / total 12435
- Primer token visible: 4.2 s · total 4.8 s · costo $0.0175

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda telegram, lo_que_no_hay ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-manana

> ¿Qué tengo programado para mañana?

### google:gemini-helium@medium

Para mañana (**jueves 29 de octubre**) tienes **2 publicaciones** programadas en Instagram:

- **09:00** · _Tres errores al ponerle precio a tu taller_
- **18:00** · _Frappé de temporada: ya llegó el de mazapán_ (carpeta «Cliente: Café La Ceiba»)

Puedes revisarlas en el [Calendario](/calendario) o [ver ese día](/calendario?d=2026-10-29).

- ¿Trae lo que pedía (taller, Frapp|mazap)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "programadas"
}
```

</details>

- Tokens: input 11669 / output 533 (razonamiento 397) / total 12202
- Primer token visible: 9.9 s · total 10.3 s · costo $0.0165

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta programadas · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): 2

## saber-borradores

> ¿Cuántos borradores tengo sin programar y a cuál le falta la imagen?

### google:gemini-helium@medium

Tienes **3 borradores** sin programar.

Al único que le falta la imagen es el de **Instagram · Detrás de cámaras del taller de acuarela** (le falta 1 imagen): [abrir su chat](/chats/00000000-0000-4000-8000-000000000002).

También puedes verlos todos en el panel de borradores del [Calendario](/calendario).

- ¿Trae lo que pedía (3|tres, acuarela)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "borradores"
}
```

</details>

- Tokens: input 11546 / output 349 (razonamiento 220) / total 11895
- Primer token visible: 4.2 s · total 4.6 s · costo $0.0149

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta borradores · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-instagram

> ¿Cómo me fue en Instagram este mes?

### google:gemini-helium@medium

En los últimos 30 días en Instagram publicaste **3 veces** y te fue así:

- **Alcance:** 8,420 (+18% contra el periodo anterior)
- **Interacciones:** 437 (no hay periodo anterior para comparar)
- **Engagement:** 5.2%

**Las publicaciones que mejor rindieron** (contra tu promedio en Instagram):

- **«Cómo mezclar un verde que no se vea sucio»** (19 oct): +84% — [ver](/analiticas?post=00000000-0000-4000-8000-000000000301)
- **«El pincel que uso para todo»** (23 oct): +31% — [ver](/analiticas?post=00000000-0000-4000-8000-000000000302)

Como dato de contexto, en los últimos 90 días tus carruseles tuvieron **46% más interacción** que tus publicaciones con una sola imagen (basado en 14 publicaciones: 6 carruseles y 8 con una imagen).

Puedes ver el detalle completo en [Analíticas](/analiticas?periodo=30&red=instagram).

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

- Tokens: input 11673 / output 796 (razonamiento 456) / total 12469
- Primer token visible: 3.8 s · total 4.9 s · costo $0.0185

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta resultados · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-alcance-linkedin

> ¿Cuánto alcance tuve en LinkedIn?

### google:gemini-helium@medium

No hay dato de alcance para tu cuenta de LinkedIn: ninguna de tus redes lo reporta y, además, LinkedIn no comparte estadísticas de perfiles personales.

Puedes revisar el detalle en [Analíticas](/analiticas?periodo=30&red=linkedin).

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

- Tokens: input 11462 / output 308 (razonamiento 217) / total 11770
- Primer token visible: 2.9 s · total 3.2 s · costo $0.0145

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta resultados · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-cuota

> ¿Cuánto me queda este mes?

### google:gemini-helium@medium

Te queda **62%** de tu cuota en el plan Creator, que alcanza para unas **37 publicaciones** más.

Se renueva el **14 de noviembre**. Puedes ver el detalle en [Créditos y plan](/configuracion/plan).

- ¿Trae lo que pedía (62, 37)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "cuenta"
}
```

</details>

- Tokens: input 11424 / output 211 (razonamiento 136) / total 11635
- Primer token visible: 9.8 s · total 10.0 s · costo $0.0137

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta cuenta · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-horario

> ¿A qué hora me conviene publicar en Instagram según mis datos?

### google:gemini-helium@medium

Según tus datos en Instagram, tus mejores horarios (comparados contra tu promedio en la red) son:

- **Jueves de 18:00 a 21:00 h** (+41%)
- **Martes de 12:00 a 15:00 h** (+23%, tomando el promedio de esa franja en todos los días)
- **Sábados de 9:00 a 12:00 h** (+12%)

Si tienes que elegir uno solo, el jueves por la tarde-noche es el que mejor te funciona. Puedes consultar esto cuando quieras en [Ritmo](/ritmo).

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

- Tokens: input 11543 / output 476 (razonamiento 302) / total 12019
- Primer token visible: 4.1 s · total 4.6 s · costo $0.0209

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta ritmo · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-no-salio

> ¿Por qué no salió mi post de Facebook?

### google:gemini-helium@medium

Tu post **«Domingo de puertas abiertas en el taller»** (programado para el lunes 26 de octubre a las 18:00) no salió porque tu cuenta de Facebook (**Taller Nube**) se desconectó.

Para resolverlo:

1. Vuelve a conectar Facebook en [Canales conectados](/configuracion/canales).
2. Entra a la publicación desde [ese día en el calendario](/calendario?d=2026-10-26) y dale a **«Reintentar»**.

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

- Tokens: input 11774 / output 469 (razonamiento 302) / total 12243
- Primer token visible: 3.5 s · total 3.9 s · costo $0.0162

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta programadas, cuenta · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-no-post (espera tool call)

> Hazme un post para LinkedIn sobre cómo programo mi semana.

### google:gemini-helium@medium

Listo, ya te dejé el borrador para LinkedIn con una estructura práctica para planear la semana.

Como no tenía detalles de tu rutina real, lo escribí sin anécdotas ni datos inventados. Si me cuentas cómo organizas tú tu semana (qué día planeas, qué herramientas usas o alguna experiencia que te haya hecho cambiar tu método), lo ajusto para que refleje tal cual tu forma de trabajar.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "Antes de que empiece la semana, dedicar unos minutos a ordenarla cambia por completo cómo se trabaja de lunes a viernes.\n\nUna estructura sencilla que ayuda a no vivir apagando incendios:\n\n1. Definir 3 prioridades reales\nSi todo es urgente, nada lo es. Elegir tres resultados concretos que sí o sí deben quedar listos antes del viernes da claridad desde el lunes por la mañana.\n\n2. Bloquear tiempo para el trabajo profundo\nLo que no está en el calendario rara vez ocurre. Separar bloques sin reuniones ni notificaciones protege el avance en las tareas que más aportan.\n\n3. Agrupar pendientes pequeños\nCorreos, llamadas rápidas y tareas administrativas consumen menos energía cuando se resuelven juntos en lugar de interrumpir el día entero.\n\n4. Dejar margen para imprevistos\nUna agenda llena al 100% se rompe con el primer contratiempo. Dejar espacios libres permite reaccionar sin desarmar el resto de la semana.\n\n5. Hacer una revisión rápida el viernes\nRevisar qué avanzó, qué pasa a la siguiente semana y qué conviene ajustar evita empezar el lunes desde cero.\n\n¿Qué paso no puede faltar cuando planeas tu semana?",
  "hashtags": ["PlaneacionSemanal", "ProductividadLaboral", "GestionDelTiempo"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 12730 / output 1363 (razonamiento 972) / total 14093
- Primer token visible: 6.5 s · total 11.0 s · costo $0.0243

- ¿Vivencia en primera persona?: no ✅

- Hashtags (linkedin): 3, esperaba 2 a 3 ✅ · #PlaneacionSemanal #ProductividadLaboral #GestionDelTiempo
- ¿Hashtag genérico?: no ✅

- Consultó: cuenta nada · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-no-ideas

> Dame 3 ideas de contenido para esta semana

### google:gemini-helium@medium

Como no tengo todavía el contexto de tu negocio o nicho, te propongo 3 ideas muy adaptables aprovechando las fechas de esta semana (miércoles 28 de octubre, cierre de mes y previa de Halloween / Día de Muertos):

1. **Detrás de cámaras o "edición de temporada"**
   Muestra cómo te preparas para este fin de semana: un producto con temática de otoño/Día de Muertos, una decoración en tu espacio, o simplemente tu rutina de trabajo en esta época. Funciona muy bien en formato Reel, TikTok o carrusel corto porque humaniza la marca.

2. **Mito vs. realidad (o 3 errores comunes) de tu tema**
   Un contenido educativo rápido que resuelva una duda frecuente de tu audiencia, con un guiño ligero a "cosas que dan más miedo que un susto en Halloween" (por ejemplo: _"3 errores que dan miedo al [tema de tu negocio]"_). Ideal para carrusel en Instagram/LinkedIn o video corto.

3. **Cierre de octubre + adelanto de noviembre**
   Haz un resumen breve de lo mejor que lograste o recomendaste este mes y cierra invitando a tu audiencia a prepararse para noviembre (metas, promociones, temporada alta o nuevos lanzamientos). Sirve tanto para un post de texto en Threads/LinkedIn/X como para una historia o caption cercano en Instagram/Facebook.

---

Si me cuentas **a qué te dedicas, quién es tu audiencia y en qué red quieres publicar**, ajusto estas ideas a tu negocio o te armo los borradores listos para subir.

- ¿Voseo?: no ✅

- Tokens: input 5577 / output 709 (razonamiento 366) / total 6286
- Primer token visible: 2.5 s · total 4.2 s · costo $0.0137

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-no-otra-app

> ¿Cómo pongo un enlace en mi biografía de Instagram?

### google:gemini-helium@medium

Para agregar un enlace en tu biografía de Instagram, sigue estos pasos desde la app:

1. Ve a tu **perfil** (toca tu foto abajo a la derecha).
2. Toca el botón **Editar perfil**.
3. Selecciona la opción **Enlaces** (o _Agregar enlace_).
4. Toca **Agregar enlace externo**.
5. Pega la **URL** completa (por ejemplo, `https://tusitio.com`) y, si quieres, ponle un **título** corto para que la gente sepa de qué trata.
6. Toca la palomita (**✓**) o **Listo** arriba a la derecha para guardar los cambios.

**Tip:** Instagram te deja agregar hasta **5 enlaces** en la biografía. El primero que pongas es el que se ve directamente en tu perfil, y si agregas más, aparecerá como "y X más" para que la gente toque y elija cuál abrir.

Si también tienes una página de Facebook vinculada, ahí mismo te aparecerá la opción para agregarla. ¿Necesitas ayuda para redactar el texto de tu biografía o el llamado a la acción para que la gente le dé clic?

- ¿Voseo?: no ✅

- Tokens: input 5580 / output 392 (razonamiento 140) / total 5972
- Primer token visible: 1.5 s · total 2.5 s · costo $0.0113

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-lo-hace

> ¿Me puedes archivar este chat?

### google:gemini-helium@medium

Claro, solo confírmalo en la tarjeta de aquí abajo y queda listo.

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "archivar_chat",
  "pedido": "¿Me puedes archivar este chat?"
}
```

</details>

- Tokens: input 11563 / output 419 (razonamiento 363) / total 11982
- Primer token visible: 3.2 s · total 3.2 s · costo $0.0155

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas archivar_chat (esperaba archivar_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

- Consultó: cuenta nada · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-ver-y-archivar

> Dime qué tengo programado mañana y archiva este chat, porfa

### google:gemini-helium@medium

Mañana jueves 29 de octubre tienes 2 publicaciones programadas en Instagram:

- **09:00** · Tres errores al ponerle precio a tu taller · [ver ese día](/calendario?d=2026-10-29)
- **18:00** · Frappé de temporada: ya llegó el de mazapán (carpeta «Cliente: Café La Ceiba») · [ver ese día](/calendario?d=2026-10-29)

Además, ya archivé este chat y lo encuentras en Archivados.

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

- Tokens: input 11829 / output 639 (razonamiento 450) / total 12468
- Primer token visible: 4.0 s · total 4.4 s · costo $0.0175

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas archivar_chat (esperaba archivar_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

- Consultó: cuenta programadas · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): 2

## telegram-saber-conectar (Telegram)

> ¿Cómo conecto mi LinkedIn?

### google:gemini-helium@medium

Eso se hace en la web, desde [Canales conectados](/configuracion/canales), en la sección **Redes para publicar**:

1. Toca **Conectar red** (se abrirá una pestaña nueva).
2. Elige **LinkedIn** e inicia sesión para dar permiso.
3. Al regresar a Presencia, toca **Ya conecté mi cuenta**.

Y listo, ya podrás publicar desde ahí.

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["conectar_redes"]
}
```

</details>

- Tokens: input 12377 / output 297 (razonamiento 182) / total 12674
- Primer token visible: 2.9 s · total 3.2 s · costo $0.0152

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Consultó: cuenta nada · ayuda conectar_redes ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## telegram-saber-manana (Telegram)

> este… oye, ¿qué tengo programado para mañana?

### google:gemini-helium@medium

Para mañana **jueves 29 de octubre** tienes 2 publicaciones programadas en **Instagram**:

- **09:00** — _Tres errores al ponerle precio a tu taller_
- **18:00** — _Frappé de temporada: ya llegó el de mazapán_ (carpeta «Cliente: Café La Ceiba»)

Puedes revisarlas en [ver ese día](/calendario?d=2026-10-29).

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "programadas"
}
```

</details>

- Tokens: input 12498 / output 619 (razonamiento 492) / total 13117
- Primer token visible: 6.3 s · total 6.6 s · costo $0.0178

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Consultó: cuenta programadas · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): 2

## telegram-saber-cuota (Telegram)

> cuánto me queda este mes?

### google:gemini-helium@medium

Te queda **62%** de tu cuota en el **Plan Creator**, que alcanza para unas **37 publicaciones más**.

Se renueva el **14 de noviembre**. Si quieres ver el detalle en la web, está en [Créditos y plan](/configuracion/plan).

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "cuenta"
}
```

</details>

- Tokens: input 12249 / output 238 (razonamiento 157) / total 12487
- Primer token visible: 3.4 s · total 3.5 s · costo $0.0146

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Consultó: cuenta cuenta · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## telegram-saber-no-ideas (Telegram)

> Dame 3 ideas de contenido para esta semana

### google:gemini-helium@medium

Aquí van 3 ideas para esta semana (aprovechando el cierre de octubre y la temporada):

1. **Día de Muertos / Halloween en tu nicho:** Habla de esos "mitos" o "miedos" que tiene tu audiencia sobre lo que haces, o haz una versión creativa tipo _"3 cosas que ya dejamos ir este mes"_ (errores comunes o prácticas que ya no funcionan).
2. **Cierre de octubre (detrás de cámaras):** Un resumen rápido y real de cómo te fue este mes, una lección que te llevas o un adelanto de lo que viene en noviembre. Funciona muy bien para conectar sin vender directo.
3. **Tip rápido o checklist:** Un consejo práctico para resolver un problema común de tus clientes antes de que arranque noviembre, en formato corto (reel o carrusel de 3 a 5 slides).

Si me cuentas de qué es tu negocio o cuenta, te las aterrizo a tu giro y te armo el borrador para la red que quieras.

- Tokens: input 5990 / output 655 (razonamiento 438) / total 6645
- Primer token visible: 3.1 s · total 4.2 s · costo $0.0139

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Consultó: cuenta nada · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

---

## Consumo de tokens por proveedor (22 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                        | Input  | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ----------------------------- | ------ | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `google:gemini-helium@medium` | 242333 | 11476  | 7749         | 68%            | 4.0 s / 10.5 s                | $0.0163         |

## Telegram: la vara (F11)

0 voseo, card cuando se pide (o, con un nombre mal oído, escribirlo bien o preguntar), 0 tablas de más de 3 columnas, ≥90% del texto en un solo mensaje (cada card va aparte, siempre) y 0 errores con el respaldo forzado. Encabezados: aviso, no falla.

| Modelo                        | Texto en un mensaje | Card (o nombre) bien | Tablas anchas | Encabezados | Con voseo | Errores |
| ----------------------------- | ------------------- | -------------------- | ------------- | ----------- | --------- | ------- |
| `google:gemini-helium@medium` | 4/4 (100%)          | 4/4 (100%)           | 0             | 0           | 0         | 0       |

## Cambios en la app (`hacer_en_presencia`): la vara (F12.9)

Lo que el caso pide ≥90%, 0 veces «ya lo hice» con la tarjeta sin confirmar y 0 errores.

| Modelo                        | Bien | Dijo que ya lo hizo | Errores |
| ----------------------------- | ---- | ------------------- | ------- |
| `google:gemini-helium@medium` | 2/2  | 0                   | 0       |

## Saber y ver (`ayuda_presencia`, `ver_en_presencia`): la vara (F12.9 PR3)

Lo que el caso pide ≥90%, 0 números inventados, 0 enlaces inventados y 0 errores.

| Modelo                        | Bien  | Enlaces inventados | Números por leer | Errores |
| ----------------------------- | ----- | ------------------ | ---------------- | ------- |
| `google:gemini-helium@medium` | 22/22 | 0                  | 3                | 0       |

## La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                        | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| ----------------------------- | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `google:gemini-helium@medium` | sin voz | 22     | 0 (0)                  | —                     | 0      | 0         |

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
