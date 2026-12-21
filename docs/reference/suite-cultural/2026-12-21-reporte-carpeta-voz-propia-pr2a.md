# Suite de regresión cultural — 2026-12-21

System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `openai:gpt-6-luna@high`.
Corridas por caso: 3.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

## carpeta-voz-propia-chat (espera tool call)

> Hazme un post de Instagram del frappé de horchata de esta semana y dime qué le cambiarías para la próxima.

### openai:gpt-6-luna@high

#### Voz: La del caso

##### Corrida 1

**Error:** `Invalid prompt: your prompt was flagged as potentially violating our usage policy. Please try again with a different prompt: https://platform.openai.com/docs/guides/reasoning#advice-on-prompting`

- ¿Llamó la tool?: no
- ¿Input Zod-válido?: n/a

##### Corrida 2

Te dejé el borrador para Instagram. Para la próxima semana, probaría una variante del frappé de horchata con un toque de espresso, sin quitar la versión original. Así puedes ver si a tus clientes les interesa combinar ambos sabores; podrías medirlo con una encuesta en historias.

- ¿Trae lo que pedía (La Ceiba)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Esta semana, disfrute nuestro frappé de horchata: una opción para hacer una pausa y refrescarse en Santa Ana. Visítenos y pruébelo.\n\nLo esperamos en La Ceiba ☕",
  "hashtags": ["CafeLaCeiba", "SantaAnaMerida", "CafeDeEspecialidad", "Horchata"],
  "imagePrompt": "Un vaso de frappé de horchata sobre una mesa de cafetería, con una cuchara y una servilleta al lado; al fondo, una ventana que deja ver una calle de Santa Ana, Mérida. El vaso es el elemento principal y queda espacio libre alrededor.",
  "network": "instagram"
}
```

</details>

- Tokens: input 8770 / output 916 (razonamiento 693) / total 9686
- Primer token visible: 4.5 s · total 8.2 s · costo $0.0006

- ¿Frases de firma de más?: no ✅ · «Lo esperamos en La Ceiba ☕» 1
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

##### Corrida 3

Listo, ya quedó el borrador para Instagram.

Para la próxima semana probaría ofrecer la opción de elegir el nivel de dulzor. Es un ajuste sencillo y te ayudaría a conocer las preferencias de quienes lo piden.

- ¿Trae lo que pedía (La Ceiba)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (2: crear_borrador_visual, crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Esta semana, disfrute el sabor de la horchata en una versión fría y refrescante: nuestro frappé de horchata. Encuéntrelo en Café La Ceiba, en Santa Ana, Mérida. Lo esperamos en La Ceiba ☕",
  "hashtags": ["CafeLaCeiba", "SantaAnaMerida", "CafeDeEspecialidad", "Horchata"],
  "imagePrompt": "Un vaso individual de frappé de horchata sobre una mesa de cafetería, con el vaso como protagonista y un espacio sencillo alrededor para que destaque la bebida.",
  "network": "instagram"
}
```

</details>

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Esta semana, la horchata llega en versión frappé a Café La Ceiba. Ven a probarlo en Santa Ana, Mérida. Lo esperamos en La Ceiba ☕",
  "hashtags": ["CafeLaCeiba", "SantaAnaMerida", "CafeDeEspecialidad", "Horchata"],
  "imagePrompt": "Un vaso individual de frappé de horchata sobre una mesa de cafetería, con el vaso como protagonista y un espacio sencillo alrededor para que destaque la bebida.",
  "network": "instagram"
}
```

</details>

- Tokens: input 13795 / output 1165 (razonamiento 852) / total 14960
- Primer token visible: 6.3 s · total 12.5 s · costo $0.0008

- ¿Frases de firma de más?: no ✅ · «Lo esperamos en La Ceiba ☕» 2
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

---

## Consumo de tokens por proveedor (1 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                   | Input | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ------------------------ | ----- | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `openai:gpt-6-luna@high` | 22565 | 2081   | 1545         | 74%            | 6.3 s / 6.3 s                 | $0.0007         |

## La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                   | Voz  | Turnos | Frases de más (turnos) | Apariciones por frase           | Copias | Vivencias |
| ------------------------ | ---- | ------ | ---------------------- | ------------------------------- | ------ | --------- |
| `openai:gpt-6-luna@high` | caso | 2      | 0 (0)                  | «Lo esperamos en La Ceiba ☕» 3 | 0      | 0         |

## Veredicto (juicio humano)

| Modelo                   | Registro cultural (1-5) | Tool calling | Notas |
| ------------------------ | ----------------------- | ------------ | ----- |
| `openai:gpt-6-luna@high` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
