// V1.M10.A01.g1 — Conversioni tra gradi e radianti (risposta: un angolo esatto).
//
// Costruzione all'indietro: si sceglie prima l'angolo come multiplo razionale di π (r·π), poi lo si
// scrive nell'unità del testo; la risposta è lo stesso angolo nell'altra unità. Il testo chiede la forma
// (radianti: multiplo di π; gradi: con il simbolo °), e la risposta dichiara il vincolo `radians` o `degrees`.
//
// Livello 1: multipli di 10°, 15°, 18° tra 10° e 360°, in un verso o nell'altro (210° → 7π/6, 5π/4 → 225°).
// Livello 2: multipli di 5° anche negativi e oltre il giro (−125°, 470°); radianti con denominatori 5, 9,
//            10, 12, 18, 36 (7π/12 → 105°).
// Livello 3: con i primi (25°30′ → 17π/120), oppure l'angolo in [0; 2π) con lo stesso lato finale di un
//            angolo orientato negativo o di più giri (750° → π/6), come nella lezione V1.M10.L01.
//
// Errori tipici, rifatti sui numeri (d gradi, r·π radianti):
//   TRIG.GRADI_RADIANTI       verso i radianti moltiplica solo per π (dπ), oppure dimentica π (d/180),
//                             oppure prende π = 360° (d/360·π); verso i gradi dimentica il simbolo
//                             (225 invece di 225°), prende π = 360° (450°) oppure non toglie π (225π°);
//   ALG.COEFFICIENTE_INVERTITO capovolge la proporzione: (180/d)·π, oppure 180°/r;
//   TRIG.PERIODICITA          nel livello 3 non toglie i giri: l'angolo convertito ma non ridotto.
//
// Verifica: il motore valuta i gradi in radianti (30° vale π/6): testo e risposta devono valere lo stesso
// numero; per la riduzione, la differenza è un multiplo di 2π e la risposta sta in [0; 2π).

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { degrees, evaluate, fn, mul, neg, num, pi, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { step } from "../../comuni/equations";
import { degreesExpr, degreeValue, radians, reduceTurn, type Angle } from "../../comuni/trig";
import { distinctWrongExpressions } from "../../comuni/wrong";

const CODE = "V1.M10.A01.g1";
type Rng_ = GeneratorContext["rng"];
const R = (n: number, d = 1): Rational => Rational.of(n, d);

type Model =
  /** Dai gradi (con primi, se minutes > 0) ai radianti. */
  | { readonly kind: "toRadians"; readonly deg: number; readonly minutes: number }
  /** Dai radianti (r·π) ai gradi. */
  | { readonly kind: "toDegrees"; readonly r: Angle }
  /** L'angolo in [0; 2π) con lo stesso lato finale di deg gradi. */
  | { readonly kind: "reduce"; readonly deg: number };

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

/** I multipli di 10°, di 15° e di 18° tra 10° e 360°. */
const LEVEL1_DEGREES: readonly number[] = Array.from({ length: 360 }, (_, k) => k + 1).filter((d) => d % 10 === 0 || d % 15 === 0 || d % 18 === 0);

function buildLevel1(rng: Rng_): Model {
  const d = rng.pick(LEVEL1_DEGREES);
  return rng.bool() ? { kind: "toRadians", deg: d, minutes: 0 } : { kind: "toDegrees", r: R(d, 180) };
}

function buildLevel2(rng: Rng_): Model {
  if (rng.bool(0.55)) {
    // Multipli di 5° che non sono multipli di 15° (25°, 100°, 325°), oppure negativi o oltre il giro.
    const d = rng.bool(0.5) ? 5 * rng.intExcept(1, 72, Array.from({ length: 24 }, (_, k) => 3 * (k + 1))) : 5 * rng.intExcept(-72, 144, Array.from({ length: 73 }, (_, k) => k));
    return { kind: "toRadians", deg: d, minutes: 0 };
  }
  const q = rng.pick([5, 9, 10, 12, 18, 36]);
  for (;;) {
    const p = rng.intExcept(-2 * q, 4 * q, [0]);
    const r = R(p, q);
    if (r.d === BigInt(q)) return { kind: "toDegrees", r };
  }
}

function buildLevel3(rng: Rng_): Model {
  if (rng.bool(0.4)) {
    // Gradi e primi: 30′ è mezzo grado, 15′ un quarto, 45′ tre quarti.
    return { kind: "toRadians", deg: rng.int(1, 179), minutes: rng.pick([15, 30, 45]) };
  }
  // Angolo orientato negativo o di più giri, multiplo di 15° (così il ridotto è un radiante «pulito»).
  const turns = rng.pick([-2, -1, -1, 1, 1, 2]);
  const rest = 15 * rng.int(1, 23);
  return { kind: "reduce", deg: rest + 360 * turns };
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = level === 1 ? buildLevel1(rng) : level === 2 ? buildLevel2(rng) : buildLevel3(rng);
    if (wrongAnswers(model).length >= (level === 1 ? 2 : 3)) return model;
  }
}

