import { Bookmark, Folder, Images, SlidersHorizontal, Target } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import {
  BUSINESS_FACTS_MAX_LENGTH,
  formalityZoneLabel,
  imageStyleDef,
  macroRegionLabel,
  MODO_ESTRATEGIA_META,
  MODOS_ESTRATEGIA,
  normalizeExpression,
  REFERENCE_EXAMPLE_REJECTED,
  resolveMacroRegion,
  verticalDeNicho,
  verticalLabel,
  VERTICALS,
  type BrandVoiceDto,
  type BrandVoiceExampleDto,
  type BrandVoiceReferenceExample,
  type ImageStyle,
  type ModoEstrategia,
  type UpdateBrandVoiceBody,
  type VerticalId,
} from "@presencia/shared";
import {
  Aviso,
  Campo,
  Invitacion,
  MarcaDeGuardado,
  Pill,
  Seccion,
  SeccionPlegable,
  SkeletonDePagina,
} from "./primitivas.js";
import { AprenderDeEdiciones } from "./AprenderDeEdiciones.js";
import { decidirAgregar, type ResultadoDeAgregar } from "../../lib/voz/agregar-rasgo.js";
import { AsiEscribes } from "./AsiEscribes.js";
import { GaleriaDeEstilos } from "./GaleriaDeEstilos.js";
import { MemoriaSeccion } from "./MemoriaSeccion.js";
import { RanuraEjemplo } from "./RanuraEjemplo.js";
import { UltimoEjemplo } from "./UltimoEjemplo.js";
import { FormalitySlider } from "../ui/FormalitySlider.js";
import { Select } from "../ui/Select.js";
import { TagInput } from "../ui/TagInput.js";
import { Textarea } from "../ui/Textarea.js";
import { TextInput } from "../ui/TextInput.js";
import { Toggle } from "../ui/Toggle.js";
import type { EstadoDeCampo } from "../../lib/autoguardado.js";
import { ApiError, apiFetch } from "../../lib/api.js";
import { useAutoguardado } from "../../lib/use-autoguardado.js";
import { useFoldersStore } from "../../stores/folders-store.js";
import { RUTA_DE_MI_VOZ, rutaDeVozDeCarpeta } from "../../lib/voz/ruta-de-voz.js";

// El editor de una voz (doc presencia-configuracion-voz-de-marca.md,
// diseño del mock de Claude Design, F9.7; reorganizada en F12.5 con "Voz de
// marca v3").
//
// F12.5: el orden va de lo que el creator entiende de un vistazo a lo
// técnico. «Así escribes» arriba, luego sus ejemplos (y el último ejemplo
// generado), identidad con los datos fijos, la memoria, y todo lo de registro,
// modismos, temas y CTAs plegado en «Ajustes finos». Nada se quitó: solo dejó
// de competir por la atención con lo que más pesa.
//
// Se guarda sola, campo por campo: cada cambio viaja como un PATCH parcial
// con solo lo que cambió (el schema lo permite: `undefined` = no tocar). Los
// textos esperan a que se deje de escribir; los chips, switches y selects
// salen al momento. Ver lib/autoguardado.ts.

// F12.7: lo usan Configuración › Voz de marca y la voz propia de una carpeta
// (`/carpetas/:id/voz`). Mismos campos y mismo autoguardado; cambia la ruta y a
// quién le hablan los textos. La de una carpeta no tiene Categoría ni Objetivo
// (Tendencias y Ritmo cuelgan de la Voz de marca) ni memoria, y sí el estilo
// de imagen, que en la del creator vive en su propia página.

/**
 * Qué voz se edita. No cambia con el editor montado: lo escrito y lo que falta
 * por guardar son de UNA voz (quien lo monta pone `key`).
 */
export type DestinoDeVoz =
  { tipo: "default" } | { tipo: "carpeta"; voiceId: string; folderId: string };

type CampoDeVoz = keyof UpdateBrandVoiceBody;

/** Los campos que viven dentro de «Ajustes finos». */
const CAMPOS_FINOS: CampoDeVoz[] = [
  "formality",
  "allowedExpressions",
  "bannedExpressions",
  "useAnglicisms",
  "keyTopics",
  "preferredCtas",
];

/** Las dos ranuras de «Tus ejemplos»; `null` es vacía. */
type Ranuras = [BrandVoiceReferenceExample | null, BrandVoiceReferenceExample | null];

