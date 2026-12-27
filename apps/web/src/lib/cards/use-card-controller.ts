import { useEffect, useMemo, useState } from "react";
import {
  assetContentUrl,
  attachmentContentUrl,
  carouselAspect,
  FIRST_SLIDE_ID,
  IMAGE_ASPECT_OPTIONS,
  IMAGE_JOB_STALE_MS,
  imageStyleDef,
  jobGenerator,
  NETWORK_LABELS,
  NETWORK_MAX_IMAGES,
  repeatableGenerator,
  startingGenerator,
  styleReferenceOf,
  styleReferencesFor,
  type CardImageJob,
  type CardImageVersionDto,
  type CarouselSlide,
  type GenerateCardImageBody,
  type ImageAspectRatio,
  type ImageStyle,
  type PublicationCardDto,
  type QuotaStatusDto,
  type RestyleCarouselBody,
  type SameStyle,
  type StyleReference,
} from "@presencia/shared";
import type { CardMediaActions, GenerateInput } from "../../components/cards/CardMedia.js";
import type { StyleReferenceControl } from "../../components/cards/StyleReferenceRow.js";
import type { SentStyleReference } from "../../components/cards/StyleReferences.js";
import type { GeneratorControl } from "../../components/images/GeneratorPicker.js";
import { ApiError } from "../api.js";
import {
  addCardSlide,
  cancelCardSchedule,
  deleteCardSlide,
  editCardImage,
  fetchCardImageVersions,
  fetchChatImages,
  generateCardImage,
  reorderCardSlides,
  rescheduleCard,
  restyleCarousel,
  selectCardImage,
  setCardSlidesAspect,
  setCardStyleReference,
  updateAssetAlt,
  updateCardSlide,
  uploadCardImage,
  cardImageFromAttachment,
  cardImageFromLibrary,
} from "../cards-api.js";
import { cuotaAgotadaDe } from "../cuota-agotada.js";
import { useImagesConfig } from "../use-images-config.js";
import { effectiveImageJob, imageFileProblem } from "./card-image.js";
import { describedEmptySlides, missingImageRequest, requestedImages } from "./generate-request.js";
import { planMissing } from "./missing-plan.js";
import { useCard, useCardsStore, useChatCards } from "../../stores/cards-store.js";
import {
  imageDraftOf,
  useImageDraftStore,
  type ImageDraft,
} from "../../stores/image-draft-store.js";
import { useScheduleDrawerStore } from "../../stores/schedule-drawer-store.js";
import { useToastStore } from "../../stores/toast-store.js";
import { slideLabel } from "./slide-label.js";
import { versionsOfSlide } from "./slide-versions.js";

/**
 * Todo lo que se puede HACER con una card viva: imagen (generar, editar,
 * subir, elegir, alt), programar y cancelar. Vivía dentro de
 * PublicationCard, pegado a la card grande del chat; en F10.5 la card del
 * chat es compacta y las acciones se hacen en el panel de publicación, así
 * que la lógica pasa a un hook que cualquier superficie puede usar.
 */
/**
 * F10.6: el carrusel de la card. Las acciones de imagen de un slide son las
 * mismas piezas de siempre (composer, versiones, ajustar), apuntadas a ESE
 * slide con `mediaFor`.
 */
export interface CarouselActions {
  slides: CarouselSlide[];
  /** Cuántas imágenes acepta la red. */
  max: number;
  aspect: ImageAspectRatio;
  aspectOptions: readonly ImageAspectRatio[];
  /** Los slides que está llenando el trabajo que corre ahora. */
  generatingIds: string[];
  /** Un cambio de estructura (agregar, quitar, ordenar, recortar) en camino. */
  changing: boolean;
  /** Un pedido de generar en camino (todavía sin trabajo en la card). */
  requesting: boolean;
  /**
   * F10.6.1: UN estilo para todo el carrusel (que se vea como una pieza). Lo
   * comparten el chip de la barra, el de cada slide y "Generar las que faltan".
   */
  style: ImageStyle;
  setStyle: (style: ImageStyle) => void;
  /** El generador, también uno para todos; ausente mientras no llega el config. */
  generator?: GeneratorControl;
  /** La imagen de la que toman el estilo todos los slides. Manda sobre `style`. */
  reference?: StyleReferenceControl;
  mediaFor: (slide: CarouselSlide, index: number) => CardMediaActions | undefined;
  add: () => Promise<boolean>;
  remove: (slideId: string) => void;
  reorder: (slideIds: string[]) => void;
  setAspect: (aspect: ImageAspectRatio) => void;
  /** Genera en un solo trabajo los slides que tienen prompt y no imagen. */
  generateMissing: () => void;
  /** Lo que costaría `generateMissing`, en % del mes; null si no hay nada que generar. */
  missingPercent: number | null;
  missingCount: number;
  /** Las imágenes de las que `generateMissing` toma el estilo; vacío si ninguna es de ese estilo. */
  missingReferences: SentStyleReference[];
  /**
   * Pulido post-F12.7, PR C: pasar las imágenes que ya tiene el carrusel al
   * estilo del chip, conservando cada una. Undefined si no hay imágenes.
   */
  restyle: CarouselRestyle | undefined;
}

