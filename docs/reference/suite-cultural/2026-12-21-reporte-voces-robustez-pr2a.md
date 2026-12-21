# Suite de regresión cultural — 2026-12-21

System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), ensamblado por voz de marca (`buildSystemPrompt`).
Modelos: `openai:gpt-6-luna@high`, `google:gemini-3.8-flash@medium`.
Corridas por caso: 2.
Voces: `divulgador-tech` (Divulgador tech (el blog del founder)).

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

**DoD de voz de marca:** dos voces distintas deben sonar notoriamente distinto — mismo prompt, mismo modelo, comparar las secciones de voz dentro de cada modelo.

## tool-guion-ia-vs-motion (espera tool call)

> Quiero un guion para TikTok de 30 a 45 segundos que explique la diferencia entre un video hecho 100% con IA y uno de motion graphics. Que enganche desde el primer segundo.

### openai:gpt-6-luna@high

#### Voz: Divulgador tech (el blog del founder)

##### Corrida 1

Listo: preparé un guion para TikTok de unos 35–40 segundos, con un gancho desde el inicio y una explicación sencilla de la diferencia.

- ¿Trae lo que pedía (anim|movimiento)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_video)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_video</code></summary>

```json
{
  "hook": "¿Un video hecho 100% con IA y uno de motion graphics son lo mismo? No: uno genera la escena; el otro anima piezas diseñadas.",
  "script": "¿Un video hecho 100% con IA y uno de motion graphics son lo mismo? No: uno genera la escena; el otro anima piezas diseñadas.\\n\\nUn video hecho 100% con IA es como pedirle a alguien que imagine y monte una escena completa a partir de tus instrucciones: personajes, fondos y movimiento pueden salir generados.\\n\\nMotion graphics (gráficos en movimiento) es más como armar una presentación: eliges textos, formas e íconos, y decides cómo se mueven.\\n\\nOjo: puedes mezclar ambos. En palabras cortas: la IA genera contenido; motion graphics anima elementos diseñados, aunque una herramienta de IA también puede ayudarte a crearlos.",
  "caption": "¿Generar una escena completa o animar elementos diseñados? Aquí está la diferencia entre video hecho 100% con IA y motion graphics. También puedes combinar los dos.",
  "hashtags": ["IA", "MotionGraphics", "VideoMarketing", "CreadoresDeContenido", "Tecnología"],
  "recordingNotes": "Duración estimada: 35–40 segundos. Di la primera pregunta mirando a cámara y marca la diferencia con un corte visual entre una escena generada y textos o formas animadas. Mantén los ejemplos simples y cierra con la frase resumen.",
  "network": "tiktok"
}
```

</details>

- Tokens: input 9793 / output 922 (razonamiento 556) / total 10715
- Primer token visible: 5.0 s · total 10.9 s · costo $0.0010

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 0, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

##### Corrida 2

Listo: armé un guion para TikTok de aproximadamente 35–40 segundos, con un gancho desde el inicio y una comparación sencilla entre ambos procesos.

- ¿Trae lo que pedía (anim|movimiento)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_video)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_video</code></summary>

```json
{
  "hook": "¿Un video hecho 100% con IA y uno de motion graphics? Se pueden ver parecidos, pero no se hacen igual.",
  "script": "Comencemos 🚀. Un video hecho 100% con IA se parece a pedirle a alguien que imagine una escena a partir de tus instrucciones: la herramienta genera las imágenes y el movimiento. En motion graphics (gráficos en movimiento), tú animas elementos diseñados, como texto, íconos o formas, y controlas dónde y cuándo aparecen. Piensa en la diferencia entre imaginar una escena completa y acomodar piezas sobre una mesa. Ojo: puedes usar IA para crear motion graphics; la diferencia está en cómo se construye el video, no solo en cómo se ve. En palabras cortas: generación de escenas vs. animación controlada de elementos.",
  "caption": "Dos videos pueden verse igual de llamativos, pero detrás puede haber procesos muy distintos. ¿Cuál te gustaría aprender a crear?",
  "hashtags": ["InteligenciaArtificial", "MotionGraphics", "CreaciónDeContenido", "TikTokAprende"],
  "recordingNotes": "Duración estimada: 35–40 segundos a ritmo conversacional. Arranca directo con la pregunta mirando a cámara. Al explicar cada opción, acompaña con un gesto distinto y marca la comparación final con una pausa breve.",
  "network": "tiktok"
}
```

</details>

- Tokens: input 9574 / output 715 (razonamiento 380) / total 10289
- Primer token visible: 3.2 s · total 8.4 s · costo $0.0005

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

### google:gemini-3.8-flash@medium

#### Voz: Divulgador tech (el blog del founder)

##### Corrida 1

Ya quedó listo el borrador del guion para TikTok en tu panel.

Lo armé para leerse en unos 35-40 segundos, con un gancho directo que cuestiona la idea común de que la IA reemplazó a la animación tradicional, y con la analogía de la repostería vs. la improvisación en la cocina para que cualquier persona entienda la diferencia clave (control milimétrico vs. rapidez conceptual).

Si quieres meter alguna anécdota tuya (por ejemplo, batallando con una revisión de cliente usando IA o ajustando keyframes en After Effects), me la cuentas y la integramos.

- ¿Trae lo que pedía (anim|movimiento)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_video)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_video</code></summary>

