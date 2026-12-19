import { create, type StoreApi, type UseBoundStore } from "zustand";
import { devtools } from "zustand/middleware";
import {
  normalizeExpression,
  rasgoDice,
  type AnaliticasPropuestasDeVozDto,
  type PropuestaDeVozDto,
  type PropuestasDeVozDto,
} from "@presencia/shared";
import { apiFetch } from "../lib/api.js";
import { ladoDeLlave, ladoOpuesto } from "../lib/voz/agregar-rasgo.js";
import { RUTA_DE_MI_VOZ, type RutaDeVoz } from "../lib/voz/ruta-de-voz.js";

// «Aprender de mis ediciones» (F12.5). Lo comparten la sección de Voz de marca
// y el punto del sub-nav de Configuración: aceptar o descartar la última
// propuesta apaga el punto sin volver a preguntar al servidor.
//
// Las propuestas vienen de tres lados:
// - las reglas de voz viva (`<ruta de la voz>/propuestas`);
// - los hallazgos de voz de Analíticas (`/api/analiticas/propuestas-de-voz`,
//   F12 PR 9b), origen "metricas". Si esa lectura falla, se siguen viendo
//   las de las reglas;
// - «Revisar mis ediciones» (origen "ia"), que viven solo aquí: son efímeras
//   (se pierden al recargar), y una revisión nueva reemplaza a la anterior.
//
// F12.7: cada voz tiene el suyo. El de la Voz de marca es `useVozVivaStore`; la
// voz de una carpeta crea otro con `crearVozVivaStore`.

interface VozVivaState {
  datos: PropuestasDeVozDto | null;
  error: boolean;
  cargar: () => Promise<void>;
  poner: (datos: PropuestasDeVozDto) => void;
  quitar: (id: string) => void;
  ponerRevision: (propuestas: PropuestaDeVozDto[]) => void;
}

/**
 * Una tarjeta por rasgo (voz de marca §14):
 * - si un hallazgo de Analíticas propone lo mismo que una regla («Casi sin
 *   emojis» de tus ediciones y de tus métricas), queda la de la regla, que trae
 *   evidencia, y la llave del hallazgo pasa a sus `otrosIds` para que un "No"
 *   las anote todas;
 * - si propone lo contrario (la regla dice «Casi sin emojis», TikTok dice «Usa
 *   emojis»), el hallazgo no se muestra: dos tarjetas con "Agregar" de lados
 *   opuestos dejarían «Así escribes» contradiciéndose. Gana la regla, porque
 *   sale de lo que el creator corrigió a mano; el hallazgo es una correlación
 *   y sigue visible en Analíticas.
 *
 * El servidor ya juntó y filtró las redes entre sí; aquí solo se cruza con las
 * reglas.
 */
export function juntarPropuestas(
  deReglas: readonly PropuestaDeVozDto[],
  metricas: readonly PropuestaDeVozDto[],
): PropuestaDeVozDto[] {
  const juntas = [...deReglas];
  const porRasgo = new Map(juntas.map((p, i) => [normalizeExpression(p.rasgo), i]));
  for (const propuesta of metricas) {
    const lado = ladoDeLlave(propuesta.id);
    if (lado) {
      const contrario = ladoOpuesto(lado);
      const choca = deReglas.some((r) => rasgoDice(r.rasgo, contrario.rasgo, contrario.direccion));
      if (choca) continue;
    }
    const rasgo = normalizeExpression(propuesta.rasgo);
    const i = porRasgo.get(rasgo);
    if (i === undefined) {
      porRasgo.set(rasgo, juntas.length);
      juntas.push(propuesta);
      continue;
    }
    const destino = juntas[i]!;
    juntas[i] = {
      ...destino,
      otrosIds: [...(destino.otrosIds ?? []), propuesta.id, ...(propuesta.otrosIds ?? [])],
    };
  }
  return juntas;
}

export interface VozVivaStore extends UseBoundStore<StoreApi<VozVivaState>> {
  /** El store y lo que guarda aparte vuelven a cero (cerrar sesión, historias, tests). */
  reset: () => void;
}

/**
 * F12.7: una por voz. Antes el estado de abajo vivía en el módulo, y las
 * propuestas de una carpeta se habrían mezclado con las de la Voz de marca.
 *
 * `conAnaliticas` solo en la Voz de marca: sus hallazgos salen de todas las
 * cuentas juntas, y no dicen nada de la voz de un cliente.
 */
