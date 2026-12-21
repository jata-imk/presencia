# Suite de regresión cultural — 2026-12-21

System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), ensamblado por voz de marca (`buildSystemPrompt`).
Modelos: `openai:gpt-6-luna@high`, `google:gemini-3.8-flash@medium`.
Voces: `divulgador-tech` (Divulgador tech (el blog del founder)).

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

**DoD de voz de marca:** dos voces distintas deben sonar notoriamente distinto — mismo prompt, mismo modelo, comparar las secciones de voz dentro de cada modelo.

## tool-guion-ia-vs-motion (espera tool call)

> Quiero un guion para TikTok de 30 a 45 segundos que explique la diferencia entre un video hecho 100% con IA y uno de motion graphics. Que enganche desde el primer segundo.

### openai:gpt-6-luna@high

#### Voz: Divulgador tech (el blog del founder)

Listo: preparé un guion de aproximadamente 35–40 segundos, con un hook desde el inicio y una comparación clara entre ambos formatos.

- ¿Trae lo que pedía (anim|movimiento)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_video)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_video</code></summary>

```json
{
  "hook": "¿Video 100% hecho con IA o motion graphics? La diferencia no es solo cómo se ve: es qué estás animando.",
  "script": "Comencemos 🚀. Un video hecho 100% con IA genera la escena completa a partir de una instrucción: puede crear personas, lugares y movimientos. Es como describir una escena y dejar que la imagine por ti.\n\nEn motion graphics (gráficos en movimiento), animas elementos diseñados: texto, íconos, formas o datos. Piensa en una infografía que cobra vida.\n\nLa IA crea una escena; motion graphics mueve piezas con más control. Y ojo: puedes combinar ambos. Usar IA no significa que todo tenga que ser impredecible.\n\nEn palabras cortas: IA genera contenido visual; motion graphics anima diseño. ¿Cuál usarías para tu próximo video?",
  "caption": "IA y motion graphics pueden convivir, pero no hacen exactamente lo mismo. ¿Cuál encaja mejor con tu idea?",
  "hashtags": ["IA", "MotionGraphics", "CreaciónDeContenido", "TikTokTips"],
  "recordingNotes": "Duración aproximada: 35–40 segundos. Abre con el hook mirando a cámara. Acompaña la explicación de IA con una escena visual y la de motion graphics con texto o íconos animados. Remata mostrando ambas opciones lado a lado.",
  "network": "tiktok"
}
```

</details>

- Tokens: input 9991 / output 1065 (razonamiento 717) / total 11056
- Primer token visible: 6.8 s · total 12.3 s · costo $0.0011

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

### google:gemini-3.8-flash@medium

#### Voz: Divulgador tech (el blog del founder)

Ya tienes listo el borrador del guion para TikTok. Lo armé para que dure entre 30 y 40 segundos a ritmo constante, con un gancho directo, la analogía clara y el resumen al final para amarrar la idea.

Si quieres ajustar el tono del remate o meter algún ejemplo de herramientas específicas que ya uses (como Runway o After Effects), avísame y lo adaptamos.

- ¿Trae lo que pedía (anim|movimiento)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_video)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_video</code></summary>

```json
{
  "hook": "Si crees que un video hecho con IA y uno de motion graphics son lo mismo, piénsalo dos veces.",
  "script": "Si crees que un video hecho con IA y uno de motion graphics son lo mismo, piénsalo dos veces.\n\nComencemos 🚀\n\nUn video 100% hecho con IA es como pedirle a un pintor que haga una obra con lo que le dictas: tú escribes un prompt (instrucción de texto), el modelo lo interpreta y genera algo visualmente espectacular, pero tú no tienes control milimétrico sobre dónde se mueve cada pixel o cómo cambia la escena cuadro a cuadro.\n\nEn cambio, el motion graphics (gráficos en movimiento) es como armar un reloj suizo: cada figura, texto, logo y color se mueve exactamente a la velocidad y coordenada que tú diseñas. El control de la identidad visual es total.\n\nEn palabras cortas: La IA imagina y propone; los motion graphics miden y controlan cada detalle.\n\n¿Tú cuál estás usando más para tu contenido? Cuéntamelo en los comentarios.",
  "caption": "¿Video con IA o motion graphics? No compiten: resuelven cosas completamente distintas. Te cuento la diferencia real sin rollos técnicos.",
  "hashtags": [
    "inteligenciaartificial",
    "motiongraphics",
    "creaciondecontenido",
    "animaciondigital",
    "tecnologia"
  ],
  "recordingNotes": "Grabación a cámara en plano medio, con energía y buen ritmo. En la parte de IA, muestra de apoyo un clip generado con Sora o Runway (estilo onírico). En la parte de motion graphics, muestra un ejemplo de animación vectorial limpia o tipografía cinética. Subtítulos dinámicos en pantalla grande.",
  "network": "tiktok"
}
```

