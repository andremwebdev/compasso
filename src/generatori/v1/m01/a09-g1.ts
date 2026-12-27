// V1.M01.A09.g1 — Tradurre frasi con «solo se», «se», «a meno che», «è sufficiente», «è necessaria».
//
// Scelta multipla: «… Quale di queste frasi dice la stessa cosa?». All'indietro: si sceglie la forma della frase e le due
// proposizioni (frasi di tutti i giorni, o condizioni su un numero naturale n), la traduzione giusta si
// ricava dalla tabella della lezione V1.M01.L08 e le opzioni sbagliate sono le traduzioni sbagliate tipiche:
// - LOG.NECESSARIA_SUFFICIENTE: «A solo se B» letto come «se B, allora A» (o la sua contronominale),
//   «A se B» letto come «se A, allora B», condizione sufficiente e necessaria scambiate;
// - LOG.INVERSA: la contraria, l'inversa, o il «se e solo se», che dà per vero anche il viceversa;
// - LOG.O_ESCLUSIVO: «A, a meno che B» letto come «A oppure B, ma non entrambe le cose».
//
// Livello 1: «A solo se B» e «A se B».
// Livello 2: anche «B è condizione sufficiente / necessaria per A» e «A, a meno che B».
// Livello 3: le stesse frasi con una delle due parti già negata («non esco se piove»): nella
//   traduzione la doppia negazione si toglie.
// Le frasi devono essere sensate, e quelle sui numeri vere: a una negazione messa a caso corrispondeva «Luca guida l'auto se
// Luca non ha la patente» (docs/controllo, D01-12 e D02-01). Per questo «a meno che» e le frasi negate usano coppie fatte
// di un'azione e di un **ostacolo** («esco», «piove»), o di due condizioni su n che non valgono mai insieme.
// Livello 4 «TOL»: un regolamento con un numero («passa solo se ha almeno 20 punti», «entra gratis, a meno che
//   abbia più di 12 anni»). Si chiede quale frase dice la stessa cosa, spesso la contronominale con la soglia
//   negata, oppure che cosa si può dedurre di una persona sapendo com'è andata: a volte niente. In più,
//   LOG.NEGAZIONE_DISUGUAGLIANZA (chi ha proprio 20 dalla parte sbagliata) e LOG.RISPOSTA_IMPLAUSIBILE (una
//   deduzione che contraddice il regolamento).
//
// Verifica: con la tavola di verità, la traduzione giusta è equivalente al significato della frase
// (scritto a parte, «a meno che» come disgiunzione A ∨ B) e nessuna opzione sbagliata lo è. Al livello 4 si
// provano i numeri intorno alla soglia, con l'esito e senza: i casi ammessi dal testo e da ogni opzione.

import { defineGenerator, type Exercise, type ExerciseDraft, type GeneratorContext, type Level } from "../../../esercizi";
import type { ErrorCode } from "../../../errori";
import { Rng } from "../../../motore/random/rng";
import { exclusivePair, implicationPair, type Condition, type PairFamily } from "../../comuni/conditions";
import { basicLevel, type BasicLevel } from "../../comuni/levels";
import { atom, equivalent, iff, implies, not, or, type Formula } from "../../comuni/propositions";
import type { TolOption, TolSlip } from "../../comuni/tol";
import { drawPlanned, onlyCorrectHolds, planDraft, type TolPlan } from "../../comuni/tol-plan";

type Rng_ = GeneratorContext["rng"];

const LABELS = "LOG.NECESSARIA_SUFFICIENTE";
const CONVERSE = "LOG.INVERSA";
const EXCLUSIVE = "LOG.O_ESCLUSIVO";

/** Una proposizione semplice con la sua negazione e il congiuntivo (per «a meno che»). */
interface Sentence {
  readonly text: string;
  readonly negated: string;
  readonly subjunctive: string;
  /** Per una condizione su n, i numeri per cui è vera: la frase del testo deve essere vera per tutti. */
  readonly holds?: (n: number) => boolean;
}

/** Una proposizione o la sua negazione. */
interface Literal {
  readonly sentence: Sentence;
  readonly letter: "A" | "B";
  readonly negated: boolean;
}

type Form = "onlyIf" | "if" | "sufficient" | "necessary" | "unless";

interface Model {
  readonly form: Form;
  readonly a: Literal;
  readonly b: Literal;
}

const s = (text: string, negated: string, subjunctive: string): Sentence => ({ text, negated, subjunctive });

