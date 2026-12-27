// V1.M01.A07.g1 — Negare proposizioni con quantificatori e connettivi.
//
// Scelta multipla: «qual è la negazione di …?». La proposizione è un quantificatore (∀ o ∃) davanti a
// un predicato su un numero: una disuguaglianza, «x è pari», «x è multiplo di k», oppure due di questi
// legati da ∧, ∨, ⇒. All'indietro: si sceglie la proposizione, la negazione giusta si costruisce con le
// regole (∀ ↔ ∃, De Morgan, ¬(A ⇒ B) ≡ A ∧ ¬B, > negato in ≤), e ogni opzione sbagliata è la stessa
// costruzione con un errore tipico:
// - LOG.NEGAZIONE_PER_OGNI: «per ogni» lasciato com'è, o predicato non negato;
// - LOG.NEGAZIONE_ESISTE: lo stesso con «esiste»;
// - LOG.DE_MORGAN: negando, «e» resta «e» (o «o» resta «o»);
// - LOG.NEGAZIONE_DISUGUAGLIANZA: x > a negato in x < a.
//
// Livello 1: un quantificatore e una disuguaglianza (∀x ∈ ℕ, x > 3).
// Livello 2: un quantificatore e due predicati legati da ∧ o ∨.
// Livello 3: un quantificatore universale e un'implicazione (∀x ∈ ℝ, x > 2 ⇒ x² > 4), oppure ∃ e una
//   disgiunzione con i quadrati.
// Livello 4 «TOL»: frasi in italiano, come al TOL. Due quantificatori («in ogni classe almeno uno studente…»),
//   due cose legate da «e», «o», «né… né», un «se… allora» detto con «tutti i giorni in cui», un numero
//   («almeno 3», «più di 3»). In più, LOG.INVERSA (negata l'ipotesi al posto della tesi, o le due scambiate).
//   Le sei frasi di ogni contesto sono scritte per esteso: la grammatica italiana non si compone a pezzi.
//
// Verifica: controlla che la negazione giusta abbia, sui numeri del dominio (interi tra −60 e 60,
// reali a quarti), sempre il valore opposto della proposizione, provando il quantificatore e il
// predicato per esteso; e che il quantificatore sia cambiato e ogni pezzo sia negato davvero
// (proposizione composta con la stessa tavola di verità della negazione). Al livello 4 ogni frase si valuta in
// tutti i mondi piccoli possibili (due gruppi di due membri, tre individui…): la giusta è vera dove il testo è
// falso, e le altre no.

import { defineGenerator, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type Level } from "../../../esercizi";
import type { ErrorCode } from "../../../errori";
import { Rng } from "../../../motore/random/rng";
import { basicLevel } from "../../comuni/levels";
import { and as andF, atom as atomF, equivalent, implies as impliesF, not as notF, or as orF, type Formula } from "../../comuni/propositions";
import { both, type TolOption } from "../../comuni/tol";
import { drawPlanned, onlyCorrectHolds, planDraft, type TolPlan } from "../../comuni/tol-plan";

type Rng_ = GeneratorContext["rng"];

const UNIVERSAL = "LOG.NEGAZIONE_PER_OGNI";
const EXISTENTIAL = "LOG.NEGAZIONE_ESISTE";
const DE_MORGAN = "LOG.DE_MORGAN";
const INEQUALITY = "LOG.NEGAZIONE_DISUGUAGLIANZA";
const INVERSE = "LOG.INVERSA";

type Domain = "N" | "Z" | "R";
type Op = ">" | "\\ge" | "<" | "\\le";

/** Un predicato su x. `negated` vale solo per i multipli («non è multiplo di»). */
type Atom =
  | { readonly kind: "cmp"; readonly square: boolean; readonly op: Op; readonly a: number }
  | { readonly kind: "parity"; readonly even: boolean }
  | { readonly kind: "mult"; readonly k: number; readonly negated: boolean };

type Body =
  | { readonly kind: "atom"; readonly a: Atom }
  | { readonly kind: "and" | "or" | "implies"; readonly a: Atom; readonly b: Atom };

interface Statement {
  readonly quantifier: "all" | "exists";
  readonly domain: Domain;
  readonly body: Body;
}

type Model = Statement;

// ───────────────────────────── predicati ─────────────────────────────

const NEGATED_OP: Record<Op, Op> = { ">": "\\le", "\\ge": "<", "<": "\\ge", "\\le": ">" };
/** La negazione sbagliata: il verso girato, l'uguale lasciato com'era. */
const WRONG_OP: Record<Op, Op> = { ">": "<", "\\ge": "\\le", "<": ">", "\\le": "\\ge" };

function negate(atom: Atom): Atom {
  switch (atom.kind) {
    case "cmp":
      return { ...atom, op: NEGATED_OP[atom.op] };
    case "parity":
      return { kind: "parity", even: !atom.even };
    case "mult":
      return { ...atom, negated: !atom.negated };
  }
}

/** La negazione con l'errore sulla disuguaglianza; null se il predicato non è una disuguaglianza. */
const wrongNegate = (atom: Atom): Atom | null => (atom.kind === "cmp" ? { ...atom, op: WRONG_OP[atom.op] } : null);

function atomLatex(atom: Atom): string {
  switch (atom.kind) {
    case "cmp":
      return `${atom.square ? "x^2" : "x"} ${atom.op} ${atom.a}`;
    case "parity":
      return `x \\text{ è ${atom.even ? "pari" : "dispari"}}`;
    case "mult":
      return `x \\text{ ${atom.negated ? "non è" : "è"} multiplo di } ${atom.k}`;
  }
}

