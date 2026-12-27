// V1.M11.A10.g1 — Superfici e volumi di prismi, parallelepipedi, piramidi (risposta: un numero esatto).
//
// Costruzione all'indietro: si scelgono prima le misure che rendono i conti esatti: spigoli interi per il
// parallelepipedo; per la piramide regolare a base quadrata una terna pitagorica (metà lato di base, altezza,
// apotema) metà delle volte, altrimenti numeri qualsiasi con i radicali; apotema o spigolo laterale interi
// quando sono dati.
//
// Livello 1: volume o superficie totale di un parallelepipedo rettangolo; volume di una piramide con base
//            rettangolare.
// Livello 2: diagonale del parallelepipedo rettangolo; superficie laterale o totale della piramide regolare a
//            base quadrata, dall'altezza (prima l'apotema con Pitagora).
// Livello 3: piramide regolare a base quadrata: il volume dall'apotema (prima l'altezza), oppure la
//            superficie laterale dallo spigolo laterale (prima l'apotema, nella faccia).
//
// Errori tipici, rifatti sui numeri:
//   GEO.FORMULA_SOLIDO      volume della piramide senza il terzo (o diviso per 2); l'altezza al posto
//                           dell'apotema nella superficie laterale; superficie e volume scambiati; la base
//                           dimenticata nella superficie totale;
//   GEO.LATO_ALTEZZA        l'apotema usato come altezza della piramide, lo spigolo laterale come apotema;
//   GEO.PITAGORA_IPOTENUSA  nel triangolo rettangolo i quadrati sommati invece che sottratti (o il contrario);
//   ALG.RADICE_SOMMA        √(a² + b²) = a + b, √(a² − b²) = a − b.
//
// Verifica: con le coordinate dei vertici (in virgola mobile): volumi con il prodotto misto (la piramide
// divisa in due tetraedri), aree delle facce con il prodotto vettoriale, diagonale come distanza.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { evaluate, num, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { step } from "../../comuni/equations";
import { smallNumbers, surdExpr, surdLatex } from "../../comuni/trig";
import { distinctWrongExpressions } from "../../comuni/wrong";

const CODE = "V1.M11.A10.g1";
type Rng_ = GeneratorContext["rng"];
const R = (n: number, d = 1): Rational => Rational.of(n, d);
const S = (n: number | Rational): Surd => Surd.from(typeof n === "number" ? R(n) : n);

type Model =
  | { readonly kind: "boxVolume" | "boxSurface" | "boxDiagonal"; readonly a: number; readonly b: number; readonly c: number }
  | { readonly kind: "pyramidVolume"; readonly a: number; readonly b: number; readonly h: number }
  /** Piramide regolare a base quadrata di lato 2m e altezza h (interi): la superficie laterale o totale. */
  | { readonly kind: "pyramidSurface"; readonly m: number; readonly h: number; readonly total: boolean }
  /** Lato di base 2m e apotema ap (interi): il volume. */
  | { readonly kind: "volumeFromApothem"; readonly m: number; readonly ap: number }
  /** Lato di base 2m e spigolo laterale l (interi): la superficie laterale. */
  | { readonly kind: "lateralFromEdge"; readonly m: number; readonly l: number };

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

/** Metà del lato di base: con una terna pitagorica (metà delle volte) i segmenti che servono sono interi. */
const TRIPLES: readonly (readonly [number, number])[] = [
  [3, 4],
  [4, 3],
  [5, 12],
  [12, 5],
  [6, 8],
  [8, 6],
  [8, 15],
  [9, 12],
];

function buildLevel(level: number, rng: Rng_): Model {
  if (level === 1) {
    const kind = rng.pick(["boxVolume", "boxSurface", "pyramidVolume"] as const);
    if (kind === "pyramidVolume") return { kind, a: rng.int(2, 12), b: rng.int(2, 12), h: 3 * rng.int(1, 6) };
    return { kind, a: rng.int(2, 12), b: rng.int(2, 12), c: rng.int(2, 12) };
  }
  if (level === 2) {
    if (rng.bool(0.4)) return { kind: "boxDiagonal", a: rng.int(1, 9), b: rng.int(1, 9), c: rng.int(1, 12) };
    const [m, h] = rng.bool() ? rng.pick(TRIPLES) : [rng.int(1, 9), rng.int(2, 15)];
    return { kind: "pyramidSurface", m, h, total: rng.bool() };
  }
  const m = rng.int(1, 9);
  if (rng.bool()) return { kind: "volumeFromApothem", m, ap: rng.int(m + 1, m + 10) };
  // Lo spigolo laterale l deve superare la semidiagonale della base, m√2: l² > 2m².
  return { kind: "lateralFromEdge", m, l: rng.int(Math.floor(m * Math.SQRT2) + 1, Math.floor(m * Math.SQRT2) + 10) };
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = buildLevel(level, rng);
    const { right, wrong } = answers(model);
    if ([right, ...wrong.map((w) => w.value)].every((v) => smallNumbers(v, 20000)) && wrong.length >= (level === 1 ? 2 : 3)) return model;
  }
}

