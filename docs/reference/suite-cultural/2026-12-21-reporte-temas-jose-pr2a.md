# Suite de regresión cultural — 2026-12-21

System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `openai:gpt-6-luna@high`, `google:gemini-3.8-flash@medium`, `anthropic:claude-sonnet-5-5`.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

## tool-guion-ia-vs-motion (espera tool call)

> Quiero un guion para TikTok de 30 a 45 segundos que explique la diferencia entre un video hecho 100% con IA y uno de motion graphics. Que enganche desde el primer segundo.

### openai:gpt-6-luna@high

Listo: preparé el guion para TikTok con un gancho desde el primer segundo y una duración estimada de 35–40 segundos.

- ¿Trae lo que pedía (anim|movimiento)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_video)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_video</code></summary>

```json
{
  "hook": "¿Video con IA y motion graphics? No son lo mismo.",
  "script": "¿Video con IA y motion graphics? No son lo mismo. En un video hecho 100% con IA, la inteligencia artificial genera las imágenes en movimiento a partir de instrucciones: puede crear personas, escenarios o escenas completas. En motion graphics, alguien diseña y anima elementos gráficos, como texto, formas, íconos y diagramas, para comunicar una idea. La diferencia clave está en cómo se construye cada video: generación de escenas con IA, frente a diseño y animación gráfica. Y ojo: puedes combinar ambos. Por ejemplo, usar imágenes generadas con IA y añadirles títulos animados. ¿Cuál conviene? Depende de lo que quieras contar.",
  "caption": "IA generativa y motion graphics pueden verse muy distintos, y también pueden trabajar juntos. ¿Cuál usarías para tu próximo video?",
  "hashtags": ["VideoConIA", "MotionGraphics", "CreaciónDeContenido", "TikTokMéxico"],
  "recordingNotes": "Duración estimada: 35–40 segundos. Abre con el hook mirando a cámara; marca el contraste con un gesto al decir “generación de escenas” y “diseño y animación gráfica”. Puedes apoyar cada definición con un ejemplo visual sencillo.",
  "network": "tiktok"
}
```

</details>

- Tokens: input 7074 / output 459 (razonamiento 136) / total 7533
- Primer token visible: 2.3 s · total 7.1 s · costo $0.0006

- ¿Vivencia en primera persona?: no ✅

### google:gemini-3.8-flash@medium

Ya tienes listo el borrador para TikTok.

El guion está medido para durar entre 35 y 40 segundos a un ritmo conversacional dinámico. Plantea el contraste directo entre el impacto visual orgánico/surrealista de la IA y la precisión técnica/de marca que da el motion graphics.

¿Quieres que le demos un giro enfocado a clientes (por ejemplo, «cuál contratar según tu presupuesto o proyecto») o te late tal cual está?

- ¿Trae lo que pedía (anim|movimiento)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_video)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_video</code></summary>

```json
{
  "hook": "¿La inteligencia artificial va a reemplazar al motion graphics? La respuesta corta es no, y aquí te explico por qué.",
  "script": "[0:00 - 0:04] Gancho:\n\"¿La inteligencia artificial va a reemplazar al motion graphics? La respuesta corta es no, y aquí te explico por qué.\"\n\n[0:05 - 0:15] Video con IA:\n\"Un video 100% hecho con IA es genial para escenas cinematográficas, mundos surrealistas y conceptos visuales rápidos. Pero tiene un talón de Aquiles: el control milimétrico. Si necesitas que un logo, un botón o un personaje se vea exactamente igual en cada frame, la IA todavía sufre.\"\n\n[0:16 - 0:28] Motion Graphics:\n\"Ahí es donde entra el motion graphics. Aquí el control es absoluto: paletas de color exactas de tu marca, tipografía legible, gráficos limpios y una narrativa precisa pensada para explicar datos, software o productos.\"\n\n[0:29 - 0:40] Conclusión y llamado a la acción:\n\"En resumen: la IA crea atmósfera y estilo visual; el motion graphics comunica estructura y mensaje de marca. No compiten, se complementan. ¿Tú cuál prefieres para tu contenido? Te leo en los comentarios.\"",
  "caption": "¿Video con IA o Motion Graphics? No compiten, resuelven problemas distintos. Te cuento cuándo usar cada uno 👇",
  "hashtags": [
    "motiongraphics",
    "animaciondigital",
    "iavideo",
    "creaciondecontenido",
    "videomarketing"
  ],
  "recordingNotes": "Graba a cámara con cortes rápidos (jump cuts). Si puedes, pon en pantalla dividida o como inserción de fondo un ejemplo de video generado por IA (con su textura característica) y luego una animación limpia de motion graphics con tipografía y vectores para que el contraste visual sea inmediato.",
  "network": "tiktok"
}
```

</details>

- Tokens: input 8241 / output 997 (razonamiento 453) / total 9238
- Primer token visible: 8.7 s · total 11.1 s · costo $0.0088

- ¿Vivencia en primera persona?: no ✅

### anthropic:claude-sonnet-5-5

Listo, ya tienes el borrador del guion para TikTok. Dura unos 40 segundos.

