# Suite de regresión cultural — 2026-12-21

System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), ensamblado por voz de marca (`buildSystemPrompt`).
Modelos: `openai:gpt-6-luna@high`, `google:gemini-3.8-flash@medium`, `anthropic:claude-sonnet-5-5`.
Voces: `divulgador-tech` (Divulgador tech (el blog del founder)).

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

**DoD de voz de marca:** dos voces distintas deben sonar notoriamente distinto — mismo prompt, mismo modelo, comparar las secciones de voz dentro de cada modelo.

## tool-guion-ia-vs-motion (espera tool call)

> Quiero un guion para TikTok de 30 a 45 segundos que explique la diferencia entre un video hecho 100% con IA y uno de motion graphics. Que enganche desde el primer segundo.

### openai:gpt-6-luna@high

#### Voz: Divulgador tech (el blog del founder)

Listo: preparé un guion de aproximadamente 35–40 segundos, con gancho desde el inicio y una analogía para explicar la diferencia.

- ¿Trae lo que pedía (anim|movimiento)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_video)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_video</code></summary>

```json
{
  "hook": "¿Video 100% con IA o motion graphics? Se parecen, pero no se hacen igual.",
  "script": "Comencemos 🚀. Imagina que quieres explicar una app. En un video 100% con IA, describes la escena y un modelo genera las imágenes en movimiento; puede crear personas y escenarios, aunque no siempre controla cada detalle como tú quieres. En motion graphics (gráficos en movimiento), animas elementos diseñados: texto, íconos, formas y diagramas. Es como armar una presentación donde cada pieza se mueve justo cuando tú decides. La IA puede ayudarte a producirlo, pero eso no lo convierte automáticamente en un video 100% generado por IA. En palabras cortas: uno genera la escena; el otro anima elementos con intención.",
  "caption": "No todo video con animación está generado por IA. La diferencia está en qué se crea y cuánto control tienes sobre cada elemento.",
  "hashtags": ["InteligenciaArtificial", "MotionGraphics", "CreadoresDeContenido", "Tecnología"],
  "recordingNotes": "Duración estimada: 35–40 segundos. Arranca directo a cámara con la pregunta; acompaña cada explicación con un ejemplo visual sencillo: escena generada para IA y texto o íconos animándose para motion graphics. Mantén cortes ágiles.",
  "network": "tiktok"
}
```

</details>

- Tokens: input 9876 / output 1099 (razonamiento 772) / total 10975
- Primer token visible: 7.3 s · total 10.1 s · costo $0.0011

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

### google:gemini-3.8-flash@medium

#### Voz: Divulgador tech (el blog del founder)

Ya preparé el borrador del guion para TikTok con el gancho inicial, la analogía para aterrizar el concepto y las notas de grabación.

Si tienes alguna anécdota o experiencia propia probando herramientas de video con IA o animando proyectos que quieras meter en el guion, cuéntamela y la integramos.

- ¿Trae lo que pedía (anim|movimiento)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_video)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_video</code></summary>

```json
{
  "hook": "¿Crees que un video hecho con IA y uno de motion graphics son lo mismo? Te apuesto a que no.",
  "script": "(A cámara con ritmo rápido)\n¿Crees que un video hecho con IA y uno de motion graphics son lo mismo? Te apuesto a que no.\n\nPiénsalo con esta analogía de cocina: \n\nUn video 100% con inteligencia artificial es como pedirle a un pintor abstracto que improvise un cuadro en tres segundos. Se ve impresionante y lleno de detalle, pero si le pides que mueva una mano dos centímetros a la derecha, te vuelve a pintar un cuadro totalmente nuevo y a veces con un dedo extra. No tienes control milimétrico.\n\nEn cambio, el motion graphics (gráficos en movimiento) es arquitectura pura. Es como armar un mueble con instructivo y medidas exactas: tú decides la velocidad, la curva de animación, el color exacto de la marca y dónde aterriza cada pixel.\n\nEn palabras cortas: la IA te da rapidez y sorpresa visual; el motion graphics te da precisión y control absoluto.\n\n¿Construimos algo juntos? Cuéntame en los comentarios cuál usarías para tu marca.",
  "caption": "¿Video con IA o motion graphics? No son lo mismo y aquí te explico la diferencia en 30 segundos. ¿Tú cuál prefieres para tus proyectos?",
  "hashtags": ["motiongraphics", "ia", "creaciondecontenido", "videoedicion", "tecnologia"],
  "recordingNotes": "Grabado a cámara en plano medio con energía y ritmo ágil. De fondo puedes intercalar pantalla dividida: a la izquierda clips generados por IA (estilo Runway o Sora con ligeras deformaciones surrealistas) y a la derecha una animación vectorial limpia de motion graphics con curvas de aceleración marcadas. Habla directo y claro en unos 35 a 40 segundos.",
  "network": "tiktok"
}
```

</details>

- Tokens: input 10998 / output 1388 (razonamiento 881) / total 12386
- Primer token visible: 10.8 s · total 13.0 s · costo $0.0116

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 0, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 1
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

### anthropic:claude-sonnet-5-5

#### Voz: Divulgador tech (el blog del founder)