function compare(v: number, op: Op, a: number): boolean {
  switch (op) {
    case ">":
      return v > a;
    case "\\ge":
      return v >= a;
    case "<":
      return v < a;
    case "\\le":
      return v <= a;
  }
}

function atomHolds(atom: Atom, x: number): boolean {
  switch (atom.kind) {
    case "cmp":
      return compare(atom.square ? x * x : x, atom.op, atom.a);
    case "parity":
      return Math.abs(x % 2) === (atom.even ? 0 : 1);
    case "mult":
      return (x % atom.k === 0) !== atom.negated;
  }
}

const DOMAIN_LATEX: Record<Domain, string> = { N: "\\mathbb{N}", Z: "\\mathbb{Z}", R: "\\mathbb{R}" };
const CONNECTIVE: Record<"and" | "or" | "implies", string> = { and: "\\wedge", or: "\\vee", implies: "\\Rightarrow" };

function bodyLatex(body: Body): string {
  return body.kind === "atom" ? atomLatex(body.a) : `(${atomLatex(body.a)} ${CONNECTIVE[body.kind]} ${atomLatex(body.b)})`;
}

function statementLatex(statement: Statement): string {
  const domain = DOMAIN_LATEX[statement.domain];
  return statement.quantifier === "all" ? `\\forall x \\in ${domain},\\ ${bodyLatex(statement.body)}` : `\\exists x \\in ${domain} : ${bodyLatex(statement.body)}`;
}

// ───────────────────────────── negazioni ─────────────────────────────

const flip = (quantifier: "all" | "exists"): "all" | "exists" => (quantifier === "all" ? "exists" : "all");

/** La negazione del predicato, giusta. */
function negateBody(body: Body): Body {
  switch (body.kind) {
    case "atom":
      return { kind: "atom", a: negate(body.a) };
    case "and":
      return { kind: "or", a: negate(body.a), b: negate(body.b) };
    case "or":
      return { kind: "and", a: negate(body.a), b: negate(body.b) };
    case "implies":
      return { kind: "and", a: body.a, b: negate(body.b) };
  }
}

/** La negazione giusta della proposizione. */
const negation = (s: Statement): Statement => ({ ...s, quantifier: flip(s.quantifier), body: negateBody(s.body) });

/** Le opzioni sbagliate, nell'ordine di importanza. */
function wrongStatements(s: Statement): { error: ErrorCode; statement: Statement }[] {
  const right = negation(s);
  const quantifierError = s.quantifier === "all" ? UNIVERSAL : EXISTENTIAL;
  const result: { error: ErrorCode; statement: Statement }[] = [];
  // Quantificatore lasciato com'era.
  result.push({ error: quantifierError, statement: { ...right, quantifier: s.quantifier } });
  const body = s.body;
  switch (body.kind) {
    case "atom": {
      // Predicato non negato.
      result.push({ error: quantifierError, statement: { ...s, quantifier: flip(s.quantifier) } });
      const wrong = wrongNegate(body.a);
      if (wrong) result.push({ error: INEQUALITY, statement: { ...right, body: { kind: "atom", a: wrong } } });
      break;
    }
    case "and":
    case "or": {
      // Connettivo non cambiato.
      result.push({ error: DE_MORGAN, statement: { ...right, body: { kind: body.kind, a: negate(body.a), b: negate(body.b) } } });
      const negatedBody = right.body;
      if (negatedBody.kind !== "atom") {
        const wrongA = wrongNegate(body.a);
        const wrongB = wrongNegate(body.b);
        if (wrongB) result.push({ error: INEQUALITY, statement: { ...right, body: { ...negatedBody, b: wrongB } } });
        else if (wrongA) result.push({ error: INEQUALITY, statement: { ...right, body: { ...negatedBody, a: wrongA } } });
      }
      // Tutti e due gli errori: quantificatore e connettivo.
      result.push({ error: quantifierError, statement: { ...s, body: { kind: body.kind, a: negate(body.a), b: negate(body.b) } } });
      break;
    }
    case "implies": {
      const wrongB = wrongNegate(body.b);
      if (wrongB) result.push({ error: INEQUALITY, statement: { ...right, body: { kind: "and", a: body.a, b: wrongB } } });
      // Quantificatore lasciato e implicazione lasciata: ∀x, A ⇒ ¬B.
      result.push({ error: quantifierError, statement: { ...s, body: { kind: "implies", a: body.a, b: negate(body.b) } } });
      break;
    }
  }
  return result;
}

// ───────────────────────────── costruzione ─────────────────────────────

const OPS: readonly Op[] = [">", "\\ge", "<", "\\le"];

function cmp(rng: Rng_, square: boolean, domain: Domain): Atom {
  const a = square ? rng.pick([1, 4, 9, 16, 25, 36]) : domain === "N" ? rng.int(1, 20) : rng.int(-10, 20);
  return { kind: "cmp", square, op: rng.pick(OPS), a };
}

function otherAtom(rng: Rng_, domain: Domain): Atom {
  switch (rng.pick(["cmp", "parity", "mult"] as const)) {
    case "cmp":
      return cmp(rng, domain === "R" && rng.bool(0.4), domain);
    case "parity":
      return domain === "R" ? cmp(rng, true, domain) : { kind: "parity", even: rng.bool() };
    case "mult":
      return domain === "R" ? cmp(rng, false, domain) : { kind: "mult", k: rng.int(3, 9), negated: false };
  }
}

function buildModel(level: Level, rng: Rng_): Model {
  for (;;) {
    const model = draw(level, rng);
    // Due predicati diversi, e nessuno negazione dell'altro.
    const { body } = model;
    if (body.kind !== "atom" && (atomLatex(body.a) === atomLatex(body.b) || atomLatex(body.a) === atomLatex(negate(body.b)))) continue;
    // Servono tre opzioni sbagliate diverse dalla giusta e tra loro.
    if (keptWrong(model).length >= 3) return model;
  }
}

