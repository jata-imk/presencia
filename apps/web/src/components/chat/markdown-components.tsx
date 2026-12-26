import type { Components } from "react-markdown";
import { CodeBlock } from "./CodeBlock.js";

// Las piezas del markdown del chat, para las respuestas (MessageAI) y los
// mensajes del creator (UserMarkdown).
//
// F10.6.2: nada desborda el ancho del chat. El código va en su bloque con
// scroll propio, las tablas en un contenedor con scroll, y los links abren en
// otra pestaña (el chat no se pierde).
export const MARKDOWN_COMPONENTS: Components = {
  pre: ({ children }) => <CodeBlock>{children}</CodeBlock>,
  // Solo los links de afuera abren pestaña nueva: los de la misma página
  // (las notas al pie de GFM, "#…-fn-1" y su "↩") navegan aquí. Se pasan
  // todos los props: id, aria-describedby y data-footnote-* hacen funcionar
  // esas notas.
  a: (input) => {
    // `node` (el nodo hast) no es un atributo del DOM.
    const props = { ...input };
    delete props.node;
    return props.href?.startsWith("#") ? (
      <a {...props} />
    ) : (
      <a {...props} target="_blank" rel="noopener noreferrer" />
    );
  },
  table: ({ children }) => (
    <div className="markdown-table">
      <table>{children}</table>
    </div>
  ),
};
