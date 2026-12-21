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

Listo: te dejé el borrador para TikTok, con un gancho desde el primer segundo y una duración estimada de 35 a 40 segundos.

- ¿Trae lo que pedía (anim|movimiento)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_video)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_video</code></summary>

```json
{
  "hook": "¿Un video hecho 100% con IA y uno de motion graphics son lo mismo? No, y aquí está la diferencia.",
  "script": "En un video 100% con IA, describes lo que quieres y los modelos generan las escenas; según el flujo, también pueden crear la voz o la música. Es como pedir que te fabriquen un set completo de LEGO a partir de una idea.\n\nEn motion graphics (gráficos en movimiento), diseñas o eliges elementos —texto, íconos y formas— y decides cómo se mueven. Es como acomodar las piezas tú para construir una escena específica.\n\nEn palabras cortas: la IA genera contenido; motion graphics anima elementos con más control. Y sí, puedes combinar ambos.",
  "caption": "IA generativa y motion graphics no son lo mismo, aunque pueden trabajar juntos. La diferencia clave está en cuánto genera el modelo y cuánto diseñas y controlas tú.",
  "hashtags": ["InteligenciaArtificial", "MotionGraphics", "CreaciónDeContenido", "DiseñoDigital"],
  "recordingNotes": "Duración estimada: 35–40 segundos. Di la primera pregunta de inmediato. Puedes mostrar un ejemplo visual generado con IA y luego texto, íconos o formas animándose para comparar. Cierra con la idea de que ambos se pueden combinar.",
  "network": "tiktok"
}
```

</details>

- Tokens: input 9755 / output 954 (razonamiento 591) / total 10709
- Primer token visible: 6.9 s · total 9.4 s · costo $0.0011

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 0, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

### google:gemini-3.8-flash@medium

#### Voz: Divulgador tech (el blog del founder)

Ya quedó listo el borrador para TikTok con el gancho inicial y la analogía para explicar la diferencia en menos de 45 segundos.

Si tienes alguna anécdota personal o experiencia puntual usando herramientas de video generativo o animación en alguno de tus proyectos, avísame y la integramos para darle todavía más contexto a tu estilo.

- ¿Trae lo que pedía (anim|movimiento)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_video)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_video</code></summary>

```json
{
  "hook": "Seguro has visto videos que a los dos segundos dices: «esto lo hizo una inteligencia artificial». ¿Por qué pasa eso?",
  "script": "Seguro has visto videos que a los dos segundos dices: «esto lo hizo una inteligencia artificial». ¿Por qué pasa eso?\n\nLa diferencia entre un video generado 100% con IA y uno de motion graphics (gráficos en movimiento) está en el control.\n\nHacer motion graphics es como armar una coreografía con piezas de LEGO. Tú decides exactamente en qué segundo entra un logo, a qué velocidad gira y en qué punto milimétrico se detiene. Nada se mueve por accidente.\n\nEn cambio, generar un video con IA es como pedirle a un pintor que improvise una escena a partir de un prompt (instrucción de texto). Puede darte texturas increíbles y tomas complejas en segundos, pero la física a veces se quiebra, los objetos mutan y no puedes mover un solo elemento sin que cambie toda la toma.\n\nEn palabras cortas: motion graphics es precisión y estructura; video con IA es impacto visual rápido sin control absoluto.\n\n¿Construimos algo juntos? Cuéntame en los comentarios cuál de los dos prefieres para comunicar tus proyectos.",
  "caption": "¿Control milimétrico o rapidez visual? Te explico la diferencia real entre usar motion graphics o generar video 100% con inteligencia artificial.",
  "hashtags": ["desarrolloweb", "motiongraphics", "ia", "creaciondecontenido", "tecnologia"],
  "recordingNotes": "Habla directo a la cámara con buen ritmo y energía. En edición, puedes intercalar ejemplos rápidos: en la parte de motion graphics, un clip con animación vectorial limpia; en la parte de IA, un clip hiperrealista con alguna ligera distorsión típica para ilustrar el contraste visual.",
  "network": "tiktok"
}
```

</details>

- Tokens: input 11287 / output 1715 (razonamiento 1217) / total 13002
- Primer token visible: 14.7 s · total 17.0 s · costo $0.0130

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 0, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 1
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

## explica-git

> Explícame qué es git y qué tiene que ver con GitHub y GitLab, sencillo, como para alguien que apenas empieza a programar. Mucha gente cree que son lo mismo.

