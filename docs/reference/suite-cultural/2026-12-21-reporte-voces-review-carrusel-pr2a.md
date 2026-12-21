# Suite de regresión cultural — 2026-12-21

System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), ensamblado por voz de marca (`buildSystemPrompt`).
Modelos: `google:gemini-3.8-flash@medium`.
Corridas por caso: 3.
Voces: `divulgador-tech` (Divulgador tech (el blog del founder)).

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

**DoD de voz de marca:** dos voces distintas deben sonar notoriamente distinto — mismo prompt, mismo modelo, comparar las secciones de voz dentro de cada modelo.

## tool-carrusel-pr-mr (espera tool call)

> Hazme un carrusel para Instagram que explique qué es un Pull Request y en qué se diferencia de un Merge Request, para gente que apenas empieza con git.

### google:gemini-3.8-flash@medium

#### Voz: Divulgador tech (el blog del founder)

##### Corrida 1

Ya te dejé listo el borrador del carrusel para Instagram.

Así estructuré los slides y el copy:

- **Slide 1 (Portada):** Gancho directo para principiantes sobre la duda clásica entre PR y MR.
- **Slide 2 (La analogía):** La cocina de un restaurante, donde el cocinero le pasa su platillo al chef para revisión y visto bueno antes de sacarlo al menú general.
- **Slide 3 y 4:** Explicación técnica clara, dejando el término en inglés con su traducción entre paréntesis: _Pull Request_ (solicitud de extracción en GitHub) vs. _Merge Request_ (solicitud de fusión en GitLab).
- **Slide 5 y Caption:** El cierre con la frase de resumen («En palabras cortas: …») y el llamado a leer la guía completa en tu blog dentro de la serie _Git, Merge & Deploy_.

Puedes revisar el borrador y generar las imágenes de cada lámina cuando quieras.

