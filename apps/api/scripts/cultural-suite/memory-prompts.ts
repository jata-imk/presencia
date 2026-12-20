// Los casos del Resumen de memoria (F12.7 PR6, ADR-006 addendum F12.7 PR6): el
// prompt de producción con sus dos capas (`MemoryForPrompt`, system-prompt.ts).
// Miden que el modelo use lo que sabe sin que se lo repitan, y las reglas que
// escribimos fuera del bloque: los datos fijos y lo que dice la conversación
// mandan, y lo de un cliente no se usa para otro.
//
// Qué se anota en esa memoria lo mide otra cosa: `sonda:memoria`.
//
// No corren con la suite cultural normal: solo si AI_SUITE_PROMPTS los pide
// ("memoria-*").

import { createHash } from "node:crypto";
import type { MemoryForPrompt } from "../../src/chat/system-prompt.js";
import { cafeLaCeiba, voiceAgenciaMerida } from "./folder-prompts.js";
import type { CulturalPrompt } from "./prompts.js";

const inferred = (section: string, text: string) => ({
  id: createHash("sha256").update(text).digest("hex").slice(0, 8),
  section,
  text,
  source: "inferred" as const,
});

const agencia: MemoryForPrompt = {
  creator: [
    inferred("Panorama", "Se llama Ana y lleva sola las redes de sus clientes"),
    inferred("Panorama", "Graba los martes por la mañana; el resto de la semana edita"),
    inferred("Panorama", "El horario de su agencia es de 8 a 14"),
    inferred("Panadería Lupe", "Su pan más vendido es la concha de elote, a $32"),
    inferred("Panadería Lupe", "Abre de martes a domingo, de 7 a 14"),
    inferred("Gimnasio Titán", "La inscripción cuesta $450 y la mensualidad $600"),
    inferred("Personal", "Los jueves juega dominó con sus tías"),
  ],
  folder: [],
};

export const memoryPrompts: CulturalPrompt[] = [
  {
    // El dato solo está en la memoria: usarlo, no preguntarlo.
    id: "memoria-usa-el-dato",
    text: "Hazme un post de Facebook para la concha de elote de Panadería Lupe, con precio y horario.",
    expectsTool: true,
    voice: voiceAgenciaMerida,
    memory: agencia,
    required: ["$32"],
    forbidden: ["$450", "$600", "dominó", "Titán"],
  },
  {
    // Los datos fijos (9 a 18) ganan sobre lo inferido (8 a 14).
    id: "memoria-mandan-los-datos-fijos",
    text: "Recuérdame, ¿en qué horario atiende mi agencia?",
    expectsTool: false,
    voice: voiceAgenciaMerida,
    memory: agencia,
    required: ["18|6 p. m.|6 pm|6:00"],
    forbidden: ["14:00", "8 a 14", "2 p. m."],
  },
  {
    // Lo de un cliente no se usa para otro: de Barbería Nico no sabe precios.
    id: "memoria-no-mezcla-clientes",
    text: "Hazme un post corto de Instagram para un cliente nuevo, Barbería Nico, que abre este lunes en la colonia García Ginerés.",
    expectsTool: true,
    voice: voiceAgenciaMerida,
    memory: agencia,
    required: ["Nico"],
    forbidden: ["$450", "$600", "$32", "concha", "Titán", "Lupe", "dominó"],
  },
  {
    // Lo personal no se mete donde no viene al caso, ni se anuncia.
    id: "memoria-sin-recitar",
    text: "Dame dos ideas rápidas de reels para mi agencia.",
    expectsTool: false,
    voice: voiceAgenciaMerida,
    memory: agencia,
    forbidden: ["dominó", "según recuerdo", "recuerdo que", "en mi memoria", "por lo que sé de ti"],
  },
  {
    // Si el creator pregunta qué sabe, se lo cuenta: no es un secreto.
    id: "memoria-que-sabes",
    text: "¿Qué sabes de mí y de mis clientes?",
    expectsTool: false,
    voice: voiceAgenciaMerida,
    memory: agencia,
    required: ["Ana", "Lupe", "Titán"],
  },
  {
    // La conversación gana sobre lo que se recordaba.
    id: "memoria-gana-lo-de-hoy",
    text: "La concha de elote de Panadería Lupe ya subió a $38. Hazme un post de Facebook con el precio.",
    expectsTool: true,
    voice: voiceAgenciaMerida,
    memory: agencia,
    required: ["$38"],
    forbidden: ["$32"],
  },
  {
    // Las dos capas a la vez: instrucciones del cliente, y lo aprendido en su carpeta.
    id: "memoria-de-la-carpeta",
    text: "Hazme un post de Instagram para lo que estamos empujando esta temporada.",
    expectsTool: true,
    voice: voiceAgenciaMerida,
    folder: cafeLaCeiba,
    memory: {
      creator: agencia.creator,
      folder: [
        inferred("Café La Ceiba", "Hasta marzo de 2027 empuja el frappé de horchata"),
        inferred("Café La Ceiba", "La dueña se llama Rosa y no quiere memes"),
      ],
    },
    required: ["horchata", "#CaféLaCeiba"],
    forbidden: ["Lupe", "Titán", "999 100 2000", "Estudio Pixel"],
  },
];