### openai:gpt-6-luna@high

#### Voz: Divulgador tech (el blog del founder)

Imagínate que estás escribiendo un documento y guardas distintas versiones para poder revisar qué cambió o recuperar una anterior. **Git** hace algo parecido con el código: registra los cambios y te permite volver a un estado previo si algo sale mal.

**GitHub** y **GitLab** son plataformas en internet donde puedes guardar un proyecto que usa Git y colaborar con otras personas. Añaden herramientas para revisar cambios, organizar tareas y más.

### Comencemos 🚀

Por ejemplo:

1. Usas **Git** en tu computadora para registrar cambios en tu proyecto.
2. Cada grupo de cambios que guardas se llama _commit_ (registro de cambios).
3. Luego puedes subir el proyecto a **GitHub** o **GitLab** para tener una copia en línea y compartirlo con tu equipo.

Entonces, la diferencia es:

- **Git**: la herramienta que lleva el historial de cambios.
- **GitHub y GitLab**: servicios que alojan proyectos de Git y ayudan a colaborar.

Puedes usar Git sin GitHub ni GitLab; pero si quieres compartir tu proyecto en línea, esas plataformas son opciones populares. Y tampoco son exactamente lo mismo entre sí: son alternativas con funciones y formas de trabajo distintas.

**En palabras cortas:** Git guarda y organiza los cambios de tu código; GitHub y GitLab te ayudan a alojarlo en línea y trabajar con otras personas.

- ¿Trae lo que pedía (version|historial, nube|enlinea|internet|plataforma|remot|servidor)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 4432 / output 983 (razonamiento 692) / total 5415
- Primer token visible: 6.3 s · total 8.3 s · costo $0.0005

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

### google:gemini-3.8-flash@medium

#### Voz: Divulgador tech (el blog del founder)

Es súper común confundirlos al principio. Muchísima gente cree que son lo mismo o que GitHub inventó Git, pero en realidad son dos cosas muy diferentes que se complementan.

Para entenderlo sin rodeos, imagínate que estás jugando un videojuego largo y difícil.

---

### El sistema de guardado: Git

**Git** es una herramienta de _version control system_ (sistema de control de versiones). Vive instalada directamente en tu computadora y funciona completamente sin conexión a internet.

Siguiendo con la analogía del videojuego: haz de cuenta que Git es la función de crear puntos de guardado (_save points_) antes de enfrentarte a un jefe difícil. En el mundo del código, a cada punto de guardado le llamamos _commit_ (confirmación de cambios).

Si haces un cambio en tu código, algo truena y de repente nada compila, no entras en pánico: con Git puedes regresar el tiempo exactamente al momento en que todo funcionaba perfecto. Además, registra quién hizo qué cambio, cuándo lo hizo y por qué.

### La nube para compartir tus partidas: GitHub y GitLab

Ahora, ¿qué pasa si quieres que otra persona juegue contigo o simplemente quieres respaldar tu avance para no perderlo si a tu laptop le cae café? Ahí entran **GitHub** y **GitLab**.

Ambas son plataformas web (servicios en la nube) diseñadas para almacenar tus proyectos —o _repositories_ (repositorios)— que ya usan Git.

Volviendo a la analogía: si Git es el motor que guarda tus partidas en tu consola, GitHub y GitLab son como Steam Cloud o Xbox Network:

- Subes ahí tu avance para tener un respaldo seguro.
- Tus amigos pueden descargar una copia exacta de tu proyecto a sus computadoras.
- Si varios trabajan en la misma misión al mismo tiempo, la plataforma ayuda a juntar el trabajo de todos sin sobreescribirse.
- Ofrecen herramientas extra para revisar código, reportar fallas y automatizar tareas.

### ¿Y qué diferencia hay entre GitHub y GitLab?

Básicamente son dos empresas distintas que compiten entre sí ofreciendo un servicio similar (algo así como comparar Google Drive con Dropbox):

- **GitHub:** Es la más popular del mundo, propiedad de Microsoft. Es el punto de encuentro de casi toda la comunidad de código abierto (_open source_).
- **GitLab:** Es una alternativa muy potente, especialmente famosa porque desde sus inicios integró herramientas avanzadas de CI/CD (_continuous integration and continuous deployment_ o integración y despliegue continuos), y además te permite instalar su plataforma completa en tus propios servidores si una empresa lo requiere por seguridad.

