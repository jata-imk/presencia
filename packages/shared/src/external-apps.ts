import { z } from "zod";

// Las apps que el creator puede conectar (F12.9 PR8, ADR-035). La lista vive
// aquí, y no se lee en vivo del proveedor, porque decide qué se puede conectar:
// una red social nueva entraría sola y publicaría sin pasar por el Calendario.
// `pnpm --filter @presencia/api apps:catalogo` dice qué cambió allá.
//
// La llave es el slug del proveedor; `asksMore`, que su página pide un dato de la
// cuenta (región o subdominio) antes de mandar a la app.

interface CatalogApp {
  name: string;
  asksMore?: true;
}

const app = (name: string): CatalogApp => ({ name });
const asks = (name: string): CatalogApp => ({ name, asksMore: true });

const CATALOG = {
  archivos: {
    label: "Archivos y documentos",
    apps: {
      box: app("Box"),
      confluence: asks("Confluence"),
      dropbox: app("Dropbox"),
      googledocs: app("Google Docs"),
      googledrive: app("Google Drive"),
      googleslides: app("Google Slides"),
      googlesuper: app("Google (todos sus servicios)"),
      linkhut: app("LinkHut"),
      microsoft_365: app("Microsoft 365"),
      microsoft_powerpoint: app("Microsoft PowerPoint"),
      microsoft_word: app("Microsoft Word"),
      notebook_lm: asks("NotebookLM Enterprise"),
      notion: app("Notion"),
      one_drive: app("OneDrive"),
      onenote: app("OneNote"),
      share_point: asks("SharePoint"),
      zoho_work_drive: asks("Zoho WorkDrive"),
    },
  },
  diseno: {
    label: "Diseño, foto y video",
    apps: {
      canva: app("Canva"),
      figma: app("Figma"),
      googlephotos: app("Google Fotos"),
      higgsfield_mcp: app("Higgsfield"),
      miro: app("Miro"),
      mural: app("Mural"),
      twitch: app("Twitch"),
      zeplin: app("Zeplin"),
    },
  },
  agenda: {
    label: "Calendario y citas",
    apps: {
      apaleo: app("Apaleo"),
      cal: app("Cal.com"),
      calendly: app("Calendly"),
      eventbrite: app("Eventbrite"),
      googlecalendar: app("Google Calendar"),
      microsoft_bookings: asks("Microsoft Bookings"),
      servicem8: app("ServiceM8"),
      zoho_bookings: asks("Zoho Bookings"),
      zoho_calendar: asks("Zoho Calendar"),
    },
  },
  tareas: {
    label: "Tareas y proyectos",
    apps: {
      asana: app("Asana"),
      basecamp: asks("Basecamp"),
      clickup: app("ClickUp"),
      dart: app("Dart"),
      googletasks: app("Google Tasks"),
      harvest: app("Harvest"),
      jira: asks("Jira"),
      linear: app("Linear"),
      microsoft_planner: app("Microsoft Planner"),
      microsoft_todo: app("Microsoft To Do"),
      monday: app("monday.com"),
      productboard: app("Productboard"),
      ticktick: app("TickTick"),
      timely: app("Timely"),
      todoist: app("Todoist"),
      trello: app("Trello"),
      wrike: app("Wrike"),
      zoho_bugtracker: app("Zoho BugTracker"),
      zoho_projects: app("Zoho Projects"),
    },
  },
  mensajes: {
    label: "Correo, mensajes y llamadas",
    apps: {
      aircall: app("Aircall"),
      dialpad: app("Dialpad"),
      discord: app("Discord"),
      discordbot: app("Discord (bot)"),
      fathom: app("Fathom"),
      gmail: app("Gmail"),
      googlemeet: app("Google Meet"),
      microsoft_teams: app("Microsoft Teams"),
      outlook: app("Outlook"),
      pushbullet: app("Pushbullet"),
      resend: app("Resend"),
      roam: app("Roam"),
      slack: app("Slack"),
      slackbot: app("Slack (bot)"),
      webex: app("Webex"),
      yandex: app("Yandex"),
      zoho_cliq: asks("Zoho Cliq"),
      zoho_mail: asks("Zoho Mail"),
      zoho_meeting: asks("Zoho Meeting"),
      zoom: app("Zoom"),
    },
  },
  marketing: {
    label: "Marketing y anuncios",
    apps: {
      dub: app("Dub"),
      google_adsense: app("Google AdSense"),
      google_business_profile: app("Google Business Profile"),
      googleads: asks("Google Ads"),
      kit: app("Kit"),
      mailchimp: app("Mailchimp"),
      metaads: app("Meta Ads"),
      omnisend: app("Omnisend"),
      pinterest: app("Pinterest"),
      pinterest_ads: app("Pinterest Ads"),
      reddit: app("Reddit"),
      reddit_ads: app("Reddit Ads"),
      tiktok_ads: app("TikTok Ads"),
      zoho_campaigns: asks("Zoho Campaigns"),
    },
  },
  datos: {
    label: "Hojas de cálculo, formularios y datos",
    apps: {
      airtable: app("Airtable"),
      excel: app("Excel"),
      exist: app("Exist"),
      google_analytics: app("Google Analytics"),
      google_search_console: app("Google Search Console"),
      googlebigquery: app("Google BigQuery"),
      googlesheets: app("Google Sheets"),
      microsoft_fabric: app("Microsoft Fabric"),
      microsoft_power_bi: app("Power BI"),
      typeform: app("Typeform"),
      zoho_analytics: asks("Zoho Analytics"),
      zoho_forms: asks("Zoho Forms"),
      zoho_sheet: asks("Zoho Sheet"),
      zoho_survey: asks("Zoho Survey"),
    },
  },
  clientes: {
    label: "Clientes y ventas",
    apps: {
      attio: app("Attio"),
      blackbaud: app("Blackbaud"),
      capsule_crm: app("Capsule CRM"),
      dynamics365: asks("Dynamics 365"),
      gong: asks("Gong"),
      gorgias: asks("Gorgias"),
      highlevel_location: app("HighLevel"),
      hubspot: app("HubSpot"),
      intercom: app("Intercom"),
      pipedrive: app("Pipedrive"),
      salesforce: asks("Salesforce"),
      zendesk: asks("Zendesk"),
      zoho: asks("Zoho CRM"),
      zoho_bigin: asks("Zoho Bigin"),
      zoho_desk: asks("Zoho Desk"),
      zoho_salesiq: asks("Zoho SalesIQ"),
    },
  },
  dinero: {
    label: "Cobros, facturas y firmas",
    apps: {
      boldsign: app("BoldSign"),
      freeagent: asks("FreeAgent"),
      freshbooks: app("FreshBooks"),
      gumroad: app("Gumroad"),
      moneybird: app("Moneybird"),
      shippo: app("Shippo"),
      splitwise: app("Splitwise"),
      square: app("Square"),
      stripe: app("Stripe"),
      ynab: app("YNAB"),
      zoho_billing: asks("Zoho Billing"),
      zoho_books: asks("Zoho Books"),
      zoho_expense: asks("Zoho Expense"),
      zoho_inventory: asks("Zoho Inventory"),
      zoho_invoice: asks("Zoho Invoice"),
      zoho_sign: asks("Zoho Sign"),
    },
  },
  equipo: {
    label: "Equipo y educación",
    apps: {
      google_classroom: app("Google Classroom"),
      greenhouse: app("Greenhouse"),
      zoho_people: asks("Zoho People"),
      zoho_recruit: asks("Zoho Recruit"),
    },
  },
  desarrollo: {
    label: "Desarrollo",
    apps: {
      bitbucket: app("Bitbucket"),
      contentful: app("Contentful"),
      crowdin: app("Crowdin"),
      daytona: asks("Daytona"),
      github: app("GitHub"),
      gitlab: app("GitLab"),
      hugging_face: app("Hugging Face"),
      pagerduty: app("PagerDuty"),
      prisma: app("Prisma"),
      sentry: app("Sentry"),
      stack_exchange: app("Stack Exchange"),
      supabase: asks("Supabase"),
      wakatime: app("WakaTime"),
      zoho_creator: asks("Zoho Creator"),
    },
  },
} satisfies Record<string, { label: string; apps: Record<string, CatalogApp> }>;

