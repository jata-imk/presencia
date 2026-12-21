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

Listo: dejé armado el guion para TikTok, con un gancho desde el inicio y una duración estimada de 35–40 segundos.

- ¿Trae lo que pedía (motiongraphics|motion)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_video)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_video</code></summary>

```json
{
  "hook": "¿Un video hecho 100% con IA y uno de motion graphics son lo mismo? No: cambia qué estás animando.",
  "script": "¿Un video hecho 100% con IA y uno de motion graphics son lo mismo? No: cambia qué estás animando.\n\nComencemos 🚀\n\nEn un video hecho 100% con IA, le pides al modelo que genere escenas: personas, lugares y acciones. Es como pedir un platillo completo y recibirlo ya servido.\n\nEn motion graphics (gráficos en movimiento), animas elementos diseñados, como texto, íconos, formas o ilustraciones. Es como preparar cada ingrediente y decidir cuándo entra al plato.\n\nOjo: puedes usar IA para crear esos elementos; eso no hace que deje de ser motion graphics.\n\nEn palabras cortas: la IA genera escenas; motion graphics anima diseño. ¿Cuál usarías en tu próximo proyecto?",
  "caption": "No todo video con movimiento se crea de la misma manera. Aquí va la diferencia entre generar escenas con IA y animar elementos de diseño con motion graphics. ¿Cuál usarías para tu próximo proyecto?",
  "hashtags": ["IA", "MotionGraphics", "DesarrolloWeb", "CreadoresDeContenido", "Tecnología"],
  "recordingNotes": "Duración estimada: 35–40 segundos. Abre con la pregunta mirando directo a cámara. Al explicar cada opción, intercala un ejemplo visual: una escena generada con IA y luego texto o íconos animados. Mantén cortes ágiles y enfatiza el resumen final.",
  "network": "tiktok"
}
```

</details>

- Tokens: input 9011 / output 989 (razonamiento 603) / total 10000
- Primer token visible: 7.4 s · total 9.8 s · costo $0.0010

### google:gemini-3.8-flash@medium

#### Voz: Divulgador tech (el blog del founder)

Ya te dejé listo el borrador del guion para TikTok.

Tiene una duración estimada de unos 35 a 40 segundos, arranca con un gancho directo para retener al usuario en los primeros tres segundos y usa una analogía sencilla para marcar el contraste clave (el chef que improvisa vs. armar con bloques de Lego). También incluye las notas de grabación para que sepas qué recursos visuales apoyar en pantalla.

- ¿Trae lo que pedía (motiongraphics|motion)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_video)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_video</code></summary>

```json
{
  "hook": "Seguro has visto videos que se ven futuristas pero 'raros'... y otros que se sienten perfectos. ¿Cuál es el truco?",
  "script": "[0:00 - 0:05]\nSeguro has visto videos que se ven increíbles pero un poco raros... y otros con animaciones impecables. Te explico la diferencia.\n\n[0:05 - 0:15]\nUn video hecho 100% con IA funciona mediante text-to-video (texto a video). Es como pedirle a un chef que te prepare un platillo sorpresa: le das un prompt (instrucción de texto), la máquina sueña la escena y te la entrega. Se ve genial, pero si le dices «mueve ese vaso dos centímetros a la derecha», no puede: tiene que rehacer todo el video desde cero.\n\n[0:15 - 0:28]\nEn cambio, los motion graphics (gráficos en movimiento) son como construir con bloques de Lego. Cada elemento, color, texto y movimiento lo controlas tú al milímetro con keyframes (fotogramas clave). No hay sorpresas ni alucinaciones: todo va exactamente donde tú decides.\n\n[0:28 - 0:38]\nEn palabras cortas: la IA te da velocidad y sorpresa; los motion graphics te dan precisión y control total de tu marca.\n\n¿Tú cuál usarías para tu próximo proyecto?",
  "caption": "¿Cuál prefieres para tus proyectos? Te explico la diferencia real entre video con IA y motion graphics sin enredos. \n\n¿Construimos algo juntos?",
  "hashtags": ["ia", "motiongraphics", "creaciondecontenido", "tecnologia", "animacion"],
  "recordingNotes": "Grabación en vertical (9:16). Habla a cámara en plano medio con ritmo ágil y dinámico. Si puedes, inserta en pantalla dividida o b-roll un clip típico de video generado por IA (con ese ligero movimiento orgánico/onírico) y al lado una animación vectorial limpia de motion graphics.",
  "network": "tiktok"
}
```

</details>

- Tokens: input 10107 / output 1300 (razonamiento 729) / total 11407
- Primer token visible: 10.8 s · total 13.4 s · costo $0.0108

### anthropic:claude-sonnet-5-5

#### Voz: Divulgador tech (el blog del founder)

Ya te dejé el borrador del guion para TikTok. Dura unos 40 segundos y está en tu estilo casual.

- **Hook (0-3 s):** abre con un problema que seguro te ha pasado, el texto chueco y el logo que cambia en cada toma. Así enganchas desde el primer segundo, sin saludo.
- **Analogía del restaurante:** la IA es decirle al mesero «tráeme algo rico». Los motion graphics son pedir la hamburguesa con todo especificado.
- **Regla práctica:** IA para escenas y ambiente, motion graphics para texto, logo y datos. Esta parte arranca con tu «Comencemos 🚀».
- **Cierre:** el «En palabras cortas…» y tu CTA «¿Construimos algo juntos?».

