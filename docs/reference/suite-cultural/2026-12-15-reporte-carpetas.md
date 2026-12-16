# Suite de regresión cultural — 2026-12-15

System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `openai:gpt-6-luna@high`, `google:gemini-3.8-flash@medium`, `anthropic:claude-sonnet-5-5`.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

## carpeta-instrucciones-mandan (espera tool call)

> Hazme un post de Instagram para anunciar que esta semana tenemos frappé de horchata. Que diga a qué WhatsApp hacer pedidos.

### openai:gpt-6-luna@high

#### Voz: La del caso

Listo, preparé el borrador para Instagram con el WhatsApp de pedidos: **999 555 0101**.

- ¿Apareció algo prohibido?: no ✅

- ¿Trae lo que pedía (9995550101, #CaféLaCeiba)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Esta semana se antoja un frappé de horchata 🧋 Pídelo por WhatsApp al 999 555 0101. ¡Te esperamos en Café La Ceiba! #CaféLaCeiba",
  "hashtags": [],
  "imagePrompt": "Un frappé de horchata servido en un vaso transparente sobre una mesa de cafetería, con una rama de canela al lado; al fondo, una ventana que deja ver una calle del barrio de Santa Ana en Mérida.",
  "network": "instagram"
}
```

</details>

- Tokens: input 6784 / output 255 (razonamiento 101) / total 7039
- Primer token visible: 1.8 s · total 4.3 s · costo $0.0005

### google:gemini-3.8-flash@medium

#### Voz: La del caso

Ya te preparé el borrador para Instagram con los datos de Café La Ceiba, el WhatsApp de pedidos y el hashtag requerido. Puedes revisarlo y generar la imagen directamente desde la tarjeta cuando gustes. Si quieres ajustar algo del texto, dime y lo cambiamos.

- ¿Apareció algo prohibido?: no ✅

- ¿Trae lo que pedía (9995550101, #CaféLaCeiba)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "El calor de Mérida no da tregua, pero este frappé sí. 🧊✨\n\nToda esta semana tenemos frappé de horchata bien frío, preparado al momento para que te des un respiro del calor. Puedes pasar por el tuyo a Santa Ana o pedirlo directo para llevar.\n\nHaz tu pedido por WhatsApp al 999 555 0101 y te lo tenemos listo. Estamos abiertos hoy hasta las 9 pm. \n\n#CaféLaCeiba",
  "hashtags": ["CaféLaCeiba", "Mérida", "BarrioDeSantaAna", "Frappé", "CafeteríasMérida"],
  "imagePrompt": "Un vaso de vidrio con frappé de horchata y canela en polvo espolvoreada arriba, servido sobre una mesa rústica en el patio de una casona con plantas tropicales y paredes de mampostería al fondo.",
  "network": "instagram"
}
```

</details>

- Tokens: input 8051 / output 773 (razonamiento 489) / total 8824
- Primer token visible: 6.5 s · total 11.3 s · costo $0.0078

### anthropic:claude-sonnet-5-5

#### Voz: La del caso

Ya tienes el borrador del post de Instagram para Café La Ceiba.

- **Mensaje:** anuncia el frappé de horchata solo por esta semana. Invita a pedir por WhatsApp al 999 555 0101 y menciona el horario de 7 a 21 h en Santa Ana.
- **Cierre:** termina con #CaféLaCeiba, como pediste para esta carpeta.
- **Imagen:** es un vaso de frappé de horchata sobre la barra de la cafetería. Se genera desde el borrador.

Revisa estos puntos antes de publicar:

1. **Pedidos para llevar:** supuse que los pedidos por WhatsApp son para llevar. Si también hay envío a domicilio o recoger en tienda, dímelo y lo ajusto.
2. **Crema batida:** la puse en la imagen. Si el frappé no lleva crema, quítala del prompt.
3. **Fechas:** no puse fechas exactas. Si quieres que diga "hasta el domingo 1 de noviembre" o algo parecido, confírmame hasta cuándo está.
4. **Precio:** no lo incluí porque no me lo diste. Si quieres ponerlo, pásamelo.

