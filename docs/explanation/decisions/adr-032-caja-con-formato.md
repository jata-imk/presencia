# ADR-032 · La caja del chat: texto plano con formato a la vista (CodeMirror 6)

> **Aceptado (2026-12-26).** Reemplaza el «no markdown, no formato visual» que traía `presencia-chat.md`.

**Decisión:** la caja del compositor y la de «Editar» muestran el formato mientras se escribe. En una computadora es **CodeMirror 6**: su documento es el texto tal cual, y el formato se pinta encima con el mismo parser que pinta el mensaje enviado (ADR-006, addendum del 2026-12-26). Se descarga aparte. En un teléfono, y si la descarga falla, se queda el `<textarea>` de siempre. Regla corta: **lo que sale de la caja es lo que se tecleó o se pegó, carácter por carácter.**

## Contexto

Los mensajes enviados ya se ven con formato, pero al escribirlos `**así**` seguía con los símbolos crudos: un `<textarea>` no puede pintar formato. La spec lo había descartado a propósito, y Jose la cambió el 2026-12-26 con tres condiciones: los símbolos se quedan a la vista, en gris; sin barra fija, tablas, colores ni comandos con «/»; y en teléfono, la caja de siempre. Al ver las capturas sumó una excepción: de un enlace solo se ve su texto.

La caja nueva no puede romper lo que ya hacía la otra: Enter envía, también con un IME o una tecla muerta de por medio; pegar y soltar archivos; Ctrl/⌘+U; el tope de 50,000 caracteres; crecer hasta 220 px; los textos precargados y Deshacer.

## Las opciones, medidas

| Opción                          | Suma (gzip)                         | De 25 textos, salen idénticos                |
| ------------------------------- | ----------------------------------- | -------------------------------------------- |
| Tiptap 3.35                     | 147 kB a la medida, 173 kB completo | 8                                            |
| Lexical 0.54                    | 115 kB                              | 19 en su mejor modo, 13 por default          |
| **CodeMirror 6**                | **86 kB**                           | **25**                                       |
| `<textarea>` con barra y atajos | unos 3 kB (estimado)                | no toca el texto, pero no muestra el formato |

**Lo que decide no es el peso, es qué guarda cada uno.** Tiptap y Lexical guardan un árbol (párrafos, negritas, listas) y vuelven a escribir el markdown al leerlo. En los dos, `@cafe_la_ceiba_mx` salía como `@cafe\_la\_ceiba\_mx`, y `*Aplican restricciones` como `\*Aplican restricciones`; en Tiptap, además, `1) uno` salía como `1. uno`. Se puede tapar un caso, pero siempre queda otro. CodeMirror guarda un texto, y el formato son rangos con una clase de CSS: no hay nada que volver a escribir.

**Su markdown oficial no se usa** (`@codemirror/lang-markdown`): subiría a 174 kB y sería un segundo dialecto, así que la caja y la burbuja no coincidirían.

## Cómo quedó

- **`MessageInput.tsx`**, en el JS principal, es la caja que comparten el compositor y «Editar»: el `<textarea>` y el cambio a la otra caja, que conserva el texto, el cursor y el foco. A medio acento, espera.
- **`LiveMarkdownInput.tsx`**, en su propio archivo: CodeMirror, la barra (`FormatToolbar.tsx`), la tarjeta de un enlace (`LinkCard.tsx`) y los comandos. El motor de las dos que flotan está en ADR-015.
- **`live-format.ts`** convierte el árbol del parser en rangos. La regla: lo gris es justo lo que no se va a ver en el mensaje, y un enlace es una pieza (abajo). Se recalcula entero con cada tecla; con 50,000 caracteres, de la tecla al cuadro pintado pasan de 10 a 20 ms, lo mismo que en el `<textarea>`.
- **`format-commands.ts`** es lo que hacen la barra, los atajos y la tarjeta: escribir o quitar símbolos. Negrita, Cursiva y Enlace se comprueban antes de aplicarse: se vuelve a leer el renglón con el parser, y si no salió ese formato o se perdió texto, no se hace. Con el cursor y sin selección pasa lo mismo: se prueba con una letra, que luego se quita. Así no hay reglas aparte para un código, una dirección o la orilla de otras negritas. Un botón apagado es un comando que ahí no haría nada.

### Un enlace es una sola pieza

