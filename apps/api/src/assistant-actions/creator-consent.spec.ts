import { describe, expect, it } from "vitest";
import type { AppActionName } from "@presencia/shared";
import type { ActionSubject } from "./action-registry.js";
import { acceptedCard, askedFor } from "./creator-consent.js";

const THIS: ActionSubject = { here: true, chat: ["Ideas sueltas"] };
const NAVIDAD: ActionSubject = { here: false, chat: ["Lanzamiento de Navidad", "Navidad"] };
const to = (folder: string, subject = THIS): ActionSubject => ({ ...subject, folder: [folder] });
const OUT: ActionSubject = { ...THIS, folder: ["Clientes", "carpeta"] };

/** El modelo cita el mensaje entero, que es lo más que puede hacer por pasar. */
const asks = (accion: AppActionName, message: string, subject = THIS, quitar = false) =>
  askedFor({ accion, quitar, pedido: message }, subject, message);

describe("lo que autoriza a hacerlo sin preguntar", () => {
  it.each<[AppActionName, string, ActionSubject?, boolean?]>([
    ["archivar_chat", "Archiva este chat"],
    ["archivar_chat", "Listo, archívalo"],
    ["archivar_chat", "¿Puedes archivar este chat, porfa?"],
    ["archivar_chat", "¿Me lo archivas?"],
    ["archivar_chat", "Resume esta página y archiva este chat"],
    ["archivar_chat", "Archiva el de Navidad", NAVIDAD],
    ["archivar_chat", "Archiva el chat de «Lanzamiento de Navidad», ya terminamos", NAVIDAD],
    ["archivar_chat", "El de Navidad ya no sirve, archívalo", NAVIDAD],
    ["archivar_chat", "Archiva este y el de Navidad", NAVIDAD],
    ["archivar_chat", "Archiva este y el de Navidad"],
    ["archivar_chat", "Desarchiva el de Navidad", NAVIDAD, true],
    ["fijar_chat", "¿Me lo fijas? Fíjalo arriba"],
    ["fijar_chat", "Ancla este chat"],
    ["fijar_chat", "Quítalo de los fijados", THIS, true],
    ["mover_chat", "Mueve este chat a Clientes", to("Clientes")],
    ["mover_chat", "muévelo a Clientes", to("Clientes")],
    ["mover_chat", "ponlo en la carpeta de Clientes, porfa", to("Clientes")],
    ["mover_chat", "¿Lo puedes pasar a la carpeta de Rosa?", to("Rosa")],
    ["mover_chat", "Crea la carpeta 🔥 y mueve este chat a 🔥", to("🔥")],
    ["mover_chat", "Mueve el de Navidad a Clientes", to("Clientes", NAVIDAD)],
    ["mover_chat", "Sácalo de la carpeta", OUT, true],
    ["mover_chat", "Saca este chat de Clientes", OUT, true],
    ["renombrar_chat", "Renombra este chat a Promo"],
    ["renombrar_chat", "Renómbralo Promo"],
    ["renombrar_chat", "Ponle Campaña de enero a este chat"],
    ["renombrar_chat", "Ponle a este chat «Campaña de octubre»."],
    ["renombrar_chat", "cámbiale el nombre a Ideas"],
    ["renombrar_chat", "Cambia el título del chat a Ideas de post"],
    ["renombrar_chat", "Quiero que este chat se llame Promo"],
    ["renombrar_chat", "Cámbiale el nombre al de Navidad", NAVIDAD],
  ])("%s: «%s»", (accion, message, subject, quitar) => {
    expect(asks(accion, message, subject, quitar)).toBe(true);
  });

  it.each<[string, AppActionName, string, ActionSubject?, boolean?]>([
    ["nada", "archivar_chat", "Resume esta página"],
    ["negado", "archivar_chat", "No archives este chat"],
    ["una pregunta", "archivar_chat", "¿Qué pasa si archivas este chat?"],
    ["una duda", "archivar_chat", "¿Cómo archivar este chat?"],
    ["un documento", "archivar_chat", "Lee este archivo"],
    ["un adjetivo", "archivar_chat", "Resume los chats archivados"],
    ["al revés", "archivar_chat", "Desarchiva este chat"],
    ["al revés", "archivar_chat", "Archiva este chat", THIS, true],
    ["otro chat", "archivar_chat", "Archiva este chat", NAVIDAD],
    [
      "otro chat, nombrado para otra cosa",
      "archivar_chat",
      "Archiva este chat y hazme un post de Navidad",
      NAVIDAD,
    ],
    [
      "otro chat, y no este",
      "archivar_chat",
      "Archiva el chat de «Lanzamiento de Navidad», ya terminamos",
    ],
    [
      "un nombre que no nombra",
      "archivar_chat",
      "Archiva el chat",
      { here: false, chat: ["El chat de Rosa", "chat"] },
    ],
    ["fíjate", "fijar_chat", "Fíjate en el tono de este post"],
    ["un adjetivo", "fijar_chat", "Hazme un post con tarifa fija para bodas"],
    ["un adjetivo", "fijar_chat", "Explica la tarifa fija de este mes"],
    ["un precio", "fijar_chat", "Fija el precio en 50 pesos"],
    ["un título", "renombrar_chat", "Dame un título para este post"],
    ["un titular", "renombrar_chat", "Dame un titular para este chat"],
    ["un llamado", "renombrar_chat", "Agrega una llamada a la acción"],
    ["el nombre de otra cosa", "renombrar_chat", "¿Cuál es el nombre del café?"],
    ["el nombre de otra cosa", "renombrar_chat", "Ponle nombre al negocio"],
    ["el nombre de otra cosa", "renombrar_chat", "Ponle nombre a mi nuevo curso"],
    ["el título de un post", "renombrar_chat", "Cámbiale el título al carrusel"],
    ["el título de lo último", "renombrar_chat", "Ponle un título más llamativo"],
    ["leer una carpeta", "mover_chat", "Lee el menú de la carpeta Clientes", to("Clientes")],
    ["leer una carpeta", "mover_chat", "Saca ideas de los archivos de la carpeta", OUT, true],
    ["otra carpeta", "mover_chat", "Mueve este chat a Clientes", to("Ventas")],
    ["una publicación", "mover_chat", "Muévelo al martes", to("Clientes")],
  ])("%s: %s, «%s»", (_, accion, message, subject, quitar) => {
    expect(asks(accion, message, subject, quitar)).toBe(false);
  });

  it("la cita tiene que ser suya", () => {
    const input = { accion: "archivar_chat" as const, pedido: "Archiva este chat" };
    expect(askedFor(input, THIS, "Resume esta página")).toBe(false);
    expect(askedFor(input, THIS, null)).toBe(false);
  });
});

