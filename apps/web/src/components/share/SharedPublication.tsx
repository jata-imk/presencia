import { withHashtags, type SharedPublication as Publication } from "@presencia/shared";
import { ImageOff } from "lucide-react";
import { useState } from "react";
import { NETWORK_META } from "../cards/NetworkLogos.js";
import { ImageViewer } from "../ui/ImageViewer.js";

// Lo que enseña una publicación en un chat compartido (F12.9 PR7, ADR-034): su
// contenido, sin estado, fecha ni cuenta. No reusa la card del chat ni la vista
// previa del panel: las dos leen la card en vivo, con sesión.

export function SharedPublication({
  publication,
  fileUrl,
}: {
  publication: Publication;
  fileUrl: (fileId: string) => string;
}) {
  const { video, images } = publication;
  const { Logo, label } = NETWORK_META[publication.network];
  const text = withHashtags(publication.text, publication.hashtags).trim();
  return (
    <article
      aria-label={`Publicación de ${label}`}
      className="overflow-hidden rounded-xl border border-line bg-card"
    >
      <p className="flex items-center gap-2 border-b border-line px-4 py-2.5 font-display text-[13px] font-semibold text-fg">
        <Logo size={16} />
        {label}
      </p>
      <div className="flex flex-col gap-3 p-4">
        <SharedImages
          images={images.map((id, i) => ({
            id,
            src: fileUrl(id),
            alt:
              images.length === 1
                ? `Imagen de la publicación de ${label}`
                : `Imagen ${String(i + 1)} de la publicación de ${label}`,
          }))}
        />
        {video && (
          <>
            <Block title="Gancho" text={video.hook} />
            <Block title="Guion" text={video.script} />
          </>
        )}
        {video ? <Block title="Descripción" text={text} /> : text && <Text>{text}</Text>}
        {video?.recordingNotes && <Block title="Notas de grabación" text={video.recordingNotes} />}
      </div>
    </article>
  );
}

function Block({ title, text }: { title: string; text: string }) {
  if (!text) return null;
  return (
    <div>
      <p className="mb-0.5 font-display text-xs font-semibold text-fg-muted">{title}</p>
      <Text>{text}</Text>
    </div>
  );
}

function Text({ children }: { children: string }) {
  return (
    <p className="text-[14px] leading-[1.6] wrap-anywhere whitespace-pre-wrap text-fg">
      {children}
    </p>
  );
}

export interface SharedImage {
  id: string;
  src: string;
  alt: string;
}

/** Una imagen sola a su proporción; varias, en cuadros. Con clic se ven en grande. */
export function SharedImages({ images }: { images: SharedImage[] }) {
  const [viewing, setViewing] = useState<number | null>(null);
  // Las que ya no abren: se borraron de Biblioteca después de compartir.
  const [gone, setGone] = useState<ReadonlySet<string>>(new Set());
  if (images.length === 0) return null;
  const alone = images.length === 1;
  const available = images.filter((image) => !gone.has(image.src));
  return (
    <>
      <div className={alone ? "max-w-sm" : "grid grid-cols-2 gap-2 sm:grid-cols-3"}>
        {images.map((image) =>
          gone.has(image.src) ? (
            <div
              key={image.id}
              className={`flex flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-line bg-surface p-3 text-center text-xs text-fg-muted ${
                alone ? "h-40" : "aspect-square"
              }`}
            >
              <ImageOff size={18} strokeWidth={1.75} aria-hidden />
              Esta imagen ya no está
            </div>
          ) : (
            <button
              key={image.id}
              type="button"
              aria-label={`Ver en grande: ${image.alt}`}
              onClick={() => setViewing(available.indexOf(image))}
              className={`block cursor-zoom-in overflow-hidden rounded-lg bg-secondary ${
                alone ? "max-w-full" : "aspect-square"
              }`}
            >
              <img
                src={image.src}
                alt={image.alt}
                loading="lazy"
                onError={() => setGone((before) => new Set(before).add(image.src))}
                className={alone ? "max-h-112 max-w-full" : "size-full object-cover"}
              />
            </button>
          ),
        )}
      </div>
      {viewing !== null && (
        <ImageViewer
          items={available.map((image, i) => ({
            // Con la posición: la misma imagen puede ir en dos slides.
            assetId: `${image.id}-${String(i)}`,
            src: image.src,
            alt: image.alt,
            label: available.length === 1 ? "Imagen" : `Imagen ${String(i + 1)}`,
          }))}
          startIndex={viewing}
          onClose={() => setViewing(null)}
        />
      )}
    </>
  );
}