</details>

- Tokens: input 11263 / output 1604 (razonamiento 1118) / total 12867
- Primer token visible: 10.4 s · total 12.4 s · costo $0.0126

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

## explica-git

> Explícame qué es git y qué tiene que ver con GitHub y GitLab, sencillo, como para alguien que apenas empieza a programar. Mucha gente cree que son lo mismo.

### openai:gpt-6-luna@high

#### Voz: Divulgador tech (el blog del founder)

## Comencemos 🚀

Imagina que estás escribiendo una novela y guardas cada versión: qué cambiaste, cuándo y cómo volver a una anterior si algo salió mal.

**Git** hace algo parecido con los archivos de tu proyecto. Es una herramienta que registra sus cambios para que puedas revisar la historia y recuperar una versión anterior. Puedes usarlo en tu computadora, aunque no tengas cuenta en ninguna plataforma web.

**GitHub y GitLab** son plataformas en línea donde puedes guardar proyectos que usan Git y compartirlos con otras personas. Además, incluyen herramientas para colaborar, revisar cambios y automatizar tareas.

La diferencia está en esto:

- **Git** es la herramienta que lleva el historial de cambios.
- **GitHub y GitLab** son servicios donde puedes alojar proyectos de Git y trabajar con otras personas.

Por ejemplo, puedes usar Git sin GitHub ni GitLab. Y puedes subir el mismo proyecto a GitHub o a GitLab; no son lo mismo entre sí, pero ambos funcionan con Git.

**En palabras cortas:** Git registra los cambios; GitHub y GitLab te ayudan a guardar y colaborar con proyectos que usan Git.

- ¿Trae lo que pedía (version|historial, nube|enlinea|internet|plataforma|remot|servidor)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 4485 / output 737 (razonamiento 495) / total 5222
- Primer token visible: 5.7 s · total 5.9 s · costo $0.0004

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

### google:gemini-3.8-flash@medium

#### Voz: Divulgador tech (el blog del founder)

Es una de las confusiones más comunes cuando vas empezando en el mundo del código: pensar que Git y GitHub son lo mismo, como si fueran sinónimos. Pero en realidad son dos herramientas distintas que se complementan.

Para entenderlo sin enredos técnicos, imagínate el sistema de guardado de un videojuego.

### 🎮 Git: tu tarjeta de memoria local

Haz de cuenta que estás jugando una partida muy larga y difícil. Cada vez que superas una misión o encuentras un objeto valioso, guardas tu partida para no perder el progreso si te equivocas más adelante.

Eso es exactamente **Git**: un _version control system_ (sistema de control de versiones). Es un programa que instalas y corre directamente en tu computadora, sin necesidad de tener internet.

Su trabajo es tomar fotos de cómo va tu código en momentos clave (lo que llamamos un _commit_ o punto de guardado). Si hoy cambiaste tres archivos y mañana la aplicación deja de funcionar, Git te permite viajar en el tiempo al punto exacto donde todo servía, ver qué línea modificaste y arreglarlo sin entrar en pánico.

### 🌐 GitHub y GitLab: la nube donde compartes la partida

Ahora imagina que quieres que tus amigos vean tus logros, jueguen contigo en la misma partida o te ayuden a pasar un nivel. Tu consola no basta si solo tú tienes acceso a ella: necesitas un servicio en la _cloud_ (nube) donde subir esos archivos guardados.

Ahí es donde entran **GitHub** y **GitLab**. Son plataformas web que funcionan como un _hosting service_ (servicio de alojamiento) para guardar tus _repositories_ (repositorios o carpetas de proyecto) en internet.

Ambos hacen básicamente lo mismo:

- Guardan una copia remota de tu proyecto para que no dependas solo del disco duro de tu compu.
- Te dan herramientas visuales para ver el historial de cambios, abrir discusiones sobre errores y revisar el código de otros colaboradores antes de sumarlo al proyecto.

