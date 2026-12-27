# ADR-025 · Generación de imágenes: un adapter, dos generadores

**Decisión:** las imágenes se generan detrás de una interfaz propia, `ImageProvider` (`apps/api/src/images/image-provider.ts`), implementada sobre `generateImage` del Vercel AI SDK (`AiSdkImageProvider`). Hay dos generadores configurados por entorno:

- **`AI_MODEL_IMAGE`**, el de siempre. Default: `google:gemini-nano-banana-3` (hasta el 2026-12-26, `google:gemini-3.1-flash-image`).
- **`AI_MODEL_IMAGE_ALT`**, el de "Probar con otro generador", opcional y sin default. En este despliegue es `openai:gpt-image-1.5`.

> **Desde F10.7** `AI_MODEL_IMAGE` es una lista: el primero es el principal, los demás son su cadena de respaldo y también las opciones de "Probar con otro generador". `AI_MODEL_IMAGE_ALT` quedó obsoleta (addendum F10.7 PR6, al final).
>
> **Los generadores de hoy** son GPT Image 2.6 Sunburst y Nano Banana 3 (addendum del 2026-12-26, al final).

Además, `IMAGE_PROVIDER=fake` cambia los dos por `FakeImageProvider`, que dibuja un PNG liso sin red y es lo que usan los tests y conviene en dev.

## Razón

**Mismo patrón que el texto (ADR-004) y la publicación (ADR-009).** El resto de la app pide "una imagen 4:5 de esto" y no sabe quién la dibuja. Cambiar de proveedor es cambiar una variable y reiniciar, no tocar la card. El precio de un generador se mueve cada trimestre, y en septiembre de 2026 los que había al empezar la fase ya no estaban: Imagen 4 está apagado en la Gemini API y `gemini-2.5-flash-image` se apaga el 2 de octubre.

**Por qué Gemini 3.1 Flash Image de default.** Se decidió con un bake-off, no con la tabla de precios (`docs/reference/bakeoff-imagenes/2026-09-27-reporte.md`): 8 prompts como los escribiría el chat para un creator del sureste más 2 ediciones, contra tres modelos.

- Es el que mejor entiende el lugar: el Paseo de Montejo sale reconocible y la marquesita es una marquesita.
- Edita con imagen de referencia de forma fiel.
- Entrega la proporción exacta (4:5 = 928×1152).
- Escribe bien texto en español cuando se le pide.
- Cuesta $0.067 por imagen a 1K y tarda ~10 s.
- La key de Google ya existe por el chat y las tendencias.

**Por qué no Flash Lite, aunque cuesta la mitad y tarda 3 s.** Metió marcas de terceros (frascos de Nutella con el logo, letreros) aunque el prompt pedía "sin texto ni logotipos". Una imagen que el creator publica con la marca de otro es un riesgo de derechos que el producto no puede correr para ahorrar tres centavos.

**Por qué un segundo generador y no uno solo.** Lo pidió el founder. Cuando una imagen no convence, regenerar con el mismo modelo tiende a dar la misma mirada; otro modelo da otra.

`gpt-image-1.5` en calidad media cuesta ~$0.034–0.05 y tarda ~15 s. Da una luz más dramática y respeta mejor el "sin logos". Tiene dos límites:

- **Escribe mal el texto** ("MAKIES DE 2X1").
- **Solo conoce tres tamaños**, así que 4:5 sale 2:3 (1024×1536) y hay que recortarlo.

Es opcional y sin default a propósito: exigir la key de un segundo proveedor para arrancar la API sería caro para nada, y sin ella el botón simplemente no aparece.

## Contrato

- **Una llamada = una imagen.** Las imágenes de un trabajo (hasta F10.7, las dos variantes de un click; desde entonces, los slides de un carrusel) son llamadas en paralelo, no `n: 2`. Gemini no acepta `n` (el SDK lanza), y además cada imagen se cobra y se guarda por separado: si una falla, las otras no se pierden con ella.
- **Proporciones de la app, no del proveedor.** `IMAGE_ASPECT_RATIOS` = `1:1`, `4:5`, `16:9`.
  - Google las recibe tal cual (`aspectRatio`).
  - OpenAI las recibe traducidas a tamaño (`1024x1024`, `1024x1536`, `1536x1024`).
  - El adapter **no recorta**: decidir qué parte de la imagen sobra es del producto, y lo hace quien la guarda (F10 PR3).
- **Editar es generar con una imagen de referencia** (`reference`): `prompt.images` del SDK. Gemini y OpenAI la aceptan. No hay máscara ni inpainting: ninguna iteración de F10 la pide.
- **Calidad fija en OpenAI.** Se pide `quality: "medium"` explícito, porque el default `auto` elige en la práctica la calidad alta, que cuesta ~4× lo tarifado.
- **Bloqueo ≠ error.** Que el proveedor se niegue a dibujar vuelve como `kind: "blocked"`: no se reintenta, no se cobra, y al usuario se le dice qué pedir distinto.
  - Gemini se niega sin error: responde sin imagen (`NoImageGeneratedError` del SDK). Pero también responde sin imagen cuando contesta solo con texto o corta antes de tiempo, así que **solo cuenta como bloqueo si el proveedor lo marca**: `promptFeedback.blockReason`, o alguna `safetyRatings[].blocked`. Sin esa señal es una falla reintentable. El usage de esa respuesta se conserva con un middleware, porque Gemini cobra la entrada aunque no dibuje.
  - OpenAI se niega con un 400 `moderation_blocked`.
  - Cualquier otra falla (red, 5xx, key) **lanza**: es del sistema, no del contenido.
- **Telemetría.** Cada llamada deja su fila en `ai_usage_events` vía `AiUsageService.registrar()`, con tarea `image_generate` o `image_edit` y la columna nueva `images_count`. Ver el addendum F10 de ADR-004.
- **Cobro por imagen**, tarifa fija igual para los dos generadores. Ver el addendum F10 de ADR-012.

## Consecuencias

- **Todas las imágenes de Gemini llevan SynthID**, una marca de agua invisible. No afecta la publicación, y es lo honesto sobre contenido generado.
- **Texto dentro de la imagen.** El estilo por defecto pide "sin texto, letras ni logotipos" y el texto vive en el caption. El bake-off mostró que Gemini sí escribe bien cuando se le pide, así que si el creator lo pide explícitamente, se le deja. Plantillas con overlay propio quedan fuera de F10.
- **Personas reales.** Ningún proveedor genera de forma confiable a personas específicas, y los dos pueden negarse. Eso se ve como un estado de la card, no como un error.
- **Revisar cuando:**
  - cambie la tabla de precios de alguno de los dos;
  - Flash Lite deje de meter marcas (volver a correr `pnpm --filter @presencia/api bakeoff:imagenes`);
  - o aparezca demanda de texto en imagen con plantillas.

## Addendum (2026-09-27, F10 PR3) — generar desde la card

- **El prompt que viaja se compone** (`images/image-prompt.ts`): lo que escribió el chat o el usuario, más el nicho de su Voz de marca, más el estilo por defecto **condicionado** ("si la descripción no pide otro estilo: fotografía natural…, sin texto ni logotipos"). Si el usuario pide "estilo ilustración", manda lo que escribió. La fila de `image_generations` guarda el prompt compuesto, no solo el del usuario.
- **El recorte a la proporción pedida vive en `images/image-fit.ts`**, fuera del adapter como decía el contrato: centrado y sin reescalar, con 2% de tolerancia. gpt-image 1024×1536 sale 1024×1280 para 4:5; Gemini (928×1152) pasa sin tocarse. El PNG recortado de gpt-image pesa ~3.3 MB, bajo el tope de 10 MB de publicación.
- **Medido con los generadores reales** (card de Facebook, 4:5, dos variantes en paralelo): Gemini cerró el trabajo en 26 s y gpt-image en 37 s, de click a card actualizada.
- **Para probar la card sin gastar:** `IMAGE_PROVIDER=fake` con `IMAGE_FAKE_DELAY_MS` (p. ej. 6000) deja ver y medir el estado "generando"; un prompt con `[bloquear]` simula la negativa del proveedor.

## Addendum (2026-09-28, F10 PR4) — editar e historial

- **Editar es la misma cola y el mismo candado que generar**, con `kind: "edit"`, **una** imagen y la elegida como referencia (`reference` del contrato, leída del storage en el worker). La fila guarda `instruction` y `parent_asset_id`, y la telemetría va como `image_edit`. Se cobra una imagen, a la misma tarifa (ADR-012).
- **El prompt de una edición dice qué NO cambiar** (`composeEditPrompt`): "conserva la composición, el encuadre y el sujeto; sin texto ni logotipos nuevos". Sin esa cola los generadores rehacen la escena entera.
- **La proporción de una edición es la de su imagen de partida**, llevada a la más cercana que usa la red (`nearestAspect`): una foto subida en 3:2 se edita como 16:9 o 1:1, no se deforma a 4:5.
- **Historial por card** (`GET /cards/:id/images`): todos los assets de la card con su origen (`assets` ⟕ `image_generations`), de la más vieja a la más nueva. Es lo mismo que Biblioteca (F12) va a necesitar para el linaje.
- **Texto alternativo** en `assets.metadata.alt`: las generadas nacen con la descripción de la card; una edición hereda el de su imagen de partida; `PATCH /assets/:id` lo cambia. Mandarlo a las redes sigue diferido.

## Addendum (2026-09-29, QA de F10 en prod)

- **El generador alternativo pasa a `openai:gpt-image-2`.** En el QA, gpt-image-1.5 entregó 2:3 para una card 4:5, y el recorte, junto con un prompt de "5 diapositivas", dejó una imagen cortada. gpt-image-2 acepta tamaños libres: el adapter le pide la proporción exacta (`EXACT_OPENAI_SIZES`: 1024×1280, 1536×864) y no hay recorte. En el mini bake-off (`docs/reference/bakeoff-imagenes/2026-09-29-0458-reporte-parcial.md`):
  - escribió exacto el texto que 1.5 fallaba;
  - cuesta ~$0.045 por imagen contra ~$0.064;
  - la contra: tarda 30–39 s contra 15–22 s.
    gpt-image-1.5 sigue soportado con recorte.
- **Encuadre seguro en todos los prompts** (`SAFE_FRAMING`): nada importante en los bordes, margen alrededor del sujeto y del texto, lo importante al centro. Así, si algo se recorta, es fondo. _Reemplazado en el PR D del pulido post-F12.7: el «margen» salía como paspartú; ahora son `FULL_BLEED` y `SUBJECT_SAFE` (último addendum)._
- **El copy del bloqueo ya no promete una regla que no existe.** Decía "el generador no permite logos ni marcas", y el QA mostró que sí los dibuja. Ahora: "El generador se negó a crear esta imagen (suele pasar con personas reales o contenido sensible)". Qué publica el creator, logos incluidos, es decisión suya; el estilo por defecto igual pide "sin logotipos".
  - **Actualizado (QA de F12 en prod, 2026-12-04).** El copy de hoy vive en un solo lugar, `GENERATION_NOT_DONE_COPY.blocked` (chat, Biblioteca, borrador y toast; Telegram dice lo mismo en `telegram.copy.ts`): "Suele pasar con personajes conocidos, personas reales o contenido sensible: descríbela sin eso". Suma personajes porque el QA lo pidió (Kuromi y Rick rechazados); sigue sin decir "marcas", por lo de arriba.
- **UI:**
  - **"Cambiar prompt"** en una card que ya tiene imagen: abre el mismo composer de una card vacía y genera desde cero. Las anteriores se quedan en versiones.
  - **"Ajustar esta imagen"** lleva la miniatura de la elegida, para que se vea sobre cuál se aplica.
  - **Se quitó el atajo "Sin gente".**

## Addendum (2026-09-29, F10.6 PR1) — estilos visuales

El QA de F10 dejó ver que el estilo lo decidía el chat: el `.describe` de `imagePrompt` pedía "qué se ve, dónde y con qué luz", y el modelo rellenaba con paletas y técnicas que nadie pidió ("acentos neón"). Ahora el estilo es del creator.

