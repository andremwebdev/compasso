// V1.M15.A06.g1 — Problemi che diventano equazioni o sistemi (risposta: un numero; al livello 4 cinque opzioni).
//
// Composto costruito come V1.M15.A05.g1 (REGOLE.md, «Come scrivere un composto»): una catena di pezzi per ogni
// forma, percorsa da `compose`. L'ultimo pezzo è sempre «La domanda»: l'equazione dà un numero, il testo ne chiede
// uno preciso, e tutte le altre quantità del problema sono risposte a un'altra domanda.
// All'indietro: si scelgono le quantità, poi i numeri del testo. Le frasi sulle età stanno in `comuni/ages.ts`.
//
// Livello 2: un'equazione di primo grado: numeri consecutivi, due parti di un totale, due prezzi, età.
// Livello 3: due equazioni: età (esempio C13), monete, cifre, due gruppi in rapporto, due spese.
// Livello 4: la forma del TOL. Due spese o due frasi sulle età, con «non si può dire» sempre tra le opzioni, e giusta
//            quando le due frasi dicono la stessa cosa; «che cosa si può dedurre sulle età», con cinque verdetti.
// Livello 5: secondo grado, con una soluzione che il testo vieta: età, vialetto, scatola, spesa divisa, velocità.
//
// Errori tipici, con il pezzo in cui nascono:
//   CALC.SEGNO_TRASPORTO (M07.A06, M05.A01)   un termine portato dall'altra parte senza cambiare segno;
//   ALG.FORMULA_RISOLUTIVA (M05.A02)          b al posto di −b nella formula;
//   COND.SOLUZIONI_ESTRANEE (M07.A06)         tenuta la soluzione che il testo vieta;
//   LOG.ALTRA_DOMANDA, LOG.DATI_INSUFFICIENTI, LOG.DA_UN_ESEMPIO   lettura del testo: strategia, senza `part`.
//
// Verifica: le frasi del testo riscritte come relazioni e provate su tutte le età, le cifre, i prezzi possibili.

