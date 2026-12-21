# Convertir un carrusel a otro estilo: medición del 2026-12-20

Esta medición es del PR C del pulido post-F12.7 (ADR-025, addendum de la misma fecha). La pregunta era si un carrusel se puede pasar a otro estilo **conservando cada imagen**, cuánto cuesta y cuánto tarda, antes de construir la pantalla.

Script: `apps/api/scripts/image-bakeoff/convertir-estilo.ts` (`pnpm --filter @presencia/api bakeoff:convertir`). Usa el adapter de producción, el prompt `composeStyleConvertPrompt` y la caché del bake-off. Las imágenes, `resultados.json` y la página con el antes y el después quedan en `apps/api/scripts/image-bakeoff/out/convertir/`, sin versionar.

## El carrusel

Un carrusel de Instagram 4:5 de la cuenta de dev:

1. La marquesita que ya tenía imagen real (gpt-image-2, Fotográfico).
2. Marquesitas en la barra, generada para la prueba con `composeImagePrompt` en Fotográfico.
3. El puesto de noche, generado igual.
4. Una foto de teléfono adjunta, recortada a 4:5 como la recorta el carrusel.

## Resultados con `openai:gpt-image-2`

El respaldo, Nano Banana 2, no se midió porque la key de Google de dev no tenía saldo.

| Estilo        | Salieron | ¿Conserva la escena?                 | ¿Cambia el estilo?                |
| ------------- | -------- | ------------------------------------ | --------------------------------- |
| Ilustración   | 4/4      | Sí, casi idéntica                    | Poco: queda como una foto pintada |
| Neobrutalismo | 4/4      | Sí, aunque pierde detalles del fondo | Mucho: el que mejor convierte     |
| Bento grid    | 4/4      | Sí, pero es la misma foto            | No: le pone una cuadrícula encima |

- **Costo:** $0.050–0.052 por imagen: ~1,420 tokens de entrada (imagen y prompt) y 1,510 de salida. Generar una imagen sin referencia costó $0.046. Con la tarifa de 700 unidades por imagen salen ~13.5k unidades por dólar, dentro de la banda de 14–16k de la tarifa, así que no hace falta una tarifa aparte.
- **Créditos:** se cobra igual que generar. En el plan creator es 2.3% del mes por imagen, 9.3% un carrusel de 4 y 23.3% uno de 10. En pro, 0.8%, 3.1% y 7.8%.
- **Tiempo:** 28–36 s por imagen. De 3 en 3, un carrusel de 4 tarda 58–62 s.
- **La foto subida** convirtió igual que las generadas, sin bloqueos.

## Decisión (Jose, 2026-12-20)

Se construye con el generador principal y entran todos los estilos. Bento queda, aunque no convierte: Jose va a quitar del catálogo los estilos que no lo convencen (Bento, Minimalista y Glassmorfismo son candidatos) cuando agregue otros. Ilustración se queda como está.