- **Catálogo único** en `packages/shared/src/image-styles.ts` (`IMAGE_STYLES`; desde el 2026-12-26 son 12, ver el addendum al final): 7 estilos (Fotográfico natural, Ilustración, Minimalista, Neobrutalismo, Bento grid, Glassmorfismo, Material) con nombre, descripción y "funciona bien para" (lo que ve el creator, del diseño de Claude Design) y el texto que se le pide al generador. Configuración, el chip del panel y la API leen del mismo arreglo.
- **Dónde vive:** `brand_voices.image_style` (null = Fotográfico natural). Se guarda con el PATCH de la Voz de marca que ya existía. No entra al prompt del chat.
- **El chat describe el qué.** Los `.describe` de `imagePrompt` piden sujeto, escena y composición, sin estilo, técnica, paleta ni luz. `composeImagePrompt(description, voice, style?)` agrega el estilo **condicionado**, como antes: "salvo que la descripción pida otro". Si el creator escribe "estilo acuarela", manda lo que escribió.
- **El estilo abre el prompt** y la descripción va después, marcada como "qué se ve". Con el estilo al final, Gemini lo perdía contra la escena: "un café en el centro de Mérida" salía foto aunque se pidiera minimalista o 3D. Lo mostraron las imágenes de ejemplo, no un test.
- **"Sin texto ni logotipos" se separó del estilo** (`NO_TEXT_NO_LOGOS`) y va con todos. Antes estaba pegado al texto de la foto, así que cambiar de estilo lo habría perdido. _Desde el PR D del pulido post-F12.7 ya no prohíbe: solo el texto y los logotipos que nadie pidió (`ONLY_REQUESTED_TEXT`)._
- **Estilo por imagen:** `POST /cards/:id/images` acepta `style` y el job lo guarda (`CardImageJob.style`). Sin `style`, se usa el de la voz. El chip "Estilo: X" del composer (F10.6 PR2) arranca en el estilo del último trabajo de la card o, si no hay, en el de la voz (`ImagesConfigDto.defaultStyle`), y lo manda siempre: "Regenerar" repite el estilo de la imagen aunque el default cambie después. Cambiar el chip no genera nada; aplica al siguiente click.
- **3D se sacó de V1** (estaba en el diseño). Con Gemini 3.1 Flash Image, las escenas de comida o de lugar salían como foto en tres versiones del texto, y en una hasta escribió "MÉRIDA" en la taza. Con persona y producto sí funcionaba, pero la galería no puede prometer un estilo que sale a veces. Vuelve cuando un generador lo entregue. Un `"3d"` ya guardado se lee como null (Fotográfico).
- **Ejemplos de la galería:** 28 imágenes fijas (7 estilos × escena base, comida, persona y producto) en `apps/web/public/assets/estilos/`, generadas **una vez** con el prompt compuesto real por `scripts/image-bakeoff/estilos.ts` (~$1.75 con Gemini 3.1 Flash Image). Si se cambia el texto de un estilo, se regeneran sus cuatro (`IMAGE_ESTILOS=neo pnpm --filter @presencia/api estilos:imagenes`): la galería tiene que mostrar lo que el creator va a obtener. Cada imagen deja su prompt exacto, el modelo y la fecha en `assets/estilos/manifest.json` (versionado), y el original en tamaño completo en `scripts/image-bakeoff/out/estilos/` (gitignored). Los originales de la primera tanda no se guardaron.

## Addendum (2026-09-30, F10.6 PR3) — carrusel: modelo y API

- **`content.slides` junto a `assetIds`, no en su lugar.** Cada slide es `{ id, imagePrompt?, assetId? }`, en orden; `assetIds` se deriva al escribir. Publicar y las vistas previas siguen leyendo `assetIds`. Una imagen suelta es un carrusel de uno (`slidesOf`, con un id fijo), así "agregar slide" conserva la imagen que ya estaba como portada, y quitar slides hasta dejar uno vuelve a imagen suelta.
- **Un trabajo, varios slides.** La card sigue teniendo un solo trabajo de imagen a la vez (el candado de F10). En vez de una espera por slide, un trabajo trae una fila de `image_generations` por imagen, cada una con su `slide_id`, y al cerrar cada slide recibe la primera imagen que salió para él (`finishImageJob` aplica `placeImage` sobre la fila bloqueada). Cada fila apunta a su slide por id, incluso la imagen suelta (`FIRST_SLIDE_ID`): si la card se vuelve carrusel o se reordena mientras genera, la imagen igual llega a su slide. Mientras corre un trabajo no se puede quitar ningún slide, porque quitar uno puede devolver la card a imagen suelta y la imagen, ya cobrada, se quedaría sin lugar. Agregar y reordenar sí se permiten: no cambian ids. Subir o elegir a un slide que no existe es 404.
- **Cobro:** la portada genera dos variantes (4.7%) y cualquier otro slide una (2.3%), por decisión del founder. _Reemplazado en F10.7: una imagen por slide, la portada también._ Se cobra por imagen entregada, como siempre.
- **El prompt es del slide.** En un carrusel, "Generar" exige `slideIds` y cada imagen usa el `imagePrompt` de su slide (se edita con `PATCH /cards/:id/slides/:slideId`). El estilo es uno por trabajo.
- **Endpoints:** `POST /cards/:id/slides` (con tope por red, `NETWORK_MAX_IMAGES`), `PATCH /cards/:id/slides/:slideId`, `DELETE /cards/:id/slides/:slideId` y `PATCH /cards/:id/slides/order` (una permutación completa; si el carrusel cambió en otra pestaña, 409). Subir (`?slideId=`), elegir (`slideId`) y ajustar (`slideId`) apuntan a un slide; sin él, a la portada.
- **Las versiones de texto no incluyen `slides`**, igual que no incluyen `assetIds`: restaurar el texto no cambia imágenes que costaron cuota.
- **Pendiente:** los topes por red se confirman contra los openapi de PostFast y Upload-Post al publicar (PR6); las tools del chat no ven `slides` hasta PR5.

## Addendum (2026-09-30, F10.6 PR4a) — el carrusel en el panel y el recorte

- **Una proporción por carrusel** (`content.slidesAspect`, "Recorte: 4:5 / 1:1"): Instagram recorta todo el carrusel a la del primer slide, así que se elige una para todos. En un carrusel, generar usa esa y no la del body.
- **Recortar hace copias, siempre desde la original:** `PATCH /cards/:id/slides/aspect` recorta al centro (`fitToAspect`) las imágenes que no están en la proporción y pone la copia en su slide. Cada copia guarda de dónde salió (`assets.metadata.croppedFrom`), y un recorte posterior parte de ESA original: 4:5 → 1:1 → 4:5 regresa a la original en vez de cortar dos veces. Lo que ya se ve en la proporción no se copia. No mientras corre un trabajo de imagen (se revisa otra vez con la card bloqueada). El recorte libre arrastrando queda en backlog.
- **Todo lo que entra a un carrusel respeta su proporción:** al volverse carrusel, la proporción sale de la imagen que ya tenía (la portada), no de la primera de la red. Subir a un slide guarda la original y coloca una copia recortada. "Ajustar" y los slides que genera el worker usan la proporción que el carrusel tenga en ese momento.
- **El panel reutiliza las piezas de imagen de siempre.** El slide elegido muestra el composer, las versiones, "Ajustar" y el texto alternativo, con acciones apuntadas a ese slide (`CarouselActions.mediaFor`). El precio que anuncia es el del slide: 4.7% la portada, 2.3% los demás. Mientras otro slide genera, los demás esperan (la card tiene un trabajo a la vez).
- **Reordenar:** arrastrar con mouse, o las flechas del slide elegido (teclado y touch, donde el drag de HTML5 no existe).
- **"Generar las que faltan":** los slides con prompt y sin imagen, en un solo trabajo, con el precio sumado a la vista antes del click.

## Addendum (2026-09-30, F10.6 PR4b) — vistas previas con varias imágenes

La vista previa acomoda las imágenes como cada red (`PreviewMedia`): Instagram de una en una, con flechas, puntos y "1/5", en un hueco fijo con la proporción del carrusel y las demás precargadas; Facebook y LinkedIn con una grande y el resto en fila ("+N" en la última visible); X en mosaico de hasta 4 en un marco 16:9; Threads en una tira que se desliza. Fiel en disposición, no en píxeles. La card compacta del chat marca "1/5" en la miniatura de un carrusel.

## Addendum (2026-09-30) — lo que de verdad cuesta una imagen, y el panorama

- **Una imagen 4:5 de Gemini 3.1 Flash Image cuesta ~$0.095, no $0.067.** _Era falso: cuesta ~$0.068 (addendum del 2026-12-26)._ Google cobra por tokens de salida ($60/M), y la 4:5 (928×1152) sale en ~1,580 tokens contra los 1,120 del 1K cuadrado de su tabla. Lo midió `pnpm --filter @presencia/api gasto` sobre `ai_usage_events` (ver `docs/how-to/ver-el-gasto-en-modelos.md`). Los precios viven en `apps/api/src/ai/model-prices.ts`.
- **Panorama de modelos al 2026-09-30:** `docs/reference/modelos-de-imagen-2026-09.md`. Nano Banana 2 ya no está en la frontera calidad/precio. Grok Imagine Image 2.0, MAI-Image-2.6 y Muse Image entran al próximo bake-off (backlog "Modelo principal + fallbacks").

## Addendum (2026-10-04, F10.6.1 PR3) — versiones por slide

En el recorrido de F10.6, cada slide mostraba "Versiones · 18": la tira traía todas las imágenes de la card, de todos los slides, y no se sabía cuáles eran de cuál. Ahora cada imagen guarda su slide (`assets.slide_id`, migración 0044) y la tira de un slide muestra solo las suyas.

- **Por id del slide, no por posición.** El id no cambia al reordenar ni al volverse carrusel (la imagen suelta ya era `FIRST_SLIDE_ID`), así que mover un slide a portada se lleva su historial. Se descartó filtrar por posición: reordenar habría cambiado de quién es cada versión.
- **Dónde se anota.** Lo generado y lo editado copian el `slide_id` de su fila de `image_generations`, que ya lo tenía desde F10.6 PR3. Lo subido lleva el slide al que se subió; sin slide, la portada. Un recorte lleva el slide de la imagen que reemplaza, y su original, el mismo.
- **Lo de antes.** El backfill llena lo que se puede deducir: desde las generaciones, desde dónde está puesta hoy cada imagen, y entre recorte y original. Lo que queda es historial de imagen suelta de antes de F10.6, y va a `FIRST_SLIDE_ID`, el id que esa imagen conserva al volverse carrusel; en un carrusel que nació carrusel, a su portada de entonces. Se ancla a un **id**, no a "la portada de hoy": la primera versión de esta regla dejaba el null y lo asignaba a la posición 0, y reordenar le pasaba el historial de la imagen original a otro slide (lo encontró el `/code-review`). Nada desaparece de la vista.
- **Siempre la imagen actual.** Aunque no sea "del slide" (alguien la eligió de otro lado), la tira la incluye para poder marcarla como la elegida.
- **Un recorte no es una versión nueva (F10.6.2).** Una imagen y sus recortes de proporción (`croppedFrom`, que el DTO ya expone) ocupan una sola miniatura: la que el slide tiene ahora; si no, la más reciente en la proporción del carrusel (el DTO trae `width`/`height`; elegir una versión no recorta, así que una de otra proporción quedaría mal puesta); si no, la más reciente. Antes, cambiar 4:5 ↔ 1:1 sumaba una versión por slide.
- La regla vive en `versionsOfSlide` (web, con su test) y la API solo agrega `slideId` a `CardImageVersionDto`: el historial completo de la card sigue disponible para Biblioteca (F12).

## Addendum (2026-10-05, F10.7 PR1) — una respuesta sin imagen no se repite

Desde `ai` 7.0.1xx, `generateImage` vuelve a llamar al modelo cuando responde sin imagen, salvo que el proveedor la marque `isRetryable: false` (Google lo hace solo con su filtro de contenido). Eso habría cambiado dos reglas de este ADR sin decidirlo: un bloqueo que Gemini no marca como filtro se cobraría hasta tres veces, y la respuesta vacía sin señal —que es del usuario reintentar— la repetiría el adapter. El middleware que ya guardaba el usage marca toda respuesta sin imagen como no reintentable. Los errores de API (red, 5xx) siguen con los reintentos del SDK, como antes; F10.7 los reemplaza por la cadena de respaldo.

## Addendum (2026-10-06, F10.7 PR4) — dos proveedores nuevos y el bake-off