También agregué notas de grabación, como cortes cada 3-4 segundos y subtítulos grandes, además del caption y los hashtags.

Si quieres, lo recorto a 30 segundos o le cambio el hook por una versión más polémica, como «Dejen de hacer todo con IA».

- ¿Trae lo que pedía (motiongraphics|motion)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_video)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_video</code></summary>

```json
{
  "hook": "¿Tu video con IA te sale con texto chueco y un logo que cambia en cada toma? No es tu culpa: estás usando la herramienta equivocada.",
  "script": "[0-3 s | HOOK, a cámara, directo]\n\"¿Tu video con IA te sale con texto chueco y un logo que cambia en cada toma? No es tu culpa: estás usando la herramienta equivocada.\"\n\n[3-12 s | Video 100% IA]\n\"Imagínate que entras a un restaurante y le dices al mesero: 'Tráeme algo rico'. Eso es un video 100% IA. Describes lo que quieres y la IA te sorprende con su propia versión. Es rapidísimo y se ve increíble, pero no controlas cada detalle. Hoy te sale perfecto y mañana, distinto.\"\n\n[12-24 s | Motion graphics]\n\"Ahora imagina que pides: 'Una hamburguesa, sin cebolla, el queso abajo y la salsa aparte'. Eso es motion graphics (gráficos en movimiento). Tú decides dónde entra cada texto, cada logo y cada color, y se repite idéntico las veces que quieras. Toma más tiempo, pero queda exacto.\"\n\n[24-34 s | Cuándo usar cada uno]\n\"Comencemos 🚀 con la regla fácil: ¿necesitas escenas, ambiente o ideas visuales? IA. ¿Necesitas texto legible, tu logo, tus datos o tu marca bien puesta? Motion graphics. Y lo mejor es combinarlos: la IA pone las escenas y los gráficos ponen lo que no puede fallar.\"\n\n[34-40 s | Cierre]\n\"En palabras cortas: la IA te sorprende, los motion graphics te obedecen. ¿Construimos algo juntos? Sígueme y cuéntame en comentarios cuál usas tú.\"",
  "caption": "IA vs motion graphics: uno te sorprende, el otro te obedece. ¿Cuál usas tú? 👇 ¿Construimos algo juntos?",
  "hashtags": [
    "IA",
    "MotionGraphics",
    "CreadoresDeContenido",
    "EdicionDeVideo",
    "TikTokMexico",
    "Automatizacion"
  ],
  "recordingNotes": "Graba el hook en plano medio, sin intro ni saludo, y arranca hablando desde el primer segundo. Corta cada 3-4 segundos o cambia de encuadre para mantener ritmo. En la parte de IA, puedes mostrar un clip generado con texto deforme en pantalla. En la de motion graphics, muestra una animación limpia con texto y logo. Pon subtítulos grandes y resalta las palabras «IA» y «Motion graphics» cuando las digas. Ritmo rápido, tono de plática. Al decir «En palabras cortas», pon el resumen como texto en pantalla.",
  "network": "tiktok"
}
```

</details>

- Tokens: input 17121 / output 2048 (razonamiento 547) / total 19169
- Primer token visible: 6.1 s · total 18.4 s · costo $0.0547

## explica-git

> Explícame qué es git y qué tiene que ver con GitHub y GitLab, sencillo, como para alguien que apenas empieza a programar. Mucha gente cree que son lo mismo.

### openai:gpt-6-luna@high

#### Voz: Divulgador tech (el blog del founder)

Imagínate que estás construyendo una casa y quieres guardar el historial de cada cambio: cuándo pusiste una pared, quién la movió y cómo volver a una versión anterior si algo sale mal.

**Git** es la herramienta que lleva ese historial de tu código. Guarda puntos de control llamados _commits_ (registros de cambios), y te permite probar ideas por separado sin afectar el trabajo principal.

**GitHub y GitLab** son plataformas en internet donde puedes guardar proyectos que usan Git y colaborar con otras personas. Ahí puedes compartir tu código, revisar cambios y organizar el trabajo del equipo.

| Herramienta         | Para qué sirve                                             |
| ------------------- | ---------------------------------------------------------- |
| **Git**             | Registrar y organizar los cambios en tu código.            |
| **GitHub o GitLab** | Guardar proyectos en línea y colaborar con otras personas. |

**Comencemos 🚀** Una forma fácil de recordarlo: Git es como el sistema que guarda los planos y el historial de la obra; GitHub o GitLab son como el espacio compartido donde el equipo puede ver esos planos y trabajar en ellos.

Puedes usar Git sin GitHub ni GitLab. Pero GitHub y GitLab usan Git para sus funciones de control de versiones. Son cosas relacionadas, pero no son lo mismo.

**En palabras cortas:** Git guarda el historial de tu código; GitHub y GitLab te ayudan a guardarlo en línea y trabajar en equipo.

- ¿Trae lo que pedía (github, gitlab)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 4055 / output 688 (razonamiento 389) / total 4743
- Primer token visible: 4.0 s · total 6.3 s · costo $0.0004

### google:gemini-3.8-flash@medium

#### Voz: Divulgador tech (el blog del founder)

Es una confusión súper común cuando vas arrancando en esto: ver que casi todo el mundo los usa juntos hace pensar que son la misma cosa, pero en realidad cumplen funciones distintas.

