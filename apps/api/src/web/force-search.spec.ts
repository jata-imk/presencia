import { describe, expect, it } from "vitest";
import { forceTool } from "../ai/fallback.js";
import { FORCE_SEARCH_NOTE, forcedSearchStep } from "./force-search.js";

// F10.10: "Buscar en la web" siempre lo pide en el prompt (Sonnet 5.5 rechaza
// una tool forzada) y además fuerza la tool. Qué eslabón la recibe en `auto`
// lo decide la cadena (ai/fallback.spec.ts).

describe("forcedSearchStep", () => {
  it("fuerza la tool y además lo pide en el prompt", () => {
    expect(forcedSearchStep("SISTEMA")).toEqual({
      system: `SISTEMA\n\n${FORCE_SEARCH_NOTE}`,
      ...forceTool({ type: "tool", toolName: "buscar_en_web" }),
    });
  });
});