- **xAI** (`XAI_API_KEY`) y **OpenRouter** (`OPENROUTER_API_KEY`) entran a `PROVIDERS` (ADR-004).
  - xAI usa el provider oficial del AI SDK.
  - OpenRouter usa un `ImageModelV4` propio (`ai/openrouter-images.ts`), armado contra su openapi.
  - OpenRouter es solo de imágenes: en una variable de texto, `env.ts` truena.
- **Cómo se pide cada imagen vive en un solo lugar:** `images/image-models.ts` decide la proporción, el tamaño y la resolución de cada generador.
  - **Resolución:** 1K en todos, cada proveedor a su manera. Google recibe `imageConfig: { imageSize: "1K" }`, que el SDK junta con la proporción.
  - **4:5:** Grok y MAI no la tienen, así que se les pide 3:4 (la más cercana que es más alta) y el recorte de `image-fit` quita ~6% de arriba y de abajo.
  - Pedir 1:1 habría recortado 20% de los lados. El encuadre seguro deja fondo en los bordes para eso.
- **Bloqueo.** Un 400 o 403 cuyo texto habla de moderación cuenta como bloqueo en cualquier proveedor (antes, solo el 400 de OpenAI). xAI y OpenRouter no documentan un código propio.
  - Solo palabras de moderación (`moderation`, `flagged`, `content policy`, `safety system`). Un "not allowed" o un 403 de permisos es configuración, y mostrarlo como "pide otra cosa" lo escondería: lo encontró el `/code-review`.
  - **Grok y MAI van por familia**, no por versión: un alias o la versión siguiente heredan el 3:4 en vez de pedir 4:5 y fallar todas las imágenes del feed.
  - Lo que no se reconozca queda como error. Tampoco dispara respaldo, porque es un 4xx: solo cambia el texto de la card.
- **El crudo que se guarda es el del modelo**, no el de `generateImage`. Al juntar llamadas, el SDK solo conserva `images` de cada proveedor y se perdía el costo en dólares que reporta OpenRouter.
- **El bake-off de F10.7** (`scripts/image-bakeoff/run.ts`):
  - **Modelos:** Grok Imagine 2.0, Muse, MAI-Image-2.6, Nano Banana 2 (control) y gpt-image-2 (el alternativo de hoy).
  - **Prompts:** los 8 de F10 más 2 ediciones, más "tiendita sin logotipos" y "pizarrón en español". Las de texto van sin componer, porque el prompt compuesto siempre pide "sin texto".
  - **Prompt compuesto real.** Usa `composeImagePrompt`/`composeEditPrompt`, no el estilo fijo de F10: así mide lo que de verdad le llega al generador.
  - **Dos variantes por prompt**, como la card.
  - **Imágenes recortadas** a la proporción de la card, como las vería el creator.
  - **Costo por imagen:** el reportado por el proveedor si lo hay, si no `model-prices.ts`.
  - **Galería a ciegas** (`out/<corrida>/index.html`): por prompt, los modelos en columnas barajadas con calificación 1–5 y nota; "Revelar modelos" y "Copiar resultados" en JSON.
- La decisión sale del bake-off y va en el PR5 de F10.7. Panorama actualizado: `docs/reference/modelos-de-imagen-2026-09.md`.

## Addendum (2026-10-06, F10.7 PR5) — la cadena de respaldo de imagen

- **`AI_MODEL_IMAGE` es una cadena**, como las de texto (ADR-004) pero sin `@esfuerzo`. El primero es el principal. `AI_MODEL_IMAGE_ALT` siguió siendo de un solo modelo hasta el PR6, que la volvió obsoleta.
- **`FallbackImageProvider`** (`images/fallback-image.provider.ts`) aplica la misma regla que la cadena de texto (`isFallbackError`). Desde F11 PR6, con el loop compartido `runFallbackChain` (`ai/fallback.ts`), el mismo de la transcripción:
  - cae al siguiente con 5xx, 408, 409, 429, sin saldo, red o timeout;
  - un reintento por generador antes de pasar al siguiente, salvo tras un timeout;
  - **un bloqueo nunca pasa al siguiente**: probar con otro generador una imagen que uno se negó a dibujar sería esquivar la moderación.
- **Plazos.** Cada intento espera hasta 120 s: gpt-image puede tardar ~2 min en una edición, y lo que se corta es un generador colgado (Gemini llegó a 131 s). La cadena entera tiene un presupuesto de 220 s, por debajo de los 240 s del trabajo y con margen para guardar.
  - Cada intento recibe lo que quede del presupuesto, y no se empieza uno con menos de 10 s.
  - Sin ese tope, una cadena larga terminaba después de que el trabajo venció: la imagen se pagaba y no se mostraba. Lo encontró el `/code-review`.
  - Cada eslabón corre con `maxRetries: 0`: reintenta la cadena, que además sabe cuándo cambiar de generador.
- **El alternativo también pasa por la cadena**, de un solo eslabón: mismo plazo y mismos reintentos, sin importar qué botón se apretó.
- **Un 400 que llega justo cuando vence el plazo es la respuesta real del proveedor**, no un timeout. Si se tomaba por timeout, caía al siguiente generador: era esquivar la moderación por una carrera. La cadena de texto tenía la misma carrera y se corrigió igual (`timedOutWith`, `ai/fallback.ts`).
- **Un solo código para las dos cadenas.** `FallbackExhaustedError`, `isFallbackError`, el timeout, la caída simulada y el parser de `AI_FALLBACK_SIMULATE` viven en `ai/fallback.ts`.
- **Un error que no es caída de un respaldo** se lanza con lo que pasó antes. Sin eso, el log decía que falló el principal cuando el que falló fue el respaldo.
- **Quién dibujó.** El resultado trae `ran`. Con eso, `ai_usage_events` registra el que corrió, con `fallback_from` y `provider_raw.attempts`. `image_generations.provider`/`model` se escriben con el pedido y se corrigen al liquidar, también cuando la imagen se dibujó pero no se pudo guardar.
- **Verificado en el navegador:** con `IMAGE_PROVIDER=real`, `AI_MODEL_IMAGE=google:gemini-3.1-flash-image,openai:gpt-image-2` y `AI_FALLBACK_SIMULATE=google`, la card recibió sus dos variantes de gpt-image-2, y las filas dicen `fallback_from=google:gemini-3.1-flash-image` con 2 intentos.
- **Mientras llega el bake-off,** prod puede usar ya `google:gemini-3.1-flash-image,openai:gpt-image-2`: el generador de hoy, con respaldo. El orden final lo decide el bake-off.

## Addendum (2026-10-06, F10.7 PR6) — "Probar con otro generador" sale de la misma lista

- **Una sola variable.** `AI_MODEL_IMAGE` es la lista de generadores: el primero es el principal, y "Probar con otro generador" ofrece los demás. `AI_MODEL_IMAGE_ALT` queda obsoleta.
  - Si un despliegue todavía la tiene, entra segunda en la lista con un aviso en el log, en vez de no arrancar (`imageGeneratorIds`).
- **El generador N es una cadena que arranca en N** y sigue con los demás en orden. Elegir el 3 es "empieza por el 3", no "solo el 3": si está caído, igual responde alguno. Un bloqueo de contenido sigue sin pasar al siguiente.
- **Contrato.**
  - `generator: 1..N` en generar y editar.
  - `ImagesConfigDto.generatorCount` en vez de `alternateAvailable`: el navegador sabe cuántos hay, nunca cuáles son.
  - `CardImageJob.generator` guarda cuál se pidió.
  - El `provider: "primary" | "alternate"` de antes se sigue aceptando en las requests (para las pestañas que quedaron abiertas durante un deploy) y se lee en los trabajos guardados (`requestedGenerator`, `jobGenerator`).
- **`image_generations.provider_slot` guarda la posición** (`"1"`, `"2"`…). Las filas de antes dicen `primary`/`alternate` y se leen como 1 y 2. Sin migración: la columna ya era texto.
- **UI.**
  - Con dos generadores no cambia nada: "Probar con otro generador" en el menú de la imagen y "Con otro generador" en el composer.
  - Con tres o más, el menú lista "Probar con el generador 2, 3…" y el botón del composer abre la lista ("Generador 2, 3…"). Por número y no por nombre de modelo: el creator no necesita saberlo, solo que son miradas distintas.
  - Es el mismo componente `Menu` que ya existía, sin patrón visual nuevo: no pasó por Claude Design.

## Addendum (2026-10-06, F10.7) — el bake-off no paga dos veces la misma imagen

Idea de Jose: si una imagen ya se generó, no hay por qué volver a pagarla.

- **Caché** (`scripts/image-bakeoff/cache.ts`, en `out/cache/`, sin versionar). Cada imagen se guarda con su huella: modelo, prompt exacto, cómo se pide (`imageCallOptions`: proporción real, tamaño, calidad), variante y, en una edición, la imagen de partida: su huella más el hash de sus bytes originales (no los del recorte, que cambian con la versión de sharp; y no solo la huella, porque una base regenerada con `IMAGE_BAKEOFF_FRESH` la conserva y la edición vieja saldría del caché junto a una base que no es la suya). Si la huella existe, se reusa sin pagar, con su fecha en el reporte. Los bloqueos también se guardan: re-correrlos cobraría otra vez la entrada. El reporte separa "Costo de las imágenes" de "Pagado en esta corrida", y la latencia mediana es solo de lo generado en la corrida. `IMAGE_BAKEOFF_FRESH=1` fuerza imágenes nuevas.
- **Por qué no sirven las imágenes de F10:** se generaron con el prompt viejo, sin el encuadre seguro, sin el estilo compuesto y con otra redacción de "sin logotipos". Una huella que no coincide es otra prueba, y compararlas sería injusto justo en lo que más importa (logos y encuadre). Las pruebas del 2026-10-06 sí usaron el prompt actual y se sembraron en el caché: NB2 marquesitas, su edición y pizarrón; gpt-image-2 marquesitas y pizarrón.
- **Variantes por modelo:** dos para los candidatos (Grok, Muse, MAI) y una para los dos conocidos (NB2 y gpt-image-2), que están de referencia. Nano Banana 2 es el más caro (~$0.095 en 4:5). Para no romper lo ciego, la galería muestra a todos una sola imagen por prompt; la segunda variante de los candidatos, y las medidas, el costo y la fecha del caché (que delatarían al modelo), aparecen al revelar.
- La corrida completa de F10.7 sale en ~$3.30, en vez de ~$5, y una nueva corrida solo paga lo que cambió.
- `scripts/image-bakeoff/prompts.ts` separa los prompts de `run.ts`, para que el caché y cualquier script de mantenimiento calculen la misma huella.
- **Corregido de paso:** el resumen del reporte había perdido el `$` de los costos. El código del bake-off no tenía el error: lo metió el script con el que apliqué los cambios del review del PR4, porque `String.replace` toma `$$` como un `$` literal en el texto de reemplazo. Lo encontré al volver a tocar esa línea. Además, la carpeta y el reporte de cada corrida llevan segundos en el nombre: dos corridas parciales en el mismo minuto chocaban.

## Addendum (2026-10-07, F10.7) — el resultado del bake-off: gpt-image-2 principal, Nano Banana 2 de respaldo

```
AI_MODEL_IMAGE=openai:gpt-image-2,google:gemini-3.1-flash-image
```

La evidencia está en `docs/reference/bakeoff-imagenes/2026-10-07-040055-reporte.md` (primera ronda, los cinco modelos) y `2026-10-07-045433-reporte.md` (segunda ronda y resultado combinado). Jose calificó las dos a ciegas.