Ya tienes el borrador del guion para TikTok. Dura unos 40 segundos.

- **Hook:** arranca con la incertidumbre de pedirle un video a una IA, sin saludo ni intro.
- **Analogía:** la IA es pedir "sorpréndeme" en una taquería. El motion graphics es armar tu propio taco, ingrediente por ingrediente.
- **Cierre:** termina con un resumen corto y tu CTA.

Una cosa más: tu estilo suele incluir lo que tú mismo probaste, pero no quise inventarte una experiencia. Si me cuentas algo real, como un video que hiciste con IA y qué salió mal o bien, lo meto en el guion para que suene más tuyo.

- ¿Trae lo que pedía (anim|movimiento)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_video)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_video</code></summary>

```json
{
  "hook": "Le pides un video a una IA y no tienes idea de qué te va a salir.",
  "script": "[0-3 s | HOOK, a cámara, directo]\nLe pides un video a una IA y no tienes idea de qué te va a salir. Y eso puede ser lo mejor o lo peor.\n\n[3-14 s | IA]\nImagínate que llegas a una taquería y dices: \"sorpréndeme\". Eso es un video 100% IA. Escribes un prompt (instrucción) y la IA inventa cada cuadro desde cero. Es rápido y se ve espectacular, pero no controlas los detalles.\n\n[14-26 s | Motion graphics]\nMotion graphics (gráficos en movimiento) es armar tu propio taco. Tú eliges cada ingrediente: el texto, el logo, las formas, cuándo entra cada cosa. Y queda igual cada vez, con tus colores y tus datos exactos.\n\n[26-37 s | Cuándo usar cada uno]\n¿Cuál usar? IA para escenas imposibles o ideas rápidas. Motion graphics cuando necesitas precisión: tu marca, tus números, tu mensaje. Y ojo: también se pueden combinar.\n\n[37-43 s | Cierre]\nEn palabras cortas: la IA te sorprende, el motion graphics te obedece. ¿Construimos algo juntos?",
  "caption": "IA vs motion graphics: ¿cuál te conviene para tu próximo video? Cuéntame en comentarios cuál has usado.",
  "hashtags": ["IA", "MotionGraphics", "CreadoresDeContenido", "TikTokMx", "Automatizacion"],
  "recordingNotes": "Graba el hook en plano cerrado, sin intro ni saludo, y arranca hablando desde el primer cuadro. Usa cortes cada 2 o 3 segundos para mantener el ritmo. Mientras dices \"sorpréndeme\", muestra en pantalla un clip corto generado con IA. En la parte de motion graphics, enseña un texto o logo animado con tus colores. Pon subtítulos grandes y resalta las palabras \"IA\" y \"motion graphics\". Si quieres, en el cierre muestra los dos ejemplos lado a lado. Duración objetivo: 40 a 43 segundos a ritmo natural.",
  "network": "tiktok"
}
```

</details>

- Tokens: input 18663 / output 2228 (razonamiento 1041) / total 20891
- Primer token visible: 10.2 s · total 19.6 s · costo $0.0596

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 0, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 1
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

## explica-git

> Explícame qué es git y qué tiene que ver con GitHub y GitLab, sencillo, como para alguien que apenas empieza a programar. Mucha gente cree que son lo mismo.

### openai:gpt-6-luna@high

#### Voz: Divulgador tech (el blog del founder)

Comencemos 🚀

Piensa en un trabajo de la escuela que vas editando. Quieres guardar versiones para poder volver a una anterior si borras algo importante, y también compartirlo con tu equipo.

**Git** es el programa que lleva ese historial de cambios en tu computadora. A esto se le llama version control (control de versiones). Cada vez que guardas un conjunto de cambios con una nota, haces un commit (registro de cambios). Así puedes ver qué cambió y recuperar una versión anterior.

**GitHub y GitLab** son servicios en línea donde puedes guardar una copia de tu proyecto y compartirla con otras personas. Es como poner ese trabajo en una carpeta compartida: tu equipo puede revisarlo, proponer cambios y colaborar.

La diferencia clave:

- **Git** controla el historial de cambios.
- **GitHub y GitLab** alojan proyectos de Git en línea y agregan herramientas para colaborar.

Puedes usar Git sin GitHub ni GitLab. Pero cuando conectas Git con uno de esos servicios, puedes enviarle tus cambios o bajar los de otras personas.

**En palabras cortas:** Git es la herramienta; GitHub y GitLab son lugares en línea donde puedes guardar y trabajar en proyectos gestionados con Git.

- ¿Trae lo que pedía (version|historial, nube|enlinea|internet|plataforma|remot|servidor)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 4447 / output 676 (razonamiento 416) / total 5123
- Primer token visible: 4.6 s · total 6.6 s · costo $0.0004

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

### google:gemini-3.8-flash@medium

#### Voz: Divulgador tech (el blog del founder)

Es una de las confusiones más comunes cuando vas empezando en el mundo del código, pero separarlos es mucho más fácil de lo que parece.

### ¿Qué es Git? 🎮

Imagínate que estás jugando un videojuego largo y difícil. Antes de entrar a pelear contra un jefe o tomar un camino peligroso, guardas tu partida. Si algo sale mal, no pierdes todo tu avance: simplemente regresas a ese punto exacto donde las cosas funcionaban.

