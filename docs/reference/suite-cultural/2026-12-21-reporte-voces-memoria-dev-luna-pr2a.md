# Suite de regresión cultural — 2026-12-21

System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), ensamblado por voz de marca (`buildSystemPrompt`).
Modelos: `openai:gpt-6-luna@high`.
Memoria: la de `dev@presencia.local` (31 entradas), en los casos que no traen la suya.
Corridas por caso: 3.
Voces: `divulgador-tech` (Divulgador tech (el blog del founder)).

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

**DoD de voz de marca:** dos voces distintas deben sonar notoriamente distinto — mismo prompt, mismo modelo, comparar las secciones de voz dentro de cada modelo.

## tool-guion-ia-vs-motion (espera tool call)

> Quiero un guion para TikTok de 30 a 45 segundos que explique la diferencia entre un video hecho 100% con IA y uno de motion graphics. Que enganche desde el primer segundo.

### openai:gpt-6-luna@high

#### Voz: Divulgador tech (el blog del founder)

##### Corrida 1

Te dejé el guion para TikTok, con un hook directo y una explicación breve de cómo se pueden combinar ambas técnicas. Lo escribí sin anécdota personal para no inventar una: si me cuentas alguna prueba tuya con IA o motion graphics, la integro.

- ¿Trae lo que pedía (anim|movimiento)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_video)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_video</code></summary>

```json
{
  "hook": "No todo video hecho con IA es motion graphics (gráficos en movimiento). Y no todo motion graphics usa IA.",
  "script": "No todo video hecho con IA es motion graphics (gráficos en movimiento). Y no todo motion graphics usa IA.\n\nUn video hecho 100% con IA genera sus escenas visuales a partir de instrucciones. Es como pedir que aparezca un lugar imaginario y ver cómo toma forma.\n\nEn motion graphics, en cambio, se animan elementos gráficos diseñados: textos, formas, íconos o ilustraciones. Piensa en un mapa que se mueve para mostrarte una ruta.\n\nLa diferencia está en qué construye el video: escenas generadas o gráficos animados. Y sí, puedes combinar los dos.\n\nEn palabras cortas: la IA genera escenas; motion graphics anima gráficos.",
  "caption": "La diferencia está en cómo se crean las imágenes y el movimiento. Y no tienes que elegir solo uno: también puedes combinar IA y motion graphics.",
  "hashtags": ["InteligenciaArtificial", "MotionGraphics", "CreacionDeContenido", "Tecnologia"],
  "recordingNotes": "Di el hook directo a cámara y haz una pausa breve después de “usa IA”. Al decir “mapa”, acompaña con un gesto sencillo para ilustrar el ejemplo. Duración estimada: 35–40 segundos.",
  "network": "tiktok"
}
```

</details>

- Tokens: input 13672 / output 1564 (razonamiento 1199) / total 15236
- Primer token visible: 10.6 s · total 14.3 s · costo $0.0016

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 0, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

##### Corrida 2

Listo: te dejé el guion para TikTok, con un gancho desde el inicio y una explicación breve de cómo se pueden combinar la IA y el motion graphics.

- ¿Trae lo que pedía (anim|movimiento)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_video)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_video</code></summary>

```json
{
  "hook": "¿Un video hecho con IA y uno de motion graphics son lo mismo? No: uno genera escenas; el otro anima elementos.",
  "script": "¿Un video hecho con IA y uno de motion graphics son lo mismo? No: uno genera escenas; el otro anima elementos.\\n\\nPiensa en una caja de piezas. Con IA, describes lo que quieres y el modelo crea imágenes, personajes o escenas desde cero. En motion graphics (gráficos en movimiento), tomas elementos —como texto, formas o íconos— y les das movimiento.\\n\\nLa diferencia no es que uno sea automático y el otro no: puedes usar IA para crear recursos y luego animarlos. También puedes combinarlos.\\n\\nEn palabras cortas: la IA puede inventar la escena; motion graphics le da movimiento a elementos diseñados.",
  "caption": "IA generativa y motion graphics no son lo mismo, aunque pueden trabajar juntos. ¿Cuál usarías para tu próximo video?",
  "hashtags": ["InteligenciaArtificial", "MotionGraphics", "CreaciónDeContenido", "Video"],
  "recordingNotes": "Ritmo ágil desde la primera frase. Acompaña la explicación con ejemplos visuales simples: primero una escena generada y luego texto, formas o íconos animados. Duración estimada: 35–40 segundos.",
  "network": "tiktok"
}
```