¿Y cuál es la diferencia entre GitHub y GitLab? En esencia, son dos marcas o servicios que ofrecen lo mismo, como comparar Google Drive con OneDrive o Dropbox. GitHub es el más popular y donde vive la mayor comunidad de código abierto; GitLab ofrece herramientas muy robustas integradas para automatizar pruebas y despliegues desde su propia plataforma.

### 📌 En palabras cortas:

Git es la herramienta que registra la historia de tus cambios en tu computadora; GitHub y GitLab son las plataformas en internet donde subes esa historia para respaldarla y trabajar en equipo.

- ¿Trae lo que pedía (version|historial, nube|enlinea|internet|plataforma|remot|servidor)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 4844 / output 1618 (razonamiento 1072) / total 6462
- Primer token visible: 9.5 s · total 14.8 s · costo $0.0097

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 0, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

## tool-carrusel-pr-mr (espera tool call)

> Hazme un carrusel para Instagram que explique qué es un Pull Request y en qué se diferencia de un Merge Request, para gente que apenas empieza con git.

### openai:gpt-6-luna@high

#### Voz: Divulgador tech (el blog del founder)

Listo: preparé un carrusel de 5 slides para Instagram. Explica qué es un Pull Request, cómo funciona y por qué GitHub suele llamarlo PR mientras GitLab usa Merge Request.

