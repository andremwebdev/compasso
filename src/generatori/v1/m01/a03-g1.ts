// V1.M01.A03.g1 — Contare con i diagrammi di Venn: problemi con due o tre insiemi.
//
// Risposta: un numero intero. All'indietro: si sceglie prima quanti elementi stanno in ogni zona del
// diagramma (solo A, A e B, fuori…), poi si scrivono i dati che il testo dà (|A|, |A ∩ B|, il totale)
// sommando le zone, e la domanda chiede un'altra zona o una somma di zone.
//
// Errori tipici, fatti davvero sui dati del testo:
// - LOG.INCLUSIONE_ESCLUSIONE: elementi comuni contati due volte (|A| + |B|), non tolti («solo A» = |A|),
//   tolti una volta di troppo (con tre insiemi il centro tolto da tutte le coppie e mai rimesso, o
//   rimesso dove non serve);
// - LOG.O_ESCLUSIVO: «almeno uno» letto come «uno solo», cioè senza chi sta in più insiemi.
// Le risposte sbagliate che coincidono con la giusta, tra loro, o sono negative si scartano; si estraggono
// di nuovo le zone finché ne restano abbastanza (tre dal livello 2).
//
// Livello 1: due insiemi; almeno uno dei due, solo uno dei due insiemi, nessuno dei due (con il totale).
// Livello 2: tre insiemi; solo il primo, almeno uno dei tre.
// Livello 3: tre insiemi con il totale; nessuno dei tre, esattamente due dei tre.
// Livello 4 «TOL» (scelta multipla, risposta `choice`): tre insiemi in percentuale, senza dire quante sono le
//   persone (esempio T3 di docs/COMPOSTI.md); nessuno dei tre, uno solo, almeno due, almeno uno dei primi due
//   ma non il terzo. La trappola è chi sta in tutti e tre: è compreso in ogni coppia, e va rimesso. Errori in
//   più: STAT.EVENTI_NON_DISGIUNTI (100 meno la somma delle tre percentuali), LOG.COMPLEMENTARE (chi ne ha
//   almeno uno), LOG.DIFFERENZA_INSIEMI (il terzo tolto per intero, o non tolto), LOG.ALTRA_DOMANDA (almeno
//   uno al posto di uno solo, esattamente due al posto di almeno due).
//
// Verifica: costruisce le persone una per una (con le zone a cui appartengono), ricava i dati del testo
// contandole e conta direttamente quelle che rispondono alla domanda. Al livello 4 le persone sono 100, i
// dati si rileggono dal testo e si prova ogni opzione: solo la giusta deve tornare.

import { defineGenerator, exact, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type Level } from "../../../esercizi";
import type { ErrorCode } from "../../../errori";
import { num } from "../../../motore/expr";
import { Rng } from "../../../motore/random/rng";
import { basicLevel } from "../../comuni/levels";
import type { TolSlip } from "../../comuni/tol";
import { drawPlanned, onlyCorrectHolds, percentOption, planDraft, type TolPlan } from "../../comuni/tol-plan";
import { cap, il } from "../../comuni/word-problems";

type Rng_ = GeneratorContext["rng"];

const COUNTED_TWICE = "LOG.INCLUSIONE_ESCLUSIONE";
const EXCLUSIVE = "LOG.O_ESCLUSIVO";

/** Un tema del problema: chi sono gli elementi e che cosa fanno. */
interface Theme {
  /** «In una classe di 30 studenti». */
  readonly group: (total: number) => string;
  /** «studenti», per la domanda. */
  readonly noun: string;
  /** «giocano», «studiano». */
  readonly verb: string;
  /** Gli oggetti con la loro preposizione: «a calcio». */
  readonly items: readonly [string, string, string];
  /** Che cosa sono gli oggetti, al plurale: «sport»; `feminine` per «lingue». */
  readonly category: string;
  readonly feminine: boolean;
  /** Preposizione davanti a «nessuno dei due sport»: «a». */
  readonly categoryPrep: string;
  /** Articolo plurale della categoria: «gli sport», «i mezzi». */
  readonly article: string;
  /** «Quanti» o «Quante», secondo il nome. */
  readonly howMany: string;
}

