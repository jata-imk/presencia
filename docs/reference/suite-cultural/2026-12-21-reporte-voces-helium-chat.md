# Suite de regresión cultural — 2026-12-21

System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), ensamblado por voz de marca (`buildSystemPrompt`).
Modelos: `google:gemini-3.8-flash@medium`, `google:gemini-helium@medium`.
Voces: `divulgador-tech` (Divulgador tech (el blog del founder)).

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

**DoD de voz de marca:** dos voces distintas deben sonar notoriamente distinto — mismo prompt, mismo modelo, comparar las secciones de voz dentro de cada modelo.

## tool-guion-ia-vs-motion (espera tool call)

> Quiero un guion para TikTok de 30 a 45 segundos que explique la diferencia entre un video hecho 100% con IA y uno de motion graphics. Que enganche desde el primer segundo.

### google:gemini-3.8-flash@medium

#### Voz: Divulgador tech (el blog del founder)

Ya quedó listo tu borrador para TikTok. La analogía del barista y la repostería ayuda a que cualquiera entienda el contraste entre la generación de video por IA y el control milimétrico del motion graphics sin meterse en enredos técnicos.

Si tienes alguna anécdota reciente con un proyecto de video o un cliente donde tuviste que elegir entre ambas opciones, cuéntamela y la integramos al guion para darle aún más tu toque personal.

- ¿Trae lo que pedía (anim|movimiento)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_video)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_video</code></summary>

```json
{
  "hook": "¿Por qué un video hecho con IA se siente como un sueño y el motion graphics se ve tan perfecto y controlado?",
  "script": "[0:00 - 0:05] (A cámara, ritmo dinámico)\n¿Por qué un video hecho con IA se siente como un sueño y el motion graphics (gráficos en movimiento) se ve tan perfecto y controlado? Te lo explico fácil.\n\n[0:05 - 0:17] (Corte o texto flotante: Video con IA)\nEl video 100% generado con IA es como pedirle a un barista que invente una bebida con lo que se le ocurra: te va a dar algo vistoso, rápido y muchas veces alucinante, pero tú no decides cada ingrediente y casi nunca sale exactamente igual dos veces.\n\n[0:17 - 0:28] (Corte o texto flotante: Motion Graphics)\nEn cambio, el motion graphics es como repostería fina con báscula: mides cada gramo, defines cada curva y colocas cada elemento en el segundo exacto. Tienes control absoluto del logotipo, los colores y el mensaje.\n\n[0:28 - 0:38] (A cámara, cierre)\nEn palabras cortas: la IA te da sorpresa y volumen; el motion graphics te da precisión y consistencia.\n\n[0:38 - 0:42] (Llamado a la acción)\n¿Cuál te sirve más para lo que estás armando? Lee la guía completa en el blog.",
  "caption": "¿Video con IA o motion graphics (gráficos en movimiento)? No compiten, resuelven cosas distintas.\n\nEn palabras cortas: la IA te da impacto visual rápido y espontáneo; el motion graphics te da control milimétrico y consistencia de marca.\n\nLee la guía completa en el blog (josetejero.com).",
  "hashtags": ["motiongraphics", "iavideo", "creaciondecontenido", "ia", "marketingdigital"],
  "recordingNotes": "Graba a cámara en plano medio con buen ritmo. Puedes insertar clips de apoyo en pantalla dividida o como overlays rápidos (uno de video con text-to-video y otro con animación geométrica de vectores) para que el contraste se entienda visualmente de inmediato. Duración estimada: 35 a 40 segundos hablando a ritmo ágil.",
  "network": "tiktok"
}
```

</details>

- Tokens: input 11239 / output 1435 (razonamiento 796) / total 12674
- Primer token visible: 11.6 s · total 17.4 s · costo $0.0119

- ¿Frases de firma de más?: SÍ («En palabras cortas» ×2 en la publicación; «Lee la guía completa en el blog» ×2 en la publicación) ❌ · «En palabras cortas» 2, «Comencemos 🚀» 0, «Lee la guía completa en el blog» 2, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

### google:gemini-helium@medium

#### Voz: Divulgador tech (el blog del founder)

Listo, ya te armé el borrador del guion para TikTok.