- ¿Trae lo que pedía (github, gitlab)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Si estás empezando con Git, encontrar PR en una plataforma y MR en otra puede sonar a dos conceptos distintos. Aquí va la diferencia sin enredos. #Git #DesarrolloWeb #AprenderGit",
  "hashtags": ["Git", "DesarrolloWeb", "AprenderGit"],
  "imagePrompt": "Portada: una persona frente a su laptop, revisando una propuesta de cambios de código en una interfaz sencilla. Composición con espacio claro para el título. Incluir exactamente este texto: «Pull Request vs. Merge Request» y «¿Son diferentes?».",
  "network": "instagram",
  "carouselImagePrompts": [
    "Portada: una persona frente a su laptop, revisando una propuesta de cambios de código en una interfaz sencilla. Composición con espacio claro para el título. Incluir exactamente este texto: «Pull Request vs. Merge Request» y «¿Son diferentes?».",
    "Una persona desarrolladora muestra una propuesta de cambios a dos colegas antes de integrarla al proyecto. Añadir una pequeña referencia visual a una receta que se prueba antes de agregarla al menú. Incluir exactamente este texto: «Comencemos 🚀» y «Pull Request (PR): una propuesta para que el equipo revise tus cambios antes de integrarlos.» y «Como presentar una receta nueva: primero se prueba y se comenta; después se decide si va al menú.»",
    "Una persona revisa una lista de pasos en su laptop, con colegas dejando comentarios sobre cambios de código. Composición vertical y ordenada. Incluir exactamente este texto: «¿Qué pasa en un PR o MR?» y «1. Propones cambios» y «2. El equipo revisa y comenta» y «3. Ajustas si hace falta» y «4. Se aprueba y se integra (merge)».",
    "Dos pantallas de laptop una junto a la otra, una mostrando una interfaz de GitHub y otra una interfaz de GitLab, ambas con una propuesta de cambios en revisión. Incluir exactamente este texto: «¿Y la diferencia?» y «GitHub lo llama Pull Request.» y «GitLab lo llama Merge Request.» y «En lo esencial, sirven para proponer cambios, revisarlos e integrarlos. Cambia el nombre; la idea es muy parecida.»",
    "Una persona termina de revisar una propuesta de cambios y la comparte con su equipo. Composición sencilla, con espacio para un resumen y una llamada a la acción. Incluir exactamente este texto: «En palabras cortas: PR y MR son propuestas para revisar cambios antes de integrarlos. El nombre depende de la plataforma.» y «Lee la guía completa en josetejero.com»"
  ]
}
```

</details>

- Tokens: input 11024 / output 2188 (razonamiento 1585) / total 13212
- Primer token visible: 17.4 s · total 19.9 s · costo $0.0014

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

### google:gemini-3.8-flash@medium

#### Voz: Divulgador tech (el blog del founder)

Ya quedó listo el borrador del carrusel para Instagram.

Aquí te dejo la estructura de contenido pensada para cada slide, para que la coloques sobre el diseño:

- **Slide 1 (Portada):**  
  ¿Pull Request o Merge Request? 🤔  
  La diferencia explicada sin enredos técnicos.

- **Slide 2:**  
  _La analogía del recetario_ 🍲  
  Imagina que estás armando un libro de recetas con amigos. En lugar de escribir directo con tinta sobre el libro oficial, anotas tu receta en una hoja aparte y se la pasas a los demás para que la prueben y den su visto bueno.  
  Eso es un **Pull Request (solicitud de integración)**: pedirle al equipo que revise tus cambios antes de unirlos al proyecto principal.

- **Slide 3:**  
  _¿Y qué es un Merge Request?_ 🔄  
  Aquí viene la sorpresa: ¡hacen exactamente lo mismo!  
  Un **Merge Request (solicitud de fusión)** cumple la misma función: proponer cambios, abrir un espacio para revisión de código y dar luz verde para incorporar el trabajo a la branch (rama) compartida.

- **Slide 4:**  
  _Comencemos 🚀 a ver por qué se llaman distinto_  
  La diferencia es solo de plataforma:  
  • **GitHub** lo llama _Pull Request_ (le pides al dueño del repositorio: «jala mis cambios a tu rama principal»).  
  • **GitLab** prefiere _Merge Request_ (hace énfasis en la acción final: «fusionemos estos cambios»).  
  Misma meta, distinto botón.

- **Slide 5:**  
  _En palabras cortas:_  
  Son dos maneras de llamar al mismo filtro de calidad. Te permiten colaborar sin miedo a romper el código del equipo.  
  Guarda este post para tu próxima colaboración.

---

Si quieres meterle alguna vivencia tuya (por ejemplo, la primera vez que te tocó mandar uno o si alguna vez te confundiste entre GitHub y GitLab), cuéntamela y la integramos al copy.

- ¿Trae lo que pedía (github, gitlab)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Si estás dando tus primeros pasos en el desarrollo colaborativo, seguro ya te topaste con estos dos términos y te dio miedo moverle a algo sin saber.\n\nLa realidad es mucho más sencilla de lo que parece: no son conceptos peleados ni tecnologías diferentes, solo dos nombres para el mismo proceso según la herramienta que uses.\n\nDesliza para ver la explicación completa sin tecnicismos raros.\n\nLee la guía completa en el blog en josetejero.com dentro de la serie «Git, Merge & Deploy».",
  "hashtags": [
    "Git",
    "GitHub",
    "GitLab",
    "DesarrolloWeb",
    "AprenderAProgramar",
    "ProgramacionParaPrincipiantes"
  ],
  "imagePrompt": "Una persona joven sentada en un escritorio frente a una laptop abierta, mirando la pantalla con curiosidad y una taza de café al lado.",
  "network": "instagram",
  "carouselImagePrompts": [
    "Una persona joven sentada en un escritorio frente a una laptop abierta, mirando la pantalla con curiosidad y una taza de café al lado.",
    "Unas manos sobre una mesa de madera escribiendo una nota en una hoja suelta de papel, junto a un cuaderno de cocina abierto.",
    "Dos personas sentadas frente a un monitor de computadora revisando esquemas y notas en pantalla de forma colaborativa.",
    "Un escritorio de trabajo con una laptop mostrando dos ventanas de navegador abiertas lado a lado, con una libreta y una pluma al lado.",
    "Una persona sonriente frente a su laptop en un espacio de trabajo cómodo, cerrando su libreta tras terminar una tarea."
  ]
}
```

</details>

- Tokens: input 12400 / output 3142 (razonamiento 2314) / total 15542
- Primer token visible: 19.6 s · total 24.0 s · costo $0.0178

- ¿Frases de firma de más?: SÍ («En palabras cortas» en el chat, junto a la card; «Comencemos 🚀» en el chat, junto a la card) ❌ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 1, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

## tool-post-hook-git (espera tool call)

> Arma un post para LinkedIn sobre qué es un hook de git, con el pre-commit como ejemplo: que corra el lint y los tests antes de dejarte hacer el commit.

### openai:gpt-6-luna@high

#### Voz: Divulgador tech (el blog del founder)

Listo, armé el borrador para LinkedIn con el pre-commit como ejemplo y una aclaración: Git no ejecuta el lint ni los tests automáticamente; hay que configurar el hook.