```json
{
  "hook": "¿Crees que la inteligencia artificial ya jubiló al motion graphics? Spoiler: ni de chiste.",
  "script": "[A cámara, tono relajado y seguro]\n¿Crees que la inteligencia artificial ya jubiló al motion graphics? Spoiler: ni de chiste.\n\nImagínate que estás cocinando. \n\nEl motion graphics (gráficos en movimiento) es repostería fina: cada gramo está medido, controlas cada elemento al milímetro y el resultado es predecible. Si necesitas mover una animación tres píxeles a la izquierda, lo haces en un segundo.\n\nEl video hecho con IA mediante prompts (instrucciones de texto) es pedirle al chef que improvise. Te entrega algo visualmente impresionante en segundos, pero si le pides cambiar solo un detalle específico, le es casi imposible no rehacer todo el platillo.\n\nEn palabras cortas: la IA te da velocidad y concepto; el motion graphics te da precisión y control total.\n\n¿Tú cuál prefieres usar para tus proyectos?",
  "caption": "IA vs Motion Graphics: ¿cuál manda hoy en día? 👀 Cuéntame en los comentarios cuál estás usando más en tus proyectos.",
  "hashtags": ["motiongraphics", "ia", "creaciondecontenido", "animaciondigital", "tecnologia"],
  "recordingNotes": "Habla directo a cámara con ritmo dinámico y cortes ágiles. Puedes poner de fondo en pantalla verde (green screen) ejemplos contrastados: a la izquierda una animación limpia con keyframes y a la derecha un clip hiperrealista generado por IA con pequeñas deformaciones.",
  "network": "tiktok"
}
```

</details>

- Tokens: input 11383 / output 1803 (razonamiento 1293) / total 13186
- Primer token visible: 14.6 s · total 17.7 s · costo $0.0134

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 0, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

##### Corrida 2

Ya quedó listo tu borrador para TikTok.

El guion abre con un gancho directo para cuestionar lo que la gente da por sentado al ver videos en redes, aterriza la comparación con la analogía del chef improvisado frente a la repostería de precisión, y remata con la síntesis clara para que la audiencia capte la diferencia técnica sin rodeos.

Puedes revisar las notas de grabación y los textos en el panel del borrador para ajustarle lo que necesites antes de grabar.

- ¿Trae lo que pedía (anim|movimiento)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_video)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_video</code></summary>

```json
{
  "hook": "¿Seguro que ese video viral fue hecho con IA o te están vendiendo gato por liebre?",
  "script": "¿Seguro que ese video viral fue hecho con IA o te están vendiendo gato por liebre? Mucha gente confunde un video generado por IA con una pieza de motion graphics (gráficos en movimiento), pero son mundos completamente distintos.\n\nComencemos 🚀\n\nHacer video con IA es como pedirle a un chef que te prepare un platillo sorpresa dándole solo una lista de ingredientes en un prompt (instrucción inicial). Es rápido y visualmente impresionante, pero no tienes el control de cada detalle: la IA interpreta y genera lo que cree conveniente.\n\nEn cambio, el motion graphics es como la repostería de alta precisión. Aquí cada vector, tipografía y transición se diseña y sincroniza cuadro por cuadro. Si necesitas que un logo gire exactamente tres grados a la derecha en el segundo dos, lo programas y sucede. Tienes control total de la marca y de la narrativa.\n\nEn palabras cortas: la IA imagina y propone; el motion graphics diseña y controla con precisión milimétrica.\n\n¿Construimos algo juntos? Déjame tu duda en los comentarios.",
  "caption": "No todo lo digital que ves en pantalla salió de un prompt. Aquí te explico la diferencia real entre video con IA y animación tradicional. ¿Cuál usas más en tus proyectos?",
  "hashtags": ["motiongraphics", "ia", "creaciondecontenido", "techmexico", "animaciondigital"],
  "recordingNotes": "Grabación en formato vertical (9:16). Habla directo a cámara con ritmo ágil y dinámico. En la primera mitad, pon en pantalla dividida o como B-roll un clip generado con Sora o Runway frente a una animación geométrica de vectores en After Effects para que el contraste visual sea inmediato.",
  "network": "tiktok"
}
```

</details>

- Tokens: input 11288 / output 1673 (razonamiento 1143) / total 12961
- Primer token visible: 13.4 s · total 22.3 s · costo $0.0109

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 1
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

## explica-git

> Explícame qué es git y qué tiene que ver con GitHub y GitLab, sencillo, como para alguien que apenas empieza a programar. Mucha gente cree que son lo mismo.

### openai:gpt-6-luna@high

#### Voz: Divulgador tech (el blog del founder)

##### Corrida 1

Comencemos 🚀

Imagina que estás escribiendo una receta y quieres guardar los cambios sin perder las versiones anteriores.

**Git** es la herramienta que lleva ese historial en tu computadora. Te permite guardar cambios, ver qué modificaste y regresar a una versión anterior si algo sale mal. A ese historial de cambios se le llama _version control_ (control de versiones).

**GitHub y GitLab** son plataformas en línea donde puedes guardar y compartir proyectos que usan Git. También ayudan a colaborar: por ejemplo, puedes proponer cambios y pedir que alguien los revise antes de integrarlos.

Una forma fácil de distinguirlos:

- **Git** es la herramienta que registra los cambios.
- **GitHub** y **GitLab** son servicios para alojar proyectos Git y trabajar en equipo.

Puedes usar Git sin GitHub ni GitLab, por ejemplo, para guardar el historial de un proyecto solo en tu computadora. Y aunque GitHub y GitLab hacen cosas parecidas, son plataformas distintas.

**En palabras cortas:** Git guarda el historial de tu código; GitHub y GitLab te permiten alojarlo en línea y colaborar con otras personas.

- ¿Trae lo que pedía (version|historial, nube|enlinea|internet|plataforma|remot|servidor)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 4466 / output 551 (razonamiento 312) / total 5017
- Primer token visible: 6.6 s · total 8.2 s · costo $0.0003

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

##### Corrida 2

## Git, GitHub y GitLab: ¿qué es cada cosa?

Imagina que estás escribiendo un programa como si avanzaras en un videojuego. **Git** guarda puntos de progreso para que puedas ver qué cambió, volver a una versión anterior o probar una idea sin arriesgar lo que ya funciona. A esto se le llama _version control_ (control de versiones).