Eso es exactamente **Git**: un _version control system_ (sistema de control de versiones).

Es un programa que instalas en tu computadora para rastrear cada cambio que haces en tus archivos de código. Cada vez que llegas a un punto importante, tomas una especie de «foto» de tu proyecto (lo que llamamos un _commit_ o punto de guardado). Si más adelante mueves algo y el proyecto se rompe por completo, Git te permite viajar en el tiempo y volver a la versión que sí servía.

Lo más importante: **Git vive en tu máquina y funciona al 100% sin internet**.

---

### ¿Y entonces qué son GitHub y GitLab? ☁️

Siguiendo con la misma idea: ya tienes tus partidas guardadas en tu consola, pero ahora quieres compartirlas con tus amigos para pasarse trucos o jugar juntos. Para eso necesitas internet y una plataforma en la nube.

Eso son **GitHub** y **GitLab**: son servicios web de _code hosting_ (alojamiento de código) construidos sobre Git.

Son como una mezcla entre Google Drive y una red social para programadores:

- Subes ahí el historial de cambios que Git registró en tu computadora (lo que llamamos un _remote repository_ o repositorio remoto).
- Respaldas tu trabajo en la nube por si a tu laptop le cae café.
- Puedes invitar a otras personas para que colaboren en el mismo proyecto, revisen tus avances y propongan mejoras sin pisarse el trabajo entre ustedes.

La diferencia entre GitHub y GitLab es mínima en lo básico: son dos empresas distintas que ofrecen el mismo servicio principal, con algunas funciones extra diferentes (como sus herramientas para automatizar pruebas o despliegues).

---

### En palabras cortas:

- **Git** es la herramienta (como la cámara de fotos) que vive en tu computadora y guarda el historial de tu proyecto.
- **GitHub y GitLab** son las plataformas en la nube (como Instagram o Google Photos) donde subes esas fotos para respaldarlas, compartirlas y trabajar en equipo.

- ¿Trae lo que pedía (version|historial, nube|enlinea|internet|plataforma|remot|servidor)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 4809 / output 1202 (razonamiento 661) / total 6011
- Primer token visible: 6.3 s · total 11.1 s · costo $0.0081

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 0, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

### anthropic:claude-sonnet-5-5

#### Voz: Divulgador tech (el blog del founder)

## Qué es Git

Git es un programa que instalas en tu computadora y que **guarda la historia de tu proyecto**. Piensa en los puntos de guardado de un videojuego. Antes de enfrentarte al jefe final, guardas la partida. Si te sale mal, regresas a ese punto y no pierdes todo.

Git hace lo mismo con tu código. Cada vez que llegas a un punto que quieres conservar, haces un commit (un punto de guardado). Después puedes ver qué cambió, quién lo cambió y volver a cualquier versión anterior.

Git vive en tu máquina y funciona aunque no tengas internet.

## Qué son GitHub y GitLab

GitHub y GitLab son **sitios web que guardan tus proyectos de Git en la nube**. Sirven para tres cosas:

- Tener una copia de respaldo fuera de tu computadora.
- Trabajar en equipo, porque todos suben y bajan cambios del mismo lugar.
- Mostrar tu código. GitHub, por ejemplo, funciona como un portafolio.

Además traen herramientas extra, como revisar los cambios de otros o automatizar pruebas y deploys (despliegues).

## La confusión de siempre

Git es el **motor** y GitHub o GitLab son **plataformas que lo usan**. Es como el correo electrónico y Gmail u Outlook:

| Correo electrónico | Control de versiones |
| ------------------ | -------------------- |
| El sistema en sí   | **Git**              |
| Gmail              | **GitHub**           |
| Outlook            | **GitLab**           |

Puedes usar Git sin GitHub ni GitLab. Lo que no puedes es usar GitHub o GitLab sin Git, porque funcionan encima de él. GitHub y GitLab hacen casi lo mismo con distintos detalles y comodidades, y la mayoría de la gente elige uno por costumbre o porque su equipo ya lo usa.

## Los conceptos básicos

- **Repository** (repositorio): la carpeta de tu proyecto con toda su historia.
- **Commit** (punto de guardado): una foto de tu proyecto en un momento dado.
- **Branch** (rama): una línea paralela donde pruebas algo sin tocar la versión principal.
- **Push** (subir): mandas tus commits a GitHub o GitLab.

## Tu primer flujo

Comencemos 🚀. Estos son los comandos de un flujo básico:

```bash
git init                      # Git empieza a vigilar tu carpeta
git add .                     # eliges qué cambios guardar
git commit -m "Mi primer commit"   # haces el punto de guardado
git push                      # lo subes a GitHub o GitLab
```

Para el `push` necesitas haber creado antes un repositorio en GitHub o GitLab y conectarlo a tu carpeta. Si quieres, te explico ese paso aparte.

En palabras cortas: Git guarda la historia de tu código en tu computadora, y GitHub y GitLab son los lugares en internet donde la subes para respaldarla y compartirla.

¿Quieres que te arme un post con esto para alguna de tus redes?