function draw(level: Level, rng: Rng_): Model {
  switch (basicLevel(level)) {
    case 1: {
      const domain = rng.pick(["N", "Z"] as const);
      return { quantifier: rng.pick(["all", "exists"] as const), domain, body: { kind: "atom", a: cmp(rng, false, domain) } };
    }
    case 2: {
      const domain = rng.pick(["Z", "Z", "R"] as const);
      return { quantifier: rng.pick(["all", "exists"] as const), domain, body: { kind: rng.pick(["and", "or"] as const), a: otherAtom(rng, domain), b: cmp(rng, false, domain) } };
    }
    case 3: {
      if (rng.bool()) {
        const domain = rng.pick(["Z", "R"] as const);
        return { quantifier: "all", domain, body: { kind: "implies", a: otherAtom(rng, domain), b: cmp(rng, domain === "R", domain) } };
      }
      return { quantifier: "exists", domain: "R", body: { kind: rng.pick(["and", "or"] as const), a: cmp(rng, true, "R"), b: cmp(rng, false, "R") } };
    }
  }
}

// ───────────────────────────── testo, passaggi, indizi ─────────────────────────────

function bodyStep(body: Body): string {
  switch (body.kind) {
    case "atom":
      return `la negazione di $${atomLatex(body.a)}$ è $${atomLatex(negate(body.a))}$`;
    case "and":
    case "or":
      return `con De Morgan si negano le due parti ($${atomLatex(negate(body.a))}$ e $${atomLatex(negate(body.b))}$) e «${body.kind === "and" ? "e" : "o"}» diventa «${body.kind === "and" ? "o" : "e"}»`;
    case "implies":
      return `la negazione di un'implicazione è «ipotesi e tesi negata»: $${atomLatex(body.a)} \\wedge ${atomLatex(negate(body.b))}$`;
  }
}

/**
 * Due proposizioni che dicono la stessa cosa sui numeri del dominio: stesso quantificatore e predicati
 * con lo stesso valore in ogni punto («x è dispari ∧ x > 16» e «x è dispari ∧ x ≥ 16» tra gli interi).
 */
function sameMeaning(a: Statement, b: Statement): boolean {
  return a.quantifier === b.quantifier && samples(a.domain).every((x) => bodyHolds(a.body, x) === bodyHolds(b.body, x));
}

/** Le opzioni sbagliate tenute: diverse, anche nel significato, dalla giusta e tra loro; al più quattro. */
function keptWrong(model: Model): { error: ErrorCode; statement: Statement }[] {
  const kept: { error: ErrorCode; statement: Statement }[] = [];
  const right = negation(model);
  for (const candidate of wrongStatements(model)) {
    if (sameMeaning(candidate.statement, right) || kept.some((other) => sameMeaning(other.statement, candidate.statement))) continue;
    if (kept.length < 4) kept.push(candidate);
  }
  return kept;
}

function draftOf(model: Model): ExerciseDraft {
  const right = negation(model);
  const wrong: ExpectedWrong<string>[] = keptWrong(model).map((candidate) => ({ error: candidate.error, value: `$${statementLatex(candidate.statement)}$` }));
  return {
    prompt: `Qual è la negazione della proposizione $${statementLatex(model)}$?`,
    answer: { kind: "choice", correct: `$${statementLatex(right)}$`, wrong },
    steps: [
      { text: `**Passo 1.** Il quantificatore: $${model.quantifier === "all" ? "\\forall" : "\\exists"}$ diventa $${model.quantifier === "all" ? "\\exists" : "\\forall"}$.` },
      { text: `**Passo 2.** Il predicato si nega: ${bodyStep(model.body)}.` },
      { text: `**Risultato:** $${statementLatex(right)}$.` },
    ],
    hints: [
      "Per negare un quantificatore si cambia il quantificatore **e** si nega quello che segue.",
      "Nega il predicato pezzo per pezzo: $>$ diventa $\\le$, «e» diventa «o» (e viceversa), la negazione di $A \\Rightarrow B$ è $A \\wedge \\neg B$.",
    ],
  };
}

// ───────────────────────────── verifica ─────────────────────────────

/** I numeri del dominio su cui si prova. */
function samples(domain: Domain): number[] {
  switch (domain) {
    case "N":
      return Array.from({ length: 61 }, (_, i) => i);
    case "Z":
      return Array.from({ length: 121 }, (_, i) => i - 60);
    case "R":
      return Array.from({ length: 481 }, (_, i) => -60 + i / 4);
  }
}

function bodyHolds(body: Body, x: number): boolean {
  const a = atomHolds(body.a, x);
  if (body.kind === "atom") return a;
  const b = atomHolds(body.b, x);
  return body.kind === "and" ? a && b : body.kind === "or" ? a || b : !a || b;
}

/** La forma logica del predicato, con lettere A e B e la negazione di ogni pezzo scritta come ¬. */
function bodyFormula(body: Body, reference: Body): Formula {
  const letter = (atom: Atom): Formula => {
    const name = atomLatex(atom);
    if (name === atomLatex(reference.a)) return atomF("A");
    if (name === atomLatex(negate(reference.a))) return notF(atomF("A"));
    if (reference.kind !== "atom" && name === atomLatex(reference.b)) return atomF("B");
    if (reference.kind !== "atom" && name === atomLatex(negate(reference.b))) return notF(atomF("B"));
    return atomF("X");
  };
  const a = letter(body.a);
  if (body.kind === "atom") return a;
  const b = letter(body.b);
  return body.kind === "and" ? andF(a, b) : body.kind === "or" ? orF(a, b) : impliesF(a, b);
}