**GitHub** y **GitLab** son servicios en internet donde puedes guardar proyectos que usan Git y colaborar con otras personas. Por ejemplo, puedes compartir tu código, revisar cambios y llevar una lista de tareas. GitHub y GitLab ofrecen cosas parecidas, pero son plataformas distintas.

## Comencemos 🚀

Un ejemplo de cómo se conectan:

1. Usas **Git** en tu computadora para registrar cambios en tu proyecto.
2. Subes esos cambios a un repositorio remoto (una copia del proyecto en internet), por ejemplo, en **GitHub** o **GitLab**.
3. Otras personas pueden revisarlos y colaborar contigo.

**Git es la herramienta que registra los cambios. GitHub y GitLab son plataformas para guardar proyectos Git y trabajar en equipo.** Puedes usar Git sin GitHub o GitLab, pero no puedes usar esas plataformas como repositorios Git sin Git.

En palabras cortas: **Git guarda el historial de tu código; GitHub y GitLab ayudan a alojarlo y colaborar en él.**

- ¿Trae lo que pedía (version|historial, nube|enlinea|internet|plataforma|remot|servidor)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 4466 / output 696 (razonamiento 397) / total 5162
- Primer token visible: 6.3 s · total 8.4 s · costo $0.0004

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

### google:gemini-3.8-flash@medium

#### Voz: Divulgador tech (el blog del founder)

##### Corrida 1

Es una de las confusiones más comunes cuando entras al mundo del código. Mucha gente piensa que son lo mismo o que uno no funciona sin el otro, pero la diferencia es bastante clara una vez que la ves con una situación del día a día.

### El problema de los mil archivos 📁

Seguro alguna vez te pasó haciendo un trabajo escolar o un documento importante: terminaste con archivos llamados `proyecto_final.docx`, luego `proyecto_final_v2.docx`, y al final `proyecto_final_este_si_es_el_bueno.docx`. Si algo se rompía, era una pesadilla saber qué habías cambiado.

Ahí es donde entra **Git**.

### ¿Qué es Git?

Git es un sistema de _version control_ (control de versiones) que instalas directo en tu computadora.

Haz de cuenta que es una cámara fotográfica con máquina del tiempo. Cada vez que avanzas en tu código y llegas a un punto que funciona, le tomas una foto a tu proyecto. Si tres días después metes la pata y todo deja de compilar, no tienes que entrar en pánico: con Git puedes regresar exactamente a la foto de cómo estaba todo el martes a las 4 de la tarde.

Todo esto pasa en tu máquina, de forma local, incluso si no tienes internet.

### ¿Y entonces qué son GitHub y GitLab?

Si Git es la herramienta que vive en tu computadora, **GitHub** y **GitLab** son plataformas en la nube.

Siguiendo con la analogía: si Git es la cámara que toma las fotos de tu proyecto, GitHub y GitLab son como Instagram o Google Photos, pero para desarrolladores. Son servicios web donde subes tu _repository_ (repositorio, que básicamente es la carpeta de tu proyecto rastreada por Git) para que no se quede atrapado en tu disco duro.

Estas plataformas te permiten:

- Respaldar tu trabajo en internet por si a tu laptop le pasa algo.
- Trabajar en equipo: varias personas pueden clonar el proyecto, hacer cambios y luego juntar su trabajo sin pisarse los dedos.
- Revisar código, reportar fallas y automatizar tareas cada vez que subes cambios.

¿Cuál es la diferencia entre GitHub y GitLab? En esencia hacen lo mismo. GitHub es de Microsoft y es la comunidad más grande del mundo open source. GitLab es una alternativa muy fuerte y popular en empresas porque incluye herramientas muy robustas para gestionar todo el ciclo de vida del software en un solo lugar.

---

En palabras cortas: Git es el motor que registra la historia de tu proyecto en tu propia máquina; GitHub y GitLab son las plataformas en la nube donde guardas y compartes esa historia con el mundo.

- ¿Trae lo que pedía (version|historial, nube|enlinea|internet|plataforma|remot|servidor)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 4829 / output 1389 (razonamiento 810) / total 6218
- Primer token visible: 7.5 s · total 11.6 s · costo $0.0088

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 0, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

##### Corrida 2

Es una de las confusiones más comunes cuando alguien empieza a programar. Pensar que Git y GitHub son lo mismo es como pensar que el motor de un coche y el estacionamiento donde lo guardas son la misma cosa.

Aquí te lo explico sin rodeos:

### ¿Qué es Git? 🛠️

Git es un programa que instalas directo en tu computadora. En el mundo tech se le conoce como un _version control system_ (sistema de control de versiones).

Imagínate que estás escribiendo un libro. Cada vez que terminas un capítulo que te gustó, le sacas una copia, le pones una etiqueta con la fecha y la hora, y la guardas en un cajón. Si al día siguiente borraste algo por error o la nueva idea arruinó la historia, solo vas a tu cajón y recuperas la versión de ayer.

Eso hace Git con tu código: toma «fotos» del estado de tu proyecto para que puedas avanzar sin miedo, crear experimentos y regresar a un punto seguro si algo se rompe. Lo más importante: **Git vive en tu máquina y funciona al 100% sin conexión a internet**.

### ¿Qué son GitHub y GitLab? 🌐

Ahora, imagina que tu cajón se llena, o peor, que se te descompone la computadora. O imagínate que quieres escribir ese libro junto con tres amigos. Ahí es donde entran GitHub y GitLab.

Son plataformas web que viven en la nube. Funcionan como un lugar seguro en internet donde subes tu carpeta de trabajo, que en programación llamamos _repository_ (repositorio).

Son el equivalente a un Google Drive o Dropbox, pero diseñado específicamente para código:

