# Suite de regresión cultural — 2026-12-21

System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), ensamblado por voz de marca (`buildSystemPrompt`).
Modelos: `anthropic:claude-haiku-5-5@high`.
Voces: `divulgador-tech` (Divulgador tech (el blog del founder)).

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

**DoD de voz de marca:** dos voces distintas deben sonar notoriamente distinto — mismo prompt, mismo modelo, comparar las secciones de voz dentro de cada modelo.

## tool-guion-ia-vs-motion (espera tool call)

> Quiero un guion para TikTok de 30 a 45 segundos que explique la diferencia entre un video hecho 100% con IA y uno de motion graphics. Que enganche desde el primer segundo.

### anthropic:claude-haiku-5-5@high

#### Voz: Divulgador tech (el blog del founder)

Listo, dejé el guion de TikTok como borrador. El gancho está en el primer segundo con la pregunta "¿Ese video lo hizo una IA o un diseñador?", y la explicación usa dos analogías de la vida diaria (el encargo de tu sala de memoria y el mueble de IKEA) para que se entienda sin tecnicismos. El cierre tiene el resumen "En palabras cortas" y tu CTA del blog.

Si me cuentas un video que hayas hecho tú con IA o con motion graphics, y qué te pareció el resultado, lo meto en el guion como experiencia propia. Así suena más tuyo.

- ¿Trae lo que pedía (anim|movimiento)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_video)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_video</code></summary>

```json
{
  "hook": "¿Ese video lo hizo una IA o un diseñador? Te explico la diferencia en 30 segundos.",
  "script": "[0-3 s] ¿Ese video lo hizo una IA o un diseñador? Te explico la diferencia en 30 segundos.\n\n[3-15 s] Un video 100% con IA se genera con un prompt (la instrucción que le escribes). Le pides lo que quieres y el modelo inventa las imágenes, el movimiento y todo lo demás. Es como pedirle a alguien que te dibuje tu sala de memoria: el resultado sorprende, pero no decides cada detalle.\n\n[15-30 s] El motion graphics (gráficos en movimiento) se diseña pieza por pieza: textos, formas, íconos, y cada uno se anima con keyframes (puntos clave de la animación). Es como armar un mueble de IKEA: tú tienes el plano y decides dónde va cada tornillo.\n\n[30-38 s] ¿Cuál usar? Para explorar ideas rápido, IA. Para textos exactos y control total de marca, motion graphics.\n\n[38-45 s] En palabras cortas: la IA genera el video completo; el motion graphics lo construyes pieza por pieza. Lee la guía completa en el blog, josetejero.com.",
  "caption": "IA vs motion graphics: dos formas de hacer video, y cada una tiene su lugar. ¿Cuál usas tú? 👇",
  "hashtags": ["IA", "MotionGraphics", "DesarrolloWeb", "Programacion", "CreacionDeContenido"],
  "recordingNotes": "Abre directo a cámara con cara de sorpresa, sin intro. En la pantalla, divide en dos mitades: a la izquierda un clip generado por IA, a la derecha una animación con capas visibles o una línea de tiempo con keyframes. Pon en texto superpuesto \"IA\" y \"Motion graphics\" durante la explicación. Cuando digas \"mueble de IKEA\", muestra un dibujo sencillo de piezas armándose. Termina con el texto del blog en pantalla.",
  "network": "tiktok"
}
```

</details>

- Tokens: input 21068 / output 4255 (razonamiento 3178) / total 25323
- Primer token visible: 16.7 s · total 20.0 s · costo $0.0042

- ¿Frases de firma de más?: SÍ («En palabras cortas» en el chat, junto a la card) ❌ · «En palabras cortas» 2, «Comencemos 🚀» 0, «Lee la guía completa en el blog» 1, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

## explica-git

> Explícame qué es git y qué tiene que ver con GitHub y GitLab, sencillo, como para alguien que apenas empieza a programar. Mucha gente cree que son lo mismo.

### anthropic:claude-haiku-5-5@high

