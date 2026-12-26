import { memo } from "react";
import ReactMarkdown from "react-markdown";
import { CREATOR_PLUGINS } from "../../lib/markdown/creator-dialect.js";
import { MARKDOWN_COMPONENTS } from "./markdown-components.js";

/**
 * El texto de un mensaje del creator, con formato (sobre la burbuja plum).
 *
 * Con `memo`: cada token de una respuesta en curso repinta la conversación
 * entera, y releer el markdown de todos los mensajes en cada uno se notaría.
 */
export const UserMarkdown = memo(function UserMarkdown({ text }: { text: string }) {
  return (
    <div className="markdown markdown-on-primary min-w-0 text-[14px] leading-[1.55] text-primary-fg">
      <ReactMarkdown remarkPlugins={CREATOR_PLUGINS} components={MARKDOWN_COMPONENTS}>
        {text}
      </ReactMarkdown>
    </div>
  );
});