export function crearVozVivaStore({
  ruta,
  conAnaliticas,
}: {
  ruta: RutaDeVoz;
  conAnaliticas: boolean;
}): VozVivaStore {
  // Una sola lectura en vuelo por generación: el layout y la sección la piden al
  // montar. Si hubo una escritura desde que salió, su resultado se va a tirar, y
  // quien pide otra (prender el interruptor) necesita una nueva (review 9b).
  let enVuelo: { generacion: number; promesa: Promise<void> } | null = null;
  // Cuántas veces se escribió el store desde la pantalla. Una lectura que salió
  // antes de una escritura (prender o apagar, "Agregar", una revisión) trae datos
  // viejos y no la pisa (revisión del PR6).
  let escrituras = 0;

  // Las propuestas de la última revisión con IA, ya pagadas, sin decidir. Viven
  // aparte del resto porque el servidor no las conoce: apagar y volver a prender
  // no debe tirarlas (revisión del PR6). Apagado, solo no se muestran.
  let revisionPagada: PropuestaDeVozDto[] = [];

  // Las de Analíticas, de la última lectura. Aparte por lo mismo: prender o
  // apagar (`poner`) solo trae las de las reglas. Si esa lectura falla quedan
  // vacías: una copia vieja podría revivir lo que ya se decidió en Analíticas,
  // que escribe directo al servidor (review 9b).
  let deMetricas: PropuestaDeVozDto[] = [];

  // Lo último que dijo el servidor de las reglas (prender, apagar, cargar), con
  // lo decidido ya fuera. Para componer las de Analíticas cuando llegan después
  // de una escritura: antes se tiraban (review del PR 14).
  let reglas: PropuestasDeVozDto | null = null;

  // Las llaves que el creator ya decidió en esta pantalla: una lectura de
  // Analíticas que salió antes no las revive.
  const decididas = new Set<string>();

  // Cuántas lecturas de Analíticas salieron: solo la última se aplica. Una vieja
  // que llega tarde no pisa a la nueva.
  let lecturasDeMetricas = 0;

  /** Lo que dice el servidor, más Analíticas y la revisión pagada si sigue aprendiendo. */
  function componer(
    nuevos: PropuestasDeVozDto,
    metricas: readonly PropuestaDeVozDto[] = deMetricas,
  ): PropuestasDeVozDto {
    if (!nuevos.aprender) return nuevos;
    return {
      ...nuevos,
      propuestas: [...juntarPropuestas(nuevos.propuestas, metricas), ...revisionPagada],
    };
  }

  const store = create<VozVivaState>()(
    devtools(
      (set, get) => ({
        datos: null,
        error: false,
        // En dos tiempos: las de las reglas (y el punto) en cuanto llegan; las de
        // Analíticas, que corren el análisis de 90 días, se suman después
        // (review 9b).
        cargar: () => {
          const mia = escrituras;
          if (enVuelo?.generacion === mia) return enVuelo.promesa;
          const lecturaDeReglas = apiFetch<PropuestasDeVozDto>(`${ruta}/propuestas`);
          const lecturaDeMetricas = ++lecturasDeMetricas;
          const metricas = conAnaliticas
            ? apiFetch<AnaliticasPropuestasDeVozDto>("/api/analiticas/propuestas-de-voz").then(
                (r) => r.propuestas,
                () => [],
              )
            : Promise.resolve([]);
          const promesa = (async () => {
            try {
              const datos = await lecturaDeReglas;
              // Sin una lectura anterior (una revisión llegó antes que esta), es
              // lo único que hay para componer las de Analíticas.
              if (escrituras !== mia && reglas === null) reglas = datos;
              if (escrituras === mia) {
                reglas = datos;
                // Con las de Analíticas que ya había: si no, desaparecían y
                // volvían al terminar el análisis (review del PR 14).
                set({ datos: componer(datos), error: false }, false, "vozViva/cargar");
              }
              const deAnaliticas = await metricas;
              if (lecturaDeMetricas !== lecturasDeMetricas) return;
              // Aunque hubo una escritura en medio (un "No" a una regla): las
              // de Analíticas se suman a lo que hay hoy, sin lo ya decidido.
              // Antes se tiraban hasta recargar (review del PR 14).
              deMetricas = deAnaliticas.filter((p) => !decididas.has(p.id));
              if (reglas) {
                set({ datos: componer(reglas), error: false }, false, "vozViva/metricas");
              }
            } catch {
              if (escrituras === mia) set({ error: true }, false, "vozViva/error");
            } finally {
              // Solo la suya: una de otra generación pudo salir mientras tanto.
              if (enVuelo?.generacion === mia) enVuelo = null;
            }
          })();
          enVuelo = { generacion: mia, promesa };
          return promesa;
        },
        // Prender o apagar: la revisión ya pagada se queda si sigue aprendiendo.
        poner: (datos) => {
          escrituras++;
          reglas = datos;
          set({ datos: componer(datos), error: false }, false, "vozViva/poner");
        },
        // Decidida: sale, y con ella las llaves que juntaba (si no, `poner` las
        // volvería a componer).
        quitar: (id) => {
          escrituras++;
          const datos = get().datos;
          const tarjeta = datos?.propuestas.find((p) => p.id === id);
          const llaves = new Set([id, ...(tarjeta?.otrosIds ?? [])]);
          for (const llave of llaves) decididas.add(llave);
          revisionPagada = revisionPagada.filter((p) => !llaves.has(p.id));
          deMetricas = deMetricas.filter((p) => !llaves.has(p.id));
          if (reglas) {
            reglas = { ...reglas, propuestas: reglas.propuestas.filter((p) => !llaves.has(p.id)) };
          }
          if (!datos) return;
          set(
            { datos: { ...datos, propuestas: datos.propuestas.filter((p) => p.id !== id) } },
            false,
            "vozViva/quitar",
          );
        },
        ponerRevision: (propuestas) => {
          escrituras++;
          revisionPagada = propuestas;
          const datos = get().datos;
          // Apagado mientras el modelo pensaba: no se muestra (ni prende el punto).
          if (!datos?.aprender) return;
          set(
            {
              datos: {
                ...datos,
                propuestas: [...datos.propuestas.filter((p) => p.origen !== "ia"), ...propuestas],
              },
            },
            false,
            "vozViva/revision",
          );
        },
      }),
      { name: conAnaliticas ? "voz-viva" : `voz-viva ${ruta}` },
    ),
  );

  return Object.assign(store, {
    reset: () => {
      revisionPagada = [];
      deMetricas = [];
      reglas = null;
      decididas.clear();
      lecturasDeMetricas++;
      escrituras++;
      store.setState({ datos: null, error: false });
    },
  });
}

/** La de la Voz de marca: la comparten la sección y el punto del sub-nav. */
export const useVozVivaStore = crearVozVivaStore({ ruta: RUTA_DE_MI_VOZ, conAnaliticas: true });

/** Para cerrar sesión, historias y tests. */
export function resetVozVivaStore(): void {
  useVozVivaStore.reset();
}
