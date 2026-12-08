// V1.M11.A07.g1 — Perimetri e aree di poligoni e del settore circolare (risposta: un numero esatto, con
// radicali o con π).
//
// Costruzione all'indietro: si sceglie prima la figura con misure che danno conti esatti (angoli notevoli
// per i parallelogrammi, terne pitagoriche per trapezi e rombi, angoli multipli di 15° per i settori), poi
// si scrive il testo con i dati e si calcola l'area con la formula della lezione V1.M11.L07.
//
// Livello 1: parallelogramma con base, lato obliquo e angolo acuto di 30° o 60°; settore circolare con il
//            raggio e l'angolo in gradi (multiplo di 15°).
// Livello 2: trapezio isoscele dalle basi e dal lato obliquo (prima l'altezza con Pitagora); triangolo
//            equilatero o esagono regolare dal lato (altezza o apotema con Pitagora).
// Livello 3: rombo dal lato e da una diagonale (metà dell'altra diagonale con Pitagora); triangolo isoscele
//            dalla base e dal lato obliquo, con l'altezza irrazionale.
//
// Errori tipici, rifatti sui numeri:
//   GEO.LATO_ALTEZZA         il lato obliquo (o il lato, per l'apotema) usato come altezza;
//   TRIG.SENO_COSENO         l'altezza del parallelogramma con il coseno invece del seno;
//   TRIG.GRADI_RADIANTI      nel settore i gradi nella formula dei radianti (½r²·60);
//   GEO.SETTORE_ARCO         la lunghezza dell'arco al posto dell'area del settore;
//   GEO.PITAGORA_IPOTENUSA   nel triangolo rettangolo dell'altezza i quadrati sommati invece che sottratti;
//   ALG.RADICE_SOMMA         √(l² − m²) = l − m.
//
// Verifica: con le coordinate. Si mettono i vertici nel piano (in virgola mobile) e si calcola l'area con la
// formula di Gauss (dell'allacciamento delle scarpe); il settore si misura sommando tanti triangolini sottili.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { evaluate, num, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { step } from "../../comuni/equations";
import { degLatex } from "../../comuni/geometry";
import { radians, smallNumbers, surdExpr, surdLatex } from "../../comuni/trig";
import { distinctWrongExpressions } from "../../comuni/wrong";

const CODE = "V1.M11.A07.g1";
type Rng_ = GeneratorContext["rng"];
const R = (n: number, d = 1): Rational => Rational.of(n, d);

type Model =
  | { readonly kind: "parallelogram"; readonly base: number; readonly slant: number; readonly angle: 30 | 60 }
  /** Settore: raggio e angolo in gradi (multiplo di 15°). */
  | { readonly kind: "sector"; readonly radius: number; readonly angle: number }
  /** Trapezio isoscele: base minore, metà della differenza delle basi e altezza da una terna (k·(x, y, z)). */
  | { readonly kind: "trapezoid"; readonly small: number; readonly half: number; readonly height: number; readonly slant: number }
  | { readonly kind: "regular"; readonly sides: 3 | 6; readonly side: number }
  /** Rombo: semidiagonali da una terna, lato = ipotenusa. */
  | { readonly kind: "rhombus"; readonly halfD: number; readonly halfd: number; readonly side: number }
  | { readonly kind: "isosceles"; readonly base: number; readonly slant: number };

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

const TRIPLES: readonly (readonly [number, number, number])[] = [
  [3, 4, 5],
  [4, 3, 5],
  [5, 12, 13],
  [12, 5, 13],
  [8, 6, 10],
  [6, 8, 10],
];

/** Per i rombi, più terne (la diagonale data è il doppio del primo numero). */
const RHOMBUS_TRIPLES: readonly (readonly [number, number, number])[] = [
  ...TRIPLES,
  [7, 24, 25],
  [24, 7, 25],
  [8, 15, 17],
  [15, 8, 17],
  [9, 12, 15],
  [12, 9, 15],
];