/** «Aplicar a las N imágenes» y lo que dejó el último intento (ver `CarouselActions.restyle`). */
export interface CarouselRestyle {
  /** Cuántos slides tienen imagen: los que se convierten. */
  count: number;
  /**
   * El estilo elegido en el chip si es otro que el de las imágenes (el del
   * último trabajo, o el de la voz): entonces se ofrece aplicarlo. Null si no.
   */
  pending: ImageStyle | null;
  /** Lo que cuesta aplicarlo a las `count`, en % del mes. */
  percent: number | null;
  apply: () => void;
  /** El «Aplicar a todo» que corre ahora: a qué estilo y cuántas. */
  running: { style: ImageStyle; count: number } | null;
  /**
   * Las que no salieron en el último «Aplicar a todo» (siguen en el carrusel
   * con imagen): conservan la suya y no se cobraron.
   */
  failed: {
    count: number;
    total: number;
    style: ImageStyle;
    percent: number | null;
    retry: () => void;
  } | null;
}

export interface CardController {
  card: PublicationCardDto | undefined;
  /** El trabajo de imagen como hay que mostrarlo ahora (ver effectiveImageJob). */
  imageJob: CardImageJob | null;
  /** Solo cuando la card se puede editar y no es de video. */
  media: CardMediaActions | undefined;
  /** F10.6: solo en una card editable que ya es carrusel. */
  carousel: CarouselActions | undefined;
  /**
   * 2026-12-24: generar de un clic lo que le falta a la card, sea carrusel o
   * imagen suelta, con su precio. Undefined si no le falta nada, si algo lo
   * impide (la referencia ya no está, un slide no dice qué lleva) o si el
   * precio no ha llegado: entonces el aviso solo lleva al editor.
   */
  fillMissing: { count: number; percent: number; busy: boolean; run: () => void } | undefined;
  /** F10.6: convierte la imagen suelta en carrusel (agrega el segundo slide). */
  startCarousel: (() => Promise<boolean>) | undefined;
  busy: boolean;
  openSchedule: () => void;
  cancel: () => void;
  /** Cuota agotada al pedir algo que cobra: quien lo usa monta el modal. */
  cuota: QuotaStatusDto | null;
  dismissCuota: () => void;
  /** Para lo que cobra fuera de este hook (el cambio por IA del panel). */
  showCuota: (cuota: QuotaStatusDto) => void;
}

/**
 * `withMedia: false` es para quien solo programa o cancela (la card compacta
 * del chat): no pide el historial de imágenes, que sería una petición por
 * card del chat sin nadie que lo muestre.
 */