function verifyModel(model: Model, exercise: Exercise): boolean {
  const right = negation(model);
  // 1. Sui numeri: la negazione ha sempre il valore opposto, punto per punto e con il quantificatore.
  const xs = samples(model.domain);
  const pointwise = xs.every((x) => bodyHolds(right.body, x) === !bodyHolds(model.body, x));
  const truth = (s: Statement): boolean => (s.quantifier === "all" ? xs.every((x) => bodyHolds(s.body, x)) : xs.some((x) => bodyHolds(s.body, x)));
  // 2. Nella forma: quantificatore cambiato e predicato con la tavola di verità della negazione.
  const form = right.quantifier !== model.quantifier && equivalent(bodyFormula(right.body, model.body), notF(bodyFormula(model.body, model.body)));
  return pointwise && truth(right) === !truth(model) && form && exercise.answer.kind === "choice" && exercise.answer.correct === `$${statementLatex(right)}$`;
}

// ───────────────────────────── livello 4 «TOL» ─────────────────────────────

type Quantifier = Statement["quantifier"];
type Pairing = "and" | "or" | "notBoth" | "neither";
type Rule = "PQ" | "PnotQ" | "notPnotQ" | "QP" | "someP" | "someNotP" | "someBoth";
type Bound = "almeno" | "più di" | "al più" | "meno di";

/** Una frase, con la sua struttura: il testo e il significato nascono da qui. */
type Sentence =
  /** «In ogni classe almeno uno studente gioca»: due quantificatori, predicato affermato o negato. */
  | { readonly kind: "nested"; readonly outer: Quantifier; readonly inner: Quantifier; readonly positive: boolean }
  /** «Ogni studente studia inglese e francese». */
  | { readonly kind: "pair"; readonly quantifier: Quantifier; readonly body: Pairing }
  /** «Tutti i giorni in cui piove, Luca prende l'autobus»; `someP`: un giorno con P ma senza Q; `someNotP`: senza P ma con Q. `swap` sceglie
   *  come si dice l'inversa: «quando non P, non Q» e «quando Q, P» hanno lo stesso significato, e ne esce una. */
  | { readonly kind: "rule"; readonly rule: Rule; readonly swap: boolean }
  /** «Ogni squadra ha vinto almeno 3 partite». */
  | { readonly kind: "count"; readonly quantifier: Quantifier; readonly bound: Bound; readonly k: number };

interface TolModel {
  readonly ctx: number;
  readonly sentence: Sentence;
}

/** Gruppi e membri: le sei frasi pronte, perché la grammatica cambia. */
const NESTED: readonly { readonly every: string; readonly some: string; readonly allDo: string; readonly someDo: string; readonly noneDo: string; readonly someDont: string }[] = [
  { every: "In ogni classe", some: "C'è almeno una classe in cui", allDo: "tutti gli studenti giocano a calcio", someDo: "almeno uno studente gioca a calcio", noneDo: "nessuno studente gioca a calcio", someDont: "almeno uno studente non gioca a calcio" },
  { every: "In ogni città", some: "C'è almeno una città in cui", allDo: "tutti i musei sono gratuiti", someDo: "almeno un museo è gratuito", noneDo: "nessun museo è gratuito", someDont: "almeno un museo non è gratuito" },
  { every: "In ogni ufficio", some: "C'è almeno un ufficio in cui", allDo: "tutti gli impiegati parlano tedesco", someDo: "almeno un impiegato parla tedesco", noneDo: "nessun impiegato parla tedesco", someDont: "almeno un impiegato non parla tedesco" },
  { every: "In ogni scatola", some: "C'è almeno una scatola in cui", allDo: "tutti i pezzi sono difettosi", someDo: "almeno un pezzo è difettoso", noneDo: "nessun pezzo è difettoso", someDont: "almeno un pezzo non è difettoso" },
  { every: "In ogni treno", some: "C'è almeno un treno in cui", allDo: "tutte le carrozze sono riscaldate", someDo: "almeno una carrozza è riscaldata", noneDo: "nessuna carrozza è riscaldata", someDont: "almeno una carrozza non è riscaldata" },
  { every: "In ogni condominio", some: "C'è almeno un condominio in cui", allDo: "tutte le famiglie hanno un cane", someDo: "almeno una famiglia ha un cane", noneDo: "nessuna famiglia ha un cane", someDont: "almeno una famiglia non ha un cane" },
  { every: "In ogni biblioteca", some: "C'è almeno una biblioteca in cui", allDo: "tutti i computer funzionano", someDo: "almeno un computer funziona", noneDo: "nessun computer funziona", someDont: "almeno un computer non funziona" },
  { every: "In ogni squadra", some: "C'è almeno una squadra in cui", allDo: "tutti i giocatori sono stranieri", someDo: "almeno un giocatore è straniero", noneDo: "nessun giocatore è straniero", someDont: "almeno un giocatore non è straniero" },
  { every: "In ogni settimana dell'anno", some: "C'è almeno una settimana dell'anno in cui", allDo: "tutti i giorni sono piovosi", someDo: "almeno un giorno è piovoso", noneDo: "nessun giorno è piovoso", someDont: "almeno un giorno non è piovoso" },
  { every: "In ogni capitolo del libro", some: "C'è almeno un capitolo del libro in cui", allDo: "tutti gli esercizi sono risolti", someDo: "almeno un esercizio è risolto", noneDo: "nessun esercizio è risolto", someDont: "almeno un esercizio non è risolto" },
];