function buildLevel(level: number, rng: Rng_): Model {
  if (level === 1) {
    if (rng.bool()) return { kind: "parallelogram", base: rng.int(3, 20), slant: 2 * rng.int(1, 8), angle: rng.pick([30, 60] as const) };
    return { kind: "sector", radius: rng.int(2, 12), angle: 15 * rng.int(1, 22) };
  }
  if (level === 2) {
    if (rng.bool()) {
      const [x, y, z] = rng.pick(TRIPLES);
      const k = rng.int(1, 2);
      return { kind: "trapezoid", small: rng.int(2, 12), half: x * k, height: y * k, slant: z * k };
    }
    return { kind: "regular", sides: rng.pick([3, 6] as const), side: 2 * rng.int(1, 9) };
  }
  if (rng.bool()) {
    const [x, y, z] = rng.pick(RHOMBUS_TRIPLES);
    const k = rng.int(1, 4);
    return { kind: "rhombus", halfD: x * k, halfd: y * k, side: z * k };
  }
  for (;;) {
    const base = 2 * rng.int(1, 9);
    const slant = rng.int(base / 2 + 1, base / 2 + 10);
    if (!Surd.sqrt(slant * slant - (base / 2) ** 2).isRational()) return { kind: "isosceles", base, slant };
  }
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = buildLevel(level, rng);
    const { right, wrong } = answers(model);
    if ([right, ...wrong.map((w) => w.value)].every((v) => smallNumbers(v, 2000)) && wrong.length >= (level === 1 ? 2 : 3)) return model;
  }
}

// ───────────────────────────── i conti esatti ─────────────────────────────

const half = Rational.of(1, 2);
const S = (n: number | Rational): Surd => Surd.from(typeof n === "number" ? R(n) : n);
/** sin e cos di 30° e 60°. */
const sinOf = (a: 30 | 60): Surd => (a === 30 ? S(half) : Surd.sqrt(3).div(2));
const cosOf = (a: 30 | 60): Surd => (a === 30 ? Surd.sqrt(3).div(2) : S(half));

/** Altezza dal lato «l» e dal cateto «m» del triangolo rettangolo dell'altezza, giusta e con i due errori. */
function heightChoices(l: number, m: number): { right: Surd; pythagoras: Surd; rootSum: Surd } {
  return { right: Surd.sqrt(l * l - m * m), pythagoras: Surd.sqrt(l * l + m * m), rootSum: S(l - m) };
}

