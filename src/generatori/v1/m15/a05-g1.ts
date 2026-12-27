// V1.M15.A05.g1 — Medie nei problemi (risposta: un numero; al livello 4 cinque opzioni).
//
// Composto costruito come V1.M15.A02.g1 e A04.g1 (REGOLE.md, «Come scrivere un composto»): una catena di pezzi
// per ogni forma, percorsa da `compose`. L'idea è sempre la stessa: la media non si somma, il totale sì
// (totale = media · numero dei dati); un gruppo pesa quanto le persone che contiene.
// All'indietro: si scelgono il rapporto tra i gruppi o il dato mancante, piccoli e puliti, poi le medie.
//
// Livello 2: la media di due gruppi, dati in rapporto a : b oppure in percentuale.
// Livello 3: un dato mancante: quanto serve nelle prossime prove per arrivare a una media, la media dell'altro
//            gruppo, quante persone c'erano prima di un arrivo.
// Livello 4: la forma del TOL: dalle medie al rapporto tra i gruppi; la media di un gruppo dal rapporto e dalla
//            media di tutti; l'età di chi esce o di chi entra. Tra le opzioni sempre «non si può dire».
// Livello 5: uno esce e uno entra, con la media finale data; una persona passa da un gruppo all'altro.
//
// Errori tipici, con il pezzo in cui nascono:
//   STAT.MEDIA_PONDERATA (M14.A03, M14.A05)  media semplice di due medie, pesi scambiati, prodotti divisi per 2;
//   STAT.MEDIA_AGGIORNATA (M14.A05)          la media presa come totale, il numero dei dati vecchio al posto del
//                                            nuovo, chi esce o chi entra dimenticato nel conto;
//   ALG.COEFFICIENTE_INVERTITO (M05.A01)     da 5u = 3d, u/d = 5/3;
//   CALC.SEGNO_TRASPORTO (M05.A01)           il termine portato dall'altra parte senza cambiare segno;
//   CALC.RAPPORTO_PARTE_TUTTO, LOG.DATI_INSUFFICIENTI   lettura del testo: strategia, senza `part`.
//
// Verifica: con gruppi veri di persone, ognuna con l'età media del suo gruppo (`meanOf`, dati uno per uno): messa
// la risposta letta dal testo mostrato, tornano le medie del problema.