const PAIRS: readonly { readonly every: string; readonly some: string; readonly no: string; readonly verb: string; readonly x: string; readonly y: string }[] = [
  { every: "Ogni studente della classe", some: "C'è almeno uno studente della classe che", no: "Nessuno studente della classe", verb: "studia", x: "inglese", y: "francese" },
  { every: "Ogni appartamento del palazzo", some: "C'è almeno un appartamento del palazzo che", no: "Nessun appartamento del palazzo", verb: "ha", x: "un balcone", y: "una cantina" },
  { every: "Ogni treno della linea", some: "C'è almeno un treno della linea che", no: "Nessun treno della linea", verb: "ferma", x: "a Lodi", y: "a Pavia" },
  { every: "Ogni auto del parcheggio", some: "C'è almeno un'auto del parcheggio che", no: "Nessuna auto del parcheggio", verb: "ha", x: "la radio", y: "il navigatore" },
  { every: "Ogni piatto del menù", some: "C'è almeno un piatto del menù che", no: "Nessun piatto del menù", verb: "contiene", x: "latte", y: "uova" },
  { every: "Ogni socio del circolo", some: "C'è almeno un socio del circolo che", no: "Nessun socio del circolo", verb: "gioca", x: "a scacchi", y: "a dama" },
  { every: "Ogni scatola del magazzino", some: "C'è almeno una scatola del magazzino che", no: "Nessuna scatola del magazzino", verb: "contiene", x: "penne", y: "matite" },
  { every: "Ogni concorrente", some: "C'è almeno un concorrente che", no: "Nessun concorrente", verb: "risponde", x: "alla prima domanda", y: "alla seconda" },
];

const RULES: readonly { readonly all: string; readonly some: string; readonly p: readonly [string, string]; readonly q: readonly [string, string] }[] = [
  { all: "Tutti i giorni in cui", some: "C'è almeno un giorno in cui", p: ["piove", "non piove"], q: ["Luca prende l'autobus", "Luca non prende l'autobus"] },
  { all: "Tutti i giorni in cui", some: "C'è almeno un giorno in cui", p: ["nevica", "non nevica"], q: ["la strada è chiusa", "la strada non è chiusa"] },
  { all: "Tutte le sere in cui", some: "C'è almeno una sera in cui", p: ["c'è una partita", "non c'è una partita"], q: ["il bar è pieno", "il bar non è pieno"] },
  { all: "Tutti i mesi in cui", some: "C'è almeno un mese in cui", p: ["le vendite crescono", "le vendite non crescono"], q: ["la ditta assume personale", "la ditta non assume personale"] },
  { all: "Tutte le volte in cui", some: "C'è almeno una volta in cui", p: ["suona l'allarme", "non suona l'allarme"], q: ["la macchina si ferma", "la macchina non si ferma"] },
  { all: "Tutti i giorni in cui", some: "C'è almeno un giorno in cui", p: ["il teatro è aperto", "il teatro non è aperto"], q: ["la piazza è affollata", "la piazza non è affollata"] },
  { all: "Tutti gli anni in cui", some: "C'è almeno un anno in cui", p: ["l'inverno è freddo", "l'inverno non è freddo"], q: ["il lago gela", "il lago non gela"] },
  { all: "Tutte le notti in cui", some: "C'è almeno una notte in cui", p: ["il cielo è sereno", "il cielo non è sereno"], q: ["l'osservatorio lavora", "l'osservatorio non lavora"] },
];

const COUNTS: readonly { readonly every: string; readonly some: string; readonly verb: string; readonly things: string; readonly ks: readonly number[] }[] = [
  { every: "Ogni squadra", some: "C'è almeno una squadra che", verb: "ha vinto", things: "partite", ks: [2, 3, 4, 5, 6] },
  { every: "Ogni studente", some: "C'è almeno uno studente che", verb: "ha fatto", things: "assenze", ks: [2, 3, 4, 5, 6, 8] },
  { every: "Ogni appartamento", some: "C'è almeno un appartamento che", verb: "ha", things: "stanze", ks: [2, 3, 4, 5] },
  { every: "Ogni libro dello scaffale", some: "C'è almeno un libro dello scaffale che", verb: "ha", things: "pagine", ks: [100, 150, 200, 250, 300] },
  { every: "Ogni film della rassegna", some: "C'è almeno un film della rassegna che", verb: "dura", things: "minuti", ks: [60, 80, 90, 100, 120] },
  { every: "Ogni famiglia", some: "C'è almeno una famiglia che", verb: "ha", things: "figli", ks: [2, 3, 4] },
];

function sentenceText({ ctx, sentence: s }: TolModel): string {
  switch (s.kind) {
    case "nested": {
      const c = NESTED[ctx] as (typeof NESTED)[number];
      const member = s.inner === "all" ? (s.positive ? c.allDo : c.noneDo) : s.positive ? c.someDo : c.someDont;
      return `${s.outer === "all" ? c.every : c.some} ${member}`;
    }
    case "pair": {
      const { every, some, no, verb, x, y } = PAIRS[ctx] as (typeof PAIRS)[number];
      switch (s.body) {
        case "and":
          return `${s.quantifier === "all" ? every : some} ${verb} ${x} e ${y}`;
        case "or":
          return `${s.quantifier === "all" ? every : some} ${verb} ${x} o ${y}`;
        // «Ogni… non A o non B» si dice «nessuno… sia A sia B»; «ogni… né A né B» si dice «nessuno… A o B».
        case "notBoth":
          return s.quantifier === "all" ? `${no} ${verb} sia ${x} sia ${y}` : `${some} non ${verb} ${x} o non ${verb} ${y}`;
        case "neither":
          return s.quantifier === "all" ? `${no} ${verb} ${x} o ${y}` : `${some} non ${verb} né ${x} né ${y}`;
      }
      break;
    }
    case "rule": {
      const { all, some, p, q } = RULES[ctx] as (typeof RULES)[number];
      const texts: Record<Rule, string> = {
        PQ: `${all} ${p[0]}, ${q[0]}`,
        PnotQ: `${all} ${p[0]}, ${q[1]}`,
        notPnotQ: `${all} ${p[1]}, ${q[1]}`,
        QP: `${all} ${q[0]}, ${p[0]}`,
        someP: `${some} ${p[0]} e ${q[1]}`,
        someNotP: `${some} ${p[1]} e ${q[0]}`,
        someBoth: `${some} ${p[0]} e ${q[0]}`,
      };
      return texts[s.rule];
    }
    case "count": {
      const { every, some, verb, things } = COUNTS[ctx] as (typeof COUNTS)[number];
      return `${s.quantifier === "all" ? every : some} ${verb} ${s.bound} $${s.k}$ ${things}`;
    }
  }
}