- **Gancho (0-3 s):** abre con un problema que muchos reconocen, el logo chueco o el texto con errores en un video de IA. Así la gente se queda desde el primer segundo.
- **Desarrollo (3-35 s):** primero explica la IA, que genera las imágenes a partir de una instrucción. Luego el motion graphics, que es diseño que tú controlas. Cierra con cuándo conviene cada uno.
- **Cierre:** propone combinarlos y pide guardar el video y seguirte.

En las notas de grabación te dejé ideas de B-roll, pantalla dividida y ritmo de cortes.

Si quieres, puedo contarte una experiencia tuya con ambos formatos, por ejemplo un video que te salió mal con IA. Si me la cuentas, la meto en el guion para que suene más personal. También puedo hacerte una versión más corta de 30 segundos.

- ¿Trae lo que pedía (anim|movimiento)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_video)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_video</code></summary>

```json
{
  "hook": "¿Tu video con IA te sale con el logo chueco y el texto con errores? No es tu culpa: estás usando la herramienta equivocada.",
  "script": "[0-3 s | GANCHO, a cámara] \"¿Tu video con IA te sale con el logo chueco y el texto con errores? No es tu culpa: estás usando la herramienta equivocada.\"\n\n[3-12 s | VIDEO 100% IA] \"Un video hecho con IA se genera a partir de una instrucción escrita. Tú describes la escena y el modelo inventa cada imagen. Es rapidísimo y sirve para escenas realistas o cosas que no podrías grabar. Pero no controlas cada detalle: puede cambiar un rostro, deformar una mano o escribir mal una palabra.\"\n\n[12-24 s | MOTION GRAPHICS] \"El motion graphics es otra cosa: es diseño en movimiento. Tú armas cada elemento, como texto, íconos, logos y gráficas, y decides cómo se mueve y cuándo. Tarda más, pero todo queda exacto, con tus colores, tu tipografía y tu logo perfecto. Y si luego quieres cambiar algo, lo editas y listo.\"\n\n[24-35 s | CUÁNDO USAR CADA UNO] \"¿Cuándo uso cada uno? IA, cuando necesito imágenes o escenas creativas rápido. Motion graphics, cuando necesito precisión: explicar un proceso, mostrar datos, o cuidar la imagen de marca.\"\n\n[35-40 s | CIERRE] \"Y lo mejor es combinarlos: escenas con IA y tu marca encima en motion graphics. Guarda este video y sígueme para más.\"",
  "caption": "IA o motion graphics: ¿cuál te conviene para tu video? 🎬 Guárdalo para elegir bien la próxima vez. ¿Tú cuál usas más?",
  "hashtags": [
    "motiongraphics",
    "inteligenciaartificial",
    "videoconIA",
    "creadoresdecontenido",
    "edicióndevideo",
    "marketingdigital"
  ],
  "recordingNotes": "Graba el gancho a cámara, cerca y con energía, sin saludo ni presentación: arranca directo con la pregunta. Para el segundo 3 al 12 usa B-roll o clips de IA (escena realista o surrealista) y, si puedes, muestra un detalle fallido como una mano o un texto deformado. Del 12 al 24 muestra una animación de motion graphics con tu logo, texto y gráficas bien definidos. Puedes poner una pantalla dividida (IA a la izquierda, motion graphics a la derecha) mientras explicas la diferencia. Agrega subtítulos grandes y cambia de plano cada 2 o 3 segundos para sostener el ritmo. En el cierre vuelve a cámara. Duración estimada: 38-42 segundos a ritmo ágil.",
  "network": "tiktok"
}
```

</details>

- Tokens: input 14300 / output 1843 (razonamiento 362) / total 16143
- Primer token visible: 4.9 s · total 17.8 s · costo $0.0470

- ¿Vivencia en primera persona?: no ✅

## explica-git

> Explícame qué es git y qué tiene que ver con GitHub y GitLab, sencillo, como para alguien que apenas empieza a programar. Mucha gente cree que son lo mismo.

### openai:gpt-6-luna@high

Piensa en un proyecto como una carpeta con tu código y sus cambios:

- **Git** es la herramienta que registra esos cambios. Te permite guardar versiones, volver a una anterior y trabajar en ramas sin perder lo que ya tenías. Puedes usarlo en tu computadora.
- **GitHub** y **GitLab** son plataformas en internet donde puedes guardar y compartir proyectos que usan Git. También ofrecen herramientas para colaborar, revisar cambios y automatizar tareas.

Una comparación sencilla: **Git es como el sistema para llevar el historial de una libreta; GitHub y GitLab son como espacios en línea para guardar esa libreta y trabajar en ella con otras personas.**

Así que no son lo mismo: **Git es la herramienta; GitHub y GitLab son servicios que la usan.** Puedes usar Git sin subir nada a internet, y hay otras plataformas además de GitHub y GitLab.

- ¿Trae lo que pedía (version|historial, nube|enlinea|internet|plataforma|remot|servidor)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 3327 / output 260 (razonamiento 73) / total 3587
- Primer token visible: 3.2 s · total 3.5 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

### google:gemini-3.8-flash@medium

Es la confusión más común cuando uno empieza, así que vamos a separarlos con una analogía muy cotidiana.

