import { sharedChatApiUrl, sharedFileUrl, type SharedChatDto } from "@presencia/shared";
import { Unlink } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router";
import { PreviewSkeleton } from "../components/share/ModalCompartir.js";
import { SharedChatView } from "../components/share/SharedChatView.js";
import { BrandMark } from "../components/ui/BrandMark.js";
import { Button } from "../components/ui/Button.js";
import { ApiError, apiFetch } from "../lib/api.js";
import { formatDayMonthYear } from "../lib/format-date.js";

// Un chat compartido, para quien abre el enlace sin cuenta (F12.9 PR7,
// ADR-034). Vive fuera de ProtectedLayout y solo pide la copia: nada de aquí
// lee la sesión, los chats ni los stores de la app.

type State = { status: "loading" | "gone" | "error" } | { status: "ready"; chat: SharedChatDto };

export function CompartidoPage() {
  const { token = "" } = useParams();
  const [state, setState] = useState<State>({ status: "loading" });

  const load = useCallback(
    async (signal?: AbortSignal) => {
      setState({ status: "loading" });
      try {
        const chat = await apiFetch<SharedChatDto>(sharedChatApiUrl(encodeURIComponent(token)), {
          signal,
        });
        if (!signal?.aborted) setState({ status: "ready", chat });
      } catch (error) {
        if (signal?.aborted) return;
        const gone = error instanceof ApiError && error.status === 404;
        setState({ status: gone ? "gone" : "error" });
      }
    },
    [token],
  );

  useEffect(() => {
    const abort = new AbortController();
    void load(abort.signal);
    return () => abort.abort();
  }, [load]);

  const title = state.status === "ready" ? state.chat.title : null;
  useEffect(() => {
    if (!title) return;
    const before = document.title;
    document.title = `${title} · Presencia`;
    return () => {
      document.title = before;
    };
  }, [title]);

  return (
    <div className="flex min-h-dvh flex-col bg-app text-fg">
      <header className="border-b border-line bg-card py-3">
        <div className="mx-auto flex max-w-[700px] items-center justify-between gap-3 px-4">
          <BrandMark />
          <span className="text-xs text-fg-muted">Chat compartido</span>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[700px] flex-1 px-4 py-8">
        {state.status === "loading" && <PreviewSkeleton />}
        {state.status === "gone" && (
          <Message
            title="Este enlace ya no funciona"
            text="Quien lo compartió lo quitó, o la dirección está incompleta. Pídele uno nuevo."
          />
        )}
        {state.status === "error" && (
          <Message
            title="No se pudo abrir el chat"
            text="Revisa tu conexión e inténtalo de nuevo."
            onRetry={() => void load()}
          />
        )}
        {state.status === "ready" && (
          <>
            <h1 className="font-display text-xl font-bold wrap-anywhere text-fg">
              {state.chat.title}
            </h1>
            <p className="mt-1 mb-8 text-sm text-fg-muted">
              Copia del {formatDayMonthYear(state.chat.updatedAt)}
            </p>
            <SharedChatView
              messages={state.chat.messages}
              fileUrl={(id) => sharedFileUrl(token, id)}
            />
          </>
        )}
      </main>
      <footer className="px-4 py-6 text-center text-xs text-fg-muted">Hecho con Presencia</footer>
    </div>
  );
}

function Message({ title, text, onRetry }: { title: string; text: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center">
      <span className="flex size-13 items-center justify-center rounded-[14px] bg-secondary text-fg-muted">
        <Unlink size={22} strokeWidth={1.75} aria-hidden />
      </span>
      <h1 className="font-display text-xl font-bold text-fg">{title}</h1>
      <p className="max-w-sm text-sm text-fg-secondary">{text}</p>
      {onRetry && <Button onClick={onRetry}>Reintentar</Button>}
    </div>
  );
}
