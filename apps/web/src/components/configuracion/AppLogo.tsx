import { externalAppLogo } from "@presencia/shared";

/**
 * El logo de una app externa. El cuadro es blanco en los dos temas: son logos
 * ajenos hechos para fondo claro, y los negros desaparecen en oscuro.
 */
export function AppLogo({ app }: { app: string }) {
  return (
    <span className="flex size-9 shrink-0 items-center justify-center rounded-md border border-line bg-app-logo">
      <img
        src={externalAppLogo(app)}
        alt=""
        loading="lazy"
        className="size-5.5 object-contain"
        draggable={false}
      />
    </span>
  );
}