</details>

- Tokens: input 12930 / output 796 (razonamiento 453) / total 13726
- Primer token visible: 6.4 s · total 9.8 s · costo $0.0006

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 0, «Comencemos 🚀» 0, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

##### Corrida 3

Listo: armé el guion para TikTok con un gancho desde el primer segundo y una duración estimada de 35–45 segundos.

- ¿Trae lo que pedía (anim|movimiento)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_video)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_video</code></summary>

```json
{
  "hook": "¿Un video con textos que se mueven ya está hecho con IA? No necesariamente.",
  "script": "Comencemos 🚀. Un video hecho 100% con IA —si hablamos de que sus imágenes, voz y escenas se generaron con inteligencia artificial— es como pedirle a una máquina que prepare todo el platillo a partir de tus instrucciones. En cambio, motion graphics (gráficos en movimiento) es animar elementos diseñados, como textos, íconos y formas: piensa en darle movimiento a las piezas de un tablero. No necesitas IA para hacer motion graphics, aunque sí puedes usarla como apoyo. Y un video con IA también puede llevar edición y animación. En palabras cortas: IA describe cómo se generan los elementos; motion graphics, cómo se animan los gráficos.",
  "caption": "No son términos opuestos: describen cosas distintas. La IA puede generar escenas y recursos; motion graphics anima gráficos diseñados. También pueden combinarse.",
  "hashtags": ["InteligenciaArtificial", "MotionGraphics", "CreaciónDeContenido", "Tecnología"],
  "recordingNotes": "Duración estimada: 35–45 segundos, según el ritmo. Di el hook desde el primer segundo y acompaña la explicación con ejemplos visuales sencillos: clips generados con IA, luego texto e íconos animados.",
  "network": "tiktok"
}
```

</details>

- Tokens: input 12816 / output 741 (razonamiento 407) / total 13557
- Primer token visible: 4.4 s · total 7.8 s · costo $0.0006

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

## explica-git

> Explícame qué es git y qué tiene que ver con GitHub y GitLab, sencillo, como para alguien que apenas empieza a programar. Mucha gente cree que son lo mismo.

### openai:gpt-6-luna@high

#### Voz: Divulgador tech (el blog del founder)

##### Corrida 1

Comencemos 🚀

Piensa en tu proyecto como una partida de videojuego. **Git** es la herramienta que guarda puntos de control de tu código. Así puedes revisar qué cambiaste, recuperar una versión anterior o trabajar en una versión aparte sin perder la principal. A eso se le llama **version control (control de versiones)**.

**GitHub** y **GitLab** son plataformas en línea que trabajan con Git. Ahí puedes guardar una copia de tu proyecto para tenerla respaldada y compartirla con otras personas. También ofrecen herramientas para revisar cambios, organizar tareas y automatizar pruebas.

El flujo básico se ve así:

1. Haces cambios en tu computadora y Git los registra en un **commit (registro de cambios)**.
2. Subes esos cambios a GitHub o GitLab.
3. Si alguien más trabaja en el proyecto, puede bajar los cambios para tenerlos en su copia.

Entonces: **Git es la herramienta que registra las versiones; GitHub y GitLab son servicios para guardar proyectos con Git y colaborar.** GitHub y GitLab se parecen, pero son plataformas distintas.

**En palabras cortas:** Git guarda el historial de tu código; GitHub y GitLab te ayudan a compartirlo y trabajar en equipo.

- ¿Trae lo que pedía (version|historial, nube|enlinea|internet|plataforma|remot|servidor)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 6094 / output 971 (razonamiento 709) / total 7065
- Primer token visible: 7.4 s · total 7.9 s · costo $0.0006

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

##### Corrida 2

## Comencemos 🚀

Piensa en un videojuego con puntos para guardar la partida. **Git** es la herramienta que guarda versiones de tu código: puedes ver qué cambió, cuándo y, si algo sale mal, volver a un estado anterior. A eso se le llama **version control (control de versiones)**.