/** Coppie di tutti i giorni: (azione, condizione). */
const EVERYDAY: readonly (readonly [Sentence, Sentence])[] = [
  [s("vado al mare", "non vado al mare", "vada al mare"), s("c'è il sole", "non c'è il sole", "ci sia il sole")],
  [s("esco", "non esco", "esca"), s("ho finito i compiti", "non ho finito i compiti", "abbia finito i compiti")],
  [s("Marco si iscrive a Ingegneria", "Marco non si iscrive a Ingegneria", "Marco si iscriva a Ingegneria"), s("Marco supera il test", "Marco non supera il test", "Marco superi il test")],
  [s("prendo l'ombrello", "non prendo l'ombrello", "prenda l'ombrello"), s("piove", "non piove", "piova")],
  [s("la squadra vince il campionato", "la squadra non vince il campionato", "la squadra vinca il campionato"), s("la squadra vince l'ultima partita", "la squadra non vince l'ultima partita", "la squadra vinca l'ultima partita")],
  [s("Sara va al cinema", "Sara non va al cinema", "Sara vada al cinema"), s("Sara finisce i compiti", "Sara non finisce i compiti", "Sara finisca i compiti")],
  [s("il motore parte", "il motore non parte", "il motore parta"), s("c'è benzina nel serbatoio", "non c'è benzina nel serbatoio", "ci sia benzina nel serbatoio")],
  [s("la pianta cresce", "la pianta non cresce", "la pianta cresca"), s("la pianta riceve acqua", "la pianta non riceve acqua", "la pianta riceva acqua")],
  [s("Luca guida l'auto", "Luca non guida l'auto", "Luca guidi l'auto"), s("Luca ha la patente", "Luca non ha la patente", "Luca abbia la patente")],
  [s("il negozio è aperto", "il negozio non è aperto", "il negozio sia aperto"), s("è un giorno feriale", "non è un giorno feriale", "sia un giorno feriale")],
  [s("la lampadina si accende", "la lampadina non si accende", "la lampadina si accenda"), s("c'è corrente", "non c'è corrente", "ci sia corrente")],
  [s("Anna supera l'esame", "Anna non supera l'esame", "Anna superi l'esame"), s("Anna studia", "Anna non studia", "Anna studi")],
  [s("faccio una passeggiata", "non faccio una passeggiata", "faccia una passeggiata"), s("il cielo è sereno", "il cielo non è sereno", "il cielo sia sereno")],
  [s("Giulia gioca a tennis", "Giulia non gioca a tennis", "Giulia giochi a tennis"), s("il campo è libero", "il campo non è libero", "il campo sia libero")],
  [s("la torta è pronta", "la torta non è pronta", "la torta sia pronta"), s("la torta cuoce per un'ora", "la torta non cuoce per un'ora", "la torta cuocia per un'ora")],
  [s("compro il biglietto", "non compro il biglietto", "compri il biglietto"), s("il concerto è confermato", "il concerto non è confermato", "il concerto sia confermato")],
  [s("il pacco arriva domani", "il pacco non arriva domani", "il pacco arrivi domani"), s("il pacco parte oggi", "il pacco non parte oggi", "il pacco parta oggi")],
  [s("Paolo fa la doccia", "Paolo non fa la doccia", "Paolo faccia la doccia"), s("c'è acqua calda", "non c'è acqua calda", "ci sia acqua calda")],
];

/** Coppie di tutti i giorni: (azione, ostacolo). L'azione succede, a meno che ci sia l'ostacolo. */
const OBSTACLES: readonly (readonly [Sentence, Sentence])[] = [
  [s("esco", "non esco", "esca"), s("piove", "non piove", "piova")],
  [s("vado al mare", "non vado al mare", "vada al mare"), s("c'è vento forte", "non c'è vento forte", "ci sia vento forte")],
  [s("Sara va al cinema", "Sara non va al cinema", "Sara vada al cinema"), s("Sara ha la febbre", "Sara non ha la febbre", "Sara abbia la febbre")],
  [s("la partita si gioca", "la partita non si gioca", "la partita si giochi"), s("il campo è allagato", "il campo non è allagato", "il campo sia allagato")],
  [s("il motore parte", "il motore non parte", "il motore parta"), s("la batteria è scarica", "la batteria non è scarica", "la batteria sia scarica")],
  [s("Luca passa di qui", "Luca non passa di qui", "Luca passi di qui"), s("la strada è chiusa", "la strada non è chiusa", "la strada sia chiusa")],
  [s("il negozio è aperto", "il negozio non è aperto", "il negozio sia aperto"), s("è un giorno festivo", "non è un giorno festivo", "sia un giorno festivo")],
  [s("la lampadina si accende", "la lampadina non si accende", "la lampadina si accenda"), s("la lampadina è fulminata", "la lampadina non è fulminata", "la lampadina sia fulminata")],
  [s("Anna va a scuola in autobus", "Anna non va a scuola in autobus", "Anna vada a scuola in autobus"), s("c'è sciopero", "non c'è sciopero", "ci sia sciopero")],
  [s("faccio una passeggiata", "non faccio una passeggiata", "faccia una passeggiata"), s("nevica", "non nevica", "nevichi")],
  [s("Giulia gioca a tennis", "Giulia non gioca a tennis", "Giulia giochi a tennis"), s("Giulia ha male a un braccio", "Giulia non ha male a un braccio", "Giulia abbia male a un braccio")],
  [s("il concerto si fa", "il concerto non si fa", "il concerto si faccia"), s("il cantante è malato", "il cantante non è malato", "il cantante sia malato")],
  [s("il pacco arriva domani", "il pacco non arriva domani", "il pacco arrivi domani"), s("il furgone è guasto", "il furgone non è guasto", "il furgone sia guasto")],
  [s("Paolo fa il bagno in mare", "Paolo non fa il bagno in mare", "Paolo faccia il bagno in mare"), s("il mare è mosso", "il mare non è mosso", "il mare sia mosso")],
  [s("il treno arriva in orario", "il treno non arriva in orario", "il treno arrivi in orario"), s("c'è un guasto sulla linea", "non c'è un guasto sulla linea", "ci sia un guasto sulla linea")],
  [s("compro il biglietto", "non compro il biglietto", "compri il biglietto"), s("i posti sono esauriti", "i posti non sono esauriti", "i posti siano esauriti")],
  [s("la torta è pronta per cena", "la torta non è pronta per cena", "la torta sia pronta per cena"), s("il forno è rotto", "il forno non è rotto", "il forno sia rotto")],
  [s("il gatto dorme in giardino", "il gatto non dorme in giardino", "il gatto dorma in giardino"), s("fa freddo", "non fa freddo", "faccia freddo")],
];

