import type { AppActionInput, AppActionName } from "@presencia/shared";
import { clausesOf, isAnswerIn } from "../chat/creator-words.js";
import { normalizeQuote, quoteAppearsIn } from "../images/direct-quote.js";
import type { ActionSubject } from "./action-registry.js";

// F12.9 PR1 (ADR-033): lo que autoriza un cambio sin el botón. Sale del último
// mensaje del creator, nunca de lo que diga el modelo ni una página que leyó (la
// procedencia de CaMeL, arXiv 2503.18813, como en direct-quote.ts):
// - `askedFor`: pide ESE cambio. Con permiso «siempre», se hace.
// - `acceptedCard`: contesta que sí a la respuesta donde salió la tarjeta.
//
// Son listas cerradas a propósito. Una forma de decirlo que no esté cuesta una
// tarjeta de más; una regla floja, un cambio que nadie pidió. Todo se compara
// normalizado (`normalizeQuote`): sin acentos, signos ni mayúsculas.

// ── Pedirlo ────────────────────────────────────────────────────────────────

const CHAT = "(?:chat|conversacion)";
/** Las formas de un verbo en -ar que piden algo. «Archivado» y «archivo» no están. */
const ar = (stem: string) => `${stem}(?:a|ar|as|e|es|en|ame|emos)`;
const TAKE_OUT = "sac(?:a|ar|as)|saques|quit(?:a|ar|as|es)";

interface Rule {
  verbs: string;
  /** Lo que además tiene que decir: «quítalo de los fijados». */
  needs?: RegExp;
  /** «Cámbiale el nombre»: el objeto es el nombre, y de quién es va aparte. */
  named?: true;
}

const RULES: Record<AppActionName, { on: Rule[]; off: Rule[] }> = {
  renombrar_chat: {
    on: [
      { verbs: `${ar("renombr")}|${ar("rebauti[zc]")}|${ar("titul")}` },
      { verbs: "cambi(?:a|ar|as|es)|pon(?:er|es|gas)?", named: true },
    ],
    off: [],
  },
  fijar_chat: {
    on: [{ verbs: ar("(?:fij|ancl)") }],
    off: [
      { verbs: ar("des(?:fij|ancl)") },
      { verbs: TAKE_OUT, needs: /\b(?:fijad|anclad)[oa]s?\b/ },
    ],
  },
  archivar_chat: {
    on: [{ verbs: ar("archiv") }],
    off: [{ verbs: ar("desarchiv") }, { verbs: TAKE_OUT, needs: /\barchivad[oa]s?\b/ }],
  },
  mover_chat: {
    on: [
      {
        verbs:
          "muev(?:e|a|as|es|eme)|mover|pon(?:er|es|gas)?|pas(?:a|ar|as|es|ame)|met(?:e|er|es|as)|" +
          "guard(?:a|ar|as|es)|mand(?:a|ar|as|es)|agreg(?:a|ar|as)",
      },
    ],
    off: [{ verbs: TAKE_OUT }],
  },
};

/** Antes del verbo: lo niega, o pregunta por él («¿qué pasa si archivas este chat?»). */
const NOT_AN_ORDER =
  /\b(?:no|ni|nunca|tampoco|si|como|donde|cuando|cuanto|que pasa|para que|por que)\b/;
/** Un infinitivo solo pide algo con esto antes: «¿puedes archivar este chat?». */
const REQUEST =
  /\b(?:puedes?|podrias?|podemos|quiero|quisiera|necesito|gustaria|favor de|ayudame a|ayudas a|hay que|vamos a)\b/;
/** «¿Me lo archivas?», «lo puedes archivar». */
const PRONOUN_BEFORE = /\bl[oa]s?(?: (?:puedes|podrias|quiero|quisiera|necesito))?$/;
const POLITE = /^(?:(?:por favor|porfa|ya|tambien|de una vez) )+/;

