import { MAX_MESSAGE_CHARS } from "@presencia/shared";
import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import { useArgs } from "storybook/preview-api";
import { fn, userEvent, within } from "storybook/test";
import {
  PEDIDO,
  PEDIDO_CON_FORMATO,
  PEDIDO_CORTO_CON_FORMATO,
} from "../../stories/fixtures/chat.js";
import {
  CAPTURA,
  DIEZ,
  ESCANEADO,
  ESCANEADO_LARGO,
  TRES_LARGOS,
  GUIA_MD,
  IMAGEN,
  KIT_PDF,
  LARGO,
  METRICAS_CSV,
  MUY_GRANDE,
  SIN_RED,
  TIPO_NO,
  subiendo,
} from "../../stories/fixtures/attachments.js";
import { generatorControl, IMAGES_CONFIG } from "../../stories/fixtures/cards.js";
import type { PendingAttachment } from "../../lib/attachments/attachments.js";
import type { VoiceControl } from "../../lib/voice/use-voice-note.js";
import type { VoiceNote } from "../../lib/voice/voice-note.js";
import { Composer, type ComposerExtras } from "./Composer.js";

/** Una voz de mentira para las barras: sube y baja como quien habla con pausas. */
const VOICE: Omit<VoiceControl, "note"> = {
  level: () => {
    const t = performance.now() / 1000;
    return Math.abs(Math.sin(t * 9) * Math.sin(t * 2.3) * Math.sin(t * 0.9));
  },
  onStart: fn(),
  onSend: fn(),
  onRetry: fn(),
  onDiscard: fn(),
};
const conNota = (note: VoiceNote): { voice: VoiceControl } => ({ voice: { ...VOICE, note } });

const meta = {
  title: "Chat/Composer",
  component: Composer,
  args: {
    value: "",
    onChange: fn(),
    onSubmit: fn(),
    onStop: fn(),
    busy: false,
    voice: { ...VOICE, note: { state: "idle" } },
  },
  // El texto vive en los args: escribir en la caja lo actualiza, y cambiar el
  // control "value" del panel llega a la caja (con un useState local, solo se
  // leía al montar).
  render: function Render(args) {
    const [, updateArgs] = useArgs<typeof args>();
    return (
      <div className="max-w-[752px] pt-12">
        <Composer
          {...args}
          onChange={(next) => {
            updateArgs({ value: next });
            args.onChange(next);
          }}
        />
      </div>
    );
  },
} satisfies Meta<typeof Composer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Vacio: Story = { name: "Vacío" };

export const ConTexto: Story = { args: { value: PEDIDO } };

/** El formato se ve mientras se escribe, con sus símbolos en gris (ADR-032). */
export const ConFormato: Story = {
  name: "Con formato",
  args: { value: PEDIDO_CORTO_CON_FORMATO },
};

/** Selecciona unas negritas de la caja: ahí sale la barra. */
async function selectBold(canvasElement: HTMLElement, text: string) {
  // Son un elemento aparte cuando ya cargó la caja con formato.
  const [bold] = await within(canvasElement).findAllByText(text, {}, { timeout: 5000 });
  bold?.closest<HTMLElement>("[role=textbox]")?.focus();
  if (bold) getSelection()?.selectAllChildren(bold);
}

/**
 * Sale al seleccionar texto; aquí, unas negritas. Va en un portal: igual que el
 * menú ＋, en "Lado a lado" sale solo en claro.
 */
export const BarraDeFormato: Story = {
  name: "Con formato · barra al seleccionar",
  args: { value: PEDIDO_CORTO_CON_FORMATO },
  play: ({ canvasElement }) => selectBold(canvasElement, "carrusel"),
};

/** En la app la caja está hasta abajo, y lo que flota cabe arriba. */
const withRoomAbove: Decorator = (Story) => (
  <div className="pt-36">
    <Story />
  </div>
);