- ¿Trae lo que pedía (github, gitlab)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Si apenas estás entrando al mundo del desarrollo, seguro ya te topaste con estos dos términos y te entró la duda: ¿cuál es la diferencia entre un Pull Request y un Merge Request?\n\nDesliza para ver la explicación con una analogía sencilla. 👉\n\nEn palabras cortas: hacen exactamente lo mismo, solo cambia la plataforma donde trabajas (GitHub o GitLab).\n\n¿Tienes alguna duda sobre git y flujos de trabajo? Déjamela en los comentarios. \n\nLee la guía completa en el blog: josetejero.com en la serie «Git, Merge & Deploy».",
  "hashtags": [
    "Git",
    "DesarrolloWeb",
    "ProgramacionParaPrincipiantes",
    "GitHub",
    "GitLab",
    "AprenderAProgramar"
  ],
  "imagePrompt": "Una persona joven frente a un escritorio de trabajo moderno con dos pantallas de computadora y una libreta de notas abierta, mirando fijamente la pantalla mientras sostiene una taza de café, plano medio. Con el texto \"Pull Request vs Merge Request: ¿cuál es la diferencia?\" en la parte superior.",
  "network": "instagram",
  "carouselImagePrompts": [
    "Una persona joven frente a un escritorio de trabajo moderno con dos pantallas de computadora y una libreta de notas abierta, mirando fijamente la pantalla mientras sostiene una taza de café, plano medio. Con el texto \"Pull Request vs Merge Request: ¿cuál es la diferencia?\" en la parte superior.",
    "La cocina de un restaurante concurrido donde un cocinero le muestra un plato recién preparado al chef principal para que lo pruebe y dé su visto bueno antes de llevarlo a la mesa de los comensales, encuadre amplio.",
    "Primer plano de un teclado de computadora y una pantalla donde se aprecia una interfaz de revisión de código con líneas resaltadas en verde y rojo, con una persona señalando la pantalla. Con el texto \"Pull Request (solicitud de extracción)\" en la parte superior.",
    "Vista cenital de un escritorio de oficina con una laptop abierta que muestra un flujo de integración continua, un cuaderno de notas y una pluma. Con el texto \"Merge Request (solicitud de fusión)\" en la parte superior.",
    "Un espacio de trabajo limpio y ordenado con una laptop en el centro mostrando dos logotipos conectados por una flecha bidireccional sobre la mesa de madera. Con el texto \"Mismo concepto, distinta plataforma\" en el centro."
  ]
}
```

</details>

- Tokens: input 11070 / output 1595 (razonamiento 844) / total 12665
- Primer token visible: 10.7 s · total 14.0 s · costo $0.0105

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 0, «Lee la guía completa en el blog» 1, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

##### Corrida 2

Ya preparé tu borrador de carrusel para Instagram con la explicación y los prompts para cada slide.

Usé la analogía de la redacción de una revista para explicar el flujo sin tecnicismos y dejé en claro que la diferencia principal entre Pull Request y Merge Request es solo la plataforma que se usa (GitHub vs. GitLab).

Revisa el texto y las descripciones de las imágenes en la tarjeta del borrador; si quieres que ajustemos el enfoque o algún slide, me avisas.

- ¿Trae lo que pedía (github, gitlab)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Escuchas hablar de Pull Request y Merge Request y sientes que te están hablando en otro idioma? Tranquilo, a todos nos pasó al inicio.\n\nImagínate que estás armando una revista con tus amigos. Tú te encargas de escribir un artículo en tu propio cuaderno. Cuando terminas, no vas directo a pegarlo en la revista final: se lo pasas al editor para que lo revise, te deje comentarios, corrija detalles y, si todo se ve bien, lo agregue a la edición que se va a imprimir.\n\nEso es exactamente un Pull Request (solicitud de extracción) o PR:\nEs la forma en que le avisas a tu equipo que terminaste una función en tu rama y les pides que revisen tu código antes de unirlo a la rama principal.\n\n¿Y el Merge Request (solicitud de fusión) o MR?\nHacen exactamente lo mismo. La única diferencia real es la plataforma que utilizas:\n• GitHub y Bitbucket le llaman Pull Request (PR).\n• GitLab le llama Merge Request (MR).\n\nEn el fondo, ambos cumplen el mismo objetivo: cuidar que el código compartido no se rompa y aprender en equipo mediante el code review (revisión de código).\n\nEn palabras cortas: son dos nombres distintos para el mismo proceso de pedir permiso y revisión antes de sumar tus cambios al proyecto central.\n\nLee la guía completa en el blog.",
  "hashtags": [
    "GitParaPrincipiantes",
    "AprenderAProgramar",
    "DesarrolloWeb",
    "Git",
    "GitHub",
    "GitLab"
  ],
  "imagePrompt": "Un desarrollador joven sentado frente a su escritorio con dos pantallas de computadora encendidas donde se ven ventanas de código y diagramas de flujo de trabajo, sosteniendo una taza de café mientras mira la pantalla con expresión curiosa.",
  "network": "instagram",
  "carouselImagePrompts": [
    "Un desarrollador joven sentado frente a su escritorio con dos pantallas de computadora encendidas donde se ven ventanas de código y diagramas de flujo de trabajo, sosteniendo una taza de café mientras mira la pantalla con expresión curiosa.",
    "Una mesa de trabajo colaborativa con planos de diseño, notas adhesivas de colores y una laptop abierta mostrando una interfaz de revisión de documentos en equipo.",
    "Una persona señalando con el dedo una línea específica en una pantalla de computadora portátil mientras otra persona a su lado asiente con una libreta en mano.",
    "Dos logotipos conceptuales o símbolos de ramificaciones y flechas que convergen hacia una línea central sobre un fondo de oficina moderna y despejada.",
    "Un espacio de trabajo ordenado visto desde arriba con una laptop abierta, una libreta con apuntes técnicos y una pluma a un lado."
  ]
}
```

</details>

- Tokens: input 11417 / output 1802 (razonamiento 1092) / total 13219
- Primer token visible: 14.0 s · total 16.1 s · costo $0.0106

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 0, «Lee la guía completa en el blog» 1, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

##### Corrida 3

Ya te dejé armado el borrador del carrusel para Instagram con sus 5 láminas y el texto listo.

Usé la analogía de la cocina para que cualquier persona que apenas va empezando con Git lo entienda al primer golpe de vista, marcando claro que la diferencia de fondo es solo la plataforma (GitHub vs. GitLab).

Échale un ojo al copy y a las propuestas visuales; si quieres moverle algo al orden o ajustar el enfoque, me dices y lo afinamos.

