// V1.M07.A06.g1 — Problemi con i sistemi (lezione V1.M07.L06).
//
// All'indietro: si scelgono prima le due quantità cercate (x; y), poi il testo del problema con i
// numeri che ne vengono (totale, incasso, interessi, prezzo scontato). La risposta è il vettore delle
// due quantità nelle caselle, nell'ordine scritto nel testo. Le risposte sbagliate rifanno il conto:
// - LOG.COPPIA_ORDINATA: le due quantità nell'ordine sbagliato;
// - CALC.SEGNO_TRASPORTO: da x + y = N si ricava y = N + x;
// - ALG.COEFFICIENTE_INVERTITO: da K·x = D si scrive x = K/D (livello 1);
// - CALC.PERCENTUALE: il p% di x scritto p·x (livello 2), oppure lo sconto preso al posto del prezzo
//   scontato (livello 3).
// Una risposta sbagliata con numeri fuori dai limiti (o un sistema sbagliato senza una soluzione sola) si scarta.
//
// Livello 1: due quantità con un totale e un valore (biglietti, monete, teste e zampe): numeri interi.
// Livello 2: due conti con interessi percentuali diversi.
// Livello 3: due articoli con sconti percentuali diversi: si paga la parte che resta.

import { defineGenerator, type ExerciseDraft, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { columnVector, type Matrix } from "../../../motore/linalg";
import { num } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { cleanRationals, equationLatex, numLatex, paren, solveExact } from "../../comuni/linear-systems";
import { distinctWrongMatrices } from "../../comuni/wrong";

type Rng_ = GeneratorContext["rng"];
type Row = readonly [number, number, number];

const LIMITS = { maxInteger: 1_000_000, maxDenominator: 100 } as const;
const R = (value: number | Rational) => Rational.from(value);

type WrongError = "LOG.COPPIA_ORDINATA" | "CALC.SEGNO_TRASPORTO" | "ALG.COEFFICIENTE_INVERTITO" | "CALC.PERCENTUALE";

/** Un tipo di problema: come si chiamano le quantità e come si scrive il testo. */
interface Story {
  readonly kind: "count" | "interest" | "discount";
  /** Testo del problema (senza la richiesta delle caselle). */
  readonly text: string;
  /** Che cosa sono x e y, con l'unità, per il passo 1. */
  readonly unknowns: readonly [string, string];
  /** Le condizioni sulle incognite (naturali, positive). */
  readonly condition: string;
  /** Le parole per la risposta: «biglietti interi», «euro sul primo conto». */
  readonly answer: readonly [string, string];
  /** La spiegazione della seconda equazione, per il passo 2. */
  readonly second: string;
}

interface Model {
  readonly level: number;
  readonly story: Story;
  /** x + y = total (prima equazione) e a·x + b·y = c (seconda, già senza denominatori). */
  readonly total: number;
  readonly second: Row;
  readonly solution: readonly [number, number];
  readonly slips: readonly { readonly error: WrongError; readonly values: readonly Rational[] }[];
}

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

function buildModel(level: number, rng: Rng_): Model {
  // La forma del testo si sceglie una volta sola.
  const variant = rng.pick([0, 1, 2] as const);
  for (let attempt = 0; attempt < 500; attempt++) {
    const draft = level === 1 ? drawCount(rng, variant) : level === 2 ? drawInterest(rng, variant) : drawDiscount(rng, variant);
    if (!draft) continue;
    const slips = slipsOf(draft);
    if (slips.length >= (level === 1 ? 2 : 3)) return { ...draft, slips };
  }
  throw new Error("V1.M07.A06.g1: nessun problema adatto trovato.");
}

type Draft = Omit<Model, "slips">;

/** Livello 1: N oggetti di due tipi, con un valore totale. */
function drawCount(rng: Rng_, variant: 0 | 1 | 2): Draft | null {
  const x = rng.int(3, 40);
  const y = rng.int(3, 40);
  if (x === y) return null;
  const total = x + y;
  switch (variant) {
    case 0: {
      const [a, b] = rng.pick([[8, 5], [10, 6], [12, 7], [9, 6], [15, 10], [7, 4]] as const);
      const income = a * x + b * y;
      return {
        level: 1, total, second: [a, b, income], solution: [x, y],
        story: {
          kind: "count",
          text: `Per una partita sono stati venduti $${total}$ biglietti, alcuni interi da $${a}$ euro e gli altri ridotti da $${b}$ euro. L'incasso è stato di $${income}$ euro. Quanti biglietti interi e quanti ridotti sono stati venduti?`,
          unknowns: ["numero dei biglietti interi", "numero dei biglietti ridotti"], condition: "numeri naturali",
          answer: ["biglietti interi", "biglietti ridotti"], second: `L'incasso è $${income}$ euro: $${equationLatex([a, b], income)}$`,
        },
      };
    }
    case 1: {
      const value = 2 * x + y;
      return {
        level: 1, total, second: [2, 1, value], solution: [x, y],
        story: {
          kind: "count",
          text: `In un salvadanaio ci sono $${total}$ monete, alcune da $2$ euro e le altre da $1$ euro, per un totale di $${value}$ euro. Quante sono le monete da $2$ euro e quante quelle da $1$ euro?`,
          unknowns: ["numero delle monete da $2$ euro", "numero delle monete da $1$ euro"], condition: "numeri naturali",
          answer: ["monete da $2$ euro", "monete da $1$ euro"], second: `Il valore è $${value}$ euro: $${equationLatex([2, 1], value)}$`,
        },
      };
    }
    case 2: {
      const legs = 2 * x + 4 * y;
      return {
        level: 1, total, second: [2, 4, legs], solution: [x, y],
        story: {
          kind: "count",
          text: `In un cortile ci sono galline e conigli: in tutto $${total}$ teste e $${legs}$ zampe. Quante sono le galline e quanti i conigli?`,
          unknowns: ["numero delle galline", "numero dei conigli"], condition: "numeri naturali",
          answer: ["galline", "conigli"], second: `Una gallina ha $2$ zampe, un coniglio $4$: $${equationLatex([2, 4], legs)}$`,
        },
      };
    }
  }
}

/** Livello 2: due conti con interessi del p% e del q%. */
function drawInterest(rng: Rng_, variant: 0 | 1 | 2): Draft | null {
  const step = rng.pick([100, 500, 1000]);
  const x = step * rng.int(1, 12);
  const y = step * rng.int(1, 12);
  if (x === y) return null;
  const [p, q] = [rng.int(1, 6), rng.int(1, 6)];
  if (p === q) return null;
  const total = x + y;
  const interest = (p * x + q * y) / 100;
  if (!Number.isInteger(interest)) return null;
  const who = ["Giulia", "Marco", "Sara"][variant] as string;
  const what = ["due conti", "due fondi", "due libretti di risparmio"][variant] as string;
  return {
    level: 2, total, second: [p, q, 100 * interest], solution: [x, y],
    story: {
      kind: "interest",
      text: `${who} divide $${total}$ euro tra ${what}: il primo rende il $${p}\\%$ all'anno, il secondo il $${q}\\%$. Dopo un anno gli interessi sono in tutto $${interest}$ euro. Quanto ha messo sul primo e quanto sul secondo?`,
      unknowns: ["euro sul primo", "euro sul secondo"], condition: "numeri positivi",
      answer: ["euro sul primo", "euro sul secondo"],
      second: `Il $${p}\\%$ di $x$ è $\\dfrac{${p}}{100}x$: $\\dfrac{${p}}{100}x + \\dfrac{${q}}{100}y = ${interest}$; moltiplicando **tutti** i termini per $100$: $${equationLatex([p, q], 100 * interest)}$`,
    },
  };
}

/** Livello 3: due articoli scontati del p% e del q%. */
function drawDiscount(rng: Rng_, variant: 0 | 1 | 2): Draft | null {
  const x = 10 * rng.int(2, 20);
  const y = 10 * rng.int(2, 20);
  if (x === y) return null;
  const p = rng.pick([10, 20, 25, 30, 40, 50]);
  const q = rng.pick([10, 20, 25, 30, 40, 50]);
  if (p === q) return null;
  const paid = ((100 - p) * x + (100 - q) * y) / 100;
  if (!Number.isInteger(paid)) return null;
  const total = x + y;
  const [first, second] = [["una giacca", "un paio di scarpe"], ["una bicicletta", "un casco"], ["un tablet", "una custodia"]][variant] as [string, string];
  return {
    level: 3, total, second: [100 - p, 100 - q, 100 * paid], solution: [x, y],
    story: {
      kind: "discount",
      text: `Senza sconti, ${first} e ${second} costano in tutto $${total}$ euro. Con lo sconto del $${p}\\%$ su ${first} e del $${q}\\%$ su ${second} si pagano $${paid}$ euro. Quanto costano, senza sconto, ${first} e ${second}?`,
      unknowns: [`prezzo di ${first} senza sconto, in euro`, `prezzo di ${second} senza sconto, in euro`], condition: "numeri positivi",
      answer: [`euro per ${first}`, `euro per ${second}`],
      second: `Con lo sconto del $${p}\\%$ si paga il $${100 - p}\\%$ del prezzo, cioè $\\dfrac{${100 - p}}{100}x$; allo stesso modo $\\dfrac{${100 - q}}{100}y$. Moltiplicando per $100$: $${equationLatex([100 - p, 100 - q], 100 * paid)}$`,
    },
  };
}

// ───────────────────────────── conti con l'errore ─────────────────────────────

function slipsOf(draft: Draft): Model["slips"] {
  const { total, second, solution } = draft;
  const [a, b, c] = second;
  const candidates: { error: WrongError; values: Rational[] | null }[] = [];
  if (draft.story.kind === "interest") {
    // Il p% di x scritto p·x: la seconda equazione senza il fattore 100 sul secondo membro.
    candidates.push({ error: "CALC.PERCENTUALE", values: solveExact([[1, 1, total], [a, b, c / 100]]) });
  }
  if (draft.story.kind === "discount") {
    // Lo sconto preso al posto del prezzo pagato: p·x + q·y = 100·V.
    candidates.push({ error: "CALC.PERCENTUALE", values: solveExact([[1, 1, total], [100 - a, 100 - b, c]]) });
  }
  candidates.push({ error: "LOG.COPPIA_ORDINATA", values: [R(solution[1]), R(solution[0])] });
  // y = N + x: come se la prima equazione fosse −x + y = N.
  candidates.push({ error: "CALC.SEGNO_TRASPORTO", values: solveExact([[-1, 1, total], [a, b, c]]) });
  if (draft.level === 1) {
    const k = R(a - b);
    const d = R(c - b * total);
    if (!d.isZero() && !k.isZero()) {
      const xWrong = k.div(d);
      candidates.push({ error: "ALG.COEFFICIENTE_INVERTITO", values: [xWrong, R(total).sub(xWrong)] });
    }
  }
  const correct = vector(solution.map((value) => R(value)));
  const usable = candidates.filter((c): c is { error: WrongError; values: Rational[] } => c.values !== null && cleanRationals(c.values, LIMITS.maxInteger, LIMITS.maxDenominator));
  return distinctWrongMatrices(correct, usable.map((c) => ({ error: c.error, value: vector(c.values) }))).map((wrong) => ({
    error: wrong.error as WrongError,
    values: wrong.value.rows.map((row) => (row[0]?.kind === "num" ? row[0].value : Rational.ZERO)),
  }));
}

const vector = (values: readonly Rational[]): Matrix => columnVector(values.map((value) => num(value)));

// ───────────────────────────── scrittura ─────────────────────────────

function draftOf(model: Model): ExerciseDraft {
  const { story, total, second, solution } = model;
  const [a, b, c] = second;
  const [x0, y0] = solution;
  const k = a - b;
  const d = c - b * total;
  const steps: SolutionStep[] = [
    { text: `**Passo 1.** $x$ = ${story.unknowns[0]}; $y$ = ${story.unknowns[1]}: ${story.condition}.` },
    { text: `**Passo 2.** ${story.kind === "count" ? `In tutto sono $${total}$` : story.kind === "interest" ? `In tutto sono $${total}$ euro` : `Senza sconti costano in tutto $${total}$ euro`}: $x + y = ${total}$. ${story.second}.` },
    {
      text:
        `**Passo 3.** Dalla prima, $y = ${total} - x$ (il termine $x$ passa a destra con il segno cambiato). Nella seconda: ` +
        `$${a}x + ${b}\\left(${total} - x\\right) = ${c}$, cioè $${a}x + ${b * total} - ${b}x = ${c}$, quindi $${k === 1 ? "" : k === -1 ? "-" : k}x = ${c} - ${b * total} = ${d}$` +
        `${Math.abs(k) === 1 && k === 1 ? "" : `, e $x = \\dfrac{${d}}{${k}} = ${x0}$`}. Poi $y = ${total} - ${paren(x0)} = ${y0}$.`,
    },
    {
      text:
        `**Passo 4.** $${x0}$ e $${y0}$ sono ${story.condition}: la soluzione è accettabile. Sul testo: $${x0} + ${y0} = ${total}$ e ` +
        `$${a} \\cdot ${x0} + ${b} \\cdot ${y0} = ${c}$${story.kind === "count" ? "" : ` (cioè $${numLatex(R(c).div(100))}$ euro dopo aver diviso per $100$)`}.`,
    },
    { text: `**Passo 5.** $${x0}$ ${story.answer[0]} e $${y0}$ ${story.answer[1]}. Nelle caselle, nell'ordine: $${x0}$ e $${y0}$.` },
  ];
  const correct = vector(solution.map((value) => R(value)));
  return {
    prompt: `${story.text}\n\nScrivi nelle caselle, nell'ordine, ${story.kind === "count" ? `il numero di ${story.answer[0]} e il numero di ${story.answer[1]}` : story.kind === "interest" ? "gli euro messi sul primo e quelli messi sul secondo" : `i due prezzi senza sconto, in euro: prima ${story.answer[0].replace("euro per ", "")}, poi ${story.answer[1].replace("euro per ", "")}`}.`,
    answer: { kind: "matrix", correct, wrong: model.slips.map((slip) => ({ error: slip.error, value: vector(slip.values) })) },
    steps,
    hints: [
      "Chiama $x$ e $y$ le due quantità che cerchi, nell'ordine della domanda: ogni informazione del testo diventa un'equazione.",
      story.kind === "count"
        ? "Una equazione dice quanti sono in tutto ($x + y = \\ldots$), l'altra quanto valgono in tutto."
        : story.kind === "interest"
          ? "Il $p\\%$ di una quantità $x$ è $\\dfrac{p}{100}x$: scrivi gli interessi così e moltiplica tutto per $100$."
          : "Con uno sconto del $p\\%$ si paga il $(100 - p)\\%$ del prezzo: la seconda equazione parla di quello che si paga.",
    ],
  };
}

export default defineGenerator({
  code: "V1.M07.A06.g1",
  skill: "V1.M07.A06",
  lesson: "V1.M07.L06",
  title: "Problemi con i sistemi",
  levels: [1, 2, 3],
  errors: ["LOG.COPPIA_ORDINATA", "CALC.SEGNO_TRASPORTO", "ALG.COEFFICIENTE_INVERTITO", "CALC.PERCENTUALE"],
  limits: LIMITS,
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  // Verifica indipendente: le due quantità rispettano le informazioni del testo, ricalcolate dalle
  // grandezze del problema (numero, prezzi, percentuali), e sono accettabili (positive).
  verify: (exercise) => {
    const { answer } = exercise;
    if (answer.kind !== "matrix") return false;
    const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
    const values = answer.correct.rows.map((row) => (row[0]?.kind === "num" ? row[0].value : null));
    if (values.length !== 2 || values.some((value) => value === null || value.sign() <= 0)) return false;
    const [x, y] = values as [Rational, Rational];
    const [a, b, c] = model.second;
    const solved = solveExact([[1, 1, model.total], [a, b, c]]);
    return x.add(y).eq(model.total) && x.mul(a).add(y.mul(b)).eq(c) && solved !== null && solved[0]?.eq(x) === true;
  },
});