const THEMES: readonly Theme[] = [
  { group: (n) => `In una classe di $${n}$ studenti`, noun: "studenti", verb: "giocano", items: ["a calcio", "a pallavolo", "a basket"], category: "sport", feminine: false, categoryPrep: "a ", article: "gli", howMany: "Quanti" },
  { group: (n) => `In una scuola con $${n}$ studenti`, noun: "studenti", verb: "studiano", items: ["inglese", "francese", "spagnolo"], category: "lingue", feminine: true, categoryPrep: "", article: "le", howMany: "Quanti" },
  { group: (n) => `In un gruppo di $${n}$ persone`, noun: "persone", verb: "hanno", items: ["un cane", "un gatto", "un coniglio"], category: "animali", feminine: false, categoryPrep: "", article: "gli", howMany: "Quante" },
  { group: (n) => `In una scuola di musica con $${n}$ allievi`, noun: "allievi", verb: "suonano", items: ["il pianoforte", "la chitarra", "il violino"], category: "strumenti", feminine: false, categoryPrep: "", article: "gli", howMany: "Quanti" },
  { group: (n) => `In un condominio di $${n}$ famiglie`, noun: "famiglie", verb: "hanno", items: ["un'auto", "una bicicletta", "uno scooter"], category: "mezzi", feminine: false, categoryPrep: "", article: "i", howMany: "Quante" },
];

/** Le zone di un diagramma con tre insiemi (con due, quelle che toccano C valgono 0). */
interface Zones {
  readonly a: number;
  readonly b: number;
  readonly c: number;
  /** In A e B ma non in C, e così via. */
  readonly ab: number;
  readonly ac: number;
  readonly bc: number;
  /** In tutti e tre. */
  readonly abc: number;
  /** Fuori da tutti. */
  readonly out: number;
}

type Question =
  /** Almeno uno degli insiemi. */
  | "union"
  /** Solo nel primo insieme. */
  | "onlyFirst"
  /** In uno solo degli insiemi. */
  | "exactlyOne"
  /** In nessuno degli insiemi. */
  | "none"
  /** In esattamente due dei tre insiemi. */
  | "exactlyTwo";

interface Model {
  readonly theme: Theme;
  /** 2 o 3 insiemi. */
  readonly sets: 2 | 3;
  readonly zones: Zones;
  readonly question: Question;
  /** Vero se il testo dà il numero totale. */
  readonly withTotal: boolean;
}

// ───────────────────────────── dati, risposta, errori ─────────────────────────────

/** I dati che il testo dà, sommando le zone. */
function data(z: Zones) {
  const sizeA = z.a + z.ab + z.ac + z.abc;
  const sizeB = z.b + z.ab + z.bc + z.abc;
  const sizeC = z.c + z.ac + z.bc + z.abc;
  const AB = z.ab + z.abc;
  const AC = z.ac + z.abc;
  const BC = z.bc + z.abc;
  const total = z.a + z.b + z.c + z.ab + z.ac + z.bc + z.abc + z.out;
  return { sizeA, sizeB, sizeC, AB, AC, BC, ABC: z.abc, total };
}

/** La risposta giusta, dalle zone. */
function answerOf(model: Model): number {
  const z = model.zones;
  switch (model.question) {
    case "union":
      return z.a + z.b + z.c + z.ab + z.ac + z.bc + z.abc;
    case "onlyFirst":
      return z.a;
    case "exactlyOne":
      return z.a + z.b + z.c;
    case "none":
      return z.out;
    case "exactlyTwo":
      return z.ab + z.ac + z.bc;
  }
}

/** Le risposte sbagliate: il conto fatto sui dati del testo con un errore tipico. */
function wrongCandidates(model: Model): { error: ErrorCode; value: number }[] {
  const d = data(model.zones);
  const sum = d.sizeA + d.sizeB + (model.sets === 3 ? d.sizeC : 0);
  const pairs = d.AB + d.AC + d.BC;
  const onlyOne = answerOf({ ...model, question: "exactlyOne" });
  if (model.sets === 2) {
    switch (model.question) {
      case "union":
        return [
          { error: COUNTED_TWICE, value: d.sizeA + d.sizeB },
          { error: EXCLUSIVE, value: d.sizeA + d.sizeB - 2 * d.AB },
        ];
      case "onlyFirst":
        return [
          { error: COUNTED_TWICE, value: d.sizeA },
          { error: COUNTED_TWICE, value: d.sizeA - d.AB - d.AB },
        ];
      case "exactlyOne":
        return [
          { error: COUNTED_TWICE, value: d.sizeA + d.sizeB },
          { error: COUNTED_TWICE, value: d.sizeA + d.sizeB - d.AB },
        ];
      case "none":
        return [
          { error: COUNTED_TWICE, value: d.total - d.sizeA - d.sizeB },
          { error: EXCLUSIVE, value: d.total - (d.sizeA + d.sizeB - 2 * d.AB) },
        ];
      case "exactlyTwo":
        return [];
    }
  }
  switch (model.question) {
    case "onlyFirst":
      return [
        { error: COUNTED_TWICE, value: d.sizeA },
        // Le coppie tolte per intero: il centro è tolto due volte.
        { error: COUNTED_TWICE, value: d.sizeA - d.AB - d.AC },
        // Le zone «A e B soltanto» e «A e C soltanto» tolte, il centro no.
        { error: COUNTED_TWICE, value: d.sizeA - (d.AB - d.ABC) - (d.AC - d.ABC) },
      ];
    case "union":
      return [
        { error: COUNTED_TWICE, value: sum },
        { error: COUNTED_TWICE, value: sum - pairs },
        { error: EXCLUSIVE, value: onlyOne },
      ];
    case "none":
      return [
        { error: COUNTED_TWICE, value: d.total - sum },
        { error: COUNTED_TWICE, value: d.total - (sum - pairs) },
        { error: EXCLUSIVE, value: d.total - onlyOne },
      ];
    case "exactlyTwo":
      return [
        { error: COUNTED_TWICE, value: pairs },
        { error: COUNTED_TWICE, value: pairs - d.ABC },
        { error: COUNTED_TWICE, value: pairs - 2 * d.ABC },
      ];
    case "exactlyOne":
      return [];
  }
}

