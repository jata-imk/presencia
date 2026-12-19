import { assetContentUrl, folderFileContentUrl, type FolderFileDto } from "@presencia/shared";
import { LIBRARY_ASSETS } from "./library.js";

// Los archivos de una carpeta de ejemplo (F12.7 PR5b). La imagen es una de las
// de Biblioteca, para que Storybook la sirva.

export const CARPETA_ID = "carpeta-ceiba";
export const RUTA_ARCHIVOS = `/api/folders/${CARPETA_ID}/files`;

export const documento = (filename: string, over: Partial<FolderFileDto> = {}): FolderFileDto => {
  const id = `archivo-${filename}`;
  const pdf = filename.endsWith(".pdf");
  return {
    id,
    kind: pdf ? "pdf" : "text",
    filename,
    mediaType: pdf ? "application/pdf" : "text/markdown",
    sizeBytes: 4_300,
    url: folderFileContentUrl(CARPETA_ID, id),
    assetId: null,
    pages: pdf ? 6 : null,
    scanned: false,
    truncated: false,
    description: null,
    describing: false,
    createdAt: "2026-12-19T10:00:00.000Z",
    ...over,
  };
};

/** La imagen `n` de Biblioteca (desde 0), citada por la carpeta. */
export const imagen = (
  n: number,
  filename: string,
  over: Partial<FolderFileDto> = {},
): FolderFileDto => {
  const asset = LIBRARY_ASSETS[n]!;
  return {
    ...documento(filename),
    id: `archivo-imagen-${String(n)}`,
    kind: "image",
    mediaType: asset.mimeType,
    sizeBytes: asset.sizeBytes,
    url: assetContentUrl(asset.id),
    assetId: asset.id,
    ...over,
  };
};

export const MENU = documento("menu-la-ceiba.md", {
  description:
    "Menú de la cafetería con los precios de bebidas calientes y frías, marquesitas, panes y combos de desayuno. También trae los horarios de la cocina.",
});
export const GUIA = documento("guia-de-marca-2026.pdf", {
  sizeBytes: 1_340_000,
  pages: 12,
  description:
    "Guía de marca: colores, tipografías, usos del logo y las palabras que la marca sí y no usa en sus publicaciones.",
});
export const FACHADA = imagen(3, "fachada-centro.jpg", {
  description:
    "Fachada de la cafetería de día, con el letrero de madera y dos mesas en la banqueta.",
});

export const ARCHIVOS: FolderFileDto[] = [MENU, GUIA, FACHADA];

/** La carpeta llena: 20, con nombres largos entre ellos. */
export const VEINTE: FolderFileDto[] = [
  ...ARCHIVOS,
  documento("lista-de-precios-mayoreo-para-restaurantes-y-hoteles-del-centro-historico-2026.csv", {
    description:
      "Precios de mayoreo del café en grano y molido por kilo, con descuentos por volumen.",
  }),
  ...Array.from({ length: 16 }, (_, i) =>
    documento(`campana-${String(i + 1).padStart(2, "0")}.md`, {
      description: `Textos y fechas de la campaña ${String(i + 1)}.`,
    }),
  ),
];