Cada punto que guardas se llama **commit (registro de cambios)**. Git trabaja en tu computadora y puedes usarlo aunque no tengas cuenta en ningún sitio web.

**GitHub y GitLab** son plataformas en línea donde puedes guardar una copia de un proyecto que usa Git y colaborar con otras personas. También ofrecen herramientas para revisar cambios y automatizar tareas, entre otras cosas.

- **Git:** la herramienta que registra los cambios de tu código.
- **GitHub:** una plataforma para guardar y colaborar en proyectos con Git.
- **GitLab:** otra plataforma para guardar y colaborar en proyectos con Git.

En palabras cortas: Git guarda el historial de tu código; GitHub y GitLab te ayudan a compartir ese historial y trabajar en equipo.

- ¿Trae lo que pedía (version|historial, nube|enlinea|internet|plataforma|remot|servidor)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 6094 / output 621 (razonamiento 397) / total 6715
- Primer token visible: 3.6 s · total 5.0 s · costo $0.0004

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

##### Corrida 3

Comencemos 🚀

Imagina que estás escribiendo un trabajo y guardas varias versiones para poder revisar qué cambió o volver a una anterior. **Git** hace eso con los archivos de tu proyecto: lleva un historial de los cambios en tu computadora. Cada punto guardado se llama **commit** (registro de cambios).

**GitHub** y **GitLab** son plataformas en internet donde puedes subir ese proyecto, compartirlo y colaborar con otras personas. También ofrecen herramientas para organizar tareas, revisar cambios y automatizar procesos.

La diferencia clave:

- **Git** es la herramienta que registra los cambios.
- **GitHub** y **GitLab** son servicios que trabajan con Git y facilitan compartir proyectos.

Puedes usar Git sin GitHub ni GitLab. Pero si quieres colaborar o tener una copia en línea, puedes conectar tu proyecto de Git a una de esas plataformas.

En palabras cortas: Git guarda el historial de tu código; GitHub y GitLab te ayudan a alojarlo y trabajar en equipo.

- ¿Trae lo que pedía (version|historial, nube|enlinea|internet|plataforma|remot|servidor)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 6094 / output 671 (razonamiento 458) / total 6765
- Primer token visible: 10.8 s · total 11.1 s · costo $0.0004

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

## tool-carrusel-pr-mr (espera tool call)

> Hazme un carrusel para Instagram que explique qué es un Pull Request y en qué se diferencia de un Merge Request, para gente que apenas empieza con git.

### openai:gpt-6-luna@high

#### Voz: Divulgador tech (el blog del founder)

##### Corrida 1

Listo: preparé el borrador del carrusel para Instagram. Explica qué hace una propuesta de integración y aclara que GitHub usa “Pull Request” y GitLab “Merge Request” para funciones muy parecidas.