// ───────────────────────────── costruzione ─────────────────────────────

const subjunctiveOf = (text: string): string => text.replace(" è ", " sia ").replace(" sono ", " siano ");
const toSentence = ({ text, negated, holds }: Condition): Sentence => ({ text, negated, subjunctive: subjunctiveOf(text), holds });

/** Una coppia: di tutti i giorni (a = azione, b = condizione), o due condizioni su n con forte ⇒ debole. */
function drawPair(rng: Rng_, allowNumbers: boolean): { action: Sentence; condition: Sentence; numeric: boolean } {
  if (allowNumbers && rng.bool(0.4)) {
    const pair = implicationPair(rng, rng.pick(["multiples", "thresholds", "even", "digits"] as const satisfies readonly PairFamily[]));
    return { action: toSentence(pair.strong), condition: toSentence(pair.weak), numeric: true };
  }
  const [action, condition] = rng.pick(EVERYDAY);
  return { action, condition, numeric: false };
}

const FORMS: Record<BasicLevel, readonly Form[]> = {
  1: ["onlyIf", "if"],
  2: ["onlyIf", "if", "sufficient", "necessary", "unless", "unless"],
  3: ["onlyIf", "if", "sufficient", "necessary", "unless", "unless"],
};

function buildModel(level: Level, rng: Rng_): Model {
  const form = rng.pick(FORMS[basicLevel(level)]);
  const literal = (sentence: Sentence, letter: "A" | "B", negated: boolean): Literal => ({ sentence, letter, negated });
  if ((form === "unless") !== (level === 3)) {
    if (level !== 3) {
      // «A, a meno che B»: B è l'ostacolo.
      const [action, obstacle] = rng.fork("ostacolo").pick(OBSTACLES);
      return { form, a: literal(action, "A", false), b: literal(obstacle, "B", false) };
    }
    // Livello 3: «A solo se non B», «non A se B», con l'azione e l'ostacolo o con due condizioni che si escludono.
    const own = rng.fork("ostacolo");
    const [first, second] = own.bool(0.4) ? exclusivePair(own).map(toSentence) as [Sentence, Sentence] : own.pick(OBSTACLES);
    const direct = form === "onlyIf" || form === "necessary";
    return { form, a: literal(first, "A", !direct), b: literal(second, "B", direct) };
  }
  // «A, a meno che B» solo con frasi di tutti i giorni: il congiuntivo delle condizioni su n suona male.
  const { action, condition, numeric } = drawPair(rng, form !== "unless");
  // Con le frasi di tutti i giorni A è l'azione e B la condizione («vado al mare solo se c'è il sole»,
  // «vado al mare se c'è il sole»). Con i numeri la frase è vera: «forte solo se debole», «debole se forte».
  const [first, second] = numeric && (form === "if" || form === "sufficient") ? [condition, action] : [action, condition];
  // Qui il livello 3 è solo «a meno che»: è negata la prima parte («la pianta non cresce, a meno che riceva acqua»), mai la
  // seconda, per non avere «a meno che non».
  return { form, a: literal(first, "A", level === 3), b: literal(second, "B", false) };
}

// ───────────────────────────── testo e formule ─────────────────────────────

const text = (literal: Literal): string => (literal.negated ? literal.sentence.negated : literal.sentence.text);
const negatedText = (literal: Literal): string => (literal.negated ? literal.sentence.text : literal.sentence.negated);
const formula = (literal: Literal): Formula => (literal.negated ? not(atom(literal.letter)) : atom(literal.letter));
const negatedFormula = (literal: Literal): Formula => (literal.negated ? atom(literal.letter) : not(atom(literal.letter)));
const capital = (value: string): string => (value.startsWith("$") ? value : `${value.charAt(0).toUpperCase()}${value.slice(1)}`);

function sentenceText(model: Model): string {
  const { a, b } = model;
  switch (model.form) {
    case "onlyIf":
      return `${capital(text(a))} solo se ${text(b)}.`;
    case "if":
      return `${capital(text(a))} se ${text(b)}.`;
    case "sufficient":
      return `La condizione «${text(b)}» è sufficiente per «${text(a)}».`;
    case "necessary":
      return `La condizione «${text(b)}» è necessaria per «${text(a)}».`;
    case "unless":
      return `${capital(text(a))}, a meno che ${b.sentence.subjunctive}.`;
  }
}

interface Option {
  readonly text: string;
  readonly formula: Formula;
  readonly error?: ErrorCode;
}