- **La hipótesis de entrada no se sostuvo.** Grok Imagine 2.0 iba a ser el principal y quedó cuarto (2.92): bloqueó el gym y el cenote con una persona, justo los casos de coaches y turismo, y no supo dibujar una marquesita.
- **MAI-Image 2.6 queda descalificado para el sureste.** El filtro de Azure (`DallEBlockList`) rechaza la palabra "Mérida": el mismo prompt con "Yucatán" sí generó. Con el beachhead en Mérida, más de la mitad de los posts saldrían bloqueados.
- **Muse** no bloqueó nada y cuesta $0.01, pero el 30% de sus imágenes salió mala (2 o menos).
- **Nano Banana 2 y gpt-image-2 empatan en calidad** (4.15 y 4.10 en 20 imágenes cada uno). Se desempata por lo demás:
  - **Costo:** gpt-image-2 cuesta la mitad ($0.047 contra $0.095). _El de Nano Banana 2 era ~$0.068 (addendum del 2026-12-26): seguía siendo más caro, no el doble._
  - **Logotipos:** Nano Banana 2 metió marcas de terceros en las tres imágenes con producto, y gpt-image-2 en ninguna. Para un creator que publica con su nombre, una marca ajena es un riesgo, no un detalle.
  - **Velocidad:** gpt-image-2 tarda 33 s contra 9 s. Pesa menos que lo anterior: en la decisión de 2026-09-30, Jose priorizó calidad y precio sobre velocidad.
  - **El reparto de fuertes:** Nano Banana 2 es mejor con personas y gpt-image-2 con texto en español y producto. Por eso Nano Banana 2 es el segundo de la lista: respaldo si OpenAI se cae, y la mirada complementaria de "Probar con otro generador".
- **Se descartó una tercera entrada.** Ningún tercer modelo pasó la prueba, y con dos generadores la UI se queda como estaba: un solo botón.
- **Lo que no resuelve ningún modelo:** la marquesita y el taco de cochinita salieron mal en todos. Es conocimiento regional que el modelo no tiene, y se ataca en el prompt (el chat describiendo el antojito), no cambiando de generador.
- **El bake-off ahora califica cada imagen sola.** La galería pone una columna por imagen, barajadas, y `IMAGE_BAKEOFF_GALLERY_VARIANTS` limita qué variantes entran, para una segunda ronda que no repita lo ya calificado. Antes se calificaba por modelo, con todas sus variantes juntas; eso medía "la mejor de dos", y con una imagen por clic (abajo) la métrica correcta es cada imagen. Una sola muestra por modelo engañaba: gpt-image-2 sacó 3.70 en su primera variante y 4.50 en la segunda.
- **Bloqueos de MAI reconocidos como bloqueo** (`BLOCKED_BODY` en `ai-sdk-image.provider.ts`): "content blocked … 'DallEBlockList'" y "violated mainline safety policies" llegan como 400. Antes ya no disparaban respaldo, pero el creator veía un error genérico en vez de "pide otra cosa".
- **Siguiente, en su propio PR:** una imagen por clic en vez de dos variantes (decisión de Jose del 2026-10-07), y el generador alterno con su fuerte en la UI ("Personas y realismo") en vez de "Generador 2", sin nombrar el modelo. Hecho: ver el addendum siguiente.

## Addendum (2026-10-07, F10.7) — una imagen por clic, y el generador alterno dice para qué es mejor

Dos decisiones de Jose tomadas con el bake-off a la vista.

- **Una imagen por clic, no dos variantes.** `IMAGES_PER_GENERATION = 1` (`@presencia/shared`) reemplaza a `IMAGE_VARIANTS_PER_GENERATION = 2`, y aplica a la imagen suelta y a cada slide de un carrusel, portada incluida.
  - **Por qué:** el creator ya no paga una segunda imagen que no pidió. Si no le gusta, "Regenerar" saca otra con el principal y "Probar con otro generador" pide al alterno. Un click cuesta lo mismo que una edición: 700 unidades, ~2.3% del plan Creator. La tarifa por imagen no cambió, así que no se sube la versión de la rate card (ADR-012).
  - **El techo de gasto por creator no baja.** La cuota sigue alcanzando para las mismas imágenes al mes. Lo que baja es el consumo real, porque cada imagen se pide a propósito.
  - Las cards de antes, con dos variantes, siguen igual: las dos quedan en la tira de versiones.
  - **Un trabajo con varias imágenes sigue existiendo:** son los slides de un carrusel. Ahí sigue valiendo que si una falla, las otras se entregan y solo esas se cobran.
- **El generador alterno dice para qué es mejor, sin nombrar el modelo.**
  - `generatorStrength` (`images/image-models.ts`) es un dato del modelo, por id exacto (con sus snapshots fechados) y no por familia como `WITHOUT_4_5`: un fuerte medido no se hereda, `gpt-image-2-mini` no es `gpt-image-2`. Sale de un bake-off a ciegas:
    - Nano Banana 2, "Personas y realismo": el gym y el cenote del bake-off del 2026-10-07.
    - gpt-image-2, "Uso general".

    Un modelo que no pasó por un bake-off no tiene fuerte, y la UI dice lo de siempre.

  - `ImagesConfigDto.generatorStrengths` viaja por posición, sin ids de modelo. `generatorCount` se queda para las pestañas abiertas durante el deploy.
  - **En la UI** (copy elegido por Jose):
    - En el menú ⋯ de la imagen, "Probar con otro generador" lleva debajo una línea gris: "Mejor para personas y realismo".
    - En el composer, el botón "Con otro generador" lleva el mismo texto en el tooltip.
    - "Regenerar" siempre usa el principal, así que el principal no lleva etiqueta.
    - Es el mismo `Menu` con una línea secundaria en tokens, sin patrón visual nuevo.
  - **El fuerte es del generador pedido.** Si ese está caído y dibuja un respaldo de la cadena, la etiqueta no cambia. Era la misma regla de "el respaldo es invisible"; desde el 2026-12-26 la imagen sí dice quién la hizo (último addendum).

## Addendum (F12 PR5, 2026-11-18) — la tira y la edición con imágenes de Biblioteca

Con "Usar de Biblioteca" (ADR-011, addendum F12 PR5) una card puede mostrar una imagen que nació en otra card o en ninguna. Lo que cambia aquí:

- **El historial de la card (`GET /cards/:id/images`)** son las imágenes que nacieron en ella más las que trajo (`card_asset_picks`). Una traída llega con el `slideId` del slide de ESTA card al que entró, no el de su asset (que es de la card donde nació: con `FIRST_SLIDE_ID` como id fijo de la portada, la de otra card se habría colado en la tira de la portada de esta), y con `createdAt` = cuándo entró, para que la tira la ponga donde el creator la trajo y no al principio. El DTO no cambia de forma. `versionsOfSlide` y `groupCrops` siguen igual: un recorte nacido aquí se agrupa con su original traída por `croppedFrom`.
- **Elegir desde la tira** acepta cualquier imagen de ese historial. Antes exigía `asset.card_id = card`, que ya no dice "es de esta card".
- **Ajustar con IA una imagen traída** funciona igual que con una propia: la referencia sale del contenido de la card (la que está puesta), así que estar puesta basta. La edición nace en esta card con `parent_asset_id` apuntando a la imagen de la otra: el linaje de Biblioteca la muestra como hija, y la card de origen no se entera. El lock de `findForUse` sobre el padre antes de la card se queda.

## Addendum (F12 PR10a, 2026-11-30) — la imagen suelta: generar sin card

"Generar imagen" en Biblioteca (lore doc de Biblioteca §4) dibuja una imagen que no nace en ninguna card. Hasta aquí todo el trabajo de imagen vivía en la card: su `image_job` era el candado contra el doble click, el estado que ve el panel, la puerta del cobro (`isImageJobCurrent`) y el aviso al stream. Sin card hay que poner cada una de esas piezas en otro lado. Lo que se decidió:

- **Dónde se pidió: `image_generations.origin`** (`card` | `library`, migración `0073`, texto con check y no enum: el chat del PR 11 lo amplía cambiando el check). Es lo único que sobrevive a los borrados: `card_id` y el `chat_id` del asset son `SET NULL`, y sin esto una suelta no se distinguía de una imagen cuya card y cuyo chat se borraron. Biblioteca lo lee como `bornInLibrary` y la celda dice "Generada en Biblioteca".
- **El estilo se guarda en la fila** (`image_generations.style`). En una card también vive en su `image_job`; la suelta no tiene otro lugar, y el modal lo muestra al reabrirse.
- **El candado es un índice único parcial**, `image_generations_suelta_en_vuelo ON (user_id) WHERE origin = 'library' AND status = 'pending'`: una suelta en vuelo por usuario (decisión con Jose). El insert va con `ON CONFLICT DO NOTHING` contra ese índice, y el que pierde contesta la que ya va, sin error ni segundo cobro: doble click, dos pestañas y recargar ven la misma. Mismo patrón que `trend_refreshes_en_vuelo` (ADR-012).
- **El estado son las filas del lote.** `pending` y viva → generando; `succeeded` con asset → lista; `blocked`; `failed`. Una pendiente más vieja que `IMAGE_JOB_STALE_MS` se muestra fallida aunque nadie la haya liquidado, la misma regla que la card. El siguiente pedido la liquida como "se dio por muerta" antes de insertar, para que una pendiente muerta no ocupe el candado para siempre. Una sola función (`toLibraryGeneration`) arma lo que ve el navegador, para el POST, el GET y el stream.
- **El worker se guía por las filas, no por el payload.** El job lleva `{ userId, cardId: null, batchId }`, pero `run` lee el lote y decide por `origin`: las filas son la verdad de dónde se pidió. Un job de antes del deploy (`origin` = `card` por default) sigue el camino de siempre.
- **Dibujar y cobrar es una sola ruta.** `generateOne` ya no recibe la card sino un destino (`ImageTarget`): dónde nace el asset (card y chat, o ninguno), la proporción ya resuelta, el texto alternativo (la descripción, como en una card) y la puerta del cobro. La de la card sigue siendo `isImageJobCurrent`; la de la suelta es la fila bloqueada (`FOR NO KEY UPDATE`), todavía pendiente y viva. Las pruebas de la card no cambiaron una aserción: son la red de seguridad del refactor.
- **Proporción:** las tres de `IMAGE_ASPECT_RATIOS`, sin red que las acote. **Generador:** el principal; el modal no ofrece el alterno. (Cambió después del QA de F12: ver el addendum "la imagen suelta elige generador".)
- **El aviso al stream es por lote** (ADR-006, addendum F12 PR10a): la card avisa por su canal porque el trabajo vive en ella; la suelta avisa por `image_batch_changed` en cada transacción que la cambia (pedir, liquidar, darla por muerta).

Fuera, a propósito: `chat_id` y una llave de idempotencia por pedido (`request_id`) en `image_generations`. Los necesita el PR 11 (la imagen propuesta en el chat, cuyo artefacto es la llave); con una sola suelta en vuelo, Biblioteca no.

**Despliegue:** app y worker se reinician juntos. Un worker viejo que reciba `cardId: null` no encuentra card y deja la fila pendiente hasta que vence: no cobra, pero la imagen no sale.

## Addendum (F12 PR11a-1, 2026-12-02) — la suelta que se pide desde el chat

El asistente puede **proponer** una imagen suelta en el chat (lore doc de Biblioteca §4 y §9.2): la descripción y la proporción, y el creator da clic en "Generar" cuando quiera, aunque sea días después. La propuesta en sí (la tool, su bloque y lo que ve el modelo) llega en el PR 11a-2 con su addendum de ADR-026. Este PR solo deja listo el motor: el clic de la propuesta es otra suelta, con dos diferencias.