// ───────────────────────────── risposta e risposte sbagliate ─────────────────────────────

/** I gradi del testo come numero razionale (25°30′ vale 25,5). */
const degreesOf = (model: { readonly deg: number; readonly minutes: number }): Rational => R(model.deg).add(R(model.minutes, 60));

/** L'angolo in gradi (anche con un numero non intero di gradi: è il risultato di un errore). */
function degreeExpr(value: Rational): Expr {
  if (value.sign() < 0) return neg(degrees(num(value.neg())));
  return degrees(num(value));
}

function correctOf(model: Model): Expr {
  switch (model.kind) {
    case "toRadians":
      return radians(degreesOf(model).div(180));
    case "toDegrees":
      return degreesExpr(model.r);
    case "reduce":
      return radians(reduceTurn(R(model.deg, 180)));
  }
}

/** Un multiplo di π, scartato se il numero davanti è troppo grande o troppo spezzato. */
function piMultiple(error: ErrorCode, k: Rational): ExpectedWrong<Expr> | null {
  return k.abs().cmp(720) > 0 || k.d > 360n ? null : { error, value: radians(k) };
}

function wrongAnswers(model: Model): ExpectedWrong<Expr>[] {
  const correct = correctOf(model);
  const candidates: (ExpectedWrong<Expr> | null)[] = [];
  switch (model.kind) {
    case "toRadians": {
      const d = degreesOf(model);
      candidates.push(piMultiple("TRIG.GRADI_RADIANTI", d));
      candidates.push(piMultiple("ALG.COEFFICIENTE_INVERTITO", R(180).div(d)));
      candidates.push(d.div(180).d > 360n ? null : { error: "TRIG.GRADI_RADIANTI", value: num(d.div(180)) });
      candidates.push(piMultiple("TRIG.GRADI_RADIANTI", d.div(360)));
      break;
    }
    case "toDegrees": {
      const d = degreeValue(model.r);
      candidates.push({ error: "TRIG.GRADI_RADIANTI", value: num(d) });
      candidates.push({ error: "TRIG.GRADI_RADIANTI", value: degreeExpr(d.mul(2)) });
      const inverted = R(180).div(model.r);
      candidates.push(inverted.isInteger() && inverted.abs().cmp(1080) <= 0 ? { error: "ALG.COEFFICIENTE_INVERTITO", value: degreeExpr(inverted) } : null);
      // π non tolto: 5π/4 · 180° scritto 225π°.
      candidates.push({ error: "TRIG.GRADI_RADIANTI", value: d.sign() < 0 ? neg(degrees(mul(num(d.neg()), pi))) : degrees(mul(num(d), pi)) });
      break;
    }
    case "reduce": {
      const reduced = reduceTurn(R(model.deg, 180));
      candidates.push({ error: "TRIG.PERIODICITA", value: radians(R(model.deg, 180)) });
      candidates.push(piMultiple("TRIG.GRADI_RADIANTI", degreeValue(reduced)));
      candidates.push(reduced.isZero() ? null : piMultiple("ALG.COEFFICIENTE_INVERTITO", reduced.inv()));
      break;
    }
  }
  return distinctWrongExpressions(correct, candidates);
}

// ───────────────────────────── passaggi e testo ─────────────────────────────

const l = (r: Rational): string => toLatex(num(r));

/** I gradi del testo scritti come nel testo: 25°30′ oppure −125°. */
function promptDegrees(model: { readonly deg: number; readonly minutes: number }): string {
  if (model.minutes > 0) return toLatex(degrees(model.deg, model.minutes));
  return toLatex(degreeExpr(R(model.deg)));
}

