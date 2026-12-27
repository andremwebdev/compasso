// V1.M11.A02.g1 — Angoli formati da due parallele e una trasversale (risposta: un angolo in gradi).
//
// Costruzione all'indietro: si sceglie prima l'ampiezza dell'angolo noto (intera, non retta) e, ai livelli
// 2 e 3, il valore intero di x; i binomi in x del testo si costruiscono intorno.
//
// Livello 1: un angolo misura α; quanto misura il suo alterno (interno o esterno), il corrispondente o il
//            coniugato (interno o esterno)?
// Livello 2: due angoli di una coppia (alterni, corrispondenti o coniugati) misurano (ax + b)° e (cx + d)°:
//            quanto misura il primo?
// Livello 3: due passi: due angoli alterni interni misurano (ax + b)° e (cx + d)°; quanto misura il
//            coniugato interno del primo? (Prima la congruenza per trovare x, poi il supplementare.)
//
// Errori tipici, rifatti sui numeri:
//   GEO.ANGOLI_PARALLELE   coniugati presi congruenti, oppure alterni e corrispondenti presi supplementari;
//                          nel livello 3 in tutti e due i passi;
//   CALC.SEGNO_TRASPORTO   nell'equazione un termine noto portato di là senza cambiare segno;
//   TRIG.GRADI_RADIANTI    la misura senza il simbolo del grado.
//
// Verifica: dalla risposta si risale a x (con la relazione dell'ultimo passo) e si controlla la relazione
// della coppia del testo (uguali o con somma 180°) in gradi.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { evaluate, num, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { step } from "../../comuni/equations";
import { deg, degLatex, linearAngleLatex, linearLatex } from "../../comuni/geometry";
import { distinctWrongExpressions } from "../../comuni/wrong";

const CODE = "V1.M11.A02.g1";
type Rng_ = GeneratorContext["rng"];

type Pair = "alterni interni" | "alterni esterni" | "corrispondenti" | "coniugati interni" | "coniugati esterni";
const PAIRS: readonly Pair[] = ["alterni interni", "alterni esterni", "corrispondenti", "coniugati interni", "coniugati esterni"];
const congruent = (pair: Pair): boolean => !pair.startsWith("coniugati");

/** Il nome di un angolo della coppia, al singolare: «il suo alterno interno», «il suo corrispondente». */
const SINGULAR: Readonly<Record<Pair, string>> = {
  "alterni interni": "alterno interno",
  "alterni esterni": "alterno esterno",
  corrispondenti: "corrispondente",
  "coniugati interni": "coniugato interno",
  "coniugati esterni": "coniugato esterno",
};

type Model =
  | { readonly kind: "direct"; readonly pair: Pair; readonly alpha: number }
  | { readonly kind: "binomial"; readonly pair: Pair; readonly x: number; readonly a: number; readonly b: number; readonly c: number; readonly d: number }
  /** Due passi: la coppia congruente in x, poi il coniugato interno del primo. */
  | { readonly kind: "twoSteps"; readonly pair: Pair; readonly x: number; readonly a: number; readonly b: number; readonly c: number; readonly d: number };

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

/** Un'ampiezza intera tra 20° e 160°, non retta (con l'angolo retto coniugati e alterni coincidono). */
const angleOf = (rng: Rng_): number => rng.intExcept(20, 160, [90]);

function buildLevel1(rng: Rng_): Model {
  return { kind: "direct", pair: rng.pick(PAIRS), alpha: angleOf(rng) };
}

/** I binomi (a x + b)° e (c x + d)° di due angoli che misurano first e second. */
function binomials(rng: Rng_, first: number, second: number): { x: number; a: number; b: number; c: number; d: number } {
  const x = rng.int(3, 30);
  const a = rng.int(1, 5);
  const c = rng.intExcept(1, 5, [a]);
  return { x, a, b: first - a * x, c, d: second - c * x };
}

function buildLevel2(rng: Rng_): Model {
  const pair = rng.pick(PAIRS);
  const first = angleOf(rng);
  return { kind: "binomial", pair, ...binomials(rng, first, congruent(pair) ? first : 180 - first) };
}

function buildLevel3(rng: Rng_): Model {
  const first = angleOf(rng);
  // Solo gli alterni interni: il primo angolo è interno, quindi ha un coniugato interno.
  return { kind: "twoSteps", pair: "alterni interni", ...binomials(rng, first, first) };
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = level === 1 ? buildLevel1(rng) : level === 2 ? buildLevel2(rng) : buildLevel3(rng);
    if (model.kind !== "direct" && (Math.abs(model.b) > 90 || Math.abs(model.d) > 90 || model.b === 0 || model.d === 0)) continue;
    if (wrongAnswers(model).length >= (level === 1 ? 2 : 3)) return model;
  }
}

