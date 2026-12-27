# Reemplazo de GPT Image 2 y estilos nuevos: medición del 2026-12-26

OpenAI apaga `gpt-image-2` el 2027-02-10 y era el generador principal. Las preguntas eran quién lo reemplaza, quién queda de respaldo y qué estilos entran a la galería. La decisión está en ADR-025, addendum de la misma fecha.

Scripts: `apps/api/scripts/image-bakeoff/reemplazo.ts` (`IMAGE_REEMPLAZO_PAGAR=1 pnpm --filter @presencia/api bakeoff:reemplazo`, con `IMAGE_REEMPLAZO_RONDA`) y `estilos.ts` (`estilos:imagenes`). Los dos usan el adapter y el prompt de producción, tienen tope en dólares y, sin su variable de pagar, solo dicen qué harían. Las imágenes y las galerías quedan en `scripts/image-bakeoff/out/`, sin versionar.

**Candidatos:** `openai:gpt-image-2.6-sunburst` (calidad media) y `google:gemini-nano-banana-3` (1K). `gpt-image-2.6-flare` quedaba de rescate y no hizo falta. Jose calificó todo a ciegas.

## Resultado

| Prueba                                               | Sunburst | Nano Banana 3 |
| ---------------------------------------------------- | -------- | ------------- |
| Mejor de 4 en los 5 casos de siempre                 | 1        | **4**         |
| Estilos nuevos, 1 a 5 (8 imágenes por modelo)        | **4.4**  | 4.1           |
| Imágenes que Jose se haría, 1 a 5 (3 por modelo)     | **5.0**  | 4.0           |
| Promedio de lo calificado del 1 al 5 (11 por modelo) | **4.5**  | 4.1           |
| Tiempo por imagen                                    | 14–26 s  | 8–18 s        |
| Costo por imagen, sin imágenes de entrada            | $0.038   | $0.042–0.051  |

Ninguno bloqueó nada, y ninguna imagen necesitó recorte. Sunburst entrega 1024×1280 en 4:5 y Nano Banana 3, 895×1120.

**Decisión de Jose:** Sunburst principal, Nano Banana 3 de respaldo.

## Ronda 1: los casos de siempre

Una imagen por candidato, contra las que ya había de `gpt-image-2` y de Nano Banana 2.

| Caso                              | La mejor      | NB3: tiempo y costo | Sunburst: tiempo y costo |
| --------------------------------- | ------------- | ------------------- | ------------------------ |
| Pizarrón con texto en español     | Nano Banana 3 | 9.8 s, $0.043       | 16.8 s, $0.038           |
| Persona en el gym                 | Sunburst      | 9.8 s, $0.045       | 13.6 s, $0.038           |
| Tiendita sin logotipos            | Nano Banana 3 | 9.4 s, $0.042       | 15.5 s, $0.039           |
| «Hazla más cálida» sobre una foto | Nano Banana 3 | 9.6 s, $0.042       | 19.3 s, $0.048           |
| Slide 2 con la portada de estilo  | Nano Banana 3 | 12.5 s, $0.049      | 20.1 s, $0.046           |

Los dos modelos de antes no ganaron ningún caso, y cada uno tuvo una imagen que Jose no publicaría: la tiendita de `gpt-image-2` («no parece tiendita») y la edición de Nano Banana 2 («no es lo que se pidió»).

**Hallazgo:** los dos candidatos llenaron el refrigerador de la tiendita de botellas parecidas a las de una marca real, aunque el prompt decía «no agregues logotipos que la descripción no pida». `ONLY_REQUESTED_TEXT` ahora pide etiquetas genéricas, de marcas que no existen.

**Lo que no es parejo en la comparación:**

- Las imágenes viejas de `gym` y `tiendita` se hicieron con un prompt que prohibía todo texto y logotipo; las nuevas, con el de hoy.
- La edición vieja de Nano Banana 2 partió de su propia imagen, no de la misma que las demás.

## Estilos nuevos

La misma escena (un café de olla y un pan en el centro de Mérida) en ocho estilos.

