# Suite de regresión cultural — 2026-12-21

System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `openai:gpt-6-luna@high`, `google:gemini-3.8-flash@medium`, `anthropic:claude-sonnet-5-5`.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

## tool-guion-ia-vs-motion (espera tool call)

> Quiero un guion para TikTok de 30 a 45 segundos que explique la diferencia entre un video hecho 100% con IA y uno de motion graphics. Que enganche desde el primer segundo.

### openai:gpt-6-luna@high

Ya tienes el borrador para TikTok, con un gancho inicial y una duración estimada de 38–43 segundos.

- ¿Trae lo que pedía (motiongraphics|motion)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_video)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_video</code></summary>

```json
{
  "hook": "¿Un video con animaciones ya es IA? No necesariamente.",
  "script": "[0–3 s] ¿Un video con animaciones ya es IA? No necesariamente.\n\n[3–14 s] Un video hecho 100% con IA se crea principalmente con herramientas generativas: pueden producir imágenes, clips, voces o música a partir de instrucciones. La IA genera el contenido.\n\n[14–27 s] En motion graphics, en cambio, se diseñan y animan elementos gráficos: textos, formas, íconos y composiciones. El movimiento suele construirse y controlarse con software de animación.\n\n[27–37 s] La diferencia clave: IA generativa crea contenido; motion graphics anima diseño. Y ojo: pueden combinarse. Un proyecto de motion graphics también puede usar IA como apoyo.\n\n[37–42 s] ¿Cuál te conviene? Depende de lo que quieras contar y del control visual que necesites.",
  "caption": "IA generativa y motion graphics no son lo mismo, aunque pueden combinarse. La diferencia está en cómo se crea y se anima el contenido. ¿Cuál usarías para tu próximo video?",
  "hashtags": ["InteligenciaArtificial", "MotionGraphics", "VideoMarketing", "CreaciónDeContenido"],
  "recordingNotes": "Duración estimada: 38–43 segundos. Abre con la pregunta directo a cámara y usa rótulos breves para contrastar: «IA: genera contenido» y «Motion graphics: anima diseño». Cierra con la pregunta a la audiencia.",
  "network": "tiktok"
}
```

</details>

- Tokens: input 6917 / output 458 (razonamiento 80) / total 7375
- Primer token visible: 4.3 s · total 9.1 s · costo $0.0006

### google:gemini-3.8-flash@medium

Te preparé el borrador del guion para TikTok con un gancho directo para retener la atención desde el primer segundo y una estructura contrastada que explica ambos formatos en unos 35 a 40 segundos.

En las notas de grabación te dejé recomendaciones de apoyo visual (B-roll de ejemplos de IA y animación vectorial) para dinamizar el ritmo. Puedes revisar y ajustar el borrador cuando gustes.

- ¿Trae lo que pedía (motiongraphics|motion)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_video)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_video</code></summary>

```json
{
  "hook": "¿Crees que la inteligencia artificial ya reemplazó al motion graphics? Spoiler: ni de chiste.",
  "script": "[0:00 - 0:06]\n¿Crees que la inteligencia artificial ya reemplazó al motion graphics? Spoiler: ni de chiste, y te explico la diferencia en 30 segundos.\n\n[0:06 - 0:18]\nUn video 100% hecho con IA se crea a partir de prompts. Es brutal para generar tomas cinematográficas, texturas y conceptos visuales en segundos. ¿El detalle? El control. Pedirle cambios milimétricos o mantener la consistencia exacta de un personaje todavía es un reto.\n\n[0:18 - 0:30]\nEl motion graphics, en cambio, es diseño gráfico en movimiento con precisión quirúrgica. Cada tipografía, logotipo, dato en pantalla y color de tu marca aparece exactamente donde tú decides. Cero alucinaciones.\n\n[0:30 - 0:40]\n¿La realidad? No compiten: la IA te genera el arte conceptual y el motion graphics le da estructura y claridad al mensaje. ¿Tú cuál prefieres para tu contenido?",
  "caption": "Muchos piensan que la inteligencia artificial vino a reemplazar al motion graphics, pero la realidad es muy diferente. 👀 Te explico la diferencia en 40 segundos y por qué en realidad hacen el equipo perfecto. ¿Cuál usas más tú?",
  "hashtags": [
    "motiongraphics",
    "inteligenciaartificial",
    "animacion",
    "creadoresdecontenido",
    "ediciondevideo"
  ],
  "recordingNotes": "- Graba a cámara fija, encuadre vertical medio, hablando con energía y ritmo constante.\n- En la parte donde hablas de IA, inserta en pantalla clips rápidos generados por IA (paisajes o rostros hiperrealistas).\n- En la parte de motion graphics, muestra ejemplos de tipografía cinética, interfaces o vectores animados con After Effects.\n- Agrega subtítulos dinámicos al centro con palabras clave resaltadas en color.",
  "network": "tiktok"
}
```

</details>

- Tokens: input 8542 / output 1481 (razonamiento 920) / total 10023
- Primer token visible: 12.1 s · total 14.6 s · costo $0.0109

### anthropic:claude-sonnet-5-5

Ya tienes el borrador del guion para TikTok. Dura unos 43 segundos y está pensado así:

- **Gancho (0-3 s):** arranca con un error que seguro te ha pasado: "Si tu video con IA no se ve como lo imaginaste…". Va directo, sin saludo.
- **Desarrollo (3-36 s):** primero explica la IA (rápida, pero con poco control). Luego el motion graphics (diseñado capa por capa y exacto). Termina con una regla simple para elegir entre los dos.
- **Cierre (36-43 s):** propone combinarlos y hace una pregunta para que la gente comente.

También incluí notas de grabación. Te sugiero poner b-roll cada 3 o 4 segundos y subtítulos grandes. Si puedes, muestra el mismo concepto hecho con IA y con motion graphics, lado a lado.

¿Quieres que lo ajuste? Puedo hacerlo más corto, de unos 30 segundos, o darle un tono más irreverente o más técnico.

- ¿Trae lo que pedía (motiongraphics|motion)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_video)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_video</code></summary>

```json
{
  "hook": "Si tu video con IA no se ve como lo imaginaste, el problema no es tu prompt: lo que necesitabas era motion graphics.",
  "script": "[0-3 s | GANCHO, a cámara] Si tu video con IA no se ve como lo imaginaste, el problema no es tu prompt: lo que necesitabas era motion graphics.\n\n[3-13 s | IA] Un video 100% con IA lo describes con texto y la IA inventa cada cuadro. Es rapidísimo y puede sorprenderte, pero no controlas el detalle: el texto sale chueco, el logo cambia y, si lo repites, te sale otro video distinto.\n\n[13-25 s | MOTION GRAPHICS] En motion graphics tú diseñas todo, capa por capa: textos, formas, logo, colores. Cada movimiento lo decides tú. Tarda más, pero queda exacto. Y si cambia un dato, lo editas y exportas de nuevo.\n\n[25-36 s | CUÁNDO USAR CADA UNO] ¿Quieres una escena imposible o probar ideas rápido? IA. ¿Necesitas tu marca, cifras o textos que se lean perfecto? Motion graphics.\n\n[36-43 s | CIERRE] Y lo mejor es combinarlos: IA para el fondo y motion graphics para lo que tiene que quedar perfecto. ¿Cuál usas tú? Cuéntamelo en los comentarios.",
  "caption": "IA vs. motion graphics: no son lo mismo y elegir bien te ahorra horas. ¿Cuál usas tú? 👇",
  "hashtags": [
    "motiongraphics",
    "IA",
    "inteligenciaartificial",
    "edicióndevideo",
    "creadoresdecontenido",
    "tiktokmexico"
  ],
  "recordingNotes": "Graba el gancho a cámara, cerca y con energía, sin saludo ni presentación: arranca directo con la frase. Para el resto, alterna con b-roll cada 3-4 segundos: un clip generado con IA (con algún detalle torcido, como texto deforme) contra una animación limpia de motion graphics con texto y logo. Pon subtítulos grandes en pantalla. En el cierre, vuelve a cámara para preguntar y detonar comentarios. Si puedes, muestra el mismo concepto hecho de las dos formas, lado a lado, para que se vea la diferencia.",
  "network": "tiktok"
}
```

</details>

- Tokens: input 14120 / output 1980 (razonamiento 658) / total 16100
- Primer token visible: 7.6 s · total 18.4 s · costo $0.0480

## explica-git

> Explícame qué es git y qué tiene que ver con GitHub y GitLab, sencillo, como para alguien que apenas empieza a programar. Mucha gente cree que son lo mismo.

### openai:gpt-6-luna@high

Piensa que estás escribiendo un programa y quieres guardar cómo va cambiando, sin perder versiones anteriores.

- **Git** es la herramienta que registra esos cambios. Te permite guardar “puntos de control” de tu proyecto y regresar a una versión anterior si algo sale mal.
- **GitHub** y **GitLab** son plataformas en línea donde puedes guardar proyectos que usan Git y colaborar con otras personas. También ofrecen herramientas para revisar cambios, organizar tareas y publicar proyectos.

Una analogía: **Git es como el sistema para llevar el historial de cambios de un cuaderno; GitHub y GitLab son lugares en línea donde guardas ese cuaderno y lo compartes con tu equipo.**

Por ejemplo: haces cambios en tu código y Git los registra. Después, puedes subir el proyecto a GitHub o GitLab para tener una copia en línea y colaborar con otras personas.

En corto: **Git es la herramienta de control de versiones; GitHub y GitLab son servicios que trabajan con Git.** No son lo mismo, aunque suelen usarse juntos.

- ¿Trae lo que pedía (github, gitlab)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 3229 / output 317 (razonamiento 96) / total 3546
- Primer token visible: 3.8 s · total 5.4 s · costo $0.0002

### google:gemini-3.8-flash@medium

Es súper común confundirlos al inicio. La forma más fácil de entender la diferencia es con una analogía del día a día:

Imagina que estás escribiendo un libro:

- **Git** es la función de _guardar_ y el _historial de cambios_ (Ctrl + Z con esteroides) en tu computadora.
- **GitHub y GitLab** son como _Google Drive_ o la red social donde subes ese libro para que no se te pierda y para que otros puedan leerlo o editarlo contigo.

Aquí te lo desgloso paso a paso:

---

### 1. ¿Qué es Git? (La herramienta local)

**Git es un programa que instalas en tu computadora.** Funciona en tu máquina, en tu terminal o editor de código, y **no necesita internet** para funcionar.

- **¿Para qué sirve?** Es un _sistema de control de versiones_. Cada vez que haces un avance importante en tu código, le tomas una especie de "foto" a tu proyecto (un _commit_).
- **El problema que resuelve:** Dile adiós a carpetas tipo:
  - `proyecto_final`
  - `proyecto_final_ahora_si`
  - `proyecto_final_este_es_el_bueno_v2`
- Con Git, tienes una línea de tiempo limpia: puedes ver exactamente qué línea cambiaste hace tres meses, quién la cambió y, si algo explota, regresar en el tiempo al punto exacto donde todo funcionaba.

---

### 2. ¿Qué son GitHub y GitLab? (La nube y el trabajo en equipo)

Git por sí solo se queda encerrado en tu computadora. Si tu disco duro se daña hoy, pierdes todo tu historial.

Ahí es donde entran **GitHub** y **GitLab**: son **plataformas web en la nube** diseñadas para almacenar proyectos que usan Git.

Te permiten:

1. **Tener un respaldo seguro** de tu código en internet.
2. **Trabajar en equipo:** varias personas pueden programar sobre el mismo proyecto a la vez sin pisarse el código entre sí.
3. **Mostrar tu trabajo:** funcionan como tu portafolio profesional ante reclutadores y otros desarrolladores.

---

### 3. ¿En qué se diferencian GitHub y GitLab entre sí?

En lo esencial hacen exactamente lo mismo (alojar repositorios de Git), pero tienen enfoques algo distintos:

- **GitHub:** Es el rey de la popularidad (propiedad de Microsoft). Es la red por excelencia del código abierto (_open source_). Si quieres que la comunidad vea tus proyectos o colaborar en herramientas famosas, casi todo el mundo está en GitHub.
- **GitLab:** Es muy popular en empresas y entornos corporativos. Destaca mucho por sus herramientas integradas de DevOps y automatización (para probar y desplegar código automáticamente a servidores) y porque permite que una empresa instale GitLab en sus propios servidores privados si no quiere tener su código en servidores ajenos.

---

### En resumen:

- **Git:** El motor / la herramienta en tu compu para guardar el historial de cambios.
- **GitHub y GitLab:** Las plataformas en la nube donde subes ese historial para respaldarlo, colaborar y compartirlo.

¿Te queda más claro el panorama, o te gustaría ver cómo se traduce esto a los comandos básicos que vas a usar al empezar?

- ¿Trae lo que pedía (github, gitlab)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 3543 / output 1490 (razonamiento 762) / total 5033
- Primer token visible: 8.0 s · total 14.4 s · costo $0.0082

### anthropic:claude-sonnet-5-5

# Git, GitHub y GitLab: no son lo mismo

## Git

**Git es una herramienta que se instala en tu computadora** y guarda el historial de cambios de tu código.

Imagina que escribes un documento y cada vez que llegas a un punto importante le tomas una "foto". Si algo se rompe, puedes volver a una foto anterior. Si quieres probar una idea loca, haces una copia paralela (una _rama_) sin arriesgar la versión buena.

Git sirve para:

- **Guardar versiones** de tu proyecto (a cada una se le llama _commit_).
- **Volver atrás** si cometiste un error.
- **Trabajar en ramas** para probar cosas sin romper lo principal.
- **Combinar el trabajo** de varias personas sin pisarse los cambios.

Funciona **sin internet**, todo vive en tu computadora.

## GitHub y GitLab

**GitHub y GitLab son sitios web que guardan tus proyectos de Git en internet.** Son como un Google Drive, pero hecho para código.

Te dan:

- **Un respaldo en la nube**: si se descompone tu laptop, tu código sigue ahí.
- **Colaboración**: otras personas pueden descargar tu proyecto, proponer cambios y revisar los tuyos (con los _pull requests_ en GitHub o _merge requests_ en GitLab).
- **Un portafolio público**: puedes mostrar tus proyectos.
- **Extras**: seguimiento de tareas y errores, y automatización de pruebas y despliegues.

GitHub es el más popular, sobre todo para proyectos abiertos y portafolios. GitLab es muy fuerte en equipos y empresas, y ofrece herramientas de automatización integradas. También existen alternativas como Bitbucket.

## Una analogía

| Concepto            | Analogía                                                                                                                      |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| **Git**             | El motor de control de versiones (como el "historial de versiones" de un documento)                                           |
| **GitHub / GitLab** | Plataformas donde subes ese historial para respaldarlo y compartirlo (como YouTube o Instagram para videos, pero para código) |

Un video se puede grabar sin subirlo a ninguna red. Igual, puedes usar Git sin GitHub. Pero no puedes usar GitHub ni GitLab sin Git, porque esas plataformas están construidas alrededor de él.

## Cómo se ve en la práctica

```bash
git init                      # empiezas a usar Git en tu carpeta
git add .                     # eliges qué cambios guardar
git commit -m "Primera versión"   # tomas la "foto"
git push                      # la subes a GitHub o GitLab
```