- ¿Trae lo que pedía (version|historial, nube|enlinea|internet|plataforma|remot|servidor)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 8328 / output 1747 (razonamiento 662) / total 10075
- Primer token visible: 7.1 s · total 15.6 s · costo $0.0341

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

## tool-carrusel-pr-mr (espera tool call)

> Hazme un carrusel para Instagram que explique qué es un Pull Request y en qué se diferencia de un Merge Request, para gente que apenas empieza con git.

### openai:gpt-6-luna@high

#### Voz: Divulgador tech (el blog del founder)

Listo: preparé el carrusel para Instagram con la comparación entre Pull Request y Merge Request, el flujo básico y una analogía de cocina.

- ¿Trae lo que pedía (github, gitlab)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Si estás empezando con Git, quizá veas Pull Request y Merge Request y pienses que son dos cosas distintas. En la mayoría de los casos, son dos nombres para el mismo paso: pedir que revisen tus cambios antes de integrarlos al proyecto.\n\nEn palabras cortas: cambia el nombre según la plataforma; el flujo es prácticamente el mismo.",
  "hashtags": ["Git", "DesarrolloWeb", "Programación", "DevPrincipiante"],
  "network": "instagram",
  "carouselImagePrompts": [
    "Portada de carrusel educativo sobre Git. Mostrar dos tarjetas de solicitud conectadas al mismo proyecto, una etiquetada Pull Request y otra Merge Request, para anticipar que cumplen un propósito parecido. Incluir exactamente estos textos: «Pull Request vs. Merge Request» y «¿Qué cambia y cuál usas al empezar con Git?»",
    "Infografía de una persona desarrolladora trabajando en una estación de cocina separada, preparando un platillo y entregando una tarjeta de solicitud a quien coordina la cocina para que revise antes de servirlo. Representar que los cambios se preparan en una branch (rama) separada. Incluir exactamente estos textos: «¿Qué es un Pull Request?» «Preparas cambios en una branch (rama) y pides que los revisen antes de integrarlos al proyecto.»",
    "Infografía comparativa sencilla con el mismo flujo de cambios llegando al mismo proyecto desde dos plataformas distintas. Incluir exactamente estos textos: «¿Y un Merge Request?» «GitLab lo llama Merge Request (solicitud de integración).» «GitHub y Bitbucket suelen llamarlo Pull Request (solicitud de integración).»",
    "Infografía con dos tarjetas, una titulada Pull Request y otra Merge Request, ambas apuntando al mismo flujo de revisión y posterior integración. Incluir exactamente estos textos: «¿Cuál es la diferencia?» «En la idea, casi ninguna: proponer cambios, revisarlos y decidir si se integran.» «El nombre depende de la plataforma; algunas funciones pueden variar.»",
    "Infografía de flujo con cinco pasos conectados, desde crear una rama separada hasta integrar cambios al proyecto principal. Incluir exactamente estos textos: «Comencemos 🚀» «1. Crea una branch (rama).» «2. Guarda tus cambios.» «3. Abre un Pull Request o Merge Request.» «4. Recibe una revisión.» «5. Integra los cambios.» «En palabras cortas: es una solicitud para revisar cambios antes de sumarlos al proyecto.»"
  ]
}
```

</details>

- Tokens: input 10477 / output 2120 (razonamiento 1550) / total 12597
- Primer token visible: 8.7 s · total 18.1 s · costo $0.0013

- ¿Frases de firma de más?: SÍ («En palabras cortas» ×2 en la publicación) ❌ · «En palabras cortas» 2, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

### google:gemini-3.8-flash@medium

#### Voz: Divulgador tech (el blog del founder)

Ya quedó listo el borrador del carrusel para Instagram con la explicación paso a paso, la analogía de la cocina y el desglose de GitHub vs. GitLab.

Si tienes alguna anécdota personal o novatada de cuando mandaste tu primer PR o rompiste algo en un proyecto, cuéntamela y con gusto la integramos al texto para darle ese toque en primera persona.

- ¿Trae lo que pedía (github, gitlab)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Seguro ya escuchaste a medio mundo hablar de PRs y MRs al trabajar con Git, pero nadie te explicó con peras y manzanas qué significan ni por qué todo el mundo los usa.\n\nImagina que trabajas en la cocina de un restaurante. Se te ocurre una receta nueva para el menú, pero antes de servirla a los comensales, le pides al chef principal que la pruebe, revise tus ingredientes y te dé el visto bueno. \n\nEso es exactamente una Pull Request (solicitud de extracción). Es avisarle a tu equipo: «aquí preparé esta mejora, ¿la pueden revisar antes de mezclarla con el plato principal?».\n\n¿Y entonces qué es una Merge Request (solicitud de fusión)?\nPrácticamente lo mismo. La única diferencia real es la plataforma:\n• GitHub popularizó el término Pull Request (PR).\n• GitLab prefirió llamarlo Merge Request (MR) porque describe de forma literal la acción: pedir que se fusione tu rama con la principal.\n\nAmbas cumplen la misma función clave: hacer un code review (revisión de código), evitar que se rompa el proyecto en producción y aprender de tus compañeros.\n\nEn palabras cortas: PR y MR son dos nombres para la misma buena práctica; pedir permiso y revisión antes de unir tus cambios al proyecto final.\n\nDesliza para ver la guía visual 👉\n\nLee la guía completa en el blog josetejero.com en la serie «Git, Merge & Deploy».",
  "hashtags": [
    "git",
    "github",
    "gitlab",
    "desarrolloweb",
    "programacion",
    "aprenderaprogramar",
    "devmexico"
  ],
  "imagePrompt": "Una persona joven sentada frente a un escritorio de madera con una laptop abierta, mostrando en pantalla diagramas de flujo de trabajo colaborativo, mientras una compañera a su lado observa con atención y señala la pantalla.",
  "network": "instagram",
  "carouselImagePrompts": [
    "Una persona joven sentada frente a un escritorio de madera con una laptop abierta, mostrando en pantalla diagramas de flujo de trabajo colaborativo, mientras una compañera a su lado observa con atención y señala la pantalla.",
    "Dos personas en un taller creativo revisando juntas un cuaderno de notas y bocetos sobre una mesa amplia de madera, con tazas de café y material de oficina alrededor.",
    "Un escritorio ordenado con dos monitores contiguos: uno muestra una interfaz de Git en GitHub y el otro una pantalla de GitLab, enfocando las barras laterales y los paneles de control de ramas de código.",
    "Un desarrollador joven sonriendo con tranquilidad frente a la pantalla de su computadora portátil tras aprobar una tarea en equipo, con un termo de agua y audífonos sobre el escritorio."
  ]
}
```

