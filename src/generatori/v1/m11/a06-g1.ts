// V1.M11.A06.g1 — Angoli al centro e alla circonferenza (risposta: un angolo in gradi).
//
// Costruzione all'indietro: si sceglie prima l'angolo alla circonferenza θ (intero), così l'angolo al centro
// 2θ è intero; ai livelli 2 e 3 si sceglie anche il valore intero di x e i binomi in x si costruiscono intorno.
//
// Livello 1: dall'angolo al centro all'angolo alla circonferenza sullo stesso arco, o viceversa; oppure il
//            triangolo inscritto con un lato che è un diametro: dato un angolo acuto, l'altro.
// Livello 2: due angoli alla circonferenza sullo stesso arco misurano (ax + b)° e (cx + d)°: quanto misura
//            l'angolo al centro su quell'arco? (Congruenti, poi il doppio.)
// Livello 3: l'angolo alla circonferenza con il vertice sull'arco su cui insiste l'angolo al centro (vede
//            l'altro arco: (360° − α)/2); oppure il triangolo con il diametro, con gli angoli acuti in x.
//
// Errori tipici, rifatti sui numeri:
//   GEO.ANGOLO_CIRCONFERENZA         l'angolo alla circonferenza preso uguale all'angolo al centro, oppure
//                                    raddoppiato invece che dimezzato (o il contrario); l'arco sbagliato;
//   GEO.COMPLEMENTARE_SUPPLEMENTARE  nel triangolo con il diametro gli angoli acuti presi supplementari;
//   CALC.SEGNO_TRASPORTO             nell'equazione un termine noto portato di là senza cambiare segno;
//   TRIG.GRADI_RADIANTI              la misura senza il simbolo del grado.
//
// Verifica: con le coordinate. Si mettono i punti sulla circonferenza unitaria (A e B agli estremi dell'arco
// dell'angolo al centro, il vertice V in un punto dell'arco giusto) e si misura l'angolo AVB con il prodotto
// scalare; per il triangolo con il diametro si misura l'angolo in C e si controlla che sia retto.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { evaluate, num, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { step } from "../../comuni/equations";
import { deg, degLatex, linearAngleLatex, linearLatex } from "../../comuni/geometry";
import { distinctWrongExpressions, noted } from "../../comuni/wrong";

const CODE = "V1.M11.A06.g1";
type Rng_ = GeneratorContext["rng"];

type Model =
  /** Dall'angolo al centro (central) all'angolo alla circonferenza, o viceversa (toCentral). */
  | { readonly kind: "half"; readonly theta: number; readonly toCentral: boolean }
  /** Triangolo ABC con AB diametro: dato Â, si chiede B̂. */
  | { readonly kind: "diameter"; readonly alpha: number }
  /** Due angoli alla circonferenza sullo stesso arco, in x; si chiede l'angolo al centro. */
  | { readonly kind: "sameArc"; readonly x: number; readonly a: number; readonly b: number; readonly c: number; readonly d: number }
  /** Angolo al centro 2θ (convesso); il vertice W sta sull'arco minore: AŴB = 180° − θ. */
  | { readonly kind: "otherArc"; readonly theta: number }
  /** Triangolo con il diametro, angoli in A e B (a x + b)° e (c x + d)°; si chiede Â. */
  | { readonly kind: "diameterX"; readonly x: number; readonly a: number; readonly b: number; readonly c: number; readonly d: number };

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

function binomials(rng: Rng_, first: number, second: number): { x: number; a: number; b: number; c: number; d: number } {
  const x = rng.int(3, 20);
  const a = rng.int(1, 5);
  const c = rng.intExcept(1, 5, [a]);
  return { x, a, b: first - a * x, c, d: second - c * x };
}

function buildLevel(level: number, rng: Rng_): Model {
  if (level === 1) {
    const form = rng.pick(["toInscribed", "toCentral", "diameter"] as const);
    if (form === "diameter") return { kind: "diameter", alpha: rng.int(10, 80) };
    return { kind: "half", theta: rng.int(10, 85), toCentral: form === "toCentral" };
  }
  if (level === 2) {
    const theta = rng.int(10, 85);
    return { kind: "sameArc", ...binomials(rng, theta, theta) };
  }
  if (rng.bool()) return { kind: "otherArc", theta: rng.int(10, 85) };
  const alpha = rng.int(10, 80);
  return { kind: "diameterX", ...binomials(rng, alpha, 90 - alpha) };
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = buildLevel(level, rng);
    if ((model.kind === "sameArc" || model.kind === "diameterX") && (Math.abs(model.b) > 90 || Math.abs(model.d) > 90 || model.b === 0 || model.d === 0)) continue;
    if (wrongAnswers(model).length >= (level === 1 ? 2 : 3)) return model;
  }
}