Los tres primeros comandos son solo Git, en tu computadora. El `git push` es el que conecta con GitHub o GitLab.

## Resumen en una línea

**Git es la herramienta, y GitHub y GitLab son los lugares en internet donde guardas y compartes lo que haces con ella.**

Si quieres, te armo una guía de los primeros comandos para practicar. También puedo convertir esta explicación en un post, por ejemplo un carrusel para Instagram o un hilo para X.

- ¿Trae lo que pedía (github, gitlab)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 6231 / output 1138 (razonamiento 43) / total 7369
- Primer token visible: 1.5 s · total 10.2 s · costo $0.0238

## tool-carrusel-pr-mr (espera tool call)

> Hazme un carrusel para Instagram que explique qué es un Pull Request y en qué se diferencia de un Merge Request, para gente que apenas empieza con git.

### openai:gpt-6-luna@high

Listo: preparé el borrador del carrusel para Instagram, con cinco slides para explicar qué hacen los Pull Requests y Merge Requests y en qué se distinguen.

- ¿Trae lo que pedía (pullrequest, mergerequest, github, gitlab)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Pull Request o Merge Request? Si apenas empiezas con Git, quédate con esto: ambos sirven para proponer cambios de una rama y pedir que los revisen antes de integrarlos en otra. La diferencia principal es el nombre que usa cada plataforma: GitHub habla de Pull Requests y GitLab, de Merge Requests. Guarda este carrusel para tu próximo proyecto 👩‍💻",
  "hashtags": [
    "Git",
    "Programación",
    "DesarrolloDeSoftware",
    "GitHub",
    "GitLab",
    "AprenderACodificar"
  ],
  "network": "instagram",
  "carouselImagePrompts": [
    "Portada educativa para principiantes de Git: una persona frente a una laptop donde se ve un diagrama simple de dos ramas que se unen. Incluir exactamente el texto: «Pull Request vs. Merge Request» y debajo «¿Qué cambia?»",
    "Diagrama de flujo sencillo con una rama llamada «feature» que propone sus cambios a una rama llamada «main», con dos personas revisando el cambio antes de unir las ramas. Incluir exactamente el texto: «Un Pull Request propone cambios de una rama a otra» y «Antes de integrarlos, se pueden revisar y comentar».",
    "Vista conceptual de una revisión de código en laptop, con una persona señalando una lista de cambios y otra haciendo comentarios; incluir un pequeño símbolo de verificación para las pruebas. Incluir exactamente el texto: «El equipo puede revisar, comentar y ejecutar pruebas» y «Después, los cambios pueden integrarse».",
    "Dos tarjetas de plataforma colocadas lado a lado, una identificada como GitHub y otra como GitLab, con flechas que llevan a la misma acción de unir una rama de cambios con la rama principal. Incluir exactamente el texto: «GitHub: Pull Request (PR)» y «GitLab: Merge Request (MR)».",
    "Cierre visual para principiantes: dos etiquetas, «PR» y «MR», apuntan al mismo diagrama sencillo de ramas uniéndose; una persona principiante toma nota junto a su laptop. Incluir exactamente el texto: «En pocas palabras: misma idea, distinto nombre» y «PR en GitHub · MR en GitLab»"
  ]
}
```

</details>

- Tokens: input 7242 / output 806 (razonamiento 309) / total 8048
- Primer token visible: 7.7 s · total 15.3 s · costo $0.0006

### google:gemini-3.8-flash@medium

Ya te dejé listo el borrador del carrusel para Instagram con el copy y la propuesta visual para los 5 slides.

Explica de forma directa y sin tecnicismos complejos que ambos conceptos cumplen la misma función (revisar y fusionar código) y que la diferencia principal radica en la plataforma que utilices (GitHub vs. GitLab).

Puedes revisar el borrador, ajustar los textos de cada slide a tu gusto y generar las imágenes directo desde la publicación. ¿Quieres que afinemos algún detalle del copy o de las portadas?

- ¿Trae lo que pedía (pullrequest, mergerequest, github, gitlab)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Apenas estás aprendiendo Git y te topaste con estos dos términos? Tranquilo, es una de las dudas más comunes al empezar en el desarrollo colaborativo. 💻✨\n\nEn resumen:\n👉 Pull Request (PR) es el término que utiliza GitHub. Literalmente le estás pidiendo a tu equipo o al dueño del proyecto: «Oye, revisa mi rama y \"jala\" mis cambios a la rama principal».\n👉 Merge Request (MR) es el término que utiliza GitLab. Aquí el enfoque es más directo: «Pido autorización para fusionar mis cambios con la rama principal».\n\n¿La diferencia técnica? Ninguna. En la práctica sirven exactamente para lo mismo:\n1. Revisar código en equipo (code review).\n2. Dejar comentarios y sugerencias de mejora.\n3. Asegurar que las pruebas pasen antes de integrar cambios al proyecto.\n\nGuarda este post para tu próxima sesión de código y compártelo con alguien que esté dando sus primeros pasos en programación. 🚀",
  "hashtags": [
    "git",
    "github",
    "gitlab",
    "programacion",
    "desarrolloweb",
    "aprenderaprogramar",
    "devmexico",
    "juniorfrontend"
  ],
  "imagePrompt": "Una persona joven frente a una laptop en un escritorio de trabajo minimalista, sosteniendo con curiosidad dos tarjetas: una con el texto \"PR\" y otra con el texto \"MR\".",
  "network": "instagram",
  "carouselImagePrompts": [
    "Una persona joven frente a una laptop en un escritorio de trabajo minimalista, sosteniendo con curiosidad dos tarjetas: una con el texto \"PR\" y otra con el texto \"MR\".",
    "Una vista de primer plano de una pantalla que muestra un diagrama simple de ramas de código donde una rama secundaria solicita integrarse a la rama principal.",
    "Un diagrama conceptual de dos líneas de tiempo de desarrollo convergiendo fluidamente en una sola vía principal dentro de un espacio de trabajo ordenado.",
    "Una laptop sobre un escritorio mostrando en su pantalla dos ventanas abiertas en paralelo: una interfaz de GitHub y otra de GitLab, destacando el área de revisión de código.",
    "Una libreta de notas abierta sobre un escritorio junto a una taza de café, mostrando una lista de verificación con casillas marcadas para revisar antes de enviar código."
  ]
}
```