---

### La analogía rápida: la cámara y la nube

- **Git** es la **cámara de fotos**: la herramienta con la que tomas las capturas, guardas el momento y revisas tu carrete en tu teléfono, sin necesidad de tener internet.
- **GitHub y GitLab** son como **Google Fotos, Instagram o Dropbox**: plataformas en la nube donde subes esas fotos para no perderlas si se te rompe la computadora y para compartirlas o trabajar con otros.

---

### 1. ¿Qué es Git? (La herramienta)

**Git es un sistema de control de versiones.** En palabras simples: es una máquina del tiempo para tu código que vive instalada directamente en tu computadora.

Cuando programas sin Git, seguro terminas con carpetas como:

- `proyecto_final`
- `proyecto_final_ahora_si`
- `proyecto_final_este_es_el_bueno_v2`

Git soluciona eso. Con Git:

- Guardas **puntos de control** (llamados _commits_) cada vez que algo funciona.
- Si rompes algo mañana, puedes regresar al punto exacto de ayer con un comando.
- Puedes crear **ramas** (_branches_): una copia paralela de tu proyecto para probar una función loca sin arruinar el código principal.
- **Funciona 100% sin internet.** Git no necesita servidores ni cuentas; vive en tu terminal.

---

### 2. ¿Qué son GitHub y GitLab? (Los servicios en la nube)

Git por sí solo solo vive en tu computadora. Si se te cae un café en la laptop, pierdes tu proyecto. Además, si quieres trabajar con alguien más, tendrías que mandarle archivos por correo o por USB, lo cual sería caótico.

Aquí entran **GitHub** y **GitLab**:

- Son **páginas web / plataformas en la nube** diseñadas para hospedar proyectos que usan Git.
- Te permiten subir tu historial de Git a internet (un respaldo seguro).
- Añaden herramientas para trabajar en equipo: ver qué cambió tu compañero línea por línea, discutir correcciones, gestionar tareas y aprobar cambios antes de juntarlos con el proyecto final.

---

### ¿Cuál es la diferencia entre GitHub y GitLab?

Ambos hacen básicamente lo mismo en el fondo (alojar repositorios de Git), pero tienen personalidades distintas:

- **GitHub:** Es el estándar de la industria y la red social de los programadores. La gran mayoría de proyectos de código abierto (_open source_) viven ahí. Si buscas empleo o quieres mostrar tu portafolio, GitHub es donde casi todo el mundo mira primero. Pertenece a Microsoft.
- **GitLab:** Está muy enfocado en empresas y desarrollo continuo (lo que en programación llaman _CI/CD_, para probar y desplegar código automáticamente). Una gran ventaja que tiene es que las empresas pueden instalar GitLab en sus propios servidores privados si no quieren tener su código en la nube de un tercero.

---

### En resumen

| Concepto            | ¿Qué es?                                               | ¿Dónde vive?      | ¿Requiere internet? |
| :------------------ | :----------------------------------------------------- | :---------------- | :------------------ |
| **Git**             | El software que registra los cambios de tu código      | En tu computadora | No                  |
| **GitHub / GitLab** | Sitios web para respaldar y colaborar proyectos de Git | En la nube        | Sí                  |

La fórmula fácil: **Git es la tecnología; GitHub y GitLab son las plataformas que la usan.**

- ¿Trae lo que pedía (version|historial, nube|enlinea|internet|plataforma|remot|servidor)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 3641 / output 1372 (razonamiento 600) / total 5013
- Primer token visible: 6.5 s · total 13.1 s · costo $0.0079

- ¿Vivencia en primera persona?: no ✅

### anthropic:claude-sonnet-5-5

Git, GitHub y GitLab suenan parecido, pero no son lo mismo.

## Git: la herramienta

**Git** es un programa que instalas en tu computadora. Sirve para llevar el **historial de cambios** de tu código.

Piensa en cuando escribes un documento y terminas con archivos como `tesis_final.docx`, `tesis_final_v2.docx` y `tesis_final_ahora_si.docx`. Git evita ese desorden. Guardas "fotos" de tu proyecto en distintos momentos, que se llaman _commits_. Así puedes:

- Volver a una versión anterior si algo se rompe.
- Ver qué cambió, cuándo y quién lo cambió.
- Probar ideas en _ramas_ (copias paralelas) sin arriesgar lo que ya funciona.

Git funciona **en tu computadora**, incluso sin internet.

## GitHub y GitLab: los sitios web

**GitHub** y **GitLab** son plataformas en internet donde subes tus proyectos de Git. Son como una nube para tu código, con extras:

- Respaldo de tu código fuera de tu computadora.
- Trabajo en equipo: varias personas colaboran en el mismo proyecto.
- Revisión de código, seguimiento de errores y automatizaciones.
- Un lugar para mostrar tu portafolio.

Los dos usan Git por debajo. Por eso se parecen, y por eso la gente los confunde.

## Una analogía

| Concepto            | Analogía                                           |
| ------------------- | -------------------------------------------------- |
| **Git**             | El motor de un coche                               |
| **GitHub / GitLab** | Dos marcas de gasolineras donde cargas y compartes |