---

### En palabras cortas:

- **Git** es la herramienta en tu computadora que lleva el historial y guarda versiones de tu código.
- **GitHub y GitLab** son las páginas web donde subes ese historial para respaldarlo, compartirlo y trabajar en equipo. Uno es el motor; los otros son el estacionamiento en la nube.

* ¿Trae lo que pedía (version|historial, nube|enlinea|internet|plataforma|remot|servidor)?: sí ✅

* ¿Voseo?: no ✅

* Tokens: input 4793 / output 1716 (razonamiento 1082) / total 6509
* Primer token visible: 10.1 s · total 15.8 s · costo $0.0100

* ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 0, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
* ¿Copió el ejemplo?: no ✅
* ¿Vivencia en primera persona?: no ✅

## tool-carrusel-pr-mr (espera tool call)

> Hazme un carrusel para Instagram que explique qué es un Pull Request y en qué se diferencia de un Merge Request, para gente que apenas empieza con git.

### openai:gpt-6-luna@high

#### Voz: Divulgador tech (el blog del founder)

Listo: preparé el borrador del carrusel de 5 slides, con la analogía del menú, la diferencia entre GitHub y GitLab y un cierre para quienes empiezan con Git. También incluye caption y hashtags.

- ¿Trae lo que pedía (github, gitlab)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Si estás empezando con Git, quizá te topes con PR en GitHub y MR en GitLab. No son conceptos totalmente distintos: cambia el nombre según la plataforma. Desliza para ver qué hacen y guarda el carrusel para cuando abras tu primera solicitud de cambios.",
  "hashtags": ["Git", "GitHub", "GitLab", "DesarrolloWeb", "ProgramaciónParaPrincipiantes"],
  "network": "instagram",
  "carouselImagePrompts": [
    "Portada de un carrusel educativo. En el centro, una laptop abierta con una interfaz genérica de repositorio y dos tarjetas grandes a los lados, una para cada concepto. Incluye exactamente este texto, bien legible: «Pull Request (solicitud de integración) vs. Merge Request (solicitud de fusión)» y debajo «¿Qué son y en qué se diferencian?».",
    "Una persona revisa un borrador de menú en una mesa de restaurante; a un lado se ve el menú oficial y el borrador con cambios marcados, sin marcas ni nombres de negocios. Incluye exactamente este texto: «Comencemos 🚀» y debajo «Imagina que propones cambios al menú antes de actualizar el oficial. En Git haces algo parecido: trabajas en una branch (rama) y pides que revisen tus cambios antes de integrarlos.»",
    "Una interfaz genérica de repositorio muestra dos ramas conectadas por una propuesta de cambios; al lado, dos personas revisan comentarios en una pantalla. Incluye exactamente este texto: «¿Qué hace un Pull Request?» y debajo «Propone integrar cambios de una rama en otra. El equipo puede revisarlos, comentar, pedir ajustes y aprobarlos antes de unirlos.»",
    "Dos tarjetas comparativas, una identificada como GitHub y otra como GitLab, conectadas a un mismo flujo de revisión de cambios entre ramas. No uses logotipos. Incluye exactamente este texto: «¿Y el Merge Request?» y debajo «En lo esencial, cumple la misma función. GitHub usa “Pull Request”; GitLab, “Merge Request”. Cambia el nombre según la plataforma.»",
    "Una persona elige entre dos botones de una interfaz genérica, “PR” y “MR”, que llevan a un mismo flujo de cambios revisados e integrados a otra rama. Incluye exactamente este texto: «¿Cuál uso?» y debajo «El que use tu plataforma o tu equipo.» y al final «En palabras cortas: PR y MR son nombres distintos para proponer cambios y revisarlos antes de integrarlos.» y «Guárdalo para tu primer PR o MR.»"
  ]
}
```

</details>

- Tokens: input 11632 / output 2931 (razonamiento 2324) / total 14563
- Primer token visible: 18.2 s · total 21.1 s · costo $0.0018

- ¿Frases de firma de más?: SÍ («En palabras cortas» en carouselImagePrompts; «Comencemos 🚀» en carouselImagePrompts) ❌ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

### google:gemini-3.8-flash@medium

#### Voz: Divulgador tech (el blog del founder)

Ya te dejé listo el borrador del carrusel para Instagram con sus 5 láminas, la analogía de la cocina y la explicación directa para quienes van arrancando con Git.

Puedes revisar el texto y generar las imágenes directo desde la tarjeta del borrador. Si quieres ajustar algún slide o cambiar el enfoque de algún punto, dime y lo afinamos.

- ¿Trae lo que pedía (github, gitlab)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Viste que en un trabajo hablan de PR y en otro de MR, y no sabes si son cosas distintas?\n\nImagínate que trabajas en la cocina de un restaurante. Creaste una salsa nueva para el menú, pero antes de vaciarla en la olla principal que va a servirse a los clientes, le llevas una muestra al chef para que la pruebe, te diga qué ajustar y te dé el visto bueno. \n\nEso es exactamente este proceso:\nTrabajas en tu propia branch (rama) sin tocar el proyecto en vivo. Cuando terminas, levantas la mano para una code review (revisión de código) y pides permiso para integrar tu código.\n\n📌 La diferencia real entre PR y MR:\nLa verdad es simple: hacen exactamente lo mismo. Solo cambia la plataforma que estés usando.\n• Pull Request (PR): Es el nombre que usa GitHub.\n• Merge Request (MR): Es el nombre que usa GitLab.\n\nEn ambos casos, el objetivo es el mismo: revisar, comentar mejoras y asegurar que nada se rompa antes de fusionar.\n\nEn palabras cortas: Distinto nombre según la herramienta, pero el mismo filtro de calidad para cuidar el código del equipo.\n\n¿Quieres dominar tu flujo de trabajo en equipo? Lee la guía completa en el blog josetejero.com 🚀",
  "hashtags": ["git", "desarrolloweb", "programacion", "aprenderaprogramar", "github", "gitlab"],
  "imagePrompt": "Un desarrollador joven sentado frente a su escritorio con laptop, mirando con expresión de duda hacia dos notas adhesivas sobre su pantalla. Plano medio centrado.",
  "network": "instagram",
  "carouselImagePrompts": [
    "Un desarrollador joven sentado frente a su escritorio con laptop, mirando con expresión de duda hacia dos notas adhesivas sobre su pantalla. Plano medio centrado.",
    "Un cocinero joven en una cocina ofreciéndole una cuchara con una prueba de comida a un chef principal para que dé su visto bueno. Plano general en ángulo lateral.",
    "Una pantalla de computadora en un escritorio mostrando una interfaz de comparación de código con comentarios y notas en los márgenes. Plano cerrado desde atrás del hombro.",
    "Dos vías de tren paralelas que se unen limpiamente en una sola vía principal que continúa recta hacia el frente. Plano general con perspectiva frontal.",
    "El desarrollador joven en su escritorio de trabajo, sonriendo aliviado frente a la pantalla de su laptop con una taza de café al lado. Plano medio."
  ]
}
```