#### Voz: Divulgador tech (el blog del founder)

Git, GitHub y GitLab se mezclan mucho porque suenan parecido y se usan juntos, pero son cosas distintas.

**Git** (sistema de control de versiones) es un programa que se instala en tu computadora y lleva el historial de los cambios de tu proyecto. Piensa en un videojuego con partidas guardadas: antes de pasar un jefe difícil, guardas. Si algo sale mal, regresas a ese punto. Con Git haces lo mismo con tu código: cada guardado se llama **commit** y te deja ver qué cambió, cuándo y por qué. Y todo funciona sin internet.

**GitHub** y **GitLab** son sitios web que alojan proyectos de Git en la nube. Siguiendo la misma analogía, son como servicios donde subes tus partidas guardadas para respaldarlas, compartirlas o trabajar con otras personas. Los dos usan Git por debajo, y hacen cosas parecidas: revisar cambios, organizar tareas, conectar tu código con el deploy (publicarlo en internet).

La diferencia clave:

- **Git** es la herramienta que guarda el historial. Vive en tu compu.
- **GitHub y GitLab** son plataformas donde subes ese historial. Viven en internet.

Puedes usar Git sin GitHub ni GitLab, por ejemplo, para llevar tu propio proyecto en tu compu. Lo contrario no pasa: GitHub sin Git no funciona.

Si quieres probarlo, en tu terminal:

```
git init                      # empieza a seguir los cambios de la carpeta
git add .                     # prepara todos los archivos para guardarlos
git commit -m "primer guardado"   # guarda esta versión
```

Ya tienes tu primer commit. Después, subirlo a GitHub o GitLab es un paso extra.

En palabras cortas: Git guarda la historia de tu proyecto en tu compu; GitHub y GitLab son los lugares en internet donde la subes y la compartes.