// ───────────────────────────── i conti ─────────────────────────────

function answerDegrees(model: Model): number {
  switch (model.kind) {
    case "half":
      return model.toCentral ? 2 * model.theta : model.theta;
    case "diameter":
      return 90 - model.alpha;
    case "sameArc":
      return 2 * (model.a * model.x + model.b);
    case "otherArc":
      return 180 - model.theta;
    case "diameterX":
      return model.a * model.x + model.b;
  }
}

function intSolution(p: number, q: number): number | null {
  if (p === 0) return null;
  const r = Rational.of(q, p);
  return r.isInteger() ? Number(r.n) : null;
}

function wrongAnswers(model: Model): ExpectedWrong<Expr>[] {
  const right = answerDegrees(model);
  const angle = (value: number | null, error: ErrorCode): ExpectedWrong<Expr> | null => (value === null || value <= 0 || value >= 360 || !Number.isInteger(value) ? null : { error, value: deg(value) });
  const c: (ExpectedWrong<Expr> | null)[] = [];
  switch (model.kind) {
    case "half":
      c.push(angle(model.toCentral ? model.theta : 2 * model.theta, "GEO.ANGOLO_CIRCONFERENZA"));
      c.push(angle(model.toCentral ? model.theta / 2 : 4 * model.theta, "GEO.ANGOLO_CIRCONFERENZA"));
      break;
    case "diameter":
      c.push(angle(180 - model.alpha, "GEO.COMPLEMENTARE_SUPPLEMENTARE"));
      break;
    case "sameArc": {
      const theta = model.a * model.x + model.b;
      c.push(angle(theta, "GEO.ANGOLO_CIRCONFERENZA"));
      c.push(angle(theta / 2, "GEO.ANGOLO_CIRCONFERENZA"));
      const xSlip = intSolution(model.a - model.c, model.d + model.b);
      c.push(angle(xSlip === null ? null : 2 * (model.a * xSlip + model.b), "CALC.SEGNO_TRASPORTO"));
      break;
    }
    case "otherArc":
      // L'arco sbagliato (metà dell'angolo al centro dato), l'angolo al centro stesso, l'altro arco non dimezzato.
      c.push(noted(angle(model.theta, "GEO.ANGOLO_CIRCONFERENZA"), `La metà è giusta, ma dell'arco sbagliato. Un angolo alla circonferenza insiste sull'arco che **non** contiene il suo vertice: qui è quello di $360^\\circ - ${2 * model.theta}^\\circ = ${360 - 2 * model.theta}^\\circ$, non quello di $${2 * model.theta}^\\circ$.`));
      c.push(angle(2 * model.theta, "GEO.ANGOLO_CIRCONFERENZA"));
      c.push(angle(360 - 2 * model.theta, "GEO.ANGOLO_CIRCONFERENZA"));
      break;
    case "diameterX": {
      const xSupp = intSolution(model.a + model.c, 180 - model.b - model.d);
      c.push(angle(xSupp === null ? null : model.a * xSupp + model.b, "GEO.COMPLEMENTARE_SUPPLEMENTARE"));
      const xSlip = intSolution(model.a + model.c, 90 + model.b + model.d);
      c.push(angle(xSlip === null ? null : model.a * xSlip + model.b, "CALC.SEGNO_TRASPORTO"));
      break;
    }
  }
  c.push({ error: "TRIG.GRADI_RADIANTI", value: num(right), note: `Il numero è giusto, ma manca il simbolo del grado: $${right}$ da solo vuol dire $${right}$ radianti, che sono molti giri. Scrivi $${degLatex(right)}$.` });
  return distinctWrongExpressions(deg(right), c).slice(0, 4);
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const TAIL = "Scrivi la misura in gradi, con il simbolo del grado.";
const CIRCLE = "In una circonferenza di centro $O$";

function promptOf(model: Model): string {
  switch (model.kind) {
    case "half":
      return model.toCentral
        ? `${CIRCLE} l'angolo alla circonferenza $A\\hat{V}B$ misura $${degLatex(model.theta)}$. Quanto misura l'angolo al centro $A\\hat{O}B$ che insiste sullo stesso arco? ${TAIL}`
        : `${CIRCLE} l'angolo al centro $A\\hat{O}B$ misura $${degLatex(2 * model.theta)}$. Quanto misura un angolo alla circonferenza che insiste sullo stesso arco? ${TAIL}`;
    case "diameter":
      return `Il triangolo $ABC$ è inscritto in una circonferenza e il lato $AB$ è un diametro. L'angolo in $A$ misura $${degLatex(model.alpha)}$. Quanto misura l'angolo in $B$? ${TAIL}`;
    case "sameArc":
      return `${CIRCLE} gli angoli alla circonferenza $A\\hat{V}B$ e $A\\hat{W}B$ insistono sullo stesso arco $AB$ e misurano $${linearAngleLatex(model.a, model.b)}$ e $${linearAngleLatex(model.c, model.d)}$. Quanto misura l'angolo al centro che insiste su quell'arco? ${TAIL}`;
    case "otherArc":
      return `${CIRCLE} l'angolo al centro $A\\hat{O}B$, convesso, misura $${degLatex(2 * model.theta)}$. Il punto $W$ sta sulla circonferenza, sull'arco $AB$ interno all'angolo $A\\hat{O}B$. Quanto misura l'angolo $A\\hat{W}B$? ${TAIL}`;
    case "diameterX":
      return `Il triangolo $ABC$ è inscritto in una circonferenza e il lato $AB$ è un diametro. Gli angoli in $A$ e in $B$ misurano $${linearAngleLatex(model.a, model.b)}$ e $${linearAngleLatex(model.c, model.d)}$. Quanto misura l'angolo in $A$? ${TAIL}`;
  }
}

function stepsOf(model: Model): SolutionStep[] {
  const right = answerDegrees(model);
  switch (model.kind) {
    case "half":
      return model.toCentral
        ? [step(`**Il teorema.** L'angolo al centro è il doppio dell'angolo alla circonferenza sullo stesso arco ([[V1.M11.T13]]).`), step("**Il conto.**", `2 \\cdot ${degLatex(model.theta)} = ${degLatex(right)}`)]
        : [step(`**Il teorema.** L'angolo alla circonferenza è la metà dell'angolo al centro sullo stesso arco ([[V1.M11.T13]]).`), step("**Il conto.**", `\\frac{${degLatex(2 * model.theta)}}{2} = ${degLatex(right)}`)];
    case "diameter":
      return [
        step("**L'angolo in $C$.** Insiste su una semicirconferenza (il diametro $AB$): è retto."),
        step("**La somma.** Gli angoli del triangolo sommano $180^{\\circ}$, quindi i due acuti sommano $90^{\\circ}$: sono complementari.", `\\hat{B} = 90^{\\circ} - ${degLatex(model.alpha)} = ${degLatex(right)}`),
      ];
    case "sameArc": {
      const theta = model.a * model.x + model.b;
      const p = Math.abs(model.a - model.c);
      const q = model.a > model.c ? model.d - model.b : model.b - model.d;
      return [
        step("**Stesso arco.** Gli angoli alla circonferenza che insistono sullo stesso arco sono congruenti:", `${linearLatex(model.a, model.b)} = ${linearLatex(model.c, model.d)}`),
        step("**Risolvi.** Porti le $x$ da una parte e i termini noti dall'altra, cambiando segno a quelli che passano dall'altra parte:", `${linearLatex(p, 0)} = ${q} \\quad\\Rightarrow\\quad x = ${model.x}`),
        step(`**L'angolo alla circonferenza.** $${linearLatex(model.a, model.b)} = ${theta}$: misura $${degLatex(theta)}$.`),
        step("**L'angolo al centro.** È il doppio ([[V1.M11.T13]]):", `2 \\cdot ${degLatex(theta)} = ${degLatex(right)}`),
      ];
    }
    case "otherArc":
      return [
        step(`**Quale arco.** $W$ sta sull'arco interno all'angolo $A\\hat{O}B$, quindi l'angolo $A\\hat{W}B$ insiste sull'**altro** arco $AB$, quello che non contiene $W$.`),
        step("**L'angolo al centro di quell'arco.** È l'angolo concavo $A\\hat{O}B$:", `360^{\\circ} - ${degLatex(2 * model.theta)} = ${degLatex(360 - 2 * model.theta)}`),
        step("**La metà.**", `\\frac{${degLatex(360 - 2 * model.theta)}}{2} = ${degLatex(right)}`),
      ];
    case "diameterX": {
      const sumX = model.a + model.c;
      const sumK = model.b + model.d;
      return [
        step("**L'angolo in $C$.** Insiste su una semicirconferenza: è retto. Quindi gli angoli in $A$ e in $B$ sono complementari:", `(${linearLatex(model.a, model.b)}) + (${linearLatex(model.c, model.d)}) = 90`),
        step("**Risolvi.** Sommi i termini simili e porti il termine noto a destra cambiandogli segno:", `${linearLatex(sumX, 0)} = 90 ${sumK >= 0 ? "-" : "+"} ${Math.abs(sumK)} = ${sumX * model.x} \\quad\\Rightarrow\\quad x = ${model.x}`),
        step(`**L'angolo in $A$.** $${linearLatex(model.a, model.b)} = ${right}$: misura $${degLatex(right)}$ (l'angolo in $B$ misura $${degLatex(90 - right)}$).`),
      ];
    }
  }
}

function hintsOf(model: Model): readonly [string, string] {
  switch (model.kind) {
    case "half":
      return ["Che legame c'è tra un angolo al centro e un angolo alla circonferenza sullo stesso arco?", "L'angolo al centro è il doppio; l'angolo alla circonferenza è la metà."];
    case "diameter":
    case "diameterX":
      return ["Il lato $AB$ è un diametro: quanto misura l'angolo in $C$, che insiste su una semicirconferenza?", "L'angolo in $C$ è retto, quindi gli angoli in $A$ e in $B$ sommano $90^{\\circ}$."];
    case "sameArc":
      return ["Due angoli alla circonferenza sullo stesso arco come sono tra loro?", "Uguaglia i due binomi per trovare $x$; l'angolo al centro è il doppio dell'angolo alla circonferenza."];
    case "otherArc":
      return ["Su quale arco insiste l'angolo $A\\hat{W}B$? Non è quello che contiene $W$.", "L'angolo al centro dell'altro arco è $360^{\\circ}$ meno quello dato; poi la metà."];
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

/** L'angolo in V tra i punti P e Q, in gradi, con il prodotto scalare. */
function angleAt(V: readonly [number, number], P: readonly [number, number], Q: readonly [number, number]): number {
  const u = [P[0] - V[0], P[1] - V[1]];
  const w = [Q[0] - V[0], Q[1] - V[1]];
  const cos = ((u[0] as number) * (w[0] as number) + (u[1] as number) * (w[1] as number)) / (Math.hypot(u[0] as number, u[1] as number) * Math.hypot(w[0] as number, w[1] as number));
  return (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
}

const onCircle = (degrees: number): [number, number] => [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)];

function verify(exercise: Exercise): boolean {
  if (exercise.answer.kind !== "number") return false;
  const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
  const answer = (evaluate(exercise.answer.correct) * 180) / Math.PI;
  const close = (u: number, v: number): boolean => Math.abs(u - v) < 1e-7;
  const O: [number, number] = [0, 0];
  switch (model.kind) {
    case "half":
    case "sameArc": {
      // L'angolo al centro 2θ tra A (a 0°) e B (a 2θ); V sull'arco che non è dentro l'angolo.
      const theta = model.kind === "half" ? model.theta : model.a * model.x + model.b;
      if (model.kind === "sameArc" && !close(model.c * model.x + model.d, theta)) return false;
      const A = onCircle(0);
      const B = onCircle(2 * theta);
      const V = onCircle(180 + theta + 17);
      const inscribed = angleAt(V, A, B);
      const central = angleAt(O, A, B);
      return model.kind === "half" && !model.toCentral ? close(answer, inscribed) : close(answer, central) && close(central, 2 * inscribed);
    }
    case "otherArc": {
      const A = onCircle(0);
      const B = onCircle(2 * model.theta);
      const W = onCircle(model.theta / 3);
      return close(angleAt(O, A, B), 2 * model.theta) && close(answer, angleAt(W, A, B));
    }
    case "diameter":
    case "diameterX": {
      // A e B agli estremi di un diametro; C sulla circonferenza con l'angolo in A uguale ad alpha.
      const alpha = model.kind === "diameter" ? model.alpha : model.a * model.x + model.b;
      const A = onCircle(180);
      const B = onCircle(0);
      const C = onCircle(2 * alpha);
      if (!close(angleAt(C, A, B), 90) || !close(angleAt(A, B, C), alpha)) return false;
      if (model.kind === "diameterX") return close(answer, alpha) && close(model.c * model.x + model.d, angleAt(B, A, C));
      return close(answer, angleAt(B, A, C));
    }
  }
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M11.A06",
  lesson: "V1.M11.L06",
  title: "Angoli al centro e alla circonferenza",
  levels: [1, 2, 3],
  errors: ["GEO.ANGOLO_CIRCONFERENZA", "GEO.COMPLEMENTARE_SUPPLEMENTARE", "CALC.SEGNO_TRASPORTO", "TRIG.GRADI_RADIANTI"],
  limits: { maxInteger: 360, maxDenominator: 1 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify,
});