function answers(model: Model): { right: Expr; wrong: ExpectedWrong<Expr>[] } {
  let right: Expr;
  const c: { error: ErrorCode; value: Expr | null }[] = [];
  const s = (value: Surd): Expr | null => (value.sign() > 0 ? surdExpr(value) : null);
  switch (model.kind) {
    case "parallelogram": {
      const b = S(model.base);
      right = surdExpr(b.mul(sinOf(model.angle)).mul(model.slant));
      c.push({ error: "GEO.LATO_ALTEZZA", value: s(b.mul(model.slant)) });
      c.push({ error: "TRIG.SENO_COSENO", value: s(b.mul(cosOf(model.angle)).mul(model.slant)) });
      break;
    }
    case "sector": {
      const r2 = model.radius * model.radius;
      const fraction = R(model.angle, 360);
      right = radians(fraction.mul(r2));
      // I gradi nella formula dei radianti, ½r²x; la lunghezza dell'arco al posto dell'area.
      c.push({ error: "TRIG.GRADI_RADIANTI", value: num(R(model.angle * r2, 2)) });
      c.push({ error: "GEO.SETTORE_ARCO", value: radians(fraction.mul(2 * model.radius)) });
      break;
    }
    case "trapezoid": {
      const sumBases = 2 * model.small + 2 * model.half;
      const area = (h: Surd): Surd => h.mul(sumBases).div(2);
      const h = heightChoices(model.slant, model.half);
      right = surdExpr(area(h.right));
      c.push({ error: "GEO.LATO_ALTEZZA", value: s(area(S(model.slant))) });
      c.push({ error: "GEO.PITAGORA_IPOTENUSA", value: s(area(h.pythagoras)) });
      c.push({ error: "ALG.RADICE_SOMMA", value: s(area(h.rootSum)) });
      break;
    }
    case "regular": {
      // Altezza del triangolo equilatero, o apotema dell'esagono (altezza di un triangolo equilatero di lato s).
      const h = heightChoices(model.side, model.side / 2);
      const area = (a: Surd): Surd => (model.sides === 3 ? a.mul(model.side).div(2) : a.mul(6 * model.side).div(2));
      right = surdExpr(area(h.right));
      c.push({ error: "GEO.LATO_ALTEZZA", value: s(area(S(model.side))) });
      c.push({ error: "GEO.PITAGORA_IPOTENUSA", value: s(area(h.pythagoras)) });
      c.push({ error: "ALG.RADICE_SOMMA", value: s(area(h.rootSum)) });
      break;
    }
    case "rhombus": {
      const D = 2 * model.halfD;
      const area = (halfOther: Surd): Surd => halfOther.mul(2).mul(D).div(2);
      const h = heightChoices(model.side, model.halfD);
      right = surdExpr(area(h.right));
      c.push({ error: "GEO.PITAGORA_IPOTENUSA", value: s(area(h.pythagoras)) });
      c.push({ error: "ALG.RADICE_SOMMA", value: s(area(h.rootSum)) });
      // Il lato usato come altezza: lato per lato.
      c.push({ error: "GEO.LATO_ALTEZZA", value: s(S(model.side * model.side)) });
      break;
    }
    case "isosceles": {
      const h = heightChoices(model.slant, model.base / 2);
      const area = (a: Surd): Surd => a.mul(model.base).div(2);
      right = surdExpr(area(h.right));
      c.push({ error: "GEO.LATO_ALTEZZA", value: s(area(S(model.slant))) });
      c.push({ error: "GEO.PITAGORA_IPOTENUSA", value: s(area(h.pythagoras)) });
      c.push({ error: "ALG.RADICE_SOMMA", value: s(area(h.rootSum)) });
      break;
    }
  }
  return { right, wrong: distinctWrongExpressions(right, c.map((w) => (w.value === null ? null : { error: w.error, value: w.value }))).slice(0, 4) };
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const TAIL = "Scrivi il valore esatto.";

function promptOf(model: Model): string {
  switch (model.kind) {
    case "parallelogram":
      return `Un parallelogramma ha la base lunga $${model.base}$, il lato obliquo lungo $${model.slant}$ e l'angolo tra i due di $${degLatex(model.angle)}$. Quanto vale la sua area? ${TAIL}`;
    case "sector":
      return `Un settore circolare ha raggio $${model.radius}$ e angolo al centro di $${degLatex(model.angle)}$. Quanto vale la sua area? ${TAIL}`;
    case "trapezoid":
      return `Un trapezio isoscele ha le basi lunghe $${model.small + 2 * model.half}$ e $${model.small}$ e i lati obliqui lunghi $${model.slant}$. Quanto vale la sua area? ${TAIL}`;
    case "regular":
      return `Quanto vale l'area di ${model.sides === 3 ? "un triangolo equilatero" : "un esagono regolare"} di lato $${model.side}$? ${TAIL}`;
    case "rhombus":
      return `Un rombo ha il lato lungo $${model.side}$ e una diagonale lunga $${2 * model.halfD}$. Quanto vale la sua area? ${TAIL}`;
    case "isosceles":
      return `Un triangolo isoscele ha la base lunga $${model.base}$ e i lati obliqui lunghi $${model.slant}$. Quanto vale la sua area? ${TAIL}`;
  }
}

function stepsOf(model: Model): SolutionStep[] {
  const { right } = answers(model);
  const R_ = toLatex(right);
  switch (model.kind) {
    case "parallelogram": {
      const h = sinOf(model.angle).mul(model.slant);
      return [
        step(`**L'altezza.** È la distanza tra la base e il lato opposto, non il lato obliquo: nel triangolo rettangolo che forma con il lato obliquo, è il cateto opposto all'angolo di $${degLatex(model.angle)}$.`, `h = ${model.slant} \\sin ${degLatex(model.angle)} = ${surdLatex(h)}`),
        step("**L'area.** Base per altezza:", `${model.base} \\cdot ${surdLatex(h)} = ${R_}`),
      ];
    }
    case "sector":
      return [
        step(`**La frazione di cerchio.** Il settore è la parte $\\frac{${model.angle}}{360}$ del cerchio, che ha area $\\pi r^2 = ${toLatex(radians(R(model.radius * model.radius)))}$.`),
        step("**Il conto.**", `\\frac{${model.angle}}{360} \\cdot ${toLatex(radians(R(model.radius * model.radius)))} = ${R_}`),
      ];
    case "trapezoid": {
      const big = model.small + 2 * model.half;
      return [
        step(`**Le proiezioni.** Le altezze dai vertici della base minore staccano sulla base maggiore due segmenti uguali:`, `\\frac{${big} - ${model.small}}{2} = ${model.half}`),
        step(`**L'altezza.** Nel triangolo rettangolo con ipotenusa il lato obliquo (Pitagora, i quadrati si sottraggono):`, `h = \\sqrt{${model.slant}^2 - ${model.half}^2} = ${model.height}`),
        step("**L'area.**", `\\frac{(${big} + ${model.small}) \\cdot ${model.height}}{2} = ${R_}`),
      ];
    }
    case "regular": {
      const h = Surd.sqrt(model.side * model.side - (model.side / 2) ** 2);
      const what = model.sides === 3 ? "L'altezza" : "L'apotema";
      return [
        step(`**${what}.** ${model.sides === 3 ? "L'altezza cade nel punto medio della base" : "Dal centro l'esagono si divide in sei triangoli equilateri di lato $" + model.side + "$; l'apotema è la loro altezza, che cade nel punto medio del lato"}: con Pitagora`, `\\sqrt{${model.side}^2 - ${model.side / 2}^2} = ${surdLatex(h)}`),
        model.sides === 3
          ? step("**L'area.** Base per altezza diviso $2$:", `\\frac{${model.side} \\cdot ${surdLatex(h)}}{2} = ${R_}`)
          : step(`**L'area.** Perimetro per apotema diviso $2$ (il perimetro è $${6 * model.side}$):`, `\\frac{${6 * model.side} \\cdot ${surdLatex(h)}}{2} = ${R_}`),
      ];
    }
    case "rhombus":
      return [
        step("**Le diagonali.** Le diagonali del rombo sono perpendicolari e si dividono a metà: il lato e le due semidiagonali formano un triangolo rettangolo con ipotenusa il lato."),
        step("**L'altra semidiagonale.** Con Pitagora:", `\\sqrt{${model.side}^2 - ${model.halfD}^2} = ${model.halfd}`),
        step(`**L'area.** Le diagonali sono $${2 * model.halfD}$ e $${2 * model.halfd}$:`, `\\frac{${2 * model.halfD} \\cdot ${2 * model.halfd}}{2} = ${R_}`),
      ];
    case "isosceles": {
      const h = Surd.sqrt(model.slant * model.slant - (model.base / 2) ** 2);
      return [
        step("**L'altezza.** Nel triangolo isoscele l'altezza sulla base cade nel suo punto medio: con Pitagora, nel triangolo con ipotenusa il lato obliquo,", `h = \\sqrt{${model.slant}^2 - ${model.base / 2}^2} = ${surdLatex(h)}`),
        step("**L'area.**", `\\frac{${model.base} \\cdot ${surdLatex(h)}}{2} = ${R_}`),
      ];
    }
  }
}

function hintsOf(model: Model): readonly [string, string] {
  switch (model.kind) {
    case "parallelogram":
      return ["Il lato obliquo non è l'altezza: l'altezza è perpendicolare alla base.", "Nel triangolo rettangolo con ipotenusa il lato obliquo, l'altezza è il cateto opposto all'angolo dato: lato per il seno."];
    case "sector":
      return ["Che frazione del cerchio è il settore?", "Area del settore $= \\frac{\\alpha}{360^{\\circ}} \\cdot \\pi r^2$: l'area, non la lunghezza dell'arco ($\\frac{\\alpha}{360^{\\circ}} \\cdot 2\\pi r$)."];
    case "rhombus":
      return ["Come sono tra loro le diagonali di un rombo?", "Sono perpendicolari e si dimezzano: il lato è l'ipotenusa di un triangolo rettangolo con le due semidiagonali per cateti."];
    default:
      return ["Ti serve un'altezza (o l'apotema): in quale triangolo rettangolo si trova?", "In quel triangolo il lato del testo è l'ipotenusa: per l'altezza i quadrati si sottraggono."];
  }
}

function draftOf(model: Model): ExerciseDraft {
  const { right, wrong } = answers(model);
  return { prompt: promptOf(model), answer: { kind: "number", correct: right, wrong, mode: exact }, steps: stepsOf(model), hints: hintsOf(model) };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

/** Area di un poligono dai vertici (formula di Gauss). */
function shoelace(points: readonly (readonly [number, number])[]): number {
  let sum = 0;
  points.forEach((P, i) => {
    const Q = points[(i + 1) % points.length] as readonly [number, number];
    sum += P[0] * Q[1] - Q[0] * P[1];
  });
  return Math.abs(sum) / 2;
}

function verify(exercise: Exercise): boolean {
  if (exercise.answer.kind !== "number") return false;
  const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
  let area: number;
  switch (model.kind) {
    case "parallelogram": {
      const t = (model.angle * Math.PI) / 180;
      const D: [number, number] = [model.slant * Math.cos(t), model.slant * Math.sin(t)];
      area = shoelace([[0, 0], [model.base, 0], [model.base + D[0], D[1]], D]);
      break;
    }
    case "sector": {
      // Tanti triangolini dal centro: l'area tende a quella del settore (errore ~ 1/n²).
      const x = (model.angle * Math.PI) / 180;
      const n = 20000;
      area = 0;
      for (let i = 0; i < n; i++) area += 0.5 * model.radius ** 2 * Math.sin(x / n);
      if (Math.abs(evaluate(exercise.answer.correct) - area) > 1e-6) return false;
      return true;
    }
    case "trapezoid": {
      const big = model.small + 2 * model.half;
      // L'altezza ricavata dal lato obliquo con le coordinate: il vertice in alto è a distanza «slant» da (0, 0).
      const h = Math.sqrt(model.slant ** 2 - model.half ** 2);
      area = shoelace([[0, 0], [big, 0], [big - model.half, h], [model.half, h]]);
      if (Math.abs(Math.hypot(model.half, h) - model.slant) > 1e-9) return false;
      break;
    }
    case "regular": {
      const n = model.sides;
      const R0 = model.side / (2 * Math.sin(Math.PI / n));
      area = shoelace(Array.from({ length: n }, (_, k) => [R0 * Math.cos((2 * Math.PI * k) / n), R0 * Math.sin((2 * Math.PI * k) / n)] as const));
      break;
    }
    case "rhombus": {
      const q = Math.sqrt(model.side ** 2 - model.halfD ** 2);
      area = shoelace([[model.halfD, 0], [0, q], [-model.halfD, 0], [0, -q]]);
      break;
    }
    case "isosceles": {
      const h = Math.sqrt(model.slant ** 2 - (model.base / 2) ** 2);
      area = shoelace([[0, 0], [model.base, 0], [model.base / 2, h]]);
      break;
    }
  }
  return Math.abs(evaluate(exercise.answer.correct) - area) < 1e-7 * Math.max(1, area);
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M11.A07",
  lesson: "V1.M11.L07",
  title: "Aree di poligoni e settori",
  levels: [1, 2, 3],
  errors: ["GEO.LATO_ALTEZZA", "TRIG.SENO_COSENO", "TRIG.GRADI_RADIANTI", "GEO.SETTORE_ARCO", "GEO.PITAGORA_IPOTENUSA", "ALG.RADICE_SOMMA"],
  limits: { maxInteger: 2000, maxDenominator: 24 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify,
});
