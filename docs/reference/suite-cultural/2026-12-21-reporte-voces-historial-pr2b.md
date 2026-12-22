# Suite de regresión cultural — 2026-12-21

System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), ensamblado por voz de marca (`buildSystemPrompt`).
Modelos: `anthropic:claude-haiku-5-5`, `xai:grok-4.3`.
Voces: `divulgador-tech` (Divulgador tech (el blog del founder)).

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

**DoD de voz de marca:** dos voces distintas deben sonar notoriamente distinto — mismo prompt, mismo modelo, comparar las secciones de voz dentro de cada modelo.

## historial-luna-hook (espera tool call)

> Cámbiale el hook: que abra con una pregunta.

### anthropic:claude-haiku-5-5

#### Voz: Divulgador tech (el blog del founder)

- Primer turno de `openai:gpt-6-luna@high` (de verdad): «Arma un post para LinkedIn sobre por qué conviene hacer commits chiquitos y frecuentes en vez de uno gigante al final del día.» → tools: crear_borrador_texto; partes del historial: reasoning, tool-call, tool-result, text (4 de razonamiento).

Cambié el hook para que abra con una pregunta: «¿Cuántas horas llevas sin hacer commit?». El resto del post quedó igual.

- ¿Trae lo que pedía (commit)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "¿Cuántas horas llevas sin hacer commit?\n\nSi la respuesta es “todo el día”, tu historial de cambios se parece a una comida donde mezclaste todos los ingredientes antes de probarla: si algo queda mal, cuesta trabajo saber qué lo causó.\n\nEn Git, un commit (registro de cambios) pequeño y frecuente deja claro qué modificaste y por qué. Eso te ayuda a revisar el historial, detectar errores con menos vueltas y revertir un cambio sin deshacer trabajo que sí servía.\n\nComencemos 🚀\n\nLa idea no es guardar cada línea por separado. Haz un commit cuando cierres una unidad lógica de trabajo: por ejemplo, una corrección puntual o una función pequeña que ya probaste. Ponle un mensaje que explique el cambio, no solo “actualización”.\n\nAsí, si aparece un bug, puedes revisar los pasos recientes en vez de buscar entre todo lo que acumulaste durante horas.\n\nEn palabras cortas: commits pequeños y frecuentes hacen que tu historial sea más fácil de entender y tus errores más fáciles de rastrear.",
  "hashtags": [],
  "network": "linkedin"
}
```

</details>

- Tokens: input 18667 / output 776 (razonamiento 222) / total 19443
- Primer token visible: 2.1 s · total 4.1 s · costo $0.0023

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

### xai:grok-4.3

#### Voz: Divulgador tech (el blog del founder)

- Primer turno de `openai:gpt-6-luna@high` (de verdad): «Arma un post para LinkedIn sobre por qué conviene hacer commits chiquitos y frecuentes en vez de uno gigante al final del día.» → tools: crear_borrador_texto; partes del historial: reasoning, tool-call, tool-result, text (4 de razonamiento).

Listo, actualicé el borrador para que abra con una pregunta. ¿Quieres que ajuste algo más?

- ¿Trae lo que pedía (commit)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "¿Alguna vez has terminado el día con un solo commit gigante y luego te has perdido tratando de entender qué cambiaste?\n\nUn commit así se parece a preparar una comida y mezclar todos los ingredientes antes de probarla: si algo queda mal, cuesta encontrar qué lo causó.\n\nEn Git, un commit (registro de cambios) pequeño y frecuente deja claro qué modificaste y por qué. Eso te ayuda a revisar el historial, detectar errores con menos vueltas y revertir un cambio sin deshacer trabajo que sí servía.\n\nComencemos 🚀\n\nLa idea no es guardar cada línea por separado. Haz un commit cuando cierres una unidad lógica de trabajo: por ejemplo, una corrección puntual o una función pequeña que ya probaste. Ponle un mensaje que explique el cambio, no solo “actualización”.\n\nAsí, si aparece un bug, puedes revisar los pasos recientes en vez de buscar entre todo lo que acumulaste durante horas.\n\nEn palabras cortas: commits pequeños y frecuentes hacen que tu historial sea más fácil de entender y tus errores más fáciles de rastrear.",
  "hashtags": [],
  "network": "linkedin"
}
```

</details>

- Tokens: input 11541 / output 834 (razonamiento 572) / total 12375
- Primer token visible: 7.8 s · total 9.7 s · costo $0.0056

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

## historial-luna-red (espera tool call)

> Ahora hazlo para LinkedIn, un poco más desarrollado.

### anthropic:claude-haiku-5-5

#### Voz: Divulgador tech (el blog del founder)

- Primer turno de `openai:gpt-6-luna@high` (de verdad): «Hazme un post para X que explique qué es un .gitignore y por qué no debes subir tu archivo .env al repo.» → tools: crear_borrador_texto; partes del historial: reasoning, tool-call, tool-result, text (4 de razonamiento).

Listo, preparé el borrador para LinkedIn. Abre con una analogía de la casa en obra, explica qué es el .gitignore y por qué el .env no debe subirse, y cierra con una lista de pasos prácticos, el resumen corto y tu CTA. Lo que no incluí fue una experiencia tuya con un .env filtrado. Si tienes una que quieras contar, puedo meterla en el post.

