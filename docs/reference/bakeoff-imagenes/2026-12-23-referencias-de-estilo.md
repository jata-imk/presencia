# Referencias de estilo entre slides: medición del 2026-12-23

Esta medición es del PR de referencias de estilo (ADR-025, addendum de la misma fecha). Las preguntas eran si un slide sale más parecido a los demás cuando el generador ve los que ya están hechos en ese estilo, si copia su contenido y cuánto cuesta cada referencia.

Script: `apps/api/scripts/image-bakeoff/referencias.ts` (`IMAGE_REFERENCIAS_PAGAR=1 pnpm --filter @presencia/api bakeoff:referencias`; sin la variable solo dice qué haría). Usa el adapter de producción, `composeImagePrompt` con `withStyleReferences`, la reducción `shrinkReference` y la caché del bake-off. Las imágenes, `resultados.json` y la página para compararlas quedan en `apps/api/scripts/image-bakeoff/out/referencias/`, sin versionar.

## El carrusel

El de Git Hooks de Jose, 4:5, en Ilustración (el estilo que más cambia de una imagen a otra), sin nicho:

1. Una terminal en una laptop sobre un escritorio de madera, con una taza de café.
2. Un diagrama de flujo en una libreta: commit, hook, revisión.
3. Una mano tachando una lista de errores en un post-it pegado al monitor.

Los tres se dibujaron sin referencias. Luego el 2 con la portada, y el 3 con la portada y el 2 nuevo, que es lo que haría el worker al generarlos uno por uno.

## Resultados

| Imagen  | Generador                       | Referencias | Entrada (de imagen) | Salida | Costo  | Tiempo |
| ------- | ------------------------------- | ----------- | ------------------- | ------ | ------ | ------ |
| Portada | `openai:gpt-image-2`            | 0           | 189 (0)             | 1,510  | $0.046 | 32 s   |
| Slide 2 | `openai:gpt-image-2`            | 0           | 190 (0)             | 1,510  | $0.046 | 31 s   |
| Slide 3 | `openai:gpt-image-2`            | 0           | 187 (0)             | 1,510  | $0.046 | 32 s   |
| Slide 2 | `openai:gpt-image-2`            | 1           | 1,097 (832)         | 1,510  | $0.053 | 30 s   |
| Slide 3 | `openai:gpt-image-2`            | 2           | 1,928 (1,664)       | 1,510  | $0.060 | 31 s   |
| Slide 2 | `google:gemini-3.1-flash-image` | 1           | 518 (no lo separa)  | 1,413  | $0.085 | 7 s    |

Total: $0.337.

- **Estilo.** Sin referencias, cada slide sale en una ilustración distinta: la portada con contorno fino y luz cálida, el 2 con colores planos más vivos, el 3 en gouache sin contorno y con turquesas. Con referencias, los tres comparten paleta, contorno, textura y luz.
- **Contenido.** El sujeto y la composición son los de cada descripción: ninguno copió la laptop. Sí reaparecen objetos de fondo de la portada (la planta, la taza naranja, la lámpara verde), aunque el prompt pide no copiarlos. En este carrusel ayuda, porque parece el mismo escritorio.
- **Costo.** Cada referencia reducida a 768 px son 832 tokens de imagen: $0.0067 a $8 por millón. Con el tope de 3, una imagen de `gpt-image-2` costaría ~$0.066 (calculado, no medido) contra $0.046 sin referencias.
- **Tiempo.** Las referencias no lo cambian.
- **El respaldo** siguió el estilo de la portada, aunque su documentación no ofrece referencias de estilo. Escribió «commit», «hook» y «revisión», que venían en la descripción.

Es una muestra chica: un carrusel, un estilo y una imagen por caso. Alcanza para decidir que la referencia ayuda, no para comparar generadores.