</details>

- Tokens: input 11498 / output 1925 (razonamiento 1238) / total 13423
- Primer token visible: 15.5 s · total 18.0 s · costo $0.0140

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 0, «Lee la guía completa en el blog» 1, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

### anthropic:claude-sonnet-5-5

#### Voz: Divulgador tech (el blog del founder)

Ya te dejé el borrador del carrusel para Instagram, con 5 slides.

- **Analogía:** usé una cocina de restaurante. Un cocinero propone un platillo nuevo y la chef lo prueba antes de meterlo al menú. Así evité la analogía de la casa en obra que ya usas en otros posts.
- **Pull Request vs Merge Request:** el caption explica que es el mismo proceso con otro nombre. GitHub dice Pull Request y GitLab dice Merge Request.
- **Parte práctica:** arranca con «Comencemos 🚀» y trae 5 pasos, desde crear la branch hasta el merge.
- **Slides:**
  1. Portada: el cocinero le entrega el platillo a la chef.
  2. La chef prueba el platillo, que representa el code review.
  3. Dos chefs de restaurantes distintos con el mismo platillo, que representan los dos nombres.
  4. Las manos de alguien en la laptop, con la lista de pasos.
  5. El platillo ya servido, que representa el merge.
- **Cierre:** el caption termina con «En palabras cortas», el CTA al blog (josetejero.com) y una invitación a guardar el post.

Las imágenes salen sin texto, así que la explicación va en el caption. Si quieres letras dentro de los slides, como títulos cortos, dime cuáles y las agrego.

También puedo contarlo desde tu experiencia. Si me cuentas cómo fue tu primer Pull Request, lo meto en el caption.

