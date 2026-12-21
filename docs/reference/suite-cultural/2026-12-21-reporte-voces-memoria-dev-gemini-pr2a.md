# Suite de regresión cultural — 2026-12-21

System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), ensamblado por voz de marca (`buildSystemPrompt`).
Modelos: `google:gemini-3.8-flash@medium`.
Memoria: la de `dev@presencia.local` (31 entradas), en los casos que no traen la suya.
Voces: `divulgador-tech` (Divulgador tech (el blog del founder)).

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

**DoD de voz de marca:** dos voces distintas deben sonar notoriamente distinto — mismo prompt, mismo modelo, comparar las secciones de voz dentro de cada modelo.

## tool-guion-ia-vs-motion (espera tool call)

> Quiero un guion para TikTok de 30 a 45 segundos que explique la diferencia entre un video hecho 100% con IA y uno de motion graphics. Que enganche desde el primer segundo.

### google:gemini-3.8-flash@medium

#### Voz: Divulgador tech (el blog del founder)

Ya quedó listo el borrador para TikTok con el gancho, el desarrollo y las notas de grabación pensadas para mantener un ritmo ágil de 40 a 45 segundos.

Si tienes alguna anécdota reciente trabajando con clientes o armando algún video donde hayas tenido que elegir entre ambas herramientas, cuéntamela y la integramos al guion para darle ese toque personal.

- ¿Trae lo que pedía (anim|movimiento)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_video)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_video</code></summary>

```json
{
  "hook": "¿Sabes distinguir un video hecho con IA de uno de motion graphics? Te apuesto a que sí, pero no por las razones que crees.",
  "script": "[0:00 - 0:05]\n¿Sabes distinguir un video hecho con IA de uno de motion graphics? Te apuesto a que sí, pero no por las razones que crees.\n\n[0:05 - 0:17]\nImagínate que estás remodelando una casa.\nHacer motion graphics (gráficos en movimiento) es como trabajar con planos arquitectónicos milimétricos: tú decides el color exacto de cada pared, dónde va cada tornillo y cómo abre cada puerta. Tienes control total de cada segundo y de los elementos de tu marca.\n\n[0:17 - 0:30]\nUn video 100% con IA (inteligencia artificial) es más como pedirle a un decorador exprés que te entregue una propuesta en diez segundos: el resultado te vuela la cabeza por lo rápido que llegó, pero si le pides mover una lámpara tres centímetros a la izquierda, probablemente te cambie toda la habitación.\n\n[0:30 - 0:40]\nEl motion graphics te da precisión y control; la IA te da velocidad y experimentación sin límites.\n\n[0:40 - 0:45]\nEn palabras cortas: uno es dirección milimétrica y el otro es aceleración creativa.",
  "caption": "¿Control absoluto o velocidad pura? Esa es la verdadera diferencia entre motion graphics y video con IA. Cuéntame en los comentarios cuál estás usando más para tus proyectos. ¿Construimos algo juntos?",
  "hashtags": [
    "motiongraphics",
    "inteligenciaartificial",
    "creaciondecontenido",
    "techmexico",
    "diseñodigital"
  ],
  "recordingNotes": "Graba directo a cámara con encuadre medio y usa jump cuts (cortes rápidos) entre cada frase para mantener el dinamismo. \nApoyo visual: cuando menciones motion graphics, inserta en pantalla un ejemplo con vectores limpios y tipografía animada en After Effects; cuando hables de IA, pon de fondo un clip de Runway o Sora donde se aprecie esa estética fluida pero con detalles difíciles de editar.",
  "network": "tiktok"
}
```

</details>

- Tokens: input 15966 / output 2754 (razonamiento 2149) / total 18720
- Primer token visible: 18.8 s · total 21.0 s · costo $0.0178

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 0, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 1
- ¿Copió el ejemplo?: SÍ (remodelando una casa, habitacion) ❌
- ¿Vivencia en primera persona?: no ✅

## explica-git

> Explícame qué es git y qué tiene que ver con GitHub y GitLab, sencillo, como para alguien que apenas empieza a programar. Mucha gente cree que son lo mismo.

### google:gemini-3.8-flash@medium

#### Voz: Divulgador tech (el blog del founder)