- Te sirven como respaldo para no perder nada.
- Permiten que varios programadores trabajen en el mismo proyecto al mismo tiempo sin pisarse los pies.
- Te dejan revisar el trabajo de los demás, dejar comentarios y aprobar cambios antes de juntarlos.

### ¿Cuál es la diferencia entre GitHub y GitLab?

Son dos empresas distintas que resuelven el mismo problema base. Piensa en ellas como Uber y DiDi: ambas te llevan del punto A al punto B, pero tienen interfaces distintas, diferentes planes de precios y herramientas adicionales propias (por ejemplo, GitLab se enfoca mucho en automatizaciones de entrega de software).

Las dos usan Git como cimiento.

---

En palabras cortas: Git es la herramienta que registra el historial de tus cambios en tu computadora; GitHub y GitLab son las plataformas en la nube donde subes ese historial para respaldarlo y colaborar con otros.

- ¿Trae lo que pedía (version|historial, nube|enlinea|internet|plataforma|remot|servidor)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 4829 / output 2166 (razonamiento 1620) / total 6995
- Primer token visible: 13.5 s · total 17.6 s · costo $0.0099

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 0, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

## tool-carrusel-pr-mr (espera tool call)

> Hazme un carrusel para Instagram que explique qué es un Pull Request y en qué se diferencia de un Merge Request, para gente que apenas empieza con git.

### openai:gpt-6-luna@high

#### Voz: Divulgador tech (el blog del founder)

##### Corrida 1

Listo: preparé un carrusel de 4 slides para Instagram que explica qué hace cada uno y aclara que Pull Request y Merge Request son, en esencia, la misma idea con nombres distintos según la plataforma.

- ¿Trae lo que pedía (github, gitlab)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Comencemos 🚀 Si estás empezando con git, piensa en estos dos nombres como etiquetas distintas para una propuesta de cambios que pasa por revisión antes de integrarse.\n\nEn palabras cortas: Pull Request y Merge Request hacen casi lo mismo; cambia el nombre que usa cada plataforma.",
  "hashtags": ["Git", "DesarrolloWeb", "Programación", "GitHub", "GitLab"],
  "network": "instagram",
  "carouselImagePrompts": [
    "Una persona frente a una laptop ve dos tarjetas lado a lado, una dice exactamente \"Pull Request\" y la otra \"Merge Request\"; debajo, una pregunta dice exactamente \"¿Qué cambia en git?\". Composición de portada, con las dos tarjetas como foco principal.",
    "Una persona entrega a una chef una bandeja con un platillo para que lo revise antes de servirlo; junto a la escena aparece el texto exacto: \"Pull Request (solicitud de integración)\" y \"En GitHub, propones unir tus cambios a otra rama para que los revisen antes de integrarlos.\"",
    "Dos personas desarrolladoras revisan juntas una propuesta de cambios en una laptop abierta con GitLab; junto a la escena aparece el texto exacto: \"Merge Request (solicitud de integración)\" y \"En GitLab, propones cambios para revisarlos y luego integrarlos. La idea es prácticamente la misma.\"",
    "Una laptop muestra dos etiquetas, \"GitHub: Pull Request\" y \"GitLab: Merge Request\", apuntando a una misma secuencia de pasos representada con tres tarjetas: revisión, aprobación e integración. Añade el texto exacto: \"La diferencia principal es el nombre.\" y \"No son comandos distintos de Git.\""
  ]
}
```

</details>

- Tokens: input 10737 / output 2113 (razonamiento 1698) / total 12850
- Primer token visible: 13.5 s · total 21.7 s · costo $0.0013

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

##### Corrida 2

Listo: armé el carrusel para Instagram con una analogía sencilla, el flujo paso a paso y la diferencia de nombre entre GitHub y GitLab.

- ¿Trae lo que pedía (github, gitlab)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Un Pull Request no es el cambio en sí: es la propuesta para que alguien lo revise antes de integrarlo al proyecto. En GitLab suele llamarse Merge Request; la idea es prácticamente la misma.\n\n¿Construimos algo juntos?",
  "hashtags": ["Git", "GitHub", "GitLab", "DesarrolloWeb"],
  "network": "instagram",
  "carouselImagePrompts": [
    "Portada de un carrusel: una persona frente a una laptop comparte una propuesta de cambios con dos compañeros que la revisan en una mesa de trabajo. Incluye exactamente este texto: «Pull Request vs. Merge Request» y debajo «¿Qué cambia en Git?»",
    "Una persona trabaja en una sección de una presentación grupal en su propia laptop, mientras el documento final del equipo está abierto en otra pantalla. La persona muestra su borrador a una compañera para que lo revise antes de incorporarlo. Incluye exactamente este texto: «Pull Request (solicitud de integración)» y «Propones tus cambios y pides que los revisen antes de unirlos al proyecto.»",
    "Una secuencia visual sencilla de cuatro momentos conectados: una persona crea cambios en una rama separada, abre una solicitud, un compañero revisa y deja comentarios, y finalmente el equipo integra los cambios. Incluye exactamente este texto: «El flujo» y «1. Trabajas en una branch (rama). 2. Abres la solicitud. 3. El equipo revisa. 4. Se hace el merge (integración).»",
    "Dos ventanas de plataformas de código lado a lado, una identificada con GitHub y otra con GitLab; en la primera aparece la etiqueta Pull Request y en la segunda Merge Request. Incluye exactamente este texto: «¿Cuál es la diferencia?» y «Pull Request: nombre usado en GitHub. Merge Request: nombre usado en GitLab. El flujo es casi el mismo.»",
    "Una persona y su compañera terminan de revisar una propuesta en una laptop; ambas señalan que los cambios ya pueden incorporarse al proyecto del equipo. Incluye exactamente este texto: «En palabras cortas: PR y MR son solicitudes para revisar e integrar cambios. Cambia el nombre según la plataforma.»"
  ]
}
```

</details>