function stepsOf(model: Model): SolutionStep[] {
  switch (model.kind) {
    case "toRadians": {
      const d = degreesOf(model);
      const ratio = d.div(180);
      // 25°30′ diventa 25,5°: i primi sono sessantesimi di grado.
      const decimals = model.minutes === 30 ? 1 : 2;
      const shown = model.minutes > 0 ? `${d.toDecimalString(decimals).replace(",", "{,}")}` : `${Math.abs(model.deg)}`;
      const first = model.minutes > 0 ? `${model.minutes} primi sono $\\frac{${model.minutes}}{60} = ${l(R(model.minutes, 60))}$ di grado, quindi $${promptDegrees(model)} = ${shown}^\\circ$. ` : "";
      const sign = d.sign() < 0 ? "-" : "";
      return [
        step(`**Passo 1.** ${first}Scrivi la proporzione: gradi su $180^\\circ$ uguale a radianti su $\\pi$.`, `\\frac{\\alpha}{\\pi} = ${sign}\\frac{${shown}}{180}`),
        step(`**Passo 2.** Ricava $\\alpha$ e semplifica la frazione.`, `\\alpha = ${l(ratio)}\\,\\pi = ${toLatex(correctOf(model))}`),
      ];
    }
    case "toDegrees": {
      const angle = toLatex(radians(model.r));
      return [
        step(`**Passo 1.** Scrivi la proporzione: gradi su $180^\\circ$ uguale a radianti su $\\pi$. Il $\\pi$ si semplifica.`, `\\frac{\\alpha^\\circ}{180^\\circ} = \\frac{${angle}}{\\pi} = ${l(model.r)}`),
        step(`**Passo 2.** Ricava la misura in gradi: moltiplica per $180^\\circ$ e scrivi il simbolo del grado.`, `\\alpha^\\circ = ${l(model.r)} \\cdot 180^\\circ = ${toLatex(correctOf(model))}`),
      ];
    }
    case "reduce": {
      const turns = Math.floor(model.deg / 360);
      const rest = model.deg - 360 * turns;
      const r = R(rest, 180);
      const how = turns > 0 ? `togli ${turns === 1 ? "un giro" : `${turns} giri`}: $${model.deg}^\\circ - ${turns === 1 ? "" : `${turns} \\cdot `}360^\\circ = ${rest}^\\circ$` : `aggiungi ${-turns === 1 ? "un giro" : `${-turns} giri`}: $${promptDegrees({ deg: model.deg, minutes: 0 })} + ${-turns === 1 ? "" : `${-turns} \\cdot `}360^\\circ = ${rest}^\\circ$`;
      return [
        step(`**Giri.** Angoli che differiscono di un numero intero di giri hanno lo stesso lato finale: ${how}, che sta tra $0^\\circ$ e $360^\\circ$.`),
        step(`**Passo 1.** Scrivi la proporzione per $${rest}^\\circ$.`, `\\frac{\\alpha}{\\pi} = \\frac{${rest}}{180}`),
        step(`**Passo 2.** Ricava $\\alpha$ e semplifica.`, `\\alpha = ${l(r)}\\,\\pi = ${toLatex(correctOf(model))}`),
      ];
    }
  }
}

function promptOf(model: Model): string {
  switch (model.kind) {
    case "toRadians":
      return `Scrivi in radianti l'angolo di $${promptDegrees(model)}$. Dai la misura esatta, come multiplo di $\\pi$.`;
    case "toDegrees":
      return `Scrivi in gradi l'angolo di $${toLatex(radians(model.r))}$ radianti. Scrivi il simbolo del grado.`;
    case "reduce":
      return `Trova la misura in radianti, tra $0$ (compreso) e $2\\pi$ (escluso), dell'angolo che ha lo stesso lato finale dell'angolo orientato di $${promptDegrees({ deg: model.deg, minutes: 0 })}$.`;
  }
}

function draftOf(model: Model): ExerciseDraft {
  const toDegrees = model.kind === "toDegrees";
  return {
    prompt: promptOf(model),
    answer: { kind: "number", correct: correctOf(model), wrong: wrongAnswers(model), mode: exact, form: [toDegrees ? "degrees" : "radians"] },
    steps: stepsOf(model),
    hints: [
      model.kind === "reduce" ? "Prima togli o aggiungi giri interi ($360^\\circ$) finché l'angolo sta tra $0^\\circ$ e $360^\\circ$." : "A quanti radianti corrispondono $180^\\circ$?",
      toDegrees
        ? "Usa la proporzione $\\dfrac{\\alpha^\\circ}{180^\\circ} = \\dfrac{\\alpha}{\\pi}$: dividendo per $\\pi$ resta un numero, da moltiplicare per $180^\\circ$."
        : "Usa la proporzione $\\dfrac{\\alpha}{\\pi} = \\dfrac{\\alpha^\\circ}{180^\\circ}$: moltiplica i gradi per $\\dfrac{\\pi}{180}$, non solo per $\\pi$.",
    ],
  };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

/** L'angolo del testo in radianti, calcolato dal motore (i gradi valgono in radianti). */
function promptValue(model: Model): number {
  switch (model.kind) {
    case "toRadians":
      return evaluate(model.minutes > 0 ? degrees(model.deg, model.minutes) : degreeExpr(R(model.deg)));
    case "toDegrees":
      return evaluate(radians(model.r));
    case "reduce":
      return evaluate(fn("deg", num(model.deg)));
  }
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M10.A01",
  lesson: "V1.M10.L01",
  title: "Gradi e radianti",
  levels: [1, 2, 3],
  errors: ["TRIG.GRADI_RADIANTI", "ALG.COEFFICIENTE_INVERTITO", "TRIG.PERIODICITA"],
  limits: { maxInteger: 1500, maxDenominator: 360 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify: (exercise: Exercise) => {
    if (exercise.answer.kind !== "number") return false;
    const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
    const given = promptValue(model);
    const answer = evaluate(exercise.answer.correct);
    if (model.kind !== "reduce") return Math.abs(given - answer) < 1e-9;
    const turns = (given - answer) / (2 * Math.PI);
    return answer >= 0 && answer < 2 * Math.PI - 1e-9 && Math.abs(turns - Math.round(turns)) < 1e-9;
  },
});