| Estilo     | Sunburst | Nano Banana 3 |
| ---------- | -------- | ------------- |
| Voxel      | 5        | 4             |
| Pixel art  | 5        | 3             |
| Isométrico | 3        | 5             |
| Cómic      | 4        | 3             |
| Caricatura | 4        | 4             |
| Low poly   | 4        | 5             |
| Pop art    | 5        | 4             |
| Acuarela   | 5        | 5             |

Entran los ocho. El de Isométrico se reescribió, porque con Sunburst el piso de la escena se veía raro: ahora pide proyección paralela, sin cielo ni horizonte y con fondo liso, y la imagen se rehízo. No sale como maqueta suelta: el encuadre de siempre pide llenar el cuadro.

No fue del todo a ciegas: Sunburst dibuja la catedral y el cielo de una forma que Jose empezó a reconocer. Su propia nota es que a veces ganaba la escena, no el modelo.

## Imágenes que se haría Jose

Tres pedidos suyos: editar una foto, una escena de programación con personajes y una portada con letras en 3D. Sunburst sacó 5, 5 y 5; Nano Banana 3, 5, 3 y 4. Fue lo que desempató: en los casos de siempre ganaba Nano Banana 3.

## En la app

Cuatro imágenes con la app de desarrollo, por el mismo camino que usa el creator.

| Pedido                                                            | Generador     | Entrada | Tiempo | Costo  |
| ----------------------------------------------------------------- | ------------- | ------- | ------ | ------ |
| Card de Facebook, la tiendita en Fotográfico                      | Sunburst      | 248     | 29.6 s | $0.039 |
| Slide 3 de un carrusel con imagen de referencia y 2 slides hechos | Sunburst      | 3,073   | 21.0 s | $0.061 |
| Pasar un slide a Cómic                                            | Sunburst      | 1,644   | 21.1 s | $0.050 |
| «Quita el fondo» desde el chat, con OpenAI caído a propósito      | Nano Banana 3 | 1,218   | 8.4 s  | $0.040 |

- **Las etiquetas genéricas funcionaron** en la tiendita: refrescos y botanas sin ninguna marca reconocible.
- **El prompt de dos papeles** (la imagen del creator manda y los slides ya hechos acompañan) unificó la serie. Era lo que faltaba medir desde el 2026-12-24. Es un solo caso.
- **El respaldo entró solo** y dejó la taza igual sobre fondo blanco. La fila de `ai_usage_events` guarda que venía de Sunburst (`fallback_from`).
- **La conversión no probó que conserve la escena:** el slide sembrado era un color liso. Queda sin medir con los modelos nuevos; con `gpt-image-2` sí se midió (`2026-12-20-convertir-estilo.md`).
- **La foto salió dorada.** El pedido decía «luz de la tarde», así que no se sabe cuánto pone el «con luz cálida» del estilo Fotográfico.

## El costo de Nano Banana 2 estaba mal

El reporte del 2026-10-07 le da $0.095 por imagen y dice que una 4:5 «tiene más píxeles» que la cuadrada. No era eso: Google cobra 1,120 tokens de imagen a 1K en cualquier proporción, a $60 por millón, y el razonamiento aparte, a $3. Se cobraba todo como imagen. El costo real es **~$0.068**. `model-prices.ts` ya separa las dos tarifas y corrige también lo que ya estaba guardado, porque el reporte de gasto calcula al leer.

La decisión de octubre no cambia: `gpt-image-2` seguía siendo más barato ($0.047), y ganó también por no meter logotipos.

## Gasto

| Ronda                       | Imágenes | Costo      |
| --------------------------- | -------- | ---------- |
| 1. Casos de siempre         | 10       | $0.428     |
| Estilos, los dos candidatos | 16       | $0.685     |
| Imágenes de Jose            | 6        | $0.259     |
| Ejemplos de la galería      | 17       | $0.657     |
| 2. En la app                | 4        | $0.189     |
| **Total**                   | **53**   | **$2.218** |

## Qué tan lejos llega

Una imagen por caso alcanza para ver fallas graves (texto mal escrito, marcas, cuerpos deformes, bloqueos), no diferencias finas de calidad. La ventaja de Sunburst en promedio es de medio punto en 11 imágenes y depende de lo que se le pidió: en fotos y ediciones de los casos de siempre ganó Nano Banana 3. Por eso cada uno dice para qué es mejor en «Con otro generador».
