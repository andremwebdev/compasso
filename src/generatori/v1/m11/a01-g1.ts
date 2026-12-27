// V1.M11.A01.g1 — Angoli complementari, supplementari, opposti al vertice (risposta: un angolo in gradi).
//
// Costruzione all'indietro: si sceglie prima l'ampiezza cercata (intera) e, ai livelli 2 e 3, il valore
// intero di x; i binomi in x del testo si costruiscono intorno, così l'equazione ha soluzione intera.
//
// Livello 1: il complementare o il supplementare di un angolo acuto, oppure l'angolo adiacente a uno dei
//            quattro formati da due rette incidenti.
// Livello 2: due angoli complementari o supplementari misurano (ax + b)° e (cx + d)°: quanto misura il primo?
// Livello 3: due angoli opposti al vertice misurano (ax + b)° e (cx + d)°: quanto misura ciascuno degli
//            altri due angoli? (Prima l'equazione degli opposti, poi l'adiacente: due teoremi insieme.)
//
// Errori tipici, rifatti sui numeri:
//   GEO.COMPLEMENTARE_SUPPLEMENTARE  90° al posto di 180° (o il contrario): 180° − α per il complementare,
//                                    l'equazione con l'altra somma, l'adiacente preso come 90° − θ;
//   CALC.SEGNO_TRASPORTO             nell'equazione un termine noto portato di là senza cambiare segno;
//   TRIG.GRADI_RADIANTI              la misura senza il simbolo del grado (55 invece di 55°: vale 55 radianti);
//   LOG.ALTRA_DOMANDA                il secondo angolo al posto del primo, i due angoli del testo al posto degli «altri
//                                    due», il valore di x al posto dell'angolo.
//
// Verifica: dalla risposta si ricava x con il binomio del primo angolo e si controlla la relazione del testo
// (somma 90° o 180°, opposti uguali, adiacenti supplementari), in gradi, con i numeri del modello.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { evaluate, num, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { step } from "../../comuni/equations";
import { deg, degLatex, linearAngleLatex, linearLatex } from "../../comuni/geometry";
import { distinctWrongExpressions } from "../../comuni/wrong";

const CODE = "V1.M11.A01.g1";
type Rng_ = GeneratorContext["rng"];

type Model =
  /** Il complementare (total 90) o il supplementare (total 180) di alpha; «adjacent»: due rette incidenti. */
  | { readonly kind: "direct"; readonly total: 90 | 180; readonly alpha: number; readonly adjacent: boolean }
  /** Due angoli (a x + b)° e (c x + d)° con somma total; si chiede il primo. */
  | { readonly kind: "sum"; readonly total: 90 | 180; readonly x: number; readonly a: number; readonly b: number; readonly c: number; readonly d: number }
  /** Due angoli opposti al vertice (a x + b)° e (c x + d)°; si chiede l'adiacente. */
  | { readonly kind: "opposite"; readonly x: number; readonly a: number; readonly b: number; readonly c: number; readonly d: number };

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

function buildLevel1(rng: Rng_): Model {
  const form = rng.pick(["complement", "supplement", "adjacent"] as const);
  const alpha = rng.int(5, 85);
  return { kind: "direct", total: form === "complement" ? 90 : 180, alpha, adjacent: form === "adjacent" };
}

function buildLevel2(rng: Rng_): Model {
  const total = rng.pick([90, 180, 180] as const);
  const x = rng.int(3, total === 90 ? 15 : 30);
  const a = rng.int(1, 5);
  const c = rng.int(1, 4);
  const first = rng.int(10, total - 10);
  const b = first - a * x;
  const d = total - first - c * x;
  return { kind: "sum", total, x, a, b, c, d };
}

function buildLevel3(rng: Rng_): Model {
  const theta = rng.int(15, 85);
  const x = rng.int(3, 25);
  const a = rng.int(2, 6);
  const c = rng.intExcept(1, 5, [a]);
  return { kind: "opposite", x, a, b: theta - a * x, c, d: theta - c * x };
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = level === 1 ? buildLevel1(rng) : level === 2 ? buildLevel2(rng) : buildLevel3(rng);
    if (model.kind !== "direct" && (Math.abs(model.b) > 90 || Math.abs(model.d) > 90 || model.b === 0 || model.d === 0)) continue;
    if (wrongAnswers(model).length >= (level === 1 ? 2 : 3)) return model;
  }
}

// ───────────────────────────── i conti ─────────────────────────────

/** La misura cercata, in gradi. */
function answerDegrees(model: Model): number {
  switch (model.kind) {
    case "direct":
      return model.total - model.alpha;
    case "sum":
      return model.a * model.x + model.b;
    case "opposite":
      return 180 - (model.a * model.x + model.b);
  }
}

/** La soluzione di p·x = q, se è intera (altrimenti null). */
function intSolution(p: number, q: number): number | null {
  if (p === 0) return null;
  const r = Rational.of(q, p);
  return r.isInteger() ? Number(r.n) : null;
}