// ───────────────────────────── i conti esatti ─────────────────────────────

function answers(model: Model): { right: Expr; wrong: ExpectedWrong<Expr>[] } {
  const c: { error: ErrorCode; value: Surd | null }[] = [];
  let right: Surd;
  const pos = (v: Surd): Surd | null => (v.sign() > 0 ? v : null);
  switch (model.kind) {
    case "boxVolume":
    case "boxSurface":
    case "boxDiagonal": {
      const { a, b, c: h } = model;
      const volume = S(a * b * h);
      const lateral = S(2 * (a + b) * h);
      const total = S(2 * (a * b + a * h + b * h));
      if (model.kind === "boxVolume") {
        right = volume;
        c.push({ error: "GEO.FORMULA_SOLIDO", value: total }, { error: "GEO.FORMULA_SOLIDO", value: lateral });
      } else if (model.kind === "boxSurface") {
        right = total;
        c.push({ error: "GEO.FORMULA_SOLIDO", value: volume }, { error: "GEO.FORMULA_SOLIDO", value: lateral });
      } else {
        right = Surd.sqrt(a * a + b * b + h * h);
        c.push({ error: "ALG.RADICE_SOMMA", value: S(a + b + h) });
        // La diagonale della base presa per la diagonale del solido, con Pitagora sbagliato sul secondo triangolo.
        c.push({ error: "GEO.PITAGORA_IPOTENUSA", value: h * h > a * a + b * b ? Surd.sqrt(h * h - a * a - b * b) : a * a + b * b > h * h ? Surd.sqrt(a * a + b * b - h * h) : null });
        c.push({ error: "ALG.RADICE_SOMMA", value: Surd.sqrt(a * a + b * b).add(h) });
      }
      break;
    }
    case "pyramidVolume": {
      const base = model.a * model.b;
      right = S(R(base * model.h, 3));
      c.push({ error: "GEO.FORMULA_SOLIDO", value: S(base * model.h) }, { error: "GEO.FORMULA_SOLIDO", value: S(R(base * model.h, 2)) });
      break;
    }
    case "pyramidSurface": {
      const side = 2 * model.m;
      const base = side * side;
      const lat = (ap: Surd): Surd => ap.mul(4 * side).div(2);
      const withBase = (v: Surd): Surd => (model.total ? v.add(base) : v);
      right = withBase(lat(Surd.sqrt(model.h * model.h + model.m * model.m)));
      c.push({ error: "GEO.FORMULA_SOLIDO", value: withBase(lat(S(model.h))) });
      c.push({ error: "GEO.PITAGORA_IPOTENUSA", value: model.h !== model.m ? withBase(lat(Surd.sqrt(Math.abs(model.h * model.h - model.m * model.m)))) : null });
      c.push({ error: "ALG.RADICE_SOMMA", value: withBase(lat(S(model.h + model.m))) });
      if (model.total) c.push({ error: "GEO.FORMULA_SOLIDO", value: lat(Surd.sqrt(model.h * model.h + model.m * model.m)) });
      break;
    }
    case "volumeFromApothem": {
      const base = 4 * model.m * model.m;
      const vol = (h: Surd): Surd => h.mul(base).div(3);
      const h = Surd.sqrt(model.ap * model.ap - model.m * model.m);
      right = vol(h);
      c.push({ error: "GEO.LATO_ALTEZZA", value: vol(S(model.ap)) });
      c.push({ error: "GEO.PITAGORA_IPOTENUSA", value: vol(Surd.sqrt(model.ap * model.ap + model.m * model.m)) });
      c.push({ error: "ALG.RADICE_SOMMA", value: pos(vol(S(model.ap - model.m))) });
      c.push({ error: "GEO.FORMULA_SOLIDO", value: h.mul(base) });
      break;
    }
    case "lateralFromEdge": {
      const side = 2 * model.m;
      const lat = (ap: Surd): Surd => ap.mul(4 * side).div(2);
      right = lat(Surd.sqrt(model.l * model.l - model.m * model.m));
      c.push({ error: "GEO.LATO_ALTEZZA", value: lat(S(model.l)) });
      c.push({ error: "GEO.PITAGORA_IPOTENUSA", value: lat(Surd.sqrt(model.l * model.l + model.m * model.m)) });
      c.push({ error: "ALG.RADICE_SOMMA", value: pos(lat(S(model.l - model.m))) });
      break;
    }
  }
  return { right: surdExpr(right), wrong: distinctWrongExpressions(surdExpr(right), c.map((w) => (w.value === null ? null : { error: w.error, value: surdExpr(w.value) }))).slice(0, 4) };
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const TAIL = "Scrivi il valore esatto.";
const BOX = (m: { a: number; b: number; c: number }): string => `Un parallelepipedo rettangolo ha gli spigoli lunghi $${m.a}$, $${m.b}$ e $${m.c}$.`;
const PYR = "Una piramide regolare ha per base un quadrato";

function promptOf(model: Model): string {
  switch (model.kind) {
    case "boxVolume":
      return `${BOX(model)} Quanto vale il suo volume? ${TAIL}`;
    case "boxSurface":
      return `${BOX(model)} Quanto vale la sua superficie totale? ${TAIL}`;
    case "boxDiagonal":
      return `${BOX(model)} Quanto è lunga la sua diagonale? ${TAIL}`;
    case "pyramidVolume":
      return `Una piramide ha per base un rettangolo di lati $${model.a}$ e $${model.b}$ e altezza $${model.h}$. Quanto vale il suo volume? ${TAIL}`;
    case "pyramidSurface":
      return `${PYR} di lato $${2 * model.m}$ e ha altezza $${model.h}$. Quanto vale la sua superficie ${model.total ? "totale" : "laterale"}? ${TAIL}`;
    case "volumeFromApothem":
      return `${PYR} di lato $${2 * model.m}$, e il suo apotema (l'altezza di una faccia laterale) è lungo $${model.ap}$. Quanto vale il suo volume? ${TAIL}`;
    case "lateralFromEdge":
      return `${PYR} di lato $${2 * model.m}$, e i suoi spigoli laterali sono lunghi $${model.l}$. Quanto vale la sua superficie laterale? ${TAIL}`;
  }
}

function stepsOf(model: Model): SolutionStep[] {
  const R_ = toLatex(answers(model).right);
  switch (model.kind) {
    case "boxVolume":
      return [step("**Il volume.** Area di base per altezza, cioè il prodotto dei tre spigoli:", `V = ${model.a} \\cdot ${model.b} \\cdot ${model.c} = ${R_}`)];
    case "boxSurface":
      return [step("**Le facce.** Sono sei rettangoli, uguali a due a due:", `S = 2(${model.a} \\cdot ${model.b} + ${model.a} \\cdot ${model.c} + ${model.b} \\cdot ${model.c}) = ${R_}`)];
    case "boxDiagonal":
      return [
        step(`**La diagonale della base.** Con Pitagora: $\\sqrt{${model.a}^2 + ${model.b}^2} = ${surdLatex(Surd.sqrt(model.a ** 2 + model.b ** 2))}$.`),
        step("**La diagonale del solido.** È l'ipotenusa del triangolo rettangolo con cateti la diagonale della base e lo spigolo verticale:", `d = \\sqrt{${model.a}^2 + ${model.b}^2 + ${model.c}^2} = ${R_}`),
      ];
    case "pyramidVolume":
      return [step(`**La base.** $B = ${model.a} \\cdot ${model.b} = ${model.a * model.b}$.`), step("**Il volume.** Un terzo dell'area di base per l'altezza:", `V = \\frac{${model.a * model.b} \\cdot ${model.h}}{3} = ${R_}`)];
    case "pyramidSurface": {
      const side = 2 * model.m;
      const ap = Surd.sqrt(model.h * model.h + model.m * model.m);
      const lat = ap.mul(2 * side);
      return [
        step(`**L'apotema.** È l'ipotenusa del triangolo rettangolo con cateti l'altezza e l'apotema della base (metà del lato, $${model.m}$):`, `a = \\sqrt{${model.h}^2 + ${model.m}^2} = ${surdLatex(ap)}`),
        step(`**La superficie laterale.** Quattro triangoli di base $${side}$ e altezza l'apotema: perimetro per apotema diviso $2$.`, `S_{\\text{lat}} = \\frac{${4 * side} \\cdot ${surdLatex(ap)}}{2} = ${surdLatex(lat)}`),
        ...(model.total ? [step(`**La superficie totale.** Si aggiunge la base, $${side}^2 = ${side * side}$:`, `S = ${surdLatex(lat)} + ${side * side} = ${R_}`)] : []),
      ];
    }
    case "volumeFromApothem": {
      const h = Surd.sqrt(model.ap * model.ap - model.m * model.m);
      return [
        step(`**L'altezza.** L'apotema è l'ipotenusa del triangolo rettangolo con cateti l'altezza e metà del lato di base, $${model.m}$; per l'altezza i quadrati si sottraggono:`, `h = \\sqrt{${model.ap}^2 - ${model.m}^2} = ${surdLatex(h)}`),
        step("**Il volume.** Un terzo dell'area di base per l'altezza:", `V = \\frac{${(2 * model.m) ** 2} \\cdot ${surdLatex(h)}}{3} = ${R_}`),
      ];
    }
    case "lateralFromEdge": {
      const side = 2 * model.m;
      const ap = Surd.sqrt(model.l * model.l - model.m * model.m);
      return [
        step(`**L'apotema.** In una faccia laterale (triangolo isoscele) l'apotema è l'altezza sulla base: con lo spigolo laterale come ipotenusa e metà del lato di base, $${model.m}$, come cateto,`, `a = \\sqrt{${model.l}^2 - ${model.m}^2} = ${surdLatex(ap)}`),
        step("**La superficie laterale.**", `S_{\\text{lat}} = \\frac{${4 * side} \\cdot ${surdLatex(ap)}}{2} = ${R_}`),
      ];
    }
  }
}

function hintsOf(model: Model): readonly [string, string] {
  switch (model.kind) {
    case "boxVolume":
    case "boxSurface":
      return ["Volume: area di base per altezza. Superficie totale: la somma delle aree delle sei facce.", "Le facce opposte sono uguali: tre coppie di rettangoli."];
    case "boxDiagonal":
      return ["La diagonale del solido sta in un triangolo rettangolo: quali sono i suoi cateti?", "Uno è la diagonale della base, l'altro lo spigolo verticale: $d = \\sqrt{a^2 + b^2 + c^2}$."];
    case "pyramidVolume":
      return ["Che fattore distingue il volume della piramide da quello del prisma?", "$V = \\dfrac{B \\cdot h}{3}$."];
    case "pyramidSurface":
      return ["Nella superficie laterale serve l'apotema della piramide, non l'altezza: come lo trovi?", "L'apotema è l'ipotenusa del triangolo con cateti l'altezza e metà del lato di base."];
    case "volumeFromApothem":
      return ["Per il volume serve l'altezza, non l'apotema: in quale triangolo rettangolo stanno tutti e due?", "Cateti: altezza e metà del lato di base; ipotenusa: l'apotema."];
    case "lateralFromEdge":
      return ["Per la superficie laterale serve l'apotema: dove lo trovi, partendo dallo spigolo laterale?", "In una faccia laterale: ipotenusa lo spigolo laterale, cateti l'apotema e metà del lato di base."];
  }
}

/** La superficie laterale della piramide senza dividere per 2 (fuori da answers, da cui dipendono i numeri: D04-04). */
function withoutHalf(model: Model): ExpectedWrong<Expr> | null {
  if (model.kind !== "pyramidSurface" && model.kind !== "lateralFromEdge") return null;
  const apothem = model.kind === "pyramidSurface" ? Surd.sqrt(model.h * model.h + model.m * model.m) : Surd.sqrt(model.l * model.l - model.m * model.m);
  const base = model.kind === "pyramidSurface" && model.total ? 4 * model.m * model.m : 0;
  return {
    error: "GEO.FORMULA_SOLIDO",
    value: surdExpr(apothem.mul(8 * model.m).add(base)),
    note: "Manca il «diviso 2»: le facce laterali sono **triangoli**. La superficie laterale è il perimetro di base per l'apotema, diviso 2.",
  };
}

function draftOf(model: Model): ExerciseDraft {
  const { right, wrong } = answers(model);
  return { prompt: promptOf(model), answer: { kind: "number", correct: right, wrong: distinctWrongExpressions(right, [withoutHalf(model), ...wrong]), mode: exact }, steps: stepsOf(model), hints: hintsOf(model) };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

type V3 = readonly [number, number, number];
const sub = (u: V3, v: V3): V3 => [u[0] - v[0], u[1] - v[1], u[2] - v[2]];
const cross = (u: V3, v: V3): V3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const dot = (u: V3, v: V3): number => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
const norm = (u: V3): number => Math.hypot(...u);
const tetra = (a: V3, b: V3, c: V3, d: V3): number => Math.abs(dot(sub(b, a), cross(sub(c, a), sub(d, a)))) / 6;
const triangle = (a: V3, b: V3, c: V3): number => norm(cross(sub(b, a), sub(c, a))) / 2;

/** Piramide con base rettangolare (lati p, q) centrata nell'origine e vertice a quota h: volume e area laterale. */
function pyramid(p: number, q: number, h: number): { volume: number; lateral: number; slantEdge: number; apothem: number } {
  const A: V3 = [-p / 2, -q / 2, 0];
  const B: V3 = [p / 2, -q / 2, 0];
  const C: V3 = [p / 2, q / 2, 0];
  const D: V3 = [-p / 2, q / 2, 0];
  const T: V3 = [0, 0, h];
  const lateral = triangle(A, B, T) + triangle(B, C, T) + triangle(C, D, T) + triangle(D, A, T);
  // L'apotema: distanza del vertice dal lato AB (area doppia diviso la base).
  return { volume: tetra(A, B, C, T) + tetra(A, C, D, T), lateral, slantEdge: norm(sub(T, A)), apothem: (2 * triangle(A, B, T)) / p };
}

function verify(exercise: Exercise): boolean {
  if (exercise.answer.kind !== "number") return false;
  const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
  const answer = evaluate(exercise.answer.correct);
  const close = (u: number, v: number): boolean => Math.abs(u - v) < 1e-7 * Math.max(1, Math.abs(v));
  switch (model.kind) {
    case "boxVolume":
    case "boxSurface":
    case "boxDiagonal": {
      // Il parallelepipedo dai tre spigoli come vettori: volume con il prodotto misto, facce con il vettoriale.
      const u: V3 = [model.a, 0, 0];
      const v: V3 = [0, model.b, 0];
      const w: V3 = [0, 0, model.c];
      if (model.kind === "boxVolume") return close(answer, Math.abs(dot(u, cross(v, w))));
      if (model.kind === "boxSurface") return close(answer, 2 * (norm(cross(u, v)) + norm(cross(u, w)) + norm(cross(v, w))));
      return close(answer, norm([model.a, model.b, model.c]));
    }
    case "pyramidVolume":
      return close(answer, pyramid(model.a, model.b, model.h).volume);
    case "pyramidSurface":
      return close(answer, pyramid(2 * model.m, 2 * model.m, model.h).lateral + (model.total ? 4 * model.m * model.m : 0));
    case "volumeFromApothem": {
      const p = pyramid(2 * model.m, 2 * model.m, Math.sqrt(model.ap ** 2 - model.m ** 2));
      return close(p.apothem, model.ap) && close(answer, p.volume);
    }
    case "lateralFromEdge": {
      // L'altezza della piramide dallo spigolo laterale: h² = l² − 2m².
      const p = pyramid(2 * model.m, 2 * model.m, Math.sqrt(model.l ** 2 - 2 * model.m ** 2));
      return close(p.slantEdge, model.l) && close(answer, p.lateral);
    }
  }
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M11.A10",
  lesson: "V1.M11.L10",
  title: "Prismi e piramidi",
  levels: [1, 2, 3],
  errors: ["GEO.FORMULA_SOLIDO", "GEO.LATO_ALTEZZA", "GEO.PITAGORA_IPOTENUSA", "ALG.RADICE_SOMMA"],
  limits: { maxInteger: 20000, maxDenominator: 3 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify,
});