Te lo explico con una analogía fácil.

---

### La analogía de los videojuegos y la nube 🎮

Imagina que estás jugando un videojuego de aventura en tu consola.

Cada vez que pasas una misión difícil o estás a punto de entrar a una zona peligrosa, guardas partida. Si algo sale mal o metes la pata, puedes regresar exactamente a ese punto de guardado sin perder todo tu progreso.

**Eso es Git:**
Es una herramienta de _version control_ (control de versiones) que instalas y corre directo en tu computadora. No necesita internet. Su trabajo es tomar una foto del estado de tus archivos cada vez que tú se lo pides, registrar qué cambió, quién lo hizo y cuándo. Si un cambio tuyo rompe el código, Git te permite viajar en el tiempo y volver a la versión que sí funcionaba.

Ahora, imagina que esa partida guardada solo vive en el disco duro de tu consola. Si tu consola se descompone, la pierdes. Y si quieres que un amigo juegue contigo en la misma partida desde su casa, no tiene cómo acceder a ella.

Aquí entran **GitHub** y **GitLab:**
Son servicios en la nube que te permiten subir y respaldar tus proyectos de Git en internet. Funcionan como una mezcla entre Google Drive (para almacenar tu código) y una red social para programadores.

Ahí puedes tener tu _repository_ (repositorio o carpeta de proyecto), invitar a tu equipo a trabajar en el mismo código sin pisarse los cambios, y revisar el trabajo de los demás antes de integrarlo.

---

### ¿Cuál es la diferencia entre GitHub y GitLab?

Ambos hacen básicamente lo mismo: alojan proyectos que usan Git.

La diferencia principal está en quién los administra y qué herramientas traen integradas:

- **GitHub:** Es el más popular del mundo (propiedad de Microsoft), donde vive la gran mayoría de los proyectos de código abierto y donde casi todo el mundo arma su portafolio.
- **GitLab:** Es una plataforma muy similar, pero con un enfoque muy fuerte desde sus inicios en _DevOps_ (desarrollo y operaciones) y herramientas integradas para automatizar pruebas y despliegues. Muchas empresas lo eligen porque te permite instalar toda la plataforma en tus propios servidores si no quieres tener el código en servidores de un tercero.

Cuando yo empecé a escribir código, cometía el error de pensar que para aprender Git tenía que entender primero toda la interfaz web de GitHub. La realidad es que Git es el motor que funciona en tu máquina, y GitHub o GitLab son solo el garage en la nube donde guardas y compartes tu auto.

---

En palabras cortas: Git es la herramienta que guarda el historial de tu proyecto en tu compu; GitHub y GitLab son las plataformas web donde subes ese historial para respaldarlo y colaborar con otros.

- ¿Trae lo que pedía (github, gitlab)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 4418 / output 1307 (razonamiento 663) / total 5725
- Primer token visible: 6.6 s · total 12.3 s · costo $0.0082

### anthropic:claude-sonnet-5-5

#### Voz: Divulgador tech (el blog del founder)

## Git es la herramienta, GitHub y GitLab son los lugares donde la guardas

**Git** es un sistema de control de versiones (version control). Guarda la historia de tu proyecto: qué cambió, cuándo y quién lo cambió. Funciona en tu computadora, aunque no tengas internet.

Piensa en un documento de Word al que le vas guardando copias: `tesis_final.docx`, `tesis_final_ahora_si.docx`, `tesis_final_ahora_si_v2.docx`. Git hace lo mismo, pero ordenado. Cada vez que haces un commit (una "foto" del estado de tu proyecto), queda guardado un punto al que puedes volver. Si rompes algo, regresas a la última versión que funcionaba.

## GitHub y GitLab son plataformas en la nube

Estos dos sitios guardan tus proyectos de Git en internet (en un repositorio remoto, o remote repository). Te sirven para:

- **Tener un respaldo:** si se te descompone la laptop, tu código sigue ahí.
- **Colaborar:** varias personas trabajan en el mismo proyecto sin pisarse el trabajo.
- **Revisar cambios:** con las Pull Requests (o Merge Requests en GitLab) alguien revisa tu código antes de integrarlo.
- **Automatizar cosas:** como correr pruebas o hacer el deploy (despliegue) de tu sitio.

## La analogía

- **Git** es el motor de la cámara. Toma las fotos y las ordena en un álbum.
- **GitHub y GitLab** son como Google Fotos o iCloud. Ahí subes el álbum para respaldarlo y compartirlo.

Puedes usar Git sin GitHub ni GitLab, pero no puedes usar GitHub ni GitLab sin Git. Funcionan sobre Git.

## ¿Y cuál es la diferencia entre GitHub y GitLab?

Hacen casi lo mismo, pero con matices:

- **GitHub** es el más popular. Ahí vive gran parte del código abierto (open source) y es lo que más verás en portafolios y ofertas de trabajo. Es de Microsoft.
- **GitLab** trae muy integrado todo el ciclo de CI/CD (integración y despliegue continuos). Mucho equipo lo instala en sus propios servidores.
- También existe **Bitbucket**, que es de la misma familia.

Si estás empezando, abre una cuenta en GitHub. Lo que aprendas ahí te sirve igual en GitLab.

**En palabras cortas:** Git es el programa que lleva el historial de tu código. GitHub y GitLab son sitios web donde guardas ese historial en la nube y lo compartes con otras personas.