import { defineGenerator, type Exercise, type ExerciseDraft, type GeneratorContext, type Level } from "../../../esercizi";
import { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import type { ChainPart, Composite } from "../../comuni/composti";
import { decLatex } from "../../comuni/percentages";
import { gcd, meanOf, R } from "../../comuni/statistics";
import { answerOf, cap, delNumber, il, insufficientSlip, isTidy, lastLook, numberLatex, piece, shownValue, solveProblem, type Solving, type Value } from "../../comuni/word-problems";

const CODE = "V1.M15.A05.g1";
type Rng_ = GeneratorContext["rng"];

// Le abilità di base che il composto combina.
const MEANS = "V1.M14.A03";
const CHANGES = "V1.M14.A05";
const EQUATIONS = "V1.M05.A01";

type Model =
  /** Due gruppi in rapporto a : b, con medie m1 e m2: media di tutti. */
  | { readonly form: "ratio"; readonly ctx: number; readonly a: number; readonly b: number; readonly m1: number; readonly m2: number }
  /** Il primo gruppo è il p% di tutti: media di tutti. */
  | { readonly form: "percent"; readonly ctx: number; readonly p: number; readonly m1: number; readonly m2: number }
  /** n prove con media m: che media serve nelle prossime k perché quella di tutte sia `goal`? */
  | { readonly form: "missing"; readonly ctx: number; readonly n: number; readonly k: number; readonly m: Rational; readonly goal: Rational }
  /** n1 persone con media m1 e n2 altre; media di tutti `all`: media delle altre? */
  | { readonly form: "second"; readonly ctx: number; readonly n1: number; readonly n2: number; readonly m1: number; readonly all: number }
  /** Media m; arriva una persona di v anni e la media diventa `next`: quante erano? */
  | { readonly form: "size"; readonly m: number; readonly v: number; readonly next: number }
  /** Dalle medie m1, m2 e da quella di tutti `all` al rapporto tra i gruppi. */
  | { readonly form: "means"; readonly ctx: number; readonly m1: number; readonly m2: number; readonly all: number }
  /** Rapporto a : b, media di tutti `all` e del secondo gruppo m2: media del primo? */
  | { readonly form: "other"; readonly ctx: number; readonly a: number; readonly b: number; readonly m2: number; readonly all: number }
  /** n persone con media m; una esce (o entra) e la media diventa `next`: quanti anni ha? */
  | { readonly form: "leaves" | "joins"; readonly n: number; readonly m: number; readonly next: number }
  /** n persone con media m; esce una di `out` anni, ne entra un'altra e la media diventa `next`: quanti anni ha? */
  | { readonly form: "swap"; readonly ctx: number; readonly n: number; readonly m: number; readonly out: number; readonly next: number }
  /** Dal gruppo A (na, ma) una persona passa al gruppo B (nb, mb); la media di A diventa `next`: e quella di B? */
  | { readonly form: "transfer"; readonly ctx: number; readonly na: number; readonly ma: number; readonly next: number; readonly nb: number; readonly mb: number };

type Form = Model["form"];
type Part<S extends Solving> = ChainPart<S>;

// ───────────────────────────── i testi ─────────────────────────────

const L = decLatex;
const at = <T>(list: readonly T[], index: number): T => list[index] as T;
const DECIMAL = "Scrivi il numero come decimale o come frazione.";
const ONLY_NUMBER = "Scrivi solo il numero.";

/** Due gruppi, ognuno con la sua media: persone con un'età, oppure chili di caffè con un prezzo. */
interface Mix {
  /** «In un gruppo gli uomini e le donne sono in rapporto 2 : 3.» */
  readonly ratio: (a: number, b: number) => string;
  /** «In un gruppo gli uomini sono il 40% delle persone, gli altri sono donne.» */
  readonly share: (p: number) => string;
  /** Le due medie, in un testo che continua il precedente. */
  readonly values: (m1: number, m2: number) => string;
  readonly ask: string;
  /** Solo la media di tutti e quella del secondo gruppo, e la domanda sul primo (al livello 4, senza «?»). */
  readonly known: (all: number, m2: number) => string;
  readonly askFirst: string;
  /** Tutte e tre le medie, e il rapporto (livello 4). */
  readonly three: (all: number, m1: number, m2: number) => string;
  readonly names: readonly [string, string];
  /** «il numero degli uomini», «quello delle donne». */
  readonly amounts: readonly [string, string];
  /** La media del primo gruppo: «l'età media degli uomini». */
  readonly firstMean: string;
  readonly letters: readonly [string, string];
  readonly unit: string;
  /** «quante persone ci sono»: quello che crede di non sapere chi dice che i dati non bastano. */
  readonly count: string;
  readonly lo: number;
  readonly hi: number;
}

const MIXES: readonly Mix[] = [
  {
    ratio: (a, b) => `In un gruppo gli uomini e le donne sono in rapporto $${a} : ${b}$.`,
    share: (p) => `In un gruppo ${il(p)} delle persone sono uomini, le altre sono donne.`,
    values: (m1, m2) => `L'età media degli uomini è $${m1}$ anni, quella delle donne $${m2}$.`,
    ask: "Qual è l'età media di tutto il gruppo, in anni?",
    known: (all, m2) => `L'età media di tutto il gruppo è $${all}$ anni, quella delle donne $${m2}$.`,
    askFirst: "L'età media degli uomini, in anni, è:",
    three: (all, m1, m2) => `In un gruppo l'età media è $${all}$ anni; quella degli uomini è $${m1}$ e quella delle donne $${m2}$. Il rapporto tra il numero degli uomini e quello delle donne è:`,
    names: ["gli uomini", "le donne"],
    amounts: ["il numero degli uomini", "quello delle donne"],
    firstMean: "l'età media degli uomini",
    letters: ["u", "d"],
    unit: "anni",
    count: "quante persone ci sono",
    lo: 18,
    hi: 70,
  },
  {
    ratio: (a, b) => `Una miscela di caffè contiene arabica e robusta in rapporto $${a} : ${b}$ (in chili).`,
    share: (p) => `Una miscela di caffè contiene ${il(p)} di arabica, il resto è robusta.`,
    values: (m1, m2) => `L'arabica costa $${m1}$ euro al chilo, la robusta $${m2}$.`,
    ask: "Quanto costa la miscela, in euro al chilo?",
    known: (all, m2) => `La miscela costa $${all}$ euro al chilo, la robusta $${m2}$.`,
    askFirst: "Il prezzo dell'arabica, in euro al chilo, è:",
    three: (all, m1, m2) => `Una miscela di caffè costa $${all}$ euro al chilo; è fatta di arabica, che costa $${m1}$ euro al chilo, e di robusta, che ne costa $${m2}$. Il rapporto tra i chili di arabica e quelli di robusta è:`,
    names: ["l'arabica", "la robusta"],
    amounts: ["i chili di arabica", "quelli di robusta"],
    firstMean: "il prezzo dell'arabica",
    letters: ["a", "r"],
    unit: "euro al chilo",
    count: "quanti chili di miscela ci sono",
    lo: 6,
    hi: 48,
  },
  {
    ratio: (a, b) => `In una scuola i ragazzi e le ragazze sono in rapporto $${a} : ${b}$.`,
    share: (p) => `In una scuola ${il(p)} degli studenti sono ragazzi, gli altri sono ragazze.`,
    values: (m1, m2) => `In un test i ragazzi hanno preso in media $${m1}$ punti, le ragazze $${m2}$.`,
    ask: "Qual è la media di tutta la scuola, in punti?",
    known: (all, m2) => `In un test la media di tutta la scuola è $${all}$ punti, quella delle ragazze $${m2}$.`,
    askFirst: "La media dei ragazzi, in punti, è:",
    three: (all, m1, m2) => `In un test la media di tutta la scuola è $${all}$ punti; quella dei ragazzi è $${m1}$ e quella delle ragazze $${m2}$. Il rapporto tra il numero dei ragazzi e quello delle ragazze è:`,
    names: ["i ragazzi", "le ragazze"],
    amounts: ["il numero dei ragazzi", "quello delle ragazze"],
    firstMean: "la media dei ragazzi",
    letters: ["m", "f"],
    unit: "punti",
    count: "quanti studenti ci sono",
    lo: 20,
    hi: 95,
  },
];

/** Prove una dopo l'altra: quello che è già successo e la media a cui si vuole arrivare. */
const TRIALS: readonly { readonly text: (n: number, m: Rational, goal: Rational) => string; readonly ask: (k: number) => string; readonly unit: string; readonly max: number }[] = [
  {
    text: (n, m, goal) => `Una giocatrice ha segnato in media $${L(m)}$ punti nelle prime $${n}$ partite. Vuole portare la media a $${L(goal)}$ punti.`,
    ask: (k) => (k === 1 ? "Quanti punti deve segnare nella prossima partita?" : `Quanti punti deve segnare, in media, nelle prossime $${k}$ partite?`),
    unit: "punti",
    max: 60,
  },
  {
    text: (n, m, goal) => `Dopo $${n}$ verifiche Marco ha la media ${delNumber(m)}. Vuole arrivare alla media ${delNumber(goal)}.`,
    ask: (k) => (k === 1 ? "Che voto deve prendere nella prossima verifica?" : `Che voto deve prendere, in media, nelle prossime $${k}$ verifiche?`),
    unit: "voti",
    max: 10,
  },
  {
    text: (n, m, goal) => `Un'automobilista ha percorso in media $${L(m)}$ chilometri al giorno nei primi $${n}$ giorni di viaggio. Vuole che la media di tutto il viaggio sia di $${L(goal)}$ chilometri al giorno.`,
    ask: (k) => (k === 1 ? "Il viaggio dura ancora un giorno: quanti chilometri deve percorrere?" : `Il viaggio dura ancora $${k}$ giorni: quanti chilometri al giorno deve percorrere, in media?`),
    unit: "chilometri",
    max: 700,
  },
];

const SECONDS: readonly { readonly text: (n1: number, m1: number, n2: number, all: number) => string; readonly names: readonly [string, string] }[] = [
  {
    text: (n1, m1, n2, all) => `In un gruppo ci sono $${n1}$ uomini, con età media $${m1}$ anni, e $${n2}$ donne. L'età media di tutto il gruppo è $${all}$ anni. Qual è l'età media delle donne, in anni?`,
    names: ["degli uomini", "delle donne"],
  },
  {
    text: (n1, m1, n2, all) => `In una gara i $${n1}$ concorrenti della prima squadra hanno ottenuto in media $${m1}$ punti. Contando anche i $${n2}$ della seconda squadra, la media è $${all}$ punti. Qual è la media della seconda squadra, in punti?`,
    names: ["della prima squadra", "della seconda"],
  },
];

const SWAPS: readonly { readonly text: (n: number, m: number, out: number, next: number) => string }[] = [
  { text: (n, m, out, next) => `In una squadra di $${n}$ giocatori l'età media è $${m}$ anni. Un giocatore di $${out}$ anni lascia la squadra, un altro prende il suo posto e l'età media diventa $${next}$ anni. Quanti anni ha il nuovo giocatore?` },
  { text: (n, m, out, next) => `Un gruppo di $${n}$ persone ha età media $${m}$ anni. Esce una persona di $${out}$ anni, ne entra un'altra, e l'età media diventa $${next}$ anni. Quanti anni ha la persona che è entrata?` },
];

const TRANSFERS: readonly { readonly text: (na: number, ma: number, nb: number, mb: number, next: number) => string }[] = [
  {
    text: (na, ma, nb, mb, next) =>
      `Il gruppo A ha $${na}$ persone con età media $${ma}$ anni, il gruppo B ne ha $${nb}$ con età media $${mb}$. Una persona passa da A a B, e l'età media di A diventa $${next}$ anni. Qual è ora l'età media di B, in anni?`,
  },
  {
    text: (na, ma, nb, mb, next) =>
      `In un corso la classe A ha $${na}$ iscritti con età media $${ma}$ anni, la classe B ne ha $${nb}$ con età media $${mb}$. Un iscritto si sposta dalla classe A alla classe B, e l'età media di A diventa $${next}$ anni. Qual è ora l'età media di B, in anni?`,
  },
];

// ───────────────────────────── le catene ─────────────────────────────

/** Due gruppi: le frazioni del totale di ognuno. */
interface WeightState extends Solving {
  readonly wa: Rational;
  readonly wb: Rational;
}
const WEIGHTS: WeightState = { wa: R(0), wb: R(0), answer: null };

/** Dal rapporto a : b alle frazioni del totale. La svista: la parte più piccola presa come frazione dell'altra. */
const ratioPiece = (a: number, b: number, [first, second]: readonly [string, string], extra: Part<WeightState>["slips"] = []): Part<WeightState> =>
  piece<WeightState>(
    null,
    (s) => ({ ...s, wa: R(a, a + b), wb: R(b, a + b) }),
    () => `**Dal rapporto alle frazioni del totale.** Con il rapporto $${a} : ${b}$ il totale è fatto di $${a} + ${b} = ${a + b}$ quote uguali: ${first} $\\dfrac{${a}}{${a + b}}$ del totale, ${second} $\\dfrac{${b}}{${a + b}}$.`,
    [...extra, { error: "CALC.RAPPORTO_PARTE_TUTTO", apply: (s) => (a < b ? { ...s, wa: R(a, b), wb: R(b - a, b) } : { ...s, wa: R(a - b, a), wb: R(b, a) }) }],
  );

/** La media ponderata di due medie, con i pesi dello stato (frazioni da un rapporto, decimali da una percentuale: `withHalf`). */
const weightedPiece = (m1: number, m2: number, unit: string, withHalf: boolean): Part<WeightState> => {
  const show = withHalf ? numberLatex : fractionLatex;
  return piece<WeightState>(
    MEANS,
    (s) => ({ ...s, answer: s.wa.mul(m1).add(s.wb.mul(m2)) }),
    (s, after) => `**La media ponderata.** Ogni valore si moltiplica per il peso del suo gruppo: $${m1} \\cdot ${show(s.wa)} + ${m2} \\cdot ${show(s.wb)} = ${numberLatex(s.wa.mul(m1))} + ${numberLatex(s.wb.mul(m2))} = ${L(after.answer as Rational)}$ ${unit}. Sta più vicino al valore del gruppo più grande.`,
    [
      { error: "STAT.MEDIA_PONDERATA", apply: (s) => ({ ...s, answer: R(m1 + m2, 2) }) },
      // I pesi scambiati.
      { error: "STAT.MEDIA_PONDERATA", apply: (s) => ({ ...s, answer: s.wb.mul(m1).add(s.wa.mul(m2)) }) },
      // I pesi fanno già 1: dividere ancora per 2 è di troppo.
      ...(withHalf ? [{ error: "STAT.MEDIA_PONDERATA" as const, apply: (s: WeightState) => ({ ...s, answer: s.wa.mul(m1).add(s.wb.mul(m2)).div(2) }) }] : []),
    ],
  );
};

const ratioChain = ({ ctx, a, b, m1, m2 }: Extract<Model, { form: "ratio" }>): Part<WeightState>[] => [ratioPiece(a, b, at(MIXES, ctx).names), weightedPiece(m1, m2, at(MIXES, ctx).unit, false)];

function percentChain({ ctx, p, m1, m2 }: Extract<Model, { form: "percent" }>): Part<WeightState>[] {
  const { names, unit } = at(MIXES, ctx);
  return [
    piece<WeightState>(
      null,
      (s) => ({ ...s, wa: R(p, 100), wb: R(100 - p, 100) }),
      (_, after) => `**I pesi.** ${cap(names[0])}: ${il(p)} del totale, cioè $${L(after.wa)}$. ${cap(names[1])}: il $100\\% - ${p}\\% = ${100 - p}\\%$, cioè $${L(after.wb)}$. Quanti sono in tutto non serve.`,
    ),
    weightedPiece(m1, m2, unit, true),
  ];
}

/** Due totali: quello che c'è e quello che serve. */
interface TotalsState extends Solving {
  readonly have: Rational;
  readonly need: Rational;
}
const TOTALS: TotalsState = { have: R(0), need: R(0), answer: null };

function missingChain({ ctx, n, k, m, goal }: Extract<Model, { form: "missing" }>): Part<TotalsState>[] {
  const { unit } = at(TRIALS, ctx);
  const kx = k === 1 ? "x" : `${k}x`;
  return [
    piece<TotalsState>(
      CHANGES,
      (s) => ({ ...s, have: m.mul(n) }),
      (_, after) => `**Il totale che c'è già.** Media per numero dei dati: $${L(m)} \\cdot ${n} = ${L(after.have)}$.`,
      [{ error: "STAT.MEDIA_AGGIORNATA", apply: (s) => ({ ...s, have: m }), minor: true }],
    ),
    piece<TotalsState>(
      CHANGES,
      (s) => ({ ...s, need: goal.mul(n + k) }),
      (_, after) => `**Il totale che serve.** Alla fine i dati sono $${n} + ${k} = ${n + k}$: $${L(goal)} \\cdot ${n + k} = ${L(after.need)}$.`,
      [
        { error: "STAT.MEDIA_PONDERATA", apply: (s) => ({ ...s, answer: goal.mul(2).sub(m) }) },
        { error: "STAT.MEDIA_AGGIORNATA", apply: (s) => ({ ...s, need: goal.mul(n) }) },
      ],
    ),
    piece<TotalsState>(
      EQUATIONS,
      (s) => ({ ...s, answer: s.need.sub(s.have).div(k) }),
      (s, after) => `**L'equazione.** $${L(s.have)} + ${kx} = ${L(s.need)}$, quindi $${kx} = ${L(s.need)} - ${L(s.have)} = ${L(s.need.sub(s.have))}$${k === 1 ? "" : ` e $x = ${L(after.answer as Rational)}$`}${unit === "voti" ? "" : ` (${unit})`}.`,
      [{ error: "CALC.SEGNO_TRASPORTO", apply: (s) => ({ ...s, answer: s.need.add(s.have).div(k) }) }],
    ),
  ];
}

function secondChain({ ctx, n1, n2, m1, all }: Extract<Model, { form: "second" }>): Part<TotalsState>[] {
  const [first, second] = at(SECONDS, ctx).names;
  return [
    piece<TotalsState>(
      CHANGES,
      (s) => ({ ...s, need: R(all * (n1 + n2)) }),
      (_, after) => `**Il totale di tutti.** Le medie non si sottraggono, i totali sì. In tutto $${n1} + ${n2} = ${n1 + n2}$ dati con media $${all}$: $${all} \\cdot ${n1 + n2} = ${L(after.need)}$.`,
      [{ error: "STAT.MEDIA_PONDERATA", apply: (s) => ({ ...s, answer: R(2 * all - m1) }) }],
    ),
    piece<TotalsState>(
      CHANGES,
      (s) => ({ ...s, have: R(m1 * n1) }),
      (_, after) => `**Il totale ${first}.** $${m1} \\cdot ${n1} = ${L(after.have)}$.`,
      [{ error: "STAT.MEDIA_AGGIORNATA", apply: (s) => ({ ...s, have: R(m1) }) }],
    ),
    piece<TotalsState>(
      CHANGES,
      (s) => s,
      (s) => `**L'equazione.** Chiamo $x$ la media ${second}: il loro totale è $${n2}\\,x$, quindi $${L(s.have)} + ${n2}\\,x = ${L(s.need)}$.`,
      // Il numero di tutti al posto di quello del secondo gruppo.
      [{ error: "STAT.MEDIA_AGGIORNATA", apply: (s) => ({ ...s, answer: s.need.sub(s.have).div(n1 + n2) }) }],
    ),
    piece<TotalsState>(
      EQUATIONS,
      (s) => ({ ...s, answer: s.need.sub(s.have).div(n2) }),
      (s, after) => `**La soluzione.** $${n2}\\,x = ${L(s.need)} - ${L(s.have)} = ${L(s.need.sub(s.have))}$, quindi $x = ${L(after.answer as Rational)}$.`,
      [{ error: "CALC.SEGNO_TRASPORTO", apply: (s) => ({ ...s, answer: s.need.add(s.have).div(n2) }) }],
    ),
  ];
}

function sizeChain({ m, v, next }: Extract<Model, { form: "size" }>): Part<Solving>[] {
  return [
    piece<Solving>(
      CHANGES,
      (s) => s,
      () => `**I totali.** Chiamo $n$ il numero delle persone all'inizio. La somma delle età prima è $${m}n$; dopo l'arrivo è $${m}n + ${v}$.`,
      // Il nuovo numero di persone preso per il vecchio.
      [{ error: "STAT.MEDIA_AGGIORNATA", apply: (s) => ({ ...s, answer: R(v - m, next - m) }) }],
    ),
    piece<Solving>(
      CHANGES,
      (s) => s,
      () => `**L'equazione.** Dopo l'arrivo le persone sono $n + 1$, con media $${next}$: $${m}n + ${v} = ${next}(n + 1)$.`,
      [{ error: "STAT.MEDIA_AGGIORNATA", apply: (s) => ({ ...s, answer: R(v, next - m) }) }],
    ),
    piece<Solving>(
      EQUATIONS,
      (s) => ({ ...s, answer: R(v - next, next - m) }),
      (_, after) => `**La soluzione.** $${m}n + ${v} = ${next}n + ${next}$, cioè $${v} - ${next} = ${next}n - ${m}n$: $${next - m === 1 ? "" : next - m}n = ${v - next}$${next - m === 1 ? "" : ` e $n = ${L(after.answer as Rational)}$`}.`,
      [{ error: "CALC.SEGNO_TRASPORTO", apply: (s) => ({ ...s, answer: R(v + next, next - m) }) }],
    ),
  ];
}

const coefficient = (n: Rational, letter: string): string => (n.eq(1) ? letter : `${L(n)}${letter}`);

function meansChain({ ctx, m1, m2, all }: Extract<Model, { form: "means" }>): Part<Solving>[] {
  const { names, amounts, letters: [u, d] } = at(MIXES, ctx);
  // m1·u + m2·d = all·(u + d) diventa left·u = right·d, con left e right positivi.
  const [left, right] = [R(m1 - all).abs(), R(m2 - all).abs()];
  const ratio = right.div(left);
  const [a, b] = [ratio.n, ratio.d];
  const moved = m1 > all ? `(${m1} - ${all})${u} = (${all} - ${m2})${d}` : `(${all} - ${m1})${u} = (${m2} - ${all})${d}`;
  return [
    piece<Solving>(
      null,
      (s) => s,
      () => `**La traduzione.** Chiamo $${u}$ ${amounts[0]} e $${d}$ ${amounts[1]}. Non li conosco, ma si chiede solo $\\dfrac{${u}}{${d}}$: per un rapporto può bastare un'equazione.`,
      [insufficientSlip()],
    ),
    piece<Solving>(
      MEANS,
      (s) => s,
      () => `**L'equazione.** Il totale si scrive in due modi, gruppo per gruppo e tutto insieme: $${m1}${u} + ${m2}${d} = ${all}(${u} + ${d})$.`,
      // I due gruppi presi grandi uguali, oppure il rapporto tra le due medie al posto di quello tra i gruppi.
      [{ error: "STAT.MEDIA_PONDERATA", apply: (s) => ({ ...s, answer: R(1) }) }, { error: "STAT.MEDIA_PONDERATA", apply: (s) => ({ ...s, answer: R(m1, m2) }) }],
    ),
    piece<Solving>(
      EQUATIONS,
      (s) => ({ ...s, answer: ratio }),
      () => `**Il rapporto.** Si separano $${u}$ e $${d}$: $${moved}$, cioè $${coefficient(left, u)} = ${coefficient(right, d)}$. Si divide per $${d}$ e per il coefficiente di $${u}$: $\\dfrac{${u}}{${d}} = ${left.eq(1) ? L(right) : `\\dfrac{${L(right)}}{${L(left)}}`}${gcd(Number(left.n), Number(right.n)) > 1 && !left.eq(1) ? ` = ${fractionLatex(ratio)}` : ""}$.`,
      [{ error: "ALG.COEFFICIENTE_INVERTITO", apply: (s) => ({ ...s, answer: ratio.inv() }) }],
    ),
    lastLook<Solving>(
      () => `**Controllo.** Con $${a}$ e $${b}$ la media è $\\dfrac{${m1} \\cdot ${a} + ${m2} \\cdot ${b}}{${a + b}} = ${L(R(m1).mul(ratio).add(m2).div(ratio.add(1)))}$. Il rapporto è tra le due parti: ${names[0]} sono $\\dfrac{${a}}{${a + b}}$ del totale, un altro numero.`.replace("l'arabica sono", "l'arabica è"),
      [
        { error: "CALC.RAPPORTO_PARTE_TUTTO", apply: (s) => ({ ...s, answer: ratio.div(ratio.add(1)) }) },
        { error: "CALC.RAPPORTO_PARTE_TUTTO", apply: (s) => ({ ...s, answer: ratio.add(1).inv() }) },
      ],
    ),
  ];
}

const fractionLatex = (x: Rational): string => (x.d === 1n ? `${x.n}` : `\\dfrac{${x.n}}{${x.d}}`);

function otherChain({ ctx, a, b, m2, all }: Extract<Model, { form: "other" }>): Part<WeightState>[] {
  const { names, firstMean } = at(MIXES, ctx);
  return [
    ratioPiece(a, b, names, [insufficientSlip()]),
    piece<WeightState>(
      MEANS,
      (s) => s,
      (s) => `**L'equazione.** Chiamo $x$ ${firstMean}. La media di tutti è ponderata: $${fractionLatex(s.wa)}\\,x + ${fractionLatex(s.wb)} \\cdot ${m2} = ${all}$.`,
      [
        { error: "STAT.MEDIA_PONDERATA", apply: (s) => ({ ...s, answer: R(2 * all - m2) }) },
        { error: "STAT.MEDIA_PONDERATA", apply: (s) => ({ ...s, wa: s.wb, wb: s.wa }) },
      ],
    ),
    piece<WeightState>(
      EQUATIONS,
      (s) => ({ ...s, answer: R(all).sub(s.wb.mul(m2)).div(s.wa) }),
      (_, after) => `**La soluzione.** Si moltiplica tutto per $${a + b}$: $${a === 1 ? "" : a}x + ${b * m2} = ${all * (a + b)}$, quindi $${a === 1 ? "" : a}x = ${all * (a + b) - b * m2}$${a === 1 ? "" : ` e $x = ${L(after.answer as Rational)}$`}.`,
      [{ error: "CALC.SEGNO_TRASPORTO", apply: (s) => ({ ...s, answer: R(all).add(s.wb.mul(m2)).div(s.wa) }) }],
    ),
  ];
}

/** Uno esce o uno entra: la sua età è la differenza tra i due totali. */
interface CountState extends TotalsState {
  readonly before: number;
  readonly after: number;
}

function moveChain({ form, n, m, next }: Extract<Model, { form: "leaves" | "joins" }>): Part<CountState>[] {
  const leaves = form === "leaves";
  const count = leaves ? n - 1 : n + 1;
  return [
    piece<CountState>(
      null,
      (s) => ({ ...s, before: n, after: count }),
      () => `**Che cosa serve.** Le età degli altri non si conoscono, ma basta la loro somma, e la somma si ricava dalla media. Le persone sono $${n}$ prima e $${count}$ dopo.`,
      [insufficientSlip()],
    ),
    piece<CountState>(
      CHANGES,
      (s) => ({ ...s, have: R(m * s.before), need: R(next * s.after) }),
      (s, after) => `**I due totali.** Prima $${m} \\cdot ${s.before} = ${L(after.have)}$, dopo $${next} \\cdot ${s.after} = ${L(after.need)}$.`,
      [
        // La media di prima come punto di mezzo tra quella nuova e l'età cercata.
        { error: "STAT.MEDIA_PONDERATA", apply: (s) => ({ ...s, answer: R(leaves ? 2 * m - next : 2 * next - m) }) },
        // Lo stesso numero di persone prima e dopo: resta la differenza tra le due medie, per quante sono.
        { error: "STAT.MEDIA_AGGIORNATA", apply: (s) => ({ ...s, answer: R(Math.abs(next - m) * n) }) },
        // Lo stesso numero di persone, ma quello di dopo.
        { error: "STAT.MEDIA_AGGIORNATA", apply: (s) => ({ ...s, answer: R(Math.abs(next - m) * count) }) },
        // Le persone date nel testo contate dopo il cambio, invece che prima.
        { error: "STAT.MEDIA_AGGIORNATA", apply: (s) => ({ ...s, have: R(m * (leaves ? n + 1 : n - 1)), need: R(next * n) }) },
      ],
    ),
    piece<CountState>(
      CHANGES,
      (s) => ({ ...s, answer: leaves ? s.have.sub(s.need) : s.need.sub(s.have) }),
      (s, after) => `**La differenza.** ${leaves ? "Quello che manca è l'età di chi è uscito" : "Quello che si è aggiunto è l'età di chi è entrato"}: $${leaves ? `${L(s.have)} - ${L(s.need)}` : `${L(s.need)} - ${L(s.have)}`} = ${L(after.answer as Rational)}$ anni.`,
    ),
  ];
}

function swapChain({ n, m, out, next }: Extract<Model, { form: "swap" }>): Part<TotalsState>[] {
  return [
    piece<TotalsState>(
      CHANGES,
      (s) => ({ ...s, have: R(n * m), need: R(n * next) }),
      (_, after) => `**I totali.** Uno esce e uno entra: le persone restano $${n}$. La somma delle età prima è $${m} \\cdot ${n} = ${L(after.have)}$, dopo $${next} \\cdot ${n} = ${L(after.need)}$.`,
      [
        { error: "STAT.MEDIA_AGGIORNATA", apply: (s) => ({ ...s, have: R(m), need: R(next) }) },
        // Contata una persona in più, come se nessuno fosse uscito.
        { error: "STAT.MEDIA_AGGIORNATA", apply: (s) => ({ ...s, have: R(n * m), need: R((n + 1) * next) }) },
      ],
    ),
    piece<TotalsState>(
      CHANGES,
      (s) => ({ ...s, have: s.have.sub(out) }),
      (s) => `**L'equazione.** Chiamo $x$ l'età di chi entra. Somma prima, meno chi esce, più chi entra: $${L(s.have)} - ${out} + x = ${L(s.need)}$.`,
      // Chi esce dimenticato.
      [{ error: "STAT.MEDIA_AGGIORNATA", apply: (s) => s }],
    ),
    piece<TotalsState>(
      EQUATIONS,
      (s) => ({ ...s, answer: s.need.sub(s.have) }),
      (s, after) => `**La soluzione.** $x = ${L(s.need)} - ${L(s.have.add(out))} + ${out} = ${L(after.answer as Rational)}$.`,
      // Il −out portato dall'altra parte senza cambiare segno.
      [{ error: "CALC.SEGNO_TRASPORTO", apply: (s) => ({ ...s, answer: s.need.sub(s.have.add(out)).sub(out) }) }],
    ),
  ];
}

interface TransferState extends Solving {
  /** L'età di chi si sposta, e la somma delle età di B dopo l'arrivo. */
  readonly age: Rational;
  readonly total: Rational;
}

function transferChain({ na, ma, next, nb, mb }: Extract<Model, { form: "transfer" }>): Part<TransferState>[] {
  return [
    piece<TransferState>(
      CHANGES,
      (s) => ({ ...s, age: R(na * ma - (na - 1) * next) }),
      (_, after) => `**Chi si sposta.** La somma delle età di A prima è $${ma} \\cdot ${na} = ${na * ma}$, dopo $${next} \\cdot ${na - 1} = ${(na - 1) * next}$ (le persone sono $${na - 1}$). La differenza è l'età di chi è passato a B: $${na * ma} - ${(na - 1) * next} = ${L(after.age)}$ anni.`,
      [
        { error: "STAT.MEDIA_AGGIORNATA", apply: (s) => (ma > next ? { ...s, age: R(na * (ma - next)) } : null) },
        { error: "STAT.MEDIA_PONDERATA", apply: (s) => ({ ...s, age: R(2 * ma - next) }) },
      ],
    ),
    piece<TransferState>(
      CHANGES,
      (s) => ({ ...s, total: s.age.add(nb * mb) }),
      (s, after) => `**La somma delle età di B.** Prima $${mb} \\cdot ${nb} = ${nb * mb}$, con il nuovo arrivato $${nb * mb} + ${L(s.age)} = ${L(after.total)}$.`,
      [{ error: "STAT.MEDIA_PONDERATA", apply: (s) => ({ ...s, answer: s.age.add(mb).div(2) }) }],
    ),
    piece<TransferState>(
      CHANGES,
      (s) => ({ ...s, answer: s.total.div(nb + 1) }),
      (s, after) => `**La nuova media di B.** Ora le persone sono $${nb + 1}$: $\\dfrac{${L(s.total)}}{${nb + 1}} = ${L(after.answer as Rational)}$ anni.`,
      [{ error: "STAT.MEDIA_AGGIORNATA", apply: (s) => ({ ...s, answer: s.total.div(nb) }) }],
    ),
  ];
}

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

const positive = (digits: number, maxDenominator = 1) => (x: Rational): boolean => x.sign() > 0 && x.cmp(5_000) < 0 && isTidy(x, digits, maxDenominator);

function compositeOf(model: Model): Composite<Value> | null {
  switch (model.form) {
    case "ratio":
      return solveProblem(WEIGHTS, ratioChain(model), positive(2, 9));
    case "percent":
      return solveProblem(WEIGHTS, percentChain(model), positive(2));
    case "missing":
      return solveProblem(TOTALS, missingChain(model), positive(2));
    case "second":
      return solveProblem(TOTALS, secondChain(model), positive(2, 9));
    case "size":
      return solveProblem<Solving>({ answer: null }, sizeChain(model), (x) => x.sign() > 0 && x.isInteger());
    case "means":
      return solveProblem<Solving>({ answer: null }, meansChain(model), (x) => x.sign() > 0 && x.n <= 20n && x.d <= 20n);
    case "other": {
      const { lo, hi } = at(MIXES, model.ctx);
      return solveProblem(WEIGHTS, otherChain(model), (x) => isTidy(x, 1) && x.cmp(lo / 2) >= 0 && x.cmp(hi) <= 0);
    }
    case "leaves":
    case "joins":
      // Età credibili: tra le opzioni nessuna si scarta da sola.
      return solveProblem<CountState>({ ...TOTALS, before: 0, after: 0 }, moveChain(model), (x) => x.cmp(8) >= 0 && x.cmp(95) <= 0);
    case "swap":
      return solveProblem(TOTALS, swapChain(model), positive(0));
    case "transfer":
      return solveProblem<TransferState>({ age: R(0), total: R(0), answer: null }, transferChain(model), positive(2, 20));
  }
}

const FORMS: Readonly<Record<2 | 3 | 4 | 5, readonly Form[]>> = {
  2: ["ratio", "ratio", "percent"],
  3: ["missing", "missing", "second", "size"],
  4: ["means", "means", "other", "leaves", "joins"],
  5: ["swap", "transfer", "transfer"],
};

const RATIOS = [[1, 2], [1, 3], [1, 4], [2, 3], [3, 2], [3, 5], [5, 3], [3, 1], [2, 1], [4, 1], [3, 7], [7, 3], [1, 5], [4, 5], [5, 4], [2, 5], [5, 2], [3, 4], [4, 3]] as const;

/** Un intero tra due estremi che possono incrociarsi: null se tra i due non c'è niente. */
const between = (rng: Rng_, low: number, high: number): number | null => (low > high ? null : rng.int(low, high));

function buildForm(form: Form, rng: Rng_): Model | null {
  switch (form) {
    case "ratio":
    case "percent": {
      const ctx = rng.int(0, MIXES.length - 1);
      const { lo, hi } = at(MIXES, ctx);
      const [m1, m2] = rng.sample(Array.from({ length: hi - lo + 1 }, (_, j) => lo + j), 2) as [number, number];
      if (Math.abs(m1 - m2) > 40 || (ctx === 1 && m1 < m2)) return null;
      if (form === "percent") return { form, ctx, p: 5 * rng.intExcept(2, 18, [10]), m1, m2 };
      const [a, b] = rng.pick(RATIOS);
      return (a * m1 + b * m2) % (a + b) === 0 ? { form, ctx, a, b, m1, m2 } : null;
    }
    case "missing": {
      const ctx = rng.int(0, TRIALS.length - 1);
      const { unit, max } = at(TRIALS, ctx);
      const [n, k] = [rng.int(3, 9), rng.pick([1, 1, 2, 3] as const)];
      // Voti a mezzi punti, chilometri a decine, punti interi.
      const m = unit === "voti" ? R(rng.int(10, 16), 2) : unit === "chilometri" ? R(10 * rng.int(15, 45)) : R(rng.int(8, 30));
      const goal = m.add(unit === "voti" ? R(rng.int(1, 3), 2) : unit === "chilometri" ? R(10 * rng.int(1, 6)) : R(rng.int(1, 6)));
      const x = goal.mul(n + k).sub(m.mul(n)).div(k);
      return x.cmp(max) <= 0 && isTidy(x, unit === "voti" ? 1 : 0) && x.mul(2).isInteger() ? { form, ctx, n, k, m, goal } : null;
    }
    case "second": {
      const [n1, n2] = [rng.int(4, 24), rng.int(4, 24)];
      const m1 = rng.int(20, 60);
      const all = m1 + rng.intExcept(-9, 9, [0]);
      const x = R(all * (n1 + n2) - m1 * n1, n2);
      return n1 !== n2 && isTidy(x, 1) && x.cmp(12) >= 0 && x.cmp(90) <= 0 ? { form, ctx: rng.int(0, SECONDS.length - 1), n1, n2, m1, all } : null;
    }
    case "size": {
      const n = rng.int(3, 20);
      const m = rng.int(15, 50);
      const next = m + rng.int(1, 4);
      const v = next + n * (next - m);
      return v <= 90 ? { form, m, v, next } : null;
    }
    case "means": {
      const ctx = rng.int(0, MIXES.length - 1);
      const { lo, hi } = at(MIXES, ctx);
      const [a, b] = rng.pick(RATIOS);
      // Le distanze delle due medie da quella di tutti stanno come b : a.
      const [step, sign] = [rng.int(1, 4), rng.sign()];
      const all = between(rng, lo + 4, hi - 4);
      if (all === null) return null;
      const [m1, m2] = [all + sign * b * step, all - sign * a * step];
      // Arabica più cara della robusta: è così anche nei negozi.
      const credible = Math.min(m1, m2) >= lo && Math.max(m1, m2) <= hi && (ctx !== 1 || m1 > m2);
      return credible ? { form, ctx, m1, m2, all } : null;
    }
    case "other": {
      const ctx = rng.int(0, MIXES.length - 1);
      const { lo, hi } = at(MIXES, ctx);
      const [a, b] = rng.pick(RATIOS);
      const [m1, m2] = [rng.int(lo, hi), rng.int(lo, hi)];
      const all = R(a * m1 + b * m2, a + b);
      return all.isInteger() && m1 !== m2 && Math.abs(m1 - m2) <= 40 && (ctx !== 1 || m1 > m2) ? { form, ctx, a, b, m2, all: Number(all.n) } : null;
    }
    case "leaves":
    case "joins": {
      const n = rng.int(4, 20);
      const m = rng.int(18, 60);
      const shift = rng.int(1, 5);
      // Metà delle volte chi esce o entra è sopra la media, metà sotto: se no l'età giusta sarebbe sempre la più grande (docs/controllo, D01-08).
      const older = rng.fork("sopra la media").bool();
      return { form, n, m, next: (form === "leaves") === older ? m - shift : m + shift };
    }
    case "swap": {
      const n = rng.int(5, 25);
      const m = rng.int(20, 45);
      const next = m + rng.intExcept(-3, 3, [0]);
      const out = rng.int(16, 70);
      const x = out + n * (next - m);
      return x >= 16 && x <= 80 && x !== next && out !== m ? { form, ctx: rng.int(0, SWAPS.length - 1), n, m, out, next } : null;
    }
    case "transfer": {
      const [na, nb] = [rng.int(5, 20), rng.pick([4, 7, 8, 9, 11, 14, 15, 19, 24] as const)];
      const [ma, mb] = [rng.int(20, 50), rng.int(20, 50)];
      const next = ma + rng.intExcept(-3, 3, [0]);
      const age = na * ma - (na - 1) * next;
      const after = R(nb * mb + age, nb + 1);
      return age >= 14 && age <= 85 && isTidy(after, 1) && ma !== mb && !after.eq(mb) ? { form, ctx: rng.int(0, TRANSFERS.length - 1), na, ma, next, nb, mb } : null;
    }
  }
}

/** La forma si sceglie una volta sola: le estrazioni si ripetono dentro la forma, così i pesi restano quelli. */
function buildModel(level: Level, rng: Rng_): { readonly model: Model; readonly composite: Composite<Value> } {
  const form = rng.pick(FORMS[level as 2 | 3 | 4 | 5]);
  for (;;) {
    const model = buildForm(form, rng);
    const composite = model && compositeOf(model);
    if (model && composite && composite.count >= (level >= 4 ? 4 : 3)) return { model, composite };
  }
}

// ───────────────────────────── testo e indizi ─────────────────────────────

function promptOf(model: Model): string {
  switch (model.form) {
    case "ratio": {
      const c = at(MIXES, model.ctx);
      return `${c.ratio(model.a, model.b)} ${c.values(model.m1, model.m2)} ${c.ask} ${DECIMAL}`;
    }
    case "percent": {
      const c = at(MIXES, model.ctx);
      return `${c.share(model.p)} ${c.values(model.m1, model.m2)} ${c.ask} ${DECIMAL}`;
    }
    case "missing": {
      const c = at(TRIALS, model.ctx);
      return `${c.text(model.n, model.m, model.goal)} ${c.ask(model.k)} ${ONLY_NUMBER}`;
    }
    case "second":
      return `${at(SECONDS, model.ctx).text(model.n1, model.m1, model.n2, model.all)} ${DECIMAL}`;
    case "size":
      return `In un gruppo l'età media è $${model.m}$ anni. Arriva una persona di $${model.v}$ anni e l'età media diventa $${model.next}$ anni. Quante persone c'erano nel gruppo prima dell'arrivo? ${ONLY_NUMBER}`;
    case "means":
      return at(MIXES, model.ctx).three(model.all, model.m1, model.m2);
    case "other": {
      const c = at(MIXES, model.ctx);
      return `${c.ratio(model.a, model.b)} ${c.known(model.all, model.m2)} ${c.askFirst}`;
    }
    case "leaves":
      return `In un gruppo di $${model.n}$ persone l'età media è $${model.m}$ anni. Una persona se ne va e l'età media diventa $${model.next}$ anni. L'età di chi è uscito, in anni, è:`;
    case "joins":
      return `In un gruppo di $${model.n}$ persone l'età media è $${model.m}$ anni. Arriva una persona in più e l'età media diventa $${model.next}$ anni. L'età di chi è entrato, in anni, è:`;
    case "swap":
      return `${at(SWAPS, model.ctx).text(model.n, model.m, model.out, model.next)} ${ONLY_NUMBER}`;
    case "transfer":
      return `${at(TRANSFERS, model.ctx).text(model.na, model.ma, model.nb, model.mb, model.next)} ${DECIMAL}`;
  }
}

function hintsOf(model: Model): readonly [string, string] {
  switch (model.form) {
    case "ratio":
      return ["I due gruppi sono grandi uguali? Se no, le due medie non pesano uguale.", `Prova con $${model.a}$ da una parte e $${model.b}$ dall'altra: calcola il totale di ogni gruppo, sommali e dividi per quanti sono in tutto.`];
    case "percent":
      return ["I due gruppi sono grandi uguali? Se no, le due medie non pesano uguale.", "Usa le due percentuali, scritte come decimali, come pesi. Oppure prova con $100$ in tutto."];
    case "missing":
      return ["Le medie non si sommano, i totali sì. Qual è il totale adesso?", "Calcola il totale che serve alla fine, con il numero **finale** dei dati, e togli quello che c'è già."];
    case "second":
      return ["Le medie non si sottraggono, i totali sì.", "Il totale di tutti meno il totale del primo gruppo è il totale del secondo. Poi dividi per quanti sono nel secondo."];
    case "size":
      return ["Chiama $n$ il numero delle persone. Quanto vale la somma delle età prima, e dopo?", "Dopo l'arrivo le persone sono $n + 1$: scrivi la somma delle età in due modi e uguagliali."];
    case "means":
      return ["Dai un nome alle due quantità che non conosci e scrivi il totale in due modi.", "Dall'equazione porta un'incognita da una parte e l'altra dall'altra, poi ricava il rapporto. Controlla quale gruppo ha la media più vicina a quella di tutti: è il più grande."];
    case "other":
      return ["La media di tutti è una media ponderata: quali sono i pesi?", "Trasforma il rapporto in frazioni del totale, chiama $x$ la media che manca e scrivi l'equazione."];
    case "leaves":
    case "joins":
      return ["Le età degli altri non servono una per una: che cosa sai della loro somma?", "Calcola la somma delle età prima e dopo, ognuna con il **suo** numero di persone."];
    case "swap":
      return ["Quante persone ci sono alla fine? Che cosa cambia, allora, nella somma delle età?", "Somma prima, meno chi esce, più chi entra, uguale somma dopo."];
    case "transfer":
      return ["Prima di guardare B, che cosa ti dice il cambiamento della media di A?", "Dalle due somme di A ricava l'età di chi si sposta. Poi aggiorna la somma di B e il numero delle sue persone."];
  }
}

function optionText(model: Model, value: Value): string {
  if (value !== "insufficient") return `$${model.form === "means" ? fractionLatex(value) : L(value)}$`;
  return `non si può dire senza ${model.form === "means" || model.form === "other" ? `sapere ${at(MIXES, model.ctx).count}` : "conoscere le età degli altri"}`;
}

const draftOf = (level: Level, model: Model, composite: Composite<Value>): ExerciseDraft => ({
  prompt: promptOf(model),
  answer: answerOf(level, composite, (value) => optionText(model, value)),
  steps: composite.steps,
  hints: hintsOf(model),
});

// ───────────────────────────── verifica indipendente ─────────────────────────────

/** n dati tutti uguali allo stesso valore. */
const same = (n: number | bigint, value: Rational | number): (Rational | number)[] => Array<Rational | number>(Number(n)).fill(value);

/** Con gruppi veri, i dati scritti uno per uno: messa la risposta nel testo, tornano le medie. */
function checks(exercise: Exercise): boolean {
  const { model } = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
  const shown = shownValue(exercise.answer);
  if (shown === null) return false;
  switch (model.form) {
    case "ratio":
      return meanOf([...same(2 * model.a, model.m1), ...same(2 * model.b, model.m2)]).eq(shown);
    case "percent":
      return meanOf([...same(model.p, model.m1), ...same(100 - model.p, model.m2)]).eq(shown);
    case "missing":
      return meanOf([...same(model.n, model.m), ...same(model.k, shown)]).eq(model.goal);
    case "second":
      return meanOf([...same(model.n1, model.m1), ...same(model.n2, shown)]).eq(model.all);
    case "size":
      return shown.isInteger() && meanOf([...same(shown.n, model.m), model.v]).eq(model.next);
    case "means":
      return meanOf([...same(shown.n, model.m1), ...same(shown.d, model.m2)]).eq(model.all);
    case "other":
      return meanOf([...same(model.a, shown), ...same(model.b, model.m2)]).eq(model.all);
    case "leaves":
      // Chi resta ha la nuova media; con chi è uscito torna quella di prima.
      return meanOf([...same(model.n - 1, model.next), shown]).eq(model.m);
    case "joins":
      return meanOf([...same(model.n, model.m), shown]).eq(model.next);
    case "swap": {
      // Chi resta, con chi esce, ha la media di prima; con chi entra, quella nuova.
      const stay = R(model.n * model.m - model.out, model.n - 1);
      return meanOf([...same(model.n - 1, stay), model.out]).eq(model.m) && meanOf([...same(model.n - 1, stay), shown]).eq(model.next);
    }
    case "transfer": {
      // Chi si sposta: con lui e chi resta (media nuova) A ha la media di prima. Da B, togliendolo, si torna a mb.
      const age = shown.mul(model.nb + 1).sub(model.nb * model.mb);
      return meanOf([...same(model.na - 1, model.next), age]).eq(model.ma) && meanOf([...same(model.nb, model.mb), age]).eq(shown);
    }
  }
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M15.A05",
  lesson: "V1.M15.L03",
  title: "Medie nei problemi",
  levels: [2, 3, 4, 5],
  parts: [MEANS, CHANGES, EQUATIONS],
  errors: ["STAT.MEDIA_PONDERATA", "STAT.MEDIA_AGGIORNATA", "ALG.COEFFICIENTE_INVERTITO", "CALC.SEGNO_TRASPORTO", "CALC.RAPPORTO_PARTE_TUTTO", "LOG.DATI_INSUFFICIENTI"],
  limits: { maxInteger: 5_000, maxDenominator: 100 },
  generate: ({ level, rng }) => {
    const { model, composite } = buildModel(level, rng);
    return draftOf(level, model, composite);
  },
  verify: checks,
});