/** Un'altra quantità del problema al posto di quella chiesta (fuori da wrongAnswers, da cui dipendono i numeri: D04-04). */
function otherQuantities(model: Model): ExpectedWrong<Expr>[] {
  if (model.kind === "direct") return [];
  const right = answerDegrees(model);
  const other = model.kind === "sum" ? model.total - right : 180 - right;
  return [
    {
      error: "LOG.ALTRA_DOMANDA",
      value: deg(other),
      note: model.kind === "sum"
        ? "Questa è la misura del **secondo** angolo: la domanda chiede il primo."
        : `Questi sono i due angoli del testo, opposti al vertice. La domanda chiede gli **altri** due: stanno accanto a questi, e con loro formano un angolo piatto, $180^{\\circ} - ${degLatex(other)}$.`,
    },
    { error: "LOG.ALTRA_DOMANDA", value: deg(model.x), note: "Questo è il valore di $x$. La domanda chiede un angolo: $x$ va messo nell'espressione che lo misura." },
  ];
}

function wrongAnswers(model: Model): ExpectedWrong<Expr>[] {
  const right = answerDegrees(model);
  const candidates: (ExpectedWrong<Expr> | null)[] = [];
  const angle = (value: number | null, error: ErrorCode): ExpectedWrong<Expr> | null => (value === null || value <= 0 || value >= 360 ? null : { error, value: deg(value) });
  switch (model.kind) {
    case "direct":
      candidates.push(angle((model.total === 90 ? 180 : 90) - model.alpha, "GEO.COMPLEMENTARE_SUPPLEMENTARE"));
      break;
    case "sum": {
      const other = model.total === 90 ? 180 : 90;
      const xOther = intSolution(model.a + model.c, other - model.b - model.d);
      candidates.push(angle(xOther === null ? null : model.a * xOther + model.b, "GEO.COMPLEMENTARE_SUPPLEMENTARE"));
      const xSign = intSolution(model.a + model.c, model.total + model.b + model.d);
      candidates.push(angle(xSign === null ? null : model.a * xSign + model.b, "CALC.SEGNO_TRASPORTO"));
      break;
    }
    case "opposite": {
      const theta = model.a * model.x + model.b;
      candidates.push(angle(90 - theta, "GEO.COMPLEMENTARE_SUPPLEMENTARE"));
      // a x + b = c x + d risolta portando b di là senza cambiare segno: (a − c) x = d + b.
      const xSign = intSolution(model.a - model.c, model.d + model.b);
      candidates.push(angle(xSign === null ? null : 180 - (model.a * xSign + model.b), "CALC.SEGNO_TRASPORTO"));
      break;
    }
  }
  candidates.push({ error: "TRIG.GRADI_RADIANTI", value: num(right), note: `Il numero è giusto, ma manca il simbolo del grado: $${right}$ da solo vuol dire $${right}$ radianti, che sono molti giri. Scrivi $${degLatex(right)}$.` });
  return distinctWrongExpressions(deg(right), candidates).slice(0, 4);
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const RELATION: Readonly<Record<90 | 180, string>> = { 90: "complementari", 180: "supplementari" };

function promptOf(model: Model): string {
  const tail = "Scrivi la misura in gradi, con il simbolo del grado.";
  switch (model.kind) {
    case "direct":
      if (model.adjacent) return `Due rette si incontrano in un punto e formano quattro angoli. Uno di questi misura $${degLatex(model.alpha)}$. Quanto misura ciascuno dei due angoli adiacenti a questo? ${tail}`;
      return `Quanto misura il ${model.total === 90 ? "complementare" : "supplementare"} di un angolo di $${degLatex(model.alpha)}$? ${tail}`;
    case "sum":
      return `Due angoli ${RELATION[model.total]} misurano $${linearAngleLatex(model.a, model.b)}$ e $${linearAngleLatex(model.c, model.d)}$. Quanto misura il primo? ${tail}`;
    case "opposite":
      return `Due rette si incontrano in un punto e formano quattro angoli. Due angoli opposti al vertice misurano $${linearAngleLatex(model.a, model.b)}$ e $${linearAngleLatex(model.c, model.d)}$. Quanto misura ciascuno degli altri due angoli? ${tail}`;
  }
}

function stepsOf(model: Model): SolutionStep[] {
  const right = answerDegrees(model);
  switch (model.kind) {
    case "direct":
      if (model.adjacent) return [step(`**Adiacenti.** Un angolo adiacente a quello di $${degLatex(model.alpha)}$ forma con lui un angolo piatto: sono supplementari.`, `180^{\\circ} - ${degLatex(model.alpha)} = ${degLatex(right)}`), step(`**L'altro.** I due angoli adiacenti sono opposti al vertice tra loro: misurano tutti e due $${degLatex(right)}$.`)];
      return [step(`**La somma.** Due angoli ${RELATION[model.total]} hanno somma $${degLatex(model.total)}$.`, `${degLatex(model.total)} - ${degLatex(model.alpha)} = ${degLatex(right)}`)];
    case "sum": {
      const sumX = model.a + model.c;
      const sumK = model.b + model.d;
      return [
        step(`**L'equazione.** Due angoli ${RELATION[model.total]} hanno somma $${degLatex(model.total)}$:`, `(${linearLatex(model.a, model.b)}) + (${linearLatex(model.c, model.d)}) = ${model.total}`),
        step(`**Risolvi.** Sommi i termini simili e porti il termine noto a destra cambiandogli segno:`, `${linearLatex(sumX, 0)} = ${model.total} ${sumK >= 0 ? "-" : "+"} ${Math.abs(sumK)} = ${sumX * model.x} \\quad\\Rightarrow\\quad x = ${model.x}`),
        step(`**Il primo angolo.** $${linearLatex(model.a, model.b)} = ${model.a === 1 ? "" : `${model.a} \\cdot `}${model.x} ${model.b >= 0 ? "+" : "-"} ${Math.abs(model.b)} = ${right}$: misura $${degLatex(right)}$ (l'altro misura $${degLatex(model.total - right)}$, e la somma torna).`),
      ];
    }
    case "opposite": {
      const theta = model.a * model.x + model.b;
      // Le x dalla parte del coefficiente maggiore, così il coefficiente resta positivo.
      const p = Math.abs(model.a - model.c);
      const q = model.a > model.c ? model.d - model.b : model.b - model.d;
      return [
        step(`**Opposti al vertice.** Due angoli opposti al vertice sono congruenti ([[V1.M11.T01]]):`, `${linearLatex(model.a, model.b)} = ${linearLatex(model.c, model.d)}`),
        step(`**Risolvi.** Porti le $x$ da una parte e i termini noti dall'altra, cambiando segno a quelli che passano dall'altra parte:`, `${linearLatex(p, 0)} = ${q} \\quad\\Rightarrow\\quad x = ${model.x}`),
        step(`**I due opposti.** Misurano $${linearLatex(model.a, model.b)} = ${theta}$, cioè $${degLatex(theta)}$ (controllo: anche $${linearLatex(model.c, model.d)} = ${theta}$).`),
        step(`**Gli altri due.** Ognuno è adiacente a un angolo di $${degLatex(theta)}$, quindi supplementare:`, `180^{\\circ} - ${degLatex(theta)} = ${degLatex(right)}`),
      ];
    }
  }
}

function hintsOf(model: Model): readonly [string, string] {
  switch (model.kind) {
    case "direct":
      return model.adjacent
        ? ["Due angoli adiacenti formano insieme un angolo piatto: che cosa vuol dire per le loro ampiezze?", "Sottrai l'angolo dato da $180^{\\circ}$."]
        : ["Complementari: somma $90^{\\circ}$; supplementari: somma $180^{\\circ}$. Quale dei due ti serve?", `Sottrai l'angolo dato da $${degLatex(model.total)}$.`];
    case "sum":
      return [`Che cosa sai della somma di due angoli ${RELATION[model.total]}?`, `Scrivi l'equazione «primo angolo + secondo angolo = ${model.total}», ricava $x$ e poi sostituiscilo nel primo binomio.`];
    case "opposite":
      return ["Due angoli opposti al vertice come sono tra loro? E un angolo adiacente a uno di loro?", "Uguaglia i due binomi per trovare $x$; poi l'angolo adiacente è il supplementare di quello trovato."];
  }
}

function draftOf(model: Model): ExerciseDraft {
  return {
    prompt: promptOf(model),
    answer: { kind: "number", correct: deg(answerDegrees(model)), wrong: distinctWrongExpressions(deg(answerDegrees(model)), [...otherQuantities(model), ...wrongAnswers(model)]), mode: exact, form: ["degrees"] },
    steps: stepsOf(model),
    hints: hintsOf(model),
  };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

function verify(exercise: Exercise): boolean {
  if (exercise.answer.kind !== "number") return false;
  const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
  // La risposta in gradi (il motore vale 30° = π/6).
  const answer = (evaluate(exercise.answer.correct) * 180) / Math.PI;
  const close = (u: number, v: number): boolean => Math.abs(u - v) < 1e-9;
  if (!(answer > 0 && answer < 180)) return false;
  switch (model.kind) {
    case "direct":
      return close(answer + model.alpha, model.total);
    case "sum": {
      const x = (answer - model.b) / model.a;
      return close(answer + model.c * x + model.d, model.total);
    }
    case "opposite": {
      // L'opposto è il supplementare della risposta: deve valere tanto il primo binomio quanto il secondo.
      const theta = 180 - answer;
      const x = (theta - model.b) / model.a;
      return close(model.c * x + model.d, theta) && theta > 0;
    }
  }
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M11.A01",
  lesson: "V1.M11.L01",
  title: "Angoli complementari, supplementari, opposti al vertice",
  levels: [1, 2, 3],
  errors: ["GEO.COMPLEMENTARE_SUPPLEMENTARE", "CALC.SEGNO_TRASPORTO", "TRIG.GRADI_RADIANTI", "LOG.ALTRA_DOMANDA"],
  limits: { maxInteger: 360, maxDenominator: 1 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify,
});
