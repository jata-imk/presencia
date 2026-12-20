import { LoaderCircle, MessageCircleQuestion } from "lucide-react";
import { useId, useState } from "react";
import { Link } from "react-router";
import { MEMORY_QUESTION_MAX, type MemoryAnswerDto, type MemoryChangeDto } from "@presencia/shared";
import { ApiError } from "../../lib/api.js";
import { askMemory } from "../../lib/memoria/memory-api.js";
import { Aviso, Seccion } from "../configuracion/primitivas.js";
import { Button } from "../ui/Button.js";
import { Textarea } from "../ui/Textarea.js";

// «Pregunta o actualiza» (F12.7 PR7): el creator escribe y el modelo lo vuelve
// cambios, o le contesta. Va junto al resumen redactado, que cambia con lo que
// se guarde aquí. Lo que se lista abajo es lo que la API guardó, no lo
// que dijo el modelo.

/** A partir de cuántas se avisa que se acaban: antes sería un contador de más. */
const FEW_LEFT = 3;

export function PreguntaOActualiza({
  folderId,
  questionsLeft,
  entriesPath,
}: {
  folderId: string | null;
  questionsLeft: number;
  /** Dónde se corrigen una por una. */
  entriesPath: string;
}) {
  const id = useId();
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [answer, setAnswer] = useState<MemoryAnswerDto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const full = questionsLeft === 0;

  async function send() {
    const question = text.trim();
    if (!question || sending || full) return;
    setSending(true);
    setError(null);
    setAnswer(null);
    try {
      setAnswer(await askMemory(question, folderId));
      setText("");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "No pudimos contestarte. Inténtalo de nuevo.");
    } finally {
      setSending(false);
    }
  }

  return (
    <Seccion icono={MessageCircleQuestion} titulo="Pregunta o actualiza">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
      >
        <label htmlFor={id} className="mb-2 block text-[12.5px] text-fg-secondary">
          Cuéntame qué cambió, pídeme olvidar algo o pregúntame qué sé.
        </label>
        <Textarea
          id={id}
          rows={2}
          value={text}
          maxLength={MEMORY_QUESTION_MAX}
          disabled={full}
          readOnly={sending}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
            e.preventDefault();
            void send();
          }}
          placeholder={
            folderId
              ? "Ej. La dueña ahora es Marta"
              : "Ej. Ya no grabo los martes, ahora los jueves"
          }
        />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11.5px] text-fg-muted">
            {full ? (
              <>
                Llegaste al tope de hoy. Mañana puedes seguir, o{" "}
                <Link to={entriesPath} className="font-semibold text-accent hover:underline">
                  corrige lo que guardé
                </Link>
                .
              </>
            ) : questionsLeft <= FEW_LEFT ? (
              `${questionsLeft === 1 ? "Te queda 1" : `Te quedan ${String(questionsLeft)}`} por hoy.`
            ) : (
              "No gasta tu cuota."
            )}
          </p>
          <Button type="submit" className="ml-auto" disabled={sending || full || !text.trim()}>
            {sending ? (
              <span className="inline-flex items-center gap-1.5">
                <LoaderCircle size={14} className="motion-safe:animate-spin" aria-hidden />
                Un momento…
              </span>
            ) : (
              "Enviar"
            )}
          </Button>
        </div>
      </form>
      {error && <Aviso tono="error">{error}</Aviso>}
      <div role="status" className="empty:hidden">
        {answer && <Respuesta answer={answer} />}
      </div>
    </Seccion>
  );
}

function Respuesta({ answer }: { answer: MemoryAnswerDto }) {
  return (
    <div className="rounded-md border border-line bg-surface px-3.5 py-3">
      <p className="text-sm leading-normal whitespace-pre-line text-fg">{answer.answer}</p>
      {answer.changes.length > 0 && (
        <ul className="mt-2 flex flex-col gap-1.5 border-t border-line-subtle pt-2">
          {answer.changes.map((change, i) => (
            <li key={i} className="text-[12.5px] leading-snug text-fg-secondary">
              <Cambio change={change} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const VERBO: Record<MemoryChangeDto["kind"], string> = {
  added: "Agregué",
  changed: "Cambié",
  removed: "Quité",
};

function Cambio({ change }: { change: MemoryChangeDto }) {
  return (
    <>
      <span className="font-semibold text-fg">{VERBO[change.kind]}:</span>{" "}
      {change.before.map((before, i) => (
        <span key={i}>
          <del className="text-fg-muted">{before}</del>{" "}
        </span>
      ))}
      {change.kind === "removed" ? <del>{change.text}</del> : change.text}
    </>
  );
}