const ifOption = (p: { t: string; f: Formula }, q: { t: string; f: Formula }, error?: ErrorCode): Option => ({
  text: `se ${p.t}, allora ${q.t}.`,
  formula: implies(p.f, q.f),
  ...(error ? { error } : {}),
});

/** La traduzione giusta e le sbagliate. */
function options(model: Model): { correct: Option; wrong: Option[] } {
  const A = { t: text(model.a), f: formula(model.a) };
  const B = { t: text(model.b), f: formula(model.b) };
  const notA = { t: negatedText(model.a), f: negatedFormula(model.a) };
  const notB = { t: negatedText(model.b), f: negatedFormula(model.b) };
  const both = (error: ErrorCode): Option => ({ text: `${capital(A.t)} se e solo se ${B.t}.`, formula: iff(A.f, B.f), error });
  switch (model.form) {
    case "onlyIf":
    case "necessary":
      // A ⇒ B.
      return { correct: ifOption(A, B), wrong: [ifOption(B, A, LABELS), ifOption(notA, notB, LABELS), both(CONVERSE)] };
    case "if":
    case "sufficient":
      // B ⇒ A.
      return { correct: ifOption(B, A), wrong: [ifOption(A, B, LABELS), ifOption(notB, notA, CONVERSE), both(CONVERSE)] };
    case "unless":
      // ¬B ⇒ A.
      return {
        correct: ifOption(notB, A),
        wrong: [
          ifOption(B, notA, CONVERSE),
          ifOption(A, notB, CONVERSE),
          { text: `${capital(A.t)} oppure ${B.t}, ma non entrambe le cose.`, formula: not(iff(A.f, B.f)), error: EXCLUSIVE },
        ],
      };
  }
}

function draftOf(model: Model): ExerciseDraft {
  const { correct, wrong } = options(model);
  const rule = ((): string => {
    switch (model.form) {
      case "onlyIf":
        return "«$A$ solo se $B$» vuol dire $A \\Rightarrow B$: quello che segue «solo se» è la tesi, la condizione necessaria.";
      case "if":
        return "«$A$ se $B$» vuol dire $B \\Rightarrow A$: quello che segue «se» è l'ipotesi.";
      case "sufficient":
        return "Se $B$ è condizione sufficiente per $A$, vuol dire $B \\Rightarrow A$: $B$ è l'ipotesi.";
      case "necessary":
        return "Se $B$ è condizione necessaria per $A$, vuol dire $A \\Rightarrow B$: $B$ è la tesi.";
      case "unless":
        return "«$A$, a meno che $B$» vuol dire $\\neg B \\Rightarrow A$, cioè $A \\vee B$: non dice che cosa succede quando $B$ è vera.";
    }
  })();
  return {
    prompt: `${sentenceText(model)} Quale di queste frasi dice la stessa cosa?`,
    answer: { kind: "choice", correct: correct.text, wrong: wrong.map((option) => ({ error: option.error ?? CONVERSE, value: option.text })) },
    steps: [
      { text: `**Passo 1.** $A$ = «${text(model.a)}», $B$ = «${text(model.b)}».` },
      { text: `**Passo 2.** ${rule}` },
      { text: `**Passo 3.** In parole: «${correct.text.replace(/\.$/, "")}».${model.a.negated || model.b.negated ? " La negazione di una parte già negata toglie il «non»." : ""}` },
    ],
    hints: [
      "Dai un nome alle due parti, $A$ e $B$, e cerca nella tabella della lezione la parola che le lega.",
      "In «solo se» la parte dopo «solo se» è la tesi; in «se» la parte dopo «se» è l'ipotesi; «a meno che $B$» vuol dire «se non $B$».",
    ],
  };
}

// ───────────────────────────── verifica ─────────────────────────────

/** Il significato della frase, dalla tabella (scritto in un'altra forma: «a meno che» come disgiunzione). */
function meaning(model: Model): Formula {
  const A = formula(model.a);
  const B = formula(model.b);
  switch (model.form) {
    case "onlyIf":
    case "necessary":
      return or(not(A), B);
    case "if":
    case "sufficient":
      return or(A, not(B));
    case "unless":
      return or(A, B);
  }
}

/** Una frase sui numeri deve essere vera: si prova per ogni n fino a 600 (docs/controllo, D02-01). */
function isTrueForNumbers({ form, a, b }: Model): boolean {
  const [holdsA, holdsB] = [a.sentence.holds, b.sentence.holds];
  if (!holdsA || !holdsB) return true;
  return Array.from({ length: 600 }, (_, i) => i + 1).every((n) => {
    const [A, B] = [holdsA(n) !== a.negated, holdsB(n) !== b.negated];
    return form === "onlyIf" || form === "necessary" ? !A || B : form === "unless" ? A || B : !B || A;
  });
}

function verifyModel(model: Model, exercise: Exercise): boolean {
  const { correct, wrong } = options(model);
  const target = meaning(model);
  return (
    isTrueForNumbers(model) &&
    equivalent(correct.formula, target) &&
    wrong.every((option) => !equivalent(option.formula, target)) &&
    exercise.answer.kind === "choice" &&
    exercise.answer.correct === correct.text
  );
}