describe("lo que contesta que sí a la tarjeta", () => {
  it.each([
    ["sí", "sí"],
    ["Sí. Y dame otra idea", "Sí"],
    ["dale, hazlo", "dale, hazlo"],
    ["si porfa", "si porfa"],
    ["Sí hazlo", "Sí hazlo"],
    ["Claro que sí", "Claro que sí"],
    ["Ok, perfecto, gracias", "Ok, perfecto"],
    ["Va", "Va"],
    ["Sí, las dos", "Sí, las dos"],
    ["Sí, ¿qué sigue?", "Sí"],
    ["muévelo", "muévelo"],
    ["ya, archívalo", "archívalo"],
  ])("«%s»", (message, pedido) => {
    expect(acceptedCard(pedido, message)).toBe(true);
  });

  it.each([
    ["no", "no"],
    ["No, déjalo así", "déjalo así"],
    ["no lo muevas", "muevas"],
    ["Ok, mejor no", "Ok"],
    ["Va, pero mejor no", "Va"],
    ["Sí, pero no ahorita", "Sí"],
    ["Sí, pero mañana", "Sí"],
    ["Sí, cancélalo", "Sí"],
    ["Sí, muévelo a Ventas", "Sí"],
    ["Sí. Muévelo a Ventas", "Sí"],
    ["Sí, ¿lo mueves a Ventas?", "Sí"],
    ["Ok, espérame", "Ok"],
    ["¿Qué carpetas tengo?", "Qué carpetas"],
    ["¿Y si mejor le cambiamos el tono?", "si mejor"],
    ["Si lo archivo, ¿se pierden los borradores?", "Si lo archivo"],
    ["si lo archivo se pierden los borradores?", "si lo archivo"],
    ["¿Sí?", "Sí"],
    ["Haz un carrusel de esta página", "Haz un carrusel"],
    ["Hazlo más corto", "Hazlo más corto"],
    ["Va, dame un título para el post", "Va"],
    ["Perfecto, y luego hacemos el reel", "Perfecto"],
    ["cámbiale el nombre a Ideas", "cámbiale el nombre"],
    ["gracias", "gracias"],
    ["gracias", "sí"],
  ])("«%s» no", (message, pedido) => {
    expect(acceptedCard(pedido, message)).toBe(false);
  });
});
