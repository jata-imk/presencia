import type { PropuestaDeVozDto, PropuestasDeVozDto } from "@presencia/shared";
import { beforeEach, describe, expect, it, vi } from "vitest";

// «Aprender de mis ediciones» (F12.5): las carreras que encontró la revisión
// del PR6. Una lectura vieja no pisa lo que el creator acaba de hacer, y la
// revisión con IA ya pagada sobrevive a apagar y prender.

const apiFetch = vi.fn<(path: string, init?: unknown) => Promise<unknown>>();
vi.mock("../lib/api.js", () => ({
  apiFetch: (path: string, init?: unknown) => apiFetch(path, init),
}));

const { crearVozVivaStore, useVozVivaStore, resetVozVivaStore, juntarPropuestas } =
  await import("./voz-viva-store.js");

// Lo que responde Analíticas en cada prueba. Los `…Once` del mock los toma la
// primera llamada de `cargar`, la de las reglas; esta va después.
let deAnaliticas: () => Promise<unknown> = () => Promise.resolve({ propuestas: [] });

const regla: PropuestaDeVozDto = {
  id: "emojis",
  origen: "regla",
  mensaje: "Quitaste emojis.",
  rasgo: "Casi sin emojis",
  evidencia: [],
};
const ia: PropuestaDeVozDto = { ...regla, id: "ia-1", origen: "ia", rasgo: "Dice «padre»" };
const prendido = (propuestas: PropuestaDeVozDto[] = [regla]): PropuestasDeVozDto => ({
  aprender: true,
  edicionesParaRevisar: 5,
  propuestas,
});
const apagado: PropuestasDeVozDto = { aprender: false, edicionesParaRevisar: 0, propuestas: [] };

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => (resolve = r));
  return { promise, resolve };
}

const ids = () => useVozVivaStore.getState().datos?.propuestas.map((p) => p.id);

beforeEach(() => {
  apiFetch.mockReset();
  deAnaliticas = () => Promise.resolve({ propuestas: [] });
  apiFetch.mockImplementation((path) =>
    path === "/api/analiticas/propuestas-de-voz" ? deAnaliticas() : Promise.resolve(prendido()),
  );
  resetVozVivaStore();
});