/**
 * Las que el proveedor ofrece y aquí no se conectan. Las redes, porque publicar
 * va por el Calendario; WhatsApp, porque tiene su propio plan; Google Maps y
 * QuickBooks, porque el proveedor las cobra desde el primer uso.
 */
export const EXCLUDED_EXTERNAL_APPS = [
  "facebook",
  "google_maps",
  "instagram",
  "linkedin",
  "quickbooks",
  "tiktok",
  "whatsapp",
  "youtube",
] as const;

export interface ExternalApp {
  slug: string;
  name: string;
  group: string;
  asksMore: boolean;
  /** De Google: su pantalla trae casillas, y una sin marcar deja la conexión sin permiso. */
  google: boolean;
}

export interface ExternalAppGroup {
  label: string;
  apps: ExternalApp[];
}

export const EXTERNAL_APP_GROUPS: ExternalAppGroup[] = Object.values(CATALOG).map((group) => ({
  label: group.label,
  apps: Object.entries<CatalogApp>(group.apps).map(([slug, { name, asksMore }]) => ({
    slug,
    name,
    group: group.label,
    asksMore: asksMore ?? false,
    google: slug.startsWith("google") || slug === "gmail",
  })),
}));

const BY_SLUG = new Map(
  EXTERNAL_APP_GROUPS.flatMap((group) => group.apps).map((entry) => [entry.slug, entry]),
);