- **`origin = 'chat'`**, con `chat_id` (`SET NULL`) y `request_id` en la fila (migración `0074`, solo expand; el check de `origin` se amplía sin tocar filas). `request_id` es la llave del artefacto: el `proposalId` que genera la tool al proponer, no el `toolCallId`, porque ese id lo pone el proveedor y no garantiza ni formato ni unicidad entre proveedores. Un check (`image_generations_chat_request`) exige `request_id` en las del chat. **No** exige `chat_id`: el `SET NULL` al borrar el chat lo vacía, y un check que lo pidiera haría fallar el borrado del chat.
- **El candado es por propuesta, no por usuario.** `image_generations_propuesta_en_vuelo ON (user_id, request_id) WHERE origin = 'chat' AND status = 'pending'`. El diseño trae "Genera la que te guste, o las dos": dos propuestas del mismo chat pueden ir en vuelo a la vez, y ninguna ocupa el candado de Biblioteca (ni al revés). El doble click y la otra pestaña sobre la **misma** propuesta chocan contra el índice y reciben la que ya va, antes del gate de cuota, igual que en Biblioteca. **Reintentar** es otra fila con la misma llave; `GET /api/chats/:chatId/image-generations` devuelve la más nueva por propuesta.
- **El dueño del chat lo verifica el servicio, no la FK.** Una FK confirma que el chat existe, no de quién es (no pasa por RLS: el mismo límite que `social_account_id` documenta en `rls.spec.ts`). `requestFromChat` y `chatGenerations` leen el chat dentro de la transacción del tenant y contestan 404 si no lo ve. La lectura es cruda en `ImageGenerationsRepository` (`chatIsOwned`): importar `ChatRepository` metía un ciclo de módulos.
- **Nace con su chat.** El destino (`looseTarget`) lleva el `chat_id` de la fila, así que el asset se guarda con él: Biblioteca la muestra con el título del chat y "Abrir en el chat" sin cambio en la web, y el uso (`ai_usage_events`) queda atribuido al chat. `bornInLibrary` sigue siendo solo `origin = 'library'`.
- **Sin estilo en el pedido.** En el chat no hay selector (spec §4): va el de la Voz de marca, y si el creator quiere otro lo dice en la descripción.
- **Un estado nuevo, `deleted`.** Una suelta que salió (y se cobró) y cuyo asset se borró después de Biblioteca dejaba de ser `done` y caía en `failed`. Para el modal de Biblioteca daba igual, porque nunca la volvía a ver; el bloque del chat, que vive para siempre, habría dicho "no se cobró" de algo que sí se cobró. Biblioteca no lo recibe nunca: su `current` solo trae pendientes y borrar no avisa por el stream.
- **Una sola ruta, como en el 10a.** `requestLoose` y `requestFromChat` comparten `startLoose`; lo único que cambia por origen es qué candado aplica (`LooseOrigin`). El worker y `generateOne` ya no preguntan por `library` sino por "no es card" (`isLooseOrigin`). `expireStaleLoose` liquida las dos.

De la review del PR:

- **Tope de 3 en vuelo por usuario** (`MAX_CHAT_IN_FLIGHT`). El candado por propuesta no limita cuántas: la llave la manda el navegador, así que un cliente podía pedir decenas a la vez, y como el gate de cuota no cuenta las que van en vuelo y el cobro sobregira al entregar, se pasaba de su cuota. La cuenta va dentro de la transacción del insert, detrás de un `pg_advisory_xact_lock` por usuario (sin él, pedidos simultáneos cuentan el mismo número). La cuarta es un 409 con copy. Biblioteca no entra en esa cuenta. Lo mismo se puede hacer hoy con varias cards a la vez; ahí no se tocó.
- **La propuesta en vuelo se busca dentro de su chat.** La misma llave mandada a otro chat ya no contesta la generación del primero; choca con el índice y es un 409.
- **Si el chat se borra mientras se dibuja, la imagen se queda sin chat.** El destino de la suelta del chat bloquea su chat (`FOR KEY SHARE`) dentro de la transacción del asset, antes que la fila de generación (el mismo orden del borrado: chat, luego su `SET NULL`). Si el chat ya no existe, el asset nace con `chat_id` null en vez de tronar contra la FK y tirar una imagen que el proveedor ya dibujó. La card tenía el mismo hueco con `card.chatId`; se cerró en la review del PR 14 (abajo).
- `expireStaleLoose` filtra con los dos predicados de los índices parciales (con OR), no con `origin <> 'card'`, para no recorrer la tabla en cada "Generar".

**Despliegue:** app y worker juntos, como en el 10a. Un worker viejo que reciba un lote del chat lo seguiría como card: sin card no hace nada, y la fila vence sin cobro. Mientras el 11a-2 no llegue, nadie pide una del chat.

## Addendum (F12 PR11b, 2026-12-03) — la directa del chat y "Generar" en Telegram

El asistente ya puede generar sin clic cuando el creator se lo pide (ADR-026, addendum F12 PR11b), y Telegram tiene su botón "Generar" (ADR-030, addendum F12 PR11b). Los dos piden con el mismo `requestFromChat` que el clic de la web: el mismo candado por propuesta, la misma cuota y el mismo tope de 3 en vuelo. **Sin migración:** la directa es otra suelta del chat con su `request_id`.

- **`latestForProposal(userId, chatId, requestId)`.** Lee la generación más nueva de una propuesta (`latestForRequest` en el repo: filtra por chat, `origin = 'chat'` y llave). La usan el reuso de la directa, el botón de Telegram y la entrega de la foto. (Post-F12 PR3: ahora es `currentForProposal`, que con versiones devuelve la elegida; ver su addendum.)
- **`requestDirect(userId, chatId, body, reuse, keepRequested)` nunca lanza.** La tool corre dentro del turno, y un error de cobro no debe tumbarlo. Devuelve:
  - `reused` si ya hay una generación en un estado de `reuse` (la tool dice cuáles: una directa nueva reusa `generating`, `done` y `deleted`; generar una propuesta anterior, solo `generating` y `done`);
  - `started` si la pidió. Si ya había una fila (falló o la rechazaron), pide otra: con la descripción y la proporción con que se pidió si `keepRequested` (generar una propuesta anterior: pudo editarse en la web antes del clic), o con lo que trae el modelo si no (la directa de una respuesta rehecha: reenviar el texto que el filtro ya rechazó no sirve);
  - `quota` con el 402 del gate y `full` con el 409 del tope (`ChatImageCapException`, desde la review del PR 14; antes cualquier 409 se reportaba como tope). El otro 409, "acaba de terminar", se relee: si ya va o ya está, es `reused`, y si no, `error`;
  - `error` con cualquier otra cosa, que se loguea.
- **`startedSinceMessage(userId, chatId, messageId)`.** Las llaves de las propuestas del chat con una generación en vuelo o entregada creada después de ese mensaje (`requestIdsSinceMessage`). Es la regla de una directa por mensaje cuando se rehace la respuesta (ADR-026, addendum F12 PR11b). Las que fallaron o rechazaron no cuentan: no se cobraron.
- **El generador de mentira** suma `[fallar]` (`FAKE_FAIL_MARKER`), que lanza como un proveedor caído. Sirve para probar el aviso de falla en Telegram; `[bloquear]` ya simulaba el filtro.

## Addendum (F12 PR14, 2026-12-04) — lo que encontró la review del rango