import { defineGenerator, TOL_WRONG, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type Level } from "../../../esercizi";
import type { SkillCode } from "../../../codici";
import type { ErrorCode } from "../../../errori";
import { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import {
  drawAgePair, drawFacts, drawPeople, factEquation, factHolds, factsText, knowledgeOf, lineLatex, moment, multiple, possibleAges, startMoment, upper, usesThird,
  type AgeCombo, type AgeFact, type Deducible, type Knowledge, type People, type Who, years,
} from "../../comuni/ages";
import type { ChainPart, Composite, Slip } from "../../comuni/composti";
import { decLatex } from "../../comuni/percentages";
import { gcd, R } from "../../comuni/statistics";
import { answerOf, insufficientSlip, isTidy, piece, shownValue, solveProblem, type Solving, type Value } from "../../comuni/word-problems";

const CODE = "V1.M15.A06.g1";
type Rng_ = GeneratorContext["rng"];

// Le abilità di base che il composto combina.
const SYSTEMS = "V1.M07.A06";
const FIRST_DEGREE = "V1.M05.A01";
const SECOND_DEGREE = "V1.M05.A02";

const L = decLatex;
const at = <T>(list: readonly T[], index: number): T => list[index] as T;
const ONLY_NUMBER = "Scrivi solo il numero.";

/** Una cosa che si compra: «un quaderno», «quaderni». */
interface Item {
  readonly one: string;
  readonly many: string;
}
/** Tre articoli che si comprano insieme, e il prezzo più alto credibile. */
const GOODS: readonly (readonly [Item, Item, Item])[] = [
  [{ one: "un quaderno", many: "quaderni" }, { one: "una penna", many: "penne" }, { one: "una gomma", many: "gomme" }],
  [{ one: "un panino", many: "panini" }, { one: "una bibita", many: "bibite" }, { one: "un gelato", many: "gelati" }],
  [{ one: "un cornetto", many: "cornetti" }, { one: "un caffè", many: "caffè" }, { one: "un succo", many: "succhi" }],
  [{ one: "una pianta", many: "piante" }, { one: "un vaso", many: "vasi" }, { one: "un sacco di terra", many: "sacchi di terra" }],
];
const TOP_PRICE = [5, 7, 3, 15] as const;
const count = (n: number, item: Item): string => (n === 1 ? item.one : `$${n}$ ${item.many}`);

/** Dove si dividono delle cose tra due persone. */
const SHARES = [
  { many: "figurine", how: "Quante", those: "quelle" },
  { many: "libri", how: "Quanti", those: "quelli" },
  { many: "punti", how: "Quanti", those: "quelli" },
] as const;

const GROUPS = [
  { place: "In un corso", first: "ragazzi", second: "ragazze", firstOf: "dei ragazzi", secondOf: "delle ragazze", arrive: "Si iscrivono" },
  { place: "In una sala", first: "uomini", second: "donne", firstOf: "degli uomini", secondOf: "delle donne", arrive: "Entrano" },
  { place: "In una vasca", first: "pesci rossi", second: "pesci neri", firstOf: "dei pesci rossi", secondOf: "dei pesci neri", arrive: "Si aggiungono" },
] as const;

const TRIPS = [
  { who: "Un ciclista", speeds: [10, 12, 15, 16, 18, 20, 24, 25], more: [2, 3, 4, 5, 6, 8, 10], max: 150 },
  { who: "Un'automobilista", speeds: [40, 45, 50, 60, 70, 75, 80, 90, 100], more: [5, 10, 15, 20, 25, 30, 40], max: 900 },
  { who: "Un treno", speeds: [60, 70, 80, 90, 100, 120, 140, 150], more: [10, 20, 30, 40, 50, 60], max: 900 },
] as const;

type AgeAsk = { readonly who: Who; readonly when: number };
type Goods2 = { readonly ctx: number; readonly first: readonly [number, number]; readonly second: readonly [number, number]; readonly x: Rational; readonly y: Rational };

type Model =
  /** `n` numeri consecutivi a distanza `step`, il più piccolo è `x`. */
  | { readonly form: "consecutive"; readonly x: number; readonly n: 3 | 5; readonly step: 1 | 2; readonly ask: number }
  /** B ha x cose, A ne ha k·x + d; insieme `(k + 1)x + d`. */
  | { readonly form: "share"; readonly people: People; readonly ctx: number; readonly x: number; readonly k: number; readonly d: number; readonly ask: number }
  /** Il primo articolo costa d più del secondo (che costa x); a del primo e b del secondo. */
  | { readonly form: "surcharge"; readonly ctx: number; readonly a: number; readonly b: number; readonly d: Rational; readonly x: Rational; readonly ask: number }
  /** Due frasi sulle età; `b` è l'età di oggi del secondo, null se le frasi non bastano (e allora `cases` sono età possibili). */
  | { readonly form: "ages"; readonly people: People; readonly facts: readonly [AgeFact, AgeFact]; readonly ask: AgeAsk; readonly cases: readonly number[] | null }
  /** Che cosa si può dedurre da due frasi sulle età. */
  | { readonly form: "verdict"; readonly people: People; readonly facts: readonly [AgeFact, AgeFact]; readonly what: Deducible; readonly why: string }
  /** x monete da 2 euro, k·x da 1 euro, y da 50 centesimi. */
  | { readonly form: "coins"; readonly x: number; readonly k: number; readonly y: number; readonly ask: number }
  /** Un numero di due cifre: t decine e u unità. */
  | { readonly form: "digits"; readonly t: number; readonly u: number; readonly ask: number }
  /** Due gruppi in rapporto a : b, con quota t; arrivano m del primo e il rapporto diventa p : q. */
  | { readonly form: "groups"; readonly ctx: number; readonly a: number; readonly b: number; readonly t: number; readonly m: number; readonly p: number; readonly q: number; readonly ask: number }
  /** Due spese con due articoli; la seconda ha m volte il primo articolo della prima. */
  | ({ readonly form: "basket"; readonly m: number; readonly ask: number } & Goods2)
  /** Due spese proporzionali: i prezzi non si possono trovare. `cases` sono risposte possibili. */
  | ({ readonly form: "sameBasket"; readonly ask: 0 | 1; readonly cases: readonly Rational[] } & Goods2)
  /** Tre articoli e due spese che insieme ne contengono s di ognuno; con `cases` si chiede un prezzo solo. */
  | { readonly form: "bundle"; readonly ctx: number; readonly s: number; readonly first: readonly number[]; readonly prices: readonly Rational[]; readonly cases: readonly Rational[] | null }
  /** A ha d anni più di B (che oggi ne ha b); il prodotto delle età, fra t anni, è noto. */
  | { readonly form: "product"; readonly people: People; readonly b: number; readonly d: number; readonly t: number; readonly ask: AgeAsk }
  /** Rettangolo p × q con intorno un vialetto largo x, oppure con quattro quadrati di lato x tolti agli angoli. */
  | { readonly form: "path" | "box"; readonly p: number; readonly q: number; readonly x: number; readonly ask: number }
  /** n amici dividono una spesa; r rinunciano e ognuno paga e in più. */
  | { readonly form: "split"; readonly n: number; readonly r: number; readonly e: number; readonly ask: number }
  /** A velocità v un viaggio dura h ore in più che a velocità v + w. */
  | { readonly form: "trip"; readonly ctx: number; readonly v: number; readonly w: number; readonly h: number; readonly ask: number };

type Form = Model["form"];

// ───────────────────────────── le catene ─────────────────────────────

/** Lo stato: l'incognita dell'equazione, appena si trova, e la risposta. */
interface State extends Solving {
  readonly u: Rational | null;
}
const START: State = { u: null, answer: null };
type Part<S extends Solving = State> = ChainPart<S>;

/** Una quantità del problema, ricavata dallo stato: quella chiesta, oppure la risposta a un'altra domanda. */
interface Quantity<S = State> {
  readonly name: string;
  readonly of: (s: S) => Rational | null;
}

const u = (s: State): Rational => s.u as Rational;
const q = (name: string, of: (x: Rational) => Rational | null): Quantity => ({ name, of: (s) => of(u(s)) });

/** Il passaggio finale: dall'incognita a quello che il testo chiede. Le altre quantità sono LOG.ALTRA_DOMANDA. */
function questionPiece<S extends Solving>(quantities: readonly Quantity<S>[], asked: number, check: string): Part<S> {
  const target = at(quantities, asked);
  return piece<S>(
    null,
    (s) => ({ ...s, answer: target.of(s) }),
    (_, after) => `**La domanda.** Il testo chiede ${target.name}: $${L(after.answer as Rational)}$. ${check}`,
    quantities.filter((_, i) => i !== asked).map((other): Slip<S> => ({ error: "LOG.ALTRA_DOMANDA", apply: (s) => ({ ...s, answer: other.of(s) }) })),
  );
}

/** «Le incognite», il primo passaggio: la traduzione del testo. Con `trap` c'è anche «non si può dire». */
const namesPiece = <S extends Solving>(text: string, trap = false): Part<S> => piece<S>(null, (s) => s, () => `**Le incognite.** ${text}`, trap ? [insufficientSlip()] : []);

/** L'equazione di primo grado c·x = right − left, con la svista del termine portato a destra senza cambiare segno. */
const firstDegree = (text: string, letter: string, coefficient: number, right: Rational | number, left: Rational | number): Part => {
  const [r, l] = [Rational.from(right), Rational.from(left)];
  const solve = (value: Rational): Rational => value.div(coefficient);
  return piece<State>(
    FIRST_DEGREE,
    (s) => ({ ...s, u: solve(r.sub(l)) }),
    () => `**L'equazione.** ${text}, quindi $${coefficient === 1 ? "" : coefficient}${letter} = ${L(r)} ${l.sign() < 0 ? "+" : "-"} ${L(l.abs())} = ${L(r.sub(l))}$${coefficient === 1 ? "" : ` e $${letter} = ${L(solve(r.sub(l)))}$`}.`,
    [{ error: "CALC.SEGNO_TRASPORTO", apply: (s) => ({ ...s, u: solve(r.add(l)) }) }],
  );
};

const signed = (n: number): string => (n < 0 ? `- ${-n}` : `+ ${n}`);

function consecutiveChain({ x, n, step, ask }: Extract<Model, { form: "consecutive" }>): Part[] {
  const offset = (step * n * (n - 1)) / 2;
  const total = n * x + offset;
  const list = Array.from({ length: n }, (_, i) => (i === 0 ? "x" : `x + ${i * step}`));
  const middle = (n - 1) / 2;
  const quantities = [q("il più piccolo", (v) => v), q("quello di mezzo", (v) => v.add(middle * step)), q("il più grande", (v) => v.add((n - 1) * step))];
  return [
    namesPiece(`Chiamo $x$ il più piccolo. ${step === 1 ? "Ogni numero supera di $1$ quello prima" : "Due numeri vicini, tutti e due pari o tutti e due dispari, differiscono di $2$"}: i numeri sono $${list.join(",\\ ")}$.`),
    firstDegree(`La somma è $${n}x + ${offset} = ${total}$`, "x", n, total, offset),
    questionPiece(quantities, ask, `**Controllo**: $${Array.from({ length: n }, (_, i) => x + i * step).join(" + ")} = ${total}$.`),
  ];
}

function shareChain({ people: { A, B }, x, k, d, ask }: Extract<Model, { form: "share" }>): Part[] {
  const total = (k + 1) * x + d;
  const a = k * x + d;
  return [
    namesPiece(`Chiamo $x$ quello che ha ${B}. Allora ${A} ha $${k}x ${signed(d)}$.`),
    firstDegree(`Insieme fanno $x + ${k}x ${signed(d)} = ${total}$, cioè $${k + 1}x ${signed(d)} = ${total}$`, "x", k + 1, total, d),
    questionPiece([q(`quello che ha ${B}`, (v) => v), q(`quello che ha ${A}`, (v) => v.mul(k).add(d)), q("la differenza tra i due", (v) => v.mul(k - 1).add(d))], ask, `**Controllo**: ${B} $${x}$, ${A} $${a}$, insieme $${total}$; e $${k} \\cdot ${x} ${signed(d)} = ${a}$.`),
  ];
}

function surchargeChain({ ctx, a, b, d, x, ask }: Extract<Model, { form: "surcharge" }>): Part[] {
  const [first, second] = at(GOODS, ctx);
  const total = x.add(d).mul(a).add(x.mul(b));
  return [
    namesPiece(`Chiamo $x$ il prezzo di ${second.one}, in euro. Allora ${first.one} costa $x + ${L(d)}$.`),
    firstDegree(`La spesa è $${a === 1 ? "" : a}(x + ${L(d)}) + ${b === 1 ? "" : b}x = ${L(total)}$, cioè $${a + b}x + ${L(d.mul(a))} = ${L(total)}$`, "x", a + b, total, d.mul(a)),
    questionPiece(
      [q(`il prezzo di ${second.one}`, (v) => v), q(`il prezzo di ${first.one}`, (v) => v.add(d)), q(`il prezzo di ${first.one} e ${second.one} insieme`, (v) => v.mul(2).add(d))],
      ask,
      `**Controllo**: $${a} \\cdot ${L(x.add(d))} + ${b} \\cdot ${L(x)} = ${L(total)}$.`,
    ),
  ];
}

/** Le età: `c` sono i termini noti delle due equazioni scritte sulle età di oggi (A + B = c, oppure A = kB + c). */
interface AgeState extends State {
  readonly c: readonly [number, number];
}

/** A = kB + c (k = 1 per una differenza), oppure null per una somma. */
const slopeOf = (fact: AgeFact): number | null => (fact.kind === "ratio" ? fact.k : fact.kind === "diff" ? 1 : null);
/** Il termine noto dell'equazione sulle età di oggi, giusto oppure con il termine portato senza cambiare segno. */
function constantOf(fact: AgeFact, slip: boolean): number | null {
  const sign = slip ? -1 : 1;
  switch (fact.kind) {
    case "sum":
      return fact.when === 0 && slip ? null : fact.total - sign * 2 * fact.when;
    case "ratio":
      return fact.when === 0 && slip ? null : fact.k * fact.when - sign * fact.when;
    default:
      return fact.kind === "diff" && !slip ? fact.d : null;
  }
}

/** L'età di B dalle due equazioni, e quella di A. */
function solveAges([f, g]: readonly [AgeFact, AgeFact], c: readonly [number, number], slip = false): Rational | null {
  const [k1, k2] = [slopeOf(f), slopeOf(g)];
  const s = slip ? -1 : 1;
  if (k1 === null || k2 === null) {
    const [total, k, line] = k1 === null ? [c[0], k2 as number, c[1]] : [c[1], k1, c[0]];
    return R(total - s * line, k + 1);
  }
  return R(k1 > k2 ? c[1] - s * c[0] : c[0] - s * c[1], Math.abs(k1 - k2));
}
/** L'età di A: dalla frase che la scrive come kB + c (il rapporto, se c'è: è l'ultima equazione usata). */
function firstAge([f, g]: readonly [AgeFact, AgeFact], { c, u: b }: AgeState): Rational {
  const [index, k] = slopeOf(f) !== null ? [0, slopeOf(f) as number] : [1, slopeOf(g) as number];
  return (b as Rational).mul(k).add(c[index] as number);
}

const askText = ({ who, when }: AgeAsk, people: People): string => `gli anni di ${people[who]}${when === 0 ? " oggi" : ` ${moment(when)}`}`;

function ageQuantities(facts: readonly [AgeFact, AgeFact], people: People, asked: AgeAsk): { readonly quantities: readonly Quantity<AgeState>[]; readonly index: number } {
  const whens = [...new Set([0, asked.when, ...facts.map((f) => (f.kind === "ratio" || f.kind === "sum" ? f.when : 0))])];
  // Prima l'altra persona nello stesso momento, poi la stessa persona in un altro momento.
  const all: AgeAsk[] = [asked, { who: asked.who === "A" ? "B" : "A", when: asked.when }, ...whens.filter((t) => t !== asked.when).flatMap((when): AgeAsk[] => [{ who: asked.who, when }, { who: asked.who === "A" ? "B" : "A", when }])];
  return { index: 0, quantities: all.map((ask) => ({ name: askText(ask, people), of: (s) => (ask.who === "A" ? firstAge(facts, s) : (s.u as Rational)).add(ask.when) })) };
}

function agesChain({ people, facts, ask, cases }: Extract<Model, { form: "ages" }>, trap: boolean): Part<AgeState>[] {
  const [A, B] = [people.A.charAt(0), people.B.charAt(0)];
  const right = facts.map((fact) => constantOf(fact, false) ?? 0) as unknown as readonly [number, number];
  const names = namesPiece<AgeState>(`$${A}$ e $${B}$ sono le età di ${people.A} e di ${people.B} **oggi**. In ogni altro momento si aggiungono o si tolgono gli anni a tutti e due.`, trap && cases === null);
  const equations = piece<AgeState>(
    SYSTEMS,
    (s) => ({ ...s, c: right }),
    () => `**Le equazioni.** Prima frase: ${factEquation(facts[0], people)}. Seconda frase: ${factEquation(facts[1], people)}.`,
    cases !== null
      ? []
      : ([1, 0] as const).map((i): Slip<AgeState> => ({
          error: "CALC.SEGNO_TRASPORTO",
          apply: (s) => {
            const wrong = constantOf(facts[i], true);
            return wrong === null ? null : { ...s, c: i === 0 ? [wrong, right[1]] : [right[0], wrong] };
          },
          // Una svista di segno sola tra le prime opzioni: il resto è per «un'altra domanda».
          minor: i === 0 && constantOf(facts[1], true) !== null,
        })),
  );
  if (cases !== null) {
    const [first, second] = [at(cases, 0), at(cases, 1)];
    return [names, equations, undecided<AgeState>(cases.map((n) => R(n)), `le due frasi danno la stessa equazione. ${upper(askText(ask, people))} possono essere $${first}$, ma anche $${second}$: tutte e due le frasi restano vere`)];
  }
  const b = solveAges(facts, right) as Rational;
  const a = firstAge(facts, { ...START, c: right, u: b });
  const solve = piece<AgeState>(
    FIRST_DEGREE,
    (s) => ({ ...s, u: solveAges(facts, s.c) }),
    (s) => `**L'equazione.** ${ageEquationText(facts, s.c, A, B)}.`,
    [{ error: "CALC.SEGNO_TRASPORTO", apply: (s) => ({ ...s, u: solveAges(facts, s.c, true) }), minor: true }],
  );
  const { quantities, index } = ageQuantities(facts, people, ask);
  return [names, equations, solve, questionPiece(quantities, index, `**Controllo**: oggi ${people.A} ha $${L(a)}$ anni e ${people.B} $${L(b)}$${ageCheck(facts, Number(a.n), Number(b.n))}.`)];
}

/** L'equazione in B, scritta e risolta. */
function ageEquationText([f, g]: readonly [AgeFact, AgeFact], c: readonly [number, number], A: string, B: string): string {
  const [k1, k2] = [slopeOf(f), slopeOf(g)];
  const solved = (k: number, right: number, line: number): string => {
    const value = line === 0 ? `${right}` : right === 0 ? `${-line}` : `${right} ${signed(-line)} = ${right - line}`;
    return `$${k === 1 ? "" : k}${B} = ${value}$${k === 1 ? "" : `, quindi $${B} = ${L(R(right - line, k))}$`}`;
  };
  if (k1 === null || k2 === null) {
    const [total, k, line] = k1 === null ? [c[0], k2 as number, c[1]] : [c[1], k1, c[0]];
    return `Al posto di $${A}$ si mette $${lineLatex(k, B, line)}$: $${lineLatex(k, B, line)} + ${B} = ${total}$, cioè ${solved(k + 1, total, line)}`;
  }
  const [big, small] = k1 > k2 ? [0, 1] as const : [1, 0] as const;
  const [kb, ks] = [Math.max(k1, k2), Math.min(k1, k2)];
  return `$${A}$ è scritto in due modi: $${lineLatex(kb, B, c[big])} = ${lineLatex(ks, B, c[small])}$. Con $${B}$ da una parte e i numeri dall'altra: ${solved(kb - ks, c[small], c[big])}`;
}

/** Le frasi rilette con i numeri trovati, quando parlano di un altro momento. */
function ageCheck(facts: readonly AgeFact[], a: number, b: number): string {
  const parts = facts.flatMap((f) => (f.kind === "ratio" ? [`${f.when === 0 ? "" : `${moment(f.when)} `}$${a + f.when} = ${f.k} \\cdot ${b + f.when}$`] : f.kind === "sum" ? [`${f.when === 0 ? "" : `${moment(f.when)} `}$${a + f.when} + ${b + f.when} = ${f.total}$`] : [`$${a} - ${b} = ${a - b}$`]));
  return `; ${parts.join("; ")}`;
}

/** I dati non bastano: ogni valore possibile è la risposta di chi si ferma al primo caso che funziona. */
const undecided = <S extends Solving>(cases: readonly Rational[], text: string): Part<S> =>
  piece<S>(null, (s) => ({ ...s, answer: "insufficient" }), () => `**Bastano i dati?** No: ${text}. Un caso che funziona non è una dimostrazione.`, cases.map((value) => ({ error: "LOG.DA_UN_ESEMPIO", apply: (s) => ({ ...s, answer: value }) })));

function coinsChain({ x, k, y, ask }: Extract<Model, { form: "coins" }>): Part[] {
  const n = (k + 1) * x + y;
  // Il valore in monete da 50 centesimi: 4x + 2kx + y.
  const halves = (4 + 2 * k) * x + y;
  const kx = `${k === 1 ? "" : k}x`;
  const solve = (coefficient: number, right: number): Rational => R(right, coefficient);
  return [
    namesPiece(`Chiamo $x$ le monete da $2$ euro e $y$ quelle da $50$ centesimi. Quelle da $1$ euro sono $${kx}$.`),
    piece<State>(
      SYSTEMS,
      (s) => s,
      () => `**Le equazioni.** Le monete sono $${n}$: $x + ${kx} + y = ${n}$, quindi $y = ${n} - ${k + 1}x$. Il valore, contato in mezzi euro: $4x + ${2 * k}x + y = ${halves}$.`,
      [{ error: "CALC.SEGNO_TRASPORTO", apply: (s) => ({ ...s, u: solve(3 * k + 5, halves - n), answer: ask === 2 ? null : at([R(1), R(k)], ask).mul(solve(3 * k + 5, halves - n)) }) }],
    ),
    piece<State>(
      FIRST_DEGREE,
      (s) => ({ ...s, u: solve(k + 3, halves - n) }),
      () => `**L'equazione.** Al posto di $y$: $${4 + 2 * k}x + ${n} - ${k + 1}x = ${halves}$, cioè $${k + 3}x = ${halves} - ${n} = ${halves - n}$ e $x = ${x}$.`,
      [{ error: "CALC.SEGNO_TRASPORTO", apply: (s) => ({ ...s, u: solve(k + 3, halves + n) }) }],
    ),
    questionPiece([q("le monete da $2$ euro", (v) => v), q("le monete da $1$ euro", (v) => v.mul(k)), q("le monete da $50$ centesimi", (v) => R(n).sub(v.mul(k + 1)))], ask, `**Controllo**: $${x} + ${k * x} + ${y} = ${n}$ monete, $${2 * x} + ${k * x} + ${L(R(y, 2))} = ${L(R(halves, 2))}$ euro.`),
  ];
}

function digitsChain({ t, u: units, ask }: Extract<Model, { form: "digits" }>): Part[] {
  const [sum, more] = [t + units, 9 * (units - t)];
  const e = units - t;
  const y = (v: Rational): Rational => R(sum).sub(v);
  return [
    namesPiece(`Chiamo $x$ la cifra delle decine e $y$ quella delle unità: il numero vale $10x + y$, quello con le cifre scambiate $10y + x$.`),
    piece<State>(
      SYSTEMS,
      (s) => s,
      () => `**Le equazioni.** $x + y = ${sum}$ e $10y + x = 10x + y ${signed(more)}$. La seconda diventa $9y - 9x = ${more}$, cioè $y - x = ${e}$.`,
    ),
    piece<State>(
      FIRST_DEGREE,
      (s) => ({ ...s, u: R(t) }),
      () => `**L'equazione.** Al posto di $y$ si mette $x ${signed(e)}$: $2x ${signed(e)} = ${sum}$, quindi $2x = ${sum - e}$ e $x = ${t}$. Poi $y = ${sum} - ${t} = ${units}$.`,
    ),
    questionPiece([q("il numero", (v) => v.mul(10).add(y(v))), q("il numero con le cifre scambiate", (v) => y(v).mul(10).add(v)), q("la cifra delle decine", (v) => v), q("la cifra delle unità", y)], ask, `**Controllo**: $${t} + ${units} = ${sum}$ e $${10 * units + t} - ${10 * t + units} = ${more}$.`),
  ];
}

function groupsChain({ ctx, a, b, t, m, p, q: r, ask }: Extract<Model, { form: "groups" }>): Part[] {
  const g = at(GROUPS, ctx);
  const [left, right] = [p * b, r * a];
  const c = (n: number, letter: string): string => `${n === 1 ? "" : n}${letter}`;
  return [
    namesPiece(`Il rapporto $${a} : ${b}$ dice che ${g.first} e ${g.second} sono $${c(a, "t")}$ e $${c(b, "t")}$, con lo stesso $t$: basta una lettera per due quantità.`),
    piece<State>(SYSTEMS, (s) => s, () => `**Le equazioni.** Dopo l'arrivo $\\dfrac{${c(a, "t")} + ${m}}{${c(b, "t")}} = ${r === 1 ? p : `\\dfrac{${p}}{${r}}`}$, cioè $${r === 1 ? `${c(a, "t")} + ${m}` : `${r}(${c(a, "t")} + ${m})`} = ${p === 1 || b === 1 ? c(p * b, "t") : `${p} \\cdot ${c(b, "t")}`}$.`),
    piece<State>(
      FIRST_DEGREE,
      (s) => ({ ...s, u: R(r * m, left - right) }),
      () => `**L'equazione.** $${c(right, "t")} + ${r * m} = ${c(left, "t")}$, quindi $${r * m} = ${c(left, "t")} - ${c(right, "t")} = ${c(left - right, "t")}$ e $t = ${t}$.`,
      [{ error: "CALC.SEGNO_TRASPORTO", apply: (s) => ({ ...s, u: R(r * m, left + right) }) }],
    ),
    questionPiece(
      [q(`il numero ${g.firstOf} all'inizio`, (v) => v.mul(a)), q(`il numero ${g.secondOf}`, (v) => v.mul(b)), q(`il numero ${g.firstOf} alla fine`, (v) => v.mul(a).add(m)), q("quanti sono in tutto alla fine", (v) => v.mul(a + b).add(m)), q("il valore di $t$", (v) => v)],
      ask,
      `**Controllo**: $${a * t} : ${b * t}$ è $${a} : ${b}$, e $${a * t + m} : ${b * t}$ è $${p} : ${r}$.`,
    ),
  ];
}

/** Due spese: lo stato tiene il secondo prezzo e poi il primo. */
interface PriceState extends Solving {
  readonly y: Rational | null;
  readonly x: Rational | null;
}
const spend = ([a, b]: readonly [number, number], x: Rational, y: Rational): Rational => x.mul(a).add(y.mul(b));
const twoTerms = ([a, b]: readonly [number, number]): string => `${a === 1 ? "" : a}x + ${b === 1 ? "" : b}y`;

function basketChain({ ctx, first, second, m, x, y, ask }: Extract<Model, { form: "basket" }>, trap: boolean): Part<PriceState>[] {
  const [one, two] = at(GOODS, ctx);
  const [c1, c2] = [spend(first, x, y), spend(second, x, y)];
  const [a, b] = first;
  // m volte la prima spesa: resta solo il secondo articolo.
  const delta = second[1] - m * b;
  const big = c1.mul(m);
  const subtraction = delta > 0 ? `${L(c2)} - ${L(big)}` : `${L(big)} - ${L(c2)}`;
  const dy = Math.abs(delta) === 1 ? "y" : `${Math.abs(delta)}y`;
  const X = (s: PriceState): Rational => s.x as Rational;
  const Y = (s: PriceState): Rational => s.y as Rational;
  const quantities: Quantity<PriceState>[] = [
    { name: `il prezzo di ${one.one}`, of: X },
    { name: `il prezzo di ${two.one}`, of: Y },
    { name: `il prezzo di ${one.one} e ${two.one} insieme`, of: (s) => X(s).add(Y(s)) },
    { name: "la differenza tra i due prezzi", of: (s) => X(s).sub(Y(s)).abs() },
  ];
  return [
    namesPiece<PriceState>(`$x$ è il prezzo di ${one.one} e $y$ quello di ${two.one}, in euro: $${twoTerms(first)} = ${L(c1)}$ e $${twoTerms(second)} = ${L(c2)}$.`, trap),
    piece<PriceState>(
      SYSTEMS,
      (s) => ({ ...s, y: c2.sub(big).div(delta) }),
      () => `**Il confronto.** ${m === 1 ? "Le due spese hanno lo stesso numero" : `Si moltiplica per $${m}$ la prima: $${twoTerms([m * a, m * b])} = ${L(big)}$. Ora le due spese hanno lo stesso numero`} di ${one.many}: togliendo una dall'altra resta $${dy} = ${subtraction} = ${L(y.mul(Math.abs(delta)))}$${Math.abs(delta) === 1 ? "" : `, quindi $y = ${L(y)}$`}.`,
    ),
    piece<PriceState>(
      FIRST_DEGREE,
      (s) => ({ ...s, x: c1.sub(Y(s).mul(b)).div(a) }),
      () => `**L'altro prezzo.** Nella prima spesa: $${a === 1 ? "" : a}x = ${L(c1)} - ${L(y.mul(b))} = ${L(x.mul(a))}$${a === 1 ? "" : `, quindi $x = ${L(x)}$`}.`,
      [{ error: "CALC.SEGNO_TRASPORTO", apply: (s) => ({ ...s, x: c1.add(Y(s).mul(b)).div(a) }) }],
    ),
    questionPiece(quantities, ask, `**Controllo** sulla seconda spesa: $${second[0]} \\cdot ${L(x)} + ${second[1]} \\cdot ${L(y)} = ${L(c2)}$.`),
  ];
}

function sameBasketChain({ ctx, first, second, x, y, ask, cases }: Extract<Model, { form: "sameBasket" }>): Part<PriceState>[] {
  const [one, two] = at(GOODS, ctx);
  const [c1, c2] = [spend(first, x, y), spend(second, x, y)];
  const ratio = R(second[0], first[0]);
  const asked = ask === 0 ? one : two;
  const other = (value: Rational): Rational => (ask === 0 ? c1.sub(value.mul(first[0])).div(first[1]) : c1.sub(value.mul(first[1])).div(first[0]));
  const [v, w] = [at(cases, 0), at(cases, 1)];
  const case_ = (value: Rational): string => `$${ask === 0 ? "x" : "y"} = ${L(value)}$ con $${ask === 0 ? "y" : "x"} = ${showPrice(other(value))}$`;
  return [
    namesPiece<PriceState>(`$x$ è il prezzo di ${one.one} e $y$ quello di ${two.one}, in euro: $${twoTerms(first)} = ${L(c1)}$ e $${twoTerms(second)} = ${L(c2)}$.`),
    undecided<PriceState>(cases, `la seconda spesa è la prima moltiplicata per $${ratio.isInteger() ? L(ratio) : `\\dfrac{${ratio.n}}{${ratio.d}}`}$, quantità e totale, quindi non dice niente di nuovo. Il prezzo di ${asked.one} può essere ${case_(v)}, ma anche ${case_(w)}`),
  ];
}
const showPrice = (value: Rational): string => (isTidy(value, 3) ? L(value) : `\\dfrac{${value.n}}{${value.d}}`);

const bundleRows = ({ s, first }: Extract<Model, { form: "bundle" }>): readonly (readonly number[])[] => [first, first.map((n) => s - n)];
const dot = (row: readonly number[], prices: readonly Rational[]): Rational => row.reduce((sum, n, i) => sum.add(at(prices, i).mul(n)), R(0));
const three = (row: readonly number[]): string => ["x", "y", "z"].map((l, i) => `${row[i] === 1 ? "" : row[i]}${l}`).join(" + ");

function bundleChain(model: Extract<Model, { form: "bundle" }>): Part[] {
  const { ctx, s, prices, cases } = model;
  const goods = at(GOODS, ctx);
  const [r1, r2] = bundleRows(model) as [readonly number[], readonly number[]];
  const [c1, c2] = [dot(r1, prices), dot(r2, prices)];
  const names = namesPiece<State>(`$x$, $y$ e $z$ sono i prezzi di ${goods[0].one}, ${goods[1].one} e ${goods[2].one}: $${three(r1)} = ${L(c1)}$ e $${three(r2)} = ${L(c2)}$. Tre incognite e due equazioni.`, cases === null);
  if (cases !== null) {
    const together = c1.add(c2).div(s);
    return [names, undecided<State>(cases, `sommando le due spese si trova $x + y + z = ${L(together)}$, il prezzo dei tre insieme, ma con due equazioni i tre prezzi non si separano. Il prezzo di ${goods[1].one} può essere $${L(at(cases, 0))}$, ma anche $${L(at(cases, 1))}$`)];
  }
  return [
    names,
    piece<State>(SYSTEMS, (state) => ({ ...state, u: c1.add(c2) }), () => `**Il confronto.** I tre prezzi non si possono trovare, ma non servono: sommando le due spese si ha lo stesso numero di ogni articolo, $${s}x + ${s}y + ${s}z = ${L(c1)} + ${L(c2)} = ${L(c1.add(c2))}$.`),
    questionPiece(
      [
        q("il prezzo di uno di ognuno, cioè $x + y + z$, che si trova dividendo", (v) => v.div(s)),
        q("tutte e due le spese", (v) => v),
        q(`il prezzo di $${s / 2}$ di ognuno`, (v) => v.div(2)),
        q("il prezzo medio di un articolo", (v) => v.div(3 * s)),
      ],
      0,
      `**Controllo**: $${s} \\cdot ${L(c1.add(c2).div(s))} = ${L(c1.add(c2))}$.`,
    ),
  ];
}

// ───────────────────────────── secondo grado ─────────────────────────────

/** Le due soluzioni dell'equazione, prima quella che va bene. */
interface RootState extends State {
  readonly roots: readonly [number, number];
}

const quadraticLatex = (b: number, c: number, x: string): string => `${x}^2${b === 0 ? "" : ` ${b < 0 ? "-" : "+"} ${Math.abs(b) === 1 ? "" : Math.abs(b)}${x}`} ${signed(c)} = 0`;

/** La parte uguale in tutte le forme di secondo grado: formula, controllo sul testo, domanda. */
function secondDegree(letter: string, good: number, bad: number, text: string, forbidden: string, quantities: readonly Quantity<RootState>[], ask: number, check: string): Part<RootState>[] {
  const [b, c] = [-(good + bad), good * bad];
  const delta = b * b - 4 * c;
  const root = Math.abs(good - bad);
  return [
    piece<RootState>(
      SECOND_DEGREE,
      (s) => ({ ...s, roots: [good, bad] }),
      () => `**L'equazione di secondo grado.** ${text} $${quadraticLatex(b, c, letter)}$. $\\Delta = ${delta} = ${root}^2$, quindi $${letter} = \\dfrac{${b === 0 ? "" : -b} \\pm ${root}}{2}$: $${letter} = ${Math.max(good, bad)}$ oppure $${letter} = ${Math.min(good, bad)}$.`,
      // b al posto di −b: le soluzioni cambiano segno, e si tiene quella positiva.
      [{ error: "ALG.FORMULA_RISOLUTIVA", apply: (s) => (bad < 0 ? { ...s, roots: [-bad, -good] } : null), minor: true }],
    ),
    piece<RootState>(
      SYSTEMS,
      (s) => ({ ...s, u: R(s.roots[0]) }),
      () => `**Il controllo sul testo.** ${forbidden}: resta $${letter} = ${good}$.`,
      [{ error: "COND.SOLUZIONI_ESTRANEE", apply: (s) => ({ ...s, u: R(s.roots[1]) }) }],
    ),
    questionPiece(quantities, ask, check),
  ];
}

const rq = (name: string, of: (x: Rational) => Rational | null): Quantity<RootState> => ({ name, of: (s) => of(s.u as Rational) });
const over = (n: number) => (v: Rational): Rational | null => (v.isZero() ? null : R(n).div(v));
const shift = (letter: string, n: number): string => (n === 0 ? letter : `(${letter} ${signed(n)})`);

function productChain({ people, b, d, t, ask }: Extract<Model, { form: "product" }>): Part<RootState>[] {
  const [a, B] = [b + d, people.B.charAt(0)];
  const product = (a + t) * (b + t);
  const other: Who = ask.who === "A" ? "B" : "A";
  const asks: AgeAsk[] = [ask, { who: other, when: ask.when }, ...(t === 0 ? [] : [ask.who, other].map((who): AgeAsk => ({ who, when: ask.when === 0 ? t : 0 })))];
  const bad = -(b + d + 2 * t);
  return [
    namesPiece(`$${B}$ è l'età di ${people.B} oggi. ${people.A} oggi ha $${B} + ${d}$ anni; ${moment(t)} ${t === 0 ? "hanno" : t > 0 ? "avranno" : "avevano"} $${B} ${signed(d + t)}$ e $${B} ${signed(t)}$ anni.`),
    ...secondDegree(B, b, bad, `$${shift(B, d + t)}${shift(B, t)} = ${product}$, cioè`, `$${bad}$ non può essere un'età`, asks.map((x) => rq(askText(x, people), (v) => v.add(x.who === "A" ? d : 0).add(x.when))), 0, `**Controllo**: ${moment(t)} $${a + t} \\cdot ${b + t} = ${product}$.`),
  ];
}

function rectangleChain({ form, p, q: w, x, ask }: Extract<Model, { form: "path" | "box" }>): Part<RootState>[] {
  const s = form === "path" ? 1 : -1;
  const [P, Q] = [p + 2 * s * x, w + 2 * s * x];
  const area = P * Q;
  const bad = form === "path" ? -((p + w) / 2) - x : (p + w) / 2 - x;
  const op = s > 0 ? "+" : "-";
  const side = (n: number) => (v: Rational): Rational => v.mul(2 * s).add(n);
  const expanded = `4x^2 ${op} ${2 * (p + w)}x + ${p * w} = ${area}`;
  return [
    namesPiece(form === "path" ? `$x$ è la larghezza del vialetto, in metri. Il vialetto c'è da tutte e due le parti: i lati esterni sono $${p} + 2x$ e $${w} + 2x$.` : `$x$ è il lato dei quadrati tagliati, in centimetri. Se ne taglia uno a ogni estremo: i lati del fondo sono $${p} - 2x$ e $${w} - 2x$.`),
    ...secondDegree(
      "x", x, bad, `$(${p} ${op} 2x)(${w} ${op} 2x) = ${area}$, cioè $${expanded}$. Si porta tutto a sinistra e si divide per $4$:`,
      form === "path" ? `$${bad}$ non può essere una larghezza` : `Con $x = ${bad}$ il lato $${w} - 2x$ del fondo sarebbe $${w - 2 * bad}$, impossibile`,
      form === "path"
        ? [rq("la larghezza del vialetto", (v) => v), rq("il lato esterno più lungo", side(p)), rq("il lato esterno più corto", side(w)), rq("di quanto aumenta ogni lato", (v) => v.mul(2))]
        : [rq("il lato dei quadrati", (v) => v), rq("il lato più lungo del fondo", side(p)), rq("il lato più corto del fondo", side(w)), rq("di quanto diminuisce ogni lato", (v) => v.mul(2))],
      ask,
      `**Controllo**: $${P} \\cdot ${Q} = ${area}$.`,
    ),
  ];
}

const splitTotal = ({ n, r, e }: Extract<Model, { form: "split" }>): number => (e * n * (n - r)) / r;

function splitChain(model: Extract<Model, { form: "split" }>): Part<RootState>[] {
  const { n, r, e, ask } = model;
  const total = splitTotal(model);
  return [
    namesPiece(`$n$ è il numero degli amici all'inizio: ognuno doveva pagare $\\dfrac{${total}}{n}$ euro. Quelli che partono sono $n - ${r}$ e pagano $\\dfrac{${total}}{n - ${r}}$ euro.`),
    ...secondDegree(
      "n", n, r - n, `$\\dfrac{${total}}{n - ${r}} = \\dfrac{${total}}{n} + ${e}$. Si moltiplica tutto per $n(n - ${r})$: $${total}n = ${total}(n - ${r}) + ${e === 1 ? "" : e}n(n - ${r})$, cioè`, `$${r - n}$ non può essere un numero di persone`,
      [rq("quanti erano gli amici all'inizio", (v) => v), rq("quanti amici partono", (v) => v.sub(r)), rq("la quota all'inizio", over(total)), rq("la quota alla fine", (v) => over(total)(v.sub(r)))],
      ask,
      `**Controllo**: $${total} : ${n} = ${L(R(total, n))}$ e $${total} : ${n - r} = ${L(R(total, n - r))}$, cioè $${e}$ in più.`,
    ),
  ];
}

const tripLength = ({ v, w, h }: Extract<Model, { form: "trip" }>): number => (h * v * (v + w)) / w;

function tripChain(model: Extract<Model, { form: "trip" }>): Part<RootState>[] {
  const { v, w, h, ask } = model;
  const length = tripLength(model);
  return [
    namesPiece(`$v$ è la velocità, in km/h. Il tempo è la strada divisa per la velocità: $\\dfrac{${length}}{v}$ ore, e $\\dfrac{${length}}{v + ${w}}$ andando più veloce.`),
    ...secondDegree(
      "v", v, -(v + w), `$\\dfrac{${length}}{v} = \\dfrac{${length}}{v + ${w}} + ${h}$. Si moltiplica tutto per $v(v + ${w})$: $${length}(v + ${w}) = ${length}v + ${h === 1 ? "" : h}v(v + ${w})$, cioè`, `$${-(v + w)}$ non può essere una velocità`,
      [rq("la velocità", (s) => s), rq("la velocità aumentata", (s) => s.add(w)), rq("il tempo impiegato", over(length)), rq("il tempo andando più veloce", (s) => over(length)(s.add(w)))],
      ask,
      `**Controllo**: $${length} : ${v} = ${L(R(length, v))}$ ore, $${length} : ${v + w} = ${L(R(length, v + w))}$ ore.`,
    ),
  ];
}

// ───────────────────────────── «che cosa si può dedurre» ─────────────────────────────

const VERDICTS: readonly Deducible[] = ["ages", "difference", "sum", "older", "nothing"];
const VERDICT_TEXT: Readonly<Record<Deducible, string>> = {
  ages: "quanti anni ha ognuno dei due",
  difference: "chi ha più anni e quanti in più, ma non le due età",
  sum: "la somma delle due età, ma non le due età",
  older: "chi ha più anni, ma non quanti in più",
  nothing: "non si può dire né chi ha più anni né la somma delle due età: servono altri dati",
};
const CLAIMS: Readonly<Record<Deducible, readonly (keyof Knowledge)[]>> = { ages: ["ages", "sum", "difference", "older"], difference: ["difference", "older"], sum: ["sum"], older: ["older"], nothing: [] };

/** Dice troppo (vero in un caso solo) o troppo poco (i dati bastano per di più)? */
const verdictError = (option: Deducible, truth: Deducible): ErrorCode => (CLAIMS[option].every((claim) => CLAIMS[truth].includes(claim)) ? "LOG.DATI_INSUFFICIENTI" : "LOG.DA_UN_ESEMPIO");

/** Due casi possibili che mostrano che cosa cambia. */
function contrast(facts: readonly AgeFact[], what: Deducible): readonly [readonly [number, number], readonly [number, number]] | null {
  const pairs = possibleAges(facts, 48).filter(([a, b]) => a !== b && Math.min(a, b) >= 4);
  const first = pairs[Math.floor(pairs.length / 3)];
  if (!first) return null;
  const differs = ([a, b]: readonly [number, number]): boolean => {
    const opposite = Math.sign(a - b) !== Math.sign(first[0] - first[1]);
    return what === "sum" || what === "nothing" ? opposite && (what === "sum" || a + b !== first[0] + first[1]) : a !== first[0] && (what !== "older" || a - b !== first[0] - first[1]);
  };
  const second = pairs.slice(Math.floor(pairs.length / 3)).find(differs) ?? pairs.find(differs);
  return second ? [first, second] : null;
}

function verdictDraft({ people, facts, what, why }: Extract<Model, { form: "verdict" }>): ExerciseDraft {
  const [A, B] = [people.A, people.B];
  const pair = what === "ages" ? null : contrast(facts, what);
  const example = pair ? ` Possono avere $${pair[0][0]}$ e $${pair[0][1]}$ anni, oppure $${pair[1][0]}$ e $${pair[1][1]}$: tutte e due le frasi restano vere.` : "";
  const third = usesThird(facts) ? `, $${people.C.charAt(0)}$ quella di ${people.C}` : "";
  const steps = [
    { text: `**Le incognite.** $${A.charAt(0)}$ e $${B.charAt(0)}$ sono le età di ${A} e di ${B} oggi${third}.` },
    { text: `**Le equazioni.** Prima frase: ${factEquation(facts[0], people)}. Seconda frase: ${factEquation(facts[1], people)}.` },
    { text: `**Che cosa si deduce.** ${why}.${example} ${what === "nothing" ? upper(VERDICT_TEXT[what]) : `Si può dedurre ${VERDICT_TEXT[what]}`}.` },
  ];
  const wrong: ExpectedWrong<string>[] = VERDICTS.filter((v) => v !== what).map((v) => ({ error: verdictError(v, what), value: VERDICT_TEXT[v], step: steps.length }));
  return {
    prompt: `${factsText(facts, people)} Che cosa si può dedurre sulle età di ${A} e di ${B}?`,
    answer: { kind: "choice", correct: VERDICT_TEXT[what], wrong },
    steps,
    hints: ["Dai un nome a ogni età e scrivi le due frasi come relazioni. Dicono due cose diverse o la stessa?", "Cerca due coppie di età che rendano vere tutte e due le frasi. Che cosa resta uguale: la somma, la differenza, chi ha più anni?"],
  };
}

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

const naturals = (max: number) => (v: Rational): boolean => v.sign() > 0 && v.isInteger() && v.cmp(max) <= 0;
const prices = (max: number) => (v: Rational): boolean => v.sign() > 0 && isTidy(v, 2) && v.cmp(max) <= 0;
/** Al livello 5 la soluzione vietata può essere negativa. */
const signedValue = (digits: number) => (v: Rational): boolean => !v.isZero() && isTidy(v, digits) && v.abs().cmp(2000) <= 0;

function compositeOf(level: Level, model: Exclude<Model, { form: "verdict" }>): Composite<Value> | null {
  const trap = level === 4;
  const roots: RootState = { ...START, roots: [0, 0] };
  const pricing: PriceState = { x: null, y: null, answer: null };
  switch (model.form) {
    case "consecutive":
      return solveProblem(START, consecutiveChain(model), naturals(400));
    case "share":
      return solveProblem(START, shareChain(model), naturals(400));
    case "surcharge":
      return solveProblem(START, surchargeChain(model), prices(60));
    case "ages":
      return solveProblem<AgeState>({ ...START, c: [0, 0] }, agesChain(model, trap), naturals(110));
    case "coins":
      return solveProblem(START, coinsChain(model), naturals(200));
    case "digits":
      return solveProblem(START, digitsChain(model), naturals(99));
    case "groups":
      return solveProblem(START, groupsChain(model), naturals(400));
    case "basket":
      return solveProblem(pricing, basketChain(model, trap), prices(80));
    case "sameBasket":
      return solveProblem(pricing, sameBasketChain(model), prices(80));
    case "bundle":
      return solveProblem(START, bundleChain(model), prices(300));
    case "product":
      return solveProblem(roots, productChain(model), signedValue(0));
    case "path":
    case "box":
      return solveProblem(roots, rectangleChain(model), signedValue(0));
    case "split":
      return solveProblem(roots, splitChain(model), signedValue(2));
    case "trip":
      return solveProblem(roots, tripChain(model), signedValue(2));
  }
}

const FORMS: Readonly<Record<2 | 3 | 4 | 5, readonly Form[]>> = {
  2: ["consecutive", "share", "share", "surcharge", "surcharge", "ages", "ages"],
  3: ["ages", "ages", "ages", "coins", "digits", "groups", "groups", "basket"],
  4: ["ages", "ages", "ages", "verdict", "verdict", "verdict", "verdict", "basket", "basket", "sameBasket", "bundle", "bundle"],
  5: ["product", "product", "path", "box", "split", "split", "trip", "trip"],
};
const COMBOS: Readonly<Record<2 | 3 | 4, readonly AgeCombo[]>> = {
  2: ["diff+ratio"],
  3: ["ratio+ratio", "ratio+ratio", "sum+ratio"],
  4: ["sum+ratio", "sum+diff", "diff+ratio", "ratio+ratio"],
};

/** Le scelte che pesano sulle risposte: si estraggono una volta sola, come la forma. */
interface Plan {
  readonly form: Form;
  /** Il verdetto giusto. */
  readonly what: Deducible;
  /** I dati non bastano (età e tre articoli, livello 4). */
  readonly undecided: boolean;
}
const drawPlan = (level: Level, rng: Rng_): Plan => ({ form: rng.pick(FORMS[level as 2 | 3 | 4 | 5]), what: rng.pick(VERDICTS), undecided: rng.int(1, 5) <= 2 });
const half = (rng: Rng_, low: number, high: number): Rational => R(rng.int(2 * low, 2 * high), 2);
/** Quattro valori possibili diversi: sono le opzioni sbagliate quando i dati non bastano. */
const pickCases = <T>(rng: Rng_, values: readonly T[]): readonly T[] | null => (values.length < TOL_WRONG ? null : rng.sample(values, TOL_WRONG));

function buildForm(level: Level, { form, what, undecided: open }: Plan, rng: Rng_): Model | null {
  switch (form) {
    case "consecutive": {
      const [n, step] = [rng.pick([3, 3, 5] as const), rng.pick([1, 2] as const)];
      return { form, x: rng.int(3, 60), n, step, ask: rng.pick([1, 2] as const) };
    }
    case "share": {
      const [k, d] = [rng.int(2, 4), rng.intExcept(-12, 12, [0])];
      const x = rng.int(6, 40);
      return k * x + d > x ? { form, people: drawPeople(rng), ctx: rng.int(0, SHARES.length - 1), x, k, d, ask: rng.int(0, 2) } : null;
    }
    case "surcharge": {
      const ctx = rng.int(0, GOODS.length - 1);
      const [d, x] = [half(rng, 0.5, 5), half(rng, 1, at(TOP_PRICE, ctx))];
      return x.add(d).cmp(at(TOP_PRICE, ctx) + 1) <= 0 ? { form, ctx, a: rng.int(2, 6), b: rng.int(2, 6), d, x, ask: rng.int(0, 2) } : null;
    }
    case "ages": {
      const people = drawPeople(rng);
      if (level === 4 && open) {
        const { facts } = drawFacts(rng, rng.pick(["sum", "sum", "difference"] as const));
        const who: Who = rng.pick(["A", "B"] as const);
        const values = [...new Set(possibleAges(facts, 60).filter(([a, b]) => Math.min(a, b) >= 5).map(([a, b]) => (who === "A" ? a : b)))].filter((n) => n <= 48);
        const cases = usesThird(facts) ? null : pickCases(rng, values);
        return cases ? { form, people, facts, ask: { who, when: 0 }, cases } : null;
      }
      const combo = rng.pick(COMBOS[level as 2 | 3 | 4]);
      const pair = drawAgePair(rng, combo, level < 4);
      if (!pair) return null;
      const whens = pair.facts.map((f) => (f.kind === "ratio" || f.kind === "sum" ? f.when : 0)).filter((t) => t !== 0);
      const when = rng.bool() ? 0 : rng.pick([0, ...whens]);
      return { form, people, facts: pair.facts, ask: { who: rng.pick(["A", "B", "B"] as const), when }, cases: null };
    }
    case "verdict": {
      const people = drawPeople(rng);
      if (what !== "ages") {
        const { facts, why } = drawFacts(rng, what);
        return { form, people, facts, what, why: why(people) };
      }
      const pair = drawAgePair(rng, rng.pick(COMBOS[4]), false);
      if (!pair || pair.a > 45) return null;
      const [A, B] = [people.A.charAt(0), people.B.charAt(0)];
      return { form, people, facts: pair.facts, what, why: `Sono due equazioni diverse, e basta sostituire: $${B} = ${pair.b}$ e $${A} = ${pair.a}$. È l'unico caso possibile` };
    }
    case "coins":
      return { form, x: rng.int(2, 15), k: rng.int(2, 4), y: rng.int(2, 24), ask: rng.int(0, 2) };
    case "digits": {
      const [t, u_] = [rng.int(1, 9), rng.int(1, 9)];
      return t !== u_ ? { form, t, u: u_, ask: 0 } : null;
    }
    case "groups": {
      const [a, b] = [rng.int(1, 5), rng.int(1, 5)];
      const [t, m] = [rng.int(2, 12), rng.int(2, 20)];
      const g = gcd(a * t + m, b * t);
      const [p, r] = [(a * t + m) / g, (b * t) / g];
      return gcd(a, b) === 1 && a !== b && p !== r && p <= 5 && r <= 5 ? { form, ctx: rng.int(0, GROUPS.length - 1), a, b, t, m, p, q: r, ask: rng.int(0, 3) } : null;
    }
    case "basket": {
      const first = [rng.int(1, 4), rng.int(1, 4)] as const;
      const m = rng.int(level === 4 ? 2 : 1, 3);
      // Al livello 4 la seconda spesa somiglia a un multiplo della prima, ma non lo è.
      const delta = level === 4 ? rng.pick([1, 1, 2, -1]) : rng.intExcept(-3, 3, [0]);
      const second = [m * first[0], m * first[1] + delta] as const;
      const ctx = rng.int(0, GOODS.length - 1);
      const [x, y] = [half(rng, 1, at(TOP_PRICE, ctx)), half(rng, 1, at(TOP_PRICE, ctx))];
      return second[1] >= 1 && !x.eq(y) && first[0] + first[1] >= 3 ? { form, ctx, first, second, m, x, y, ask: rng.int(0, 2) } : null;
    }
    case "sameBasket": {
      const [a, b] = [rng.int(1, 4), rng.int(1, 4)];
      const [p, r] = rng.pick([[2, 1], [3, 1], [3, 2]] as const);
      const [first, second] = [[r * a, r * b], [p * a, p * b]] as const;
      const ctx = rng.int(0, GOODS.length - 1);
      const [x, y] = [half(rng, 1, at(TOP_PRICE, ctx)), half(rng, 1, at(TOP_PRICE, ctx))];
      const ask = rng.pick([0, 1] as const);
      const total = spend(first, x, y);
      // Prezzi possibili a mezzi euro, con l'altro prezzo positivo e di al più due cifre decimali.
      const values = Array.from({ length: 2 * at(TOP_PRICE, ctx) + 2 }, (_, i) => R(i + 1, 2)).filter((v) => {
        const other = total.sub(v.mul(first[ask])).div(first[ask === 0 ? 1 : 0]);
        return other.sign() > 0 && isTidy(other, 2);
      });
      const cases = pickCases(rng, values);
      return cases && first[0] + first[1] >= 3 && first[0] !== first[1] ? { form, ctx, first, second, x, y, ask, cases } : null;
    }
    case "bundle": {
      const s = rng.pick([4, 4, 6] as const);
      const first = [rng.int(1, s - 1), rng.int(1, s - 1), rng.int(1, s - 1)] as const;
      const ctx = rng.int(0, GOODS.length - 1);
      const top = at(TOP_PRICE, ctx);
      const list = [half(rng, 1, top), half(rng, 1, top), half(rng, 1, top)] as const;
      if (new Set(first).size < 2) return null;
      const model = { form, ctx, s, first, prices: list, cases: null } as const;
      if (!open) return model;
      // Un prezzo solo: i valori possibili del secondo articolo. Se è determinato (le altre due quantità in rapporto 1 : 1), si estrae di nuovo.
      const [d1, d2, d3] = nullVector(model);
      if (d2 === 0) return null;
      const values = Array.from({ length: 2 * top + 2 }, (_, i) => R(i + 1, 2)).filter((v) => {
        const k = v.sub(list[1]).div(d2);
        return [list[0].add(k.mul(d1)), list[2].add(k.mul(d3))].every((price) => price.sign() > 0);
      });
      const cases = pickCases(rng, values);
      return cases ? { ...model, cases } : null;
    }
    case "product": {
      const [b, d, t] = [rng.int(3, 24), rng.int(2, 25), rng.pick([0, rng.int(2, 9), rng.int(2, 9), -rng.int(2, 6)])];
      const product = (b + t) * (b + d + t);
      const ask: AgeAsk = { who: rng.pick(["A", "B", "B"] as const), when: rng.pick([0, 0, t]) };
      return b + t >= 2 && product <= 900 && d + 2 * t !== 0 ? { form, people: drawPeople(rng), b, d, t, ask } : null;
    }
    case "path":
    case "box": {
      const [p, w] = [rng.int(form === "path" ? 5 : 12, form === "path" ? 24 : 40), rng.int(form === "path" ? 4 : 8, form === "path" ? 20 : 30)];
      const x = rng.int(1, form === "path" ? 5 : 8);
      return p > w && (p + w) % 2 === 0 && (form === "path" || w - 2 * x >= 2) ? { form, p, q: w, x, ask: rng.pick([0, 0, 1]) } : null;
    }
    case "split": {
      const [n, r, e] = [rng.int(5, 30), rng.int(1, 6), rng.int(1, 12)];
      const total = (e * n * (n - r)) / r;
      return r >= 2 && n - r >= 3 && Number.isInteger(total) && total <= 1500 && total % 5 === 0 ? { form, n, r, e, ask: rng.pick([0, 0, 1, 2, 3]) } : null;
    }
    case "trip": {
      const ctx = rng.int(0, TRIPS.length - 1);
      const trip = at(TRIPS, ctx);
      const [v, w, h] = [rng.pick<number>(trip.speeds), rng.pick<number>(trip.more), rng.int(1, 3)];
      const length = (h * v * (v + w)) / w;
      return Number.isInteger(length) && length <= trip.max && length >= v ? { form, ctx, v, w, h, ask: rng.pick([0, 0, 1, 2, 3]) } : null;
    }
  }
}

/** Il prodotto vettoriale delle due righe: come cambiano i tre prezzi lasciando uguali le due spese. */
function nullVector(model: Extract<Model, { form: "bundle" }>): readonly [number, number, number] {
  const [r, s] = bundleRows(model) as [readonly number[], readonly number[]];
  const minor = (i: number, j: number): number => at(r, i) * at(s, j) - at(r, j) * at(s, i);
  return [minor(1, 2), minor(2, 0), minor(0, 1)];
}

/** Forma e verdetto si scelgono una volta sola: le estrazioni si ripetono dentro, così i pesi restano quelli. */
function buildModel(level: Level, rng: Rng_): { readonly model: Model; readonly composite: Composite<Value> | null } {
  const plan = drawPlan(level, rng);
  for (;;) {
    const model = buildForm(level, plan, rng);
    if (!model) continue;
    if (model.form === "verdict") return { model, composite: null };
    const composite = compositeOf(level, model);
    if (composite && composite.wrong.length >= (level >= 4 ? TOL_WRONG : 3)) return { model, composite };
  }
}

// ───────────────────────────── testo e indizi ─────────────────────────────

/** «Quanti anni ha Luca oggi?»; al livello 4 «Oggi Luca ha, in anni:». */
function ageQuestion({ who, when }: AgeAsk, people: People, level: Level): string {
  const name = people[who];
  const verb = when === 0 ? "ha" : when > 0 ? "avrà" : "aveva";
  return level === 4 ? `${startMoment(when)} ${name} ${verb}, in anni:` : `Quanti anni ${verb} ${name} ${moment(when)}? ${ONLY_NUMBER}`;
}

function promptOf(level: Level, model: Exclude<Model, { form: "verdict" }>): string {
  switch (model.form) {
    case "consecutive": {
      const { x, n, step, ask } = model;
      const kind = step === 1 ? "numeri interi consecutivi" : `numeri ${x % 2 === 0 ? "pari" : "dispari"} consecutivi`;
      return `La somma di $${n}$ ${kind} è $${n * x + (step * n * (n - 1)) / 2}$. Qual è ${ask === 1 ? "quello di mezzo" : "il più grande"}? ${ONLY_NUMBER}`;
    }
    case "share": {
      const { people: { A, B }, ctx, x, k, d, ask } = model;
      const { many, how, those } = at(SHARES, ctx);
      const question = at([`${how} ${many} ha ${B}?`, `${how} ${many} ha ${A}?`, `${how} ${many} ha ${A} più di ${B}?`], ask);
      return `${A} e ${B} hanno insieme $${(k + 1) * x + d}$ ${many}. ${A} ne ha $${Math.abs(d)}$ in ${d > 0 ? "più" : "meno"} ${multiple(k).replace("il ", "del ")} di ${those} di ${B}. ${question} ${ONLY_NUMBER}`;
    }
    case "surcharge": {
      const { ctx, a, b, d, x, ask } = model;
      const [first, second] = at(GOODS, ctx);
      const asked = at([second.one, first.one, `${first.one} e ${second.one} insieme`], ask);
      return `${upper(first.one)} costa $${L(d)}$ euro più di ${second.one}. In tutto ${count(a, first)} e ${count(b, second)} costano $${L(x.add(d).mul(a).add(x.mul(b)))}$ euro. Quanto ${ask === 2 ? "costano" : "costa"} ${asked}, in euro? ${ONLY_NUMBER}`;
    }
    case "ages":
      return `${factsText(model.facts, model.people)} ${ageQuestion(model.ask, model.people, level)}`;
    case "coins": {
      const { x, k, y, ask } = model;
      return `In un salvadanaio ci sono $${(k + 1) * x + y}$ monete, da $2$ euro, da $1$ euro e da $50$ centesimi: in tutto $${L(R((4 + 2 * k) * x + y, 2))}$ euro. Quelle da $1$ euro sono ${multiple(k)} di quelle da $2$ euro. Quante sono le monete da ${at(["$2$ euro", "$1$ euro", "$50$ centesimi"], ask)}? ${ONLY_NUMBER}`;
    }
    case "digits": {
      const { t, u: units } = model;
      const more = 9 * (units - t);
      return `Un numero di due cifre ha per somma delle cifre $${t + units}$. Scambiando le due cifre il numero ${more > 0 ? "aumenta" : "diminuisce"} di $${Math.abs(more)}$. Qual è il numero? ${ONLY_NUMBER}`;
    }
    case "groups": {
      const { ctx, a, b, m, p, q: r, ask } = model;
      const g = at(GROUPS, ctx);
      const question = at([`Quanti erano ${ctx === 0 ? "i ragazzi" : ctx === 1 ? "gli uomini" : "i pesci rossi"} all'inizio?`, ctx === 2 ? "Quanti sono i pesci neri?" : `Quante sono le ${g.second}?`, `Quanti sono ora ${ctx === 0 ? "i ragazzi" : ctx === 1 ? "gli uomini" : "i pesci rossi"}?`, `Quanti sono ora in tutto?`], ask);
      return `${g.place} ${g.first} e ${g.second} sono in rapporto $${a} : ${b}$. ${g.arrive} altri $${m}$ ${g.first} e il rapporto diventa $${p} : ${r}$. ${question} ${ONLY_NUMBER}`;
    }
    case "basket":
    case "sameBasket": {
      const { ctx, first, second, x, y, ask } = model;
      const [one, two] = at(GOODS, ctx);
      const asked = at([one.one, two.one, `${one.one} e ${two.one} insieme`], ask);
      const verb = ask === 2 ? "costano" : "costa";
      const question = level === 4 ? `${upper(asked)} ${verb}, in euro:` : `Quanto ${verb} ${asked}, in euro? ${ONLY_NUMBER}`;
      return `${upper(count(first[0], one))} e ${count(first[1], two)} costano $${L(spend(first, x, y))}$ euro; ${count(second[0], one)} e ${count(second[1], two)} costano $${L(spend(second, x, y))}$ euro. ${question}`;
    }
    case "bundle": {
      const goods = at(GOODS, model.ctx);
      const [r1, r2] = bundleRows(model).map((row) => `${count(at(row, 0), goods[0])}, ${count(at(row, 1), goods[1])} e ${count(at(row, 2), goods[2])} costano $${L(dot(row, model.prices))}$ euro`) as [string, string];
      const asked = model.cases === null ? `${goods[0].one}, ${goods[1].one} e ${goods[2].one} insieme costano` : `${goods[1].one} costa`;
      return `${upper(r1)}; ${r2}. ${upper(asked)}, in euro:`;
    }
    case "product": {
      const { people: { A, B }, b, d, t, ask } = model;
      return `${A} ha ${years(d)} più di ${B}. ${startMoment(t)} il prodotto delle loro età ${t === 0 ? "è" : t > 0 ? "sarà" : "era"} $${(b + t) * (b + d + t)}$. ${ageQuestion(ask, model.people, level)}`;
    }
    case "path":
      return `Un prato rettangolare ha i lati di $${model.p}$ m e $${model.q}$ m. Tutto intorno c'è un vialetto di larghezza costante; prato e vialetto insieme occupano $${(model.p + 2 * model.x) * (model.q + 2 * model.x)}$ m². ${model.ask === 0 ? "Quanto è largo il vialetto, in metri?" : "Quanto misura il lato più lungo del rettangolo esterno, in metri?"} ${ONLY_NUMBER}`;
    case "box":
      return `Da un cartone rettangolare di $${model.p}$ cm per $${model.q}$ cm si tagliano quattro quadrati uguali, uno per angolo, e si piegano i bordi: viene una scatola senza coperchio con il fondo di $${(model.p - 2 * model.x) * (model.q - 2 * model.x)}$ cm². ${model.ask === 0 ? "Quanto misura il lato dei quadrati tagliati, in centimetri?" : "Quanto misura il lato più lungo del fondo, in centimetri?"} ${ONLY_NUMBER}`;
    case "split": {
      const question = at(["Quanti amici erano all'inizio?", "Quanti amici partono?", "Quanto doveva pagare ognuno all'inizio, in euro?", "Quanto paga ognuno alla fine, in euro?"], model.ask);
      return `Alcuni amici affittano un pulmino per $${splitTotal(model)}$ euro, da dividere in parti uguali. Prima di partire $${model.r}$ rinunciano, e ognuno degli altri paga $${model.e}$ euro in più. ${question} ${ONLY_NUMBER}`;
    }
    case "trip": {
      const { ctx, w, h, ask } = model;
      const hours = h === 1 ? "un'ora" : `$${h}$ ore`;
      const question = at(["Qual è la sua velocità, in km/h?", "Quale sarebbe la velocità aumentata, in km/h?", "Quante ore dura il viaggio?", "Quante ore durerebbe il viaggio alla velocità aumentata?"], ask);
      return `${at(TRIPS, ctx).who} percorre $${tripLength(model)}$ km a velocità costante. Con $${w}$ km/h in più impiegherebbe ${hours} in meno. ${question} ${ONLY_NUMBER}`;
    }
  }
}

function hintsOf(level: Level, model: Exclude<Model, { form: "verdict" }>): readonly [string, string] {
  switch (model.form) {
    case "consecutive":
      return ["Con una lettera sola si scrivono tutti i numeri: qual è la differenza tra uno e il successivo?", "Chiama $x$ il più piccolo, scrivi la somma e risolvi. Poi rileggi quale numero si chiede."];
    case "share":
      return [`Chi ha di meno? Chiama $x$ quello che ha ${model.people.B}.`, `Scrivi con $x$ anche quello che ha ${model.people.A}, somma e risolvi. Poi rileggi la domanda.`];
    case "surcharge":
      return ["Uno dei due prezzi si scrive con l'altro: basta una lettera.", "Chiama $x$ il prezzo più basso e scrivi la spesa totale. Poi rileggi quale prezzo si chiede."];
    case "ages":
      return level === 4
        ? ["Chiama con una lettera ognuna delle due età di **oggi** e scrivi le due frasi come equazioni.", "Riporta tutte e due le equazioni a oggi: sono diverse, o dicono la stessa cosa?"]
        : ["Dai un nome alle due età di **oggi**: gli anni che passano si aggiungono a tutti e due.", "Scrivi un'equazione per ogni frase e sostituisci. Alla fine rileggi: di chi si chiede l'età, e in quale momento?"];
    case "coins":
      return ["Tre tipi di monete, ma due si scrivono con la stessa lettera.", "Un'equazione conta le monete, l'altra il loro valore: conviene contarlo in mezzi euro."];
    case "digits":
      return ["Un numero con $x$ decine e $y$ unità vale $10x + y$.", "Scrivi una relazione per la somma delle cifre e una per lo scambio: nella seconda restano solo le differenze."];
    case "groups":
      return ["Un rapporto non dà i due numeri, ma dice che sono multipli della stessa quota.", `Chiama $${model.a === 1 ? "" : model.a}t$ e $${model.b === 1 ? "" : model.b}t$ le due quantità, poi scrivi il rapporto dopo l'arrivo.`];
    case "basket":
    case "sameBasket":
      return ["Scrivi le due spese una sotto l'altra: che cosa succede se moltiplichi la prima?", "Fai in modo che il primo articolo compaia lo stesso numero di volte, poi confronta il resto."];
    case "bundle":
      return ["Due spese e tre prezzi: non sempre servono tutti e tre i prezzi.", "Prova a sommare le due spese: quanti articoli di ogni tipo ci sono in tutto?"];
    case "product":
      return ["Scrivi le due età con una lettera sola, nel momento di cui parla il prodotto.", "Viene un'equazione di secondo grado: delle due soluzioni, quale può essere un'età?"];
    case "path":
      return ["Quanto si allunga ogni lato? Il vialetto c'è da tutte e due le parti.", "Scrivi l'area del rettangolo esterno con $x$ e risolvi. Una delle due soluzioni non va bene."];
    case "box":
      return ["Quanto si accorcia ogni lato? I quadrati tolti sono a tutti e due gli estremi.", "Scrivi l'area del fondo con $x$ e risolvi. Poi controlla le due soluzioni sul lato più corto del cartone."];
    case "split":
      return ["Quanto paga ognuno prima e dopo? Scrivilo con $n$, il numero iniziale degli amici.", "La quota di dopo è la quota di prima più l'aumento: togli i denominatori e risolvi."];
    case "trip":
      return ["Il tempo è la strada divisa per la velocità: scrivi i due tempi con $v$.", "Il tempo di prima è quello più breve più la differenza: togli i denominatori e risolvi."];
  }
}

const optionText = (value: Value): string => (value === "insufficient" ? "non si può dire: servono altri dati" : `$${L(value)}$`);

function draftOf(level: Level, { model, composite }: ReturnType<typeof buildModel>): ExerciseDraft {
  if (model.form === "verdict" || composite === null) return verdictDraft(model as Extract<Model, { form: "verdict" }>);
  return { prompt: promptOf(level, model), answer: answerOf(level, composite, optionText), steps: composite.steps, hints: hintsOf(level, model) };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

/** Tutte le età intere fino a `max` (anche della terza persona) che rendono vere le frasi, provate una per una. */
function allAges(facts: readonly AgeFact[], max: number): (readonly [number, number])[] {
  const found = new Map<string, readonly [number, number]>();
  const thirds = usesThird(facts) ? max : 1;
  for (let a = 1; a <= max; a++) for (let b = 1; b <= max; b++) for (let c = 1; c <= thirds; c++) if (facts.every((f) => factHolds(f, a, b, c))) found.set(`${a};${b}`, [a, b]);
  return [...found.values()];
}

/** Il solo numero di `range` che rende vera la relazione, oppure null se nessuno o più di uno. */
function only(range: readonly number[], holds: (n: number) => boolean): number | null {
  const good = range.filter(holds);
  return good.length === 1 ? at(good, 0) : null;
}
const upTo = (n: number): number[] => Array.from({ length: n }, (_, i) => i + 1);

function checks(exercise: Exercise): boolean {
  const { level, answer } = exercise;
  const { model } = buildModel(level, Rng.forExercise(exercise.generator, level, exercise.seed));
  const refuses = answer.kind === "choice" && answer.correct.startsWith("non si può dire");
  if (model.form === "verdict") {
    const known = knowledgeOf(allAges(model.facts, usesThird(model.facts) ? 45 : 90));
    // Un'opzione è vera se quello che dice di dedurre si deduce, e quello che esclude no.
    const holds = (v: Deducible): boolean =>
      v === "ages" ? known.ages : v === "difference" ? known.difference && !known.ages : v === "sum" ? known.sum && !known.ages : v === "older" ? known.older && !known.difference : !known.older && !known.sum;
    return VERDICTS.every((v) => holds(v) === (answer.kind === "choice" && answer.correct === VERDICT_TEXT[v]));
  }
  const shown = refuses ? null : shownValue(answer);
  if (shown === null && !refuses) return false;
  const is = (value: Rational | number | null | undefined): boolean => value !== null && value !== undefined && shown !== null && shown.eq(value);
  switch (model.form) {
    case "consecutive": {
      const { n, step, ask } = model;
      const total = n * model.x + (step * n * (n - 1)) / 2;
      const start = only(upTo(400), (x) => upTo(n).reduce((sum, i) => sum + x + (i - 1) * step, 0) === total);
      return start !== null && is(start + step * (ask === 1 ? (n - 1) / 2 : n - 1));
    }
    case "share": {
      const { k, d, ask } = model;
      const total = (k + 1) * model.x + d;
      const x = only(upTo(total - 1), (v) => total - v - k * v === d);
      return x !== null && is(at([x, total - x, total - 2 * x], ask));
    }
    case "surcharge": {
      const { a, b, d, ask } = model;
      const total = model.x.add(d).mul(a).add(model.x.mul(b));
      const x = only(upTo(100), (v) => R(v, 2).add(d).mul(a).add(R(v, 2).mul(b)).eq(total));
      return x !== null && is(at([R(x, 2), R(x, 2).add(d), R(x).add(d)], ask));
    }
    case "ages": {
      const values = new Set(allAges(model.facts, 90).map(([a, b]) => (model.ask.who === "A" ? a : b) + model.ask.when));
      // Con «non si può dire» tutte le altre opzioni sono età possibili.
      return refuses ? values.size > 1 && (model.cases ?? []).every((n) => values.has(n)) : values.size === 1 && is([...values][0]);
    }
    case "coins": {
      const { k, ask } = model;
      const [n, cents] = [(k + 1) * model.x + model.y, 50 * ((4 + 2 * k) * model.x + model.y)];
      const x = only(upTo(n), (v) => n - v - k * v > 0 && 200 * v + 100 * k * v + 50 * (n - v - k * v) === cents);
      return x !== null && is(at([x, k * x, n - x - k * x], ask));
    }
    case "digits": {
      const [sum, more] = [model.t + model.u, 9 * (model.u - model.t)];
      return is(only(upTo(99).filter((n) => n >= 10), (n) => {
        const text = String(n);
        return Number(text[0]) + Number(text[1]) === sum && Number(`${text[1]}${text[0]}`) - n === more;
      }));
    }
    case "groups": {
      const { a, b, m, p, q: r, ask } = model;
      // Si prova il secondo gruppo: il primo, prima e dopo, viene dai due rapporti.
      const second = only(upTo(200), (n) => (a * n) % b === 0 && ((a * n) / b + m) * r === p * n);
      return second !== null && is(at([(a * second) / b, second, (a * second) / b + m, (a * second) / b + m + second], ask));
    }
    case "basket": {
      const { first, second, ask } = model;
      const [c1, c2] = [spend(first, model.x, model.y), spend(second, model.x, model.y)];
      // Il primo prezzo a mezzi euro; il secondo viene dalla prima spesa, la seconda deve tornare.
      const other = (n: number): Rational => c1.sub(R(n, 2).mul(first[0])).div(first[1]);
      const x = only(upTo(200), (n) => spend(second, R(n, 2), other(n)).eq(c2));
      return x !== null && is(at([R(x, 2), other(x), R(x, 2).add(other(x))], ask));
    }
    case "sameBasket": {
      const { first, second, ask, cases } = model;
      const [c1, c2] = [spend(first, model.x, model.y), spend(second, model.x, model.y)];
      return refuses && cases.every((v) => {
        const w = c1.sub(v.mul(first[ask])).div(first[ask === 0 ? 1 : 0]);
        return w.sign() > 0 && (ask === 0 ? spend(second, v, w) : spend(second, w, v)).eq(c2);
      });
    }
    case "bundle": {
      const [r1, r2] = bundleRows(model) as [readonly number[], readonly number[]];
      const [d1, d2, d3] = nullVector(model);
      // Altri prezzi con le stesse due spese: la somma dei tre resta uguale, il secondo no.
      const moved = [model.prices[0], model.prices[1], model.prices[2]].map((price, i) => (price as Rational).add(R(at([d1, d2, d3], i), 100)));
      if (!dot(r1, moved).eq(dot(r1, model.prices)) || !dot(r2, moved).eq(dot(r2, model.prices))) return false;
      const sum = (list: readonly Rational[]): Rational => dot([1, 1, 1], list);
      return refuses ? !at(moved, 1).eq(at(model.prices, 1)) : sum(moved).eq(sum(model.prices)) && [d1, d2, d3].some((d) => d !== 0) && is(sum(model.prices));
    }
    case "product": {
      const { d, t, ask } = model;
      const product = (model.b + t) * (model.b + d + t);
      const b = only(upTo(120), (n) => n + t > 0 && (n + t) * (n + d + t) === product);
      return b !== null && is(b + (ask.who === "A" ? d : 0) + ask.when);
    }
    case "path":
    case "box": {
      const s = model.form === "path" ? 2 : -2;
      const area = (model.p + s * model.x) * (model.q + s * model.x);
      const x = only(upTo(60), (n) => model.q + s * n > 0 && (model.p + s * n) * (model.q + s * n) === area);
      return x !== null && is(at([x, model.p + s * x], model.ask));
    }
    case "split": {
      const { r, e, ask } = model;
      const total = splitTotal(model);
      const n = only(upTo(300), (k) => k > r && R(total, k - r).sub(R(total, k)).eq(e));
      return n !== null && is(at([R(n), R(n - r), R(total, n), R(total, n - r)], ask));
    }
    case "trip": {
      const { w, h, ask } = model;
      const length = tripLength(model);
      const v = only(upTo(400), (k) => R(length, k).sub(R(length, k + w)).eq(h));
      return v !== null && is(at([R(v), R(v + w), R(length, v), R(length, v + w)], ask));
    }
  }
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M15.A06",
  lesson: "V1.M15.L03",
  title: "Problemi che diventano equazioni o sistemi",
  levels: [2, 3, 4, 5],
  parts: [SYSTEMS, FIRST_DEGREE, SECOND_DEGREE] satisfies SkillCode[],
  errors: ["CALC.SEGNO_TRASPORTO", "ALG.FORMULA_RISOLUTIVA", "COND.SOLUZIONI_ESTRANEE", "LOG.ALTRA_DOMANDA", "LOG.DATI_INSUFFICIENTI", "LOG.DA_UN_ESEMPIO"],
  limits: { maxInteger: 2_000, maxDenominator: 100 },
  generate: ({ level, rng }) => draftOf(level, buildModel(level, rng)),
  verify: checks,
});