const NEGATED_BOUND: Record<Bound, Bound> = { almeno: "meno di", "più di": "al più", "al più": "più di", "meno di": "almeno" };
/** Il verso girato e l'uguale lasciato com'era: «almeno 3» negato in «al più 3». */
const WRONG_BOUND: Record<Bound, Bound> = { almeno: "al più", "più di": "meno di", "al più": "almeno", "meno di": "più di" };
const NEGATED_PAIRING: Record<Pairing, Pairing> = { and: "notBoth", or: "neither", notBoth: "and", neither: "or" };
/** Lo stesso connettivo con le due parti negate: «A e B» in «né A né B». */
const KEPT_CONNECTIVE: Record<Pairing, Pairing> = { and: "neither", or: "notBoth", notBoth: "or", neither: "and" };
/** L'altro connettivo con le due parti come sono: «A e B» in «A o B». */
const SWAPPED_CONNECTIVE: Record<Pairing, Pairing> = { and: "or", or: "and", notBoth: "neither", neither: "notBoth" };

function negateSentence(s: Sentence): Sentence {
  switch (s.kind) {
    case "nested":
      return { ...s, outer: flip(s.outer), inner: flip(s.inner), positive: !s.positive };
    case "pair":
      return { ...s, quantifier: flip(s.quantifier), body: NEGATED_PAIRING[s.body] };
    case "rule":
      return { ...s, rule: s.rule === "PQ" ? "someP" : "PQ" };
    case "count":
      return { ...s, quantifier: flip(s.quantifier), bound: NEGATED_BOUND[s.bound] };
  }
}

const quantifierError = (q: Quantifier): ErrorCode => (q === "all" ? UNIVERSAL : EXISTENTIAL);

/** Una negazione sbagliata, con uno o due errori. */
interface WrongSentence {
  readonly error: ErrorCode;
  readonly also?: ErrorCode;
  readonly sentence: Sentence;
}

/** Le negazioni sbagliate, nell'ordine di importanza; in fondo quelle con due errori insieme. */
function wrongSentences(s: Sentence): WrongSentence[] {
  switch (s.kind) {
    case "nested": {
      const positive = !s.positive;
      return [
        // Cambiato solo il quantificatore di dentro, solo quello di fuori, nessuno dei due; predicato non negato.
        { error: quantifierError(s.outer), sentence: { ...s, inner: flip(s.inner), positive } },
        { error: quantifierError(s.inner), sentence: { ...s, outer: flip(s.outer), positive } },
        { error: quantifierError(s.outer), sentence: { ...s, positive } },
        { error: quantifierError(s.inner), sentence: { ...s, outer: flip(s.outer), inner: flip(s.inner) } },
        { ...both(quantifierError(s.outer), quantifierError(s.inner)), sentence: { ...s, inner: flip(s.inner) } },
        { error: quantifierError(s.inner), sentence: { ...s, outer: flip(s.outer) } },
      ];
    }
    case "pair": {
      const right = negateSentence(s) as Extract<Sentence, { kind: "pair" }>;
      const kept = KEPT_CONNECTIVE[s.body];
      return [
        { error: DE_MORGAN, sentence: { ...right, body: kept } },
        { error: quantifierError(s.quantifier), sentence: { ...right, quantifier: s.quantifier } },
        { error: quantifierError(s.quantifier), sentence: { ...s, body: kept } },
        // Il connettivo cambiato, le due parti non negate.
        { error: DE_MORGAN, sentence: { ...right, body: SWAPPED_CONNECTIVE[s.body] } },
        { ...both(quantifierError(s.quantifier), DE_MORGAN), sentence: { ...s, body: SWAPPED_CONNECTIVE[s.body] } },
        { ...both(DE_MORGAN, quantifierError(s.quantifier)), sentence: { ...right, body: s.body } },
      ];
    }
    case "rule": {
      const inverse = { error: INVERSE, sentence: { ...s, rule: s.swap ? "QP" : "notPnotQ" } } as const;
      if (s.rule === "someP") {
        return [
          { error: EXISTENTIAL, sentence: { ...s, rule: "someBoth" } },
          { error: EXISTENTIAL, sentence: { ...s, rule: "PnotQ" } },
          inverse,
          { error: INVERSE, sentence: { ...s, rule: "someNotP" } },
          { error: INVERSE, sentence: { ...s, rule: s.swap ? "notPnotQ" : "QP" } },
        ];
      }
      return [
        { error: UNIVERSAL, sentence: { ...s, rule: "PnotQ" } },
        inverse,
        { error: INVERSE, sentence: { ...s, rule: "someNotP" } },
        // «Tutti» cambiato in «almeno uno», la tesi lasciata com'è.
        { error: UNIVERSAL, sentence: { ...s, rule: "someBoth" } },
        { error: INVERSE, sentence: { ...s, rule: s.swap ? "notPnotQ" : "QP" } },
      ];
    }
    case "count": {
      const other = flip(s.quantifier);
      return [
        { error: INEQUALITY, sentence: { ...s, quantifier: other, bound: WRONG_BOUND[s.bound] } },
        { error: quantifierError(s.quantifier), sentence: { ...s, bound: NEGATED_BOUND[s.bound] } },
        { error: quantifierError(s.quantifier), sentence: { ...s, quantifier: other } },
        { error: quantifierError(s.quantifier), sentence: { ...s, bound: WRONG_BOUND[s.bound] } },
        // «Meno di» al posto di «al più» (e viceversa), con o senza il quantificatore cambiato.
        { error: INEQUALITY, sentence: { ...s, quantifier: other, bound: WRONG_BOUND[NEGATED_BOUND[s.bound]] } },
        { ...both(quantifierError(s.quantifier), INEQUALITY), sentence: { ...s, bound: WRONG_BOUND[NEGATED_BOUND[s.bound]] } },
      ];
    }
  }
}