</details>

- Tokens: input 8302 / output 1291 (razonamiento 668) / total 9593
- Primer token visible: 8.8 s · total 32.3 s · costo $0.0100

### anthropic:claude-sonnet-5-5

Ya tienes el borrador del carrusel para Instagram, con 5 slides.

**Qué cuenta el carrusel:**

1. **Portada:** dos caminos que salen del mismo punto, para plantear la duda "¿PR o MR?".
2. **La rama:** una rama que sale del tronco principal, que representa tus cambios.
3. **Pull Request:** pedir que acepten tus cambios.
4. **Pull Request vs. Merge Request:** son lo mismo con distinto nombre. GitHub y Bitbucket dicen _Pull Request_, y GitLab dice _Merge Request_.
5. **La revisión:** el equipo revisa, aprueba y se hace el merge.

El caption explica la diferencia, da el paso a paso (rama, commits, PR/MR, revisión, merge) y cierra con una invitación a guardar y compartir. También agregué hashtags.

Las imágenes no llevan texto. Si quieres títulos dentro de cada slide, como "Pull Request = Merge Request", dímelo y los agrego en los prompts. Para generar las imágenes, hazlo desde el borrador. Ahí también puedes editar cualquier descripción antes.

- ¿Trae lo que pedía (pullrequest, mergerequest, github, gitlab)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Pull Request o Merge Request? Spoiler: es lo mismo 👀\n\nSi apenas empiezas con git, estos dos nombres confunden. Aquí va la versión corta:\n\n📌 Un Pull Request (PR) es una solicitud para que tus cambios se incorporen a la rama principal del proyecto. Antes de que eso pase, tu equipo puede revisarlos, comentarlos y aprobarlos.\n\n📌 ¿Y el Merge Request (MR)? Es exactamente lo mismo, pero con otro nombre. GitHub y Bitbucket le dicen Pull Request. GitLab le dice Merge Request.\n\nLa diferencia está en el enfoque del nombre:\n• Pull Request = \"te pido que jales (pull) mis cambios a tu rama\".\n• Merge Request = \"te pido que fusiones (merge) mis cambios con tu rama\".\n\nCómo funciona, paso a paso:\n1️⃣ Creas una rama nueva a partir de la principal.\n2️⃣ Haces tus cambios y tus commits.\n3️⃣ Abres el PR/MR y describes qué hiciste.\n4️⃣ Tu equipo lo revisa y te deja comentarios.\n5️⃣ Cuando lo aprueban, se hace el merge y tus cambios quedan en la rama principal.\n\nGuarda este post para cuando lo necesites y compártelo con alguien que esté aprendiendo git 💾\n\n¿Qué otro concepto de git te gustaría que explicara?",
  "hashtags": [
    "git",
    "github",
    "gitlab",
    "pullrequest",
    "mergerequest",
    "programacion",
    "aprendeaprogramar",
    "desarrolloweb",
    "devmexico"
  ],
  "imagePrompt": "Portada: una persona joven programadora sentada frente a una laptop, con una rama de árbol que sale del tronco principal dibujada como un camino que se bifurca sobre la pantalla; dos caminos que parten de un mismo punto, y un signo de interrogación flotando entre ellos. Composición centrada, con espacio libre arriba.",
  "network": "instagram",
  "carouselImagePrompts": [
    "Portada: una persona joven programadora sentada frente a una laptop, con una rama de árbol que sale del tronco principal dibujada como un camino que se bifurca sobre la pantalla; dos caminos que parten de un mismo punto, y un signo de interrogación flotando entre ellos. Composición centrada, con espacio libre arriba.",
    "Un tronco grueso de árbol que representa la rama principal de un proyecto, y de él sale una rama más delgada con unas hojas nuevas que representan cambios de código. Vista lateral, el tronco ocupa el lado izquierdo y la rama nueva se extiende hacia la derecha.",
    "Una mano que entrega un sobre sellado con un código brillante a otra mano que lo recibe, sobre un escritorio con una laptop al fondo; representa pedir que tus cambios sean aceptados. Composición en primer plano, las dos manos al centro.",
    "Dos puertas idénticas lado a lado con distintas placas en blanco, cada una con un logotipo abstracto diferente (un gato estilizado y un zorro estilizado), pero ambas conducen al mismo pasillo luminoso al fondo; representa que son lo mismo con distinto nombre. Composición simétrica.",
    "Un equipo de tres personas alrededor de una pantalla grande revisando cambios de código; una de ellas levanta el pulgar en señal de aprobación y la rama delgada se une de nuevo al tronco principal en la pantalla. Escena de oficina luminosa, plano medio."
  ]
}
```

</details>

- Tokens: input 14252 / output 2106 (razonamiento 332) / total 16358
- Primer token visible: 4.3 s · total 18.6 s · costo $0.0496

## tool-post-hook-git (espera tool call)

> Arma un post para LinkedIn sobre qué es un hook de git, con el pre-commit como ejemplo: que corra el lint y los tests antes de dejarte hacer el commit.

### openai:gpt-6-luna@high

Listo: preparé el borrador para LinkedIn sobre los hooks de Git, usando `pre-commit` para correr el lint y los tests antes de permitir el commit.

- ¿Trae lo que pedía (precommit, script|automatic)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "¿Qué es un *hook* de Git? Es un script que Git ejecuta automáticamente cuando ocurre una acción específica, como crear un commit.\n\nUn ejemplo útil es el *pre-commit*: corre antes de que Git guarde el commit. Puedes configurarlo para ejecutar el *lint* y los tests; si alguno falla, el hook bloquea el commit y te permite corregirlo primero.\n\nAsí, los problemas se detectan más cerca del momento en que se introducen y el equipo evita integrar cambios que no pasan las verificaciones básicas.\n\nEn pocas palabras: el *pre-commit* pone un control de calidad justo antes del commit.",
  "hashtags": [],
  "network": "linkedin"
}
```