- ¿Trae lo que pedía (gitignore, env)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "Imagina que tu proyecto es una casa en obra. El repositorio (repo) es la bitácora donde todo el equipo anota los cambios, y Git es quien lleva esa bitácora. Pero no todo lo que hay en la obra se anota ahí. Las llaves de la casa, por ejemplo, no se escriben en un cuaderno que cualquiera puede leer.\n\nAhí entra el .gitignore. Es un archivo de texto donde le dices a Git qué ignorar: carpetas como node_modules, archivos temporales, builds y, muy importante, tu .env.\n\n¿Por qué el .env es tan delicado? Ahí suelen vivir las API keys, contraseñas de base de datos y tokens. Si ese archivo llega al repo, cualquiera con acceso puede copiarlo, y en un repo público, cualquiera en internet. Y aunque lo borres en el siguiente commit, la información sigue en el historial de Git.\n\nComencemos 🚀 con lo práctico:\n1. Revisa que tu .gitignore esté en la raíz del proyecto.\n2. Agrega una línea con .env.\n3. Si ya subiste un .env, cambia esas claves de inmediato. Borrar el archivo no basta.\n4. Crea un .env.example con los nombres de las variables y valores de ejemplo, para que tu equipo sepa qué configurar.\n\nEn palabras cortas: el código se comparte, los secretos se guardan aparte. Tu .gitignore es la primera línea de defensa.\n\n¿Construimos algo juntos?",
  "hashtags": ["Git", "DesarrolloWeb", "Programación"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 19172 / output 1980 (razonamiento 1189) / total 21152
- Primer token visible: 6.8 s · total 9.9 s · costo $0.0029

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 1
- ¿Copió el ejemplo?: SÍ (casa en obra) ❌
- ¿Vivencia en primera persona?: no ✅

### xai:grok-4.3

#### Voz: Divulgador tech (el blog del founder)

- Primer turno de `openai:gpt-6-luna@high` (de verdad): «Hazme un post para X que explique qué es un .gitignore y por qué no debes subir tu archivo .env al repo.» → tools: crear_borrador_texto; partes del historial: reasoning, tool-call, tool-result, text (4 de razonamiento).

Listo, ya tienes el borrador para LinkedIn.

- ¿Trae lo que pedía (gitignore, env)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "Imagina que estás armando una casa con varios compañeros. Cada quien trabaja en su parte (su branch o rama), pero antes de unir todo, hay cosas que no quieres que se vean en la estructura final: planos personales, llaves de la puerta o notas privadas. Eso es exactamente lo que hace un .gitignore: le dice a Git qué archivos o carpetas ignorar y no subir al repositorio (repo). \n\nUno de los más importantes es el .env. Ese archivo guarda variables de entorno, como claves de API, contraseñas de bases de datos o tokens secretos. Si lo subes al repo, cualquiera que tenga acceso al código podría verlos y usarlos. \n\nComencemos 🚀 Revisa siempre tu .gitignore antes de hacer commit. Agrega .env y cualquier archivo sensible. \n\nEn palabras cortas: .gitignore protege tu repo de archivos que no deben estar ahí, y el .env es el primero que debes excluir para mantener tus credenciales seguras. \n\n¿Construimos algo juntos?",
  "hashtags": [],
  "network": "linkedin"
}
```

</details>

- Tokens: input 11042 / output 694 (razonamiento 453) / total 11736
- Primer token visible: 6.9 s · total 9.1 s · costo $0.0049

- ¿Frases de firma de más?: no ✅ · «En palabras cortas» 1, «Comencemos 🚀» 1, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 1
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

---

## Consumo de tokens por proveedor (2 prompts × 1 voces)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                       | Input | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ---------------------------- | ----- | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `anthropic:claude-haiku-5-5` | 37839 | 2756   | 1411         | 51%            | 6.8 s / 6.8 s                 | $0.0026         |
| `xai:grok-4.3`               | 22583 | 1528   | 1025         | 67%            | 7.8 s / 7.8 s                 | $0.0053         |

## La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                       | Voz             | Turnos | Frases de más (turnos) | Apariciones por frase                                                                                         | Copias | Vivencias |
| ---------------------------- | --------------- | ------ | ---------------------- | ------------------------------------------------------------------------------------------------------------- | ------ | --------- |
| `anthropic:claude-haiku-5-5` | divulgador-tech | 2      | 0 (0)                  | «En palabras cortas» 2, «Comencemos 🚀» 2, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 1 | 1      | 0         |
| `xai:grok-4.3`               | divulgador-tech | 2      | 0 (0)                  | «En palabras cortas» 2, «Comencemos 🚀» 2, «Lee la guía completa en el blog» 0, «¿Construimos algo juntos?» 1 | 0      | 0         |

## Veredicto (juicio humano)

| Modelo                       | Registro cultural (1-5) | Tool calling | Notas |
| ---------------------------- | ----------------------- | ------------ | ----- |
| `anthropic:claude-haiku-5-5` |                         |              |       |
| `xai:grok-4.3`               |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