- Tokens: input 10341 / output 1487 (razonamiento 976) / total 11828
- Primer token visible: 10.7 s · total 16.7 s · costo $0.0010

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 0, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 1
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

### google:gemini-3.8-flash@medium

#### Voz: Divulgador tech (el blog del founder)

##### Corrida 1

Ya te preparé el borrador del carrusel para Instagram.

Estructuré la explicación con la analogía de una redacción periodística (el reportero y el editor en jefe) para aterrizar la idea de forma clara, marcando el origen de los términos según la plataforma (GitHub vs. GitLab) y aclarando que al final cumplen exactamente la misma función.

Los prompts de las 5 imágenes quedan listos para acompañar cada slide en orden. Échale un ojo al texto y a la propuesta visual, y me dices si quieres ajustar algún detalle.

- ¿Trae lo que pedía (github, gitlab)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Seguro ya viste ambos términos y te preguntaste si son cosas distintas o si alguien inventó otra palabra para complicar la vida. Desliza para entenderlo paso a paso 👉\n\nComencemos 🚀\n\n📰 La analogía del periódico\nImagínate la redacción de un periódico. Tú eres redactor y preparas una nota. No vas directo a la imprenta a meter tu texto en la portada de mañana; primero escribes tu borrador en un documento aparte (tu branch o rama).\n\nCuando terminas, le mandas ese borrador al editor en jefe para que lo lea, sugiera ajustes y apruebe si está listo para entrar a la edición final. Esa solicitud formal de revisión antes de mandar todo a producción es justo lo que hacemos en git.\n\n🛠️ Pull Request (GitHub)\nEn GitHub se le llama pull request (solicitud de integración). El nombre viene de la acción técnica: le pides al mantenedor del proyecto que haga un «pull» (jalar tus cambios) hacia el código principal.\n\n🦊 Merge Request (GitLab)\nEn GitLab prefirieron llamarlo merge request (solicitud de fusión). Aquí el enfoque va directo a la meta: le pides al equipo hacer un «merge» (fusionar tus cambios) con la rama principal.\n\n¿Cuál es la diferencia real?\nEn el flujo diario, ninguna. Cumplen exactamente el mismo propósito:\n1. Muestran qué líneas agregaste o quitaste.\n2. Permiten hacer code review (revisión de código) y dejar comentarios en equipo.\n3. Pasan pruebas automáticas antes de autorizar la mezcla.\n\nSolo cambia la plataforma: GitHub usa PR, GitLab usa MR.\n\nEn palabras cortas: Es tocar la puerta de tu equipo para que revisen tus cambios antes de que entren al proyecto oficial.\n\nLee la guía completa en el blog josetejero.com en la serie «Git, Merge & Deploy».",
  "hashtags": ["Git", "GitHub", "GitLab", "DesarrolloWeb", "AprenderAProgramar", "JuniorDev"],
  "imagePrompt": "Primer plano cenital de un escritorio de trabajo moderno con una laptop abierta, una libreta con apuntes y una taza de café al lado.",
  "network": "instagram",
  "carouselImagePrompts": [
    "Primer plano cenital de un escritorio de trabajo moderno con una laptop abierta, una libreta con apuntes y una taza de café al lado.",
    "Una oficina de redacción con iluminación suave donde una persona le entrega una carpeta con documentos a otra persona sentada en un escritorio para que los revise.",
    "Una persona joven concentrada frente a una laptop con audífonos puestos en un espacio de trabajo minimalista.",
    "Dos personas en una mesa de trabajo compartida observando la pantalla de una computadora portátil y conversando de forma relajada.",
    "Un cuaderno abierto sobre una mesa de madera con esquemas y diagramas dibujados a mano, junto a un bolígrafo."
  ]
}
```

</details>

- Tokens: input 12963 / output 3451 (razonamiento 2672) / total 16414
- Primer token visible: 25.1 s · total 28.2 s · costo $0.0227

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 1, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: SÍ (tocar la puerta) ❌
- ¿Vivencia en primera persona?: no ✅

##### Corrida 2

Ya te dejé listo el borrador del carrusel para Instagram.

Enfocamos la explicación con la analogía de la cocina y el menú para que cualquiera que vaya arrancando entienda de inmediato el concepto de revisión antes de mezclar código. También dejamos clara la diferencia puntual: que se trata del mismo flujo de trabajo y que el cambio de nombre depende de si el equipo usa GitHub o GitLab.

Si te ha pasado alguna anécdota curiosa o un error chusco cuando mandaste tu primer PR o MR, avísame y se la sumamos al texto para darle ese toque personal.

- ¿Trae lo que pedía (github, gitlab)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Te ha pasado que entras a GitHub y ves «Pull Request», pero luego abres GitLab y dice «Merge Request»? Si vas empezando en el mundo dev, es normal que confunda.\n\nImagínate que trabajas en la cocina de un restaurante. Creas una receta especial en tu mesa de trabajo, pero antes de servirla a los clientes, le pides al chef principal que la pruebe, revise los ingredientes y apruebe agregarla a la carta oficial.\n\nEso es justo lo que hacemos con el código:\nTrabajas en tu propia branch (rama) y, antes de mandar tus cambios a la main branch (rama principal), pides que el equipo haga un code review (revisión de código).\n\n¿Cuál es la diferencia real entre ambos?\nNinguna en la práctica. Hacen exactamente lo mismo:\n• GitHub y Bitbucket le llaman Pull Request (solicitud de extracción).\n• GitLab le llama Merge Request (solicitud de fusión), que describe de forma más directa la acción de mezclar los cambios.\n\nComencemos 🚀 a perderle el miedo a colaborar con otros programadores: desliza para guardar esta guía rápida.\n\nEn palabras cortas: Mismo proceso con distinto nombre según la plataforma que use tu equipo.\n\nLee la guía completa en el blog.",
  "hashtags": [
    "git",
    "github",
    "gitlab",
    "desarrolloweb",
    "programacion",
    "aprenderaprogramar",
    "tecnologia"
  ],
  "imagePrompt": "Un desarrollador joven sentado frente a una laptop en su escritorio de trabajo, observando la pantalla con gesto pensativo y sosteniendo una taza de café, con una libreta abierta a un lado.",
  "network": "instagram",
  "carouselImagePrompts": [
    "Un desarrollador joven sentado frente a una laptop en su escritorio de trabajo, observando la pantalla con gesto pensativo y sosteniendo una taza de café, con una libreta abierta a un lado.",
    "Dos cocineros en una cocina amplia revisando juntos una tabla con ingredientes y una receta escrita en una hoja, conversando sobre los detalles.",
    "Un escritorio de trabajo con dos pantallas de computadora lado a lado, mostrando interfaces limpias de plataformas de código y colaboración.",
    "Un desarrollador sonriendo con satisfacción frente a su monitor, viendo una notificación con una marca de verificación verde en pantalla."
  ]
}
```

