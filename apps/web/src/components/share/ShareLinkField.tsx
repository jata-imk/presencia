import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { shareLink } from "../../lib/chat-shares.js";
import { buttonClass } from "../ui/Button.js";

/** Copia el enlace y lo dice un momento. `onFail`: el navegador no dejó. */
export function CopyLinkButton({
  token,
  label,
  className,
  onFail,
}: {
  token: string;
  label: string;
  className: string;
  onFail: () => void;
}) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);

  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard.writeText(shareLink(token)).then(() => setCopied(true), onFail);
      }}
      className={className}
    >
      {copied ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
      {copied ? "Copiado" : label}
    </button>
  );
}

/** El enlace, para copiarlo. Se puede seleccionar a mano si el navegador no deja copiar. */
export function ShareLinkField({ token }: { token: string }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="flex gap-2">
      <input
        ref={input}
        readOnly
        aria-label="Enlace para compartir"
        value={shareLink(token)}
        onFocus={(event) => event.currentTarget.select()}
        className="h-10 min-w-0 flex-1 rounded-md border border-line bg-surface px-3 text-sm text-fg-secondary focus-visible:ring-2 focus-visible:ring-line-focus focus-visible:outline-none"
      />
      <CopyLinkButton
        token={token}
        label="Copiar"
        onFail={() => input.current?.select()}
        className={`${buttonClass()} inline-flex h-10 shrink-0 items-center gap-1.5`}
      />
    </div>
  );
}