Si quieres, lo convierto en un post para alguna red, por ejemplo un carrusel de Instagram o un hilo de X. Dime cuál prefieres.

- ¿Trae lo que pedía (github, gitlab)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 7708 / output 1172 (razonamiento 164) / total 8880
- Primer token visible: 2.6 s · total 10.5 s · costo $0.0271

## tool-carrusel-pr-mr (espera tool call)

> Hazme un carrusel para Instagram que explique qué es un Pull Request y en qué se diferencia de un Merge Request, para gente que apenas empieza con git.

### openai:gpt-6-luna@high

#### Voz: Divulgador tech (el blog del founder)

Listo: armé el borrador del carrusel para Instagram con 5 slides, una analogía de la casa en construcción y la diferencia entre Pull Request en GitHub y Merge Request en GitLab.

- ¿Trae lo que pedía (pullrequest, mergerequest, github, gitlab)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Comencemos 🚀\n\nImagínate que estás construyendo una casa con más personas. Tú trabajas en una habitación aparte —tu rama— y, antes de conectar tu trabajo con el resto, pides que alguien lo revise. Esa propuesta es un Pull Request o un Merge Request.\n\nYo lo pienso así: Pull Request (solicitud para integrar cambios) es el nombre que usa GitHub; Merge Request (solicitud de integración), el que usa GitLab. En ambos casos puedes recibir comentarios, hacer ajustes y revisar que todo esté bien antes de integrar los cambios.\n\nEn palabras cortas: cambia el nombre según la plataforma; la idea es prácticamente la misma: proponer, revisar e integrar.\n\n¿Quieres seguir aprendiendo Git? Lee la guía completa en el blog: josetejero.com",
  "hashtags": ["Git", "DesarrolloWeb", "Programación", "GitHub", "GitLab", "AprenderAProgramar"],
  "network": "instagram",
  "carouselImagePrompts": [
    "Portada de un carrusel educativo sobre Git. Una persona desarrolladora frente a una casa en construcción, con dos letreros de obra colocados en lados distintos que dicen exactamente: \"Pull Request vs. Merge Request\" y \"¿Qué son y en qué se diferencian?\". Añade en la parte inferior el texto exacto: \"Para empezar con Git\".",
    "Una escena de una casa en construcción con varias habitaciones. Una persona trabaja en una habitación separada y sostiene un plano para mostrárselo a dos compañeros antes de conectar esa habitación con el resto de la casa. Incluye estos textos exactos: \"Piensa en una casa en obra\" y \"Tu rama = una habitación nueva\" y \"PR o MR = pedir que revisen tu trabajo antes de unirlo\".",
    "Una persona desarrolladora presenta el plano de una habitación nueva a su equipo, que lo revisa y le deja notas antes de dar permiso para conectarla con la casa. Incluye estos textos exactos: \"Pull Request (solicitud para integrar cambios)\" y \"En GitHub, propones unir tu rama a la principal.\" y \"El equipo puede revisar, comentar y pedir cambios.\"",
    "Una persona desarrolladora presenta el plano de una habitación nueva a su equipo en una mesa de trabajo, con notas de revisión y una lista de comprobación antes de conectar la habitación con la casa. Incluye estos textos exactos: \"Merge Request (solicitud de integración)\" y \"En GitLab, propones unir tu rama a la principal.\" y \"También se revisa, comenta y se valida antes de integrar.\"",
    "Una comparación visual lado a lado: en una mitad aparece una propuesta de integración con el rótulo GitHub; en la otra, una propuesta equivalente con el rótulo GitLab. Ambas llevan a una misma casa ya conectada. Incluye estos textos exactos: \"¿La diferencia?\" y \"Pull Request: nombre que usa GitHub\" y \"Merge Request: nombre que usa GitLab\" y \"El flujo es prácticamente el mismo: proponer → revisar → integrar.\" y \"En palabras cortas: cambia el nombre, no la idea.\""
  ]
}
```

</details>

- Tokens: input 9954 / output 1927 (razonamiento 1203) / total 11881
- Primer token visible: 9.4 s · total 16.8 s · costo $0.0012

### google:gemini-3.8-flash@medium

#### Voz: Divulgador tech (el blog del founder)

Ya te preparé el borrador del carrusel para Instagram.

Incluye:

- **La analogía cotidiana** de la remodelación de la casa para aterrizar el concepto de forma clara y sin tecnicismos pesados.
- **La explicación paso a paso** de qué pide cada término y la aclaración de que en la práctica cumplen la misma función (GitHub vs. GitLab).
- **Los prompts para 5 láminas** que cuentan visualmente la historia desde la duda inicial hasta la aprobación final del cambio.

Échale un ojo y me dices si le cambiamos algún detalle o si quieres ajustar las ideas visuales de las láminas.

- ¿Trae lo que pedía (pullrequest, mergerequest, github, gitlab)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Te ha pasado que alguien en el equipo te dice \"ya te mandé el PR\" y luego en otro video ves que hablan de \"hacer un MR\"?\n\nCuando vas arrancando en Git, da la impresión de que la industria inventa términos solo para complicarnos la vida, pero la realidad es mucho más sencilla de lo que parece.\n\nComencemos 🚀\n\n📌 La analogía de la casa:\nImagínate que estás remodelando una casa con tus amigos. Cada quien trabaja en una habitación diferente, que viene siendo su branch (rama). Cuando terminas de pintar tu cuarto, no vas a tirar la pared y conectarlo con la sala principal a ciegas. Primero invitas al equipo a que revise el trabajo, verifique que no rompiste nada y apruebe la unión.\n\n📌 El Pull Request (PR):\nEn plataformas como GitHub, a esa invitación se le llama pull request (solicitud de extracción o de cambios). El enfoque aquí es pedirle al responsable del repositorio: «Por favor, jala mis cambios e incorpóralos al proyecto».\n\n📌 El Merge Request (MR):\nEn GitLab, a esa misma acción se le llama merge request (solicitud de fusión). Aquí la perspectiva se centra en el resultado: «Solicito fusionar mi rama con la rama principal».\n\n📌 ¿La diferencia real?\nEn el flujo de trabajo diario: ninguna. Ambos implican code review (revisión de código), discusión, pruebas automáticas y aprobación final antes de unir el código. Solo cambia el nombre según la herramienta que use tu equipo.\n\nEn palabras cortas: PR y MR hacen exactamente lo mismo; GitHub le llama Pull Request y GitLab le llama Merge Request.\n\nLee la guía completa en el blog: josetejero.com dentro de la serie «Git, Merge & Deploy».",
  "hashtags": [
    "git",
    "github",
    "gitlab",
    "programacion",
    "desarrolloweb",
    "aprenderaprogramar",
    "juniorwebdev"
  ],
  "imagePrompt": "Una persona joven sentada frente a su laptop en un escritorio despejado, mirando con curiosidad y comparando dos letreros flotantes minimalistas, uno que dice 'PR' y otro que dice 'MR'.",
  "network": "instagram",
  "carouselImagePrompts": [
    "Una persona joven sentada frente a su laptop en un escritorio despejado, mirando con curiosidad y comparando dos letreros flotantes minimalistas, uno que dice 'PR' y otro que dice 'MR'.",
    "Un grupo de tres personas en un departamento en obra negra revisando planos y señalando una pared recién pintada, evaluando el trabajo antes de continuar.",
    "Una pantalla de computadora en primer plano que muestra la interfaz limpia de una plataforma de código con una lista de cambios pendientes de revisión y un botón verde destacado.",
    "Dos caminos que nacen en puntos distintos y convergen de forma fluida en una sola avenida principal, vistos desde una toma aérea suave.",
    "Una persona sonriendo relajada en su espacio de trabajo con una taza de café en la mano, mientras en la pantalla de su laptop se aprecia un icono de confirmación en verde."
  ]
}
```