// ───────────────────────────── i conti ─────────────────────────────

/** Il primo angolo (quello del primo binomio, o l'angolo noto). */
const firstAngle = (model: Model): number => (model.kind === "direct" ? model.alpha : model.a * model.x + model.b);

function answerDegrees(model: Model): number {
  switch (model.kind) {
    case "direct":
      return congruent(model.pair) ? model.alpha : 180 - model.alpha;
    case "binomial":
      return firstAngle(model);
    case "twoSteps":
      return 180 - firstAngle(model);
  }
}

/** La soluzione intera di p·x = q, oppure null. */
function intSolution(p: number, q: number): number | null {
  if (p === 0) return null;
  const r = Rational.of(q, p);
  return r.isInteger() ? Number(r.n) : null;
}

/**
 * x dall'equazione della coppia: uguali (a x + b = c x + d) oppure supplementari (somma 180). Con
 * `signSlip` il termine noto passa dall'altra parte senza cambiare segno.
 */
function solveX(model: Exclude<Model, { kind: "direct" }>, asCongruent: boolean, signSlip: boolean): number | null {
  if (asCongruent) return intSolution(model.a - model.c, signSlip ? model.d + model.b : model.d - model.b);
  return intSolution(model.a + model.c, signSlip ? 180 + model.b + model.d : 180 - model.b - model.d);
}

