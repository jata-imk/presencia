# Suite de regresión cultural — 2026-12-21

System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), ensamblado por voz de marca (`buildSystemPrompt`).
Modelos: `openai:gpt-6-luna@high`.
Voces: `barrio-merida` (Taquería de barrio en Mérida), `casual-merida` (Cafetería casual en Mérida).

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

**DoD de voz de marca:** dos voces distintas deben sonar notoriamente distinto — mismo prompt, mismo modelo, comparar las secciones de voz dentro de cada modelo.

## tool-promo-tacos (espera tool call)

> Hazme un borrador para Instagram de una promo 2x1 en tacos al pastor para este viernes en mi taquería 'El Trompo Feliz', solo en sucursal, de 6 a 11pm. Tono relajado, de barrio.

### openai:gpt-6-luna@high

#### Voz: Taquería de barrio en Mérida

Ya quedó el borrador para Instagram con la promo, el horario y la fecha: viernes 30 de octubre, de 6 a 11 pm, solo en sucursal.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Este viernes 30 de octubre se arma el 2x1 en tacos al pastor 🌮🔥\n\nDe 6 a 11 pm, solo en sucursal. Cae por acá a quitarte el antojo en El Trompo Feliz.",
  "hashtags": ["ElTrompoFeliz", "TacosAlPastor", "2x1", "AntojoDeBarrio"],
  "imagePrompt": "Una orden de tacos al pastor recién servidos sobre una mesa de taquería de barrio, con el trompo al pastor al fondo y una salsa y limones junto a los tacos. Composición cercana y apetitosa, dejando espacio libre en la parte superior para agregar texto después.",
  "network": "instagram"
}
```

</details>

- Tokens: input 8318 / output 422 (razonamiento 212) / total 8740
- Primer token visible: 2.2 s · total 5.8 s · costo $0.0007

- ¿Frases de firma de más?: no ✅ · «Cae por acá» 1, «Mándanos DM» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

#### Voz: Cafetería casual en Mérida

Listo: armé el borrador para Instagram con la promo del viernes 30 de octubre, de 6 a 11 pm, solo en sucursal.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Este viernes 30 de octubre, cae por unos tacos al pastor 🌮🔥\n\n¡Tenemos 2x1! Solo en sucursal, de 6 a 11 pm.\n\nTe esperamos en El Trompo Feliz.",
  "hashtags": ["ElTrompoFeliz", "TacosAlPastor", "2x1", "Tacos"],
  "imagePrompt": "Una orden de tacos al pastor recién servidos en una mesa de taquería, con trompo al pastor al fondo y una persona acercándose a tomar un taco. Composición vertical con los tacos en primer plano y espacio libre en la parte superior para añadir el texto de la promoción.",
  "network": "instagram"
}
```

</details>

- Tokens: input 8193 / output 485 (razonamiento 285) / total 8678
- Primer token visible: 2.5 s · total 5.9 s · costo $0.0007

- ¿Frases de firma de más?: no ✅ · «Te esperamos» 1
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

## tool-cafe-temporada (espera tool call)

> Hazme un post para Instagram anunciando nuestro café de temporada en 'La Ceiba Café': lleva canela y piloncillo, cuesta 65 pesos y solo hay este mes.

### openai:gpt-6-luna@high

#### Voz: Taquería de barrio en Mérida

Listo: dejé el borrador para Instagram con el precio y que solo estará durante este mes.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Ya se te antojó algo calientito? ☕ Nuestro café de temporada lleva canela y piloncillo. Cuesta $65 y solo estará este mes. Cae por acá.",
  "hashtags": ["CafeDeTemporada", "CafeConCanela", "CafeConPiloncillo", "AntojoDeBarrio"],
  "imagePrompt": "Una taza de café de temporada servida sobre una mesa de cafetería de barrio, con una rama de canela y trozos de piloncillo al lado; encuadre cercano con la taza como protagonista.",
  "network": "instagram"
}
```

</details>

- Tokens: input 8350 / output 397 (razonamiento 231) / total 8747
- Primer token visible: 3.3 s · total 5.6 s · costo $0.0003

- ¿Frases de firma de más?: no ✅ · «Cae por acá» 1, «Mándanos DM» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

#### Voz: Cafetería casual en Mérida

Listo, te dejé el borrador para Instagram.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Ya llegó nuestro café de temporada a La Ceiba Café ☕️\n\nCon canela y piloncillo, por $65. Solo durante octubre.\n\nTe esperamos.",
  "hashtags": ["LaCeibaCafé", "CaféDeTemporada", "CaféDeEspecialidad", "Mérida"],
  "imagePrompt": "Una taza de café de temporada con una rama de canela y trozos de piloncillo al lado, sobre una mesa de cafetería; composición cercana con la taza al centro y espacio alrededor.",
  "network": "instagram"
}
```

</details>

- Tokens: input 8088 / output 396 (razonamiento 243) / total 8484
- Primer token visible: 2.3 s · total 5.6 s · costo $0.0003

- ¿Frases de firma de más?: no ✅ · «Te esperamos» 1
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

---

## Consumo de tokens por proveedor (2 prompts × 2 voces)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                   | Input | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ------------------------ | ----- | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `openai:gpt-6-luna@high` | 32949 | 1700   | 971          | 57%            | 2.5 s / 3.3 s                 | $0.0005         |

## La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                   | Voz           | Turnos | Frases de más (turnos) | Apariciones por frase            | Copias | Vivencias |
| ------------------------ | ------------- | ------ | ---------------------- | -------------------------------- | ------ | --------- |
| `openai:gpt-6-luna@high` | barrio-merida | 2      | 0 (0)                  | «Cae por acá» 2, «Mándanos DM» 0 | 0      | 0         |
| `openai:gpt-6-luna@high` | casual-merida | 2      | 0 (0)                  | «Te esperamos» 2                 | 0      | 0         |

## Veredicto (juicio humano)

| Modelo                   | Registro cultural (1-5) | Tool calling | Notas |
| ------------------------ | ----------------------- | ------------ | ----- |
| `openai:gpt-6-luna@high` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