/** Le sbagliate tenute: non negative, diverse dalla giusta e tra loro. */
function keptWrong(model: Model): { error: ErrorCode; value: number }[] {
  const correct = answerOf(model);
  const kept: { error: ErrorCode; value: number }[] = [];
  for (const candidate of wrongCandidates(model)) {
    if (candidate.value < 0 || candidate.value === correct || kept.some((other) => other.value === candidate.value)) continue;
    kept.push(candidate);
  }
  return kept;
}

// ───────────────────────────── costruzione ─────────────────────────────

function buildModel(level: Level, rng: Rng_): Model {
  const theme = rng.pick(THEMES);
  switch (basicLevel(level)) {
    case 1: {
      const question = rng.pick(["union", "onlyFirst", "exactlyOne", "none"] as const);
      for (;;) {
        const ab = rng.int(1, 9);
        const zones: Zones = { a: rng.int(2, 16), b: rng.int(2, 16), c: 0, ab, ac: 0, bc: 0, abc: 0, out: question === "none" ? rng.int(ab, 14) : rng.int(0, 10) };
        const model: Model = { theme, sets: 2, zones, question, withTotal: question === "none" };
        if (keptWrong(model).length >= 2) return model;
      }
    }
    case 2: {
      const question = rng.pick(["onlyFirst", "onlyFirst", "union"] as const);
      for (;;) {
        const zones = threeZones(rng, rng.int(0, 10));
        const model: Model = { theme, sets: 3, zones, question, withTotal: false };
        if (keptWrong(model).length >= 3) return model;
      }
    }
    case 3: {
      const question = rng.pick(["none", "exactlyTwo"] as const);
      for (;;) {
        const inner = threeZones(rng, 0);
        // Abbastanza elementi fuori perché anche gli errori diano numeri non negativi.
        const overlap = inner.ab + inner.ac + inner.bc + 2 * inner.abc;
        const zones: Zones = { ...inner, out: overlap + rng.int(1, 9) };
        const model: Model = { theme, sets: 3, zones, question, withTotal: true };
        if (keptWrong(model).length >= 3) return model;
      }
    }
  }
}

function threeZones(rng: Rng_, out: number): Zones {
  return { a: rng.int(2, 12), b: rng.int(2, 12), c: rng.int(2, 12), ab: rng.int(1, 6), ac: rng.int(1, 6), bc: rng.int(1, 6), abc: rng.int(1, 5), out };
}

// ───────────────────────────── testo, passaggi, indizi ─────────────────────────────

function questionText(model: Model): string {
  const { theme } = model;
  const [first] = theme.items;
  const two = model.sets === 2 ? "due" : "tre";
  const article = theme.feminine ? `delle ${two}` : `dei ${two}`;
  switch (model.question) {
    case "union":
      return `${theme.howMany} ${theme.noun} ${theme.verb} ${theme.categoryPrep}${theme.feminine ? "almeno una" : "almeno uno"} ${article} ${theme.category}?`;
    case "onlyFirst":
      return `${theme.howMany} ${theme.noun} ${theme.verb} solo ${first}?`;
    case "exactlyOne":
      return `${theme.howMany} ${theme.noun} ${theme.verb} ${theme.categoryPrep}${theme.feminine ? "una sola" : "uno solo"} ${article} ${theme.category}?`;
    case "none":
      return `${theme.howMany} ${theme.noun} non ${theme.verb} ${theme.categoryPrep}${theme.feminine ? "nessuna" : "nessuno"} ${article} ${theme.category}?`;
    case "exactlyTwo":
      return `${theme.howMany} ${theme.noun} ${theme.verb} ${theme.categoryPrep}esattamente due ${article} ${theme.category}?`;
  }
}