function ranurasDe(voz: BrandVoiceDto): Ranuras {
  return [voz.referenceExamples[0] ?? null, voz.referenceExamples[1] ?? null];
}

/** El 400 con el que el servidor rechaza un ejemplo (ver brand-voice.service). */
function rechazoDeEjemplo(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    error.status === 400 &&
    (error.body as { code?: unknown } | undefined)?.code === REFERENCE_EXAMPLE_REJECTED
  );
}

export function EditorDeVoz({ destino }: { destino: DestinoDeVoz }) {
  const carpeta = destino.tipo === "carpeta" ? destino : null;
  const voiceEdited = useFoldersStore((s) => s.voiceEdited);
  const ruta = carpeta ? rutaDeVozDeCarpeta(carpeta.voiceId) : RUTA_DE_MI_VOZ;
  const invitacion = carpeta
    ? "Agrega esto para que el contenido de esta carpeta suene aún más a su voz."
    : "Agrega esto para que tu contenido suene aún más a ti.";

  const [voice, setVoice] = useState<BrandVoiceDto | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Bloque A
  const [marketCountry, setMarketCountry] = useState("");
  const [marketRegion, setMarketRegion] = useState("");
  const [niche, setNiche] = useState<string[]>([]);
  // "" en el <select> representa el NULL de la DB: "derívala de mi nicho".
  const [vertical, setVertical] = useState<VerticalId | "">("");
  // `""` = "no lo he elegido", que el servidor deriva de mis metas. Mismo
  // criterio que la categoría de arriba.
  const [modo, setModo] = useState<ModoEstrategia | "">("");
  const [modoDerivado, setModoDerivado] = useState<ModoEstrategia>("mantener");
  const [audience, setAudience] = useState("");

  // Bloque B
  const [formality, setFormality] = useState(50);
  const [allowedExpressions, setAllowedExpressions] = useState<string[]>([]);
  const [bannedExpressions, setBannedExpressions] = useState<string[]>([]);
  const [useAnglicisms, setUseAnglicisms] = useState(true);

  // Bloque C
  const [keyTopics, setKeyTopics] = useState<string[]>([]);
  const [preferredCtas, setPreferredCtas] = useState<string[]>([]);

  // Bloque D — hasta 2 slots, por posición. El ejemplo entero, no solo el
  // texto: guardar una ranura reenvía las dos, y sin el `sourceCardId` la
  // otra perdía de qué publicación salió (F12 PR13).
  const [examples, setExamples] = useState<Ranuras>([null, null]);

  // F12.5: «Así escribes», datos fijos y el último ejemplo.
  const [styleNotes, setStyleNotes] = useState<string[]>([]);
  const [businessFacts, setBusinessFacts] = useState("");
  const [ultimoEjemplo, setUltimoEjemplo] = useState<BrandVoiceExampleDto | null>(null);
  // Cuándo cambió la voz por última vez (lo dice el servidor en cada guardado):
  // si es después del último ejemplo, el ejemplo ya no suena a la voz actual.
  const [vozActualizada, setVozActualizada] = useState<string | null>(null);
  const [finosAbiertos, setFinosAbiertos] = useState(false);
  // F12.7: el estilo de imagen de la voz de una carpeta (lo guarda la galería).
  // Una vez abierta se queda montada: al volver a abrirla, releer la voz con un
  // cambio en camino marcaba el estilo anterior como elegido.
  const [estiloAbierto, setEstiloAbierto] = useState(false);
  const [estiloVisto, setEstiloVisto] = useState(false);
  const [imageStyle, setImageStyle] = useState<ImageStyle | null>(null);

  // Errores que se ven antes de mandar nada: un país de una letra o un nicho
  // vacío los rechazaría el servidor, y guardar a medias no tiene sentido.
  const [errorPais, setErrorPais] = useState<string | null>(null);
  // El último país que confirmó el servidor. Si lo escrito deja de ser
  // válido con un cambio anterior todavía en cola ("Pe" → "P"), ese cambio
  // se reemplaza por este: si no, se guardaba "Pe" mientras la pantalla
  // mostraba "P" con un error.
  const paisGuardado = useRef("");
  const [errorNicho, setErrorNicho] = useState<string | null>(null);
  // Modismos que el servidor sacó de "permitidos" por estar también en
  // "prohibidos". Con autoguardado eso pasa en un segundo, y sin este aviso
  // el chip simplemente desaparecía.
  const [quitadosPorConflicto, setQuitadosPorConflicto] = useState<string[]>([]);

  // Los ejemplos que confirmó el servidor. Si rechaza uno (400: la publicación
  // elegida ya no está disponible), la pantalla vuelve a estos: si no, el
  // ejemplo se veía guardado y viajaba otra vez en el siguiente guardado de
  // cualquiera de las dos ranuras, que también fallaba (revisión del PR13).
  const ejemplosGuardados = useRef<Ranuras>([null, null]);
  // Las ranuras tal como las dejó el último cambio de ejemplos. El PATCH manda
  // la lista sin huecos; guardar esto (y no lo que devuelve el servidor) evita
  // que, al volver tras un rechazo, el ejemplo de la ranura 2 salte a la 1.
  const ranurasPorGuardar = useRef<Ranuras>([null, null]);

  const auto = useAutoguardado<UpdateBrandVoiceBody>({
    combinar: (anterior, nuevo) => ({ ...anterior, ...nuevo }),
    // El rechazo de un ejemplo es para siempre: sale de la cola, y lo demás
    // del mismo PATCH (que el servidor tampoco guardó) vuelve.
    noReintentar: (error, parche) => {
      if (parche.referenceExamples === undefined || !rechazoDeEjemplo(error)) return null;
      const resto = { ...parche };
      delete resto.referenceExamples;
      return {
        campos: ["referenceExamples"],
        resto: Object.keys(resto).length > 0 ? resto : null,
      };
    },
    enviar: async (parche) => {
      // Al salir, lo pendiente es justo lo que lleva este parche.
      const ranurasEnviadas = ranurasPorGuardar.current;
      let updated: BrandVoiceDto;
      try {
        updated = await apiFetch<BrandVoiceDto>(ruta, {
          method: "PATCH",
          body: parche,
        });
      } catch (e) {
        // Solo si el servidor dijo que fueron los ejemplos: un 400 de otro
        // campo del mismo PATCH no los regresa (review del PR 14).
        if (
          parche.referenceExamples !== undefined &&
          rechazoDeEjemplo(e) &&
          !auto.tienePendiente("referenceExamples")
        ) {
          ranurasPorGuardar.current = ejemplosGuardados.current;
          setExamples(ejemplosGuardados.current);
        }
        throw e;
      }
      if (carpeta) voiceEdited(carpeta.voiceId);
      // Lo que guardó el servidor, en la ranura en la que estaba: la lista
      // llega sin huecos y en el mismo orden.
      if (parche.referenceExamples !== undefined) {
        let i = 0;
        ejemplosGuardados.current = ranurasEnviadas.map((ranura) =>
          ranura ? (updated.referenceExamples[i++] ?? null) : null,
        ) as Ranuras;
      }
      // Solo lo que el SERVIDOR decide, y solo si no se volvió a escribir
      // mientras viajaba: pisar un campo recién editado con la respuesta del
      // envío anterior borraría lo último que el usuario tecleó.
      setModoDerivado(updated.modoDerivado);
      setVozActualizada(updated.updatedAt);
      paisGuardado.current = updated.marketCountry;
      // "Prohibido gana" (brand-voice.service.ts::resolveConflicts): guardar
      // una lista puede cambiar la otra.
      if (!auto.tienePendiente("allowedExpressions") && !auto.tienePendiente("bannedExpressions")) {
        // Contra lo que se MANDÓ, no contra el estado: un cambio inmediato
        // sale dentro del mismo onChange, antes del render que lo pinta, así
        // que el estado que ve este closure todavía es el de antes.
        const enviados = parche.allowedExpressions ?? allowedExpressions;
        const quitados = enviados.filter((term) => !updated.allowedExpressions.includes(term));
        if (quitados.length > 0) {
          setQuitadosPorConflicto(quitados);
        }
        setAllowedExpressions(updated.allowedExpressions);
        setBannedExpressions(updated.bannedExpressions);
      }
    },
  });

  function guardar<K extends CampoDeVoz>(
    campo: K,
    valor: UpdateBrandVoiceBody[K],
    inmediato = false,
  ) {
    auto.programar(campo, { [campo]: valor }, { inmediato });
  }

  useEffect(() => {
    apiFetch<BrandVoiceDto>(ruta)
      .then((data) => {
        setVoice(data);
        setMarketCountry(data.marketCountry);
        paisGuardado.current = data.marketCountry;
        setMarketRegion(data.marketRegion ?? "");
        setNiche(data.niche);
        setVertical(data.vertical ?? "");
        setModo(data.modo ?? "");
        setModoDerivado(data.modoDerivado);
        setAudience(data.audience ?? "");
        setFormality(data.formality);
        setAllowedExpressions(data.allowedExpressions);
        setBannedExpressions(data.bannedExpressions);
        setUseAnglicisms(data.useAnglicisms);
        setKeyTopics(data.keyTopics);
        setPreferredCtas(data.preferredCtas);
        ejemplosGuardados.current = ranurasDe(data);
        ranurasPorGuardar.current = ejemplosGuardados.current;
        setExamples(ejemplosGuardados.current);
        setStyleNotes(data.styleNotes);
        setBusinessFacts(data.businessFacts ?? "");
        setUltimoEjemplo(data.lastVoiceExample);
        setVozActualizada(data.updatedAt);
        setImageStyle(data.imageStyle);
      })
      .catch((e: unknown) =>
        setLoadError(e instanceof ApiError ? e.message : "No se pudo cargar esta voz."),
      );
  }, [ruta]);

  // Doc §6 "Modismos en conflicto": mismo modismo en las dos listas.
  // normalizeExpression (shared) es la misma función que usa el servidor
  // (brand-voice.service.ts::resolveConflicts) para aplicar "prohibido
  // gana" de verdad al persistir — con acentos incluidos ("café"/"cafe"
  // cuentan como el mismo modismo). El warning inline solo avisa lo que el
  // servidor sí va a resolver.
  const prohibidosNormalizados = useMemo(
    () => new Set(bannedExpressions.map(normalizeExpression)),
    [bannedExpressions],
  );
  const conflictingTerm = allowedExpressions.find((term) =>
    prohibidosNormalizados.has(normalizeExpression(term)),
  );

  // «Ajustes finos» se abre solo si adentro hay algo que el creator tiene que
  // ver: un guardado que falló o un modismo en las dos listas. Plegado, el
  // error quedaba escondido (revisión del PR5).
  const errorEnFinos = CAMPOS_FINOS.some((campo) => auto.estado(campo)?.tipo === "error");
  const finosVisibles = finosAbiertos || errorEnFinos || Boolean(conflictingTerm);

  // Lo que el servidor va a usar si el select queda en automático. Se calcula
  // con las MISMAS funciones que usa la API (shared/verticals.ts): si la
  // pantalla derivara por su cuenta, podría decirle al usuario que buscamos
  // en una vertical y buscar en otra.
  const verticalDerivada = useMemo(() => verticalDeNicho(niche), [niche]);
  const regionEfectiva = useMemo(
    () => resolveMacroRegion(marketCountry, marketRegion.trim() || null),
    [marketCountry, marketRegion],
  );

  function cambiarEjemplo(slot: 0 | 1, ejemplo: BrandVoiceReferenceExample | null) {
    const siguientes: Ranuras = [...examples];
    siguientes[slot] = ejemplo;
    ranurasPorGuardar.current = siguientes;
    setExamples(siguientes);
    guardar(
      "referenceExamples",
      siguientes.filter((e): e is BrandVoiceReferenceExample => e !== null),
      true,
    );
  }

  // «Agregar» de «Aprender de mis ediciones»: mismo autoguardado que editar a
  // mano, y ESPERA a que el servidor lo confirme. Si no, la decisión se anotaba
  // aunque el rasgo nunca se guardara (revisión del PR6).
  // La decisión es la misma que la del hallazgo de voz de Analíticas
  // (lib/voz/agregar-rasgo.ts); aquí se escribe con el autoguardado.
  async function agregarRasgo(rasgo: string): Promise<ResultadoDeAgregar> {
    const decision = decidirAgregar(styleNotes, rasgo);
    if (decision.tipo === "ya_esta") return "ok";
    if (decision.tipo === "lleno" || decision.tipo === "contradice") return decision.tipo;
    setStyleNotes(decision.siguientes);
    guardar("styleNotes", decision.siguientes, true);
    return (await auto.vaciar()) ? "ok" : "error";
  }

  // `#asi-escribes` ("Ver mi voz" / "Revisar mi voz" de Analíticas): la
  // sección existe hasta que llega la voz, así que se busca al cargar.
  const { hash } = useLocation();
  useEffect(() => {
    if (!voice || hash !== "#asi-escribes") return;
    const destino = document.getElementById("asi-escribes");
    destino?.scrollIntoView({ behavior: "smooth", block: "start" });
    destino?.focus({ preventScroll: true });
  }, [voice, hash]);

  if (loadError) return <p className="text-sm text-error-fg">{loadError}</p>;
  if (!voice) return <SkeletonDePagina />;

  return (
    <>
      <AsiEscribes
        rasgos={styleNotes}
        deCarpeta={carpeta !== null}
        estado={auto.estado("styleNotes")}
        onCambiar={(rasgos) => {
          setStyleNotes(rasgos);
          guardar("styleNotes", rasgos, true);
        }}
      />

      {/* F12.5 voz viva: entre «Así escribes» y «Tus ejemplos» (Voz de marca
          v3). Lo aceptado entra por el mismo autoguardado que editar a mano. */}
      <AprenderDeEdiciones ruta={ruta} onAgregar={agregarRasgo} />

      <Seccion
        icono={Bookmark}
        titulo={carpeta ? "Ejemplos" : "Tus ejemplos"}
        subtitulo={`Hasta 2 publicaciones que suenan a ${carpeta ? "esta voz" : "ti"}. Las usamos como referencia: imitamos su ritmo y su vocabulario, no su contenido.`}
      >
        <div className="flex flex-col gap-2">
          <div className="grid gap-4 md:grid-cols-2">
            {([0, 1] as const).map((slot) => (
              <RanuraEjemplo
                key={slot}
                numero={slot === 0 ? 1 : 2}
                ejemplo={examples[slot]}
                otroSourceCardId={examples[slot === 0 ? 1 : 0]?.sourceCardId}
                otroTexto={examples[slot === 0 ? 1 : 0]?.text}
                onGuardar={(ejemplo) => cambiarEjemplo(slot, ejemplo)}
                onQuitar={() => cambiarEjemplo(slot, null)}
              />
            ))}
          </div>
          <EstadoDeEjemplos estado={auto.estado("referenceExamples")} />
        </div>
        {/* Preview manual (doc §5): un botón, nunca en cada cambio. Un campo
            que la pantalla ya sabe inválido tampoco está guardado: el ejemplo
            saldría con el valor anterior, y se cobraría igual. */}
        <UltimoEjemplo
          ruta={ruta}
          ultimo={ultimoEjemplo}
          vozCambio={
            ultimoEjemplo !== null &&
            vozActualizada !== null &&
            new Date(vozActualizada) > new Date(ultimoEjemplo.generatedAt)
          }
          antesDePedir={async () => (await auto.vaciar()) && !errorPais && !errorNicho}
          onNuevo={setUltimoEjemplo}
        />
      </Seccion>

      <Seccion
        icono={Target}
        titulo="Identidad y audiencia"
        subtitulo="A quién le hablas, desde dónde y qué nunca debemos inventar."
      >
        <Campo
          label="Mercado"
          htmlFor="market-country"
          extra={carpeta ? undefined : <Pill>Heredado del onboarding</Pill>}
          estado={combinar(auto.estado("marketCountry"), auto.estado("marketRegion"))}
          error={errorPais}
        >
          <div className="grid gap-2.5 md:grid-cols-2">
            <TextInput
              id="market-country"
              aria-label="País"
              maxLength={56}
              value={marketCountry}
              placeholder="País"
              onChange={(e) => {
                const valor = e.target.value;
                setMarketCountry(valor);
                if (valor.trim().length < 2) {
                  setErrorPais("Escribe el país: al menos dos letras.");
                  if (auto.tienePendiente("marketCountry")) {
                    guardar("marketCountry", paisGuardado.current);
                  }
                  return;
                }
                setErrorPais(null);
                guardar("marketCountry", valor.trim());
              }}
            />
            <TextInput
              aria-label="Región"
              maxLength={80}
              value={marketRegion}
              placeholder="Región (ej. Yucatán)"
              onChange={(e) => {
                setMarketRegion(e.target.value);
                // "" -> null (borra el campo guardado), no undefined (que el
                // PATCH interpretaría como "no tocar" y dejaría el valor viejo).
                guardar("marketRegion", e.target.value.trim() || null);
              }}
            />
          </div>
        </Campo>

        <Campo
          label="Nicho / audiencia"
          htmlFor="niche"
          estado={combinar(auto.estado("niche"), auto.estado("audience"))}
          error={errorNicho}
        >
          <TagInput
            id="niche"
            value={niche}
            onChange={(next) => {
              setNiche(next);
              if (next.length === 0) {
                setErrorNicho(
                  carpeta
                    ? "Necesitas al menos un nicho: dice de qué trata su contenido."
                    : "Necesitas al menos un nicho: con él buscamos tus tendencias.",
                );
                return;
              }
              setErrorNicho(null);
              guardar("niche", next, true);
            }}
            maxItems={20}
            maxLength={40}
            placeholder="Escribe y presiona Enter…"
          />
          <Textarea
            id="audience"
            aria-label="Detalle de tu audiencia"
            maxLength={500}
            value={audience}
            onChange={(e) => {
              setAudience(e.target.value);
              guardar("audience", e.target.value.trim() || null);
            }}
            rows={2}
            className="mt-2.5"
            placeholder="Detalle adicional: edad, intereses, pain points…"
          />
          {!audience.trim() && <Invitacion>{invitacion}</Invitacion>}
        </Campo>

        {!carpeta && (
          <>
            <Campo
              label="Categoría"
              htmlFor="vertical"
              estado={auto.estado("vertical")}
              hint={
                vertical === ""
                  ? verticalDerivada
                    ? `Por tu nicho buscamos tendencias de ${verticalLabel(verticalDerivada)}, en ${macroRegionLabel(regionEfectiva)}. Cámbiala si no es lo tuyo.`
                    : `Tu nicho no cayó en ninguna categoría, así que buscamos tendencias generales de ${macroRegionLabel(regionEfectiva)}. Elige una para afinarlas.`
                  : `Buscamos tendencias de esta categoría en ${macroRegionLabel(regionEfectiva)}.`
              }
            >
              <Select
                id="vertical"
                value={vertical}
                onChange={(e) => {
                  const valor = e.target.value as VerticalId | "";
                  setVertical(valor);
                  // "" -> null: vuelve a la derivación automática por nicho.
                  guardar("vertical", valor || null, true);
                }}
              >
                <option value="">Detectar por mi nicho</option>
                {VERTICALS.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </Select>
            </Campo>

            {/* El chip de Ritmo enlaza acá: es donde promete que se cambia. */}
            <Campo
              label="Objetivo (Modo)"
              htmlFor="modo"
              estado={auto.estado("modo")}
              hint={
                modo === ""
                  ? `Por tus metas asumimos "${MODO_ESTRATEGIA_META[modoDerivado].label}". Con esto ajustamos cuántas publicaciones por semana te proponemos.`
                  : MODO_ESTRATEGIA_META[modo].ayuda
              }
            >
              <Select
                id="modo"
                value={modo}
                onChange={(e) => {
                  const valor = e.target.value as ModoEstrategia | "";
                  setModo(valor);
                  guardar("modo", valor || null, true);
                }}
              >
                <option value="">Deducirlo de mis metas</option>
                {MODOS_ESTRATEGIA.map((valor) => (
                  <option key={valor} value={valor}>
                    {MODO_ESTRATEGIA_META[valor].emoji} {MODO_ESTRATEGIA_META[valor].label}
                  </option>
                ))}
              </Select>
            </Campo>
          </>
        )}

        <Campo
          label={carpeta ? "Datos fijos" : "Datos fijos de tu marca"}
          htmlFor="business-facts"
          estado={auto.estado("businessFacts")}
          hint={
            <span className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5">
                <Folder size={13} strokeWidth={1.7} aria-hidden />
                {carpeta ? (
                  <span>
                    Las{" "}
                    <Link
                      to={`/carpetas/${carpeta.folderId}`}
                      className="font-semibold text-accent hover:underline"
                    >
                      instrucciones de la carpeta
                    </Link>{" "}
                    mandan sobre esto.
                  </span>
                ) : (
                  <span>
                    En una carpeta mandan sus instrucciones y, si la tiene, su voz propia.
                  </span>
                )}
              </span>
              <span>
                {businessFacts.length} / {BUSINESS_FACTS_MAX_LENGTH}
              </span>
            </span>
          }
        >
          <p className="-mt-1 mb-2 text-xs text-fg-secondary">
            Lo que siempre debemos saber y nunca inventar: horario, dirección, WhatsApp, link de
            reservas, precios base.
          </p>
          <Textarea
            id="business-facts"
            maxLength={BUSINESS_FACTS_MAX_LENGTH}
            value={businessFacts}
            onChange={(e) => {
              setBusinessFacts(e.target.value);
              // "" -> null: vaciarlo es borrarlos.
              guardar("businessFacts", e.target.value.trim() || null);
            }}
            rows={4}
            placeholder="Ej. Abrimos de lunes a sábado de 8 a 14 h. WhatsApp 999 123 4567. Reservas: tusitio.mx/reservas."
          />
          {carpeta && !businessFacts.trim() && (
            <Invitacion>
              No copiamos los de tu Voz de marca, para que no salgan aquí. Escribe los de este
              cliente o proyecto.
            </Invitacion>
          )}
        </Campo>
      </Seccion>

      {!carpeta && <MemoriaSeccion />}

      {carpeta && (
        <SeccionPlegable
          icono={Images}
          titulo="Estilo de imagen"
          resumen={`${imageStyleDef(imageStyle).name} · cuando no pides otro en el chat`}
          abierta={estiloAbierto}
          montada={estiloVisto}
          onAlternar={() => {
            setEstiloVisto(true);
            setEstiloAbierto((v) => !v);
          }}
        >
          <GaleriaDeEstilos
            ruta={ruta}
            insignia="Elegido"
            notaSinElegir={
              <>
                Empieza con <b>Fotográfico natural</b>. Elige otro cuando quieras; se guarda solo.
              </>
            }
            avisoAlGuardar={(nombre) =>
              `Guardado. Las imágenes de esta carpeta saldrán en ${nombre}.`
            }
            onElegido={(estilo) => {
              setImageStyle(estilo);
              voiceEdited(carpeta.voiceId);
            }}
          />
        </SeccionPlegable>
      )}

      {/* «Ajustes finos» (F12.5): registro, modismos, anglicismos, temas y
          CTAs. Plegado por defecto con su resumen: siguen ahí para quien los
          quiera, sin competir con «Así escribes». */}
      <SeccionPlegable
        icono={SlidersHorizontal}
        titulo="Ajustes finos"
        resumen={
          <>
            {formalityZoneLabel(formality)} · {allowedExpressions.length}{" "}
            {allowedExpressions.length === 1 ? "modismo permitido" : "modismos permitidos"} ·
            Anglicismos: {useAnglicisms ? "sí" : "no"} · {keyTopics.length}{" "}
            {keyTopics.length === 1 ? "tema" : "temas"}
          </>
        }
        error={errorEnFinos ? "Un cambio de aquí no se guardó. Revísalo abajo." : null}
        abierta={finosVisibles}
        onAlternar={() => setFinosAbiertos((v) => !v)}
      >
        <Campo label="Formalidad" htmlFor="formality" estado={auto.estado("formality")}>
          <FormalitySlider
            id="formality"
            value={formality}
            onChange={(valor) => {
              setFormality(valor);
              // register no se manda: el servidor lo recalcula desde formality
              // (brand-voice.service.ts::reconcileFormality, doc §4).
              guardar("formality", valor);
            }}
          />
        </Campo>

        <div className="grid gap-4 md:grid-cols-2">
          <Campo
            label="Modismos permitidos"
            htmlFor="allowed-expressions"
            tono="permitido"
            estado={auto.estado("allowedExpressions")}
            hint="Aparecen cuando encajan de forma natural — nunca forzados."
          >
            <TagInput
              id="allowed-expressions"
              value={allowedExpressions}
              onChange={(next) => {
                setAllowedExpressions(next);
                setQuitadosPorConflicto([]);
                guardar("allowedExpressions", next, true);
              }}
              tono="permitido"
              enConflicto={(tag) => prohibidosNormalizados.has(normalizeExpression(tag))}
              maxItems={20}
              maxLength={40}
              placeholder="Agregar…"
            />
          </Campo>
          <Campo
            label="Modismos prohibidos"
            htmlFor="banned-expressions"
            tono="prohibido"
            estado={auto.estado("bannedExpressions")}
            hint="Nunca aparecen, ni siquiera citados."
          >
            <TagInput
              id="banned-expressions"
              value={bannedExpressions}
              onChange={(next) => {
                setBannedExpressions(next);
                setQuitadosPorConflicto([]);
                guardar("bannedExpressions", next, true);
              }}
              tono="prohibido"
              maxItems={20}
              maxLength={40}
              placeholder="Agregar…"
            />
          </Campo>
        </div>
        {quitadosPorConflicto.length > 0 && !conflictingTerm && (
          <Aviso>
            {quitadosPorConflicto.map((term) => `«${term}»`).join(", ")}{" "}
            {quitadosPorConflicto.length === 1
              ? "estaba en las dos listas — lo dejamos"
              : "estaban en las dos listas — los dejamos"}{" "}
            solo en <b>prohibidos</b>, por seguridad.
          </Aviso>
        )}
        {conflictingTerm && (
          <Aviso>
            <b>«{conflictingTerm}»</b> está en las dos listas — lo tratamos como <b>prohibido</b>{" "}
            por seguridad.
          </Aviso>
        )}

        <div>
          <div className="flex items-center justify-between gap-4 rounded-md border border-line bg-surface px-3.5 py-2.5">
            <div>
              <div className="flex items-center gap-2">
                <p className="font-display text-sm font-semibold text-fg">Permitir anglicismos</p>
                <MarcaDeGuardado estado={auto.estado("useAnglicisms")} />
              </div>
              <p className="mt-0.5 text-[11.5px] text-fg-secondary">
                Palabras en inglés como «engagement», «reels» o «tips».
              </p>
            </div>
            <Toggle
              checked={useAnglicisms}
              onChange={(next) => {
                setUseAnglicisms(next);
                guardar("useAnglicisms", next, true);
              }}
              label="Permitir anglicismos"
            />
          </div>
          {/* El switch no vive en un Campo: su error se dice acá, no solo con
            el ícono de la marca. */}
          <ErrorDeGuardado estado={auto.estado("useAnglicisms")} />
        </div>
        <Campo
          label="Temas clave / pilares de contenido"
          htmlFor="key-topics"
          estado={auto.estado("keyTopics")}
        >
          <TagInput
            id="key-topics"
            value={keyTopics}
            onChange={(next) => {
              setKeyTopics(next);
              guardar("keyTopics", next, true);
            }}
            maxItems={20}
            maxLength={40}
            placeholder="Escribe y presiona Enter…"
          />
          {keyTopics.length === 0 && <Invitacion>{invitacion}</Invitacion>}
        </Campo>
        <Campo
          label="CTAs preferidos"
          htmlFor="preferred-ctas"
          estado={auto.estado("preferredCtas")}
        >
          <TagInput
            id="preferred-ctas"
            value={preferredCtas}
            onChange={(next) => {
              setPreferredCtas(next);
              guardar("preferredCtas", next, true);
            }}
            maxItems={20}
            maxLength={80}
            placeholder="Escribe y presiona Enter…"
          />
          {preferredCtas.length === 0 && <Invitacion>{invitacion}</Invitacion>}
        </Campo>
      </SeccionPlegable>
    </>
  );
}

/** La marca de los ejemplos va debajo de las ranuras: no tienen un label propio. */
function EstadoDeEjemplos({ estado }: { estado: EstadoDeCampo | undefined }) {
  if (!estado) return null;
  if (estado.tipo === "error") return <ErrorDeGuardado estado={estado} />;
  return (
    <div className="flex justify-end">
      <MarcaDeGuardado estado={estado} />
    </div>
  );
}

/** El mensaje de un guardado que falló, para lo que no está dentro de un Campo. */
function ErrorDeGuardado({ estado }: { estado: EstadoDeCampo | undefined }) {
  if (estado?.tipo !== "error") return null;
  return (
    <p role="alert" className="mt-1.5 text-xs text-error-fg">
      {estado.mensaje}
    </p>
  );
}

/**
 * El estado de un campo que guarda dos cosas (país y región, nicho y detalle):
 * un error manda sobre todo, después "guardando", después "guardado".
 */
function combinar(...estados: Array<EstadoDeCampo | undefined>): EstadoDeCampo | undefined {
  return (
    estados.find((e) => e?.tipo === "error") ??
    estados.find((e) => e?.tipo === "guardando") ??
    estados.find((e) => e?.tipo === "guardado")
  );
}