export function useCardController(
  cardId: string | undefined,
  { withMedia = true }: { withMedia?: boolean } = {},
): CardController {
  const toast = useToastStore((s) => s.show);
  const openDrawer = useScheduleDrawerStore((s) => s.open);
  const applyCards = useCardsStore((s) => s.apply);
  const card = useCard(cardId);
  const chatCards = useChatCards(card?.chatId ?? undefined);
  // Con la card ya cargada: el estilo por defecto es el de la voz de SU chat.
  const imagesConfig = useImagesConfig(card?.chatId ?? null, {
    enabled: withMedia && card !== undefined,
  });
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [requestingImage, setRequestingImage] = useState(false);
  const [changingSlides, setChangingSlides] = useState(false);
  const [savingReference, setSavingReference] = useState(false);
  // Lo que ya eligió en el editor sin generar todavía. Fuera del componente
  // porque el drawer de programación también genera, y al abrirse desmonta este
  // panel (image-draft-store.ts).
  const drafts = useImageDraftStore((s) => s.byCard);
  const setDraft = useImageDraftStore((s) => s.set);
  const clearDraftChips = useImageDraftStore((s) => s.clearChips);
  const draft: ImageDraft = card ? imageDraftOf(drafts, card) : {};
  // El estilo que eligió para el carrusel; null = el de arranque (el del
  // último trabajo, o el de su voz). Antes cada slide tenía el suyo y
  // "Generar las que faltan" no veía ninguno (bug del recorrido de F10.6).
  const carouselStyle = draft.style ?? null;
  const [cuota, setCuota] = useState<QuotaStatusDto | null>(null);

  // Un trabajo "generando" que no termina (el worker murió a la mitad) no
  // manda ningún evento: se da por fallido solo al cumplirse el corte de
  // IMAGE_JOB_STALE_MS, con un timer que lo vuelve a pintar a esa hora.
  const rawJob = card?.imageJob ?? null;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (rawJob?.status !== "generating") return;
    const due = Date.parse(rawJob.startedAt) + IMAGE_JOB_STALE_MS - Date.now();
    const timer = setTimeout(() => setNow(Date.now()), Math.max(due, 0) + 500);
    return () => clearTimeout(timer);
  }, [rawJob?.id, rawJob?.status, rawJob?.startedAt]);
  const imageJob = effectiveImageJob(rawJob, Math.max(now, Date.now()));

  // Con qué generador va la siguiente imagen de la card, de cualquiera de sus
  // botones: el que enseña el selector. En un carrusel, uno para todos.
  const generatorControl: GeneratorControl | undefined =
    card && imagesConfig
      ? {
          value: startingGenerator(
            { chosen: draft.generator, last: imageJob && jobGenerator(imageJob) },
            imagesConfig,
          ),
          onChange: (generator) => setDraft(card, { generator }),
          config: imagesConfig,
        }
      : undefined;
  const withGenerator = generatorControl ? { generator: generatorControl.value } : {};

  // El historial de imágenes (F10 PR4). Se vuelve a pedir cuando cambia algo
  // que lo cambia: termina un trabajo o se elige/sube otra imagen. Solo en
  // cards editables, que son las únicas que muestran la tira.
  const [versions, setVersions] = useState<CardImageVersionDto[]>([]);
  const editable = card?.status === "draft" || card?.status === "failed";
  // Todas las elegidas, no solo la primera: en un carrusel cada slide cambia la suya.
  const selectedImage = card?.content.assetIds.join(",") || null;
  const versionsKey =
    withMedia && card && editable && (selectedImage || rawJob)
      ? `${card.id}|${rawJob?.id ?? ""}|${rawJob?.status ?? ""}|${selectedImage ?? ""}`
      : null;
  useEffect(() => {
    if (!versionsKey || !card) return;
    let alive = true;
    fetchCardImageVersions(card.id)
      .then((list) => {
        if (alive) setVersions(list);
      })
      .catch(() => {
        // Sin historial la card sigue sirviendo: solo no muestra la tira.
      });
    return () => {
      alive = false;
    };
    // card.id va dentro de la llave: pedirlo con cada cambio de la card
    // (hashtags, hora) sería una petición por evento del stream.
  }, [versionsKey]);

  const siblingCards = useMemo(
    () =>
      card?.groupId ? chatCards.filter((c) => c.groupId === card.groupId && c.id !== card.id) : [],
    [chatCards, card],
  );

  function failToast(title: string, err: unknown) {
    toast({ title, description: err instanceof ApiError ? err.message : "Inténtalo de nuevo." });
  }

  // La respuesta trae la card ya "generando"; el resultado llega después por
  // el stream de cards, cuando el worker termina. Un 402 no es un error de
  // red: abre la pantalla de cuota agotada, igual que en el chat.
  async function handleGenerate(id: string, input: GenerateCardImageBody): Promise<boolean> {
    setRequestingImage(true);
    try {
      applyCards(await generateCardImage(id, input));
      return true;
    } catch (err) {
      const agotada = cuotaAgotadaDe(err);
      if (agotada) setCuota(agotada);
      else failToast("No se pudo generar la imagen", err);
      // Su imagen de referencia se borró sin que esta pestaña se enterara: la
      // card lo dice desde ya, en vez de dejar el botón para el mismo error.
      const current = useCardsStore.getState().byId[id];
      if (err instanceof ApiError && err.status === 410 && current) {
        applyCards({ ...current, styleReferenceState: { available: false, assetIds: [] } });
      }
      return false;
    } finally {
      setRequestingImage(false);
    }
  }

  async function handleEdit(id: string, instruction: string, slideId?: string) {
    setRequestingImage(true);
    try {
      applyCards(
        await editCardImage(id, {
          instruction,
          ...withGenerator,
          ...(slideId ? { slideId } : {}),
        }),
      );
    } catch (err) {
      const agotada = cuotaAgotadaDe(err);
      if (agotada) setCuota(agotada);
      else failToast("No se pudo ajustar la imagen", err);
    } finally {
      setRequestingImage(false);
    }
  }

  async function handleUpdateAlt(assetId: string, alt: string) {
    try {
      await updateAssetAlt(assetId, alt);
      setVersions((list) => list.map((v) => (v.assetId === assetId ? { ...v, alt } : v)));
      toast({ title: "Texto alternativo guardado" });
      return true;
    } catch (err) {
      failToast("No se pudo guardar el texto alternativo", err);
      return false;
    }
  }

  async function handleSelect(id: string, assetId: string, slideId?: string) {
    try {
      applyCards(await selectCardImage(id, assetId, slideId));
    } catch (err) {
      failToast("No se pudo elegir esa imagen", err);
    }
  }

  async function handleUpload(id: string, file: File, slideId?: string) {
    const problem = imageFileProblem(file);
    if (problem) {
      toast({ title: "No se pudo subir la imagen", description: problem });
      return;
    }
    setUploading(true);
    try {
      applyCards(await uploadCardImage(id, file, slideId));
    } catch (err) {
      failToast("No se pudo subir la imagen", err);
    } finally {
      setUploading(false);
    }
  }

  // F10.9: "Usar una que adjuntaste". Comparte el "subiendo" con la subida:
  // mientras se copia, nada más de la imagen se puede tocar.
  async function handleFromAttachment(
    id: string,
    attachmentId: string,
    slideId?: string,
  ): Promise<boolean> {
    setUploading(true);
    try {
      applyCards(await cardImageFromAttachment(id, attachmentId, slideId));
      return true;
    } catch (err) {
      failToast("No se pudo usar esa imagen", err);
      return false;
    } finally {
      setUploading(false);
    }
  }

  // F12 PR5: "Usar de Biblioteca". Mismo "subiendo" que la subida: si entra a
  // un carrusel con otra proporción, el servidor la recorta.
  async function handleFromLibrary(id: string, assetId: string, slideId?: string) {
    setUploading(true);
    try {
      applyCards(await cardImageFromLibrary(id, assetId, slideId));
      return true;
    } catch (err) {
      failToast("No se pudo usar esa imagen", err);
      return false;
    } finally {
      setUploading(false);
    }
  }

  // ── La imagen de la que la card toma el estilo (2026-12-24) ──

  async function saveReference(id: string, next: StyleReference | null): Promise<boolean> {
    setSavingReference(true);
    try {
      applyCards(await setCardStyleReference(id, next));
      return true;
    } catch (err) {
      failToast(
        next ? "No se pudo usar el estilo de esa imagen" : "No se pudo quitar tu imagen",
        err,
      );
      return false;
    } finally {
      setSavingReference(false);
    }
  }

  function referenceControlOf(target: PublicationCardDto): StyleReferenceControl {
    const reference = styleReferenceOf(target.content);
    // Null solo si la card ya no se edita, y ahí esto no se pinta.
    const gone = target.styleReferenceState?.available === false;
    const picking = {
      note: "Solo se copia cómo se ve",
      action: "Usar su estilo",
    };
    const { chatId } = target;
    return {
      current: reference
        ? {
            src:
              "attachmentId" in reference
                ? attachmentContentUrl(reference.attachmentId)
                : assetContentUrl(reference.assetId),
            gone,
          }
        : null,
      saving: savingReference,
      ...(chatId
        ? {
            fromChat: {
              ...picking,
              list: () => fetchChatImages(chatId),
              use: (attachmentId: string) => saveReference(target.id, { attachmentId }),
            },
          }
        : {}),
      fromLibrary: {
        ...picking,
        subtitle: `Para tomar su estilo en las imágenes de tu card de ${NETWORK_LABELS[target.network]}`,
        use: (assetId) => saveReference(target.id, { assetId }),
      },
      remove: async () => {
        const removed = await saveReference(target.id, null);
        if (removed) {
          toast({
            title: "Quitamos tu imagen de referencia",
            // Una que ya no está no se puede volver a poner.
            ...(reference && !gone
              ? { onUndo: () => void saveReference(target.id, reference) }
              : {}),
          });
        }
        return removed;
      },
    };
  }

  /** F12 PR5: de dónde trae la card una imagen de Biblioteca, y para qué. */
  function fromLibraryOf(
    target: PublicationCardDto,
    slide?: { id: string; position: number },
    aspect?: ImageAspectRatio,
  ): CardMediaActions["fromLibrary"] {
    const network = NETWORK_LABELS[target.network];
    return {
      subtitle: slide
        ? `Para el slide ${String(slide.position)} de tu carrusel de ${network}`
        : `Para la imagen de tu card de ${network}`,
      use: (assetId) => handleFromLibrary(target.id, assetId, slide?.id),
      note: aspect ? `Se recorta a ${aspect} si hace falta` : undefined,
    };
  }

  /** Un cambio de estructura del carrusel: uno a la vez, y la card nueva al store. */
  async function changeSlides(
    title: string,
    run: () => Promise<PublicationCardDto>,
  ): Promise<boolean> {
    setChangingSlides(true);
    try {
      applyCards(await run());
      return true;
    } catch (err) {
      failToast(title, err);
      return false;
    } finally {
      setChangingSlides(false);
    }
  }

  /** F10.9: de dónde trae la card una imagen del chat (sin chat, de ningún lado). */
  function fromChatOf(
    target: PublicationCardDto,
    slideId?: string,
    aspect?: ImageAspectRatio,
  ): CardMediaActions["fromChat"] {
    const chatId = target.chatId;
    if (!chatId) return undefined;
    return {
      list: () => fetchChatImages(chatId),
      use: (attachmentId) => handleFromAttachment(target.id, attachmentId, slideId),
      // En un carrusel va en su proporción (Instagram recorta a la del primero).
      note: aspect ? `Se recorta a ${aspect} si hace falta` : undefined,
    };
  }

  // Las acciones de imagen solo existen mientras la card se puede editar: una
  // card programada ya viajó al proveedor con su imagen (la API lo impide
  // igual, esto es para no ofrecer lo que va a fallar).
  const media: CardMediaActions | undefined =
    card && editable && card.content.archetype !== "video_script"
      ? {
          upload: (file) => void handleUpload(card.id, file),
          uploading,
          // En un carrusel, sin slide va a la portada, y se recorta igual.
          fromChat: fromChatOf(
            card,
            undefined,
            card.content.slides ? carouselAspect(card.content, card.network) : undefined,
          ),
          fromLibrary: fromLibraryOf(
            card,
            undefined,
            card.content.slides ? carouselAspect(card.content, card.network) : undefined,
          ),
          generation: imagesConfig
            ? {
                generate: (input: GenerateInput) =>
                  handleGenerate(card.id, { ...input, ...withGenerator }),
                select: (assetId) => handleSelect(card.id, assetId),
                requesting: requestingImage,
                job: imageJob,
                percent: imagesConfig.generatePercent,
                generator: generatorControl,
                defaultStyle: imagesConfig.defaultStyle,
                aspectOptions: IMAGE_ASPECT_OPTIONS[card.network],
                edit: (instruction) => void handleEdit(card.id, instruction),
                editPercent: imagesConfig.editPercent,
                versions,
                updateAlt: (assetId, alt) => handleUpdateAlt(assetId, alt),
                reference: referenceControlOf(card),
                draft: { value: draft, set: (patch) => setDraft(card, patch) },
              }
            : undefined,
        }
      : undefined;

  // ── F10.6: carrusel ──
  const content = card?.content;
  const slides =
    content && content.archetype !== "video_script" && content.slides ? content.slides : null;
  const canImage = Boolean(card && editable && content && content.archetype !== "video_script");
  const max = card ? NETWORK_MAX_IMAGES[card.network] : 0;
  const storedStyle = carouselStyle ?? imageJob?.style ?? imagesConfig?.defaultStyle;
  // El del último trabajo puede ser uno que salió del catálogo: la API dibuja con
  // su reemplazo y busca las referencias de ese, así que aquí también.
  const lastStyle = storedStyle && imageStyleDef(storedStyle).id;
  const running = imageJob?.status === "generating" ? imageJob : null;
  const generatingIds = running ? (running.slideIds ?? [FIRST_SLIDE_ID]) : [];

  const reference = card ? styleReferenceOf(card.content) : null;
  const referenceControl = card && canImage ? referenceControlOf(card) : undefined;

  /**
   * Las imágenes que la API mandará como referencia al generar estos slides: la
   * que eligió para la card, si hay, y los otros slides del mismo estilo. La
   * misma regla que usa ella, sobre los datos de la card.
   */
  function referencesFor(slideIds: string[]): SentStyleReference[] {
    if (!slides || !card) return [];
    const others = (same: SameStyle) =>
      styleReferencesFor(slides, same, slideIds).map((assetId) => ({
        src: assetContentUrl(assetId),
        label: slideLabel(slides.findIndex((s) => s.assetId === assetId)),
      }));
    if (reference) {
      const chosen = referenceControl?.current;
      // Ya no está: no se manda nada, porque no se puede generar.
      if (!chosen || chosen.gone) return [];
      const madeWith = card.styleReferenceState?.assetIds ?? [];
      return [{ src: chosen.src, label: "Tu imagen" }, ...others({ reference, madeWith })];
    }
    // Una card que llegó de una API de antes del deploy no trae `assetStyles`.
    if (!card.assetStyles || !lastStyle) return [];
    return others({ style: lastStyle, assetStyles: card.assetStyles });
  }

  /** El chip del carrusel. Su imagen de referencia manda, así que se quita primero. */
  function chooseCarouselStyle(style: ImageStyle) {
    if (!card) return;
    if (!referenceControl?.current) return setDraft(card, { style });
    void referenceControl.remove().then((ok) => {
      if (ok) setDraft(card, { style });
    });
  }

  function slideMedia(slide: CarouselSlide): CardMediaActions | undefined {
    if (!card || !media || !content) return undefined;
    const aspect = carouselAspect(content, card.network);
    const here = generatingIds.includes(slide.id) || imageJob?.slideIds?.includes(slide.id);
    const base = media.generation;
    return {
      upload: (file) => void handleUpload(card.id, file, slide.id),
      uploading,
      fromChat: fromChatOf(card, slide.id, aspect),
      fromLibrary: fromLibraryOf(
        card,
        { id: slide.id, position: (slides?.findIndex((s) => s.id === slide.id) ?? 0) + 1 },
        aspect,
      ),
      generation:
        base && imagesConfig
          ? {
              ...base,
              // Un slide guarda su descripción en la card, y el estilo es el de
              // la barra del carrusel.
              draft: undefined,
              // El trabajo de la card solo es "de este slide" si lo está llenando.
              // PR C: cómo terminó un «Aplicar a todo» lo dice la barra del
              // carrusel, no cada slide (que conserva su imagen si falló).
              job: here && !(imageJob?.kind === "restyle" && !running) ? imageJob : null,
              // F10.6.1: el historial de ESTE slide, no el de toda la card.
              versions: versionsOfSlide(base.versions, slide, aspect),
              versionsLabel: "Versiones de este slide",
              busyElsewhere: Boolean(running) && !generatingIds.includes(slide.id),
              aspectOptions: [aspect],
              styleReferences: referencesFor([slide.id]),
              generate: async (input) => {
                // El prompt de un slide vive en la card: se guarda antes de generar.
                if (input.prompt.trim() !== (slide.imagePrompt ?? "").trim()) {
                  const saved = await changeSlides("No se pudo guardar el prompt", () =>
                    updateCardSlide(card.id, slide.id, input.prompt.trim()),
                  );
                  if (!saved) return false;
                }
                return handleGenerate(card.id, {
                  ...withGenerator,
                  aspectRatio: aspect,
                  style: input.style,
                  slideIds: [slide.id],
                });
              },
              select: (assetId) => handleSelect(card.id, assetId, slide.id),
              edit: (instruction) => void handleEdit(card.id, instruction, slide.id),
              ...(lastStyle
                ? { styleControl: { value: lastStyle, onChange: chooseCarouselStyle } }
                : {}),
              commitPrompt: (prompt) =>
                void changeSlides("No se pudo guardar el prompt", () =>
                  updateCardSlide(card.id, slide.id, prompt),
                ),
            }
          : undefined,
    };
  }

  const missing = slides ? describedEmptySlides(slides) : [];
  // F10.7: una imagen por slide, también la portada. El precio del lote lo
  // calcula el servidor redondeando una vez (n × 2.3 daría 6.9% por 7.0%);
  // una pestaña con el config de antes del deploy cae a multiplicar.
  const missingPercent =
    imagesConfig && missing.length > 0
      ? (imagesConfig.batchPercents?.[missing.length - 1] ??
        Math.round(missing.length * imagesConfig.generatePercent * 10) / 10)
      : null;

  // ── PR C: «Aplicar a las N imágenes» ──
  const withImage = slides ? slides.filter((slide) => slide.assetId) : [];
  const percentOf = (n: number) =>
    imagesConfig && n > 0
      ? (imagesConfig.batchPercents?.[n - 1] ?? Math.round(n * imagesConfig.editPercent * 10) / 10)
      : null;
  // El estilo con que quedaron las imágenes: el del último trabajo, o el de la
  // voz. Las que salieron de una imagen de referencia no están en ninguno: al
  // quitarla, cualquiera que elija (también el de su voz) se puede aplicar.
  // Subir una foto a un slide borra el último trabajo: sin él, el de la voz solo
  // vale si alguna imagen de verdad lo tiene.
  const defaultStyle = imagesConfig?.defaultStyle;
  const styles = card?.assetStyles;
  const madeInDefault =
    !styles || withImage.some((slide) => styles[slide.assetId!] === defaultStyle);
  const appliedStyle = imageJob?.fromReference
    ? null
    : (imageJob?.style ?? (madeInDefault ? defaultStyle : null));
  const restyleJob = imageJob?.kind === "restyle" ? imageJob : null;
  // Sin `failedSlideIds` y fallido, el trabajo murió a la mitad (el worker se
  // reinició y pasó el corte): ningún slide se reemplazó, así que todos los
  // que pedía quedan para reintentar.
  const failedIds =
    restyleJob && !running
      ? (
          restyleJob.failedSlideIds ??
          (restyleJob.status === "failed" ? (restyleJob.slideIds ?? []) : [])
        ).filter((id) => withImage.some((s) => s.id === id))
      : [];

  /** `onAccepted`: la API la aceptó y la card ya va generando. */
  function handleRestyle(body: RestyleCarouselBody, onAccepted?: () => void) {
    if (!card) return;
    setRequestingImage(true);
    restyleCarousel(card.id, body)
      .then((dto) => {
        applyCards(dto);
        onAccepted?.();
      })
      .catch((err: unknown) => {
        const agotada = cuotaAgotadaDe(err);
        if (agotada) setCuota(agotada);
        else failToast("No se pudo aplicar el estilo", err);
      })
      .finally(() => setRequestingImage(false));
  }

  const restyle: CarouselRestyle | undefined =
    withImage.length > 0
      ? {
          count: withImage.length,
          pending:
            carouselStyle && carouselStyle !== appliedStyle && !running && !reference
              ? carouselStyle
              : null,
          percent: percentOf(withImage.length),
          apply: () => {
            if (!carouselStyle || !card) return;
            // Los chips ya son los del trabajo: el botón de aplicar se va. Un
            // reintento no los toca: va con lo del trabajo anterior, y lo que
            // eligió después se queda para la siguiente.
            handleRestyle({ style: carouselStyle, ...withGenerator }, () =>
              clearDraftChips(card.id),
            );
          },
          running:
            restyleJob && running && restyleJob.style
              ? { style: restyleJob.style, count: restyleJob.slideIds?.length ?? 0 }
              : null,
          failed:
            // Con una imagen de referencia manda ella: reintentar cobraría slides
            // en un estilo del catálogo que la card ya no lleva.
            restyleJob?.style && failedIds.length > 0 && !reference
              ? {
                  count: failedIds.length,
                  total: restyleJob.slideIds?.length ?? failedIds.length,
                  style: restyleJob.style,
                  percent: percentOf(failedIds.length),
                  // Las que faltan de ESE pedido: con su generador, aunque el
                  // selector ya diga otro. Si salió de la lista, el predeterminado.
                  retry: () =>
                    handleRestyle({
                      style: restyleJob.style!,
                      slideIds: failedIds,
                      generator: repeatableGenerator(
                        jobGenerator(restyleJob),
                        imagesConfig?.generators ?? [],
                      ),
                    }),
                }
              : null,
        }
      : undefined;

  // Lo mismo que pide «Generar y programar» del drawer (generate-request.ts).
  // El estilo es el del chip, que se ve al lado del botón.
  const chosen: ImageDraft = { ...draft, ...(lastStyle ? { style: lastStyle } : {}) };
  const gaps =
    card && canImage
      ? planMissing([card], Math.max(now, Date.now()), () => chosen, imagesConfig)
      : null;
  const request = gaps && !gaps.waiting ? (gaps.items[0]?.request ?? null) : null;
  const requested = requestedImages(request);
  const requestedPercent = percentOf(requested);
  const fillMissing =
    card && request && requestedPercent !== null
      ? {
          count: requested,
          percent: requestedPercent,
          // Mientras se guarda otra referencia, no se sabe con cuál saldrían.
          busy: requestingImage || savingReference || changingSlides || uploading,
          run: () => void handleGenerate(card.id, request),
        }
      : undefined;

  const carousel: CarouselActions | undefined =
    card && canImage && slides && content
      ? {
          slides,
          max,
          aspect: carouselAspect(content, card.network),
          aspectOptions: IMAGE_ASPECT_OPTIONS[card.network],
          generatingIds,
          changing: changingSlides,
          requesting: requestingImage,
          style: lastStyle ?? imagesConfig?.defaultStyle ?? "foto",
          setStyle: chooseCarouselStyle,
          generator: generatorControl,
          reference: referenceControl,
          mediaFor: slideMedia,
          add: () => changeSlides("No se pudo agregar el slide", () => addCardSlide(card.id)),
          remove: (slideId) =>
            void changeSlides("No se pudo quitar el slide", () =>
              deleteCardSlide(card.id, slideId),
            ),
          reorder: (slideIds) =>
            void changeSlides("No se pudo reordenar", () => reorderCardSlides(card.id, slideIds)),
          setAspect: (aspect) =>
            void changeSlides("No se pudo recortar el carrusel", () =>
              setCardSlidesAspect(card.id, aspect),
            ),
          generateMissing: () => {
            const body = missingImageRequest(card, chosen, imagesConfig);
            if (body) void handleGenerate(card.id, body);
          },
          missingPercent,
          missingCount: missing.length,
          missingReferences: referencesFor(missing.map((slide) => slide.id)),
          restyle,
        }
      : undefined;

  const startCarousel =
    card && canImage && !slides && max > 1
      ? () => changeSlides("No se pudo agregar el slide", () => addCardSlide(card.id))
      : undefined;

  function openSchedule() {
    if (!card) return;
    // Batch solo al programar por primera vez (draft) con hermanas también
    // en draft — reprogramar/reintentar una card ya tocada es siempre
    // individual (cada red sigue su propio horario desde ahí en adelante).
    const draftSiblings = siblingCards.filter((c) => c.status === "draft");
    openDrawer(
      card.status === "draft" && draftSiblings.length > 0 ? [card, ...draftSiblings] : [card],
    );
  }

  async function handleCancel() {
    if (!card || card.status !== "scheduled") return;
    const previous = { socialAccountId: card.socialAccountId, scheduledAt: card.scheduledAt };
    setBusy(true);
    try {
      applyCards(await cancelCardSchedule(card.id));
      toast({
        title: "Programación cancelada",
        description: "Vuelve a borrador.",
        onUndo:
          previous.socialAccountId && previous.scheduledAt
            ? () => {
                rescheduleCard(card.id, {
                  socialAccountId: previous.socialAccountId!,
                  scheduledAt: previous.scheduledAt!,
                })
                  .then(applyCards)
                  .catch((err: unknown) => {
                    toast({
                      title:
                        err instanceof ApiError
                          ? err.message
                          : "No se pudo deshacer — ese horario ya no es válido.",
                    });
                  });
              }
            : undefined,
      });
    } catch (err) {
      failToast("No se pudo cancelar la programación", err);
    } finally {
      setBusy(false);
    }
  }

  return {
    card,
    imageJob,
    media,
    carousel,
    fillMissing,
    startCarousel,
    busy,
    openSchedule,
    cancel: () => void handleCancel(),
    cuota,
    dismissCuota: () => setCuota(null),
    showCuota: setCuota,
  };
}