- ¿Trae lo que pedía (github, gitlab)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Si estás dando tus primeros pasos en el mundo del desarrollo, seguro ya te topaste con estos dos términos y te entró la duda de si son cosas distintas o si te estás perdiendo de algo técnico muy avanzado.\n\nLa respuesta rápida: hacen exactamente lo mismo. La única diferencia real es la plataforma que estás usando.\n\n🍳 La analogía de la cocina\n\nImagínate que estás cocinando en equipo para el servicio de un restaurante. Tú preparas una salsa especial en tu propia sartén (tu branch o rama). Antes de vaciarla en la cazuela principal donde está el guiso de todos, le pides al chef encargado que la pruebe, cheque la sal y te dé el visto bueno.\n\nEse momento en el que pides que revisen tu parte antes de mezclarla con el resto es exactamente este proceso.\n\n📌 ¿Qué es un Pull Request (PR)?\n\nEn GitHub decidieron llamarle Pull Request (solicitud de extracción). Le estás diciendo al equipo o al dueño del repositorio: «Hice esta mejora en mi rama, por favor jalen mis cambios para integrarlos al proyecto principal». Es el espacio donde se hace el code review (revisión de código), se dejan comentarios y se aprueba el trabajo.\n\n📌 ¿Qué es un Merge Request (MR)?\n\nEn GitLab prefirieron nombrar la acción final y le pusieron Merge Request (solicitud de fusión). El objetivo y la mecánica son idénticos: le pides al equipo que revise tu trabajo para fusionarlo con la rama principal.\n\nMisma idea, diferente herramienta: si trabajas en GitHub hablas de PR; si usas GitLab hablas de MR.\n\nEn palabras cortas: Ambos son el filtro de seguridad donde tu equipo revisa y aprueba tus cambios antes de unirlos al proyecto principal.\n\nLee la guía completa en el blog.",
  "hashtags": ["git", "github", "gitlab", "desarrolloweb", "programacion", "aprenderaprogramar"],
  "imagePrompt": "Un desarrollador joven sentado frente a su laptop en un escritorio de madera, mirando la pantalla con gesto pensativo mientras sostiene una taza de café, plano medio.",
  "network": "instagram",
  "carouselImagePrompts": [
    "Un desarrollador joven sentado frente a su laptop en un escritorio de madera, mirando la pantalla con gesto pensativo mientras sostiene una taza de café, plano medio.",
    "Dos personas en una cocina; un cocinero le extiende una cuchara con salsa a la chef principal para que la pruebe y dé su aprobación antes de servirla, plano medio.",
    "Primer plano de las manos de una persona sobre el teclado de una laptop, con la pantalla mostrando una interfaz gráfica con ramas y líneas de código convergiendo.",
    "Dos pantallas de computadora colocadas una al lado de la otra en un escritorio de trabajo, mostrando interfaces de plataformas colaborativas de código.",
    "El desarrollador joven en su escritorio, sonriendo con alivio y mirando la pantalla de su laptop tras resolver su duda, plano medio."
  ]
}
```

</details>

- Tokens: input 13440 / output 3907 (razonamiento 3134) / total 17347
- Primer token visible: 30.6 s · total 33.5 s · costo $0.0196

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 0, «Lee la guía completa en el blog» 1, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

---

## Consumo de tokens por proveedor (1 prompts × 1 voces)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                           | Input | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| -------------------------------- | ----- | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `google:gemini-3.8-flash@medium` | 35927 | 7304   | 5070         | 69%            | 14.0 s / 30.6 s               | $0.0135         |

## La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                           | Voz             | Turnos | Frases de más (turnos) | Apariciones por frase                                                                                         | Copias | Vivencias |
| -------------------------------- | --------------- | ------ | ---------------------- | ------------------------------------------------------------------------------------------------------------- | ------ | --------- |
| `google:gemini-3.8-flash@medium` | divulgador-tech | 3      | 0 (0)                  | «En palabras cortas» 3, «Comencemos 🚀» 0, «Lee la guía completa en el blog» 3, «¿Construimos algo juntos?» 0 | 0      | 0         |

## Veredicto (juicio humano)

| Modelo                           | Registro cultural (1-5) | Tool calling | Notas |
| -------------------------------- | ----------------------- | ------------ | ----- |
| `google:gemini-3.8-flash@medium` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