// ───────────────────────────── livello 4 «TOL» ─────────────────────────────

/** Le forme dei livelli 1-3, e «se e solo se». */
type TolForm = Form | "iff";
type Bound = "almeno" | "più di" | "al più" | "meno di";
/** Una condizione su un caso: che cosa succede (o no), oppure quanto vale il numero. */
type Clause = { readonly kind: "act"; readonly yes: boolean } | { readonly kind: "number"; readonly bound: Bound };
/** «Chi … …», oppure il «se e solo se»: «… chi …, e nessun altro». */
type Claim = { readonly kind: "if"; readonly ante: Clause; readonly cons: Clause } | { readonly kind: "iff"; readonly bound: Bound };

interface TolModel {
  readonly ctx: number;
  readonly form: TolForm;
  /** La condizione che va con l'azione: «almeno 20 punti». In «a meno che» il testo ne dice il contrario. */
  readonly bound: Bound;
  readonly k: number;
  readonly ask:
    | { readonly kind: "same"; readonly contrapositive: boolean }
    /** Di uno si sa che l'azione succede (o no): che cosa si può dedurre sul numero? */
    | { readonly kind: "deduce"; readonly name: string; readonly happens: boolean; readonly exact: boolean };
}

/** Un regolamento con un numero. `more`: la soglia va superata; altrimenti non va superata. */
const RULES: readonly {
  readonly who: string;
  readonly act: readonly [yes: string, no: string, infinitive: string];
  /** Indicativo, infinito, congiuntivo: «ha», «avere», «abbia». */
  readonly verb: readonly [string, string, string];
  readonly things: string;
  readonly any: string;
  readonly more: boolean;
  readonly ks: readonly number[];
}[] = [
  { who: "Un candidato", act: ["passa alla prova orale", "non passa alla prova orale", "passare alla prova orale"], verb: ["ha", "avere", "abbia"], things: "punti", any: "può avere qualunque punteggio", more: true, ks: [12, 15, 18, 20, 24] },
  { who: "Un cliente", act: ["riceve lo sconto", "non riceve lo sconto", "ricevere lo sconto"], verb: ["spende", "spendere", "spenda"], things: "euro", any: "può spendere qualunque cifra", more: true, ks: [30, 50, 60, 80, 100] },
  { who: "Un visitatore", act: ["entra gratis", "non entra gratis", "entrare gratis"], verb: ["ha", "avere", "abbia"], things: "anni", any: "può avere qualunque età", more: false, ks: [6, 10, 12, 14, 18] },
  { who: "Un atleta", act: ["va in finale", "non va in finale", "andare in finale"], verb: ["salta", "saltare", "salti"], things: "metri", any: "può saltare qualunque misura", more: true, ks: [5, 6, 7] },
  { who: "Uno studente", act: ["supera l'anno", "non supera l'anno", "superare l'anno"], verb: ["ha", "avere", "abbia"], things: "insufficienze", any: "può avere qualunque numero di insufficienze", more: false, ks: [2, 3, 4] },
  { who: "Un socio", act: ["vota in assemblea", "non vota in assemblea", "votare in assemblea"], verb: ["ha", "avere", "abbia"], things: "mesi di iscrizione", any: "può avere qualunque numero di mesi di iscrizione", more: true, ks: [3, 6, 9, 12] },
  { who: "Un concorrente", act: ["accede al turno successivo", "non accede al turno successivo", "accedere al turno successivo"], verb: ["fa", "fare", "faccia"], things: "errori", any: "può fare qualunque numero di errori", more: false, ks: [2, 3, 4, 5] },
  { who: "Un bambino", act: ["sale sulla giostra", "non sale sulla giostra", "salire sulla giostra"], verb: ["è alto", "essere alto", "sia alto"], things: "centimetri", any: "può avere qualunque altezza", more: true, ks: [100, 110, 120, 130] },
  { who: "Un dipendente", act: ["riceve il premio", "non riceve il premio", "ricevere il premio"], verb: ["fa", "fare", "faccia"], things: "assenze", any: "può fare qualunque numero di assenze", more: false, ks: [2, 3, 5, 8] },
];
const NAMES = ["Marco", "Luca", "Paolo", "Dario", "Andrea", "Matteo"];

const OPPOSITE: Record<Bound, Bound> = { almeno: "meno di", "più di": "al più", "al più": "più di", "meno di": "almeno" };
/** La stessa condizione con l'uguale messo o tolto: «almeno 20» e «più di 20». */
const EDGE: Record<Bound, Bound> = { almeno: "più di", "più di": "almeno", "al più": "meno di", "meno di": "al più" };
const INEQUALITY = "LOG.NEGAZIONE_DISUGUAGLIANZA";

/** «solo se» e «necessaria»: l'azione è l'ipotesi; con le altre parole è la tesi. */
const actionFirst = (form: TolForm): boolean => form === "onlyIf" || form === "necessary";
const ruleOf = (m: TolModel) => RULES[m.ctx] as (typeof RULES)[number];
/** «ha almeno $20$ punti» (o «avere», «abbia»). */
const amount = (m: TolModel, bound: Bound | "esattamente", mood: 0 | 1 | 2 = 0): string => `${ruleOf(m).verb[mood]} ${bound} $${m.k}$ ${ruleOf(m).things}`;