/** Il testo dei dati: «$15$ giocano a calcio, $10$ a pallavolo e $4$ a tutti e due». */
function dataText(model: Model): string {
  const { theme } = model;
  const d = data(model.zones);
  const [x, y, z] = theme.items;
  const both = (n: number, p: string, q: string): string => `$${n}$ ${p} e ${q}`;
  if (model.sets === 2) {
    const all = theme.feminine ? "tutte e due" : "tutti e due";
    return `$${d.sizeA}$ ${theme.verb} ${x}, $${d.sizeB}$ ${y} e $${d.AB}$ ${theme.categoryPrep}${all}`;
  }
  const allText = `${theme.feminine ? "tutte" : "tutti"} e tre ${theme.article} ${theme.category}`;
  return (
    `$${d.sizeA}$ ${theme.verb} ${x}, $${d.sizeB}$ ${y} e $${d.sizeC}$ ${z}; ` +
    `${both(d.AB, x, y)}, ${both(d.AC, x, z)}, ${both(d.BC, y, z)}; $${d.ABC}$ ${theme.categoryPrep}${allText}`
  );
}

function draftOf(model: Model): ExerciseDraft {
  const { theme, zones: z } = model;
  const d = data(z);
  const opening = model.withTotal ? `${theme.group(d.total)}, ` : `${theme.group(d.total).replace(/ di \$\d+\$ \w+| con \$\d+\$ \w+/, "")}, `;
  const prompt = `${opening}${dataText(model)}. ${questionText(model)}`;
  const correct = answerOf(model);
  const wrong: ExpectedWrong<ReturnType<typeof num>>[] = keptWrong(model).map((w) => ({ error: w.error, value: num(w.value) }));

  const [x, y, w] = model.theme.items;
  const steps: { text: string }[] = [];
  if (model.sets === 2) {
    steps.push({ text: `**Passo 1.** Nella zona comune scrivi $${d.AB}$.` });
    steps.push({ text: `**Passo 2.** Solo ${x}: $${d.sizeA} - ${d.AB} = ${z.a}$. Solo ${y}: $${d.sizeB} - ${d.AB} = ${z.b}$.` });
    const inside = z.a + z.ab + z.b;
    steps.push({
      text: model.withTotal
        ? `**Passo 3.** Dentro le linee: $${z.a} + ${z.ab} + ${z.b} = ${inside}$, cioè $${d.sizeA} + ${d.sizeB} - ${d.AB}$. Fuori: $${d.total} - ${inside} = ${z.out}$.`
        : `**Passo 3.** Dentro le linee: $${z.a} + ${z.ab} + ${z.b} = ${inside}$, cioè $${d.sizeA} + ${d.sizeB} - ${d.AB}$.`,
    });
  } else {
    steps.push({ text: `**Passo 1.** Al centro, comune a tutti e tre: $${z.abc}$.` });
    steps.push({
      text: `**Passo 2.** Le zone comuni a due insiemi soli, togliendo il centro: ${x} e ${y} $${d.AB} - ${z.abc} = ${z.ab}$; ${x} e ${w} $${d.AC} - ${z.abc} = ${z.ac}$; ${y} e ${w} $${d.BC} - ${z.abc} = ${z.bc}$.`,
    });
    steps.push({
      text: `Poi le zone «solo»: solo ${x} $${d.sizeA} - ${z.ab} - ${z.ac} - ${z.abc} = ${z.a}$; solo ${y} $${d.sizeB} - ${z.ab} - ${z.bc} - ${z.abc} = ${z.b}$; solo ${w} $${d.sizeC} - ${z.ac} - ${z.bc} - ${z.abc} = ${z.c}$.`,
    });
    const inside = z.a + z.b + z.c + z.ab + z.ac + z.bc + z.abc;
    steps.push({
      text: `**Passo 3.** Dentro le linee: $${z.a} + ${z.b} + ${z.c} + ${z.ab} + ${z.ac} + ${z.bc} + ${z.abc} = ${inside}$.${model.withTotal ? ` Fuori: $${d.total} - ${inside} = ${z.out}$.` : ""}`,
    });
  }
  const which = ((): string => {
    switch (model.question) {
      case "union":
        return `chi sta dentro almeno una linea: $${correct}$`;
      case "onlyFirst":
        return `la zona «solo ${x}»: $${correct}$`;
      case "exactlyOne":
        return `le zone «solo»: $${model.sets === 2 ? `${z.a} + ${z.b}` : `${z.a} + ${z.b} + ${z.c}`} = ${correct}$`;
      case "none":
        return `la zona fuori dalle linee: $${correct}$`;
      case "exactlyTwo":
        return `le tre zone comuni a due insiemi soli: $${z.ab} + ${z.ac} + ${z.bc} = ${correct}$`;
    }
  })();
  steps.push({ text: `La domanda chiede ${which}.` });

  return {
    prompt: `${prompt} Rispondi con un numero intero.`,
    answer: { kind: "number", correct: num(correct), wrong, mode: exact },
    steps,
    hints: [
      model.sets === 2
        ? "Disegna due linee che si sovrappongono: chi sta nella parte comune è contato in tutti e due i dati."
        : "Disegna tre linee che si sovrappongono: i dati «chi fa due cose» comprendono anche chi le fa tutte e tre.",
      "Parti dalla zona più interna, comune a tutti gli insiemi, e vai verso l'esterno togliendo ogni volta quello che hai già scritto.",
    ],
  };
}