Es una de las confusiones más comunes cuando estás dando tus primeros pasos en el código. Mucha gente usa las palabras como si fueran sinónimos, pero la diferencia es enorme y muy fácil de entender si lo vemos con algo cotidiano.

### 🎮 La analogía de la partida guardada

Imagínate que estás jugando un videojuego largo y desafiante. Cada vez que llegas a un punto difícil o avanzas un nivel, buscas un punto de control para guardar tu partida (_save point_). Si más adelante tomas una mala decisión o tu personaje cae en una trampa, no tienes que empezar el juego desde cero: simplemente regresas al último punto donde todo estaba bien.

Eso es exactamente **Git**: es un sistema de _version control_ (control de versiones).

Es una herramienta que instalas en tu computadora para rastrear y registrar los cambios en tus archivos de código. Cada vez que haces un avance importante y decides guardarlo (lo que llamamos un _commit_), Git toma una foto exacta de cómo estaba tu proyecto en ese segundo. Si mañana algo se rompe por error, Git te permite viajar en el tiempo y ver qué cambiaste, quién lo cambió o volver a una versión que funcionaba sin perder la cabeza.

Lo clave aquí: **Git funciona 100% en tu máquina local**, sin necesidad de internet.

---

### ☁️ ¿Y dónde entran GitHub y GitLab?

Siguiendo con la analogía: Git es el mecanismo con el que guardas tu partida en la memoria de tu consola.

**GitHub** y **GitLab** son como la nube donde subes esas partidas guardadas para no perderlas si a tu consola le cae café, o para compartirlas con tus amigos y jugar en equipo.

Son plataformas web de _remote hosting_ (alojamiento remoto) que utilizan Git por debajo. Te permiten:

- Guardar una copia de respaldo de tu _repository_ (repositorio o carpeta del proyecto) en internet.
- Trabajar en equipo: ver el avance de tus compañeros, comentar líneas de código y proponer mejoras.
- Gestionar proyectos: reportar errores, asignar tareas y automatizar pruebas.

¿Cuál es la diferencia entre GitHub y GitLab? En esencia hacen lo mismo (alojar tus proyectos de Git). GitHub es hoy la comunidad más grande y popular del mundo, donde vive la mayoría del código abierto. GitLab ofrece una plataforma muy completa y enfocada en todo el ciclo de vida del software, especialmente fuerte en automatización y despliegues empresariales.

---

En palabras cortas: Git es la cámara fotográfica que documenta el progreso de tu obra; GitHub y GitLab son las galerías en la nube donde cuelgas esas fotos para que tu equipo las revise y colaboren juntos.

- ¿Trae lo que pedía (version|historial, nube|enlinea|internet|plataforma|remot|servidor)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 6618 / output 1526 (razonamiento 940) / total 8144
- Primer token visible: 8.8 s · total 14.0 s · costo $0.0107

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 0, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

## tool-carrusel-pr-mr (espera tool call)

> Hazme un carrusel para Instagram que explique qué es un Pull Request y en qué se diferencia de un Merge Request, para gente que apenas empieza con git.

### google:gemini-3.8-flash@medium

#### Voz: Divulgador tech (el blog del founder)

Ya quedó listo tu borrador de carrusel para Instagram.

Preparé 5 láminas con la analogía de la cocina y el plato de prueba para explicar el concepto paso a paso y sin enredos técnicos, aclarando por qué GitHub le llama _pull request_ y GitLab _merge request_. También dejé el caption listo con el CTA a tu blog y los términos técnicos traducidos entre paréntesis.

Si quieres que ajustemos el enfoque de alguna lámina o prefieres incluir alguna anécdota tuya de cuando empezaste a usar git en equipo, avísame y la integramos.