export const EXTERNAL_APPS: ExternalApp[] = [...BY_SLUG.values()];

export const externalApp = (slug: string): ExternalApp | undefined => BY_SLUG.get(slug);

/** Las que un creator usa más: salen primero, sin buscarlas. */
export const FEATURED_EXTERNAL_APPS: ExternalApp[] = [
  "notion",
  "googledrive",
  "canva",
  "googlecalendar",
  "googledocs",
  "dropbox",
  "googlesheets",
  "trello",
  "gmail",
  "airtable",
].map((slug) => BY_SLUG.get(slug)!);

/** El logo, servido por la web: pedírselo al proveedor le diría quién abre la pantalla. */
export const externalAppLogo = (slug: string): string => `/assets/apps/${slug}.webp`;

const fold = (text: string): string =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

/** Por nombre o por grupo, sin acentos; primero las que empiezan con lo escrito. */
export function searchExternalApps(query: string): ExternalApp[] {
  const wanted = fold(query.trim());
  if (!wanted) return [];
  const rank = (entry: ExternalApp): number => {
    const name = fold(entry.name);
    if (name.startsWith(wanted)) return 0;
    if (name.includes(wanted)) return 1;
    return fold(entry.group).includes(wanted) ? 2 : 3;
  };
  return EXTERNAL_APPS.map((entry) => ({ entry, order: rank(entry) }))
    .filter(({ order }) => order < 3)
    .sort((a, b) => a.order - b.order || a.entry.name.localeCompare(b.entry.name, "es"))
    .map(({ entry }) => entry);
}

/** A dónde regresa el creator después de dar permiso. */
export const APP_CONNECTIONS_PATH = "/configuracion/apps";

/**
 * - `pending`: salió a dar permiso y no ha vuelto.
 * - `active`: conectada.
 * - `expired`: la app dejó de aceptar el permiso; hay que conectarla otra vez.
 * - `disconnecting`: Presencia ya no la usa, y falta confirmar que se cortó allá.
 * - `check_app`: la conexión ya no existe, pero no consta que la app haya retirado
 *   el permiso. Se queda a la vista hasta que el creator lea cómo quitarlo.
 */
export const APP_CONNECTION_STATUSES = [
  "pending",
  "active",
  "expired",
  "disconnecting",
  "check_app",
] as const;
export type AppConnectionStatus = (typeof APP_CONNECTION_STATUSES)[number];

/** Una conexión, para su dueño. La referencia del proveedor no sale de la API. */
export interface AppConnectionDto {
  id: string;
  app: string;
  status: AppConnectionStatus;
  /** Con qué cuenta se conectó, si la app lo dice («Notion de Ana»). */
  accountLabel: string | null;
  connectedAt: string | null;
}

export interface AppConnectionsDto {
  /** `false` si el servidor no tiene la llave del proveedor. */
  enabled: boolean;
  connections: AppConnectionDto[];
}

export const startAppConnectionSchema = z.object({
  app: z.string().refine((slug) => BY_SLUG.has(slug)),
});

export interface StartAppConnectionDto {
  /** La página donde se da permiso. */
  redirectUrl: string;
}

/**
 * Con lo que vuelve el creator: el código de un solo uso del proveedor
 * (producción), o el id de su conexión (dev, y cuando canceló).
 */
export const confirmAppConnectionSchema = z.union([
  z.strictObject({ sessionUri: z.string().min(1).max(4096) }),
  z.strictObject({ connectionId: z.uuid() }),
]);
export type ConfirmAppConnectionInput = z.infer<typeof confirmAppConnectionSchema>;

/**
 * Cómo terminó. Un final que no fue el esperado no es un error de la petición:
 * la pantalla explica cada uno.
 *
 * - `cancelled`: no dio permiso.
 * - `missing_permission`: dejó sin marcar la casilla de Google.
 * - `rejected`: no se pudo comprobar que la conexión sea de esta cuenta.
 */
export type ConfirmAppConnectionDto =
  | { result: "connected"; connection: AppConnectionDto }
  | { result: "cancelled" | "missing_permission" | "rejected"; app: string | null };

/**
 * Lo que decía la pantalla al tocar el botón: con otro estado, quitar significa
 * otra cosa, y quizá ya cambió en otra pestaña.
 */
export const disconnectAppSchema = z.object({ seen: z.enum(APP_CONNECTION_STATUSES) });

/**
 * - `disconnected`: el acceso quedó cortado.
 * - `check_app`: se borró, y queda en la lista con cómo quitar el permiso en la app.
 * - `pending`: Presencia ya no la usa, y el corte se sigue intentando.
 */
export interface DisconnectAppDto {
  result: "disconnected" | "check_app" | "pending";
}