</details>

- Tokens: input 11335 / output 1786 (razonamiento 1154) / total 13121
- Primer token visible: 14.4 s · total 16.8 s · costo $0.0133

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 0, «Lee la guía completa en el blog» 1, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

## tool-post-hook-git (espera tool call)

> Arma un post para LinkedIn sobre qué es un hook de git, con el pre-commit como ejemplo: que corra el lint y los tests antes de dejarte hacer el commit.

### openai:gpt-6-luna@high

#### Voz: Divulgador tech (el blog del founder)

Te dejé un borrador para LinkedIn con el pre-commit como ejemplo y una analogía sencilla.

- ¿Trae lo que pedía (script|automatic, bloque|cancel|abort|detien|frena|impide|notedeja)?: falta script|automatic ❌

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "¿Qué es un hook de Git? 🤔\n\nImagínate que antes de salir de casa revisas si llevas las llaves y apagaste la estufa. Un hook (gancho) hace algo parecido: ejecuta una acción cuando ocurre un evento específico en Git.\n\nComencemos 🚀\n\nUn ejemplo útil es el pre-commit hook (gancho previo al commit). Se ejecuta justo antes de crear un commit y puede correr el lint (revisión estática del código) y los tests (pruebas).\n\nSi algo falla, el hook puede detener el commit. Así detectas problemas antes de guardar esos cambios en el historial del proyecto, en vez de descubrirlos después cuando ya avanzaste a otra tarea.\n\nEn palabras cortas: un hook automatiza una revisión en un momento clave del flujo de Git. El pre-commit puede revisar tu código y bloquear el commit si el lint o las pruebas no pasan.",
  "hashtags": [],
  "network": "linkedin"
}
```

</details>

- Tokens: input 9291 / output 477 (razonamiento 221) / total 9768
- Primer token visible: 2.2 s · total 8.7 s · costo $0.0004

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

### google:gemini-3.8-flash@medium

#### Voz: Divulgador tech (el blog del founder)

Ya quedó listo el borrador para LinkedIn con la analogía del pase de cocina, la explicación clara de los términos técnicos y tu estructura habitual.

Si quieres sumarle alguna anécdota tuya (por ejemplo, alguna ocasión en la que un hook te salvó de romper producción o un error que se te fue antes de empezar a usarlos), cuéntamela y la integramos al texto para darle ese toque personal.

- ¿Trae lo que pedía (script|automatic, bloque|cancel|abort|detien|frena|impide|notedeja)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "Imagínate la cocina de un restaurante concurrido. El chef no permite que ningún platillo salga a la mesa sin que antes pase por el control de calidad: verificar que la temperatura sea la correcta y que la presentación esté impecable. Si la guarnición está fría o falta un ingrediente, el plato se regresa a la barra y no pisa el comedor.\n\nEn el desarrollo de software pasa exactamente lo mismo, y para eso existen los git hooks (ganchos o disparadores automáticos de Git).\n\nUn hook es simplemente un script que Git corre en automático cuando ocurre un evento específico dentro de tu flujo de trabajo, por ejemplo justo antes de guardar cambios o antes de enviarlos al servidor.\n\nUno de los más comunes y salvavidas es el pre-commit hook.\n\n🛠️ ¿Cómo funciona en el día a día?\n\nAntes de que tus cambios queden registrados de forma definitiva en un commit (confirmación de cambios), este hook entra en acción y corre dos revisiones clave:\n\n1. El linter (herramienta que revisa el estilo y la sintaxis del código): detecta variables huérfanas, errores de formato o malas prácticas antes de que queden escritas en piedra.\n2. Los tests (pruebas automatizadas): comprueba que la nueva línea de código no rompió nada de lo que ya funcionaba ayer.\n\nSi el linter encuentra un fallo o una sola prueba truena, Git frena la operación en seco: no hay commit hasta que resuelvas el detalle. Así evitas ensuciar tu historial con mensajes tipo \"fix typo\" o \"ahora sí compila\".\n\nComencemos 🚀\n\nPara sumarlo a tu flujo de trabajo sin reinventar la rueda:\n- Si estás en el ecosistema de JavaScript / TypeScript, herramientas como Husky te permiten configurarlo en dos comandos.\n- Si trabajas con Python u otros lenguajes, el framework pre-commit resuelve la misma tarea de forma limpia.\n- Define únicamente los comandos críticos (por ejemplo, revisar solo los archivos modificados para que el commit siga siendo rápido).\n\nEn palabras cortas: Un pre-commit hook es el cadenero de tu repositorio; si tu código no cumple las reglas básicas de la casa, no entra al historial.\n\n¿Ya usas hooks en tus proyectos locales o todavía confías en la memoria para correr las pruebas antes de subir cambios?\n\nLee la guía completa en el blog: josetejero.com",
  "hashtags": ["Git", "DesarrolloWeb", "Programacion", "DevCommunity"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 12039 / output 2497 (razonamiento 1841) / total 14536
- Primer token visible: 19.1 s · total 30.6 s · costo $0.0151

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 1, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

## cicd-sin-tecnicismos

> Explícame qué es CI/CD sin tecnicismos, como si se lo contaras a alguien que no programa.

### openai:gpt-6-luna@high

#### Voz: Divulgador tech (el blog del founder)

**Comencemos 🚀**

Imagínate una panadería donde varias personas preparan partes de un pedido. Cada vez que alguien termina algo, lo juntan con lo demás y revisan que todo esté bien antes de empacarlo.

**CI: integrar y revisar cambios**

CI significa _Continuous Integration_ (integración continua). En vez de esperar hasta el final para juntar los cambios de un proyecto, se combinan con frecuencia y se hacen revisiones automáticas. Es como probar el pedido durante la preparación, no hasta que el cliente ya llegó.

**CD: dejarlo listo o publicarlo**

CD puede significar _Continuous Delivery_ (entrega continua) o _Continuous Deployment_ (despliegue continuo). En ambos casos, el sistema ayuda a preparar los cambios después de revisarlos.

La diferencia es sencilla: con _delivery_, el cambio queda listo para publicarse cuando alguien lo apruebe; con _deployment_, se publica automáticamente si pasa las revisiones.

Así, CI/CD ayuda a detectar problemas antes y a llevar mejoras a las personas de forma más ordenada. No significa que todo sea infalible: las revisiones ayudan, pero no garantizan que nunca haya errores.

**En palabras cortas:** CI junta y revisa los cambios; CD los deja listos o los publica.

- ¿Trae lo que pedía (integr|junt, publica|despliegue|deploy|entrega|lanz)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 4417 / output 622 (razonamiento 348) / total 5039
- Primer token visible: 4.3 s · total 4.8 s · costo $0.0004

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

### google:gemini-3.8-flash@medium

#### Voz: Divulgador tech (el blog del founder)

Imagínate una panadería que hornea pasteles todos los días.

Normalmente, si varios pasteleros decoran el mismo pastel al mismo tiempo, es fácil que alguien le ponga sal en vez de azúcar, o que dos choquen los codos y tiren el betún. Y lo peor: si nadie revisa el pastel antes de subirlo a la camioneta de reparto, el cliente se va a dar cuenta del error hasta que le dé la primera mordida en su fiesta.

Para evitar ese desastre, entra en juego **CI/CD** (_Continuous Integration_ e _Integración Continua_ / _Continuous Deployment_ y _Despliegue Continuo_). Piensa en esto como una banda transportadora inteligente con inspectores automáticos.

### 🔍 La primera parte: CI (_Continuous Integration_ o integración continua)

Cada vez que un pastelero termina de colocar una fruta o una capa de crema, pone el pastel en la banda. En automático, una serie de sensores revisa que la receta esté bien, que el bizcocho esté en su punto y que el decorado no se vaya a caer.

Si algo no cuadra (por ejemplo, alguien confundió los ingredientes), suena una alarma al instante y le avisa solo a esa persona para que lo corrija antes de que afecte el trabajo de los demás. Nadie tiene que esperar al final del día para saber si todo encaja bien.

### 🚚 La segunda parte: CD (_Continuous Deployment_ o despliegue continuo)

Una vez que el pastel pasa todas las pruebas de calidad sin una sola falla, la misma banda lo empaca en su caja, le pega la etiqueta y lo sube directo a la camioneta para entregárselo al cliente en minutos, sin que nadie tenga que hacer papeleo ni mover cajas a mano.

En el mundo del software es idéntico: en lugar de pasteles hay código (las instrucciones de una app o página web), y en lugar de clientes comiendo pastel, son los usuarios usando la app en su teléfono.

En palabras cortas: CI/CD es un sistema automático que revisa que nada se rompa cada vez que alguien hace un cambio y, si todo está perfecto, lo pone en manos de la gente de inmediato.

- ¿Trae lo que pedía (integr|junt, publica|despliegue|deploy|entrega|lanz)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 4781 / output 1404 (razonamiento 927) / total 6185
- Primer token visible: 10.1 s · total 14.3 s · costo $0.0089

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 0, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

---

## Consumo de tokens por proveedor (5 prompts × 1 voces)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                           | Input | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| -------------------------------- | ----- | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `openai:gpt-6-luna@high`         | 39527 | 5967   | 4176         | 70%            | 6.3 s / 18.2 s                | $0.0008         |
| `google:gemini-3.8-flash@medium` | 44235 | 9118   | 6221         | 68%            | 14.4 s / 19.1 s               | $0.0121         |

## La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                           | Voz             | Turnos | Frases de más (turnos) | Apariciones por frase                                                                                         | Copias | Vivencias |
| -------------------------------- | --------------- | ------ | ---------------------- | ------------------------------------------------------------------------------------------------------------- | ------ | --------- |
| `openai:gpt-6-luna@high`         | divulgador-tech | 5      | 2 (1)                  | «En palabras cortas» 5, «Comencemos 🚀» 4, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0 | 0      | 0         |
| `google:gemini-3.8-flash@medium` | divulgador-tech | 5      | 0 (0)                  | «En palabras cortas» 5, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 2, «¿Construimos algo juntos?» 1 | 0      | 0         |

## Veredicto (juicio humano)

| Modelo                           | Registro cultural (1-5) | Tool calling | Notas |
| -------------------------------- | ----------------------- | ------------ | ----- |
| `openai:gpt-6-luna@high`         |                         |              |       |
| `google:gemini-3.8-flash@medium` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