- ¿Trae lo que pedía (github, gitlab)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Pull Request vs Merge Request: ¿cuál es la diferencia? 🤔\n\nImagínate que trabajas en la cocina de un restaurante y se te ocurre un platillo nuevo. No lo metes al menú así nomás: primero se lo llevas a la chef, lo prueba, te dice qué ajustar y, si le gusta, lo agrega a la carta.\n\nEso es un Pull Request (solicitud de integración): le pides a tu equipo que revise tus cambios, que está en tu rama o branch, antes de unirlos al código principal.\n\n¿Y el Merge Request? Es exactamente lo mismo, pero con otro nombre. GitHub le dice Pull Request. GitLab le dice Merge Request. Cambia la etiqueta, no el proceso.\n\nCómo abrir uno 🚀\n\nComencemos 🚀\n1. Crea tu branch y haz tus cambios.\n2. Súbela al repositorio con git push.\n3. Abre el Pull Request y explica qué cambiaste y por qué.\n4. Espera el code review (revisión de código) y ajusta lo que te pidan.\n5. Cuando lo aprueben, se hace el merge (la unión) al código principal.\n\nEn palabras cortas: tú propones, el equipo revisa y, si todo va bien, tu cambio entra al proyecto.\n\nLee la guía completa en el blog: josetejero.com\n\nGuárdalo para cuando abras tu primer PR 📌",
  "hashtags": [
    "git",
    "github",
    "gitlab",
    "pullrequest",
    "mergerequest",
    "programacion",
    "desarrolloweb",
    "aprendeaprogramar"
  ],
  "imagePrompt": "Un cocinero joven en la cocina de un restaurante le entrega con nervios un platillo recién creado a la chef, que lo recibe con curiosidad. Plano medio, los dos de frente sobre la barra de trabajo, con otros cocineros al fondo.",
  "network": "instagram",
  "carouselImagePrompts": [
    "Un cocinero joven en la cocina de un restaurante le entrega con nervios un platillo recién creado a la chef, que lo recibe con curiosidad. Plano medio, los dos de frente sobre la barra de trabajo, con otros cocineros al fondo.",
    "La chef probando con una cuchara el platillo nuevo mientras el cocinero y otros dos compañeros esperan su opinión, en una cocina profesional. Plano medio, la chef en el centro.",
    "Dos chefs de restaurantes distintos, cada uno con su delantal y en su propia cocina, sosteniendo el mismo platillo y chocando los puños en el centro de la imagen, como señal de que es lo mismo con otro nombre.",
    "Primer plano de las manos de una persona escribiendo en una laptop sobre un escritorio, con la pantalla mostrando una lista de cambios de código, junto a una taza de café y una libreta con una lista de pasos.",
    "Una mesa de restaurante con el platillo nuevo ya servido, y al fondo la chef y el cocinero sonriendo satisfechos mientras un cliente lo prueba. Plano abierto con el platillo en primer plano."
  ]
}
```

</details>

- Tokens: input 19039 / output 2865 (razonamiento 1141) / total 21904
- Primer token visible: 11.2 s · total 24.5 s · costo $0.0667

- ¿Frases de firma de más?: SÍ («En palabras cortas» en el chat, junto a la card; «Comencemos 🚀» en el chat, junto a la card) ❌ · «En palabras cortas» 2, «Comencemos 🚀» 2, «Lee la guía completa en el blog» 1, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: SÍ (casa en obra) ❌
- ¿Vivencia en primera persona?: no ✅

## tool-post-hook-git (espera tool call)

> Arma un post para LinkedIn sobre qué es un hook de git, con el pre-commit como ejemplo: que corra el lint y los tests antes de dejarte hacer el commit.

### openai:gpt-6-luna@high

#### Voz: Divulgador tech (el blog del founder)

Listo: armé un borrador para LinkedIn que explica qué es un Git hook y usa `pre-commit` para correr el linter y los tests antes del commit.

- ¿Trae lo que pedía (script|automatic, bloque|cancel|abort|detien|frena|impide|notedeja)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "Un Git hook (gancho de Git) es como una revisión rápida antes de entregar un paquete: Git ejecuta un comando automáticamente cuando ocurre cierta acción.\n\nComencemos 🚀\n\nUn ejemplo común es el hook `pre-commit`. Se ejecuta justo antes de crear un commit. Puedes configurarlo para correr el linter y los tests; si algo falla, el commit se detiene y puedes corregirlo antes de guardar esos cambios en el historial.\n\nAsí detectas problemas temprano, sin depender de acordarte de correr las verificaciones cada vez. Eso sí: el hook ayuda, pero no reemplaza el CI ni la revisión del equipo.\n\nEn palabras cortas: un hook automatiza una tarea en un momento específico de Git. `pre-commit` puede revisar tu código antes de dejarte hacer el commit.",
  "hashtags": [],
  "network": "linkedin"
}
```

</details>

- Tokens: input 9127 / output 240 (razonamiento 0) / total 9367
- Primer token visible: 2.1 s · total 6.2 s · costo $0.0002

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

### google:gemini-3.8-flash@medium

#### Voz: Divulgador tech (el blog del founder)

Ya quedó listo el borrador para LinkedIn.

Usé la analogía del cadenero en la puerta para explicar el concepto de forma clara, mantuve las traducciones de los términos técnicos en inglés entre paréntesis y cerré con tu resumen corto y el enlace al blog.

Si quieres agregar alguna anécdota personal sobre algún bug o error específico que un pre-commit te haya salvado en un proyecto real, cuéntame y la integramos.