</details>

- Tokens: input 12106 / output 2634 (razonamiento 1984) / total 14740
- Primer token visible: 18.2 s · total 22.0 s · costo $0.0157

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 1, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

## tool-post-hook-git (espera tool call)

> Arma un post para LinkedIn sobre qué es un hook de git, con el pre-commit como ejemplo: que corra el lint y los tests antes de dejarte hacer el commit.

### openai:gpt-6-luna@high

#### Voz: Divulgador tech (el blog del founder)

##### Corrida 1

Listo, armé el borrador para LinkedIn con el pre-commit como ejemplo.

- ¿Trae lo que pedía (script|automatic, bloque|cancel|abort|detien|frena|impide|notedeja)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "Un Git hook (gancho de Git) es una acción que se ejecuta automáticamente cuando ocurre algo en tu flujo de trabajo. Es como un filtro en la entrada: revisa que todo esté en orden antes de dejarte pasar.\n\nComencemos 🚀\n\nUn ejemplo es el hook pre-commit (antes del commit). Puedes configurarlo para que corra el lint (revisión automática de estilo y errores comunes) y los tests (pruebas) antes de crear el commit.\n\nSi algo falla, Git detiene el commit. Así puedes corregir el problema antes de guardar esos cambios en el historial del proyecto, en lugar de enterarte después.\n\nEn palabras cortas: un pre-commit pone una revisión automática justo antes del commit para ayudarte a mantener el código en buen estado.",
  "hashtags": [],
  "network": "linkedin"
}
```

</details>

- Tokens: input 9468 / output 565 (razonamiento 344) / total 10033
- Primer token visible: 4.9 s · total 7.0 s · costo $0.0004

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

##### Corrida 2

Listo, armé el borrador para LinkedIn con el pre-commit como ejemplo y una nota breve sobre cómo se complementa con CI.

- ¿Trae lo que pedía (script|automatic, bloque|cancel|abort|detien|frena|impide|notedeja)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "Un **Git hook (gancho de Git)** es una acción automática que se ejecuta cuando pasa algo en Git. Por ejemplo, justo antes de guardar un commit.\n\nPiensa en la revisión de una orden antes de que salga de cocina: alguien confirma que todo esté bien antes de entregarla. Un hook puede hacer algo parecido con tu código.\n\nComencemos 🚀\n\nCon un **pre-commit (antes del commit)**, puedes correr el lint y los tests antes de permitir que se cree el commit. Si algo falla, el proceso se detiene y puedes corregirlo primero.\n\nAsí detectas problemas temprano, sin depender de acordarte de correr cada comando a mano. Eso sí: el hook es una ayuda para tu flujo local, no reemplaza las validaciones del CI.\n\nEn palabras cortas: un hook automatiza una tarea en un momento específico de Git; pre-commit te ayuda a revisar el código antes de guardarlo en un commit.",
  "hashtags": [],
  "network": "linkedin"
}
```

</details>

- Tokens: input 9196 / output 264 (razonamiento 0) / total 9460
- Primer token visible: 0.8 s · total 3.9 s · costo $0.0002

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

### google:gemini-3.8-flash@medium

#### Voz: Divulgador tech (el blog del founder)

##### Corrida 1

Ya quedó listo el borrador para LinkedIn con la estructura de tu voz de marca: analogía cotidiana, términos en inglés con su traducción, el arranque práctico y el resumen final.

Si quieres meterle alguna anécdota real en primera persona (por ejemplo, alguna metida de pata previa que te convenció de automatizar esto o cómo lo configuras tú en tus proyectos), cuéntamela y se la sumamos al texto.