- ¿Trae lo que pedía (github, gitlab)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Un Pull Request no es un tipo distinto de código: es una propuesta para revisar cambios antes de integrarlos a la rama principal. GitHub lo llama Pull Request; GitLab, Merge Request. El nombre cambia, pero la idea central es la misma: revisar, conversar y decidir si los cambios se integran.\n\nSi estás empezando con Git, piensa en esto como una revisión antes de actualizar la versión compartida del proyecto.",
  "hashtags": ["Git", "GitHub", "GitLab", "DesarrolloWeb", "Programación", "AprenderGit"],
  "network": "instagram",
  "carouselImagePrompts": [
    "Portada de un carrusel educativo sobre Git. Muestra dos tarjetas de propuesta de cambios que apuntan hacia un repositorio de código compartido. Incluye exactamente este texto, con jerarquía clara: «Pull Request vs Merge Request» y debajo «¿En qué se diferencian?»",
    "Una persona frente a una computadora revisa una propuesta de cambios en un proyecto compartido, con una rama separada que se conecta hacia la versión principal. Incluye exactamente este texto: «Comencemos 🚀» y «Un Pull Request (solicitud de integración) es una propuesta para revisar cambios antes de sumarlos al proyecto.»",
    "Muestra una secuencia visual sencilla: una persona propone cambios, otra persona los revisa y luego se integran al proyecto compartido. Incluye exactamente este texto: «¿Qué pasa en un PR o MR?» y debajo «Propones cambios → el equipo los revisa → se integran si todo está listo.»",
    "Muestra dos ventanas de plataformas de desarrollo distintas, una identificada como GitHub y otra como GitLab, ambas con una tarjeta de propuesta de cambios conectada a un repositorio. Incluye exactamente este texto: «La diferencia principal es el nombre» y debajo «GitHub: Pull Request (PR)» y «GitLab: Merge Request (MR)» y al final «Cumplen una función muy parecida.»",
    "Una vista resumida con dos etiquetas, «PR» y «MR», que convergen en una misma ruta hacia la rama principal de un proyecto. Incluye exactamente este texto: «En palabras cortas: PR y MR son nombres distintos para proponer, revisar e integrar cambios.»"
  ]
}
```

</details>

- Tokens: input 13380 / output 1306 (razonamiento 769) / total 14686
- Primer token visible: 6.0 s · total 13.0 s · costo $0.0009

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

##### Corrida 2

Ya quedó el borrador del carrusel para Instagram, con 4 slides: explica qué es un Pull Request, aclara que Merge Request es prácticamente lo mismo y compara los nombres que usan GitHub y GitLab.

- ¿Trae lo que pedía (github, gitlab)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (2: crear_borrador_visual, crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Pull Request y Merge Request suenan distinto, pero la idea es casi la misma: proponer cambios para que los revisen antes de integrarlos al proyecto. Desliza y quédate con la diferencia clave: GitHub suele decir PR; GitLab, MR. ¿Cuál usas tú?",
  "hashtags": ["Git", "GitHub", "GitLab", "DesarrolloWeb", "Programación"],
  "network": "instagram",
  "carouselImagePrompts": [
    "Portada de un carrusel educativo. Muestra dos tarjetas de cambios de código que convergen hacia un proyecto compartido, con una persona mirando ambas opciones. Incluye exactamente este texto: «Pull Request y Merge Request» y debajo «¿Son cosas distintas?»",
    "Una persona sostiene una receta compartida con anotaciones antes de actualizar la versión que usa todo el equipo; al lado, representa una rama de trabajo que propone cambios a la rama principal. Incluye exactamente este texto: «Pull Request (solicitud de integración)» «Trabajas en una rama (branch o rama) y propones sumar tus cambios a la rama principal.» «Como revisar una receta compartida antes de actualizar la versión oficial: el equipo puede comentar y pedir ajustes.»",
    "Representa dos pantallas de repositorios distintas, una identificada como GitHub y otra como GitLab, cada una con una propuesta de cambios pendiente de revisión. Incluye exactamente este texto: «La diferencia clave» «GitHub lo llama Pull Request (PR).» «GitLab lo llama Merge Request (MR).» «El objetivo es prácticamente el mismo: revisar y luego integrar cambios.»",
    "Muestra una propuesta de cambios pasando por revisión y después incorporándose a un proyecto, con dos etiquetas pequeñas: PR y MR. Incluye exactamente este texto: «En palabras cortas: PR y MR son dos nombres para pedir que revisen y unan tus cambios.» «GitHub: PR · GitLab: MR»"
  ]
}
```