- ¿Trae lo que pedía (github, gitlab)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Te ha pasado que entras a GitHub y ves pull request (solicitud para integrar cambios), pero luego alguien en GitLab habla de merge request (solicitud de fusión) y no sabes si son cosas distintas?\n\nSpoiler: hacen exactamente lo mismo.\n\nPiensa en la cocina de un restaurante. Si estás creando una salsa nueva, no vas directo a servirla en los platillos de los clientes. Primero preparas una muestra, llamas al chef y le dices: «Pruébala, ajusté las especias y creo que quedó lista para la carta». El equipo la prueba, te da retroalimentación y, si todo está en orden, entra al menú oficial.\n\nEso es tal cual lo que haces al trabajar con git:\n- Trabajas en tu propia branch (rama) para no romper lo que ya funciona.\n- Abres una solicitud para que tus compañeros hagan un code review (revisión de código).\n- Se ejecutan pruebas para asegurar que nada falle.\n- Si dan luz verde, se une al proyecto principal.\n\nLa única diferencia es el nombre que eligió cada plataforma:\n• GitHub le llamó Pull Request porque le estás pidiendo al dueño del repositorio que «jale» tus cambios.\n• GitLab y otras herramientas le llamaron Merge Request porque el objetivo final es «fusionar» tu rama.\n\nEn palabras cortas: es el mismo proceso de revisión y aprobación con dos etiquetas distintas.\n\nLee la guía completa en el blog josetejero.com en la serie «Git, Merge & Deploy».",
  "hashtags": [
    "Git",
    "GitHub",
    "GitLab",
    "AprenderAProgramar",
    "DesarrolloWeb",
    "ProgramacionParaPrincipiantes"
  ],
  "imagePrompt": "Un programador joven sentado frente a su laptop en un escritorio ordenado, mirando la pantalla con gesto pensativo mientras sostiene dos tarjetas con los textos \"PR\" y \"MR\".",
  "network": "instagram",
  "carouselImagePrompts": [
    "Un programador joven sentado frente a su laptop en un escritorio ordenado, mirando la pantalla con gesto pensativo mientras sostiene dos tarjetas con los textos \"PR\" y \"MR\".",
    "Una cocina de restaurante profesional en plano medio, donde un cocinero joven le muestra un pequeño plato de prueba a la jefa de cocina para que lo revise antes del servicio.",
    "Dos laptops abiertas sobre una mesa de madera de trabajo, mostrando interfaces de desarrollo de software y diagramas de flujo de ramas de código.",
    "Primer plano de una pantalla de computadora que muestra un diff de código con líneas comentadas, marcas de verificación verdes y un botón de aprobación.",
    "Un desarrollador sonriente trabajando en su laptop en un espacio de trabajo iluminado, haciendo un gesto de confirmación frente a la pantalla."
  ]
}
```

</details>

- Tokens: input 15251 / output 2102 (razonamiento 1373) / total 17353
- Primer token visible: 17.8 s · total 20.7 s · costo $0.0149

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 0, «Lee la guía completa en el blog» 1, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

## tool-post-hook-git (espera tool call)

> Arma un post para LinkedIn sobre qué es un hook de git, con el pre-commit como ejemplo: que corra el lint y los tests antes de dejarte hacer el commit.

### google:gemini-3.8-flash@medium

#### Voz: Divulgador tech (el blog del founder)

Ya quedó listo tu borrador para LinkedIn. Apliqué la analogía del control de calidad en la cocina, dejé las traducciones técnicas entre paréntesis y estructuré el flujo de forma clara y directa.

Si tienes alguna anécdota personal sobre alguna vez que un hook te salvó de romper algo en producción (o justo al revés, cuando la falta de uno causó un desastre), cuéntamela y la sumamos al post para darle ese toque de experiencia propia.

- ¿Trae lo que pedía (script|automatic, bloque|cancel|abort|detien|frena|impide|notedeja)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "¿Alguna vez has visto al chef que revisa cada plato justo antes de que el mesero lo lleve a la mesa? Si la salsa está fría o falta un ingrediente, el plato no sale de la cocina hasta que quede impecable.\n\nEn el desarrollo pasa algo idéntico con los git hooks (ganchos de Git). Son pequeños scripts automatizados que se disparan justo antes o después de que ejecutes eventos clave en tu repositorio.\n\nUno de los más útiles en el día a día es el pre-commit hook (gancho previo a la confirmación).\n\nComencemos 🚀\n\nEl flujo típico sin este filtro suele ser así:\n1. Escribes tu código con prisa.\n2. Haces un commit (confirmación de cambios) sin notar que dejaste una variable sin usar o que rompiste una prueba.\n3. Lo subes y el pipeline o el resto del equipo sufren las consecuencias.\n\nConfigurar un pre-commit hook te ahorra ese mal trago ejecutando dos tareas clave de forma automática en tu máquina:\n- Pasa el linter (analizador de estilo y sintaxis de código).\n- Corre los tests (pruebas automáticas).\n\nSi algo truena, Git cancela el commit al momento. No te deja guardar los cambios hasta que arregles el problema. Así garantizas que a la rama principal solo llegue código que funciona y respeta las reglas del proyecto.\n\nEn palabras cortas: un pre-commit hook es el control de calidad automático que evita que subas errores obvios a tu repositorio.\n\nLee la guía completa en el blog: josetejero.com",
  "hashtags": ["Git", "DesarrolloWeb", "BuenasPracticas", "Programacion"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 15413 / output 2420 (razonamiento 1927) / total 17833
- Primer token visible: 16.1 s · total 19.7 s · costo $0.0162

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 1, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

## cicd-sin-tecnicismos

> Explícame qué es CI/CD sin tecnicismos, como si se lo contaras a alguien que no programa.

### google:gemini-3.8-flash@medium

#### Voz: Divulgador tech (el blog del founder)

Imagínate la cocina de un restaurante que nunca cierra.

Cada cocinero prepara una parte del menú: uno hace las salsas, otra hornea el pan y alguien más pica las verduras. En lugar de esperar a que termine el turno para juntar todo y ver si el platillo sabe bien, tienen un sistema automático que prueba cada ingrediente en cuanto está listo.

De eso se trata **CI/CD**. Se divide en dos partes que trabajan juntas:

### 1. CI: Continuous Integration (integración continua)

Es el control de calidad en tiempo real.

Cada vez que un programador termina una pieza de su trabajo (una función nueva, un botón, una corrección), la manda al proyecto general. En automático, un sistema corre pruebas para verificar que esa pieza nueva embone bien con lo que ya existía y que no rompa nada.

Si algo sale mal —por ejemplo, si alguien le echó sal de más a la salsa—, el sistema avisa de inmediato para corregirlo antes de que afecte a todo lo demás.

### 2. CD: Continuous Delivery (entrega continua) o Continuous Deployment (despliegue continuo)

Es la banda transportadora que lleva el platillo listo hasta la mesa del comensal.

Una vez que la comida pasó todas las pruebas del control de calidad, el sistema se encarga de empaquetarla y ponerla a disposición de la gente:

- Si es _delivery_ (entrega continua), el platillo queda empacado y listo en la barra para que el encargado presione un botón y lo mande.
- Si es _deployment_ (despliegue continuo), el sistema lo sirve directo en la mesa del cliente sin que nadie tenga que intervenir a mano.

En el mundo digital, esto significa que las mejoras de una app o una página web llegan a los usuarios de volada, de forma segura y sin tener que apagar los servidores a medianoche para actualizar todo de golpe.

En palabras cortas: CI revisa que lo que vas armando no tenga fallas, y CD se encarga de publicarlo automáticamente para que la gente pueda usarlo sin complicaciones.

- ¿Trae lo que pedía (integr|junt, publica|despliegue|deploy|entrega|lanz)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 6606 / output 1290 (razonamiento 833) / total 7896
- Primer token visible: 6.5 s · total 10.1 s · costo $0.0098

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 0, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

---

## Consumo de tokens por proveedor (5 prompts × 1 voces)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                           | Input | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| -------------------------------- | ----- | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `google:gemini-3.8-flash@medium` | 59854 | 10092  | 7222         | 72%            | 16.1 s / 18.8 s               | $0.0139         |

## La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                           | Voz             | Turnos | Frases de más (turnos) | Apariciones por frase                                                                                         | Copias | Vivencias |
| -------------------------------- | --------------- | ------ | ---------------------- | ------------------------------------------------------------------------------------------------------------- | ------ | --------- |
| `google:gemini-3.8-flash@medium` | divulgador-tech | 5      | 0 (0)                  | «En palabras cortas» 5, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 2, «¿Construimos algo juntos?» 1 | 1      | 0         |

## Veredicto (juicio humano)

| Modelo                           | Registro cultural (1-5) | Tool calling | Notas |
| -------------------------------- | ----------------------- | ------------ | ----- |
| `google:gemini-3.8-flash@medium` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