La review de la fase completa (#225–#244) encontró carreras que ninguna review por PR podía ver, porque cruzan PRs. Sin migraciones.

- **Una propuesta que ya salió se contesta, no se vuelve a pedir.** `startLoose` del chat buscaba solo la pendiente; una pestaña vieja (o sin stream) que todavía mostraba "Generar" dibujaba y cobraba otra vez la misma propuesta. Ahora `answerable` contesta también la más nueva si salió con su asset. Borrada, falló o rechazada sí piden otra, como antes.
- **El doble clic ya no choca con el tope.** El tope de 3 se contaba antes de volver a buscar la pendiente: con 2 en vuelo, el segundo clic de una propuesta veía la fila del primero como la tercera y daba el 409 del tope. Ya con el advisory lock, primero se busca la de esa propuesta y después se cuenta.
- **El 409 del tope tiene su clase** (`ChatImageCapException`): `requestDirect` le dice "tope" al modelo solo con ese.
- **El chat se bloquea al insertar la fila** (`lockChat`, `FOR KEY SHARE`): un chat borrado entre el chequeo de dueño y el insert daba un 500 por la FK; ahora es el 404 de siempre.
- **La imagen de una card también bloquea su chat al guardarse**, como la suelta: chat, card, asset. Antes, borrar el chat a media generación tiraba la imagen que el proveedor ya dibujó.
- **Una card borrada mientras su trabajo esperaba en la cola** liquida sus filas (`la card ya no existe`) en vez de dejarlas `pending` para siempre.
- **`requestIdsSinceMessage` ignora las pendientes vencidas** (`staleBefore`): una que murió sin cobrarse ya no cuenta como "otra imagen de este mensaje".

Visto y diferido a backlog (Jose, 2026-12-04): `startedSinceMessage` cuenta también los clics del creator en otras propuestas después de su mensaje, así que rehacer la respuesta puede negar una directa con "una por mensaje". El costo es un clic en "Generar"; distinguir un clic de una directa pide marcar la fila (columna nueva).

## Addendum (post-F12 PR2, 2026-12-14) — la imagen suelta elige generador

Del QA de F12 en prod (2026-12-04): Jose quiere elegir generador también en la imagen suelta, como en el borrador. Es una elección creativa, no una salida para la moderación: ni el aviso de rechazo ni el asistente lo sugieren.

- **Contrato.** `generateLibraryImageBodySchema` y `generateChatImageBodySchema` aceptan `generator` (default 1, como la card). Sus tipos exportados son el `z.input` (sin `generator` = el principal), porque Telegram, la tool del chat y la web los arman sin pasar por el schema. `LibraryGenerationDto.generator` dice cuál se pidió, leído de `provider_slot` con `generatorOfSlot` (que se mudó a `library-generation.ts`; las filas `primary`/`alternate` siguen leyéndose como 1 y 2).
- **Motor.** `startLoose` usa el generador del body; `requireProvider` contesta 400 si no existe. `provider_slot` ya se guardaba por generador y `runLoose` ya lo leía: el worker no cambió. Sin migración.
- **Qué pide cada botón.** "Generar" pide el 1. "Reintentar" repite el de la que falló. "Con otro generador" ofrece todos menos el del botón de al lado (`OtherGeneratorButton.current`), así que tras un fallo con el 2 ofrece el 1.
- **Lo que no cambia.** La directa del chat y "Generar" de Telegram mandan sin `generator` (el 1). `requestDirect` con `keepRequested` (una propuesta anterior) repite lo que se pidió esa vez, también el generador. Un bloqueo sigue sin pasar al siguiente generador (addendum F10.7 PR5). Con la imagen lista, el bloque del chat no ofrece otra todavía: `answerable` contesta la que ya salió, y las versiones por propuesta son el PR siguiente.
- **Un generador que ya no existe.** Si el `.env` se acorta, el generador guardado de una fila puede no estar en la lista: «Reintentar» (`retryableGenerator`, shared) y la propuesta anterior del asistente caen al principal en vez de quedarse en un 400 sin salida (review de #249).
- **UI.** El botón vive en `components/images/OtherGenerator.tsx`, que comparten el composer de la card, el bloque del chat y el modal de Biblioteca (cada uno pasa sus clases). Es el mismo componente de F10.7, sin patrón visual nuevo: no pasó por Claude Design.

## Addendum (post-F12 PR3, 2026-12-15) — versiones en el bloque de imagen del chat

Cierra la serie del QA de F12: con la imagen ya lista, el bloque del chat ofrece **«Otra versión»** (el generador de la que se ve) y **«Con otro generador»**, y muestra la tira de versiones como el borrador. Decisiones de Jose (2026-12-15):

- **La elegida se guarda.** Migración `0075`: `image_generations.chosen_at` (nullable, expand puro). La elegida de una propuesta es la versión (fila `succeeded` con su asset vivo) con el toque más reciente, `greatest(chosen_at, settled_at)`: una versión nueva queda elegida sola, sin tocar el worker, y tocar una vieja en la tira (`POST chats/:chatId/image-generations/:generationId/choose`) le pone `chosen_at` y gana. Una borrada de Biblioteca sale de la tira.
- **Lo último que pasó manda.** Si el último intento (la fila más nueva) va, falló o lo rechazaron después del último toque, el bloque muestra ese estado, con la tira para volver a una que sí salió. Elegir una después lo regresa a "lista". La regla vive en una sola función pura, `proposalImages` (shared), que usan la API (lo que lee el modelo) y la web (`imageBlockState`).
- **El candado contra el doble cobro.** `startLoose.answerable` contesta la propuesta que ya salió (una pestaña vieja no cobra otra vez la misma). «Otra versión» y «Con otro generador» mandan `newVersion: true`, que salta solo esa guarda: la que va en vuelo se sigue contestando, y el índice `image_generations_propuesta_en_vuelo` sigue siendo el candado del doble clic. La directa, `requestDirect` y Telegram nunca lo mandan.
- **El GET.** `chats/:chatId/image-generations` trae, por propuesta, el último intento y todas sus versiones vivas (`forChat`; las fallidas viejas no). El stream no avisa cuando se borra una de Biblioteca: el store web quita de la tira, en cada GET, las versiones que ya no vienen.
- **Lo que lee el modelo.** La propuesta está "lista" si tiene alguna versión viva, aunque el último intento haya fallado (no debe decir "falló" de una imagen que el creator tiene). La línea suma cuántas versiones hay (si son 2 o más), que la descripción es la de la elegida, y cómo va el último intento si va o terminó mal después de ella. `EarlierProposal.generated` usa la elegida.
- **Lo que no cambia.** Telegram no tiene versiones (no escucha `image-batch`). Biblioteca: ahí cada imagen es independiente y su modal ya elige generador. `latestForProposal` pasó a `currentForProposal`: la que va en vuelo, si no la elegida viva, si no el último intento. Así la directa (`propuestaAnterior`) y "Generar" de Telegram reusan la elegida (y Telegram manda su foto) cuando el modelo la lee "lista", aunque la versión más nueva haya fallado o se haya borrado; antes cobraban otra (review del PR3). "Reintentar" del bloque sigue pidiendo otra: `startLoose.answerable` mira el último intento.
- **UI.** `VersionStrip` se mudó a `components/images/` y lo comparten la card y el bloque (items `{ id, assetId, label }`). En el bloque, «Otra versión» y «Con otro generador» van en una fila ghost bajo "Ver en Biblioteca / Descargar", como el botón del PR2. Sin patrón visual nuevo: no pasó por Claude Design.

## Addendum (F12.7 PR3, 2026-12-18): el estilo y el nicho son los de la voz del chat

`image_style` y el nicho que entran al prompt de imagen salían siempre de la Voz de marca del creator. Con voz propia por carpeta, la imagen de un cliente se dibujaba con el estilo y el nicho de la agencia.

- **De qué voz:** `BrandVoiceRepository.findForChat(chatId)`, la de la carpeta del chat donde nació la card o la propuesta, o la default. Cubre la card, la imagen suelta del chat y Telegram. Una imagen de Biblioteca, o una card cuyo chat se borró, usan la default.
- **`GET /images/config?chatId=`** devuelve el `defaultStyle` de esa voz. El cliente lo manda al generar (el chip arranca en él), así que uno equivocado no solo se vería mal: dibujaría mal. Por eso la web guarda un config por chat y los olvida todos al cambiar un estilo, mover un chat, crear o quitar una voz o eliminar una carpeta.
- **El estilo de la carpeta se elige en el editor de su voz**, con la misma galería de Configuración › Estilo visual. "Un estilo por carpeta" deja de ser un no-objetivo; por red sí lo sigue siendo.

## Addendum (pulido post-F12.7, 2026-12-20): la imagen del chat puede partir de otra

Jose adjuntó una foto en prod, pidió cambiarla y salió otra imagen, dibujada desde cero: el generador nunca recibía la foto. El motor ya sabía mandar una referencia (las ediciones de una card); ahora también la mandan las del chat. Cómo la nombra el asistente está en ADR-026, addendum de la misma fecha.

- **Migración `0083`** (solo agrega): `image_generations.reference_use` (`edit` | `inspire`, con check) y `reference_attachment_id` (a `message_attachments`, `SET NULL`, con índice parcial). Si la imagen de partida es una generada en el chat, va en `parent_asset_id`, que ya existía. El adjunto no se copia a `assets`: es de la conversación y muere con ella (ADR-011).
- **Dos usos.** `edit` cambia lo pedido y conserva lo demás: `kind = 'edit'` y el prompt de «Ajustar con IA» (`composeEditPrompt`). `inspire` hace otra escena con su estilo: `kind = 'generate'` y `composeInspiredPrompt`, donde manda la imagen y no el estilo de la Voz de marca (`style` queda null en los dos). Pide no agregar objetos que la descripción no menciona: con un nicho de tecnología, a una concha con chocolate le salían una laptop y una libreta.
- **Historial en Biblioteca: solo las ediciones** (Jose, 2026-12-20). Sale gratis de `kind`: `lineage` ya seguía solo `kind = 'edit'`. Una inspirada es otra escena, no una versión. La que parte de un adjunto no tiene con qué unirse.
- **Nunca se dibuja de cero en silencio.** "No tiene referencia" y "la tenía y se borró" son dos cosas distintas (`images/image-reference.ts`): `reference_use` con los dos ids en null es una referencia borrada. Al pedir es un **410** (`ImageReferenceGoneException`), sin fila ni cobro. Si se borra entre pedir y dibujar, el worker liquida `failed` antes de llamar al proveedor. Un 410 y no un 409, porque reintentar no lo arregla.
- **La resuelve el servidor en cada camino.** `requestFromChat` la lee del part guardado (`proposalOutput`) y, si su mensaje todavía no se guarda, de la última generación. Así la repiten «Generar», «Reintentar», «Otra versión», «Con otro generador» y el botón de Telegram sin que ninguno la mande. Solo la directa nueva la pasa, porque corre antes de que su mensaje se guarde.
- **`withReference`.** El bloque aparece mientras la respuesta se escribe. Un clic en ese momento no encontraría el part, y sin más se dibujaría de cero. La web avisa que su bloque parte de otra imagen (no de cuál), y el servidor contesta 409, "espera a que termine la respuesta".
- **Candados.** `startLoose` bloquea el chat, luego la imagen de partida (`FOR KEY SHARE`) y después las filas de generación: el mismo orden que borrar un chat y que borrar de Biblioteca.
- **El alt de una edición** es el de su imagen de partida, o la descripción del adjunto si ya la tiene; si no, ninguno. La descripción de una edición es la orden («quita el fondo»), no lo que se ve.
- **Fondo transparente: no.** La documentación de `gpt-image-2` y de Gemini 3.1 Flash Image no lo ofrece. «Quítale el fondo» sale sobre blanco liso y el asistente no promete un PNG recortado (Jose, 2026-12-20). Sumarlo es evaluar otro generador.

**Verificado** en la app con `gpt-image-2` (2026-12-20): la taza de la foto salió igual, sin el fondo; otra escena con su estilo; y una edición de una imagen generada, en su historial de Biblioteca. **Sin verificar:** Gemini como generador con una foto del chat (la key de dev no tiene saldo; con el generador 2 dibujó el respaldo, también con la referencia).

**Despliegue:** la `0083` antes de reiniciar app y worker, y los dos juntos: un worker viejo no conoce `reference_attachment_id` y dibujaría de cero una que parte de un adjunto.

## Addendum (pulido post-F12.7, PR C, 2026-12-20): un estilo para todo el carrusel

Jose quería cambiar el estilo de un carrusel completo, no slide por slide. Decidió **convertir cada imagen conservándola**, no regenerarla desde su prompt: una foto subida no tiene prompt, y regenerar cambia la escena.

- **Se midió antes de construir** (`pnpm --filter @presencia/api bakeoff:convertir`, reporte en `docs/reference/bakeoff-imagenes/2026-12-20-convertir-estilo.md`). Con `gpt-image-2`, 4 slides (uno era una foto de teléfono) y 3 estilos, salieron 12 de 12. Costaron $0.050–0.052 por imagen (~13.5k unidades por dólar, dentro de la banda de la tarifa) y tardaron 28–36 s. Neobrutalismo convierte bien, Ilustración cambia poco, y Bento no convierte: le pone una cuadrícula encima a la foto, porque es una composición y no una técnica. Jose dejó todos los estilos; los que no convencen se irán del catálogo.
- **Prompt** `composeStyleConvertPrompt(style)`: el `prompt` del estilo del catálogo, más «conserva la escena: sujeto, objetos, cuántos son, dónde está cada uno, encuadre y proporción; cambia solo la técnica». No lleva nicho ni encuadre seguro: la escena ya existe. Un estilo nuevo del catálogo entra solo.
- **Un trabajo de card con `kind: "restyle"`** (`POST /cards/:id/images/restyle`, `requestRestyle`). Sus filas son ediciones (`image_generations.kind = 'edit'`, sin migración), una por slide con imagen, cada una con **su** `parent_asset_id`. Por eso `startJob` ya no recibe un padre por trabajo: lo lleva cada imagen, y los candados (`findForUse`) se toman en orden fijo por id. `instruction` dice `Estilo: <nombre>`, y la tira de versiones y Biblioteca lo leen como en cualquier ajuste. `lineage` ya seguía `kind = 'edit'`, así que la nueva sale como versión de la anterior.
- **De 3 en 3** (`RESTYLE_CONCURRENCY`, el mismo tope que `MAX_CHAT_IN_FLIGHT`): un carrusel de 10 no manda 10 pedidos de golpe al generador. Los otros trabajos de card siguen todos a la vez. Con 10 slides son 4 tandas, y con tandas lentas (hasta ~2 min cada imagen, o el respaldo) el total pasaría del corte de 5 min: las últimas ni se cobrarían ni se verían. Por eso cada imagen, al empezar, **renueva** el `startedAt` del trabajo (`renewImageJob`, solo si sigue vivo). Renovar es una ayuda: si falla, la imagen se dibuja igual (review del rango del pulido: el rechazo tumbaba el trabajo entero con imágenes ya cobradas). El corte cuenta desde la última imagen que empezó, y ninguna pasa de la cadena (`IMAGE_CHAIN_BUDGET_MS`, 220 s). El cobro, el panel y la web no cambian. El job de pg-boss sí vence a los 4 min, pero sin reintentos (`retryLimit` 0) y sin matar al handler: solo deja de contar en la cola.
- **Cobro:** el de siempre. El 402 se responde antes de encolar, por todas las imágenes juntas, y cada imagen se cobra al salir. La que falla o se bloquea conserva su imagen y no se cobra. El trabajo guarda `failedSlideIds`, y la web ofrece «Reintentar las que faltan» (el mismo endpoint, con `slideIds`). Si el trabajo muere a la mitad (el worker se reinicia y pasa el corte), no hay `failedSlideIds`: la web toma todos los slides del trabajo como pendientes de reintentar, porque ninguno se reemplazó.
- **Web:** al elegir en el chip un estilo distinto del de las imágenes (el del último trabajo, o el de la voz), aparece «Aplicar a las N imágenes · X% de tu mes», con el precio de `batchPercents`. Mientras corre, la barra dice a qué estilo y cuánto tarda. Cómo terminó lo dice la barra y no cada slide, porque cada slide sigue con imagen. Historias en `CarouselEditor.stories.tsx`.
- **Límite conocido:** la web solo sabe el estilo del último trabajo. Si después de elegir otro estilo se usa «Generar las que faltan», el botón de aplicar se va aunque las imágenes viejas sigan en el estilo anterior. Se puede volver a elegir el estilo en el chip.

## Addendum (pulido post-F12.7, PR D, 2026-12-20): sin marcos, y el texto solo si se pide

Dos cosas que Jose vio usando la app: Gemini dibujaba un paspartú (un marco claro alrededor de la escena), y una edición que pedía letras salía sin ellas.

- **El marco salía del encuadre seguro.** `SAFE_FRAMING` pedía «deja margen alrededor del sujeto», y Gemini lo leía como marco: 3 de los 4 ejemplos de Ilustración de la galería lo traían. Se partió en dos (`image-prompt.ts`):
  - `FULL_BLEED`: la imagen llena el cuadro de orilla a orilla, sin marcos, bordes ni paspartú «que no se pidan». Va en la imagen nueva, en «algo de este estilo» (además evita copiar el marco de una referencia que lo traiga). En las ediciones va solo `EDIT_NO_NEW_FRAME` (no agregar marcos): el fondo «hasta las orillas» le quitaría el borde a una polaroid o a un diseño que ya lo trae (lo encontró el review).
  - `SUBJECT_SAFE`: lo importante completo y hacia el centro, sin cortarse por las orillas, «alrededor sigue la escena, no un marco». Sigue haciendo falta aunque gpt-image-2 y Gemini entreguen la proporción exacta: pasar un carrusel de 4:5 a 1:1 recorta un 10% arriba y otro abajo, y meter en la card una imagen de otra proporción, más. **No va en las ediciones**: ahí manda el encuadre de la imagen de partida, y pedir el sujeto «hacia el centro» invitaba a reencuadrar la foto del creator (antes chocaba con «conserva el encuadre»).
  - Convertir de estilo (PR C) sigue sin ninguno de los dos: se midió 12 de 12 sin marcos.
- **El texto ya no está prohibido.** `NO_TEXT_NO_LOGOS` (F10.6) lo prohibía sin condición, y una edición con «ponle "Abierto"» chocaba con su propia cola: el generador le hacía caso a la cola. Ahora `ONLY_REQUESTED_TEXT`: no agregar texto, letras, marcas de agua ni logotipos **que la descripción no pida**, y si pide un texto, escribirlo tal cual. La edición lleva la misma regla referida a la instrucción, y convertir de estilo conserva el texto que ya tenga la imagen. El chat pone el texto exacto entre comillas en la descripción (`system-prompt.ts` y los `.describe` de `imagePrompt` en `publication.ts`), y solo si el creator lo pide. Los logotipos no se prohibieron del todo a propósito: lo que la línea evita es que el generador **invente** marcas (la laptop con logotipo de un ejemplo viejo, las tienditas con refrescos de marca del bake-off), que el creator publicaría sin haberlas pedido. Si pide su logo o un letrero, sale. El aviso de rechazo no cambia: sigue sin mencionar marcas (ver el addendum del QA de F10).
- **Medición** (7 imágenes, ~$0.43; Jose pidió gastar poco):
  - Caso nuevo `letrero-compuesto` en `scripts/image-bakeoff/prompts.ts`. Pide un pizarrón con texto **pasando por la cola de producción**. Los dos casos de texto que ya había (`texto-en-imagen`, `pizarron-espanol`) mandan el prompt crudo justamente porque la cola prohibía el texto, así que no medían esto. Con gpt-image-2, el texto salió exacto («Café de olla y concha · $45») y sin marco. Con la primera versión de `SUBJECT_SAFE` («va entero y hacia el centro»), la taza y el plato quedaron cortados por las orillas. Con la versión final salieron completos y al centro, y un recorte a 1:1 ya no corta nada.
  - Gemini, Ilustración, escena base: sin marco. La primera vez se inventó un cartel «MÉRIDA»; con el prompt final, no.
  - Sin medir con imagen: la edición (el cambio solo quita la petición de margen y la prohibición del texto) y convertir de estilo (no cambia su encuadre).
- **Ejemplos de la galería:** se regeneraron **solo los cuatro de Ilustración**, con Gemini 3.1 Flash Image como los otros 24 (decisión de Jose). Ya no traen marco ni el texto inventado de antes («GO GIRL», un logotipo en la laptop). Los otros 24 se quedan con el prompt de 2026-09-30 (su `manifest.json` lo guarda) hasta que se regeneren con el generador que reemplace a gpt-image-2. `estilos.ts` acepta `IMAGE_ESTILOS_ESCENAS` (probar una escena antes de pagar cuatro) y toma el primero de la cadena `AI_MODEL_IMAGE`.

## Addendum (2026-12-23): los slides nuevos toman el estilo de los que ya están

Cada slide se dibujaba solo con su texto. Con el mismo estilo elegido, la paleta, el trazo y la luz cambiaban de uno a otro y el carrusel no parecía una pieza. Ahora el generador recibe como referencia los slides que ya están hechos en ese estilo.

- **Cómo lo resuelven ellos** (regla dura #8, leído el 2026-12-23):
  - **gpt-image-2** acepta hasta 16 imágenes en `images/edits` (`CreateImageEditRequest`, [openapi.yaml](https://raw.githubusercontent.com/openai/openai-openapi/main/openapi.yaml)). Su [guía de prompts](https://developers.openai.com/api/docs/guides/image-prompting.md) pide decir el papel de cada una («its palette, texture, or visual medium») y describir el sujeto aparte. `input_fidelity` ya no se manda desde GPT Image 2. Sus reemplazos anunciados (`gpt-image-2.6-sunburst` y `-flare`) usan el mismo contrato, así que esto sobrevive a su retiro del 2027-02-10.
  - **Nano Banana 2** acepta hasta 14, pero su documentación las ofrece para objetos y personajes, no para estilo, y su API no tiene un campo que diga para qué es cada una. Se dice en el prompt, igual que en OpenAI.
  - **El AI SDK** manda todas las de `prompt.images`, en orden. Por eso basta con que `ImageRequest.reference` pase a ser la lista `references`; en una edición, la imagen de partida va primero.
- **Cuáles van** (`styleReferencesFor`, shared): las de los otros slides hechas en el estilo pedido, la portada primero, sin repetir y hasta 3. Las imágenes que se van a reemplazar no cuentan, aunque otro slide use la misma: regenerar es pedir otra. Una foto subida no va, porque no tiene un estilo del catálogo; convertida con «Aplicar a las N imágenes», sí. Si ninguna coincide, se dibuja solo con el texto, como antes. «Ajustar» y «Aplicar a las N imágenes» no llevan: ahí manda la imagen de partida.
- **Lo que se ve es lo que se manda.** La API y la web usan la misma función, con el estilo de cada imagen en `PublicationCardDto.assetStyles`. La web enseña «Con el estilo de:» y sus miniaturas junto al botón. La lista se guarda al pedir, en `image_generations.style_reference_asset_ids`.
- **El worker las carga una vez por trabajo.** La que se borró o no se puede leer se salta, y la línea del prompt que las explica (`withStyleReferences`) se agrega después, con las que de verdad cargaron: el prompt nunca habla de una imagen que no va. A diferencia de la imagen de partida de una edición, perder una referencia no es un error, porque el pedido sigue siendo el mismo. Por eso tampoco impiden borrar de Biblioteca.
- **Van reducidas a 768 px** (`shrinkReference`). Para el estilo basta, y `gpt-image-2` lee siempre la entrada en alta fidelidad: el tamaño se paga.
- **El estilo de cada imagen, en su fila.** `image_generations.style` ya existía, pero las de una card lo dejaban en null: solo se guardaba en `image_job`, que es del último trabajo. Ahora lo escriben generar y «Aplicar a las N imágenes»; un ajuste hereda el de su imagen de partida, y el atajo «Ilustración» lo deja en null porque cambia la técnica. Un recorte del carrusel usa el de su original (`croppedFrom`).
- **Migración `0084`** (solo agrega): la columna de las referencias y el relleno de `style` en las filas de card que lo tenían en null, reconocido por el inicio del prompt guardado. Sin el relleno, los carruseles que ya existen no darían referencias. Los ajustes viejos y lo anterior a los estilos (F10.6) se quedan en null y no cuentan.
- **Se midió** (6 imágenes, $0.337; `docs/reference/bakeoff-imagenes/2026-12-23-referencias-de-estilo.md`). Sin referencias, los tres slides de Ilustración salieron en tres ilustraciones distintas; con ellas comparten paleta, contorno, textura y luz, también con el respaldo. No copiaron el sujeto ni la composición, aunque reaparecen objetos de fondo de la portada. La línea del prompt que se midió no decía todavía «salvo que la descripción pida otro estilo»; se agregó en la review y no se volvió a pagar la prueba. Cada referencia suma 832 tokens de imagen, $0.0067: con las 3, ~$0.066 por imagen contra $0.046.
- **El precio para el creator no cambia.** Lo que cuestan las referencias es un dato para la tarea «Precio de las imágenes y cuotas por plan». El reporte de gasto queda ~$0.0025 corto por cada una, porque `model-prices.ts` cuenta toda la entrada de `gpt-image-2` como texto ($5 por millón, y la de imagen es $8).

**Límites conocidos**

- Un carrusel sin ninguna imagen las dibuja todas a la vez, así que ninguna sirve de referencia a las demás. Dibujar la portada primero y el resto después duplicaría la espera.
- El estilo guardado es el que se pidió, no el que se ve. Un ajuste escrito a mano que cambia la técnica («hazla acuarela») hereda el de su imagen de partida, y una descripción que pide el suyo («estilo acuarela, la fila de gente») queda con el del chip; el relleno de la `0084` parte de lo mismo. Esa imagen puede salir de referencia para un slide de otro estilo. No se adivina el estilo leyendo el texto: las miniaturas lo dejan ver antes del clic. Al revés sí está cubierto: si el slide nuevo pide otro estilo en su descripción, el prompt dice que manda ella.

**Despliegue:** la `0084` antes de reiniciar app y worker. Un worker viejo con la app nueva ignora las referencias y dibuja como antes.

## Addendum (2026-12-24): la card toma el estilo de una imagen del creator

En un chat, Jose mandó una imagen para que el borrador copiara su estilo y no se usó: la card no tenía por dónde recibirla. Ahora cada card (visual y texto) puede llevar una imagen de referencia, `content.styleReference`. La pone el asistente al crear el borrador (ADR-005 y ADR-026, addenda de la misma fecha) o el creator en la card. Sin migración: las columnas ya existían.

- **Es media, no texto.** Va con `assetIds` y `slides`: editar, reescribir con IA o restaurar una versión no la tocan. Se guarda el id (un adjunto del chat, o una imagen de Biblioteca), no una copia: solo se copia cómo se ve, así que no hay nada que publicar que tenga que sobrevivir al original.
- **Manda sobre el estilo del catálogo.** `request()` ignora el del chip, usa `composeInspiredPrompt` (el de «algo de este estilo» del chat) y guarda `reference_use = 'inspire'`, el id y `style` null. Vale para una imagen suelta y para todo el carrusel. «Ajustar» y «Aplicar a las N imágenes» no la llevan: ahí manda la imagen de partida.
- **«Mismo estilo» pasa a ser «hecha con la misma referencia».** Con `style` en null, los slides ya no se encuentran por estilo. `styleReferencesFor` recibe cuáles se hicieron con ella; las calcula la API de sus filas (`CardsRepository.styleReferenceStates`), subiendo por los ajustes: una «más cálida» sigue contando, una pasada a otro estilo no. Viajan en `PublicationCardDto.styleReferenceState`, para que la web enseñe lo mismo que se manda.
- **El tope sigue en 3 imágenes por pedido**: la del creator y hasta 2 slides, la portada primero. Así una imagen no cuesta más que con el addendum anterior.
- **Dos papeles en el prompt** (`withStyleReferences`). Antes decía que toda imagen adjunta era «otro slide de este mismo carrusel»; con una del creator es falso. Ahora dice que la primera es la que eligió él, que de ella sale el estilo, y que las otras son slides ya hechos así. Es lo que pide la [guía de OpenAI](https://developers.openai.com/api/docs/guides/image-prompting) (leída el 2026-12-24): «Identify each input by number and purpose: subject, style, clothing, or background».
- **Un slide borrado se salta; la referencia borrada, no.** Sin un slide el pedido sigue siendo el mismo. Sin la referencia sería otro, así que rige la regla de «nunca se dibuja de cero en silencio»: 410 al pedir, sin fila ni cobro, y si se borra entre pedir y dibujar, `failed` sin llamar al generador. La card lo dice antes del clic y apaga los botones de generar.
- **Se cobra con la referencia que la card enseña.** Entre leer la card y arrancar el trabajo, otra pestaña puede cambiarla o quitarla; `startJob` la compara con la fila ya bloqueada y, si es otra, contesta 409 sin fila ni cobro. La web apaga los botones de generar mientras guarda el cambio.
- **Ponerla y quitarla** es `PATCH /cards/:id/style-reference` con `{ reference }` o `null`; el mismo endpoint sirve para «Deshacer». La disponibilidad se comprueba con la misma consulta que alimenta el DTO: si no está, se revierte y contesta 404. No toma candados sobre la imagen: si se borra en ese instante, la card queda con una referencia que ya no está, que es un estado que ya sabe enseñar.
- **Borrarla de Biblioteca no se impide.** Las cards que la usan se vuelven a escribir para que sus pestañas se enteren por el stream (ADR-006); el id se queda, y la card dice que ya no está.
- **`CardImageJob.fromReference`** marca un trabajo dibujado con la referencia. Al quitarla, la web sabe que esas imágenes no son del estilo por defecto y ofrece «Aplicar a las N imágenes». Si ya no hay trabajo (subir una foto lo borra), lo decide por `assetStyles`.

**Límites conocidos**

- Una referencia por card. Poner una no cambia las imágenes que la card ya tiene: se regeneran una por una.
- No se midió con el generador real si el prompt de dos papeles unifica la serie: el motor se verificó con `IMAGE_PROVIDER=fake`. Lo que sí se midió antes es cada mitad: una sola imagen de estilo (addendum del 2026-12-20) y slides entre sí (addendum anterior).

**Despliegue:** app y worker juntos. Un worker viejo sí conoce `reference_attachment_id`, pero exige el chat en la fila, y las de una card no lo llevan: daría por fallida esa imagen, sin cobrar. Con una de Biblioteca sí dibujaría, pero diciéndole al generador que todas son slides del carrusel.

## Addendum (2026-12-24): cotizar un lote y generar antes de programar

El drawer de programación genera de un clic lo que le falta a una o varias cards (ADR-009, addendum de la misma fecha). El motor es el de siempre: un `POST /cards/:id/image` por card, con el mismo cuerpo que «Generar N imágenes» de la card (`generate-request.ts`).

- **`GET /images/quote?count=N`** contesta el porcentaje de N imágenes juntas y, si la cuota no alcanza, el mismo `QuotaStatusDto` del 402. `batchPercents` (en `GET /images/config`) llega solo al tope de una card, y un lote lo pasa. Sumar porcentajes en la web acumularía redondeos, y multiplicar por una tarifa la metería en el cliente.
- **La cuota se pregunta por el total, antes de pedir nada.** Cada `POST` revisa solo lo suyo: dos cards que alcanzan por separado pueden no alcanzar juntas, y el lote se quedaba a la mitad, cobrado y sin programar. La cotización no reserva: si otra pestaña gasta entre medio, el 402 de cada pedido sigue mandando.
- **Solo se pide lo que se cotizó.** Si cambió cuántas faltan desde que se pintó el precio, el clic no pide nada y el botón enseña el nuevo.
- **El 410 se ve antes.** Una card cuya referencia ya no está (`styleReferenceState.available`), o con un slide sin descripción, frena a todo el lote en el diálogo. Si la referencia se borra justo en ese instante, el 410 marca la card y el lote se detiene.
- **La verdad es si quedan slides vacíos, no `job.status`.** Un trabajo de varios slides queda `done` aunque uno no haya salido. El avance lee la card.
- **Las cards no tienen tope de imágenes en vuelo.** El de 3 (`MAX_CHAT_IN_FLIGHT`) es de las sueltas del chat; en una card el límite es un trabajo a la vez, y una que ya genera se espera.

**Límites conocidos**

- El worker dibuja 4 cards a la vez. En un lote de más de 8, las últimas pueden pasar del corte de 5 minutos: salen como fallidas, sin cobro, y se reintentan.
- Un trabajo a medias no guarda si cada slide falló o fue rechazado, así que el avance dice «no se pudo generar» para los dos. Rechazo se dice solo si no salió ninguno.

## Addendum (2026-12-26): GPT Image 2.6 Sunburst y Nano Banana 3, y ocho estilos nuevos

```
AI_MODEL_IMAGE=openai:gpt-image-2.6-sunburst,google:gemini-nano-banana-3
```

OpenAI apaga `gpt-image-2` el **2027-02-10**. La evidencia, con lo que la prueba no alcanza a decir, está en `docs/reference/bakeoff-imagenes/2026-12-26-reemplazo-gpt-image-2.md`: 53 imágenes, $2.22, calificadas a ciegas por Jose.

- **Sunburst principal, Nano Banana 3 de respaldo** (decisión de Jose). Nano Banana 3 ganó 4 de los 5 casos de siempre; Sunburst ganó en los estilos (4.4 contra 4.1) y en las imágenes que Jose se haría (5.0 contra 4.0). Son de proveedores distintos, así que uno cubre la caída del otro. Nano Banana 2 sale de la cadena: no ganó ningún caso y es el más caro de los cuatro.
- **`gpt-image-2.6-flare` no entra.** Era el rescate si Sunburst tardaba demasiado, y tarda menos que `gpt-image-2` (14–30 s contra 33).
- **Los fuertes** (`GENERATOR_STRENGTHS`): Sunburst, «Dibujo y colores vivos»; Nano Banana 3, «Fotos y ediciones». Los de `gpt-image-2` y Nano Banana 2 se quedan mientras un `.env` los use.
- **Costo real por imagen, sin cambiar el precio del creator:** Sunburst $0.039, y hasta $0.061 con tres imágenes de referencia; Nano Banana 3, $0.040–0.051. Es un dato para la tarea «Precio de las imágenes y cuotas por plan».
- **`model-prices.ts` separa imagen y texto en la salida** (`imageOutput`). Google cobra la imagen (1,120 tokens fijos a 1K, en cualquier proporción) y el razonamiento a tarifas distintas; con una sola, Nano Banana 2 salía en $0.095 en vez de ~$0.068. Como el gasto se calcula al leer, corrige también las filas viejas.
- **No hubo que subir el AI SDK.** La versión instalada no lista estos modelos, pero manda bien los dos pedidos (generar, y editar con varias imágenes): lo fijan pruebas con `fetch` falso en `ai-sdk-image.provider.spec.ts`.

**Estilos**

- **Entran ocho:** Voxel, Pixel art, Isométrico, Cómic, Caricatura, Low poly, Pop art y Acuarela. «Ilustración» pasa a llamarse **«Dibujo a mano»**, porque con Acuarela y Cómic al lado ya no decía cuál era; su id (`ilus`) y su prompt no cambian.
- **Salen tres:** Minimalista, Bento grid y Glassmorfismo. Los tres se leen como **Material**, el más parecido de los que quedan.
- **Sin migración.** El id viejo se queda en `brand_voices`, en los trabajos de las cards y en `image_generations`, y se traduce al leer (`RETIRED_IMAGE_STYLES`, en `imageStyleSchema` y en `imageStyleDef`). Hacía falta: «Regenerar» manda el estilo del último trabajo, y uno que el esquema no conociera daría 400.
- **Una excepción:** `CardsRepository.assetStyles` no traduce. Dice cómo se ve una imagen que ya existe, y una hecha en Bento no enseña cómo se ve Material: no sirve de referencia.
- **El aviso** es una línea en la galería, con el nombre del que tenía (`BrandVoiceDto.retiredImageStyle`), hasta que elija otro o confirme Material.
- **Los ejemplos de los nuevos** son de Sunburst, tres por estilo: la escena base ya es comida, y la galería la usa también para «Comida». Los de los cuatro que ya estaban siguen siendo de Nano Banana 2.

**Etiquetas genéricas.** Los dos candidatos llenaron de marcas conocidas el refrigerador de una tiendita, aunque el prompt decía «no agregues logotipos». `ONLY_REQUESTED_TEXT` ahora pide etiquetas de marcas que no existen, salvo que la descripción nombre una. En la app, con Sunburst, la misma escena salió sin ninguna.

**Límites conocidos**

- Pasar un slide a otro estilo no se midió con los modelos nuevos sobre una escena de verdad: la prueba partió de un color liso.
- Una imagen por caso detecta fallas graves, no diferencias finas.

**Despliegue:** app y worker juntos, y después `AI_MODEL_IMAGE` en el `.env`, antes del 2027-02-10. Sin migración. En el orden inverso también funciona: el código viejo pide bien los modelos nuevos, solo que sin precio en el reporte de gasto y sin su fuerte en la interfaz.

## Addendum (2026-12-26): el creator elige su generador

Hasta aquí todo iba con el primero de `AI_MODEL_IMAGE`, y el navegador sabía cuántos generadores había pero nunca cuáles. Jose los calificó, quiso poder escoger, y para escoger hace falta un nombre.

- **Se dice el nombre y el fuerte:** «Sunburst · Mejor para dibujo y colores vivos». Salen de `KNOWN_GENERATORS` (`image-models.ts`, antes `GENERATOR_STRENGTHS`), por id exacto. Un modelo que no está ahí se enseña como «Generador 2», sin fuerte. Esto reemplaza la regla de F10.7 de no nombrar el modelo.
- **El predeterminado es del creator**, uno para toda la cuenta (`users.image_generator`, migración 0085). No va en la voz de marca: una carpeta con voz propia cambia cómo escribe y su estilo, no con qué se dibuja. Se elige en Configuración › Estilo visual (`PUT /images/generator`).
- **Lo usa todo lo que no pide otro:** «Generar», «Regenerar», «Ajustar», «Aplicar a las N», las que faltan, Biblioteca, la directa del chat y Telegram. Un pedido sin `generator` significa eso, y lo resuelve un solo lugar del servidor (`requestedGenerator` en `ImageGenerationService`). «Reintentar» y «Otra versión» de una suelta repiten el de esa imagen.
- **El generador viaja y se guarda por id, no por posición** (`generator` en los pedidos, `CardImageJob` y `LibraryGenerationDto`; `image_generations.provider_slot`). Con la posición, reordenar la lista cambiaba lo que el creator había elegido y lo que decía el historial.
  - Lo guardado antes (`"1"`, `"2"`, `primary`, `alternate`, números en `image_job`) ya no dice cuál fue: se lee como que no se sabe y va el predeterminado. No se migra.
  - Una pestaña abierta desde antes manda un número: cuenta como si no trajera generador, en vez de ser un 400.
- **Si el suyo sale de la lista**, va el principal y Configuración lo dice con su nombre (`ImagesConfigDto.retiredGenerator`). El id no se borra: si el modelo regresa, su elección vuelve. Por eso los retirados se quedan en `KNOWN_GENERATORS`. Cambiar un alias por su snapshot fechado no es sacarlo: es el mismo generador y la elección sigue (`sameGenerator`).
- **La cadena de respaldo no cambia.** Elegir uno es decir con cuál empezar; si está caído dibuja el siguiente, y un rechazo por contenido no pasa a otro.
- **`ImagesConfigDto`** trae `generators` (`{ id, name, strength }`, en el orden de la lista), `defaultGenerator` y `generatorChosen` (si lo eligió o es el principal: tocar el marcado sin haber elegido sí lo guarda), en vez de `generatorCount` y `generatorStrengths`.

**Despliegue:** la 0085 solo agrega una columna que el código viejo ignora: primero la migración y después app y worker juntos.

## Addendum (2026-12-26, PR2): el selector en cada imagen y quién la hizo

«Con otro generador» generaba al tocarlo y no decía con cuál se iba a hacer la siguiente. Además, un respaldo dibujaba sin que nadie se enterara: con un predeterminado elegido, eso ya es recibir algo distinto de lo que se pidió.

- **Un selector en vez de un botón** (`GeneratorPicker`), junto al estilo en la card y el carrusel, y junto a «Generar» en el bloque del chat y en Biblioteca. Elegir no genera ni cobra: lo que se ve es con lo que va el siguiente clic. Se fueron «Con otro generador» y las opciones del menú ⋯. Con un solo generador no aparece.
- **Con cuál empieza** lo decide `startingGenerator` (shared), en un solo lugar: lo que eligió sin generar todavía; si no, el último que se pidió para esa card o imagen, si sigue en la lista; si no, su predeterminado. Por eso una imagen que falló, la rechazaron o se borró arranca en el suyo.
- **Lo mandan todos los botones de la card:** «Generar», «Regenerar», «Ajustar», «Aplicar a las N», las que faltan y «Generar y programar» del drawer, que lee la misma elección de `image-draft-store`. La excepción es «Reintentar las que faltan»: termina el pedido anterior, así que repite el generador de ese trabajo aunque el selector diga otro.
- **En el carrusel es uno para todos los slides**, como el estilo.
- **«Usar siempre X»**, al pie del menú, guarda el predeterminado sin salir de la imagen.
- **Quién la hizo** (`drawnBy` e `insteadOf` en `CardImageVersionDto` y `LibraryGenerationDto`) sale de comparar lo que ya se guardaba: `provider_slot` es el que se pidió, y `provider` / `model`, el que dibujó. Sin migración. La tira de versiones y el modal dicen el nombre.
- **El respaldo ya no es invisible:** «La hizo Nano Banana 3: Sunburst no respondió», bajo la imagen en la web y en el texto de la foto en Telegram (`fallbackNotice`, shared). Solo sale cuando se sabe quién se pidió y quién dibujó, y los dos tienen nombre. Un alias y su snapshot fechado son el mismo. Las filas viejas, con posición, nunca avisan. Un recorte dice lo de su original.
- **El generador de mentira** suma `[respaldo]` (`FAKE_FALLBACK_MARKER`): firma como el siguiente de la lista. Sin el marcador, sus filas se enseñan como del que se pidió.
- **`Modal` pasa las props de floating-ui a su panel.** Sin ellas, elegir en un menú abierto dentro de un diálogo contaba como clic afuera y lo cerraba: el selector de Biblioteca fue el primero en necesitarlo.

**Despliegue:** app y worker juntos. Sin migración nueva.