// ───────────────────────────── verifica ─────────────────────────────

/** Le persone una per una: per ognuna, in quali insiemi sta. */
function people(z: Zones): (readonly [boolean, boolean, boolean])[] {
  const result: (readonly [boolean, boolean, boolean])[] = [];
  const add = (count: number, inA: boolean, inB: boolean, inC: boolean): void => {
    for (let i = 0; i < count; i++) result.push([inA, inB, inC]);
  };
  add(z.a, true, false, false);
  add(z.b, false, true, false);
  add(z.c, false, false, true);
  add(z.ab, true, true, false);
  add(z.ac, true, false, true);
  add(z.bc, false, true, true);
  add(z.abc, true, true, true);
  add(z.out, false, false, false);
  return result;
}

function verifyModel(model: Model, exercise: Exercise): boolean {
  const crowd = people(model.zones);
  const count = (test: (p: readonly [boolean, boolean, boolean]) => boolean): number => crowd.filter(test).length;
  const memberships = (p: readonly [boolean, boolean, boolean]): number => p.filter(Boolean).length;
  // I dati del testo, contati sulle persone, devono essere quelli che si leggono nel testo.
  const shown = [count((p) => p[0]), count((p) => p[1]), count((p) => p[0] && p[1])];
  if (shown.some((value) => !exercise.prompt.includes(`$${value}$`))) return false;
  const expected = ((): number => {
    switch (model.question) {
      case "union":
        return count((p) => memberships(p) >= 1);
      case "onlyFirst":
        return count((p) => p[0] && !p[1] && !p[2]);
      case "exactlyOne":
        return count((p) => memberships(p) === 1);
      case "none":
        return count((p) => memberships(p) === 0);
      case "exactlyTwo":
        return count((p) => memberships(p) === 2);
    }
  })();
  return exercise.answer.kind === "number" && exercise.answer.correct.kind === "num" && exercise.answer.correct.value.eq(expected);
}

// ───────────────────────────── livello 4 «TOL» ─────────────────────────────

/** none: nessuno; one: uno solo; twoPlus: almeno due; notThird: almeno uno dei primi due, ma non il terzo. */
type TolQuestion = "none" | "one" | "twoPlus" | "notThird";

interface TolModel {
  readonly ctx: number;
  readonly question: TolQuestion;
  readonly zones: Zones;
  /** Quali errori mostrare per primi: senza, la giusta sarebbe sempre allo stesso posto tra le cinque in ordine. */
  readonly tilt: 0 | 1 | 2;
}

/** Un'indagine in percentuale: «In una città il 45% legge il giornale A, il 30% il B…». */
interface Survey {
  readonly where: string;
  readonly verb: string;
  /** Le tre cose, come si dicono la prima volta. */
  readonly items: readonly [string, string, string];
  /** Come si dicono nelle coppie: «A e B». */
  readonly short: readonly [string, string, string];
  readonly all: string;
  readonly ask: Readonly<Record<TolQuestion, string>>;
}

