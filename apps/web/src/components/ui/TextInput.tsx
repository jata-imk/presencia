import type { ComponentProps } from "react";
import { CAMPO_BASE } from "./campo-estilo.js";

export function TextInput({ className = "", ...rest }: ComponentProps<"input">) {
  return <input className={`${CAMPO_BASE} text-sm ${className}`} {...rest} />;
}