Git es la tecnología. GitHub y GitLab son servicios que la aprovechan. Existen otros parecidos, como Bitbucket.

## Cómo se ve en la práctica

```bash
git init                 # empiezas a rastrear tu proyecto
git add .                # eliges qué cambios guardar
git commit -m "Primer avance"   # guardas la "foto"
git push                 # la subes a GitHub o GitLab
```

## En resumen

- **Git** = el sistema que guarda el historial de tu código (local).
- **GitHub y GitLab** = sitios donde alojas ese código para respaldarlo y colaborar.
- Puedes usar Git sin GitHub, pero no puedes usar un repositorio de GitHub sin Git.

Si quieres, el siguiente paso puede ser instalar Git y hacer tu primer commit. Y si lo quieres para una publicación, como un carrusel de Instagram o un hilo en X, dime y lo armo.

- ¿Trae lo que pedía (version|historial, nube|enlinea|internet|plataforma|remot|servidor)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 6381 / output 911 (razonamiento 0) / total 7292
- Primer token visible: 1.4 s · total 8.6 s · costo $0.0219

- ¿Vivencia en primera persona?: no ✅

## tool-carrusel-pr-mr (espera tool call)

> Hazme un carrusel para Instagram que explique qué es un Pull Request y en qué se diferencia de un Merge Request, para gente que apenas empieza con git.

### openai:gpt-6-luna@high

Listo: preparé un carrusel para Instagram con una explicación sencilla de qué es un Pull Request y cómo se diferencia de un Merge Request.

- ¿Trae lo que pedía (github, gitlab)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Pull Request o Merge Request? En la práctica, ambos sirven para proponer cambios de una rama a otra y revisarlos antes de integrarlos. La diferencia principal suele ser el nombre que usa cada plataforma: GitHub dice Pull Request; GitLab, Merge Request.\n\nOjo: abrir uno no significa que los cambios ya se hayan integrado. El equipo puede revisarlos, pedir ajustes y aprobarlos antes del merge.\n\nGuárdalo para tu próxima colaboración con Git 👩‍💻",
  "hashtags": ["Git", "DesarrolloDeSoftware", "ProgramaciónParaPrincipiantes", "GitHub", "GitLab"],
  "network": "instagram",
  "carouselImagePrompts": [
    "Portada con una persona principiante frente a una laptop y dos ramas de código que convergen en una sola, junto a los textos exactos: \"Pull Request vs. Merge Request\" y \"¿Qué cambia?\".",
    "Diagrama sencillo de dos ramas de código, una llamada \"feature\" con cambios que se propone integrar a otra llamada \"main\", junto al texto exacto: \"Un PR o MR propone integrar cambios de una rama a otra.\"",
    "Una persona revisando una propuesta de cambios en una laptop, con globos de comentarios y una lista de verificación, junto al texto exacto: \"Antes del merge: revisión, comentarios y ajustes. Abrir un PR/MR no integra los cambios automáticamente.\"",
    "Dos ventanas de plataforma representadas de forma genérica, una etiquetada GitHub y otra GitLab, con los nombres de sus botones destacados y el texto exacto: \"GitHub: Pull Request (PR)\\nGitLab: Merge Request (MR)\".",
    "Resumen visual con dos tarjetas equivalentes conectadas a un mismo destino llamado \"Integrar cambios\", junto al texto exacto: \"En esencia, hacen lo mismo: proponer y revisar cambios antes de integrarlos. Lo que cambia suele ser el nombre.\""
  ]
}
```

</details>

- Tokens: input 7296 / output 659 (razonamiento 212) / total 7955
- Primer token visible: 2.8 s · total 7.4 s · costo $0.0005

- ¿Vivencia en primera persona?: no ✅

### google:gemini-3.8-flash@medium

Ya preparé el borrador del carrusel para Instagram con la explicación clara, accesible y sin tecnicismos excesivos para quienes apenas empiezan con Git.

Incluye la portada y 4 diapositivas más que desglosan:

1. **Portada**: Captura la atención con la duda típica entre PR y MR.
2. **Pull Request (PR)**: El concepto en GitHub y por qué se llama así ("jala mis cambios").
3. **Merge Request (MR)**: El concepto en GitLab y su lógica ("fusiona mis cambios").
4. **La equivalencia**: Dejar claro que en el fondo hacen lo mismo.
5. **El valor real**: Para qué sirven en el flujo de trabajo en equipo (revisión de código y evitar errores).

Échale un ojo al borrador; si quieres que agreguemos alguna anécdota personal tuya de tu primer PR/MR o ajustar el tono, avísame y lo afinamos.

- ¿Trae lo que pedía (github, gitlab)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Alguna vez escuchaste a alguien hablar de PR y a otro de MR y pensaste que eran dos herramientas totalmente distintas? 😅\n\nSi estás empezando en el mundo del desarrollo y Git, es completamente normal confundirte con estos dos términos.\n\nAquí te lo resumo fácil:\n👉 Pull Request (PR): Es el término que popularizó GitHub. La lógica del nombre viene de: «Hice cambios en mi rama, por favor jala (pull) mi código e intégralo».\n👉 Merge Request (MR): Es el término estándar en plataformas como GitLab. La lógica es: «Aquí está mi código, solicito fusionarlo (merge) con la rama principal».\n\n💡 ¿La gran diferencia real?\nEn la práctica hacen exactamente lo mismo: son una solicitud para que tu equipo revise tu código, deje comentarios, discuta mejoras y, si todo está en orden, apruebe fusionarlo con el proyecto principal. Cambia el nombre según la plataforma que uses en tu trabajo o proyecto.\n\n¿En tu equipo o escuela usan GitHub, GitLab u otra plataforma? Cuéntame en los comentarios. 👇",
  "hashtags": [
    "Git",
    "GitHub",
    "GitLab",
    "AprenderAProgramar",
    "ProgramacionParaPrincipiantes",
    "DesarrolloWeb",
    "JuniorDeveloper"
  ],
  "imagePrompt": "Portada: una persona joven sentada frente a su laptop en un escritorio de trabajo ordenado, mirando la pantalla con expresión de curiosidad mientras toma una taza de café; sobre la mesa hay una libreta con apuntes de código y unos audífonos.",
  "network": "instagram",
  "carouselImagePrompts": [
    "Portada: una persona joven sentada frente a su laptop en un escritorio de trabajo ordenado, mirando la pantalla con expresión de curiosidad mientras toma una taza de café; sobre la mesa hay una libreta con apuntes de código y unos audífonos.",
    "Plano medio de la pantalla de una computadora que muestra una interfaz gráfica de GitHub abierta en la sección de revisión de código, con bloques de texto resaltando cambios en verde y rojo y un botón verde destacado.",
    "Plano medio de la pantalla de una computadora que muestra la interfaz de GitLab con un panel de Merge Request, visualizando comentarios de revisión de código y una lista de comprobación de tareas aprobadas.",
    "Composición dividida en dos mitades simétricas: a la izquierda el logo esquemático de GitHub y a la derecha el de GitLab, unidos en el centro por un signo de igual grande y claro.",
    "Una persona joven sonriendo aliviada mientras choca los puños con un compañero de equipo en una oficina luminosa, con sus laptops abiertas mostrando una confirmación de fusión exitosa de código."
  ]
}
```