const AND_THEN = "(?= (?:y|a|en|ya|porfa|por favor)\\b|$)";
/** Lo que sigue al verbo es esta conversación. «El chat de Navidad» es otra. */
const THIS_CHAT = new RegExp(
  `^(?:est[ea] (?:mism[oa] )?${CHAT}\\b|est[ea]${AND_THEN}|(?:el|la|al|del) ${CHAT}(?: actual)?${AND_THEN})`,
);
/** Lo que sigue al verbo es algo con nombre: «el de Navidad», «este y el de Navidad». */
const ANOTHER = new RegExp(
  `^(?:est[ea](?: ${CHAT})? y )?(?:(?:el|la|al|los|las|mi)\\b|${CHAT}(?:s|es)?\\b)`,
);

const A_NAME = "(?:(?:el|de|un|otro|nuevo|mejor) )*";
const OWNER = "(?:al|del|(?:a|de) (?:l[oa]s?|mis?|tus?|sus?|est[eao]s?|es[eao]s?|una?))\\b";
const NAME_OF_THIS = new RegExp(
  `^${A_NAME}(?:nombre|titulo) (?:(?:a|de) est[ea] (?:mism[oa] )?${CHAT}\\b|(?:al|del|a la|de la) ${CHAT}${AND_THEN})`,
);
/** «Cámbiale el nombre a Ideas». El título, no: casi siempre es el de una publicación. */
const ITS_NAME = new RegExp(`^${A_NAME}nombre\\b(?! ${OWNER})`);
/** «Ponle Campaña de enero a este chat». */
const PUT_ON_THIS = new RegExp(`^(?:.+ )?(?:a est[ea] ${CHAT}\\b|al ${CHAT}$)`);
const NAME_OF_ANOTHER = new RegExp(`^${A_NAME}(?:nombre|titulo) (?:al?|del?)\\b`);
const CALLED = new RegExp(`\\best[ea] ${CHAT} se llame\\b`);

/** Palabras que no nombran a un chat en particular. */
const GENERIC = new RegExp(
  `\\b(?:el|la|los|las|un|una|de|del|al|a|en|y|mi|mis|tu|tus|est[ea]|es[ea]|${CHAT}(?:s|es)?)\\b`,
  "g",
);

/** Si lo dice, en palabras completas. Un nombre que es solo un emoji se busca tal cual. */
function says(text: string, name: string): boolean {
  const asked = normalizeQuote(name);
  if (asked) return ` ${normalizeQuote(text)} `.includes(` ${asked} `);
  return name.trim() !== "" && text.includes(name.trim());
}

function commands(clause: string, rule: Rule, { here, chat }: ActionSubject): boolean {
  if (rule.needs && !rule.needs.test(clause)) return false;
  const found = clause.matchAll(new RegExp(`\\b(${rule.verbs})(l[oa]s?|le|me)?\\b`, "g"));
  for (const match of found) {
    const [whole, verb = "", clitic = ""] = match;
    const before = clause.slice(0, match.index).trim();
    const after = clause
      .slice(match.index + whole.length)
      .trim()
      .replace(POLITE, "");
    if (NOT_AN_ORDER.test(before)) continue;
    if (/[ae]r$/.test(verb) && !REQUEST.test(before)) continue;

    if (rule.named) {
      const its = clitic === "le" || /\ble(?: (?:puedes|podrias))?$/.test(before);
      const asked = here
        ? NAME_OF_THIS.test(after) || (its && (ITS_NAME.test(after) || PUT_ON_THIS.test(after)))
        : NAME_OF_ANOTHER.test(after) || (its && /\bal? /.test(after));
      if (asked) return true;
      continue;
    }
    if (/^l/.test(clitic) && clitic !== "le") return true;
    if (/(?:[ae]r|s)$/.test(verb) && PRONOUN_BEFORE.test(before)) return true;
    if (here ? THIS_CHAT.test(after) : ANOTHER.test(after)) return true;
    if (!here && chat.some((name) => after.startsWith(normalizeQuote(name) || "\0"))) return true;
  }
  return false;
}

/**
 * Si su último mensaje pide ese cambio: el verbo, en ese sentido («desarchiva» no
 * es «archiva»), sobre ese chat y a esa carpeta. Sin eso, «archiva este chat»
 * daría permiso de archivar también los que diga una página.
 */