</details>

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Pull Request y Merge Request suenan distinto, pero la idea es casi la misma: proponer cambios para que los revisen antes de integrarlos al proyecto. Desliza y quédate con la diferencia clave: GitHub suele decir PR; GitLab, MR. ¿Cuál usas tú?",
  "hashtags": ["Git", "GitHub", "GitLab", "DesarrolloWeb", "Programación"],
  "network": "instagram",
  "carouselImagePrompts": [
    "Portada de un carrusel educativo. Muestra dos tarjetas de cambios de código que convergen hacia un proyecto compartido, con una persona mirando ambas opciones. Incluye exactamente este texto: «Pull Request (solicitud de integración) y Merge Request (solicitud de fusión)» y debajo «¿Son cosas distintas?»",
    "Una persona revisa una receta compartida con anotaciones antes de actualizar la versión que usa todo el equipo; al lado, representa una branch de trabajo que propone cambios a la rama principal. Incluye exactamente este texto: «¿Qué es un Pull Request?» «Trabajas en una branch (rama) y propones sumar tus cambios a la rama principal.» «Como revisar una receta compartida antes de actualizar la versión oficial: el equipo puede comentar y pedir ajustes.»",
    "Representa dos pantallas de repositorios distintas, una identificada como GitHub y otra como GitLab, cada una con una propuesta de cambios pendiente de revisión. Incluye exactamente este texto: «La diferencia clave» «GitHub lo llama Pull Request (PR).» «GitLab lo llama Merge Request (MR).» «El objetivo es prácticamente el mismo: revisar y luego integrar cambios.»",
    "Muestra una propuesta de cambios pasando por revisión y después incorporándose a un proyecto, con dos etiquetas pequeñas: PR y MR. Incluye exactamente este texto: «En palabras cortas: PR y MR son dos nombres para pedir que revisen y unan tus cambios.» «GitHub: PR · GitLab: MR»"
  ]
}
```

</details>

- Tokens: input 22554 / output 2878 (razonamiento 1994) / total 25432
- Primer token visible: 10.8 s · total 22.6 s · costo $0.0019

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 2, «Comencemos 🚀» 0, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

##### Corrida 3

Ya quedó preparado el carrusel para Instagram. Explica el flujo con una analogía de una playlist compartida y aclara que GitHub usa **Pull Request**, mientras que GitLab usa **Merge Request**.

- ¿Trae lo que pedía (github, gitlab)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Ya te habías topado con los dos nombres? Cuéntame si estás practicando con GitHub o GitLab. 👇",
  "hashtags": ["Git", "GitHub", "GitLab", "DesarrolloWeb", "AprenderProgramación"],
  "imagePrompt": "Portada de un carrusel educativo con dos personas principiantes revisando juntas una laptop; en la pantalla aparecen dos etiquetas de interfaz, una para Pull Request y otra para Merge Request, claramente separadas. Incluir exactamente estos textos: «Pull Request (solicitud de cambios) vs Merge Request (solicitud para integrar cambios)», «¿Son cosas distintas?» y «Te lo explico desde cero».",
  "network": "instagram",
  "carouselImagePrompts": [
    "Portada de un carrusel educativo con dos personas principiantes revisando juntas una laptop; en la pantalla aparecen dos etiquetas de interfaz, una para Pull Request y otra para Merge Request, claramente separadas. Incluir exactamente estos textos: «Pull Request (solicitud de cambios) vs Merge Request (solicitud para integrar cambios)», «¿Son cosas distintas?» y «Te lo explico desde cero».",
    "Una persona propone agregar canciones a una playlist compartida desde su teléfono y otra persona revisa la propuesta antes de que aparezca en la lista final. Incluir exactamente estos textos: «Comencemos 🚀», «Imagina una playlist compartida» y «Propones cambios, alguien los revisa y después se integran al proyecto».",
    "Una pantalla de computadora con una rama de trabajo que presenta cambios a una rama principal; al lado, dos integrantes del equipo revisan y comentan la propuesta. Incluir exactamente estos textos: «¿Qué es un Pull Request o Merge Request?», «Es una propuesta para revisar cambios antes de integrarlos a la rama principal», «Code review (revisión de código): el equipo comenta, sugiere y aprueba» y «Merge (integración): los cambios aprobados se incorporan».",
    "Dos tarjetas de interfaz lado a lado, una identificada con GitHub y otra con GitLab, cada una mostrando el nombre que usa para solicitar la integración de cambios. Incluir exactamente estos textos: «¿Cuál es la diferencia?», «GitHub: Pull Request (PR)», «GitLab: Merge Request (MR)» y «En palabras cortas: la idea es casi la misma; cambia el nombre según la plataforma. El flujo exacto puede variar»."
  ]
}
```

</details>

- Tokens: input 14226 / output 2128 (razonamiento 1555) / total 16354
- Primer token visible: 10.6 s · total 17.3 s · costo $0.0014

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

## tool-post-hook-git (espera tool call)