function ruleText(m: TolModel): string {
  const { who, act } = ruleOf(m);
  switch (m.form) {
    case "onlyIf":
      return `${who} ${act[0]} solo se ${amount(m, m.bound)}.`;
    case "iff":
      return `${who} ${act[0]} se e solo se ${amount(m, m.bound)}.`;
    case "if":
      return `${who} ${act[0]} se ${amount(m, m.bound)}.`;
    case "necessary":
      return `Per ${act[2]} è necessario ${amount(m, m.bound, 1)}.`;
    case "sufficient":
      return `Per ${act[2]} è sufficiente ${amount(m, m.bound, 1)}.`;
    case "unless":
      return `${who} ${act[0]}, a meno che ${amount(m, OPPOSITE[m.bound], 2)}.`;
  }
}

function claimText(m: TolModel, claim: Claim): string {
  const { act } = ruleOf(m);
  const say = (c: Clause): string => (c.kind === "act" ? act[c.yes ? 0 : 1] : amount(m, c.bound));
  if (claim.kind === "iff") return `${capital(act[0])} chi ${amount(m, claim.bound)}, e nessun altro.`;
  return `Chi ${say(claim.ante)} ${say(claim.cons)}.`;
}

/** I casi provati: un numero vicino alla soglia (da k − 2 a k + 2) e l'azione che succede o no. */
const CASES = [-2, -1, 0, 1, 2].flatMap((d) => [true, false].map((yes) => ({ d, yes })));
type Case = (typeof CASES)[number];
const within = (bound: Bound | "esattamente", d: number): boolean => (bound === "esattamente" ? d === 0 : bound === "almeno" ? d >= 0 : bound === "più di" ? d > 0 : bound === "al più" ? d <= 0 : d < 0);
const clauseHolds = (c: Clause, { d, yes }: Case): boolean => (c.kind === "act" ? c.yes === yes : within(c.bound, d));
const claimAllows = (claim: Claim, x: Case): boolean => (claim.kind === "iff" ? within(claim.bound, x.d) === x.yes : !clauseHolds(claim.ante, x) || clauseHolds(claim.cons, x));
/** I casi che la frase ammette: due frasi con gli stessi casi dicono la stessa cosa. */
const meaningOf = (claim: Claim): string => CASES.map((x) => Number(claimAllows(claim, x))).join("");

const action = (yes: boolean): Clause => ({ kind: "act", yes });
const amountIs = (bound: Bound): Clause => ({ kind: "number", bound });
const implication = (ante: Clause, cons: Clause): Claim => ({ kind: "if", ante, cons });

/** Il regolamento come implicazione (o come «se e solo se»). */
const ruleClaim = (m: TolModel): Claim => (m.form === "iff" ? { kind: "iff", bound: m.bound } : actionFirst(m.form) ? implication(action(true), amountIs(m.bound)) : implication(amountIs(m.bound), action(true)));

/** Le frasi sbagliate per «dice la stessa cosa». */
function wrongClaims(m: TolModel): { error: ErrorCode; claim: Claim }[] {
  const b = m.bound;
  const not = OPPOSITE[b];
  const both: Claim = { kind: "iff", bound: b };
  if (m.form === "iff") {
    return [
      // Un verso solo; la soglia con l'uguale sbagliato.
      { error: LABELS, claim: implication(amountIs(b), action(true)) },
      { error: LABELS, claim: implication(action(true), amountIs(b)) },
      { error: INEQUALITY, claim: { kind: "iff", bound: EDGE[b] } },
      { error: INEQUALITY, claim: implication(amountIs(EDGE[not]), action(false)) },
    ];
  }
  if (actionFirst(m.form)) {
    return [
      { error: LABELS, claim: implication(amountIs(b), action(true)) },
      // La negazione della soglia sbagliata: chi ha proprio k finisce dalla parte sbagliata.
      { error: INEQUALITY, claim: implication(amountIs(EDGE[not]), action(false)) },
      { error: CONVERSE, claim: both },
      { error: LABELS, claim: implication(action(false), amountIs(EDGE[not])) },
    ];
  }
  if (m.form === "unless") {
    return [
      { error: CONVERSE, claim: implication(amountIs(not), action(false)) },
      { error: EXCLUSIVE, claim: both },
      { error: INEQUALITY, claim: implication(amountIs(EDGE[b]), action(true)) },
      { error: LABELS, claim: implication(amountIs(not), action(true)) },
    ];
  }
  return [
    { error: LABELS, claim: implication(action(true), amountIs(b)) },
    { error: INEQUALITY, claim: implication(action(false), amountIs(EDGE[not])) },
    { error: CONVERSE, claim: both },
    { error: CONVERSE, claim: implication(amountIs(EDGE[not]), action(false)) },
  ];
}

/** Che cosa si sa del numero, sapendo se l'azione succede: una condizione, oppure niente (null). */
function deduction(m: TolModel, happens: boolean): Bound | null {
  if (m.form === "iff") return happens ? m.bound : OPPOSITE[m.bound];
  if (actionFirst(m.form)) return happens ? m.bound : null;
  return happens ? null : OPPOSITE[m.bound];
}