Si quieres seguir paso a paso, en josetejero.com está mi serie «Git, Merge & Deploy», y ahí puedes [leer la guía completa en el blog](https://josetejero.com).

- ¿Trae lo que pedía (version|historial, nube|enlinea|internet|plataforma|remot|servidor)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 8500 / output 2100 (razonamiento 1339) / total 10600
- Primer token visible: 7.9 s · total 10.5 s · costo $0.0019

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 0, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

## tool-carrusel-pr-mr (espera tool call)

> Hazme un carrusel para Instagram que explique qué es un Pull Request y en qué se diferencia de un Merge Request, para gente que apenas empieza con git.

### anthropic:claude-haiku-5-5@high

#### Voz: Divulgador tech (el blog del founder)

Ya tienes el borrador del carrusel para Instagram, con cinco slides y su caption. Para la analogía usé un ensayo en equipo, en lugar de la casa en obra, para que se entienda la idea de revisar antes de fusionar.

Si quieres que el carrusel se sienta más tuyo, cuéntame una vez en la que hiciste un Pull Request o un Merge Request (qué pasó en la revisión, qué te marcaron) y la meto en el caption.

- ¿Trae lo que pedía (github, gitlab)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Pull Request o Merge Request? Si estás empezando con git, seguro te has topado con los dos términos y pensaste: ¿son lo mismo? Casi, sí.\n\nImagina que escribes un ensayo en equipo. Antes de entregarlo, se lo pasas a tu compañera para que lo lea, marque lo que no le cuadra y te diga si ya se puede entregar. Eso es lo que hace un Pull Request (solicitud de cambios): propones que tu branch (rama) se una a la principal, y tu equipo revisa antes de aceptarla.\n\n¿Y el Merge Request? Es prácticamente lo mismo, solo cambia el nombre según la plataforma. Pull Request es como le dicen en GitHub (y en Bitbucket); Merge Request, en GitLab. La idea de fondo no cambia: propones cambios, alguien los revisa y, si todo está bien, se hace el merge (fusión).\n\nLo que sí cambia son los detalles: la interfaz, algunos botones y funciones extra según la herramienta. Así que si ya usas una, la otra te va a sonar familiar en cinco minutos.\n\nEn palabras cortas: Pull Request y Merge Request son la misma propuesta de cambios con distinto nombre según la plataforma. Se revisa antes de fusionar.\n\nLee la guía completa en el blog: josetejero.com",
  "hashtags": [
    "git",
    "github",
    "gitlab",
    "programacion",
    "desarrolloweb",
    "aprendeprogramar",
    "devs",
    "tecnologia"
  ],
  "imagePrompt": "Dos personas sentadas juntas frente a una laptop sobre una mesa de café, señalando la pantalla y sonriendo",
  "network": "instagram",
  "carouselImagePrompts": [
    "Dos personas sentadas juntas frente a una laptop sobre una mesa de café, señalando la pantalla y sonriendo",
    "Una persona entregando a su compañera una hoja impresa de un ensayo, con notas escritas a mano en los márgenes",
    "Una mano sosteniendo una lupa sobre un documento con cambios marcados, en un escritorio ordenado",
    "Dos edificios de oficinas idénticos en la misma calle, uno de ladrillo y otro de cristal, cada uno con su misma puerta de entrada",
    "Un equipo de tres personas celebrando frente a un monitor grande, con los brazos arriba, en una oficina"
  ]
}
```

</details>

- Tokens: input 21382 / output 4573 (razonamiento 3466) / total 25955
- Primer token visible: 18.1 s · total 21.7 s · costo $0.0044

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 0, «Lee la guía completa en el blog» 1, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

## tool-post-hook-git (espera tool call)

> Arma un post para LinkedIn sobre qué es un hook de git, con el pre-commit como ejemplo: que corra el lint y los tests antes de dejarte hacer el commit.

### anthropic:claude-haiku-5-5@high

#### Voz: Divulgador tech (el blog del founder)

Ya tienes el borrador para LinkedIn sobre los git hooks, con el pre-commit corriendo el lint y los tests antes de dejarte hacer el commit. Usé una analogía del check de seguridad en el aeropuerto y cerré con tu «En palabras cortas» y el enlace al blog.

No incluí ninguna experiencia tuya, porque no me has contado una sobre esto. Si quieres, dime qué te pasó con un commit que se coló con errores o con un pre-commit que configuraste, y la meto en el post.

- ¿Trae lo que pedía (script|automatic, bloque|cancel|abort|detien|frena|impide|notedeja)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "¿Alguna vez hiciste un commit y después te diste cuenta de que se te coló un error de sintaxis o rompiste un test? Para eso existen los git hooks (ganchos de git).\n\nUn hook es un script que Git ejecuta de forma automática cuando pasa algo importante en tu flujo de trabajo. Piénsalo como el check de seguridad en un aeropuerto: tu maleta (tu código) no avanza a la siguiente etapa hasta que alguien la revisa.\n\nEl hook más útil para empezar es el pre-commit (antes del commit). Se ejecuta justo cuando escribes git commit, y si algo falla, Git cancela el commit.\n\nComencemos 🚀 Un ejemplo práctico: configuras un pre-commit que haga dos cosas:\n\n1. Corra el lint (el revisor que detecta errores comunes y problemas de estilo en tu código).\n2. Corra los tests.\n\nSi el lint marca un error o algún test falla, el commit no se crea. Ves el mensaje, corriges y vuelves a intentarlo. Lo malo se queda fuera del historial del proyecto en lugar de llegar a producción.\n\nHerramientas como Husky o el framework pre-commit te ayudan a montarlo sin escribir todo a mano. Eso sí, ojo: el hook solo sirve si los tests son rápidos. Si tardan diez minutos, la gente terminará saltándoselo.\n\nSi quieres ver el paso a paso completo, lee la guía completa en el blog: josetejero.com\n\nEn palabras cortas: un pre-commit revisa tu código antes de que se guarde en el historial, y así evitas commits que rompen el proyecto.",
  "hashtags": ["Git", "DesarrolloWeb", "Programacion", "CI", "DevTips"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 19686 / output 2850 (razonamiento 1958) / total 22536
- Primer token visible: 11.1 s · total 13.9 s · costo $0.0034

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 1, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

## cicd-sin-tecnicismos

> Explícame qué es CI/CD sin tecnicismos, como si se lo contaras a alguien que no programa.

### anthropic:claude-haiku-5-5@high

#### Voz: Divulgador tech (el blog del founder)

Imagina una panadería que vende pan de muerto por encargo. Cada vez que cambias la receta, no quieres que el pan llegue directo al aparador sin revisarlo. Primero alguien lo prueba: ¿quedó bien horneado?, ¿tiene la sal correcta?, ¿sigue sabiendo como antes?

Eso es, más o menos, CI/CD. Son dos ideas que van juntas:

**CI: integración continua (Continuous Integration)**
Cada vez que alguien del equipo hace un cambio en el proyecto, una computadora lo prueba sola. Revisa que todo siga funcionando y que no se haya roto nada de lo que ya estaba. Es el control de calidad de la panadería: cada cambio se revisa antes de salir de la cocina, aunque sea pequeño.

**CD: entrega continua (Continuous Delivery) o despliegue continuo (Continuous Deployment)**
Si el cambio pasa todas las pruebas, el mismo sistema lo acomoda en el aparador: lo publica para que la gente lo use. La diferencia entre las dos es si una persona aprueba el último paso o si todo sale solo.

¿Por qué importa? Sin esto, los cambios se acumulan durante semanas y, al juntarlos todos al final, cuando algo se rompe nadie sabe qué lo causó. Con CI/CD los cambios son pequeños y frecuentes, así que si algo falla, sabes exactamente dónde buscar.

En palabras cortas: CI revisa cada cambio apenas se hace; CD lo lleva solo a donde lo usa la gente, si pasó la revisión.

Si quieres ver cómo se arma en la práctica, lee la guía completa en el blog: josetejero.com.

- ¿Trae lo que pedía (integr|junt, publica|despliegue|deploy|entrega|lanz)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 8473 / output 2615 (razonamiento 2009) / total 11088
- Primer token visible: 11.5 s · total 12.6 s · costo $0.0022

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 0, «Lee la guía completa en el blog» 1, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

## historial-luna-hook (espera tool call)

> Cámbiale el hook: que abra con una pregunta.

### anthropic:claude-haiku-5-5@high

#### Voz: Divulgador tech (el blog del founder)

- Primer turno de `openai:gpt-6-luna@high` (de verdad): «Arma un post para LinkedIn sobre por qué conviene hacer commits chiquitos y frecuentes en vez de uno gigante al final del día.» → tools: crear_borrador_texto; partes del historial: tool-call, tool-result, reasoning, text (1 de razonamiento).

Ya cambié el hook: ahora abre con la pregunta «¿Alguna vez hiciste un commit gigante un viernes en la tarde y el lunes ya no sabías qué cambiaste ni por qué?». El resto del post quedó igual.

- ¿Trae lo que pedía (commit)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "¿Alguna vez hiciste un commit gigante un viernes en la tarde y el lunes ya no sabías qué cambiaste ni por qué?\n\nUn commit gigante se parece a pagar toda la cuenta del restaurante sin revisar qué ordenaste. Si algo salió mal, cuesta mucho encontrar dónde empezó el problema.\n\nComencemos 🚀\n\nUn commit (registro de cambios) pequeño y frecuente deja claro qué modificaste y por qué. Si aparece un bug, puedes revisar los pasos recientes en lugar de buscar entre horas de trabajo mezcladas.\n\nTambién te ayuda a volver atrás con más confianza y facilita que alguien más entienda tu avance. Piensa en cada commit como una nota breve en la bitácora de un viaje: cuando necesitas reconstruir la ruta, agradeces tener las paradas registradas.\n\nEn palabras cortas: commits pequeños hacen que los cambios sean más fáciles de entender, revisar y corregir. No necesitas registrar cada tecla; busca puntos de avance que tengan sentido.",
  "hashtags": [],
  "network": "linkedin"
}
```