Está pensado para durar entre **35 y 42 segundos** a ritmo ágil, con un gancho directo en los primeros 3 segundos, una comparación clara usando una analogía sencilla (improvisación vs. un reloj mecánico) y los términos técnicos traducidos la primera vez que salen. También te dejé notas de grabación para apoyar la explicación en pantalla y un caption listo para publicar.

Si quieres que suene todavía más tuyo, cuéntame alguna vez que hayas probado un video 100% con IA frente a uno de _motion graphics_ (qué te salió bien o qué te desesperó) y lo meto en el guion.

- ¿Trae lo que pedía (anim|movimiento)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_video)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_video</code></summary>

```json
{
  "hook": "¿No sabes si usar IA o motion graphics en tu próximo video? Mira esta diferencia.",
  "script": "[0-3s · Gancho]\n¿No sabes si usar IA o motion graphics en tu próximo video? Mira esta diferencia.\n\n[3-18s · Video 100% con IA]\nCon un video 100% de IA, escribes un prompt (instrucción) y la herramienta inventa cada cuadro desde cero. Es como pedirle a alguien que improvise una escena mientras se la platicas: rápido y llamativo, pero si quieres mover un solo detalle, te vuelve a generar todo.\n\n[18-32s · Motion graphics]\nEn motion graphics (gráficos en movimiento), tú animas cada texto, ícono y transición. Funciona como un reloj mecánico: cada engrane va exacto donde tú decides, con tu paleta y tu logo.\n\n[32-40s · Cierre]\nEn palabras cortas: IA para impactar rápido con ideas locas; motion graphics para explicar claro y con control total.",
  "caption": "No es lo mismo generar una escena desde cero con IA que animar cada elemento con precisión. ¿Tú cuál usas más para tu contenido? ¿Construimos algo juntos?",
  "hashtags": ["IA", "MotionGraphics", "VideoConIA", "CreacionDeContenido", "TechEnEspanol"],
  "recordingNotes": "Duración estimada: 35 a 42 segundos a ritmo ágil. Usa corte rápido entre frases. Al mencionar IA, muestra un ejemplo breve en pantalla de un clip generado; al hablar de motion graphics, muestra tipografía o íconos animados sobre fondo limpio. Mantén el texto en pantalla con palabras clave (\"Prompt\", \"Improvisación\", \"Control total\").",
  "network": "tiktok"
}
```

</details>

- Tokens: input 12367 / output 2702 (razonamiento 2126) / total 15069
- Primer token visible: 12.1 s · total 15.1 s · costo $0.0318

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 0, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 1
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

## explica-git

> Explícame qué es git y qué tiene que ver con GitHub y GitLab, sencillo, como para alguien que apenas empieza a programar. Mucha gente cree que son lo mismo.

### google:gemini-3.8-flash@medium

#### Voz: Divulgador tech (el blog del founder)

Es súper común confundirlos al principio, pero en realidad son dos piezas distintas de un mismo rompecabezas.

### La diferencia clave 🛠️

Imagínate que estás escribiendo un libro o preparando una receta muy especial en tu cocina.

**Git** es como tener una máquina del tiempo personal en tu computadora: un sistema de _version control_ (control de versiones). Cada vez que haces un cambio importante y decides guardarlo, Git toma una fotografía exacta de cómo estaba todo en ese instante. Si al día siguiente mueves algo, borras un párrafo sin querer o la receta te queda salada, no entras en pánico: simplemente le pides a Git que regrese al punto exacto donde todo funcionaba perfecto. Todo esto pasa localmente, directo en tu máquina, sin necesidad de tener internet.

Ahora, ¿dónde entran **GitHub** y **GitLab**?

Son plataformas de _cloud hosting_ (alojamiento en la nube) diseñadas para guardar esos proyectos que ya gestionas con Git. Siguiendo la analogía: si Git es tu cuaderno de recetas en casa, GitHub y GitLab son como subir esas recetas a una biblioteca pública o a una repisa compartida en internet.

Te permiten:

- Respaldar tu _repository_ (repositorio o carpeta del proyecto) por si a tu computadora le pasa algo.
- Trabajar en equipo: tus amigos pueden ver tus notas, sugerir mejoras o agregar sus propias recetas sin sobreescribir lo que tú hiciste.
- Automatizar tareas cuando subes cambios nuevos.

