import type { TurnNotice } from "../../lib/turn-status.js";

// Datos de ejemplo para las historias del chat (F10.8.3). Construidos contra
// los tipos reales: si cambia un tipo, la historia deja de compilar en vez de
// mostrar un estado que ya no existe.

/** Un estado de turno; por default, el último turno detenido antes de empezar. */
export function notice(over: Partial<TurnNotice> = {}): TurnNotice {
  return { status: "stopped", content: "none", hasReply: false, actionable: true, ...over };
}

export const PEDIDO = "Hazme un post para Instagram sobre las marquesitas de Mérida.";

export const PEDIDO_LARGO =
  "Necesito un carrusel de 5 slides para LinkedIn sobre cómo organizo mi semana de contenido: cuándo grabo, cuándo edito y cuándo publico. Que suene cercano, sin frases de gurú, y que cierre con una pregunta para la audiencia.";

/** Con formato: título, negritas (también las de WhatsApp), cursiva, lista, enlace y casillas. */
export const PEDIDO_CON_FORMATO = `## Carrusel para el *Café La Ceiba*
Son **4 slides**, para Instagram:

1. Portada con la marquesita de cajeta
2. Precio y horario
3. Cómo llegar
4. Cierra con _¿de qué la pides tú?_

Que suene cercano, ~~de gurú~~ de barrio. El menú está en https://ejemplo.mx/menu

- [x] Fotos listas
- [ ] Falta el logo`;

/** Corto: en la caja del chat cabe sin scroll. */
export const PEDIDO_CORTO_CON_FORMATO = `Un *carrusel* para el **Café La Ceiba**, con tono _cercano_:

- Portada con la marquesita
- Precio: ~~$75~~ $68
- Cierra con [el menú](https://ejemplo.mx/menu) y \`#merida\``;

/** Lo que trae su propia superficie (tabla y bloque de código), más cita y código suelto. */
export const PEDIDO_CON_TABLA = `Estos son los precios de diciembre:

| Bebida | Chico | Grande |
|---|---|---|
| Americano | $35 | $45 |
| Latte de *temporada* | $48 | ~~$62~~ $58 |

Úsalos con esta idea:

> Un café de Santa Ana, sin prisa.

Y cierra con \`#merida\` y estos, tal cual:

\`\`\`
#cafe #santaana #yucatan #desayunosmerida #cafedeespecialidad #cafemexicano
\`\`\``;

/** Parece markdown y no lo es: se ve como se escribió. */
export const PEDIDO_QUE_NO_ES_MARKDOWN = `#Merida y @cafe_la_ceiba_mx van al final
2026. Un gran año para el café
La caja mide 10*20*30 y tarda 5~10 min
+ info en el link
Precio (*): $35
(*) Aplican restricciones ^_^`;

export const RESPUESTA_PARCIAL =
  "Las marquesitas son de esas cosas que en Mérida no se discuten: crujientes, con queso de bola y";

export const RESPUESTA = `Va una propuesta para Instagram, pensada para el antojo de la tarde:

**Gancho:** "¿Queso de bola solo o con Nutella? En Mérida esto divide familias."

1. Abre con un close-up de la marquesita saliendo de la plancha.
2. Pregunta en el texto por su combinación favorita.
3. Cierra con la ubicación y el horario del carrito.

\`\`\`text
#marquesitas #merida #yucatan
\`\`\`

¿Quieres que lo prepare también para TikTok?`;