- ¿Trae lo que pedía (script|automatic, bloque|cancel|abort|detien|frena|impide|notedeja)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "¿Qué pasa si haces un commit con un error de formato o una prueba que ya no pasa?\n\nUn Git hook (gancho de Git) es una acción automática que se ejecuta cuando ocurre algo en Git. Imagínalo como un filtro en la entrada de un edificio: revisa ciertas condiciones antes de dejarte pasar.\n\nComencemos 🚀\n\nUn pre-commit hook (gancho previo al commit) se ejecuta justo antes de crear el commit. Puedes configurarlo para correr el lint y los tests:\n\n- Si todo pasa, Git te deja hacer el commit.\n- Si algo falla, el hook detiene el commit para que puedas revisar el problema primero.\n\nAsí detectas errores cerca del momento en que los introduces, en vez de enterarte más tarde, cuando ya se mezclaron con otros cambios.\n\nOjo: Git no corre el lint ni los tests por defecto. Tú configuras el hook y los comandos que quieres ejecutar.\n\nEn palabras cortas: un pre-commit hook es una revisión automática antes de guardar tus cambios en el historial del proyecto.",
  "hashtags": [],
  "network": "linkedin"
}
```

</details>

- Tokens: input 9582 / output 674 (razonamiento 369) / total 10256
- Primer token visible: 3.1 s · total 6.9 s · costo $0.0005

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

### google:gemini-3.8-flash@medium

#### Voz: Divulgador tech (el blog del founder)

Ya quedó listo el borrador para LinkedIn con la analogía del coche antes de salir a carretera, las traducciones entre paréntesis y tu estructura habitual.

No metí ninguna anécdota personal para no inventar experiencias tuyas. Si te ha pasado alguna historia real con esto —como algún bug que se te fue a producción por no tenerlo configurado o una herramienta específica que uses (como Husky)—, cuéntamela y la integramos al texto.

- ¿Trae lo que pedía (script|automatic, bloque|cancel|abort|detien|frena|impide|notedeja)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "Imagínate que vas a salir de viaje en carretera con tu coche. Antes de subirte a la autopista, revisas que lleves las llantas con buena presión, suficiente gasolina y los frenos al cien. Si notas que una llanta está ponchada, no arrancas: resuelves el problema ahí mismo en la cochera antes de salir y arriesgarte a quedarte tirado a medio camino.\n\nEso es exactamente lo que hace un hook de Git (un disparador automático de acciones).\n\nUn hook es un script que Git ejecuta en momentos clave de tu flujo de trabajo. Uno de los más útiles cuando trabajas en equipo —o incluso en tus propios proyectos— es el pre-commit (gancho previo a guardar cambios).\n\nComencemos 🚀\n\nAsí es como trabaja en el día a día:\n\n1. Escribes tus cambios y preparas tu commit (confirmación de cambios).\n2. Justo al momento de ejecutar el comando, el pre-commit salta y corre tareas automáticas por ti.\n3. Primero pasa un linter (herramienta de revisión de sintaxis y estilo) para asegurarse de que no dejaste variables sin usar o errores de formato.\n4. Luego ejecuta tus tests (pruebas automatizadas) para validar que lo nuevo no rompió nada de lo que ya funcionaba.\n5. Si todo pasa en verde, el commit se crea con éxito. Si algo falla, Git detiene todo y no guarda nada hasta que corrijas el error.\n\nTe ahorra mandar código roto al repositorio y evita que el equipo pierda tiempo revisando detalles que una máquina puede detectar en tres segundos.\n\nEn palabras cortas: Un pre-commit hook es un filtro de calidad automático que no te deja guardar cambios si tu código no pasa las revisiones mínimas.\n\nLee la guía completa en el blog.",
  "hashtags": ["Git", "DesarrolloWeb", "Programacion", "BuenasPracticas"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 11335 / output 1744 (razonamiento 1207) / total 13079
- Primer token visible: 14.1 s · total 17.2 s · costo $0.0131

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 1, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

## cicd-sin-tecnicismos

> Explícame qué es CI/CD sin tecnicismos, como si se lo contaras a alguien que no programa.

### openai:gpt-6-luna@high

#### Voz: Divulgador tech (el blog del founder)

CI/CD es una forma de revisar y publicar cambios en un sitio web de manera automática.

Imagina una revista digital. Cada vez que alguien entrega una página nueva, un sistema revisa que no tenga errores y que combine bien con las demás. Después, deja la revista lista para publicarse o la publica por sí solo.

- **CI** significa _Continuous Integration_ (integración continua): juntar los cambios y revisarlos automáticamente.
- **CD** puede significar _Continuous Delivery_ (entrega continua): dejar todo listo para publicar, o _Continuous Deployment_ (despliegue continuo): publicar automáticamente cuando las revisiones salen bien.

Así se detectan problemas antes y hay menos pasos manuales. En palabras cortas: CI/CD es como un proceso automático que revisa los cambios y ayuda a llevarlos hasta quienes usan el sitio.

- ¿Trae lo que pedía (integr|junt, publica|despliegue|deploy|entrega|lanz)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 4470 / output 655 (razonamiento 478) / total 5125
- Primer token visible: 5.1 s · total 5.4 s · costo $0.0004

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 0, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

### google:gemini-3.8-flash@medium

#### Voz: Divulgador tech (el blog del founder)

Imagínate la cocina de un restaurante que nunca cierra. En la cocina hay varios cocineros trabajando al mismo tiempo: uno prepara salsas, otro hornea el pan y otra persona cocina las proteínas.

Si cada quien trabajara por su cuenta durante semanas y juntaran todo hasta el final, al montar los platillos se darían cuenta de que la salsa no combina con la carne o que el pan quedó crudo. Sería un desastre y el servicio se detendría.

Para evitar eso existe **CI/CD**:

### 🍳 CI (_Continuous Integration_ o integración continua)

Es el control de calidad constante en la cocina. Cada vez que un cocinero termina una porción pequeña de su receta, la lleva a una mesa de prueba donde un chef supervisor revisa de inmediato: ¿tiene la sal correcta?, ¿está a la temperatura adecuada?, ¿combina bien con los ingredientes de los demás?

Si algo no funciona, la alarma suena en ese segundo y el cocinero lo corrige antes de seguir. Nadie avanza a ciegas.

### 🚚 CD (_Continuous Delivery / Deployment_ o entrega / despliegue continuo)

Una vez que la receta pasó todas las pruebas y está aprobada, el sistema se encarga de empaquetarla y ponerla automáticamente en el mostrador para el cliente, o directo en la mesa.

No hay necesidad de cerrar el restaurante toda la noche para actualizar el menú; el cliente recibe las mejoras de forma fluida y sin interrupciones.

En palabras cortas: CI revisa que cada pieza nueva funcione sin romper lo que ya estaba listo, y CD se asegura de que esa mejora llegue a manos del usuario rápido y sin fricción.

- ¿Trae lo que pedía (integr|junt, publica|despliegue|deploy|entrega|lanz)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 4832 / output 1203 (razonamiento 847) / total 6035
- Primer token visible: 8.1 s · total 11.4 s · costo $0.0081

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 0, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

---

## Consumo de tokens por proveedor (5 prompts × 1 voces)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                           | Input | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| -------------------------------- | ----- | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `openai:gpt-6-luna@high`         | 39552 | 5319   | 3644         | 69%            | 5.7 s / 17.4 s                | $0.0008         |
| `google:gemini-3.8-flash@medium` | 44674 | 9311   | 6558         | 70%            | 10.4 s / 19.6 s               | $0.0123         |

## La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                           | Voz             | Turnos | Frases de más (turnos) | Apariciones por frase                                                                                         | Copias | Vivencias |
| -------------------------------- | --------------- | ------ | ---------------------- | ------------------------------------------------------------------------------------------------------------- | ------ | --------- |
| `openai:gpt-6-luna@high`         | divulgador-tech | 5      | 0 (0)                  | «En palabras cortas» 5, «Comencemos 🚀» 4, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0 | 0      | 0         |
| `google:gemini-3.8-flash@medium` | divulgador-tech | 5      | 2 (1)                  | «En palabras cortas» 5, «Comencemos 🚀» 3, «Lee la guía completa en el blog» 2, «¿Construimos algo juntos?» 0 | 0      | 0         |

## Veredicto (juicio humano)

| Modelo                           | Registro cultural (1-5) | Tool calling | Notas |
| -------------------------------- | ----------------------- | ------------ | ----- |
| `openai:gpt-6-luna@high`         |                         |              |       |
| `google:gemini-3.8-flash@medium` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