const SURVEYS: readonly Survey[] = [
  {
    where: "In una città",
    verb: "legge",
    items: ["il giornale A", "il B", "il C"],
    short: ["A", "B", "C"],
    all: "tutti e tre",
    ask: { none: "non legge nessun giornale", one: "legge uno solo dei tre giornali", twoPlus: "legge almeno due dei tre giornali", notThird: "legge almeno uno tra A e B, ma non C" },
  },
  {
    where: "In una scuola",
    verb: "studia",
    items: ["inglese", "francese", "spagnolo"],
    short: ["inglese", "francese", "spagnolo"],
    all: "tutte e tre le lingue",
    ask: { none: "non studia nessuna delle tre lingue", one: "studia una sola delle tre lingue", twoPlus: "studia almeno due delle tre lingue", notThird: "studia almeno una lingua tra inglese e francese, ma non spagnolo" },
  },
  {
    where: "Tra gli iscritti a una palestra",
    verb: "fa",
    items: ["yoga", "nuoto", "pugilato"],
    short: ["yoga", "nuoto", "pugilato"],
    all: "tutte e tre le attività",
    ask: { none: "non fa nessuna delle tre attività", one: "fa una sola delle tre attività", twoPlus: "fa almeno due delle tre attività", notThird: "fa almeno un'attività tra yoga e nuoto, ma non pugilato" },
  },
  {
    where: "Tra le famiglie di un quartiere",
    verb: "ha",
    items: ["un'auto", "una bicicletta", "uno scooter"],
    short: ["auto", "bicicletta", "scooter"],
    all: "tutti e tre i mezzi",
    ask: { none: "non ha nessuno dei tre mezzi", one: "ha uno solo dei tre mezzi", twoPlus: "ha almeno due dei tre mezzi", notThird: "ha almeno un mezzo tra auto e bicicletta, ma non uno scooter" },
  },
  {
    where: "Tra i visitatori di un parco",
    verb: "visita",
    items: ["il lago", "il castello", "la grotta"],
    short: ["lago", "castello", "grotta"],
    all: "tutti e tre i luoghi",
    ask: { none: "non visita nessuno dei tre luoghi", one: "visita uno solo dei tre luoghi", twoPlus: "visita almeno due dei tre luoghi", notThird: "visita almeno un luogo tra lago e castello, ma non la grotta" },
  },
];

const surveyOf = (m: TolModel): Survey => SURVEYS[m.ctx] as Survey;

/** Percentuali multiple di 5 per i tre insiemi, dalla più grande; le coppie anche loro in ordine. */
function drawTol(question: TolQuestion, rng: Rng_): TolModel | null {
  const [A, B, C] = rng.sample([15, 20, 25, 30, 35, 40, 45, 50, 55, 60], 3).sort((x, y) => y - x) as [number, number, number];
  const [AB, AC, BC] = rng.sample([4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16], 3).sort((x, y) => y - x) as [number, number, number];
  const abc = rng.int(2, 5);
  const zones = { a: A - AB - AC + abc, b: B - AB - BC + abc, c: C - AC - BC + abc, ab: AB - abc, ac: AC - abc, bc: BC - abc, abc };
  const out = 100 - Object.values(zones).reduce((sum, n) => sum + n, 0);
  if (out < 3 || Object.values(zones).some((n) => n < 1)) return null;
  return { ctx: rng.int(0, SURVEYS.length - 1), question, zones: { ...zones, out }, tilt: rng.pick([0, 1, 2] as const) };
}

function buildLevel4(rng: Rng_): TolModel {
  const question = rng.pick(["none", "none", "none", "one", "one", "twoPlus", "twoPlus", "notThird", "notThird"] as const);
  return drawPlanned(() => drawTol(question, rng), tolPlan);
}