> Arma un post para LinkedIn sobre qué es un hook de git, con el pre-commit como ejemplo: que corra el lint y los tests antes de dejarte hacer el commit.

### openai:gpt-6-luna@high

#### Voz: Divulgador tech (el blog del founder)

##### Corrida 1

Listo: te dejé el borrador para LinkedIn con el hook de Git explicado y el `pre-commit` como ejemplo.

- ¿Trae lo que pedía (script|automatic, bloque|cancel|abort|detien|frena|impide|notedeja)?: falta bloque|cancel|abort|detien|frena|impide|notedeja ❌

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "Un Git hook (gancho de Git) es una acción automática que se ejecuta cuando pasa algo específico en tu flujo de trabajo.\n\nPor ejemplo, el hook pre-commit corre antes de crear un commit. Puedes configurarlo para que ejecute el linter y los tests: como una lista de verificación antes de enviar un paquete. Si algo falla, el commit no se crea hasta que corrijas el problema.\n\nComencemos 🚀 La idea es que los errores se detecten antes de que los cambios lleguen al historial del proyecto. Así evitas depender solo de acordarte de correr las pruebas cada vez.\n\nEn palabras cortas: un hook automatiza una tarea en un momento clave; pre-commit puede revisar tu código antes de guardar el commit.\n\n¿Construimos algo juntos?",
  "hashtags": [],
  "network": "linkedin"
}
```

</details>

- Tokens: input 12417 / output 276 (razonamiento 47) / total 12693
- Primer token visible: 1.0 s · total 3.6 s · costo $0.0003

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 1
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

##### Corrida 2

Listo, te dejé el borrador para LinkedIn con el pre-commit como ejemplo.

- ¿Trae lo que pedía (script|automatic, bloque|cancel|abort|detien|frena|impide|notedeja)?: falta bloque|cancel|abort|detien|frena|impide|notedeja ❌

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "Un Git hook (gancho de Git) es un script que se ejecuta automáticamente cuando ocurre una acción en tu repositorio.\n\nPiensa en el control de seguridad de un aeropuerto: antes de pasar, hay una revisión. Un hook hace algo parecido con tu código.\n\nComencemos 🚀\n\nPor ejemplo, un hook pre-commit (antes del commit) puede correr el linter y los tests antes de guardar un commit. Si algo falla, el hook puede detenerlo para que corrijas el problema primero.\n\nAsí detectas errores antes de que lleguen al historial del proyecto o a la siguiente etapa del flujo de trabajo.\n\nEn palabras cortas: un hook automatiza una revisión en un momento clave; pre-commit te ayuda a revisar el código antes de confirmar los cambios.",
  "hashtags": ["Git", "DesarrolloWeb", "Programación"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 12794 / output 656 (razonamiento 422) / total 13450
- Primer token visible: 3.6 s · total 7.1 s · costo $0.0005

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

##### Corrida 3

Listo: te dejé el borrador para LinkedIn sobre los Git hooks, con el pre-commit como ejemplo.

- ¿Trae lo que pedía (script|automatic, bloque|cancel|abort|detien|frena|impide|notedeja)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "## ¿Qué es un Git hook?\n\nUn Git hook (gancho de Git) es un script que se ejecuta automáticamente cuando ocurre una acción específica en Git. Piensa en él como una lista de revisión antes de cerrar la maleta: comprueba que no falte algo importante antes de seguir.\n\nComencemos 🚀\n\nUn ejemplo útil es el pre-commit hook (gancho previo al commit). Se ejecuta justo antes de crear un commit y puede correr el lint (análisis de estilo y posibles errores) y los tests (pruebas automatizadas).\n\nSi todo pasa, puedes hacer el commit. Si alguna revisión falla, Git lo detiene para que corrijas el problema primero.\n\nAsí puedes detectar errores cerca del momento en que los introduces, sin depender de que alguien más los encuentre después en una revisión.\n\nEn palabras cortas: un hook automatiza una revisión en un punto del flujo de Git; con pre-commit, puedes revisar lint y tests antes de guardar tus cambios en un commit.",
  "hashtags": [],
  "network": "linkedin"
}
```

</details>

- Tokens: input 12866 / output 762 (razonamiento 485) / total 13628
- Primer token visible: 5.2 s · total 7.7 s · costo $0.0006

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