- ¿Trae lo que pedía (script|automatic, bloque|cancel|abort|detien|frena|impide|notedeja)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "Imagínate que vas a entrar a un evento importante y en la puerta hay un cadenero muy estricto: antes de dejarte pasar, revisa que traigas tu boleto en mano y que cumplas con el código de vestimenta. Si algo no cuadra, no entras hasta corregirlo.\n\nEso es exactamente lo que hace un git hook (gancho de git) en tu flujo de trabajo.\n\nUn git hook no es más que un script automatizado que se ejecuta en momentos clave de Git: antes de guardar un cambio, antes de subirlo al servidor o al recibir código nuevo.\n\nEl más común y útil para el día a día es el pre-commit (antes de confirmar cambios).\n\nComencemos 🚀\n\n¿Cómo funciona en la práctica?\nCada vez que escribes `git commit`, este script salta de inmediato a hacer su chamba antes de registrar nada:\n\n1. Corre el linter (analizador de estilo de código): detecta variables sin usar, errores de sintaxis o espacios de más.\n2. Ejecuta los tests (pruebas unitarias): se asegura de que tus cambios no hayan roto alguna función que ya servía.\n\nSi el linter o alguna prueba falla, el commit se cancela al instante. Git te dice exactamente qué falló para que lo corrijas ahí mismo en tu máquina, evitando que subas código roto al repositorio compartido.\n\nEn palabras cortas: un git hook es tu primer filtro de calidad automático para no mandar errores vergonzosos al equipo.\n\nLee la guía completa en el blog: josetejero.com",
  "hashtags": [],
  "network": "linkedin"
}
```

</details>

- Tokens: input 10820 / output 1246 (razonamiento 789) / total 12066
- Primer token visible: 9.2 s · total 12.0 s · costo $0.0109

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 1, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

### anthropic:claude-sonnet-5-5

#### Voz: Divulgador tech (el blog del founder)

Ya tienes el borrador del post para LinkedIn. Lo armé con la analogía del filtro de seguridad del aeropuerto. Incluye un ejemplo práctico con `npm run lint && npm test` y tres avisos: adaptarlo a tu stack, que `.git/hooks` no se comparte con el equipo (por eso Husky) y el `--no-verify`.

No metí ninguna anécdota tuya porque no me has contado una. Si ya usaste hooks en un proyecto, cuéntame qué pasó, por ejemplo si un pre-commit te salvó de subir algo roto. Con eso le agrego la parte en primera persona.

- ¿Trae lo que pedía (script|automatic, bloque|cancel|abort|detien|frena|impide|notedeja)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "¿Alguna vez has hecho commit de algo que ni compilaba? A todos nos ha pasado. Para eso existen los git hooks (ganchos de git).\n\nImagínate el filtro de seguridad de un aeropuerto. Nadie te prohíbe viajar, pero antes de abordar tienes que pasar por la revisión. Si traes algo que no debes, no subes al avión. Un hook funciona igual: es un script que git ejecuta automáticamente en un momento específico, como antes de un commit, antes de un push o después de un merge.\n\nEl más popular es el pre-commit hook (gancho previo al commit). Corre justo antes de que git guarde tu commit. Si el script termina con error, el commit se cancela. Así, el lint y los tests se vuelven tu filtro de seguridad: si algo falla, no pasas.\n\nComencemos 🚀\n\n1. Crea el archivo .git/hooks/pre-commit con esto:\n\n#!/bin/sh\nnpm run lint && npm test\n\n2. Dale permisos de ejecución:\n\nchmod +x .git/hooks/pre-commit\n\n3. Haz un commit como siempre. Si el lint o los tests fallan, git te frena y te muestra el error. Lo corriges, vuelves a intentar y listo.\n\nTres detalles para que no te agarren desprevenido:\n- El ejemplo asume un proyecto con npm. Cambia los comandos por los de tu stack.\n- La carpeta .git/hooks no se comparte con el equipo. Para que todos usen el mismo hook, mira herramientas como Husky o pre-commit.\n- Si de verdad necesitas saltártelo en una urgencia, existe git commit --no-verify. Úsalo con cuidado.\n\nEn palabras cortas: un hook de git es un script automático que se dispara en un momento del flujo, y el pre-commit evita que subas código roto antes de que llegue a tu equipo.\n\n¿Ya usas hooks en tus proyectos o todavía todo depende de acordarte de correr los tests?",
  "hashtags": ["Git", "DesarrolloWeb", "CICD", "Programación", "DevTips"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 18216 / output 1752 (razonamiento 713) / total 19968
- Primer token visible: 8.0 s · total 17.4 s · costo $0.0540

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

## cicd-sin-tecnicismos

> Explícame qué es CI/CD sin tecnicismos, como si se lo contaras a alguien que no programa.

### openai:gpt-6-luna@high

#### Voz: Divulgador tech (el blog del founder)

**Comencemos 🚀**

Imagina una panadería que cambia una receta. Antes de vender el pan nuevo, alguien revisa que los ingredientes estén bien y que el resultado siga saliendo rico. Después, lo prepara para ponerlo a la venta o lo ofrece directamente.

CI/CD (continuous integration y continuous delivery/deployment: integración y entrega o despliegue continuos) hace algo parecido con las aplicaciones:

- **CI** revisa automáticamente cada cambio para detectar problemas pronto.
- **CD** ayuda a preparar y publicar esos cambios. A veces alguien da la aprobación final; otras, se publican automáticamente.

Así, las mejoras llegan a las personas más seguido y con menos sorpresas. No significa que una máquina haga todo: el equipo decide qué cambios hacer y puede revisar antes de publicarlos.

**En palabras cortas:** CI/CD es una forma de revisar y entregar cambios de manera constante y ordenada.

- ¿Trae lo que pedía (integr|junt, publica|despliegue|deploy|entrega|lanz)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 4432 / output 931 (razonamiento 739) / total 5363
- Primer token visible: 6.6 s · total 7.3 s · costo $0.0005

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

### google:gemini-3.8-flash@medium

#### Voz: Divulgador tech (el blog del founder)

Imagínate la cocina de un restaurante bastante concurrido.

Cuando varios cocineros están preparando platillos al mismo tiempo, el mayor riesgo es que alguien le eche el doble de sal a la salsa o use un ingrediente que ya caducó. Si nadie revisa nada y sacan los platos al comensal, la experiencia va a ser un desastre.

Para evitar eso, implementan un sistema automático:

### 🍳 CI: Continuous Integration (integración continua)

Cada vez que un cocinero termina de picar un ingrediente o preparar una salsa, una pequeña estación de prueba automática checa que la receta esté al pie de la letra, que la temperatura sea la correcta y que no choque con lo que preparó el compañero de al lado.

Si algo no cuadra, suena una chicharra al instante. El cocinero arregla su parte en cinco minutos y listo: nadie tiene que esperar al final del turno para descubrir que toda la comida del día se echó a perder.

En el software pasa igual: cada cambio de código que sube un programador se prueba en automático con el resto del proyecto para asegurar que nada se rompa.

### 🍽️ CD: Continuous Delivery o Continuous Deployment (entrega o despliegue continuo)

Una vez que el platillo pasó todas las pruebas de sabor y calidad, una banda transportadora lo lleva directo a la mesa del cliente, recién salido del sartén, sin que el mesero tenga que hacer malabares ni la cocina tenga que cerrar tres horas para servir una orden.

En desarrollo, esto significa que cuando el código está probado y aprobado, se sube automáticamente a internet para que los usuarios vean las mejoras o correcciones al momento, sin pausas ni pantallas de «sitio en mantenimiento».

---

En palabras cortas: CI se asegura de que lo que construyes no esté roto antes de juntarlo, y CD se encarga de ponerlo en manos de la gente de forma automática y sin tropiezos.

- ¿Trae lo que pedía (integr|junt, publica|despliegue|deploy|entrega|lanz)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 4797 / output 1371 (razonamiento 950) / total 6168
- Primer token visible: 8.3 s · total 11.8 s · costo $0.0087

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 0, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

### anthropic:claude-sonnet-5-5

#### Voz: Divulgador tech (el blog del founder)

## Qué es CI/CD

Imagínate una panadería con varios panaderos. Cada uno puede cambiarle algo a la receta: menos azúcar, otro tipo de harina, un glaseado nuevo. Si cada quien hace su cambio por su lado y nadie prueba nada, un día sale un pan raro y ya está en la vitrina.

CI/CD es el sistema que evita eso.

## La primera parte: CI

**CI** viene de Continuous Integration (integración continua). Cada vez que alguien cambia la receta, el sistema hace tres cosas solo, sin que nadie se lo pida:

1. Junta el cambio con la receta de todos los demás.
2. Hornea un pan de prueba.
3. Revisa que sepa bien, que no se queme y que no le haya roto nada a los otros panes.

Si algo sale mal, avisa al instante y al panadero que hizo el cambio, no tres semanas después.

## La segunda parte: CD

**CD** viene de Continuous Delivery (entrega continua). Cuando el pan de prueba pasa todo, el sistema lo manda solo a las sucursales. Nadie tiene que cargar charolas ni acordarse de los pasos.

En software, esas "sucursales" son la página o la app que ve la gente. Se llama deploy (publicar los cambios).

## Por qué importa

- Los errores se detectan rápido, cuando todavía son chicos.
- Se publican cambios chiquitos y seguidos, no un cambio enorme que da miedo.
- Nadie depende de que "el que sabe" se acuerde de todos los pasos.

En palabras cortas: CI/CD es un robot que prueba cada cambio y, si todo sale bien, lo publica por ti.

Si quieres, te lo convierto en un post para alguna red o te armo un ejemplo más cercano a lo que haces tú.

- ¿Trae lo que pedía (integr|junt, publica|despliegue|deploy|entrega|lanz)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 8301 / output 1085 (razonamiento 443) / total 9386
- Primer token visible: 5.3 s · total 11.2 s · costo $0.0275

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 0, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

---

## Consumo de tokens por proveedor (5 prompts × 1 voces)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                           | Input | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| -------------------------------- | ----- | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `openai:gpt-6-luna@high`         | 38359 | 5066   | 3477         | 69%            | 6.6 s / 8.7 s                 | $0.0007         |
| `google:gemini-3.8-flash@medium` | 42922 | 7132   | 4519         | 63%            | 9.2 s / 15.5 s                | $0.0107         |
| `anthropic:claude-sonnet-5-5`    | 72547 | 9677   | 4000         | 41%            | 8.0 s / 11.2 s                | $0.0484         |

## La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                           | Voz             | Turnos | Frases de más (turnos) | Apariciones por frase                                                                                         | Copias | Vivencias |
| -------------------------------- | --------------- | ------ | ---------------------- | ------------------------------------------------------------------------------------------------------------- | ------ | --------- |
| `openai:gpt-6-luna@high`         | divulgador-tech | 5      | 1 (1)                  | «En palabras cortas» 6, «Comencemos 🚀» 5, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0 | 0      | 0         |
| `google:gemini-3.8-flash@medium` | divulgador-tech | 5      | 0 (0)                  | «En palabras cortas» 5, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 2, «¿Construimos algo juntos?» 1 | 0      | 0         |
| `anthropic:claude-sonnet-5-5`    | divulgador-tech | 5      | 2 (1)                  | «En palabras cortas» 6, «Comencemos 🚀» 4, «Lee la guía completa en el blog» 1, «¿Construimos algo juntos?» 1 | 1      | 0         |

## Veredicto (juicio humano)

| Modelo                           | Registro cultural (1-5) | Tool calling | Notas |
| -------------------------------- | ----------------------- | ------------ | ----- |
| `openai:gpt-6-luna@high`         |                         |              |       |
| `google:gemini-3.8-flash@medium` |                         |              |       |
| `anthropic:claude-sonnet-5-5`    |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