/** Un clic en un enlace de la caja, y su tarjeta. También sale en un portal. */
async function openLink(canvasElement: HTMLElement, text: string) {
  const [link] = await within(canvasElement).findAllByText(text, {}, { timeout: 5000 });
  if (link) await userEvent.click(link);
  return within(await within(document.body).findByRole("dialog", { name: "Enlace" }));
}

/** De un enlace se ve su texto. A dónde lleva está en su tarjeta, al pasar el mouse. */
export const Enlace: Story = {
  name: "Con formato · enlace",
  args: { value: PEDIDO_CORTO_CON_FORMATO },
  play: async ({ canvasElement }) => {
    await openLink(canvasElement, "el menú");
  },
};

/** Ya se lee completa en la caja, así que no hay nada que quitarle. */
export const EnlaceSinTexto: Story = {
  name: "Con formato · enlace, una dirección sola",
  args: { value: "Los precios están en https://ejemplo.mx/menu" },
  play: async ({ canvasElement }) => {
    await openLink(canvasElement, "https://ejemplo.mx/menu");
  },
};

export const EnlaceEnEdicion: Story = {
  name: "Con formato · enlace en edición",
  args: { value: PEDIDO_CORTO_CON_FORMATO },
  decorators: withRoomAbove,
  play: async ({ canvasElement }) => {
    const card = await openLink(canvasElement, "el menú");
    await userEvent.click(card.getByRole("button", { name: "Editar enlace" }));
  },
};

export const EnlaceConError: Story = {
  name: "Con formato · enlace, dirección a medias",
  args: { value: PEDIDO_CORTO_CON_FORMATO },
  decorators: withRoomAbove,
  play: async ({ canvasElement }) => {
    const card = await openLink(canvasElement, "el menú");
    await userEvent.click(card.getByRole("button", { name: "Editar enlace" }));
    await userEvent.clear(card.getByLabelText("Dirección"));
    await userEvent.type(card.getByLabelText("Dirección"), "ejemplo{Enter}");
  },
};

/** Con «Enlace», en la barra: el texto ya está puesto y falta la dirección. */
export const EnlaceNuevo: Story = {
  name: "Con formato · enlace nuevo",
  args: { value: PEDIDO_CORTO_CON_FORMATO },
  decorators: withRoomAbove,
  play: async ({ canvasElement }) => {
    await selectBold(canvasElement, "Café La Ceiba");
    await userEvent.click(await within(document.body).findByRole("button", { name: "Enlace" }));
  },
};

export const ConFormatoLargo: Story = {
  name: "Con formato · largo (scroll)",
  args: { value: PEDIDO_CON_FORMATO },
};

/** Sin mouse se queda el <textarea>: los símbolos se ven, el formato no. */
export const EnTelefono: Story = {
  name: "En un teléfono (sin formato en vivo)",
  args: { value: PEDIDO_CORTO_CON_FORMATO },
  globals: { viewport: { value: "movil" } },
  beforeEach: () => {
    const matchMedia = window.matchMedia.bind(window);
    window.matchMedia = (query) => matchMedia(query.includes("hover") ? "not all" : query);
    return () => {
      window.matchMedia = matchMedia;
    };
  },
};

export const CercaDelTope: Story = {
  name: "Cerca del tope (contador)",
  args: { value: "a".repeat(Math.floor(MAX_MESSAGE_CHARS * 0.95)) },
};

export const PasadoDelTope: Story = {
  name: "Pasado del tope",
  args: { value: "a".repeat(MAX_MESSAGE_CHARS + 1) },
};

export const Ocupado: Story = {
  name: "Ocupado (Detener generación)",
  args: { busy: true },
};

export const Grande: Story = {
  name: "Grande (nuevo chat)",
  args: { large: true, placeholder: "¿Qué quieres publicar hoy?" },
};