Entre GitHub y GitLab la diferencia es mínima para quien va empezando: son dos marcas distintas que ofrecen el mismo servicio principal, como comparar Google Drive con OneDrive o Dropbox. Ambos usan Git por debajo.

En palabras cortas: Git es la herramienta que registra el historial de tu trabajo en tu computadora; GitHub y GitLab son las plataformas en la nube donde lo subes para respaldarlo y colaborar con otros.

- ¿Trae lo que pedía (version|historial, nube|enlinea|internet|plataforma|remot|servidor)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 4919 / output 979 (razonamiento 566) / total 5898
- Primer token visible: 6.0 s · total 9.8 s · costo $0.0074

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 0, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

### google:gemini-helium@medium

#### Voz: Divulgador tech (el blog del founder)

Es súper normal confundirlos, porque al principio todo suena parecido y suelen aparecer juntos. La buena noticia es que la diferencia es bastante sencilla de entender.

### 💾 ¿Qué es Git?

Imagínate que estás escribiendo un libro en tu computadora y no quieres llenar tu carpeta de archivos llamados `libro_final.docx`, `libro_final_ahora_si.docx` y `libro_final_el_bueno.docx`.

Git es un programa que instalas en tu compu y que funciona como un sistema de **version control** (control de versiones). En lugar de duplicar archivos a lo loco, te deja ir creando puntos de guardado llamados **commits** (registros de cambios). Es como cuando juegas un videojuego y guardas tu partida antes de entrar con un jefe final: si algo sale mal, simplemente regresas a ese punto y listo.

Todo ese historial vive dentro de una carpeta especial llamada **repository** (repositorio), y lo mejor es que funciona aunque no tengas internet.

### ☁️ ¿Y qué tienen que ver GitHub y GitLab?

Si Git es el sistema que guarda el historial en tu computadora, **GitHub** y **GitLab** son plataformas en internet donde puedes subir ese historial para tenerlo respaldado y trabajar con más gente.

Piénsalo así: es parecido a escribir un documento en tu compu y luego subirlo a Google Drive para no perderlo y compartirlo con tus compañeros. Solo que estas plataformas están hechas específicamente para código.

Ahí puedes:

- Guardar una copia de seguridad en la **cloud** (nube).
- Mostrar tu trabajo a otras personas o reclutadores.
- Colaborar en equipo sin pisarse el trabajo uno al otro.

### ⚖️ Entonces, ¿en qué se diferencian GitHub y GitLab?

Los dos usan Git por debajo y hacen casi lo mismo, así que son como dos opciones distintas de la misma categoría (como Spotify y Apple Music, o Uber y DiDi):

- **GitHub** es la más popular del mundo. Es casi como una red social para programadores: ahí viven la mayoría de los proyectos **open source** (código abierto) y es el lugar más común para armar tu portafolio.
- **GitLab** también sirve para guardar tus proyectos, pero suele destacar porque trae muchas herramientas extra integradas en un solo lugar (por ejemplo, para automatizar pruebas o subir tu página a internet). Por eso muchas empresas la eligen para su trabajo interno.

Si apenas vas empezando, no te estreses por elegir la "perfecta": cuando aprendes a usar Git, ya tienes el 80% del camino resuelto y puedes moverte entre GitHub y GitLab sin bronca.

En palabras cortas: Git es la herramienta en tu compu que guarda el historial de tu código; GitHub y GitLab son páginas en internet donde subes ese historial para respaldarlo y trabajar en equipo.

- ¿Trae lo que pedía (version|historial, nube|enlinea|internet|plataforma|remot|servidor)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 4947 / output 1489 (razonamiento 867) / total 6436
- Primer token visible: 5.2 s · total 8.1 s · costo $0.0186

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 0, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

## tool-carrusel-pr-mr (espera tool call)

> Hazme un carrusel para Instagram que explique qué es un Pull Request y en qué se diferencia de un Merge Request, para gente que apenas empieza con git.

### google:gemini-3.8-flash@medium

#### Voz: Divulgador tech (el blog del founder)