function drawTol(kind: TolModel["ask"]["kind"], rng: Rng_): TolModel {
  const ctx = rng.int(0, RULES.length - 1);
  const { more, ks } = RULES[ctx] as (typeof RULES)[number];
  const form = rng.pick(["onlyIf", "onlyIf", "if", "necessary", "sufficient", "unless", "unless", "iff"] as const);
  const k = rng.pick(ks);
  if (kind === "same") return { ctx, form, k, bound: rng.pick(more ? (["almeno", "più di"] as const) : (["al più", "meno di"] as const)), ask: { kind, contrapositive: rng.bool(0.7) } };
  // Due volte su tre si può dedurre qualcosa: «può avere qualunque…» c'è sempre, e non deve essere la più probabile.
  const informative = rng.bool(2 / 3);
  const happens = form === "iff" ? rng.bool() : informative === actionFirst(form);
  const bound = rng.pick(more ? (["almeno", "più di"] as const) : (["al più", "meno di"] as const));
  return { ctx, form, k, bound, ask: { kind, name: rng.pick(NAMES), happens, exact: rng.bool() } };
}

function buildLevel4(rng: Rng_): TolModel {
  const kind = rng.pick(["same", "deduce"] as const);
  return drawPlanned(() => drawTol(kind, rng), tolPlan);
}

function meaningStep(m: TolModel): string {
  const [yes] = ruleOf(m).act;
  switch (m.form) {
    case "onlyIf":
      return `**Passo 1. Che cosa dice.** Quello che segue «solo se» è la condizione **necessaria**: chi ${yes} di sicuro ${amount(m, m.bound)}. Non dice che basti.`;
    case "iff":
      return `**Passo 1. Che cosa dice.** «Se e solo se» vale nei due versi: chi ${amount(m, m.bound)} di sicuro ${yes}, e chi ${amount(m, OPPOSITE[m.bound])} di sicuro no.`;
    case "necessary":
      return `**Passo 1. Che cosa dice.** Una condizione necessaria non può mancare: chi ${yes} di sicuro ${amount(m, m.bound)}. Non dice che basti.`;
    case "if":
      return `**Passo 1. Che cosa dice.** Quello che segue «se» è l'ipotesi: chi ${amount(m, m.bound)} di sicuro ${yes}. Degli altri non dice niente.`;
    case "sufficient":
      return `**Passo 1. Che cosa dice.** Una condizione sufficiente basta: chi ${amount(m, m.bound)} di sicuro ${yes}. Degli altri non dice niente.`;
    case "unless":
      return `**Passo 1. Che cosa dice.** «$A$, a meno che $B$» vuol dire «se non $B$, allora $A$»: chi ${amount(m, m.bound)} di sicuro ${yes}. Di chi ${amount(m, OPPOSITE[m.bound])} non dice niente.`;
  }
}