function tolPlan(m: TolModel): TolPlan {
  const { zones: z, question, tilt } = m;
  const s = surveyOf(m);
  const [x, y, w] = s.short;
  const d = data(z);
  const sum = d.sizeA + d.sizeB + d.sizeC;
  const pairs = d.AB + d.AC + d.BC;
  const inside = 100 - z.out;
  const one = z.a + z.b + z.c;
  const slip = (value: number, error: ErrorCode): TolSlip => (value > 0 ? { ...percentOption(value), error } : null);

  const prompt =
    `${s.where} ${il(d.sizeA)} ${s.verb} ${s.items[0]}, ${il(d.sizeB)} ${s.items[1]}, ${il(d.sizeC)} ${s.items[2]}; ` +
    `${il(d.AB)} ${s.verb} ${x} e ${y}, ${il(d.AC)} ${x} e ${w}, ${il(d.BC)} ${y} e ${w}, ${il(d.ABC)} ${s.all}. Che percentuale ${s.ask[question]}?`;
  const centre = `**Passo 1. Dal centro.** ${cap(s.all)}: $${z.abc}\\%$. Ogni coppia del testo comprende anche loro: togliendo il centro restano solo ${x} e ${y} $${d.AB} - ${z.abc} = ${z.ab}$, solo ${x} e ${w} $${d.AC} - ${z.abc} = ${z.ac}$, solo ${y} e ${w} $${d.BC} - ${z.abc} = ${z.bc}$.`;
  const only = (name: string, size: number, p: number, q: number, value: number): string => `solo ${name} $${size} - ${p} - ${q} - ${z.abc} = ${value}$`;
  const alone = `**Passo 2. Uno solo.** ${cap(only(x, d.sizeA, z.ab, z.ac, z.a))}, ${only(y, d.sizeB, z.ab, z.bc, z.b)}, ${only(w, d.sizeC, z.ac, z.bc, z.c)}.`;

  switch (question) {
    case "none":
      return {
        prompt,
        correct: percentOption(z.out),
        slips: [
          // Il centro rimesso due volte.
          tilt === 2 ? slip(z.out - z.abc, COUNTED_TWICE) : null,
          // Le coppie tolte, il centro mai rimesso; oppure tolto ancora.
          slip(100 - (sum - pairs), COUNTED_TWICE),
          slip(100 - (sum - pairs - z.abc), COUNTED_TWICE),
          slip(100 - sum, "STAT.EVENTI_NON_DISGIUNTI"),
          slip(inside, "LOG.COMPLEMENTARE"),
          slip(100 - one, EXCLUSIVE),
        ],
        steps: [
          centre,
          alone,
          `**Passo 3. Almeno uno.** Si sommano le sette zone: $${z.a} + ${z.b} + ${z.c} + ${z.ab} + ${z.ac} + ${z.bc} + ${z.abc} = ${inside}$. È lo stesso di $${sum} - ${pairs} + ${z.abc}$: chi sta in tutti e tre i gruppi è stato contato tre volte e tolto tre volte, quindi va rimesso.`,
          `**Passo 4. Nessuno.** È quello che manca a $100$: $100 - ${inside} = ${z.out}$, cioè ${il(z.out)}.`,
        ],
        hints: ["Se sommi le tre percentuali, quante volte conti chi sta in due gruppi? E chi sta in tutti e tre?", "Disegna i tre insiemi e riempi le zone partendo dal centro; alla fine guarda quanto manca a $100$."],
      };
    case "one":
      return {
        prompt,
        correct: percentOption(one),
        slips: [
          // Le coppie tolte una volta sola; tolte due volte, senza rimettere il centro (o rimesso una volta).
          slip(sum - pairs, COUNTED_TWICE),
          slip(sum - 2 * pairs, COUNTED_TWICE),
          tilt === 2 ? slip(sum - 2 * pairs + 2 * z.abc, COUNTED_TWICE) : slip(inside, "LOG.ALTRA_DOMANDA"),
          tilt === 1 ? slip(100 - one, "LOG.COMPLEMENTARE") : slip(sum - 2 * pairs + z.abc, COUNTED_TWICE),
          slip(sum - 2 * pairs + z.abc, COUNTED_TWICE),
        ],
        steps: [
          centre,
          alone,
          `**Passo 3. La somma.** $${z.a} + ${z.b} + ${z.c} = ${one}$, cioè ${il(one)}. «Uno solo» non è «almeno uno», che comprende anche chi sta in due o tre gruppi ed è ${il(inside)}.`,
        ],
        hints: ["«Uno solo» comprende chi sta in due gruppi?", "Disegna i tre insiemi e riempi le zone partendo dal centro: servono solo le tre zone più esterne."],
      };
    case "twoPlus": {
      const two = pairs - 2 * z.abc;
      return {
        prompt,
        correct: percentOption(two),
        slips: [
          slip(pairs, COUNTED_TWICE),
          slip(pairs - z.abc, COUNTED_TWICE),
          tilt === 0 ? null : slip(pairs - 3 * z.abc, "LOG.ALTRA_DOMANDA"),
          tilt === 2 ? slip(z.abc, "LOG.ALTRA_DOMANDA") : slip(pairs + z.abc, COUNTED_TWICE),
          slip(100 - two, "LOG.COMPLEMENTARE"),
        ],
        steps: [
          centre,
          `**Passo 2. Almeno due.** Vuol dire due oppure tre: le tre zone delle coppie e il centro, una volta sola: $${z.ab} + ${z.ac} + ${z.bc} + ${z.abc} = ${two}$, cioè ${il(two)}.`,
          `**Passo 3. Controllo.** Sommando le tre coppie del testo, $${d.AB} + ${d.AC} + ${d.BC} = ${pairs}$, il centro è contato tre volte: se ne tolgono due, $${pairs} - 2 \\cdot ${z.abc} = ${two}$.`,
        ],
        hints: ["«Almeno due» comprende chi sta in tutti e tre i gruppi? E quante volte lo conti sommando le tre coppie?", "Togli il centro da ogni coppia, poi somma le tre zone e il centro una volta sola."],
      };
    }
    case "notThird": {
      const either = d.sizeA + d.sizeB - d.AB;
      const right = z.a + z.b + z.ab;
      return {
        prompt,
        correct: percentOption(right),
        slips: [
          // Il terzo tolto per intero, anche chi non ha né il primo né il secondo; il centro tolto due volte.
          slip(either - d.sizeC, "LOG.DIFFERENZA_INSIEMI"),
          tilt === 0 ? null : slip(d.sizeA + d.sizeB - d.sizeC, COUNTED_TWICE),
          slip(either - d.AC - d.BC, COUNTED_TWICE),
          slip(either, "LOG.DIFFERENZA_INSIEMI"),
          slip(z.a + z.b, EXCLUSIVE),
          slip(d.sizeA + d.sizeB - d.sizeC, COUNTED_TWICE),
        ],
        steps: [
          centre,
          `**Passo 2. Uno solo.** ${cap(only(x, d.sizeA, z.ab, z.ac, z.a))}, ${only(y, d.sizeB, z.ab, z.bc, z.b)}.`,
          `**Passo 3. Le zone giuste.** Almeno uno dei primi due, ma non il terzo: solo ${x}, solo ${y}, e tutti e due senza ${w}. In tutto $${z.a} + ${z.b} + ${z.ab} = ${right}$, cioè ${il(right)}.`,
          `**Attenzione.** Non basta togliere ${il(d.sizeC)}: una parte di loro non era mai stata contata, perché non sta né nel primo gruppo né nel secondo.`,
        ],
        hints: ["Quali zone del diagramma stanno nei primi due insiemi e fuori dal terzo?", "Riempi le zone partendo dal centro: ne servono tre, e nessuna tocca il terzo insieme."],
      };
    }
  }
}