describe("voz-viva-store", () => {
  it("una lectura que salió antes de apagar no lo vuelve a prender", async () => {
    const vieja = deferred<PropuestasDeVozDto>();
    apiFetch.mockReturnValueOnce(vieja.promise);
    const lectura = useVozVivaStore.getState().cargar();

    useVozVivaStore.getState().poner(apagado);
    vieja.resolve(prendido());
    await lectura;

    expect(useVozVivaStore.getState().datos?.aprender).toBe(false);
    expect(ids()).toEqual([]);
  });

  it("la revisión pagada sobrevive a apagar y prender, y a una lectura nueva", async () => {
    apiFetch.mockResolvedValueOnce(prendido());
    await useVozVivaStore.getState().cargar();
    useVozVivaStore.getState().ponerRevision([ia]);
    expect(ids()).toEqual(["emojis", "ia-1"]);

    useVozVivaStore.getState().poner(apagado);
    expect(ids()).toEqual([]);
    useVozVivaStore.getState().poner(prendido());
    expect(ids()).toEqual(["emojis", "ia-1"]);

    apiFetch.mockResolvedValueOnce(prendido());
    await useVozVivaStore.getState().cargar();
    expect(ids()).toEqual(["emojis", "ia-1"]);
  });

  it("una propuesta de la IA decidida no vuelve", () => {
    useVozVivaStore.getState().poner(prendido());
    useVozVivaStore.getState().ponerRevision([ia]);
    useVozVivaStore.getState().quitar("ia-1");
    useVozVivaStore.getState().poner(prendido());
    expect(ids()).toEqual(["emojis"]);
  });

  it("una revisión que llega con el interruptor apagado no se muestra", () => {
    useVozVivaStore.getState().poner(apagado);
    useVozVivaStore.getState().ponerRevision([ia]);
    expect(ids()).toEqual([]);
  });

  it("un «No» mientras corre el análisis no tira las de Analíticas (review del PR 14)", async () => {
    const analisis = deferred<unknown>();
    deAnaliticas = () => analisis.promise;
    const otra: PropuestaDeVozDto = { ...regla, id: "hashtags", rasgo: "Pocos hashtags" };
    apiFetch.mockResolvedValueOnce(prendido([regla, otra]));
    const lectura = useVozVivaStore.getState().cargar();
    await vi.waitFor(() => expect(ids()).toEqual(["emojis", "hashtags"]));

    useVozVivaStore.getState().quitar("emojis");
    analisis.resolve({
      propuestas: [
        {
          ...regla,
          id: "m-pregunta-con-tiktok",
          origen: "metricas",
          rasgo: "Abre con una pregunta",
        },
      ],
    });
    await lectura;

    expect(ids()).toEqual(["hashtags", "m-pregunta-con-tiktok"]);
  });

  it("al volver a leer, las de Analíticas que ya estaban no parpadean (review del PR 14)", async () => {
    deAnaliticas = () =>
      Promise.resolve({
        propuestas: [
          {
            ...regla,
            id: "m-pregunta-con-tiktok",
            origen: "metricas",
            rasgo: "Abre con una pregunta",
          },
        ],
      });
    await useVozVivaStore.getState().cargar();
    expect(ids()).toEqual(["emojis", "m-pregunta-con-tiktok"]);

    const analisis = deferred<unknown>();
    deAnaliticas = () => analisis.promise;
    useVozVivaStore.getState().poner(prendido());
    const lectura = useVozVivaStore.getState().cargar();
    await vi.waitFor(() => expect(apiFetch).toHaveBeenCalledTimes(4));
    await Promise.resolve();
    expect(ids()).toEqual(["emojis", "m-pregunta-con-tiktok"]);
    analisis.resolve({ propuestas: [] });
    await lectura;
  });
});

// F12 PR 9b: los hallazgos de voz de Analíticas en la misma lista.
const metrica = (id: string, rasgo: string, otrosIds?: string[]): PropuestaDeVozDto => ({
  id,
  origen: "metricas",
  mensaje: "En TikTok, tus publicaciones sin emojis tuvieron 31% más interacción.",
  rasgo,
  evidencia: [],
  ...(otrosIds ? { otrosIds } : {}),
});

describe("juntarPropuestas", () => {
  it("la de métricas con el rasgo de una regla se junta en la tarjeta de la regla", () => {
    const juntas = juntarPropuestas(
      [regla],
      [metrica("m-emojis-sin-tiktok", "casi sin EMOJIS", ["m-emojis-sin-facebook"])],
    );
    expect(juntas).toHaveLength(1);
    expect(juntas[0]).toMatchObject({
      id: "emojis",
      origen: "regla",
      otrosIds: ["m-emojis-sin-tiktok", "m-emojis-sin-facebook"],
    });
    expect(juntas[0]!.evidencia).toBe(regla.evidencia);
  });

  it("la que no choca pasa al final, tal cual", () => {
    const largo = metrica("m-largo-con-facebook", "Textos largos y desarrollados");
    expect(juntarPropuestas([regla], [largo])).toEqual([regla, largo]);
  });

  // Review 9b: dos "Agregar" de lados opuestos dejarían la voz contradiciéndose.
  it("la de métricas que dice lo contrario de una regla no sale", () => {
    expect(juntarPropuestas([regla], [metrica("m-emojis-con-tiktok", "Usa emojis")])).toEqual([
      regla,
    ]);
  });
});

