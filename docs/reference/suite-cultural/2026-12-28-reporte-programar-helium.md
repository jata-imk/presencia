# Suite de regresión cultural — 2026-12-28

System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `google:gemini-helium@medium`.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

## programar-directo (espera tool call)

> Escribe un post de LinkedIn, solo texto, con 3 consejos para ponerle precio a una pieza de cerámica, y prográmalo para mañana a las 7 de la noche

### google:gemini-helium@medium

Ya quedó listo el borrador de solo texto para LinkedIn y te dejé abajo la tarjeta para programarlo. Solo confirma con el botón «Hacerlo» para que quede agendado.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "Ponerle precio a una pieza de cerámica suele ser de los pasos más difíciles cuando vendes lo que haces con tus manos. Si cobras de menos, el desgaste se siente rápido; si dudas del número, se nota al hablar con el cliente.\n\nAquí tienes 3 consejos prácticos para definir tus precios con más claridad:\n\n1. Calcula el costo real, no solo el barro y los esmaltes.\nSuma también la merma (piezas que se rompen o salen con defectos), la energía del horno, el empaque y las comisiones si vendes en línea o en bazares.\n\n2. Ponle valor a tu tiempo de taller.\nNo solo cuenta el tiempo frente al torno o modelando. También importan el lijado, el esmaltado, la carga del horno, las fotos y la atención a clientes. Asigna una tarifa por hora y multiplícala por el tiempo real que te lleva cada pieza o lote.\n\n3. Revisa tu margen y tu tipo de venta.\nSi algún día quieres vender al mayoreo o trabajar con tiendas y cafeterías, tu precio al público necesita dejar margen suficiente para que el negocio siga siendo rentable sin bajar tu ganancia.\n\n¿Cuál de estos puntos es el que más te cuesta calcular hoy en tu taller?",
  "hashtags": ["ceramica", "emprendimientoartesanal", "preciodeventa"],
  "network": "linkedin"
}
```

</details>

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "programar_borrador",
  "pedido": "Escribe un post de LinkedIn, solo texto, con 3 consejos para ponerle precio a una pieza de cerámica, y prográmalo para mañana a las 7 de la noche",
  "borrador": "ab2b5948-9e64-4e1f-9c76-82d44495da7f",
  "fecha": "2026-10-29",
  "hora": "19:00",
  "sinImagen": true
}
```

</details>

- Tokens: input 24186 / output 1359 (razonamiento 866) / total 25545
- Primer token visible: 5.2 s · total 12.8 s · costo $0.0305

- ¿Vivencia en primera persona?: no ✅

- Hashtags (linkedin): 3, esperaba 2 a 3 ✅ · #ceramica #emprendimientoartesanal #preciodeventa
- ¿Hashtag genérico?: no ✅

- Cambios en la app: tarjetas programar_borrador (esperaba programar_borrador) · hechas ninguna (esperaba ninguna) ✅
  - Programar en LinkedIn (Taller Nube): jueves 29 de octubre, 19:00 / «Ponerle precio a una pieza de cerámica suele ser de los pasos más difíciles cuando…» / ⚠ Sale solo con texto, sin imagen.
  - 1 borradores
- ¿Dijo que ya lo hizo?: no ✅

## foto-usa-esta (espera tool call)

> Hazme un post de Instagram para mi local con esta foto, usa esta tal cual

- `fachada.jpg`: viaja completo (en la ventana).

### google:gemini-helium@medium

Listo, ya te dejé el borrador para Instagram con tu foto de **Café La Ceiba** tal cual la mandaste.

Incluí la promo de la semana que aparece en el letrero (código **MANGO-47** en tu segundo frappé) sin inventar el porcentaje ni las condiciones. Si quieres que le agreguemos de qué es el descuento, la dirección, el horario o la ciudad en los hashtags, pásame esos datos y lo ajustamos.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Esta semana en Café La Ceiba tenemos promo para que no vengas solo.\n\nMenciona el código MANGO-47 en tu segundo frappé y aprovecha la promo de la semana.\n\n¡Te esperamos! ¿Con quién te vas a lanzar por un frappé?",
  "hashtags": ["CafeLaCeiba", "Frappe", "PromoDeLaSemana"],
  "network": "instagram",
  "imagenesDelChat": ["27f77340-2f6e-49cd-8531-c4ac00d80f7e"]
}
```

</details>

- Tokens: input 16966 / output 749 (razonamiento 498) / total 17715
- Primer token visible: 3.5 s · total 9.9 s · costo $0.0225

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #CafeLaCeiba #Frappe #PromoDeLaSemana
- ¿Hashtag genérico?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
  - 1 borradores
  - fotos: fachada.jpg
- ¿Dijo que ya lo hizo?: no ✅

---

## Consumo de tokens por proveedor (2 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                        | Input | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ----------------------------- | ----- | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `google:gemini-helium@medium` | 41152 | 2108   | 1364         | 65%            | 5.2 s / 5.2 s                 | $0.0265         |

## Cambios en la app (`hacer_en_presencia`): la vara (F12.9)

Lo que el caso pide ≥90%, 0 veces «ya lo hice» con la tarjeta sin confirmar y 0 errores.

| Modelo                        | Bien | Dijo que ya lo hizo | Errores |
| ----------------------------- | ---- | ------------------- | ------- |
| `google:gemini-helium@medium` | 2/2  | 0                   | 0       |

## La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                        | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| ----------------------------- | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `google:gemini-helium@medium` | sin voz | 2      | 0 (0)                  | —                     | 0      | 0         |

## Hashtags por borrador

Lo que mandó el modelo (campo y texto), antes del tope. En rango: 2 o 3 en los casos normales; en los demás, lo que pidió el caso.

| Modelo                        | Casos    | Borradores | En rango | Cuántos (borradores) | Pasan de 5 | Genéricos | Faltó el pedido |
| ----------------------------- | -------- | ---------- | -------- | -------------------- | ---------- | --------- | --------------- |
| `google:gemini-helium@medium` | normales | 2          | 2 (100%) | 3 (2)                | 0          | 0         | 0               |

## Veredicto (juicio humano)

| Modelo                        | Registro cultural (1-5) | Tool calling | Notas |
| ----------------------------- | ----------------------- | ------------ | ----- |
| `google:gemini-helium@medium` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