`[el menú](https://ejemplo.mx/menu)` se ve como «el menú». Es un `Decoration.replace` con un widget, y está en `EditorView.atomicRanges`: el cursor lo brinca completo. El documento no cambia, así que copiar, Deshacer y enviar siguen viendo el texto. Se descartaron dejar el sitio en gris junto al texto, que ocupa casi lo mismo, y mostrar los símbolos al acercar el cursor, como Obsidian, que mueve el renglón y enseña justo lo que estorbaba.

- **Con el cursor adentro se ve entero.** En una pieza no hay dónde ponerlo, y así está al escribirlo a mano o si el `<textarea>` se cambia por esta caja a media dirección. Se vuelve pieza cuando el cursor sale.
- **Borrar una letra o una palabra primero la selecciona.** Si no, se la llevaría completa, con una dirección que no se está viendo. La regla cuida el borrado (un `transactionFilter`) y no las teclas: además de Retroceso y Supr, borran Ctrl+Retroceso, Shift+Retroceso y varias de Mac.
- **Un doble clic la selecciona con un filtro nuestro.** CodeMirror 6.44 calcula bien sus orillas, pero no las usa si la selección no tiene dirección (`skipAtomsForSelection`).
- **La pieza va antes que las demás marcas en `provide`.** Al revés, unas negritas se partirían en lugar de envolverla.
- **Guardar comprueba.** `writeLink` escribe el enlace, vuelve a leer el mensaje y solo lo acepta si salió completo y lo demás del renglón se lee igual. Así no hace falta escapar corchetes, que en este dialecto no se puede.
- **Quitar también.** Al `**Menú:**` de `**Menú:**[aquí](…)` lo cierra el corchete que le sigue; con una letra pegada ya no serían negritas, así que `removeLink` los separa con un espacio.

### Lo que un editor de código hace distinto

CodeMirror está hecho para código. Esto se apagó para que se porte como un campo de texto:

| CodeMirror, de fábrica                                 | Aquí                                                           |
| ------------------------------------------------------ | -------------------------------------------------------------- |
| Ctrl/⌘+U deshace la selección (`historyKeymap`)        | Es «Subir archivos»: no se usa ese keymap                      |
| En Mac, Ctrl+K borra lo que sigue y Ctrl+E va al final | La app los usa para la búsqueda y el panel: se le quitan       |
| Pegar una imagen borra lo seleccionado                 | Solo la adjunta                                                |
| Soltar un `.md` escribe lo que trae                    | Lo adjunta, como cualquier archivo                             |
| Copiar o cortar sin selección se lleva el renglón      | No hace nada                                                   |
| Retroceso borra la sangría de varios espacios          | Borra uno                                                      |
| Enter copia la sangría del renglón anterior            | Shift+Enter solo baja de renglón                               |
| Ortografía, autocorrección y mayúsculas, apagadas      | Prendidas                                                      |
| Deshacer regresa cualquier texto anterior              | Regresa lo que tapó un texto precargado, pero no lo ya enviado |
| Su CSS va sin capa, así que les gana a las de Tailwind | Lo de estructura va en `EditorView.theme`, con tokens          |

### El teléfono se queda con el `<textarea>`

Su teclado y el menú que sale al seleccionar son del sistema y ya están hechos para un campo de texto; una barra nuestra se encimaría con él. Se decide con `(hover: hover) and (pointer: fine)` y no con el ancho: una ventana angosta en una laptop sí muestra el formato, y una tableta grande no. Un teléfono ni siquiera descarga el editor. En una laptop con pantalla táctil, seleccionar con el dedo tampoco saca la barra.

### Cuánto pesa

El JS principal pasa de 517.1 a 518.6 kB gzip. El editor, la barra, la tarjeta y los comandos son unos 95 kB aparte, que se piden cuando la primera caja ya está en pantalla.

## Consecuencias

- **Tres dependencias directas nuevas:** `@codemirror/state`, `view` y `commands`. Sin un wrapper de React: `LiveMarkdownInput.tsx` son unas 350 líneas, con lo que decide cuándo salen la barra y la tarjeta.
- **Hay dos cajas que cuidar.** Comparten props, clases y la regla del Enter (`isSubmitKey`). Lo que cambie en una se prueba en las dos; la historia «En un teléfono» enseña la otra.
- **En una prueba, la caja se busca por su rol y su nombre** (`textbox`, «Mensaje»), que son los mismos en las dos. Un selector `textarea` solo encuentra una.
- **El formato que se ve y el que se envía salen del mismo parser.** Un cambio en `creator-dialect.ts` cambia los dos a la vez.