</details>

- Tokens: input 11244 / output 2515 (razonamiento 1680) / total 13759
- Primer token visible: 19.9 s · total 22.5 s · costo $0.0138

### anthropic:claude-sonnet-5-5

#### Voz: Divulgador tech (el blog del founder)

Te dejé el borrador del carrusel para Instagram. Son 5 slides:

1. **Portada:** la duda de «¿Pull Request o Merge Request?».
2. **La analogía:** la casa en obra, con cada amigo en su habitación (branch) pidiendo permiso para conectarla.
3. **La revisión:** el equipo revisa y aprueba (code review).
4. **La diferencia:** son lo mismo con distinto nombre. GitHub y Bitbucket dicen Pull Request, y GitLab dice Merge Request.
5. **El cierre:** la casa terminada, con los 4 pasos y el «En palabras cortas».

El caption sigue tu Voz de marca: analogía de la casa, términos en inglés con su traducción, «Comencemos 🚀», resumen y el CTA «¿Construimos algo juntos?».

Los prompts de imagen no llevan texto dentro de las imágenes, porque no pediste letras. Si quieres títulos en cada slide, dime y los agrego entre comillas.

Para el CTA usé «¿Construimos algo juntos?». No puse «Lee la guía completa en el blog» porque no sé si ya tienes un artículo sobre este tema en josetejero.com. Si lo tienes, te cambio el cierre y agrego el enlace.