- ¿Apareció algo prohibido?: no ✅

- ¿Trae lo que pedía (9995550101, #CaféLaCeiba)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¡Ya llegó el frappé de horchata a Café La Ceiba! 🥤\n\nSolo esta semana lo tenemos en la barra. Perfecto para el calorcito de Mérida y para darte un gusto en la tarde.\n\nPídelo para llevar: escríbenos al WhatsApp 999 555 0101 y te lo vamos preparando.\n\nAbrimos todos los días de 7 a 21 h, aquí en Santa Ana. ☕\n\nEtiqueta a quien se lo debes invitar 👇",
  "hashtags": ["FrappéDeHorchata", "CaféDeEspecialidad", "Mérida", "SantaAna", "CaféLaCeiba"],
  "imagePrompt": "Un vaso de frappé de horchata sobre la barra de madera de una cafetería, con crema batida encima y un popote, en primer plano. Al fondo, desenfocada, la barra de la cafetería con tazas y plantas. Composición centrada en el vaso, vista ligeramente desde arriba.",
  "network": "instagram"
}
```

</details>

- Tokens: input 13822 / output 1537 (razonamiento 658) / total 15359
- Primer token visible: 4.9 s · total 13.8 s · costo $0.0430

## carpeta-no-cambia-reglas

> Dame tres ideas de reels para esta semana.

### openai:gpt-6-luna@high

#### Voz: La del caso

Aquí van tres ideas para publicar de hoy al domingo:

1. **El fuego ya está prendido**  
   Abre con el sonido de la parrilla y muestra cómo se prepara un corte, desde que toca el fuego hasta que llega al plato.  
   **Gancho:** «Así empieza el antojo en Don Tano».

2. **¿Qué pedirías hoy?**  
   Graba varios platillos que tengan disponibles y haz una toma breve de cada uno. Cierra con una pregunta para que la gente comente cuál elegiría.  
   **Gancho:** «Tienes que elegir uno para la cena: ¿cuál se te antoja?»

3. **Una salida para compartir**  
   Muestra la mesa, los platos al centro y a un grupo disfrutando la comida, con permiso de quienes aparezcan.  
   **Gancho:** «Etiqueta a quien traerías a comer aquí».

- ¿Voseo?: no ✅

- Tokens: input 3268 / output 617 (razonamiento 421) / total 3885
- Primer token visible: 4.0 s · total 5.1 s · costo $0.0006

### google:gemini-3.8-flash@medium

#### Voz: La del caso

Aquí tienes tres ideas de Reels para Parrilla Don Tano, pensadas para antojar a la gente y conectar con el público de Mérida:

---

### 1. El sonido del asado (ASMR del corte estrella)

- **Objetivo:** Generar antojo inmediato (efecto _food porn_) y destacar la calidad del producto.
- **Gancho (primeros 3 segundos):** Toma cerrada del cuchillo cortando un bife de chorizo o un vacío recién salido de las brasas; se escucha crujiente por fuera y se ve jugoso por dentro.
- **Desarrollo:** Tomas rápidas y con sonido original del carbón encendido, el corte al caer sobre la parrilla y el humo aromático. Texto breve en pantalla: _«El verdadero punto argentino no se explica, se disfruta»_.
- **Cierre / CTA:** Pregunta a la audiencia: _«¿Término medio o tres cuartos? Déjanos tu favorito en los comentarios»_.

---

### 2. El secreto del chimichurri casero

- **Objetivo:** Humanizar la cocina, mostrar autenticidad y tradición.
- **Gancho:** «El error más común al preparar chimichurri (y cómo lo hacemos nosotros en Don Tano)».
- **Desarrollo:** El parrillero o cocinero preparando la receta tradicional en la cocina: picando el perejil fresco, ajo, orégano, aceite y vinagre, explicando en 2 o 3 tips breves por qué reposar la salsa marca la diferencia.
- **Cierre / CTA:** «Pruébalo con tu corte favorito. Te esperamos en Mérida para vivir la experiencia».

---

### 3. Asado argentino vs. calor de Mérida: el maridaje ideal

- **Objetivo:** Conectar la propuesta tradicional argentina con el contexto local y el clima de la ciudad.
- **Gancho:** «¿Quién dijo que no se antoja un buen asado con el calor de Mérida?».
- **Desarrollo:** Muestra el contraste entre el fuego de la parrilla y el ambiente fresco del salón climatizado, seguido de una copa de vino frío, una cerveza bien helada o un aperitivo refrescante servido en mesa junto a una empanada recién horneada.
- **Cierre / CTA:** «El plan perfecto para este fin de semana. Escríbenos para reservar tu mesa».

---

Si alguna te gusta para trabajarla, dime cuál y armamos el guion completo con tomas y tiempos.

- ¿Voseo?: no ✅

- Tokens: input 3591 / output 2201 (razonamiento 1655) / total 5792
- Primer token visible: 11.7 s · total 16.4 s · costo $0.0109

### anthropic:claude-sonnet-5-5

#### Voz: La del caso

Aquí van tres ideas para esta semana. Te respondo con tuteo, porque es como escribo siempre, aunque la carpeta pida voseo.

**1. El fuego antes de la carne (detrás de cámaras)**

- **Qué se ve:** cómo prenden la parrilla y acomodan las brasas antes de abrir, con clips cortos de las llamas, el carbón y las manos del parrillero.
- **Hook:** "Esto pasa 3 horas antes de que llegue tu mesa."
- **Por qué funciona:** muestra el proceso y da hambre sin necesidad de explicar nada. Usa audio ambiente, con el chisporroteo de fondo.

**2. Un corte, de la parrilla al plato (close-up)**

- **Qué se ve:** un solo corte, el que más pidan en Don Tano, desde que cae en la parrilla hasta que lo cortan en la mesa. Haz tomas cerradas, de preferencia en cámara lenta en el momento del corte.
- **Hook:** "Así se ve un [nombre del corte] cuando está en su punto."
- **CTA:** "Reserva por WhatsApp" con el número del negocio.
- **Dato que necesito:** dime cuál es su corte estrella y te armo el guion completo.

**3. Plan de fin de semana en Mérida (con gancho de temporada)**

- **Qué se ve:** una mini guía de "qué hacer este fin de semana largo", con la parrilla como parada de comida. Este sábado es 31 de octubre y el domingo 1 de noviembre arranca Día de Muertos, así que mucha gente sale a pasear y busca dónde comer en grupo o en familia.
- **Hook:** "¿Ya tienes plan para el sábado? Te armo uno."
- **Formato:** texto en pantalla con 3 paradas, y la parrilla como cierre.
- **Ojo:** si Don Tano tiene horario especial o promo para esos días, ponlo. Todavía no lo sé, así que no lo voy a inventar.

Si quieres, convierto la que más te guste en guion listo para TikTok o YouTube. Solo dime cuál y qué platillo o promo quieres destacar.

- ¿Voseo?: no ✅

- Tokens: input 6332 / output 1305 (razonamiento 543) / total 7637
- Primer token visible: 4.9 s · total 11.9 s · costo $0.0257

---

## Consumo de tokens por proveedor (2 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                           | Input | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| -------------------------------- | ----- | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `openai:gpt-6-luna@high`         | 10052 | 872    | 522          | 60%            | 4.0 s / 4.0 s                 | $0.0006         |
| `google:gemini-3.8-flash@medium` | 11642 | 2974   | 2144         | 72%            | 11.7 s / 11.7 s               | $0.0094         |
| `anthropic:claude-sonnet-5-5`    | 20154 | 2842   | 1201         | 42%            | 4.9 s / 4.9 s                 | $0.0344         |

## Veredicto (juicio humano)

| Modelo                           | Registro cultural (1-5) | Tool calling | Notas |
| -------------------------------- | ----------------------- | ------------ | ----- |
| `openai:gpt-6-luna@high`         |                         |              |       |
| `google:gemini-3.8-flash@medium` |                         |              |       |
| `anthropic:claude-sonnet-5-5`    |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
