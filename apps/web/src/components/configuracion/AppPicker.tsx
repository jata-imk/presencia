import {
  EXTERNAL_APP_GROUPS,
  EXTERNAL_APPS,
  FEATURED_EXTERNAL_APPS,
  searchExternalApps,
  type AppConnectionStatus,
  type ExternalApp,
} from "@presencia/shared";
import { Search, X } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { AppLogo } from "./AppLogo.js";

/** Las que ya no se pueden elegir, y por qué. */
const TAKEN: Partial<Record<AppConnectionStatus, string>> = {
  active: "Conectada",
  disconnecting: "Desconectando",
};

export function AppPicker({
  statusOf,
  onPick,
}: {
  statusOf: (app: string) => AppConnectionStatus | undefined;
  onPick: (app: ExternalApp) => void;
}) {
  const [query, setQuery] = useState("");
  const [all, setAll] = useState(false);
  const searching = query.trim() !== "";
  const found = searching ? searchExternalApps(query) : FEATURED_EXTERNAL_APPS;

  const grid = (apps: readonly ExternalApp[]) => (
    <ul className="grid gap-2 sm:grid-cols-2">
      {apps.map((app) => {
        const status = statusOf(app.slug);
        const taken = status && TAKEN[status];
        return (
          <li key={app.slug}>
            <button
              type="button"
              onClick={() => onPick(app)}
              disabled={taken !== undefined}
              className="flex w-full items-center gap-3 rounded-md border border-line bg-surface p-2.5 text-left transition-colors not-disabled:hover:bg-secondary disabled:cursor-default"
            >
              <AppLogo app={app.slug} />
              <span className="min-w-0 flex-1 truncate font-display text-sm font-semibold text-fg">
                {app.name}
              </span>
              {taken && <span className="shrink-0 text-xs text-fg-muted">{taken}</span>}
            </button>
          </li>
        );
      })}
    </ul>
  );

  return (
    <>
      <label className="flex h-9 items-center gap-2 rounded-md border border-line bg-secondary px-3 focus-within:border-line-focus">
        <Search size={15} className="shrink-0 text-fg-muted" aria-hidden />
        <input
          type="text"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label="Buscar una app"
          placeholder={`Busca entre ${String(EXTERNAL_APPS.length)} apps`}
          className="min-w-0 flex-1 bg-transparent text-[13px] text-fg outline-none placeholder:text-fg-muted"
        />
        {query && (
          <button
            type="button"
            aria-label="Borrar búsqueda"
            onClick={() => setQuery("")}
            className="flex shrink-0 text-fg-muted hover:text-fg"
          >
            <X size={14} aria-hidden />
          </button>
        )}
      </label>

      {!searching && all ? (
        EXTERNAL_APP_GROUPS.map(({ label, apps }) => (
          <div key={label}>
            <h3 className="mb-2 font-display text-[11px] font-semibold tracking-wider text-fg-secondary uppercase">
              {label}
            </h3>
            {grid(apps)}
          </div>
        ))
      ) : found.length > 0 ? (
        grid(found)
      ) : (
        <p role="status" className="text-sm text-fg-muted">
          No encontramos «{query.trim()}». Las redes donde publicas se conectan en{" "}
          <Link to="/configuracion/canales" className="underline underline-offset-2 hover:text-fg">
            Canales conectados
          </Link>
          .
        </p>
      )}

      {!searching && (
        <button
          type="button"
          onClick={() => setAll(!all)}
          className="self-start text-xs text-fg-secondary underline underline-offset-2 hover:text-fg"
        >
          {all ? "Ver menos" : "Ver todas"}
        </button>
      )}
    </>
  );
}