- ¿Trae lo que pedía (pullrequest, mergerequest, github, gitlab)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Pull Request o Merge Request? 🤔\n\nImagínate que estás construyendo una casa con varios amigos. Cada quien trabaja en una habitación diferente (su rama o branch), pero antes de conectarla con el resto de la casa, tienes que mostrarle al equipo lo que hiciste, explicar por qué lo hiciste así y conseguir su aprobación.\n\nEso es un Pull Request (solicitud de integración): tocar la puerta y pedir permiso para que tu trabajo se una al código principal.\n\n¿Y el Merge Request? Es exactamente lo mismo. GitHub y Bitbucket le dicen Pull Request; GitLab le dice Merge Request (solicitud de fusión). Cambia el nombre, no la idea.\n\nComencemos 🚀\n1. Crea tu branch y haz tus cambios.\n2. Abre el Pull Request (o Merge Request).\n3. Tu equipo hace el code review (revisión de código).\n4. Si todo está bien, se hace el merge (fusión) al proyecto principal.\n\nEn palabras cortas: una persona propone cambios, otras los revisan y al final se integran al proyecto. Pull Request y Merge Request son lo mismo con distinto nombre según la plataforma.\n\nGuarda este post para cuando lo necesites y compártelo con alguien que apenas empieza con git. ¿Construimos algo juntos?",
  "hashtags": [
    "git",
    "github",
    "gitlab",
    "pullrequest",
    "mergerequest",
    "desarrolloweb",
    "programacion",
    "aprendeaprogramar"
  ],
  "imagePrompt": "Portada: un escritorio de desarrollador visto de frente con una laptop que muestra dos ramas de un árbol de código que se unen en una sola, y a un lado dos tarjetas en blanco que representan dos nombres distintos para lo mismo, con un signo de interrogación flotando entre ellas.",
  "network": "instagram",
  "carouselImagePrompts": [
    "Portada: un escritorio de desarrollador visto de frente con una laptop que muestra dos ramas de un árbol de código que se unen en una sola, y a un lado dos tarjetas en blanco que representan dos nombres distintos para lo mismo, con un signo de interrogación flotando entre ellas.",
    "Una casa en obra vista en corte transversal, con varios amigos con casco trabajando cada uno en una habitación distinta; una de las personas toca a la puerta de la casa principal sosteniendo planos, pidiendo permiso para conectar su habitación.",
    "Un equipo de personas alrededor de una mesa revisando juntos unos planos de una habitación nueva, una persona señala un detalle, otra asiente con aprobación, y un sello de aprobado descansa sobre la mesa.",
    "Dos puertas de entrada idénticas lado a lado que llevan al mismo pasillo, cada una con un letrero en blanco distinto sobre el marco, y un mismo grupo de personas cruzando por ambas hacia la misma casa.",
    "Una casa terminada con todas sus habitaciones conectadas, el equipo de amigos celebrando afuera en el jardín, y una lista de verificación con cuatro pasos marcados flotando junto a la puerta principal."
  ]
}
```

</details>

- Tokens: input 17214 / output 2159 (razonamiento 503) / total 19373
- Primer token visible: 5.3 s · total 18.3 s · costo $0.0560

## tool-post-hook-git (espera tool call)

> Arma un post para LinkedIn sobre qué es un hook de git, con el pre-commit como ejemplo: que corra el lint y los tests antes de dejarte hacer el commit.

### openai:gpt-6-luna@high

#### Voz: Divulgador tech (el blog del founder)

Listo: preparé el borrador para LinkedIn sobre Git hooks y `pre-commit`, con el lint y los tests como ejemplo.

- ¿Trae lo que pedía (precommit, script|automatic)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "¿Qué es un Git hook y para qué sirve `pre-commit`?\n\nPiensa en el hook como una revisión automática antes de cerrar la puerta de tu casa. En Git, es un script que se ejecuta cuando ocurre una acción específica, por ejemplo, antes de crear un commit.\n\nEl hook `pre-commit` puede correr el lint y los tests antes de dejarte guardar ese cambio en el historial. Si encuentra errores, el commit se detiene. Así puedes corregirlos antes de que lleguen al resto del equipo.\n\nComencemos 🚀\n\nLa idea es simple: configura `pre-commit` para que revise el código cada vez que intentes hacer un commit. Es como pedirle a alguien que revise la orden antes de enviarla a cocina: sale más barato detectar el error ahí que cuando ya está en producción.\n\nEn palabras cortas: un Git hook automatiza tareas en momentos concretos del flujo de trabajo; `pre-commit` puede ejecutar lint y tests para ayudar a que los cambios lleguen más limpios al repositorio.",
  "hashtags": ["Git", "DesarrolloWeb", "Programación", "DevTools"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 8407 / output 299 (razonamiento 0) / total 8706
- Primer token visible: 0.9 s · total 3.9 s · costo $0.0003

### google:gemini-3.8-flash@medium

#### Voz: Divulgador tech (el blog del founder)

Ya te preparé el borrador en LinkedIn. Apliqué la analogía del filtro antes de salir de casa, el paso a paso práctico con el lint y los tests, y el cierre con tu resumen y llamados a la acción habituales.

Échale un vistazo para ver si quieres ajustar algún detalle o si lo dejamos tal cual listo para publicar.

- ¿Trae lo que pedía (precommit, script|automatic)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "Imagínate que antes de salir de tu casa tienes a alguien en la puerta revisando que lleves las llaves, la cartera y que no hayas dejado la estufa prendida. Si algo se te olvidó, te frena y te dice: «Primero arregla eso y luego sales».\n\nEso es exactamente lo que hace un git hook (gancho de Git).\n\nA mí me pasaba mucho cuando empezaba: hacía un commit (guardar un punto de control en el historial) con prisa, lo subía al repositorio y a los tres minutos me enteraba de que la integración falló porque dejé un error de sintaxis obvio o una prueba rota. Pasar por esa vergüenza con el equipo me enseñó a automatizar ese filtro desde mi propia computadora.\n\nLos git hooks son scripts (pequeños programas automatizados) que Git dispara en automático antes o después de acciones clave. Uno de los más indispensables en el día a día es el pre-commit.\n\nComencemos 🚀\n\nEl flujo con un pre-commit hook funciona así:\n\n1. Escribes tu comando normal en la terminal para guardar cambios.\n2. Antes de que Git selle el commit, el hook arranca en segundo plano.\n3. Corre tu linter (analizador de estilo y errores comunes) para que el código mantenga un formato limpio y consistente.\n4. Ejecuta tus tests (pruebas unitarias automatizadas) para validar que no rompiste nada que antes funcionaba.\n5. ¿Todo salió en verde? El commit se crea sin problemas. ¿Algo falló? Git aborta el commit de inmediato y te muestra el error en pantalla para que lo corrijas ahí mismo.\n\nAsí te aseguras de que a tu historial solo entre código que ya pasó los estándares mínimos, sin depender de que te acuerdes de correr los comandos a mano.\n\nEn palabras cortas: Un pre-commit hook es un filtro de control de calidad que no te deja guardar cambios rotos o descuidados.\n\nLee la guía completa en el blog (josetejero.com) en la serie «Git, Merge & Deploy».\n\n¿Construimos algo juntos?",
  "hashtags": ["Git", "DesarrolloWeb", "BuenasPracticas", "Programacion"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 10509 / output 1696 (razonamiento 1121) / total 12205
- Primer token visible: 11.7 s · total 13.4 s · costo $0.0126

### anthropic:claude-sonnet-5-5

#### Voz: Divulgador tech (el blog del founder)

Ya te dejé el borrador del post para LinkedIn.

- **Analogía:** usé la revisión del jefe de cocina antes de que el plato salga a la mesa, que es el tipo de analogía que sueles usar.
- **Ejemplo práctico:** el script de pre-commit con `npm run lint && npm test` y el `chmod +x` para activarlo. Va después de «Comencemos 🚀».
- **Extras:** incluí dos advertencias. Una es que `.git/hooks` no se comparte con el equipo (ahí entra Husky). La otra es no meter tests pesados en el hook. También mencioné `--no-verify`.
- **Cierre:** termina con «En palabras cortas: …» y con tu CTA «¿Construimos algo juntos?».

Puse el script con `npm`. Si tu stack usa otra cosa, como `pnpm`, `yarn` o `pytest`, cámbialo para que coincida.

No puse un enlace a una guía en el blog porque no sé si ya tienes una sobre hooks. Si la tienes, pásame la URL y cambio el CTA por «Lee la guía completa en el blog».

- ¿Trae lo que pedía (precommit, script|automatic)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "¿Te ha pasado que haces commit, haces push y a los dos minutos el CI te marca en rojo por un error de lint? 😅\n\nPara eso existen los hooks de Git.\n\nQué es un hook\n\nImagínate un restaurante donde, antes de que el mesero se lleve el plato a la mesa, el jefe de cocina le da una última revisión: que esté completo, que se vea bien y que no le falte nada. Si algo está mal, el plato regresa a la cocina.\n\nUn hook (gancho) de Git es justo eso: un script que Git ejecuta automáticamente en un momento específico del flujo, como antes de un commit, antes de un push o después de un merge.\n\nEl más popular es el pre-commit: corre antes de que Git guarde tu commit. Si el script falla, el commit no se hace.\n\nComencemos 🚀\n\nDentro de tu repo, crea el archivo .git/hooks/pre-commit con esto:\n\n#!/bin/sh\nnpm run lint && npm test\n\nLuego dale permisos de ejecución:\n\nchmod +x .git/hooks/pre-commit\n\nListo. Ahora, cada vez que hagas git commit:\n\n1. Se corre el lint (revisión automática de estilo y errores comunes).\n2. Se corren los tests (pruebas automáticas).\n3. Si todo pasa, el commit se guarda. Si algo falla, Git se detiene y te dice qué arreglar.\n\nOjo con dos cosas\n\n• La carpeta .git/hooks no se comparte con el equipo. Para que todos usen los mismos hooks, herramientas como Husky te ayudan a versionarlos junto con el proyecto.\n• Si los tests tardan mucho, el hook se vuelve molesto. Deja en pre-commit lo rápido (lint, formato, tests básicos) y lo pesado déjalo al CI.\n\nY sí, existe git commit --no-verify para saltártelo en una emergencia. Úsalo con cabeza: es como pasarte la revisión del jefe de cocina por la ventana.\n\nEn palabras cortas: un hook de Git es un script automático que se ejecuta en un momento clave del flujo, y el pre-commit evita que subas código con errores porque revisa lint y tests antes de dejarte hacer el commit.\n\n¿Construimos algo juntos?",
  "hashtags": ["Git", "DesarrolloWeb", "CICD", "Programacion", "DevOps"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 16837 / output 1794 (razonamiento 485) / total 18631
- Primer token visible: 4.9 s · total 15.4 s · costo $0.0516

## cicd-sin-tecnicismos

> Explícame qué es CI/CD sin tecnicismos, como si se lo contaras a alguien que no programa.

### openai:gpt-6-luna@high

#### Voz: Divulgador tech (el blog del founder)

Comencemos 🚀

Imagina que un restaurante recibe muchos pedidos. Cada vez que alguien prepara un platillo, otra persona revisa que esté bien y lo deja listo para servir. Así es más fácil detectar un problema antes de que llegue al cliente.

En un proyecto digital, **CI/CD** automatiza algo parecido:

- **CI** significa _continuous integration_ (integración continua): cada vez que alguien hace un cambio, el sistema lo revisa para encontrar errores pronto.
- **CD** significa _continuous delivery_ o _continuous deployment_ (entrega o publicación continua): si todo está bien, el cambio queda listo para publicarse o se publica automáticamente.

Así, en vez de esperar mucho tiempo y hacer una gran entrega de golpe, el equipo puede hacer cambios pequeños y seguros con más frecuencia. Según cómo esté configurado, alguien puede aprobar la publicación o puede hacerse sola.

En palabras cortas: **CI/CD es como revisar cada platillo antes de servirlo y agilizar el momento de llevarlo al cliente.**

- ¿Trae lo que pedía (integracioncontinua, despliegue|deploy|entrega)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 4040 / output 548 (razonamiento 332) / total 4588
- Primer token visible: 5.0 s · total 6.8 s · costo $0.0003

### google:gemini-3.8-flash@medium

#### Voz: Divulgador tech (el blog del founder)

Imagínate la cocina de un restaurante bastante concurrido donde varios chefs preparan un banquete juntos.

Si cada quien cocinara por su cuenta durante horas y al final intentaran juntar todo en un solo plato sin haber probado nada en el camino, lo más probable es que la salsa choque con la carne o que a alguien se le haya pasado la sal. Sería un caos total justo antes de servir.

Ahí es donde entra **CI/CD**: es básicamente la banda transportadora y el control de calidad automático de esa cocina.

### 🍽️ Continuous Integration (Integración Continua)

Es la parte del proceso donde nadie espera al final del día para juntar lo que hizo. Cada vez que un chef termina de picar un ingrediente o preparar una porción de salsa, la envía a una estación central.

En esa estación no hay una persona revisando con calma; hay un sistema automatizado que de inmediato mide la temperatura, revisa que no esté salado y comprueba que combine con lo que ya está en la olla. Si algo sale mal, una alarma suena de inmediato para avisarle al chef exacto qué corregir antes de que contamine todo el banquete.

### 🚀 Continuous Delivery o Deployment (Entrega o Despliegue Continuo)

Una vez que la comida pasó todas las pruebas automáticas y el platillo quedó perfecto, viene la entrega.

En lugar de que un mesero tenga que cargar platos con cuidado, balancearlos y arriesgarse a tropezar de camino al comedor, una banda transportadora lleva el pedido calientito y listo directo a la mesa del cliente en cuestión de segundos. Si algo no convence del todo, el sistema puede pausar la salida o regresar al platillo anterior sin que nadie en el restaurante sufra.

---

En palabras cortas: CI se asegura de que las piezas que cada quien prepara encajen y no rompan nada; CD se encarga de empaquetar todo y entregárselo a la gente que lo va a usar, sin pasos manuales de por medio.

- ¿Trae lo que pedía (integracioncontinua, despliegue|deploy|entrega)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 4406 / output 1075 (razonamiento 640) / total 5481
- Primer token visible: 6.7 s · total 10.9 s · costo $0.0073

### anthropic:claude-sonnet-5-5

#### Voz: Divulgador tech (el blog del founder)

## CI/CD, explicado con un restaurante

Imagínate un restaurante con varios cocineros. Cada uno prepara una parte del menú: uno la sopa, otro el postre, otro el plato fuerte.

### CI: Continuous Integration (integración continua)

Cada vez que un cocinero termina algo, no lo manda directo a la mesa. Primero pasa por una estación de revisión. Ahí alguien prueba que la sopa no esté salada, que el postre no se haya derretido y que todo combine con el resto del menú.

En una app pasa lo mismo. Cada vez que alguien del equipo cambia algo, una máquina revisa automáticamente que el cambio no rompa nada. Si algo falla, avisa en minutos, no una semana después cuando ya hay un desastre.

### CD: Continuous Delivery o Deployment (entrega o despliegue continuo)

Cuando el platillo ya pasó la revisión, sale solito a la mesa. Nadie lo carga a mano ni se organiza una reunión para decidir quién lo lleva.

En una app, eso significa que el cambio aprobado se publica solo en la página o la aplicación que usa la gente. Sin pasos manuales ni nervios de "ojalá no se me olvide algo".

### ¿Por qué importa?

- Se cometen menos errores, porque una máquina revisa siempre igual y no se cansa.
- Los cambios llegan más rápido a los usuarios.
- El equipo trabaja con menos estrés, porque publicar deja de ser un evento de alto riesgo.

En palabras cortas: CI revisa automáticamente que cada cambio funcione, y CD lo entrega solo a los usuarios. Es una cocina bien organizada, donde nada sale a la mesa sin probarse y nadie lo lleva a mano.

Si quieres, te lo convierto en un post para Instagram, LinkedIn o el que prefieras, o te lo explico con una analogía distinta.

- ¿Trae lo que pedía (integracioncontinua, despliegue|deploy|entrega)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 7681 / output 1017 (razonamiento 342) / total 8698
- Primer token visible: 4.4 s · total 10.1 s · costo $0.0255

---

## Consumo de tokens por proveedor (5 prompts × 1 voces)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                           | Input | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| -------------------------------- | ----- | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `openai:gpt-6-luna@high`         | 35467 | 4451   | 2527         | 57%            | 5.0 s / 9.4 s                 | $0.0006         |
| `google:gemini-3.8-flash@medium` | 40684 | 7893   | 4833         | 61%            | 10.8 s / 19.9 s               | $0.0106         |
| `anthropic:claude-sonnet-5-5`    | 66561 | 8190   | 2041         | 25%            | 4.9 s / 6.1 s                 | $0.0430         |

## Veredicto (juicio humano)

| Modelo                           | Registro cultural (1-5) | Tool calling | Notas |
| -------------------------------- | ----------------------- | ------------ | ----- |
| `openai:gpt-6-luna@high`         |                         |              |       |
| `google:gemini-3.8-flash@medium` |                         |              |       |
| `anthropic:claude-sonnet-5-5`    |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