function tolPlan(m: TolModel): TolPlan {
  const { ask, bound, k } = m;
  if (ask.kind === "same") {
    const rule = ruleClaim(m);
    const [ante, cons] = actionFirst(m.form) ? [action(true), amountIs(bound)] : [amountIs(bound), action(true)];
    const right = m.form === "iff" ? rule : ask.contrapositive ? (actionFirst(m.form) ? implication(amountIs(OPPOSITE[bound]), action(false)) : implication(action(false), amountIs(OPPOSITE[bound]))) : implication(ante, cons);
    const option = (claim: Claim): TolOption => ({ text: claimText(m, claim), key: meaningOf(claim) });
    return {
      prompt: `Un regolamento dice: «${ruleText(m)}» Quale di queste frasi dice la stessa cosa?`,
      correct: option(right),
      slips: wrongClaims(m).map(({ error, claim }) => ({ ...option(claim), error })),
      steps: [
        meaningStep(m),
        m.form === "iff"
          ? `**Passo 2. In altre parole.** Servono tutti e due i versi: «${claimText(m, rule)}» Una frase che comincia con «chi» e basta ne dice uno solo.`
          : `**Passo 2. La contronominale.** «${claimText(m, rule).replace(/\.$/, "")}» si può dire anche al contrario, negando e scambiando le due parti: «${claimText(m, actionFirst(m.form) ? implication(amountIs(OPPOSITE[bound]), action(false)) : implication(action(false), amountIs(OPPOSITE[bound])))}» Tra le opzioni c'è una di queste due frasi.`,
        `**Attenzione alla soglia.** La negazione di «${bound} $${k}$» è «${OPPOSITE[bound]} $${k}$»: chi ha proprio $${k}$ sta da una parte sola.`,
      ],
      hints: ["La frase dice che cosa succede a tutti, o solo a una parte delle persone?", "Scrivila come «chi… di sicuro…» (in uno o in tutti e due i versi), poi cerca la stessa frase o la sua contronominale."],
    };
  }
  const { name, happens } = ask;
  const known = deduction(m, happens);
  const { act, any } = ruleOf(m);
  const anything: TolOption = { text: any, key: "qualunque" };
  const option = (b: Bound): TolOption => ({ text: amount(m, b), key: b });
  // Chi legge il regolamento al contrario deduce il numero proprio quando non si può.
  const tempting = OPPOSITE[bound];
  const implied = actionFirst(m.form) ? tempting : bound;
  // «Di sicuro meno di 20» rende sicuro anche «al più 20»: in quel caso l'opzione sulla soglia è «esattamente 20».
  // Quando non si deduce niente la si mette ogni tanto lo stesso, perché non dica da sola di che caso si tratta.
  const exactly: TolSlip = { text: amount(m, "esattamente"), key: "esattamente", error: INEQUALITY };
  const strict = known === "più di" || known === "meno di";
  const slips: readonly TolSlip[] = known
    ? [
        { ...anything, error: LABELS },
        strict ? exactly : { ...option(EDGE[known]), error: INEQUALITY },
        { ...option(OPPOSITE[known]), error: "LOG.RISPOSTA_IMPLAUSIBILE" },
        { ...option(EDGE[OPPOSITE[known]]), error: "LOG.RISPOSTA_IMPLAUSIBILE" },
      ]
    : [
        { ...option(implied), error: CONVERSE },
        { ...option(EDGE[implied]), error: CONVERSE },
        { ...option(OPPOSITE[implied]), error: LABELS },
        ask.exact ? exactly : { ...option(EDGE[OPPOSITE[implied]]), error: LABELS },
      ];
  const edgeNote = !known ? "" : strict ? `Proprio $${k}$ non può essere: «${known} $${k}$» lo esclude.` : `Il numero può essere proprio $${k}$, quindi «${EDGE[known]} $${k}$» non è sicuro.`;
  return {
    prompt: `Un regolamento dice: «${ruleText(m)}» ${name} ${act[happens ? 0 : 1]}. Allora di sicuro ${name}:`,
    correct: known ? option(known) : anything,
    slips,
    steps: [
      meaningStep(m),
      known
        ? ask.happens
          ? `**Passo 2. ${name}.** ${name} ${act[0]}, quindi la condizione necessaria c'è: ${amount(m, known)}. ${edgeNote}`
          : `**Passo 2. ${name}.** Chi ${amount(m, bound)} di sicuro ${act[0]}. ${name} invece ${act[1]}, quindi non è tra loro: ${amount(m, known)}. ${edgeNote}`
        : actionFirst(m.form)
          ? `**Passo 2. ${name}.** ${name} ${act[1]}. Potrebbe mancargli la condizione necessaria, ma potrebbe anche averla: necessaria non vuol dire sufficiente, e può mancare altro. Quindi del numero non si sa niente.`
          : `**Passo 2. ${name}.** ${name} ${act[0]}. Può essere perché ${amount(m, bound)}, ma anche per un altro motivo: il regolamento non dice che cosa succede a chi ${amount(m, OPPOSITE[bound])}. Quindi del numero non si sa niente.`,
    ],
    hints: ["Il regolamento dice che cosa succede a chi rispetta la condizione, o che cosa ha di sicuro chi ci riesce?", `Prova con due persone diverse, una con più di $${k}$ e una con meno: il caso di ${name} è possibile per tutte e due?`],
  };
}

/** Si provano tutti i casi vicini alla soglia. */
function checkTol(m: TolModel, exercise: Exercise): boolean {
  const plan = tolPlan(m);
  const { ask } = m;
  const allowed = CASES.filter((x) => claimAllows(ruleClaim(m), x));
  if (ask.kind === "same") {
    const claims = [ruleClaim(m), implication(action(true), amountIs(m.bound)), implication(amountIs(m.bound), action(true)), implication(amountIs(OPPOSITE[m.bound]), action(false)), implication(action(false), amountIs(OPPOSITE[m.bound])), ...wrongClaims(m).map((w) => w.claim)];
    return onlyCorrectHolds(exercise, plan, (option) => {
      const claim = claims.find((c) => claimText(m, c) === option);
      return claim !== undefined && CASES.every((x) => claimAllows(claim, x) === allowed.includes(x));
    });
  }
  // I numeri possibili per questa persona: l'affermazione è sicura se vale per tutti.
  const possible = [...new Set(allowed.filter((x) => x.yes === ask.happens).map((x) => x.d))];
  return onlyCorrectHolds(exercise, plan, (option) => {
    const bound = (["almeno", "più di", "al più", "meno di", "esattamente"] as const).find((b) => amount(m, b) === option);
    return bound ? possible.every((d) => within(bound, d)) : option === ruleOf(m).any && possible.length === 5;
  });
}

export default defineGenerator({
  code: "V1.M01.A09.g1",
  skill: "V1.M01.A09",
  lesson: "V1.M01.L08",
  title: "La logica nel linguaggio comune",
  levels: [1, 2, 3, 4],
  errors: [LABELS, CONVERSE, EXCLUSIVE, INEQUALITY, "LOG.RISPOSTA_IMPLAUSIBILE"],
  limits: { maxInteger: 100, maxDenominator: 1 },
  generate({ level, rng }) {
    return level === 4 ? planDraft(tolPlan(buildLevel4(rng))) : draftOf(buildModel(level, rng));
  },
  verify(exercise: Exercise) {
    const rng = Rng.forExercise(exercise.generator, exercise.level, exercise.seed);
    return exercise.level === 4 ? checkTol(buildLevel4(rng), exercise) : verifyModel(buildModel(exercise.level, rng), exercise);
  },
});
