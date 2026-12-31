import { mkdir, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { EXCLUDED_EXTERNAL_APPS, EXTERNAL_APPS } from "@presencia/shared";

// Compara nuestro catálogo de apps con el de Composio (F12.9 PR8, ADR-035). No
// cambia el catálogo: dice qué hay de nuevo y qué desapareció, y Jose decide.
//
//   pnpm --filter @presencia/api apps:catalogo              compara
//   pnpm --filter @presencia/api apps:catalogo -- --logos   además baja los logos que falten
//
// Los logos llegan en SVG, que puede traer código: se guardan como imagen (WebP).

const LOGO_PX = 96;
/** Relativo al cwd del script (apps/api). */
const LOGOS_DIR = path.resolve("../web/public/assets/apps");

interface Toolkit {
  slug: string;
  name: string;
  composio_managed_auth_schemes?: string[];
  meta: { logo: string };
}

async function fetchManaged(apiKey: string): Promise<Map<string, Toolkit>> {
  const found = new Map<string, Toolkit>();
  let cursor = "";
  do {
    const query = new URLSearchParams({
      type: "native",
      limit: "1000",
      ...(cursor ? { cursor } : {}),
    });
    const res = await fetch(`https://backend.composio.dev/api/v3.1/toolkits?${query}`, {
      headers: { "x-api-key": apiKey },
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) throw new Error(`Composio respondió ${res.status}`);
    const page = (await res.json()) as { items: Toolkit[]; next_cursor?: string | null };
    for (const toolkit of page.items)
      if (toolkit.composio_managed_auth_schemes?.length) found.set(toolkit.slug, toolkit);
    cursor = page.next_cursor ?? "";
  } while (cursor);
  return found;
}

async function saveLogo({ slug, meta }: Toolkit): Promise<void> {
  const res = await fetch(meta.logo, { signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`${slug}: el logo respondió ${res.status}`);
  const image = await sharp(Buffer.from(await res.arrayBuffer()), { density: 300 })
    .resize(LOGO_PX, LOGO_PX, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 90 })
    .toBuffer();
  await writeFile(path.join(LOGOS_DIR, `${slug}.webp`), image);
}

async function main(): Promise<void> {
  const apiKey = process.env.COMPOSIO_API_KEY;
  if (!apiKey) throw new Error("Falta COMPOSIO_API_KEY");
  const theirs = await fetchManaged(apiKey);
  const ours = new Set(EXTERNAL_APPS.map((entry) => entry.slug));
  const excluded = new Set<string>(EXCLUDED_EXTERNAL_APPS);

  const added = [...theirs.values()].filter(({ slug }) => !ours.has(slug) && !excluded.has(slug));
  const gone = [...ours].filter((slug) => !theirs.has(slug));
  console.info(`Composio: ${theirs.size} apps con permiso administrado. Aquí: ${ours.size}.`);
  console.info(`Nuevas: ${added.map(({ slug, name }) => `${slug} (${name})`).join(", ") || "—"}`);
  console.info(`Ya no están allá: ${gone.join(", ") || "—"}`);

  if (!process.argv.includes("--logos")) return;
  await mkdir(LOGOS_DIR, { recursive: true });
  const saved = new Set(await readdir(LOGOS_DIR));
  const missing = [...ours].filter((slug) => theirs.has(slug) && !saved.has(`${slug}.webp`));
  for (const slug of missing) await saveLogo(theirs.get(slug)!);
  console.info(`Logos guardados: ${missing.length}`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