// Il significato: una frase è vera o falsa in ogni «mondo» piccolo possibile. Due frasi dicono la stessa cosa se
// sono vere negli stessi mondi; una nega l'altra se è vera proprio dove l'altra è falsa.

const quantify = <T>(quantifier: Quantifier, items: readonly T[], test: (item: T) => boolean): boolean => (quantifier === "all" ? items.every(test) : items.some(test));
/** Tutte le liste di `length` numeri da 0 a base − 1. */
const lists = (base: number, length: number): number[][] => Array.from({ length: base ** length }, (_, code) => Array.from({ length }, (_, i) => Math.floor(code / base ** i) % base));

function truths(s: Sentence): boolean[] {
  switch (s.kind) {
    case "nested":
      // Due gruppi di due membri: 1 se il membro ha la proprietà.
      return lists(2, 4).map(([a = 0, b = 0, c = 0, d = 0]) => quantify(s.outer, [[a, b], [c, d]], (group) => quantify(s.inner, group, (x) => (x === 1) === s.positive)));
    case "pair":
      // Tre individui: 0 niente, 1 solo A, 2 solo B, 3 tutte e due.
      return lists(4, 3).map((people) =>
        quantify(s.quantifier, people, (x) => (s.body === "and" ? x === 3 : s.body === "or" ? x !== 0 : s.body === "notBoth" ? x !== 3 : x === 0)),
      );
    case "rule":
      return lists(4, 3).map((days) => {
        const [p, q] = [(x: number): boolean => x % 2 === 1, (x: number): boolean => x >= 2];
        const values: Record<Rule, boolean> = {
          PQ: days.every((x) => !p(x) || q(x)),
          PnotQ: days.every((x) => !p(x) || !q(x)),
          notPnotQ: days.every((x) => p(x) || !q(x)),
          QP: days.every((x) => !q(x) || p(x)),
          someP: days.some((x) => p(x) && !q(x)),
          someNotP: days.some((x) => !p(x) && q(x)),
          someBoth: days.some((x) => p(x) && q(x)),
        };
        return values[s.rule];
      });
    case "count":
      // Due individui, con un numero da k − 2 a k + 2.
      return lists(5, 2).map((numbers) =>
        quantify(s.quantifier, numbers, (i) => {
          const v = i - 2;
          return s.bound === "almeno" ? v >= 0 : s.bound === "più di" ? v > 0 : s.bound === "al più" ? v <= 0 : v < 0;
        }),
      );
  }
}

function drawTol(kind: Sentence["kind"], rng: Rng_): TolModel {
  const quantifier = rng.pick(["all", "exists"] as const);
  switch (kind) {
    case "nested": {
      const inner = rng.bool(0.85) ? flip(quantifier) : quantifier;
      return { ctx: rng.int(0, NESTED.length - 1), sentence: { kind, outer: quantifier, inner, positive: rng.bool(0.75) } };
    }
    case "pair":
      return { ctx: rng.int(0, PAIRS.length - 1), sentence: { kind, quantifier, body: rng.pick(["and", "and", "or", "or", "neither", "notBoth"] as const) } };
    case "rule":
      return { ctx: rng.int(0, RULES.length - 1), sentence: { kind, rule: rng.pick(["PQ", "PQ", "someP"] as const), swap: rng.bool() } };
    case "count": {
      const ctx = rng.int(0, COUNTS.length - 1);
      return { ctx, sentence: { kind, quantifier, bound: rng.pick(["almeno", "più di", "al più", "meno di"] as const), k: rng.pick((COUNTS[ctx] as (typeof COUNTS)[number]).ks) } };
    }
  }
}

function buildLevel4(rng: Rng_): TolModel {
  const kind = rng.pick(["nested", "nested", "nested", "pair", "pair", "pair", "rule", "count", "count"] as const);
  return drawPlanned(() => drawTol(kind, rng), tolPlan);
}