export function askedFor(
  { accion, quitar, pedido }: Pick<AppActionInput, "accion" | "quitar" | "pedido">,
  subject: ActionSubject,
  message: string | null,
): boolean {
  if (message === null || !quoteAppearsIn(pedido, message)) return false;
  const rules = RULES[accion][quitar && accion !== "renombrar_chat" ? "off" : "on"];
  return message.split(/[.!?¡¿\n]+/).some((sentence) => {
    if (subject.folder && !subject.folder.some((name) => says(sentence, name))) return false;
    if (
      !subject.here &&
      !subject.chat.some(
        (name) => normalizeQuote(name).replace(GENERIC, "").trim() !== "" && says(sentence, name),
      )
    ) {
      return false;
    }
    return clausesOf(sentence).some((clause) => {
      if (rules.some((rule) => commands(clause, rule, subject))) return true;
      const called = accion === "renombrar_chat" && subject.here ? clause.search(CALLED) : -1;
      return called >= 0 && !NOT_AN_ORDER.test(clause.slice(0, called));
    });
  });
}

// ── Contestar que sí ───────────────────────────────────────────────────────

const YES =
  "(?:(?:claro )?que si|si|sip|simon|dale|adelante|confirmo|confirmal[oa]s?|confirmado|de acuerdo|esta bien|me parece(?: bien)?|hazl[oa]s?|(?:muev|archiv|fij|renombr|cambi)[ae]l[oa]s?)";
const FINE = "(?:va|ok|okay|oki|sale|orale|claro|perfecto|jalo|arre|venga|andale|listo|excelente)";
const FILLER =
  "(?:por favor|porfa|porfis|plis|gracias|pues|ya|bueno|asi|eso|est[ea]|es[ea]|amb[oa]s|(?:l[oa]s )?dos|tod[oa]s?|el chat|este chat|ahi|alli|ahora|de una vez)";
const SAYS_YES = new RegExp(`^(?:(?:${FINE}|${FILLER}) )*${YES}(?: |$)`);
const ONLY_YES = new RegExp(`^(?:(?:${YES}|${FINE}|${FILLER})(?: |$))+$`);
/** «Ok» o «perfecto» también abren otra petición: solo aceptan si no dice nada más. */
const JUST_FINE = new RegExp(`^${FINE}(?: (?:${FINE}|${FILLER}))*$`);
/** Lo niega, lo condiciona o lo deja para después: «sí, pero mañana». */
const HOLDS_BACK =
  /\b(?:no|nel|nop|nah|ni|nunca|tampoco|pero|mejor|manana|luego|despues|todavia|aun|antes|primero|al rato|esper[ae]\w*|aguant[ae]\w*|cancel\w*|olvid\w*|dej[ae]\w*)\b/;
/** Pide otro cambio, y el de la tarjeta puede ya no ser: «Sí. Muévelo a Ventas». */
const ANOTHER_CHANGE = /\b(?:muev|mover|archiv|desarchiv|fij|renombr|cambi|pon|sac|quit)\w*/;

/**
 * Si su último mensaje contesta que sí. La oración que lo dice no puede decir otra
 * cosa: «si lo archivo, ¿se pierden?» y «sí, muévelo a Ventas» empiezan parecido
 * y no aceptan la tarjeta. Lo que pregunta no cuenta como un sí.
 */
export function acceptedCard(quote: string, message: string | null): boolean {
  if (message === null || !isAnswerIn(quote, message)) return false;
  if (HOLDS_BACK.test(normalizeQuote(message))) return false;
  if (clausesOf(message).some((c) => ANOTHER_CHANGE.test(c) && !ONLY_YES.test(c))) return false;

  const said = message.replace(/[^.,;:!?¡¿\n]*\?/g, " ");
  if (JUST_FINE.test(normalizeQuote(said))) return true;
  return said.split(/[.!¡\n]+/).some((sentence) => {
    const clauses = clausesOf(sentence);
    return clauses.some((c) => SAYS_YES.test(c)) && clauses.every((c) => ONLY_YES.test(c));
  });
}