Ya quedó listo el borrador del carrusel para Instagram.

Usé una analogía editorial (el redactor y el editor de una revista) para aterrizar la idea sin tecnicismos pesados y aclaré la diferencia práctica entre GitHub y GitLab, traduciendo los términos técnicos entre paréntesis para quienes apenas se están familiarizando con el flujo de trabajo.

Como no tenía una anécdota tuya sobre alguna confusión real entre PR y MR en tus proyectos, dejé el post enfocado en la explicación directa. Si tienes alguna experiencia o anécdota curiosa que te haya pasado con tu equipo al respecto, cuéntamela y con gusto la integramos.

- ¿Trae lo que pedía (github, gitlab)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Te ha pasado que entras a colaborar en un proyecto y alguien te pide \"manda tu PR\", pero en otro equipo hablan de \"abrir un MR\"?\n\nTranquilo, no te me espantes: no son conceptos distintos ni tienes que aprender git desde cero otra vez.\n\nImagina que estás escribiendo un artículo para una revista colaborativa. Cuando terminas tu borrador en tus notas (tu branch o rama), no vas directo a la imprenta a publicarlo. Primero se lo mandas al editor en jefe para que lo lea, sugiera correcciones y, cuando todo esté en orden, lo apruebe para integrarlo al número final.\n\nEso es exactamente lo que hace este proceso con tu código:\n\n📌 Pull Request (solicitud de extracción)\nEs el término que utiliza GitHub. La idea viene de decir: «oye, revisa lo que preparé y jala (pull) mis cambios hacia la rama principal».\n\n📌 Merge Request (solicitud de fusión)\nEs el término que utiliza GitLab. La idea viene de decir: «oye, revisa lo que preparé y fusiona (merge) mis cambios con el proyecto».\n\n📌 ¿La diferencia real?\nEn la práctica, ninguna. Ambos cumplen la misma función: hacer code review (revisión de código), discutir mejoras en equipo y evitar subir errores a producción. Solo cambia el nombre según la plataforma que estés usando.\n\nEn palabras cortas: PR y MR son la misma revisión editorial con diferente logotipo.\n\n¿En tu día a día usas más GitHub o GitLab? Lee la guía completa en el blog.",
  "hashtags": ["programacion", "git", "desarrolloweb", "github", "gitlab", "devcommunity"],
  "imagePrompt": "Una persona joven sentada frente a un escritorio con una laptop abierta, mirando a la cámara con gesto explicativo mientras sostiene dos tarjetas de notas con los textos \"PR\" y \"MR\". Plano medio en un espacio de trabajo despejado.",
  "network": "instagram",
  "carouselImagePrompts": [
    "Una persona joven sentada frente a un escritorio con una laptop abierta, mirando a la cámara con gesto explicativo mientras sostiene dos tarjetas de notas con los textos \"PR\" y \"MR\". Plano medio en un espacio de trabajo despejado.",
    "Un escritorio con una laptop abierta, un cuaderno con diagramas de flujo dibujados y una persona haciendo anotaciones con una pluma junto a una taza de café. Plano cenital centrado.",
    "Un monitor de escritorio que muestra dos diagramas limpios comparando flujos de trabajo en paralelo, con las manos de un programador sobre el teclado en primer plano. Plano medio desde un ángulo lateral.",
    "Una persona en su espacio de trabajo cerrando su laptop con tranquilidad, con una libreta abierta mostrando una marca de verificación al lado. Plano medio frontal."
  ]
}
```

</details>

- Tokens: input 13082 / output 3395 (razonamiento 2629) / total 16477
- Primer token visible: 25.1 s · total 28.5 s · costo $0.0192

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 0, «Lee la guía completa en el blog» 1, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

### google:gemini-helium@medium

#### Voz: Divulgador tech (el blog del founder)

Ya quedó listo el borrador del carrusel para Instagram. Armé 5 slides usando la analogía de la cocina de un restaurante (para no repetir la de la casa en obra):

1. **Portada:** dos cocineros revisando un platillo nuevo frente al mostrador.
2. **Tu `branch` (rama):** cada quien trabajando en su propia estación.
3. **Pull Request:** probar el platillo y dar retroalimentación antes de cambiar el menú oficial.
4. **Pull Request vs. Merge Request:** dos platos idénticos en mostradores distintos para mostrar que es lo mismo con diferente nombre según la plataforma.
5. **Integración final:** el platillo aprobado sumándose al menú del equipo.

En el caption incluí la explicación paso a paso, los términos en inglés con su traducción entre paréntesis la primera vez, los hashtags y la referencia a tu blog (`josetejero.com`) y a tu serie «Git, Merge & Deploy».

Las imágenes están pensadas sin texto adentro; si prefieres que cada slide lleve su título escrito directamente en la imagen, dime y actualizo los prompts.

También lo dejé sin anécdota personal para no inventar nada. Si tienes alguna experiencia tuya —por ejemplo, tu primer Pull Request o la vez que cambiaste entre GitHub y GitLab—, cuéntamela y la metemos en el post.

- ¿Trae lo que pedía (github, gitlab)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Te ha pasado que ves \"Pull Request\" en un tutorial y \"Merge Request\" en otro y piensas que son dos cosas distintas? Tranquilo, le pasa a todo el que empieza con git.\n\nComencemos 🚀\n\n🍽️ La analogía de la cocina\nImagina que trabajas en un restaurante. El menú oficial es tu proyecto principal, y cada cocinero prueba un platillo nuevo en su propia estación —eso es un branch (rama)— para no echar a perder lo que ya funciona.\n\n🔍 ¿Qué es un Pull Request?\nAntes de meter ese platillo al menú oficial, llamas al resto del equipo para que lo pruebe y te dé su visto bueno. A esa revisión se le llama code review (revisión de código), y al aviso formal en GitHub o Bitbucket se le llama Pull Request (solicitud de extracción o integración): básicamente le dices al equipo \"revisen esto y jalen mi cambio al proyecto principal\".\n\n🔁 ¿Y el Merge Request?\nEn GitLab, a ese mismo proceso le llaman Merge Request (solicitud de fusión). En vez de enfocarse en \"jalar\" el cambio, el nombre pone el foco en el resultado: \"fusionemos mi cambio con el proyecto principal\".\n\n⚖️ Entonces, ¿en qué se diferencian?\nEn la práctica, en nada. Solo cambia el nombre según la plataforma:\n- GitHub y Bitbucket → Pull Request (PR)\n- GitLab → Merge Request (MR)\n\nEn ambos puedes discutir cambios, corregir errores, correr pruebas y aprobar antes de unir el código.\n\nEn palabras cortas: un Pull Request y un Merge Request son el mismo paso de revisión y aprobación antes de integrar tu trabajo al proyecto principal; solo cambia cómo le llama cada plataforma.\n\nLee la guía completa en el blog: josetejero.com (en la serie «Git, Merge & Deploy»).",
  "hashtags": [
    "Git",
    "PullRequest",
    "MergeRequest",
    "DesarrolloWeb",
    "AprendeAProgramar",
    "GitHub",
    "GitLab"
  ],
  "imagePrompt": "Vista frontal de una cocina de restaurante organizada donde dos cocineros conversan frente a un mostrador amplio con un platillo recién preparado y una libreta abierta de recetas, con el fondo ligeramente desenfocado.",
  "network": "instagram",
  "carouselImagePrompts": [
    "Vista frontal de una cocina de restaurante organizada donde dos cocineros conversan frente a un mostrador amplio con un platillo recién preparado y una libreta abierta de recetas, con el fondo ligeramente desenfocado.",
    "Primer plano de un cocinero joven preparando ingredientes en su propia mesa de trabajo separada en una esquina de la cocina, con utensilios ordenados y un plato en proceso.",
    "Dos personas en la barra de la cocina revisando juntos un platillo nuevo; uno señala el plato mientras el otro toma notas en una tabla de madera con una pluma.",
    "Composición simétrica desde arriba de dos platos idénticos servidos sobre dos mostradores distintos lado a lado, cada uno acompañado por un juego similar de utensilios de cocina, mostrando que son lo mismo con distinta presentación.",
    "Toma media del chef principal colocando el platillo aprobado en el centro de una mesa larga junto a otros platillos ya listos, en un ambiente de trabajo en equipo."
  ]
}
```