/** Le 100 persone, una per punto percentuale: i dati riletti dal testo, e ogni opzione provata. */
function checkTol(m: TolModel, exercise: Exercise): boolean {
  const crowd = people(m.zones);
  const count = (test: (p: readonly [boolean, boolean, boolean]) => boolean): number => crowd.filter(test).length;
  const shown = [...exercise.prompt.matchAll(/\$(\d+)\\%\$/g)].map((match) => Number(match[1]));
  const counted = [count((p) => p[0]), count((p) => p[1]), count((p) => p[2]), count((p) => p[0] && p[1]), count((p) => p[0] && p[2]), count((p) => p[1] && p[2]), count((p) => p[0] && p[1] && p[2])];
  if (crowd.length !== 100 || shown.length !== 7 || shown.some((value, i) => value !== counted[i])) return false;
  const how = (p: readonly [boolean, boolean, boolean]): number => p.filter(Boolean).length;
  const tests: Record<TolQuestion, (p: readonly [boolean, boolean, boolean]) => boolean> = {
    none: (p) => how(p) === 0,
    one: (p) => how(p) === 1,
    twoPlus: (p) => how(p) >= 2,
    notThird: (p) => (p[0] || p[1]) && !p[2],
  };
  return onlyCorrectHolds(exercise, tolPlan(m), (option) => option === `$${count(tests[m.question])}\\%$`);
}

export default defineGenerator({
  code: "V1.M01.A03.g1",
  skill: "V1.M01.A03",
  lesson: "V1.M01.L03",
  title: "Contare con i diagrammi di Venn",
  levels: [1, 2, 3, 4],
  errors: [COUNTED_TWICE, EXCLUSIVE, "STAT.EVENTI_NON_DISGIUNTI", "LOG.COMPLEMENTARE", "LOG.DIFFERENZA_INSIEMI", "LOG.ALTRA_DOMANDA"],
  limits: { maxInteger: 120, maxDenominator: 1 },
  generate({ level, rng }) {
    return level === 4 ? planDraft(tolPlan(buildLevel4(rng))) : draftOf(buildModel(level, rng));
  },
  verify(exercise: Exercise) {
    const rng = Rng.forExercise(exercise.generator, exercise.level, exercise.seed);
    return exercise.level === 4 ? checkTol(buildLevel4(rng), exercise) : verifyModel(buildModel(exercise.level, rng), exercise);
  },
});