</details>

- Tokens: input 6653 / output 201 (razonamiento 0) / total 6854
- Primer token visible: 1.1 s · total 4.9 s · costo $0.0002

### google:gemini-3.8-flash@medium

Ya quedó listo el borrador para LinkedIn.

Enfocamos el post en resolver un dolor común (romper el CI por un descuido), explicamos de manera clara qué es un hook y desglosamos el flujo paso a paso de `pre-commit` con sus beneficios prácticos (ahorro de tiempo, PRs limpios y herramientas recomendadas como Husky o el framework pre-commit).

Revisa el texto y avísame si quieres agregar algún ejemplo de código específico o ajustar el enfoque.

- ¿Trae lo que pedía (precommit, script|automatic)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "¿Cuántas veces has roto el pipeline de CI por olvidar correr el linter o una prueba rápida antes de hacer commit?\n\nA todos nos ha pasado: subes tu código, abres el PR con toda la confianza del mundo y, cinco minutos después, GitHub Actions te marca una ❌ roja por un punto y coma o un test que rompiste sin darte cuenta.\n\nPara evitar exactamente eso existen los **Git Hooks**.\n\n---\n\n### ¿Qué es un Git Hook?\nEn términos simples, un hook es un script personalizado que Git ejecuta de forma automática en momentos clave de su ciclo de vida (antes de confirmar cambios, antes de hacer push, al recibir un merge, etc.).\n\nViven dentro de tu repositorio local en la carpeta oculta `.git/hooks/` y actúan como \"filtros de seguridad\".\n\n---\n\n### El caso más útil para empezar: `pre-commit`\n\nComo su nombre lo indica, el hook `pre-commit` se dispara justo cuando ejecutas `git commit`, antes de que Git registre el cambio.\n\n¿Cómo funciona en la práctica?\n\n1. **Escribes tu código y lanzas el comando:**\n   `git commit -m \"feat: nueva funcionalidad\"`\n\n2. **El hook toma el control:**\n   En automático ejecuta las tareas que le hayas configurado, por ejemplo:\n   - Correr el formateador (Prettier, Black, etc.).\n   - Ejecutar el linter (ESLint, flake8, etc.).\n   - Correr las pruebas unitarias rápidas del proyecto.\n\n3. **La decisión:**\n   - ❌ **Si algo falla:** El proceso se aborta de inmediato. Git cancela el commit y te muestra el error en la terminal. Tu historial se mantiene limpio y corriges el detalle en segundos, en local.\n   -  **Si todo pasa:** El commit se completa sin problemas.\n\n---\n\n### ¿Por qué vale la pena implementarlo?\n\n• **Ahorras tiempo:** Descubres errores en 3 segundos en tu máquina en lugar de esperar 10 minutos a que falle el pipeline remoto.\n• **Revisiones de código más limpias:** Nadie pierde tiempo en los PRs señalando problemas de formato o estilos; la discusión se enfoca en la lógica del negocio.\n• **Fácil de estandarizar:** Con herramientas como **Husky** (en el ecosistema de Node/JS) o el framework **pre-commit** (en Python/multi-lenguaje), puedes versionar estas configuraciones para que todo el equipo trabaje con las mismas reglas.\n\nAutomatizar la calidad desde el primer commit es una de las mejores inversiones de tiempo para cualquier equipo de desarrollo.\n\n¿Ya utilizas hooks en tu flujo diario o confías en tu memoria antes de cada push? Te leo en los comentarios.",
  "hashtags": ["Git", "DesarrolloDeSoftware", "BuenasPracticas", "Programacion", "DevOps"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 8434 / output 1406 (razonamiento 647) / total 9840
- Primer token visible: 11.9 s · total 14.4 s · costo $0.0106

### anthropic:claude-sonnet-5-5

Ya dejé el borrador del post para LinkedIn.

- **Qué es un hook:** un script que git ejecuta solo cuando pasa algo, como un commit o un push.
- **Ejemplo con pre-commit:** un script mínimo que corre `npm run lint && npm test`. Si falla, git cancela el commit.
- **Beneficios y cuidados:** menos commits de "arreglo lint" y menos sorpresas en el CI. También menciona que los hooks no se versionan por defecto (Husky o pre-commit lo resuelven), que conviene no correr tests lentos en cada commit y que existe `--no-verify`.
- **Cierre:** una pregunta para que la gente comente.

Usé un tono neutro-profesional porque no tengo una Voz de marca tuya. Escribí el script con `npm`, y tendrías que cambiarlo si usas otro stack (por ejemplo `pytest` o `make test`). Si quieres, lo hago más corto, le doy un tono más casual o lo convierto en carrusel.

- ¿Trae lo que pedía (precommit, script|automatic)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "¿Cuántas veces has hecho commit y después te has dado cuenta de que el lint estaba fallando? 🙃\n\nPara eso existen los hooks de git.\n\nUn hook es un script que git ejecuta automáticamente cuando pasa algo: antes de un commit, antes de un push, después de un merge, etc. Viven en la carpeta .git/hooks de tu repositorio.\n\nEl ejemplo más útil: pre-commit.\n\nSe ejecuta justo antes de crear el commit. Si el script termina con error (exit code distinto de 0), git cancela el commit. Así de simple.\n\nUn ejemplo mínimo en .git/hooks/pre-commit:\n\n#!/bin/sh\nnpm run lint && npm test\n\nDale permisos de ejecución (chmod +x .git/hooks/pre-commit) y listo: si el lint o los tests fallan, no te deja hacer el commit.\n\nLo que ganas:\n✅ Detectas errores antes de que lleguen al repositorio\n✅ Menos commits de \"arreglo lint\" en tu historial\n✅ Menos sorpresas en el code review y en el CI\n\nAlgunos detalles que conviene tener en cuenta:\n• Los hooks de .git/hooks no se versionan, así que no se comparten con tu equipo por defecto. Herramientas como Husky o pre-commit (el framework) resuelven eso.\n• Si tus tests tardan mucho, nadie querrá hacer commits. Corre el lint sobre los archivos modificados y deja los tests lentos para el CI.\n• Con git commit --no-verify puedes saltarte el hook en una emergencia. Úsalo con criterio.\n\nUn hook no reemplaza al CI, pero te ahorra el viaje de ida y vuelta.\n\n¿Usas hooks en tus proyectos o prefieres dejarlo todo al CI? Te leo 👇",
  "hashtags": ["Git", "DesarrolloDeSoftware", "Programación", "BuenasPrácticas", "DevTools"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 13512 / output 1372 (razonamiento 239) / total 14884
- Primer token visible: 3.4 s · total 12.6 s · costo $0.0407

## cicd-sin-tecnicismos

> Explícame qué es CI/CD sin tecnicismos, como si se lo contaras a alguien que no programa.

### openai:gpt-6-luna@high

Imagina una panadería que prepara una receta nueva. Cada vez que alguien cambia algo, el equipo revisa que el pan siga saliendo bien. Si pasa la revisión, queda listo para llegar a las tiendas; a veces se envía automáticamente.

En software, **CI/CD** es una forma de hacer eso con una aplicación:

- **CI**: juntar los cambios de varias personas y revisarlos seguido para detectar problemas pronto.
- **CD**: dejar esos cambios listos para publicar y, según cómo esté configurado, publicarlos automáticamente.

En pocas palabras: **ayuda a mejorar una aplicación de manera frecuente y ordenada, con menos sorpresas al lanzar cambios**.

- ¿Trae lo que pedía (integracioncontinua, despliegue|deploy|entrega)?: falta integracioncontinua, despliegue|deploy|entrega ❌

- ¿Voseo?: no ✅

- Tokens: input 3214 / output 215 (razonamiento 71) / total 3429
- Primer token visible: 2.7 s · total 4.1 s · costo $0.0001

### google:gemini-3.8-flash@medium

Imagina que estás escribiendo un libro gigante a cuatro manos con varias personas, o armando un gran rompecabezas en equipo.

Antes, la forma tradicional de hacer software era esta: cada quien se iba a su rincón a programar durante meses y, el día de la entrega, intentaban juntar todo. El resultado casi siempre era un desastre: partes repetidas, piezas que no encajaban y errores por todos lados que tomaba semanas corregir.

**CI/CD** es un sistema automatizado para que eso no pase. Piensa en él como una **fábrica inteligente con banda transportadora**:

---

### 1. CI: Integración Continua (_Continuous Integration_)

**La regla de oro: juntar y probar el trabajo diario en porciones chiquitas.**

En lugar de esperar meses, cada programador sube los pequeños cambios que hizo en el día. Al subirlos, un "asistente automático" entra en acción de inmediato:

- Junta la pieza nueva con el resto del sistema.
- Hace cientos de pruebas rápidas (como un catador de calidad) para asegurarse de que lo nuevo funciona y que no rompió nada de lo que ya estaba hecho.
- Si algo falla, le avisa de inmediato al programador: _«Oye, la pieza que acabas de mandar hace que la puerta no cierre; arréglala antes de seguir»_.

Como los cambios son pequeños, encontrar y arreglar el fallo toma minutos, no semanas.

---

### 2. CD: Entrega o Despliegue Continuo (_Continuous Delivery / Deployment_)

**La regla de oro: llevar el producto terminado al público sin fricción.**

Una vez que la pieza nueva pasó todas las pruebas de calidad de la banda transportadora, el sistema la empaca y la pone a disposición de los usuarios de forma automática.

- **Sin CI/CD:** Para actualizar una aplicación había que avisar: _«El sistema estará fuera de servicio el domingo de 2:00 a 6:00 a.m. para mantenimiento»_, con el equipo rezando para que no fallara nada al reiniciar.
- **Con CI/CD:** La actualización se publica sola, en segundo plano, varias veces al día si es necesario, mientras la gente sigue usando la app sin notar ninguna interrupción.

---

### En resumen

- **CI** es el **control de calidad automático** que revisa cada pieza en cuanto se termina.
- **CD** es la **banda de entrega automática** que pone la mejora directamente en manos del cliente.

Juntos permiten que aplicaciones como WhatsApp, Netflix o Spotify arreglen fallas y saquen funciones nuevas todo el tiempo sin que el servicio se caiga.

- ¿Trae lo que pedía (integracioncontinua, despliegue|deploy|entrega)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 3531 / output 1392 (razonamiento 811) / total 4923
- Primer token visible: 8.5 s · total 13.4 s · costo $0.0079

### anthropic:claude-sonnet-5-5

CI/CD es una forma de automatizar el camino que recorre un cambio en un programa, desde que alguien lo escribe hasta que lo usa la gente.

**Una analogía: la cocina de un restaurante**

Imagina que eres chef y cambias una receta. Antes de que llegue a la mesa, pasa por esto:

1. **Integración continua (CI).** Cada cocinero entrega su parte del platillo varias veces al día, no todo al final de la semana. Cada vez que alguien entrega algo, un asistente lo prueba solo. Revisa si la salsa combina con la carne y si algo se rompió al juntar los ingredientes. Si hay un problema, se detecta en minutos y no días después, cuando ya es un desastre.

2. **Entrega continua (CD).** Si todo salió bien, el platillo queda listo y empacado para salir al comedor cuando tú des la señal.

3. **Despliegue continuo (también CD).** Es la versión más automática. Si todo salió bien, el platillo sale directo a la mesa, sin que nadie tenga que dar la orden.

**¿Por qué importa?**

- **Se encuentran los errores pronto.** Corregir algo pequeño al momento es mucho más fácil que desenredar un problema enorme semanas después.
- **Se publica más rápido.** Lo que antes tardaba semanas y requería a varias personas revisando a mano, ahora puede tardar minutos.
- **Hay menos nervios.** Como el proceso siempre es el mismo y está probado, lanzar una actualización deja de ser un evento estresante.
- **Se cometen menos errores humanos.** Un robot no se olvida de ningún paso.

**Un ejemplo cotidiano**

Piensa en cuando tu app del banco se actualiza y de pronto el botón de transferencias cambia de lugar. Detrás hay un equipo que hizo el cambio. Un sistema automático lo probó y comprobó que seguías pudiendo entrar, transferir y ver tu saldo. Después lo publicó, todo sin que nadie lo hiciera a mano.

**En una frase:** CI/CD es una línea de producción automática que prueba y publica cambios de software de forma rápida y segura.

Si quieres, también te lo puedo convertir en un post para LinkedIn, un guion para TikTok o un carrusel para Instagram.

- ¿Trae lo que pedía (integracioncontinua, despliegue|deploy|entrega)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 6204 / output 811 (razonamiento 0) / total 7015
- Primer token visible: 1.3 s · total 8.5 s · costo $0.0205

---

## Consumo de tokens por proveedor (5 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                           | Input | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| -------------------------------- | ----- | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `openai:gpt-6-luna@high`         | 27255 | 1997   | 556          | 28%            | 3.8 s / 7.7 s                 | $0.0003         |
| `google:gemini-3.8-flash@medium` | 32352 | 7060   | 3808         | 54%            | 8.8 s / 12.1 s                | $0.0095         |
| `anthropic:claude-sonnet-5-5`    | 54319 | 7407   | 1272         | 17%            | 3.4 s / 7.6 s                 | $0.0365         |

## Veredicto (juicio humano)

| Modelo                           | Registro cultural (1-5) | Tool calling | Notas |
| -------------------------------- | ----------------------- | ------------ | ----- |
| `openai:gpt-6-luna@high`         |                         |              |       |
| `google:gemini-3.8-flash@medium` |                         |              |       |
| `anthropic:claude-sonnet-5-5`    |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