// F10.9: los adjuntos (Claude Design "Chat Adjuntos" §1-2). Los chips se pintan
// con estados fijos: subir de verdad necesita la API.
const conAdjuntos = (items: PendingAttachment[], value = "") => ({
  value,
  attachments: { items, onAdd: fn(), onRemove: fn(), onRetry: fn() },
});

const crearImagen = (
  over: Partial<NonNullable<ComposerExtras["createImage"]>> = {},
): ComposerExtras["createImage"] => ({
  on: true,
  onChange: fn(),
  percent: IMAGES_CONFIG.generatePercent,
  generator: generatorControl(undefined, { generatorChosen: true }),
  ...over,
});

/**
 * El ＋ abierto: subir archivos, «Crear una imagen», «Buscar en la web» y «Estilo de
 * respuesta». El menú va en un portal: "Lado a lado" no lo pinta en los
 * dos temas (ver preview.tsx), cada tema se revisa con su opción de la barra.
 */
export const MenuAgregar: Story = {
  name: "Menú ＋ abierto",
  args: {
    ...conAdjuntos([]),
    webSearch: { on: false, onChange: fn() },
    createImage: crearImagen({ on: false }),
    responseStyle: { value: null, onChange: fn() },
  },
  render: (args) => (
    <div className="max-w-[752px] pt-64">
      <Composer {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    // AllBy…[0]: "Lado a lado" pinta la historia dos veces.
    const [trigger] = await within(canvasElement).findAllByLabelText("Agregar archivos y más");
    if (trigger) await userEvent.click(trigger);
  },
};

/**
 * F10.10 (Chat Web.html → ComposerConChip): "Buscar en la web" activado. El
 * chip obliga a buscar en este mensaje y se va al enviar.
 */
export const ComposerConChip: Story = {
  name: "Buscar en la web (chip)",
  args: {
    ...conAdjuntos([]),
    value: "¿Qué horario tiene hoy el Gran Museo del Mundo Maya?",
    webSearch: { on: true, onChange: fn() },
  },
};

/** El chip junto a adjuntos ya puestos, en la caja vacía. */
export const ChipConAdjuntos: Story = {
  name: "Buscar en la web con adjuntos",
  args: { ...conAdjuntos([IMAGEN, KIT_PDF]), webSearch: { on: true, onChange: fn() } },
};

/**
 * 2026-12-26: «Crear una imagen» prendido, con el generador al lado. Lo que se
 * escriba se genera al enviar, sin otro clic.
 */
export const CrearImagen: Story = {
  name: "Crear una imagen (chip y generador)",
  args: {
    ...conAdjuntos([]),
    value: "Un atardecer en el malecón de Progreso, con gente paseando",
    createImage: crearImagen(),
  },
};

export const CrearImagenVacio: Story = {
  name: "Crear una imagen · sin texto",
  args: { ...conAdjuntos([]), createImage: crearImagen() },
};

/** Una foto sola no es un pedido: hay que decir qué se quiere. */
export const CrearImagenConAdjuntos: Story = {
  name: "Crear una imagen · con foto y sin texto (no envía)",
  args: { ...conAdjuntos([IMAGEN]), createImage: crearImagen() },
};

/** Con uno en la lista no hay nada que elegir. */
/** F12.9 PR4: las opciones, dentro del mismo menú. */
export const MenuEstilo: Story = {
  name: "Menú ＋ · Estilo de respuesta",
  args: {
    ...MenuAgregar.args,
    responseStyle: { value: "conciso", onChange: fn() },
  },
  render: (args) => (
    <div className="max-w-[752px] pt-96">
      <Composer {...args} />
    </div>
  ),
  play: async (context) => {
    await MenuAgregar.play?.(context);
    const item = await within(document.body).findByRole("menuitem", {
      name: /Estilo de respuesta/,
    });
    await userEvent.click(item);
  },
};

/** El chip del estilo se queda en el chat; los otros dos se van al enviar. */
export const EstiloDeRespuesta: Story = {
  name: "Estilo de respuesta (chip)",
  args: { ...conAdjuntos([]), responseStyle: { value: "explicativo", onChange: fn() } },
};

export const EstiloConLosDemas: Story = {
  name: "Estilo de respuesta con otro chip · móvil",
  args: {
    ...conAdjuntos([IMAGEN, KIT_PDF]),
    value: "Un atardecer en el malecón de Progreso",
    createImage: crearImagen(),
    responseStyle: { value: "profesional", onChange: fn() },
  },
  globals: { viewport: { value: "movil" } },
};

export const CrearImagenUnGenerador: Story = {
  name: "Crear una imagen · un solo generador",
  args: {
    ...conAdjuntos([]),
    createImage: crearImagen({
      generator: generatorControl(undefined, { generators: IMAGES_CONFIG.generators.slice(0, 1) }),
    }),
  },
};

/** El chip se acorta para que quepan el selector y el micrófono. */
export const CrearImagenMovil: Story = {
  name: "Crear una imagen · móvil",
  args: {
    ...conAdjuntos([IMAGEN]),
    value: "Ponle un fondo de playa",
    createImage: crearImagen({
      generator: generatorControl("google:gemini-nano-banana-3", { generatorChosen: true }),
    }),
  },
  globals: { viewport: { value: "movil" } },
};

export const AdjuntosSubiendo: Story = {
  name: "Adjuntos · subiendo (envío en espera)",
  args: conAdjuntos(
    [subiendo(IMAGEN, 64), GUIA_MD, subiendo(KIT_PDF, 22)],
    "Usa esto para el carrusel",
  ),
};

export const AdjuntosSinTexto: Story = {
  name: "Adjuntos · listos, sin texto",
  args: conAdjuntos([IMAGEN, CAPTURA, METRICAS_CSV]),
};

export const AdjuntosConErrores: Story = {
  name: "Adjuntos · errores",
  args: conAdjuntos([IMAGEN, MUY_GRANDE, TIPO_NO, SIN_RED], "Revisa estos archivos"),
};

export const AdjuntosDemasiadoLargos: Story = {
  name: "Adjuntos · juntos pasan del presupuesto (bloquea)",
  args: conAdjuntos(TRES_LARGOS, "Compárame los tres trimestres"),
};

export const AdjuntosAvisosPdf: Story = {
  name: "Adjuntos · avisos de PDF (no bloquean)",
  args: conAdjuntos([ESCANEADO, LARGO], "Resúmeme estos dos documentos"),
};

export const AdjuntosPdfEscaneadoLargo: Story = {
  name: "Adjuntos · PDF escaneado de más (bloquea)",
  args: conAdjuntos([IMAGEN, ESCANEADO_LARGO], "Saca los gastos de este año"),
};

export const AdjuntosDiez: Story = {
  name: "Adjuntos · 10 de 10 (límite)",
  args: conAdjuntos(DIEZ, "Todo lo de la campaña de octubre"),
};

// 2026-12-27: las notas de voz. Cada estado de la barra que toma el lugar del ＋;
// en la app, el micrófono y el servidor los van pasando.

/** El navegador muestra su propio aviso encima; esto dice qué se está esperando. */
export const VozPermiso: Story = {
  name: "Nota de voz · pidiendo permiso",
  args: conNota({ state: "asking" }),
};

/** Enviar (o Enter) la transcribe y la manda; la ✕ la tira. */
export const VozGrabando: Story = {
  name: "Nota de voz · grabando",
  // `render` y no `args`: el tiempo cuenta desde que se abre la historia.
  render: (args) => (
    <div className="max-w-[752px] pt-12">
      <Composer
        {...args}
        {...conNota({ state: "recording", startedAt: performance.now() - 42_000 })}
      />
    </div>
  ),
};

/** En el último minuto dice cuánto cabe. */
export const VozCercaDelLimite: Story = {
  name: "Nota de voz · cerca de los 10 minutos",
  render: (args) => (
    <div className="max-w-[752px] pt-12">
      <Composer
        {...args}
        {...conNota({ state: "recording", startedAt: performance.now() - 552_000 })}
      />
    </div>
  ),
};

/** Todo se va en el mismo mensaje: lo escrito, los archivos, el chip y lo dicho. */
export const VozConTodo: Story = {
  name: "Nota de voz · con texto, adjuntos y chip",
  args: { ...conAdjuntos([IMAGEN, KIT_PDF], "Para el Café La Ceiba:"), createImage: crearImagen() },
  render: (args) => (
    <div className="max-w-[752px] pt-12">
      <Composer
        {...args}
        {...conNota({ state: "recording", startedAt: performance.now() - 12_000 })}
      />
    </div>
  ),
};

export const VozConTodoMovil: Story = {
  ...VozConTodo,
  name: "Nota de voz · con todo, móvil",
  globals: { viewport: { value: "movil" } },
};

/** No se manda mientras sube un archivo: saldría sin él. */
export const VozEsperandoArchivo: Story = {
  name: "Nota de voz · esperando un archivo",
  args: conAdjuntos([subiendo(IMAGEN, 64)]),
  render: VozGrabando.render,
};

export const VozTope: Story = {
  name: "Nota de voz · llegó a los 10 minutos",
  args: conNota({ state: "stopped", reason: "limit", seconds: 598 }),
};

/** Entró una llamada o se desconectó el micrófono: lo grabado se queda. */
export const VozCortada: Story = {
  name: "Nota de voz · se cortó el micrófono",
  args: conNota({ state: "stopped", reason: "interrupted", seconds: 73 }),
};

export const VozTranscribiendo: Story = {
  name: "Nota de voz · transcribiendo",
  args: conNota({ state: "transcribing", seconds: 42 }),
};

/** La grabación sigue ahí: reintentar no pide hablar otra vez. */
export const VozFallo: Story = {
  name: "Nota de voz · falló",
  args: conNota({ state: "failed", message: "No pudimos transcribir tu nota.", canRetry: true }),
};

export const VozFalloMovil: Story = {
  ...VozFallo,
  name: "Nota de voz · falló, móvil",
  globals: { viewport: { value: "movil" } },
};

/** Con algo escrito, Enviar vuelve: se manda sin la nota, que se queda. */
export const VozFalloConTexto: Story = {
  ...VozFalloMovil,
  name: "Nota de voz · falló, con texto, móvil",
  args: { ...VozFallo.args, value: PEDIDO },
};

/** Un rechazo de la grabación misma: mandarla otra vez daría lo mismo. */
export const VozNoSeLee: Story = {
  name: "Nota de voz · no se pudo leer",
  args: conNota({
    state: "failed",
    message: "No pudimos leer tu grabación. Grábala otra vez.",
    canRetry: false,
  }),
};

export const VozSilencio: Story = {
  name: "Nota de voz · no se oyó nada",
  args: conNota({ state: "silent" }),
};

/** Con texto escrito, Enviar sigue sirviendo y el aviso se va. */
export const VozBloqueada: Story = {
  name: "Nota de voz · permiso negado",
  args: { ...conNota({ state: "blocked", problem: "denied" }), value: PEDIDO },
};

export const VozBloqueadaMovil: Story = {
  name: "Nota de voz · permiso negado, móvil",
  args: conNota({ state: "blocked", problem: "denied" }),
  globals: { viewport: { value: "movil" } },
};

export const VozSinMicrofono: Story = {
  name: "Nota de voz · sin micrófono",
  args: conNota({ state: "blocked", problem: "no-mic" }),
};

export const VozMicrofonoOcupado: Story = {
  name: "Nota de voz · micrófono ocupado",
  args: conNota({ state: "blocked", problem: "in-use" }),
};

export const VozNoSoportada: Story = {
  name: "Nota de voz · el navegador no puede grabar",
  args: conNota({ state: "blocked", problem: "unsupported" }),
};