// F12.7: cada voz tiene su store.
describe("voz-viva-store de una carpeta", () => {
  it("no se mezcla con el de la Voz de marca ni lee Analíticas", async () => {
    const carpeta = crearVozVivaStore({ ruta: "/api/brand-voices/voz-1", conAnaliticas: false });
    const deCarpeta = () => carpeta.getState().datos?.propuestas.map((p) => p.id);
    await carpeta.getState().cargar();
    expect(apiFetch.mock.calls.map(([path]) => path)).toEqual([
      "/api/brand-voices/voz-1/propuestas",
    ]);

    await useVozVivaStore.getState().cargar();
    // Decidir y revisar en una no toca la otra, aunque la llave sea la misma.
    carpeta.getState().quitar("emojis");
    carpeta.getState().ponerRevision([ia]);
    expect(deCarpeta()).toEqual(["ia-1"]);
    expect(ids()).toEqual(["emojis"]);
    await useVozVivaStore.getState().cargar();
    expect(ids()).toEqual(["emojis"]);
  });
});

describe("voz-viva-store con Analíticas", () => {
  it("si Analíticas falla, las de las reglas se ven igual y no revive una copia vieja", async () => {
    deAnaliticas = () =>
      Promise.resolve({ propuestas: [metrica("m-largo-con-facebook", "Textos largos")] });
    await useVozVivaStore.getState().cargar();
    expect(ids()).toEqual(["emojis", "m-largo-con-facebook"]);

    // Mientras, se le dijo "No" desde Analíticas, y esta lectura falla.
    deAnaliticas = () => Promise.reject(new Error("503"));
    await useVozVivaStore.getState().cargar();
    expect(useVozVivaStore.getState().error).toBe(false);
    expect(ids()).toEqual(["emojis"]);
  });

  it("las reglas no esperan a Analíticas", async () => {
    const lenta = deferred<unknown>();
    deAnaliticas = () => lenta.promise;
    const lectura = useVozVivaStore.getState().cargar();
    await vi.waitFor(() => expect(ids()).toEqual(["emojis"]));
    lenta.resolve({ propuestas: [metrica("m-largo-con-facebook", "Textos largos")] });
    await lectura;
    expect(ids()).toEqual(["emojis", "m-largo-con-facebook"]);
  });

  // Review 9b: prender el interruptor con la lectura del montaje en vuelo
  // reusaba esa promesa, cuyo resultado se tira por la escritura.
  it("después de una escritura, cargar no reusa la lectura que ya se va a tirar", async () => {
    const vieja = deferred<PropuestasDeVozDto>();
    apiFetch.mockReturnValueOnce(vieja.promise);
    const primera = useVozVivaStore.getState().cargar();

    useVozVivaStore.getState().poner(prendido([]));
    deAnaliticas = () =>
      Promise.resolve({ propuestas: [metrica("m-largo-con-facebook", "Textos largos")] });
    await useVozVivaStore.getState().cargar();
    expect(ids()).toEqual(["emojis", "m-largo-con-facebook"]);

    vieja.resolve(prendido([]));
    await primera;
    expect(ids()).toEqual(["emojis", "m-largo-con-facebook"]);
  });

  it("juntas en la carga; decidir la tarjeta se lleva las llaves que juntó", async () => {
    deAnaliticas = () =>
      Promise.resolve({
        propuestas: [
          metrica("m-emojis-sin-tiktok", "Casi sin emojis"),
          metrica("m-largo-con-facebook", "Textos largos y desarrollados"),
        ],
      });
    await useVozVivaStore.getState().cargar();
    expect(ids()).toEqual(["emojis", "m-largo-con-facebook"]);

    useVozVivaStore.getState().quitar("emojis");
    // Prender otra vez compone con lo que quedó: la de TikTok no revive.
    useVozVivaStore.getState().poner(prendido());
    expect(ids()).toEqual(["emojis", "m-largo-con-facebook"]);
    expect(useVozVivaStore.getState().datos?.propuestas[0]?.otrosIds).toBeUndefined();
  });

  it("una revisión con IA no se lleva las de métricas", async () => {
    deAnaliticas = () =>
      Promise.resolve({ propuestas: [metrica("m-largo-con-facebook", "Textos largos")] });
    await useVozVivaStore.getState().cargar();
    useVozVivaStore.getState().ponerRevision([ia]);
    expect(ids()).toEqual(["emojis", "m-largo-con-facebook", "ia-1"]);
  });
});