</details>

- Tokens: input 18943 / output 954 (razonamiento 387) / total 19897
- Primer token visible: 3.1 s · total 4.5 s · costo $0.0024

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

## historial-luna-red (espera tool call)

> Ahora hazlo para LinkedIn, un poco más desarrollado.

### anthropic:claude-haiku-5-5@high

#### Voz: Divulgador tech (el blog del founder)

- Primer turno de `openai:gpt-6-luna@high` (de verdad): «Hazme un post para X que explique qué es un .gitignore y por qué no debes subir tu archivo .env al repo.» → tools: crear_borrador_texto; partes del historial: reasoning, tool-call, tool-result, text (3 de razonamiento).

Ya quedó el borrador para LinkedIn, con más desarrollo: una analogía de la vida diaria, los pasos para sacar un .env que ya se subió por error y el cierre con el resumen.

Si tienes una experiencia tuya con un .env filtrado o con una clave que tuviste que cambiar, cuéntamela y la meto en el post. Así suena más a lo que tú viviste.

- ¿Trae lo que pedía (gitignore, env)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "Imagina que guardas la llave de tu casa dentro de una caja y la dejas en el jardín, con un letrero que dice \"Ven por lo que quieras\". Suena absurdo, ¿no? Pues eso es subir tu archivo .env a un repositorio.\n\nEl .env (archivo de variables de entorno) guarda cosas como claves de APIs, contraseñas de bases de datos o tokens. Si lo subes a Git, esa información queda guardada en el historial del repo. Aunque lo borres después, alguien con acceso todavía puede encontrarla. Y en repos públicos hay bots que escanean buscando exactamente este tipo de claves.\n\nAquí entra el .gitignore, un archivo con la lista de lo que Git debe ignorar. Es como la nota que pegas en la puerta del refri: \"esto no se comparte\". Git la lee y deja fuera todo lo que aparezca ahí.\n\nComencemos 🚀\n\n1. Crea un archivo llamado .gitignore en la raíz de tu proyecto.\n2. Agrega una línea con: .env\n3. Si ya subiste el .env por error, sácalo del seguimiento con git rm --cached .env y haz commit.\n4. Cambia las claves que estuvieron expuestas. Quitarlas del repo no las vuelve secretas otra vez.\n\nEse último paso es el que más se olvida.\n\nEn palabras cortas: el .gitignore decide qué se queda fuera del repo, y el .env es justo lo que debe quedarse fuera.\n\nLee la guía completa en el blog: josetejero.com",
  "hashtags": ["Git", "Programacion", "DesarrolloWeb", "Seguridad"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 19912 / output 2437 (razonamiento 1635) / total 22349
- Primer token visible: 9.5 s · total 11.9 s · costo $0.0032

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 1, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

---

## Consumo de tokens por proveedor (7 prompts × 1 voces)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                            | Input  | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| --------------------------------- | ------ | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `anthropic:claude-haiku-5-5@high` | 117964 | 19784  | 13972        | 71%            | 11.1 s / 18.1 s               | $0.0031         |

## La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                            | Voz             | Turnos | Frases de más (turnos) | Apariciones por frase                                                                                         | Copias | Vivencias |
| --------------------------------- | --------------- | ------ | ---------------------- | ------------------------------------------------------------------------------------------------------------- | ------ | --------- |
| `anthropic:claude-haiku-5-5@high` | divulgador-tech | 7      | 1 (1)                  | «En palabras cortas» 8, «Comencemos 🚀» 3, «Lee la guía completa en el blog» 5, «¿Construimos algo juntos?» 0 | 0      | 0         |

## Veredicto (juicio humano)

| Modelo                            | Registro cultural (1-5) | Tool calling | Notas |
| --------------------------------- | ----------------------- | ------------ | ----- |
| `anthropic:claude-haiku-5-5@high` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