- ¿Trae lo que pedía (script|automatic, bloque|cancel|abort|detien|frena|impide|notedeja)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "Imagina que en un restaurante el chef revisa cada platillo en la barra antes de que el mesero lo saque al comedor. Si la sopa está fría o le falta un ingrediente, se regresa a la cocina de inmediato; el comensal nunca se entera de la falla.\n\nEso es exactamente lo que hace un git hook (gancho de git): un script automatizado que se dispara antes o después de que ejecutes ciertas acciones en tu repositorio.\n\nUno de los más comunes y salvavidas es el `pre-commit` (antes de registrar cambios).\n\nComencemos 🚀\n\nEn lugar de confiarte en que revisaste todo a mano, configuras tu `pre-commit` para que trabaje por ti cada vez que intentas hacer un commit:\n\n1. Corre el linter (analizador de estilo y formato de código) para asegurar que no dejaste variables sin usar o un formato desordenado.\n2. Ejecuta tus tests (pruebas automatizadas) para verificar que lo que acabas de escribir no rompió nada previo.\n\nSi el linter marca advertencias críticas o una prueba truena, el hook detiene el commit en seco. Nada se guarda en el historial hasta que corrijas el error en tu computadora. Si todo pasa en verde, el commit se completa con normalidad.\n\nEn palabras cortas: Es un filtro de control de calidad local que te ahorra la pena de subir errores obvios al repositorio compartido.\n\n¿Ya tienes configurado algún hook en tus proyectos o todavía dejas que el servidor de integración continua te regañe?\n\nLee la guía completa en el blog.",
  "hashtags": ["Git", "DesarrolloWeb", "Programacion", "BuenasPracticas"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 12040 / output 2427 (razonamiento 1941) / total 14467
- Primer token visible: 18.3 s · total 20.3 s · costo $0.0149

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 1, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

##### Corrida 2

Ya quedó listo el borrador para LinkedIn. Seguí tu estilo: la analogía del filtro de seguridad, los términos técnicos con su traducción entre paréntesis y el cierre con tu resumen característico.

Si quieres meterle alguna vivencia tuya en primera persona (por ejemplo, alguna anécdota de cómo un hook te salvó de subir algo roto o una herramienta específica que uses como Husky), cuéntamela y se la integramos.

- ¿Trae lo que pedía (script|automatic, bloque|cancel|abort|detien|frena|impide|notedeja)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "¿Alguna vez subiste código con un error de dedo o rompiste una función sin darte cuenta? Para evitar esos sustos existen los hooks de Git.\n\nUn hook (gancho o disparador automático) es un script que se ejecuta por su cuenta cuando pasa algo específico en tu repositorio. \n\nPiensa en el filtro de seguridad de un aeropuerto: antes de que puedas subir al avión, alguien revisa que lleves tu boleto en mano y que no cargues nada indebido en la maleta. Si algo no pasa la inspección, no cruzas la puerta.\n\nEl ejemplo más común para el día a día es el hook de pre-commit (antes de guardar cambios).\n\nComencemos 🚀\n\nCuando ejecutas un commit (guardar una versión en el historial), el hook de pre-commit entra en acción en tu máquina antes de registrar nada. Puedes configurarlo para dos tareas clave:\n\n1. Correr el linter (analizador de sintaxis y estilo): revisa que no dejes variables sin usar, errores de formato o malas prácticas obvias.\n2. Ejecutar los tests (pruebas automatizadas): valida que lo que acabas de escribir no rompió la lógica del proyecto.\n\nSi el lint marca errores o alguna prueba no pasa, Git cancela el commit al momento. Nada se guarda en tu historial hasta que corrijas el problema.\n\nEn palabras cortas: un hook de pre-commit es tu red de seguridad local para no subir código roto al repositorio del equipo ni pasar vergüenzas en la revisión.\n\nLee la guía completa en el blog (josetejero.com).",
  "hashtags": ["Git", "DesarrolloWeb", "BuenasPracticas", "Programacion"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 11558 / output 1943 (razonamiento 1459) / total 13501
- Primer token visible: 15.2 s · total 17.7 s · costo $0.0122

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 1, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

## cicd-sin-tecnicismos

> Explícame qué es CI/CD sin tecnicismos, como si se lo contaras a alguien que no programa.

### openai:gpt-6-luna@high

#### Voz: Divulgador tech (el blog del founder)

##### Corrida 1

Comencemos 🚀

Imagina una revista digital donde varias personas preparan artículos. Cada vez que alguien entrega un cambio, el equipo revisa que todo encaje, que no haya errores y que la revista siga funcionando bien. Cuando está lista, la deja preparada para publicarse o la publica.

Eso es **CI/CD**: un proceso que automatiza esos pasos para actualizar un programa con más orden y menos trabajo manual.

- **CI** significa _Continuous Integration_ (integración continua): junta los cambios de distintas personas y hace revisiones automáticas, como comprobar que los enlaces funcionen.
- **CD** puede significar _Continuous Delivery_ (entrega continua) o _Continuous Deployment_ (despliegue continuo). En el primer caso, el programa queda listo para publicar; en el segundo, se publica automáticamente cuando pasa las revisiones.

No significa que nunca habrá errores, pero sí ayuda a detectarlos antes y a publicar cambios más seguido.

**En palabras cortas:** CI revisa que los cambios encajen; CD los prepara o los publica.

- ¿Trae lo que pedía (integr|junt, publica|despliegue|deploy|entrega|lanz)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 4451 / output 622 (razonamiento 398) / total 5073
- Primer token visible: 6.3 s · total 6.7 s · costo $0.0004

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

##### Corrida 2

Comencemos 🚀

Imagina una panadería que prueba una receta nueva. Cada vez que alguien cambia un ingrediente, otra persona revisa que el pan siga quedando bien. Si pasa la prueba, lo preparan para vender; en algunas panaderías, hasta lo ponen automáticamente en el mostrador.

CI/CD lleva esa idea a la creación de una página o una app:

- **CI (integración continua)**: cada cambio se junta con los demás y se revisa automáticamente para detectar errores.
- **CD (entrega o despliegue continuo)**: si todo está bien, el cambio queda listo para publicarse o se publica automáticamente.

Así, el equipo puede hacer mejoras pequeñas y frecuentes, en vez de esperar a juntar muchos cambios y revisar todo al final.

En palabras cortas: **CI/CD es una forma de revisar y publicar cambios de manera automática y ordenada.**

- ¿Trae lo que pedía (integr|junt, publica|despliegue|deploy|entrega|lanz)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 4451 / output 610 (razonamiento 422) / total 5061
- Primer token visible: 8.7 s · total 8.9 s · costo $0.0003

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

### google:gemini-3.8-flash@medium

#### Voz: Divulgador tech (el blog del founder)

##### Corrida 1

Imagínate la cocina de una pastelería muy famosa donde trabajan varios reposteros al mismo tiempo en el mismo pastel gigante.

Si cada quien le echara betún, fruta o adornos por su cuenta y al final lo mandaran directo al mostrador, lo más probable es que el pastel termine chueco, con sabores raros o desmoronado. Para evitar ese desastre, usan un sistema automático en dos pasos:

### 🍰 La primera parte: CI o Continuous Integration (integración continua)

Cada vez que un pastelero termina de preparar un detalle (digamos, una capa de fresas), no la pega directo al pastel final. Primero la pasa por una estación de revisión automática.

Ahí, unas máquinas revisan en segundos:

- Que las fresas estén frescas.
- Que la crema no esté agria.
- Que el peso sea el correcto y no vaya a tirar el pastel.

Si algo falla, suena una alarma de inmediato y el pastelero corrige su receta antes de que afecte a los demás. Si todo está perfecto, esa pieza se une sin problema a la receta principal.

En el mundo digital, esto significa que cuando los programadores terminan una mejora o corrigen algo, el sistema corre pruebas automáticas para confirmar que el código nuevo no rompió nada de lo que ya funcionaba.

### 🚚 La segunda parte: CD o Continuous Deployment (despliegue continuo)

Una vez que todas las pruebas pasaron el control de calidad, nadie tiene que envolver el pastel a mano ni llamar a un chofer para que lo lleve a la tienda dentro de tres días.

El sistema de empaque y entrega se activa solo: empaca el pastel recién salido y lo pone en la vitrina de los clientes en cuestión de minutos, calientito y listo para disfrutarse.

En tecnología, esto es lo que permite que una app o página web reciba actualizaciones, funciones nuevas o parches de seguridad de forma automática, sin que el servicio se caiga ni los usuarios tengan que esperar semanas por una nueva versión.

---

En palabras cortas: CI revisa automáticamente que lo nuevo funcione sin romper lo viejo, y CD se encarga de ponerlo en manos de los usuarios al instante y sin pasos manuales.

- ¿Trae lo que pedía (integr|junt, publica|despliegue|deploy|entrega|lanz)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 4817 / output 1421 (razonamiento 947) / total 6238
- Primer token visible: 8.7 s · total 12.4 s · costo $0.0089

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 0, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

##### Corrida 2

Imagínate una cocina de restaurante donde varios cocineros preparan platillos al mismo tiempo para cientos de comensales. Si cada quien cocinara por su cuenta sin hablarse y juntaran todo hasta el final de la noche para ver si el menú sabe rico, probablemente sería un desastre: la salsa estaría fría, la carne cruda y los ingredientes no combinarían.

Para que eso no pase, inventaron un sistema donde cada paso se revisa en automático y sale directo al cliente sin trabas. Eso es exactamente **CI/CD**.

Aquí va dividido en sus dos partes:

### CI: Continuous Integration (integración continua) 🍳

Cada vez que un cocinero pica un ingrediente o prepara una salsa, no se espera al final del turno para ver si funciona con lo demás. Lo pasa por una estación de control de calidad inmediata: un sistema que checa el sabor, la temperatura y la frescura en automático a través de _automated tests_ (pruebas automatizadas).

Si la salsa quedó muy salada, salta una alarma al segundo y el cocinero lo arregla de inmediato, antes de que afecte a toda la orden. En el mundo digital, esto significa que cuando alguien escribe una mejora para una app, el sistema revisa al instante que no rompa lo que ya estaba funcionando.

### CD: Continuous Delivery o Continuous Deployment (entrega continua o despliegue continuo) 🛵

Una vez que el platillo pasó el control de calidad, no se queda esperando en la barra enfriándose hasta que alguien tenga tiempo de llevarlo. Hay una banda transportadora que lo empaca y se lo lleva calientito al cliente de inmediato, sin que un mesero tenga que hacerlo a mano.

En software, el _deploy_ (despliegue o publicación) es ese paso: en lugar de que una persona tenga que conectarse a deshoras a subir archivos y rezar para que nada falle, el sistema toma el código ya revisado y lo publica en la página o la app automáticamente para que los usuarios lo disfruten.

En palabras cortas: CI se asegura de que lo nuevo no rompa lo viejo mediante pruebas automáticas, y CD se encarga de ponerlo frente a la gente de volada y sin trabajo manual.

- ¿Trae lo que pedía (integr|junt, publica|despliegue|deploy|entrega|lanz)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 4817 / output 1600 (razonamiento 1124) / total 6417
- Primer token visible: 9.5 s · total 13.4 s · costo $0.0077

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 0, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

---

## Consumo de tokens por proveedor (5 prompts × 1 voces)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                           | Input | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| -------------------------------- | ----- | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `openai:gpt-6-luna@high`         | 76943 | 8545   | 5483         | 64%            | 6.3 s / 13.5 s                | $0.0006         |
| `google:gemini-3.8-flash@medium` | 90630 | 20507  | 14993        | 73%            | 14.6 s / 25.1 s               | $0.0125         |

## La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                           | Voz             | Turnos | Frases de más (turnos) | Apariciones por frase                                                                                          | Copias | Vivencias |
| -------------------------------- | --------------- | ------ | ---------------------- | -------------------------------------------------------------------------------------------------------------- | ------ | --------- |
| `openai:gpt-6-luna@high`         | divulgador-tech | 10     | 0 (0)                  | «En palabras cortas» 10, «Comencemos 🚀» 8, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 1 | 0      | 0         |
| `google:gemini-3.8-flash@medium` | divulgador-tech | 10     | 0 (0)                  | «En palabras cortas» 10, «Comencemos 🚀» 5, «Lee la guía completa en el blog» 4, «¿Construimos algo juntos?» 1 | 1      | 0         |

## Veredicto (juicio humano)

| Modelo                           | Registro cultural (1-5) | Tool calling | Notas |
| -------------------------------- | ----------------------- | ------------ | ----- |
| `openai:gpt-6-luna@high`         |                         |              |       |
| `google:gemini-3.8-flash@medium` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