function tolPlan(m: TolModel): TolPlan {
  const { sentence: s } = m;
  const right = negateSentence(s);
  // La chiave è il significato: due opzioni non dicono mai la stessa cosa.
  const option = (sentence: Sentence): TolOption => ({ text: `${sentenceText({ ...m, sentence })}.`, key: truths(sentence).map(Number).join("") });
  const change = (q: Quantifier): string => (q === "all" ? "«ogni» diventa «c'è almeno un»" : "«c'è almeno un» diventa «ogni»");
  const steps = ((): string[] => {
    switch (s.kind) {
      case "nested":
        return [
          `**Passo 1. Fuori.** La frase comincia con ${s.outer === "all" ? "«in ogni»: per smentirla basta un caso" : "«c'è almeno un»: per smentirla bisogna guardare tutti i casi"}. Nella negazione ${change(s.outer)}.`,
          `**Passo 2. Dentro.** Quello che segue si nega a sua volta: ${s.inner === "all" ? (s.positive ? "«tutti» diventa «almeno uno non»" : "«nessuno» diventa «almeno uno»") : s.positive ? "«almeno uno» diventa «nessuno»" : "«almeno uno non» diventa «tutti»"}.`,
        ];
      case "pair": {
        const rule: Record<Pairing, string> = {
          and: "la negazione di «$A$ e $B$» è «non $A$ **o** non $B$»: basta che ne manchi una",
          or: "la negazione di «$A$ o $B$» è «non $A$ **e** non $B$», cioè «né $A$ né $B$»",
          notBoth: "la negazione di «non tutte e due» è «tutte e due»",
          neither: "la negazione di «né $A$ né $B$» è «almeno una delle due»: $A$ o $B$",
        };
        return [
          `**Passo 1. Il quantificatore.** ${s.quantifier === "all" ? (s.body === "and" || s.body === "or" ? "«Ogni» diventa «c'è almeno un»" : "«Nessuno» vuol dire «ogni… non», e diventa «c'è almeno un»") : "«C'è almeno un» diventa «ogni»"}.`,
          `**Passo 2. Il resto.** Con De Morgan, ${rule[s.body]}.`,
          // In italiano «ogni… non» si dice «nessuno…», e la negazione sta tutta in quella parola.
          ...(s.quantifier === "all" || s.body === "notBoth" || s.body === "neither"
            ? []
            : [`**Passo 3. In italiano.** «Ogni… ${s.body === "and" ? "non $A$ o non $B$» si dice «nessuno… sia $A$ sia $B$" : "né $A$ né $B$» si dice «nessuno… $A$ o $B$"}». La negazione è già nella parola: con «nessuno» il resto **non** si nega più.`]),
        ];
      }
      case "rule":
        if (s.rule === "someP") {
          return [
            "**Passo 1. Che cosa la smentisce.** La frase dice che c'è un caso con la prima cosa vera e la seconda falsa. È falsa se casi così non ce ne sono.",
            "**Passo 2. La negazione.** Quindi, **ogni volta** che la prima cosa è vera lo è anche la seconda. Dei casi in cui la prima è falsa non si dice niente.",
          ];
        }
        return [
          "**Passo 1. Che cosa la smentisce.** La frase è un «se… allora» che vale sempre. La smentisce un solo caso in cui l'ipotesi è vera e la tesi è falsa.",
          "**Passo 2. La negazione.** Quindi «c'è almeno un caso» con l'ipotesi **vera** e la tesi **negata**. I casi in cui l'ipotesi è falsa non dicono niente contro la frase.",
        ];
      case "count":
        return [
          `**Passo 1. Il quantificatore.** ${s.quantifier === "all" ? "«Ogni» diventa «c'è almeno un»" : "«C'è almeno un» diventa «ogni»"}.`,
          `**Passo 2. Il numero.** La negazione di «${s.bound} $${s.k}$» è «${NEGATED_BOUND[s.bound]} $${s.k}$»: il numero $${s.k}$ stesso ${s.bound === "almeno" || s.bound === "al più" ? "stava nella frase, quindi non sta nella negazione" : "non stava nella frase, quindi sta nella negazione"}.`,
        ];
    }
  })();
  return {
    prompt: `La negazione della frase «${sentenceText(m)}» è:`,
    correct: option(right),
    slips: wrongSentences(s).map(({ sentence, ...codes }) => ({ ...option(sentence), ...codes })),
    steps: [...steps, `**Risultato.** «${sentenceText({ ...m, sentence: right })}».`],
    hints: ["Quando sarebbe falsa la frase? Cerca il caso più semplice che la smentisce.", "Cambia ogni quantificatore («ogni», «almeno uno»), poi nega quello che resta."],
  };
}

/** L'opzione giusta è vera in tutti e soli i mondi in cui la frase è falsa; le altre no. */
function checkTol(m: TolModel, exercise: Exercise): boolean {
  const { sentence: s } = m;
  const statement = truths(s);
  const choices = [negateSentence(s), ...wrongSentences(s).map((w) => w.sentence)];
  return onlyCorrectHolds(exercise, tolPlan(m), (option) => {
    const sentence = choices.find((choice) => `${sentenceText({ ...m, sentence: choice })}.` === option);
    return sentence !== undefined && truths(sentence).every((value, i) => value !== statement[i]);
  });
}

export default defineGenerator({
  code: "V1.M01.A07.g1",
  skill: "V1.M01.A07",
  lesson: "V1.M01.L06",
  title: "Negare quantificatori e connettivi",
  levels: [1, 2, 3, 4],
  errors: [UNIVERSAL, EXISTENTIAL, DE_MORGAN, INEQUALITY, INVERSE],
  limits: { maxInteger: 100, maxDenominator: 1 },
  generate({ level, rng }) {
    return level === 4 ? planDraft(tolPlan(buildLevel4(rng))) : draftOf(buildModel(level, rng));
  },
  verify(exercise: Exercise) {
    const rng = Rng.forExercise(exercise.generator, exercise.level, exercise.seed);
    return exercise.level === 4 ? checkTol(buildLevel4(rng), exercise) : verifyModel(buildModel(exercise.level, rng), exercise);
  },
});