## cicd-sin-tecnicismos

> Explícame qué es CI/CD sin tecnicismos, como si se lo contaras a alguien que no programa.

### openai:gpt-6-luna@high

#### Voz: Divulgador tech (el blog del founder)

##### Corrida 1

Comencemos 🚀

Imagina que mandas un paquete. Antes de enviarlo, un sistema revisa que la dirección esté bien, que no falte nada y que el paquete pueda seguir su camino.

CI/CD hace algo parecido con una página web:

- **CI (integración continua)** revisa automáticamente cada cambio para detectar problemas, como un paquete que pasa por varios puntos de control.
- **CD** prepara ese cambio para publicarlo. A veces queda listo para que alguien dé el visto bueno; otras, se publica automáticamente.

Así, cuando alguien modifica la web, el sistema la revisa y puede poner la nueva versión en línea sin tener que hacer todos esos pasos a mano.

**En palabras cortas:** CI revisa los cambios; CD los prepara o los publica.

- ¿Trae lo que pedía (integr|junt, publica|despliegue|deploy|entrega|lanz)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 6079 / output 752 (razonamiento 586) / total 6831
- Primer token visible: 9.2 s · total 9.5 s · costo $0.0004

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

##### Corrida 2

Imagina un centro de paquetería. Cada vez que llega un paquete, pasa por revisiones automáticas y, si todo está bien, sigue su camino hasta llegar a su destino.

CI/CD hace algo parecido con las actualizaciones de una app. CI reúne los cambios que hace el equipo y revisa que funcionen bien juntos. CD ayuda a dejar la actualización lista para las personas usuarias o, si así está configurado, publicarla automáticamente.

En palabras cortas: CI/CD es una ruta automática para revisar y entregar cambios de software con menos pasos manuales.

- ¿Trae lo que pedía (integr|junt, publica|despliegue|deploy|entrega|lanz)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 6079 / output 860 (razonamiento 737) / total 6939
- Primer token visible: 7.2 s · total 7.4 s · costo $0.0005

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 0, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

##### Corrida 3

Comencemos 🚀

Imagina una editorial donde varias personas hacen cambios a un libro. Cada vez que alguien entrega una parte, un sistema revisa que no falten páginas ni haya errores básicos. Si todo está bien, prepara el libro para publicarlo o lo manda directo a las librerías.

Eso se parece a **CI/CD**:

- **CI (integración continua)**: juntar los cambios al proyecto y revisarlos automáticamente con frecuencia.
- **CD (entrega o despliegue continuos)**: preparar la versión revisada para publicarla, o publicarla automáticamente.

Si una revisión encuentra un problema, el proceso se detiene y avisa antes de que llegue a la gente. Así, el equipo no tiene que hacer esas comprobaciones y pasos a mano cada vez.

**En palabras cortas:** CI/CD automatiza revisar los cambios y llevarlos a una versión lista —o ya publicada— con menos pasos manuales.

- ¿Trae lo que pedía (integr|junt, publica|despliegue|deploy|entrega|lanz)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 6079 / output 638 (razonamiento 441) / total 6717
- Primer token visible: 8.7 s · total 8.9 s · costo $0.0004

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

---

## Consumo de tokens por proveedor (5 prompts × 1 voces)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                   | Input  | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ------------------------ | ------ | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `openai:gpt-6-luna@high` | 164174 | 15620  | 10659        | 68%            | 7.2 s / 10.8 s                | $0.0007         |

## La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                   | Voz             | Turnos | Frases de más (turnos) | Apariciones por frase                                                                                           | Copias | Vivencias |
| ------------------------ | --------------- | ------ | ---------------------- | --------------------------------------------------------------------------------------------------------------- | ------ | --------- |
| `openai:gpt-6-luna@high` | divulgador-tech | 15     | 0 (0)                  | «En palabras cortas» 15, «Comencemos 🚀» 11, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 1 | 0      | 0         |

## Veredicto (juicio humano)

| Modelo                   | Registro cultural (1-5) | Tool calling | Notas |
| ------------------------ | ----------------------- | ------------ | ----- |
| `openai:gpt-6-luna@high` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