</details>

- Tokens: input 8416 / output 1308 (razonamiento 501) / total 9724
- Primer token visible: 12.0 s · total 19.6 s · costo $0.0101

- ¿Vivencia en primera persona?: no ✅

### anthropic:claude-sonnet-5-5

Ya tienes el borrador del carrusel para Instagram. Son 5 slides:

1. **Portada:** la duda "¿Pull Request o Merge Request?".
2. **Ramas:** la rama principal y una rama de trabajo.
3. **Pull Request:** proponer tus cambios en vez de subirlos directo.
4. **Revisión:** tu equipo comenta, pide ajustes y aprueba.
5. **La diferencia:** es lo mismo con otro nombre. En GitHub y Bitbucket se llama Pull Request y en GitLab se llama Merge Request.

El caption explica todo y cierra con un tip para principiantes (hacer PRs chicos y bien descritos) y una invitación a guardar y compartir.

Por ahora las imágenes no llevan texto, porque no me pediste letras dentro. Si quieres que cada slide traiga su título o una frase corta, dímelo y lo agrego a los prompts.

- ¿Trae lo que pedía (github, gitlab)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Pull Request o Merge Request? Spoiler: es lo mismo con otro nombre 👀\n\nSi apenas empiezas con git, esto te va a ahorrar confusión:\n\n🔀 Un Pull Request (PR) es una solicitud para que tus cambios se integren a otra rama del proyecto, normalmente la principal. No subes los cambios directo: primero los propones y tu equipo los revisa.\n\n✅ En el PR otras personas pueden comentar tu código, pedirte ajustes y aprobarlo. Muchas veces también corren pruebas automáticas antes de aceptar nada.\n\n🦊 ¿Y el Merge Request (MR)? Es exactamente la misma idea, pero así se llama en GitLab. En GitHub y Bitbucket se llama Pull Request.\n\n📌 La diferencia real:\n• GitHub → Pull Request\n• GitLab → Merge Request\n• El flujo es el mismo: ramas, revisión y merge.\n\n💡 Tip para empezar: haz PRs chiquitos y con una descripción clara de qué cambiaste y por qué. Se revisan más rápido.\n\nGuarda este post para cuando te toque tu primer PR y compártelo con alguien que apenas está aprendiendo git 🙌",
  "hashtags": [
    "git",
    "github",
    "gitlab",
    "pullrequest",
    "mergerequest",
    "programacion",
    "desarrolladores",
    "aprendeaprogramar",
    "devmexico",
    "tecnologia"
  ],
  "imagePrompt": "Portada: una persona desarrolladora frente a su laptop, con un diagrama de ramas de git que sale de la pantalla y dos signos de interrogación flotando sobre dos etiquetas vacías, una a cada lado, sugiriendo la duda entre dos nombres. Composición centrada, con espacio libre arriba para un título.",
  "network": "instagram",
  "carouselImagePrompts": [
    "Portada: una persona desarrolladora frente a su laptop, con un diagrama de ramas de git que sale de la pantalla y dos signos de interrogación flotando sobre dos etiquetas vacías, una a cada lado, sugiriendo la duda entre dos nombres. Composición centrada, con espacio libre arriba para un título.",
    "Un árbol estilizado con un tronco principal grueso y una rama que se desprende hacia un lado con unas hojas nuevas; en la rama hay un pequeño nodo luminoso que representa un cambio. Vista frontal, simple y clara, que represente la rama principal y una rama de trabajo.",
    "Una mano que entrega una carpeta con cambios a otra persona que está del otro lado de un escritorio, con la rama de trabajo dibujada como un camino que apunta hacia la rama principal. Representa proponer cambios para que se integren, en lugar de subirlos directo.",
    "Dos personas revisando juntas el código en una pantalla grande: una señala una línea con un comentario, otra tiene una palomita de aprobación flotando a un lado. Composición de escena de equipo colaborando, con una pantalla central como foco.",
    "Dos puertas idénticas lado a lado en un pasillo, cada una con un letrero de color distinto y vacío, que llevan al mismo cuarto luminoso al fondo. Representa dos nombres distintos para lo mismo: una puerta para GitHub y otra para GitLab, con el mismo destino."
  ]
}
```

</details>

- Tokens: input 14490 / output 1962 (razonamiento 375) / total 16452
- Primer token visible: 5.7 s · total 18.3 s · costo $0.0486

- ¿Vivencia en primera persona?: no ✅

## tool-post-hook-git (espera tool call)

> Arma un post para LinkedIn sobre qué es un hook de git, con el pre-commit como ejemplo: que corra el lint y los tests antes de dejarte hacer el commit.

### openai:gpt-6-luna@high

Te dejo el borrador para LinkedIn:

Un hook de Git es un script que se ejecuta automáticamente cuando ocurre una acción específica en el repositorio.

Por ejemplo, un hook `pre-commit` corre antes de que Git cree un commit. Puedes configurarlo para ejecutar el lint y los tests y, si alguno falla, detener el commit hasta que corrijas el problema.

Así, una revisión básica sucede justo antes de guardar el cambio en el historial. No reemplaza el CI, pero ayuda a detectar errores temprano y mantener commits más confiables.

#Git #DesarrolloDeSoftware #Programación

- ¿Trae lo que pedía (script|automatic, bloque|cancel|abort|detien|frena|impide|notedeja)?: falta bloque|cancel|abort|detien|frena|impide|notedeja ❌

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "Un hook de Git es un script que se ejecuta automáticamente cuando ocurre una acción específica en el repositorio.\n\nPor ejemplo, un hook `pre-commit` corre antes de que Git cree un commit. Puedes configurarlo para ejecutar el lint y los tests y, si alguno falla, detener el commit hasta que corrijas el problema.\n\nAsí, una revisión básica sucede justo antes de guardar el cambio en el historial: no reemplaza el CI, pero ayuda a detectar errores temprano y mantener commits más confiables.",
  "hashtags": ["Git", "DesarrolloDeSoftware", "Programación"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 6830 / output 271 (razonamiento 0) / total 7101
- Primer token visible: 0.6 s · total 3.4 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

### google:gemini-3.8-flash@medium

Ya dejé listo el borrador para LinkedIn. Enfoqué el post en el problema común de romper el pipeline y en cómo el hook de `pre-commit` actúa como primera línea de defensa antes de que el código salga de tu máquina.

Si tienes alguna anécdota personal o experiencia de tu equipo implementando herramientas como Husky o el framework `pre-commit`, avísame y la integramos para darle un toque aún más cercano.

- ¿Trae lo que pedía (script|automatic, bloque|cancel|abort|detien|frena|impide|notedeja)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "¿Alguna vez subiste un commit con un error de sintaxis que rompió el pipeline de CI/CD? \n\nPasa mucho más de lo que admitimos. La buena noticia es que no tienes que depender de tu memoria ni esperar 10 minutos a que falle GitHub Actions: para eso existen los Git hooks.\n\nUn Git hook es un script personalizado que se dispara automáticamente en ciertos puntos clave del ciclo de vida de Git (como antes de confirmar un cambio, antes de hacer push o al recibir código en el servidor). Viven localmente en la carpeta `.git/hooks/` de tu repositorio.\n\nUno de los más útiles y populares es el hook de pre-commit.\n\n¿Cómo funciona en la práctica?\nAntes de que Git cree formalmente tu commit, este script entra en acción:\n\n1. Corre el linter o formateador de código (Prettier, ESLint, Black, etc.). Si algo no cumple las reglas de estilo, lo arregla o detiene el proceso.\n2. Ejecuta los tests unitarios rápidos relacionados con los archivos modificados.\n3. Si alguna prueba falla o hay errores de lint, el commit se cancela por completo con un mensaje de error. \n\nEl resultado: ningún commit roto sale de tu máquina local.\n\nPuedes configurarlos con scripts bash directos o apoyarte en herramientas como Husky (para el ecosistema JavaScript) o el framework `pre-commit` (en Python y multi-lenguaje) para compartirlos fácilmente con todo el equipo.\n\n¿Usas hooks en tus proyectos locales o dejas que todo lo valide el CI/CD? Te leo en los comentarios.",
  "hashtags": ["DesarrolloDeSoftware", "Git", "BuenasPracticas", "Programacion", "DevOps"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 8243 / output 1005 (razonamiento 514) / total 9248
- Primer token visible: 9.2 s · total 12.4 s · costo $0.0089

- ¿Vivencia en primera persona?: no ✅

### anthropic:claude-sonnet-5-5

Ya tienes el borrador del post para LinkedIn. Explica qué es un hook, usa el pre-commit como ejemplo con un script de lint y tests, y cierra con una pregunta para generar comentarios.

Agregué tres matices técnicos para que el post sea más útil y no te lo corrijan en los comentarios:

- Los tests lentos arruinan el flujo, así que conviene dejar lo pesado para el CI.
- Los hooks de `.git/hooks` no se versionan. Para compartirlos hay que usar Husky, pre-commit o `core.hooksPath`.
- `--no-verify` salta el hook, así que no reemplaza al CI.

Escribí el post sin ninguna anécdota personal. Si quieres, cuéntame cómo te ayudó (o te salvó) un hook en un proyecto real, y la meto al inicio para darle más gancho.

- ¿Trae lo que pedía (script|automatic, bloque|cancel|abort|detien|frena|impide|notedeja)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "¿Y si Git te impidiera hacer un commit con código roto?\n\nPara eso existen los hooks de git.\n\nUn hook es un script que Git ejecuta automáticamente cuando pasa algo: antes de un commit, antes de un push, después de un merge, etc. Viven en la carpeta .git/hooks de tu repo.\n\nEl más popular es pre-commit. Corre justo antes de crear el commit, y la regla es simple:\n\n→ Si el script termina bien, el commit se hace.\n→ Si falla, el commit se cancela.\n\nUn ejemplo básico, que corre el lint y los tests antes de dejarte commitear:\n\n#!/bin/sh\nnpm run lint && npm test\n\nGuárdalo como .git/hooks/pre-commit, dale permisos con chmod +x y listo. Si el lint se queja o un test falla, Git te frena y no hay commit hasta que lo arregles.\n\nLo que ganas:\n• Detectas errores en tu máquina, no en el pipeline de CI.\n• Tu historial queda más limpio, sin commits tipo \"fix lint\".\n• Todo el equipo sigue las mismas reglas sin tener que acordarse.\n\nTres cosas que conviene saber:\n1. Si los tests tardan mucho, el hook se vuelve una tortura. Deja en el pre-commit el lint y las pruebas rápidas, y lo pesado para el CI.\n2. Los hooks de .git/hooks no se suben al repo. Para compartirlos con tu equipo usa herramientas como Husky, la librería pre-commit o la config core.hooksPath.\n3. Se pueden saltar con git commit --no-verify, así que no sustituyen al CI: lo complementan.\n\n¿Ya usas hooks en tus proyectos o todavía te aventuras a commitear sin red? 👇",
  "hashtags": ["Git", "DesarrolloDeSoftware", "BuenasPracticas", "DevTools", "Programacion"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 13872 / output 1391 (razonamiento 331) / total 15263
- Primer token visible: 3.6 s · total 12.7 s · costo $0.0417

- ¿Vivencia en primera persona?: no ✅

## cicd-sin-tecnicismos

> Explícame qué es CI/CD sin tecnicismos, como si se lo contaras a alguien que no programa.

### openai:gpt-6-luna@high

CI/CD es una forma de llevar cambios de un programa desde la idea hasta las personas que lo usan, con menos pasos manuales y menos errores.

Imagina una panadería:

- **CI** es revisar cada nueva receta en cuanto alguien la agrega: ¿los ingredientes están bien?, ¿sale como debe? Así, los problemas se detectan pronto.
- **CD** es dejar el producto listo para vender o enviarlo a las tiendas. A veces se publica automáticamente; otras, alguien da el visto bueno final.

En pocas palabras: **CI/CD ayuda a revisar y entregar mejoras de manera frecuente y confiable**.

- ¿Trae lo que pedía (integr|junt, publica|despliegue|deploy|entrega|lanz)?: falta integr|junt ❌

- ¿Voseo?: no ✅

- Tokens: input 3312 / output 204 (razonamiento 73) / total 3516
- Primer token visible: 2.4 s · total 2.6 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

### google:gemini-3.8-flash@medium

Imagínate que un equipo de varios chefs está preparando un menú completo en un restaurante muy concurrido.

Antes, la forma de trabajar era juntar todo lo que cada quien cocinó al final del día en una sola mesa y cruzar los dedos para que los sabores combinaran, nada estuviera quemado y todo cupiera en los platos. Casi siempre era un caos: la comida salía fría, algo no combinaba y encontrar quién se equivocó era tardadísimo.

**CI/CD es como instalar una cocina moderna, automática y con control de calidad paso a paso:**

---

### 1. La primera parte: CI (_Integración Continua_)

**Es la prueba de calidad automática.**

Cada vez que un cocinero termina de picar una verdura o preparar una salsa, no se la guarda para el final. La vierte de inmediato en la olla común.

En ese instante, una máquina automática prueba el caldo, revisa si está muy salado, si la temperatura es la correcta y si combina bien con lo que ya estaba dentro:

- Si algo falló, suena una alarma al segundo: _«Oye, le pusiste demasiada sal a esta última porción, arréglala ahorita»_.
- Como el cambio fue pequeño, se corrige en dos minutos en vez de arruinar toda la cena.

En software, significa que varios programadores juntan sus piezas de código todos los días y un sistema automático revisa al instante que nada se haya roto.

---

### 2. La segunda parte: CD (_Entrega o Despliegue Continuo_)

**Es la entrega inmediata a la mesa.**

Una vez que el plato pasó todas las pruebas automáticas y está perfecto, una banda transportadora lo lleva calientito directo a la mesa del cliente, sin trámites ni demoras.

En software, esto significa que cuando una mejora o corrección está lista y probada, el sistema la publica automáticamente para que tú, como usuario, ya la veas funcionando en tu app o página web (como cuando tu aplicación de banco o de redes sociales se actualiza con una función nueva sin que la app se caiga por horas).

---

### En resumen

- **CI:** Revisar y juntar el trabajo en pedacitos pequeños todo el tiempo para detectar errores al instante.
- **CD:** Poner esas mejoras en manos del usuario final de forma automática y segura.

En vez de hacer un gran lanzamiento estresante cada seis meses que casi siempre truena, haces mejoras diminutas todos los días sin que nadie sufra.

- ¿Trae lo que pedía (integr|junt, publica|despliegue|deploy|entrega|lanz)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 3629 / output 960 (razonamiento 415) / total 4589
- Primer token visible: 5.3 s · total 10.4 s · costo $0.0063

- ¿Vivencia en primera persona?: no ✅

### anthropic:claude-sonnet-5-5

**CI/CD** es como una **línea de producción automática para un programa o una app**.

Piensa en una panadería. Antes, cada panadero hacía su parte del pan a mano. Al final del día alguien juntaba todo y recién ahí se daba cuenta de si algo salió mal. Podía descubrir que la masa tenía un error cuando ya era tarde.

CI/CD cambia eso. Cada vez que alguien del equipo hace un cambio, una máquina lo revisa y lo prueba de inmediato.

**CI (Integración Continua)**
Es la parte de "revisar". Cada persona del equipo va sumando sus cambios al proyecto común, y un sistema automático los prueba en cuanto llegan. Si algo está roto, avisa al momento. Es como tener un revisor de calidad que prueba cada pieza apenas se hace, y no hasta el final del día.

**CD (Entrega o Despliegue Continuo)**
Es la parte de "entregar". Cuando todo pasó las pruebas, el cambio se manda solo a los usuarios, sin que alguien tenga que hacerlo a mano. Es como si el pan, ya revisado, saliera directo de la cocina al mostrador.

**¿Para qué sirve?**

- Se detectan errores más rápido, cuando todavía son pequeños y fáciles de arreglar.
- Las mejoras llegan a los usuarios en horas o días, no en meses.
- Se evitan los nervios de "subir todo de golpe" y que algo truene.
- El equipo se ahorra tareas repetitivas y se concentra en crear.

**En una frase:** CI/CD es dejar que una máquina revise y publique los cambios de forma automática, para que las mejoras lleguen rápido y con menos errores.

Si quieres, te lo adapto a un post para alguna red, como un carrusel de Instagram o un hilo para X.

- ¿Trae lo que pedía (integr|junt, publica|despliegue|deploy|entrega|lanz)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 6354 / output 647 (razonamiento 0) / total 7001
- Primer token visible: 1.5 s · total 7.2 s · costo $0.0192

- ¿Vivencia en primera persona?: no ✅

---

## Consumo de tokens por proveedor (5 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                           | Input | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| -------------------------------- | ----- | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `openai:gpt-6-luna@high`         | 27839 | 1853   | 494          | 27%            | 2.4 s / 3.2 s                 | $0.0003         |
| `google:gemini-3.8-flash@medium` | 32170 | 5642   | 2483         | 44%            | 8.7 s / 12.0 s                | $0.0084         |
| `anthropic:claude-sonnet-5-5`    | 55397 | 6754   | 1068         | 16%            | 3.6 s / 5.7 s                 | $0.0357         |

## La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                           | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| -------------------------------- | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `openai:gpt-6-luna@high`         | sin voz | 5      | 0 (0)                  | —                     | 0      | 0         |
| `google:gemini-3.8-flash@medium` | sin voz | 5      | 0 (0)                  | —                     | 0      | 0         |
| `anthropic:claude-sonnet-5-5`    | sin voz | 5      | 0 (0)                  | —                     | 0      | 0         |

## Veredicto (juicio humano)

| Modelo                           | Registro cultural (1-5) | Tool calling | Notas |
| -------------------------------- | ----------------------- | ------------ | ----- |
| `openai:gpt-6-luna@high`         |                         |              |       |
| `google:gemini-3.8-flash@medium` |                         |              |       |
| `anthropic:claude-sonnet-5-5`    |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