function wrongAnswers(model: Model): ExpectedWrong<Expr>[] {
  const right = answerDegrees(model);
  const angle = (value: number | null, error: ErrorCode): ExpectedWrong<Expr> | null => (value === null || value <= 0 || value >= 360 ? null : { error, value: deg(value) });
  const candidates: (ExpectedWrong<Expr> | null)[] = [];
  switch (model.kind) {
    case "direct":
      candidates.push(angle(180 - right, "GEO.ANGOLI_PARALLELE"));
      break;
    case "binomial": {
      const eq = congruent(model.pair);
      const xWrongRelation = solveX(model, !eq, false);
      candidates.push(angle(xWrongRelation === null ? null : model.a * xWrongRelation + model.b, "GEO.ANGOLI_PARALLELE"));
      const xSlip = solveX(model, eq, true);
      candidates.push(angle(xSlip === null ? null : model.a * xSlip + model.b, "CALC.SEGNO_TRASPORTO"));
      break;
    }
    case "twoSteps": {
      // Secondo passo sbagliato: il coniugato preso congruente.
      candidates.push(angle(firstAngle(model), "GEO.ANGOLI_PARALLELE"));
      // Primo passo sbagliato: la coppia presa supplementare.
      const xWrongRelation = solveX(model, false, false);
      candidates.push(angle(xWrongRelation === null ? null : 180 - (model.a * xWrongRelation + model.b), "GEO.ANGOLI_PARALLELE"));
      const xSlip = solveX(model, true, true);
      candidates.push(angle(xSlip === null ? null : 180 - (model.a * xSlip + model.b), "CALC.SEGNO_TRASPORTO"));
      break;
    }
  }
  candidates.push({ error: "TRIG.GRADI_RADIANTI", value: num(right), note: `Il numero è giusto, ma manca il simbolo del grado: $${right}$ da solo vuol dire $${right}$ radianti, che sono molti giri. Scrivi $${degLatex(right)}$.` });
  return distinctWrongExpressions(deg(right), candidates).slice(0, 4);
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const INTRO = "Due rette parallele sono tagliate da una trasversale.";
const TAIL = "Scrivi la misura in gradi, con il simbolo del grado.";

function promptOf(model: Model): string {
  switch (model.kind) {
    case "direct":
      return `${INTRO} Uno degli angoli formati misura $${degLatex(model.alpha)}$. Quanto misura il suo ${SINGULAR[model.pair]}? ${TAIL}`;
    case "binomial":
      return `${INTRO} Due angoli ${model.pair} misurano $${linearAngleLatex(model.a, model.b)}$ e $${linearAngleLatex(model.c, model.d)}$. Quanto misura il primo? ${TAIL}`;
    case "twoSteps":
      return `${INTRO} Due angoli ${model.pair} misurano $${linearAngleLatex(model.a, model.b)}$ e $${linearAngleLatex(model.c, model.d)}$. Quanto misura il coniugato interno del primo? ${TAIL}`;
  }
}

/** I passaggi per trovare x e il primo angolo. */
function binomialSteps(model: Exclude<Model, { kind: "direct" }>): SolutionStep[] {
  const eq = congruent(model.pair);
  const first = firstAngle(model);
  const p1 = linearLatex(model.a, model.b);
  const p2 = linearLatex(model.c, model.d);
  if (eq) {
    const p = Math.abs(model.a - model.c);
    const q = model.a > model.c ? model.d - model.b : model.b - model.d;
    return [
      step(`**La relazione.** Con due rette parallele gli angoli ${model.pair} sono congruenti ([[V1.M11.T02]]):`, `${p1} = ${p2}`),
      step(`**Risolvi.** Porti le $x$ da una parte e i termini noti dall'altra, cambiando segno a quelli che passano dall'altra parte:`, `${linearLatex(p, 0)} = ${q} \\quad\\Rightarrow\\quad x = ${model.x}`),
      step(`**Il primo angolo.** $${p1} = ${first}$, cioè $${degLatex(first)}$ (controllo: anche $${p2} = ${first}$).`),
    ];
  }
  const sumX = model.a + model.c;
  const sumK = model.b + model.d;
  return [
    step(`**La relazione.** Con due rette parallele gli angoli ${model.pair} sono supplementari:`, `(${p1}) + (${p2}) = 180`),
    step(`**Risolvi.** Sommi i termini simili e porti il termine noto a destra cambiandogli segno:`, `${linearLatex(sumX, 0)} = 180 ${sumK >= 0 ? "-" : "+"} ${Math.abs(sumK)} = ${sumX * model.x} \\quad\\Rightarrow\\quad x = ${model.x}`),
    step(`**Il primo angolo.** $${p1} = ${first}$, cioè $${degLatex(first)}$ (l'altro misura $${degLatex(180 - first)}$: la somma è $180^{\\circ}$).`),
  ];
}

function stepsOf(model: Model): SolutionStep[] {
  const right = answerDegrees(model);
  switch (model.kind) {
    case "direct":
      return congruent(model.pair)
        ? [step(`**La relazione.** Con due rette parallele gli angoli ${model.pair} sono congruenti ([[V1.M11.T02]] e angoli opposti al vertice).`), step(`**Il risultato.** Il ${SINGULAR[model.pair]} misura anche lui $${degLatex(right)}$.`)]
        : [step(`**La relazione.** Con due rette parallele gli angoli ${model.pair} sono supplementari, non congruenti.`), step(`**Il conto.**`, `180^{\\circ} - ${degLatex(model.alpha)} = ${degLatex(right)}`)];
    case "binomial":
      return binomialSteps(model);
    case "twoSteps":
      return [...binomialSteps(model), step(`**Il coniugato interno.** È supplementare del primo angolo:`, `180^{\\circ} - ${degLatex(firstAngle(model))} = ${degLatex(right)}`)];
  }
}

function hintsOf(model: Model): readonly [string, string] {
  const relation = "Alterni e corrispondenti: congruenti. Coniugati: supplementari.";
  switch (model.kind) {
    case "direct":
      return [`Gli angoli ${model.pair} sono congruenti o supplementari?`, relation];
    case "binomial":
      return [`Gli angoli ${model.pair} sono congruenti o supplementari?`, `${relation} Scrivi l'equazione in $x$, risolvila e sostituisci $x$ nel primo binomio.`];
    case "twoSteps":
      return ["Ci sono due passi: prima trovi il primo angolo, poi il suo coniugato interno.", "Gli angoli alterni interni sono congruenti: uguaglia i binomi e ricava $x$. Il coniugato interno è il supplementare."];
  }
}

function draftOf(model: Model): ExerciseDraft {
  return {
    prompt: promptOf(model),
    answer: { kind: "number", correct: deg(answerDegrees(model)), wrong: wrongAnswers(model), mode: exact, form: ["degrees"] },
    steps: stepsOf(model),
    hints: hintsOf(model),
  };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

function verify(exercise: Exercise): boolean {
  if (exercise.answer.kind !== "number") return false;
  const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
  const answer = (evaluate(exercise.answer.correct) * 180) / Math.PI;
  const close = (u: number, v: number): boolean => Math.abs(u - v) < 1e-9;
  if (!(answer > 0 && answer < 180)) return false;
  switch (model.kind) {
    case "direct":
      return close(congruent(model.pair) ? answer : 180 - answer, model.alpha);
    case "binomial":
    case "twoSteps": {
      const first = model.kind === "binomial" ? answer : 180 - answer;
      const x = (first - model.b) / model.a;
      const second = model.c * x + model.d;
      return congruent(model.pair) ? close(first, second) : close(first + second, 180);
    }
  }
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M11.A02",
  lesson: "V1.M11.L02",
  title: "Angoli tra parallele e trasversale",
  levels: [1, 2, 3],
  errors: ["GEO.ANGOLI_PARALLELE", "CALC.SEGNO_TRASPORTO", "TRIG.GRADI_RADIANTI"],
  limits: { maxInteger: 360, maxDenominator: 1 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify,
});