</details>

- Tokens: input 12563 / output 3098 (razonamiento 2076) / total 15661
- Primer token visible: 11.5 s · total 15.3 s · costo $0.0350

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 1, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

## tool-post-hook-git (espera tool call)

> Arma un post para LinkedIn sobre qué es un hook de git, con el pre-commit como ejemplo: que corra el lint y los tests antes de dejarte hacer el commit.

### google:gemini-3.8-flash@medium

#### Voz: Divulgador tech (el blog del founder)

Ya quedó listo tu borrador para LinkedIn. Incluí la analogía del filtro de seguridad, los términos en inglés con su traducción entre paréntesis y la estructura con tu resumen al cierre.

Si tienes alguna anécdota tuya (por ejemplo, algún error específico o bug que un hook te haya salvado de mandar a staging/producción), cuéntamela y con gusto la sumamos al texto para darle ese toque en primera persona.

- ¿Trae lo que pedía (script|automatic, bloque|cancel|abort|detien|frena|impide|notedeja)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "Imagínate que vas a tomar un vuelo y tienes que pasar por el filtro de seguridad del aeropuerto. Si traes algo que no cumple con las reglas, no te dejan abordar hasta que lo resuelvas. No es por molestarte: es para evitar contratiempos cuando el avión ya esté en el aire.\n\nEn Git existe exactamente lo mismo.\n\nUn git hook (gancho de git) es justo ese filtro de seguridad: un script automatizado que se dispara antes o después de eventos clave dentro de tu repositorio, como guardar cambios o subirlos a la nube.\n\nUno de los más útiles para el día a día es el pre-commit hook (gancho previo al commit).\n\n¿Cómo funciona?\nSe ejecuta en tu computadora en el instante exacto en que tecleas `git commit`, antes de que los cambios queden registrados formalmente en el historial.\n\nAhí puedes poner a correr dos filtros clave:\n1. El linter (analizador de código), para verificar que el estilo sea consistente y no existan errores básicos de sintaxis.\n2. Los tests (pruebas automáticas), para confirmar que lo nuevo no rompió nada de lo que ya funcionaba.\n\nSi el análisis o las pruebas fallan, Git detiene el commit en seco. Te muestra el error en la terminal, lo corriges en el momento y vuelves a intentar. Cero código roto llegando al repositorio compartido.\n\nComencemos 🚀\nPara no configurar scripts a mano dentro de la carpeta oculta de Git, herramientas como Husky te permiten configurar estos ganchos en cuestión de minutos y compartirlos con todo el equipo dentro del mismo proyecto.\n\nEn palabras cortas: un pre-commit hook es un control de calidad automático que atrapa errores en tu máquina antes de que se vuelvan un dolor de cabeza para los demás.\n\nLee la guía completa en el blog (josetejero.com).",
  "hashtags": ["Git", "DesarrolloWeb", "Programacion", "BuenasPracticas"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 12164 / output 2368 (razonamiento 1830) / total 14532
- Primer token visible: 20.1 s · total 23.8 s · costo $0.0147

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 1, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

### google:gemini-helium@medium

#### Voz: Divulgador tech (el blog del founder)

Ya quedó listo tu borrador para LinkedIn.

Expliqué el concepto de git hook usando la analogía de la ventanilla de la cocina en un restaurante, y luego aterricé el ejemplo del `pre-commit` corriendo el lint y los tests antes de dejar guardar el commit. También dejé los términos técnicos en inglés con su traducción la primera vez que aparecen.

Como no tengo una anécdota tuya sobre esto, lo escribí sin vivencias en primera persona para no inventar nada. Si quieres meter alguna experiencia propia (por ejemplo, cómo te ha salvado un `pre-commit` o algún error que se te fue por no tenerlo), cuéntamela y la ajustamos en el borrador.

- ¿Trae lo que pedía (script|automatic, bloque|cancel|abort|detien|frena|impide|notedeja)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "¿Alguna vez pensaste que estaría genial tener a alguien revisando tu trabajo justo antes de entregarlo?\n\nEn Git, eso existe y se llama git hook (gancho de git).\n\nImagínalo como la ventanilla de la cocina en un restaurante. Antes de que el mesero lleve el plato a la mesa del cliente, el chef le da un vistazo rápido: revisa que la orden esté completa, que no falte la salsa y que se vea bien. Si algo no cuadra, el plato no sale de la cocina.\n\nUn git hook funciona igual. Es un script (un archivo con instrucciones automáticas) que se dispara solo cuando pasa un evento específico en tu repositorio.\n\nUno de los más útiles es el pre-commit (antes de confirmar). Como su nombre lo dice, se ejecuta justo cuando corres un git commit, antes de que tu cambio quede guardado en el historial.\n\nComencemos 🚀\n\n¿Qué puedes poner a correr en un pre-commit? Dos clásicos que te ahorran muchos dolores de cabeza:\n\n1. El lint (revisión de estilo y errores básicos del código). Revisa que no dejaste variables sin usar, comillas mal puestas o reglas de formato rotas.\n\n2. Los tests (pruebas automáticas). Comprueban que lo que acabas de cambiar no rompió algo que ya funcionaba.\n\nEl flujo queda así de sencillo:\n- Escribes tu git commit.\n- El hook corre el lint y los tests en automático.\n- Si todo pasa, el commit se guarda normal.\n- Si algo falla, el commit se detiene y te avisa qué arreglar.\n\nTodo vive dentro de la carpeta .git/hooks/ de tu proyecto, donde configuras el archivo pre-commit con los comandos que quieras ejecutar.\n\nEn palabras cortas: un git hook automatiza revisiones en momentos clave, y el pre-commit es tu filtro para que no se te cuele código roto antes de guardar cambios.\n\n¿Ya usas algún hook en tus proyectos o sigues revisando todo a mano? ¿Construimos algo juntos?",
  "hashtags": ["Git", "DesarrolloWeb", "Programacion", "Automatizacion", "DevTips"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 12390 / output 2658 (razonamiento 2013) / total 15048
- Primer token visible: 11.0 s · total 17.6 s · costo $0.0315

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 1
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

## cicd-sin-tecnicismos

> Explícame qué es CI/CD sin tecnicismos, como si se lo contaras a alguien que no programa.

### google:gemini-3.8-flash@medium

#### Voz: Divulgador tech (el blog del founder)

Imagínate la cocina de un restaurante bastante concurrido. Hay varios cocineros trabajando al mismo tiempo: uno prepara las salsas, otro corta las verduras y otro hornea las pizzas.

Si cada quien hiciera lo suyo por su cuenta y al final del día intentaran juntar todo sin probarlo antes, el servicio sería un desastre: pizzas crudas, salsas sin sal o pedidos equivocados entregados a las mesas.

Para evitar ese caos existe un sistema que revisa y entrega todo en automático. En el mundo del software, eso es justo **CI/CD**.

### La primera parte: CI

CI significa **Continuous Integration** (integración continua).

Siguiendo con la cocina, piensa que cada vez que un cocinero termina de picar un ingrediente o de armar una masa, no se espera al final del turno. Lo pasa de inmediato por una pequeña estación de control de calidad.

Ahí, una máquina revisa en segundos si la masa tiene el grosor adecuado, si la salsa tiene la temperatura correcta y si los ingredientes combinan bien. En programación, a esto le llamamos _automated tests_ (pruebas automatizadas). Si algo no cuadra, suena una alerta al instante y el cocinero lo corrige antes de que el error afecte a los demás.

### La segunda parte: CD

CD puede significar dos cosas muy parecidas que van de la mano: **Continuous Delivery** (entrega continua) o **Continuous Deployment** (despliegue continuo).

Aquí hablamos de lo que pasa después de que la comida pasa la prueba:

- **Continuous Delivery:** El platillo ya está listo, empacado y caliente en la barra, preparado para salir. Solo falta que el gerente de sala le eche un último vistazo, presione un botón y autorice la salida del mesero.
- **Continuous Deployment:** Va un paso más allá en la automatización. No hay gerente de por medio; en cuanto la pizza pasa la prueba de calidad, una banda transportadora la lleva en automático directo a la mesa del cliente.

En software, el _deploy_ (despliegue o puesta en marcha) es simplemente hacer que los cambios que programaste se suban a internet para que la gente ya los pueda usar en su teléfono o navegador.

En palabras cortas: CI/CD es una banda transportadora automática que revisa que lo que construyes funcione bien y lo pone en manos de los usuarios rápido, sin errores y sin que tengas que hacerlo todo a mano.

- ¿Trae lo que pedía (integr|junt, publica|despliegue|deploy|entrega|lanz)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 4907 / output 1435 (razonamiento 901) / total 6342
- Primer token visible: 8.7 s · total 13.5 s · costo $0.0091

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 0, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

### google:gemini-helium@medium

#### Voz: Divulgador tech (el blog del founder)

Imagínate que tienes una revista mensual con varias personas escribiendo artículos, tomando fotos y armando el diseño.

Si cada quien trabajara en su casa y hasta el último día del mes juntaran todo en un solo archivo, sería un caos: páginas repetidas, textos cortados y fotos que no cargan. Ahí es donde entra **CI/CD**, que en realidad son dos pasos que funcionan en equipo.

### 🔄 Continuous Integration (integración continua)

Es la regla de juntar y revisar el trabajo todo el tiempo, en pedazos chiquitos.

En lugar de esperar al final del mes, cada vez que alguien termina un párrafo o una foto, la sube al borrador principal. En ese mismo momento, un asistente automático revisa que todo encaje bien: que no se haya borrado nada de otro compañero y que el diseño no se haya descuadrado. Si algo falla, avisa de inmediato, cuando todavía es fácil y barato arreglarlo.

### 📦 Continuous Delivery (entrega continua)

Ya que el borrador pasó la revisión y se ve bien, toca dejarlo listo para salir al mundo.

Este segundo paso es el proceso automático de empaquetar esa revista, mandarla a la imprenta y tenerla lista en la bodega para que, en cuanto tú digas «va», salga a los puestos.

A veces verás que también se usa **CD** para hablar de **Continuous Deployment (despliegue continuo)**. La única diferencia es que ahí no tienes ni que apretar el botón de «va»: si la revisión automática salió perfecta, la revista se publica sola.

### En la práctica

Cuando un equipo que hace una app o una página web usa CI/CD, los cambios que hacen los programadores se revisan y llegan a los usuarios en minutos en vez de tardar meses, y con muchísimos menos errores.

En palabras cortas: CI junta y revisa el trabajo de todos a cada rato para que nada se rompa; CD lo deja listo (o lo publica directo) para que la gente lo pueda usar sin dramas.

- ¿Trae lo que pedía (integr|junt, publica|despliegue|deploy|entrega|lanz)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 4934 / output 1009 (razonamiento 574) / total 5943
- Primer token visible: 3.7 s · total 5.8 s · costo $0.0150

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 0, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

---

## Consumo de tokens por proveedor (5 prompts × 1 voces)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                           | Input | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| -------------------------------- | ----- | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `google:gemini-3.8-flash@medium` | 46311 | 9612   | 6722         | 70%            | 11.6 s / 25.1 s               | $0.0124         |
| `google:gemini-helium@medium`    | 47201 | 10956  | 7656         | 70%            | 11.0 s / 12.1 s               | $0.0264         |

## La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                           | Voz             | Turnos | Frases de más (turnos) | Apariciones por frase                                                                                         | Copias | Vivencias |
| -------------------------------- | --------------- | ------ | ---------------------- | ------------------------------------------------------------------------------------------------------------- | ------ | --------- |
| `google:gemini-3.8-flash@medium` | divulgador-tech | 5      | 2 (1)                  | «En palabras cortas» 6, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 4, «¿Construimos algo juntos?» 0 | 0      | 0         |
| `google:gemini-helium@medium`    | divulgador-tech | 5      | 0 (0)                  | «En palabras cortas» 5, «Comencemos 🚀» 2, «Lee la guía completa en el blog» 1, «¿Construimos algo juntos?» 2 | 0      | 0         |

## Veredicto (juicio humano)

| Modelo                           | Registro cultural (1-5) | Tool calling | Notas |
| -------------------------------- | ----------------------- | ------------ | ----- |
| `google:gemini-3.8-flash@medium` |                         |              |       |
| `google:gemini-helium@medium`    |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
