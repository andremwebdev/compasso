// V1.M11.A04.g1 — Lati e altezze di triangoli rettangoli con Pitagora ed Euclide (risposta: una lunghezza
// esatta, intera o con un radicale).
//
// Costruzione all'indietro: si sceglie prima il triangolo, con due cateti interi (Pitagora) o con le due
// proiezioni intere p e q dei cateti sull'ipotenusa (Euclide: ipotenusa p + q, cateti √(a·p) e √(a·q),
// altezza √(p·q)); il testo dà due misure e chiede la terza. Nomi della lezione V1.M11.L04: retto in A,
// altezza AH, proiezioni BH (del cateto AB) e HC (del cateto AC). Il rng sceglie anche se si lavora dalla
// parte di B o di C.
//
// Livello 1: Pitagora: l'ipotenusa dai cateti, oppure un cateto dall'ipotenusa e dall'altro cateto (metà
//            delle volte con una terna pitagorica, risultato intero).
// Livello 2: Euclide: un cateto da ipotenusa e sua proiezione (primo teorema); l'altezza dalle due
//            proiezioni (secondo); l'altezza da ipotenusa e una proiezione (prima l'altra proiezione).
// Livello 3: dati un cateto e la sua proiezione: l'altezza (Pitagora nel triangolo ABH, rettangolo in H)
//            oppure l'altro cateto (prima l'ipotenusa con il primo teorema rovesciato, a = c²/p). Il cateto
//            dato è intero: p = d·s², a = d·t².
//
// Errori tipici, rifatti sui numeri:
//   GEO.PITAGORA_IPOTENUSA  i quadrati sommati invece che sottratti, o il contrario; le proiezioni trattate
//                           come cateti (√(p² + q²));
//   ALG.RADICE_SOMMA        √(a² − c²) = a − c, √(b² + c²) = b + c;
//   GEO.EUCLIDE_SCAMBIO     la proiezione dell'altro cateto, oppure un teorema di Euclide al posto dell'altro.
//
// Verifica: si mette il triangolo nel piano (A nell'origine, i cateti sugli assi, lunghezze in virgola
// mobile ricavate da p e q o dai cateti), si trova il piede H dell'altezza proiettando A sulla retta BC e
// si misura il segmento chiesto con le coordinate.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { evaluate, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { step } from "../../comuni/equations";
import { smallNumbers, surdExpr, surdLatex } from "../../comuni/trig";
import { distinctWrongExpressions } from "../../comuni/wrong";

const CODE = "V1.M11.A04.g1";
type Rng_ = GeneratorContext["rng"];

type Form =
  | "hyp" // ipotenusa dai cateti
  | "leg" // cateto da ipotenusa e altro cateto
  | "eucLeg" // cateto da ipotenusa e sua proiezione
  | "eucH" // altezza dalle proiezioni
  | "eucHfromA" // altezza da ipotenusa e una proiezione
  | "hFromLeg" // altezza da cateto e sua proiezione
  | "otherLeg"; // altro cateto da cateto e sua proiezione

interface Model {
  readonly form: Form;
  /** Pitagora: i due cateti (il primo è quello dalla parte del vertice scelto). Euclide: p e q. */
  readonly m: number;
  readonly n: number;
  /** Si lavora dalla parte di B (cateto AB, proiezione BH) o di C (cateto AC, proiezione HC). */
  readonly side: "B" | "C";
}

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

/** Terne pitagoriche, per i livelli 1 con i numeri interi. */
const TRIPLES: readonly (readonly [number, number, number])[] = [
  [3, 4, 5],
  [6, 8, 10],
  [5, 12, 13],
  [9, 12, 15],
  [8, 15, 17],
  [12, 16, 20],
  [7, 24, 25],
  [20, 21, 29],
];

function buildLevel(level: number, rng: Rng_): Model {
  const side = rng.pick(["B", "C"] as const);
  if (level === 1) {
    const form = rng.pick(["hyp", "leg"] as const);
    if (rng.bool()) {
      // Una terna pitagorica, con i cateti in un ordine o nell'altro: risultato intero.
      const [x, y, z] = rng.pick(TRIPLES);
      const [near, far] = rng.bool() ? [x, y] : [y, x];
      return form === "hyp" ? { form, m: near, n: far, side } : { form, m: near, n: z - near, side };
    }
    return { form, m: rng.int(2, 12), n: rng.int(2, 12), side };
  }
  if (level === 2) return { form: rng.pick(["eucLeg", "eucH", "eucHfromA"] as const), m: rng.int(1, 20), n: rng.int(1, 20), side };
  // Livello 3: p = d·s² e a = d·t², così il cateto dato √(a·p) = d·s·t è intero.
  for (;;) {
    const d = rng.int(1, 4);
    const sv = rng.int(1, 3);
    const t = rng.int(sv + 1, sv + 5);
    if (d * t * t <= 100) return { form: rng.pick(["hFromLeg", "otherLeg"] as const), m: d * sv * sv, n: d * (t * t - sv * sv), side };
  }
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = buildLevel(level, rng);
    if (model.form === "hyp" && model.m === model.n) continue;
    const { right, wrong } = answers(model);
    const shown = [right, ...wrong.map((w) => w.value), ...givenValues(model).map(surdExpr)];
    if (shown.every((value) => smallNumbers(value, 800)) && wrong.length >= (level === 1 ? 2 : 3)) return model;
  }
}

// ───────────────────────────── i conti esatti ─────────────────────────────

const sq = (n: number | Rational): Surd => Surd.sqrt(n);
const R = (n: number): Rational => Rational.of(n);

/** Le grandezze del triangolo: ipotenusa a, cateto «vicino» c (dalla parte scelta), altro cateto b, proiezioni p (di c) e q, altezza h. */
interface Parts {
  readonly a: Surd;
  readonly c: Surd;
  readonly b: Surd;
  readonly p: Surd | null;
  readonly q: Surd | null;
  readonly h: Surd | null;
}

function parts(model: Model): Parts {
  if (model.form === "hyp") return { a: sq(model.m * model.m + model.n * model.n), c: Surd.from(R(model.m)), b: Surd.from(R(model.n)), p: null, q: null, h: null };
  if (model.form === "leg") {
    // m è il cateto noto, n la differenza: ipotenusa m + n (così è sempre maggiore del cateto).
    const a = model.m + model.n;
    return { a: Surd.from(R(a)), c: Surd.from(R(model.m)), b: sq(a * a - model.m * model.m), p: null, q: null, h: null };
  }
  const p = model.m;
  const q = model.n;
  const a = p + q;
  return { a: Surd.from(R(a)), c: sq(a * p), b: sq(a * q), p: Surd.from(R(p)), q: Surd.from(R(q)), h: sq(p * q) };
}

/** Le misure date nel testo (per controllare che i numeri siano puliti). */
function givenValues(model: Model): Surd[] {
  const t = parts(model);
  switch (model.form) {
    case "hyp":
      return [t.c, t.b];
    case "leg":
      return [t.a, t.c];
    case "eucLeg":
    case "eucHfromA":
      return [t.a, t.p as Surd];
    case "eucH":
      return [t.p as Surd, t.q as Surd];
    case "hFromLeg":
    case "otherLeg":
      return [t.c, t.p as Surd];
  }
}

function answers(model: Model): { right: Expr; wrong: ExpectedWrong<Expr>[] } {
  const t = parts(model);
  const p = t.p ?? Surd.ZERO;
  const q = t.q ?? Surd.ZERO;
  const candidates: { error: ErrorCode; value: Surd | null }[] = [];
  const sqrtOf = (value: Surd): Surd | null => (value.isRational() && value.sign() > 0 ? sq(value.toRational()) : null);
  let right: Surd;
  switch (model.form) {
    case "hyp":
      right = t.a;
      candidates.push({ error: "GEO.PITAGORA_IPOTENUSA", value: model.m === model.n ? null : sq(Math.abs(model.m * model.m - model.n * model.n)) });
      candidates.push({ error: "ALG.RADICE_SOMMA", value: t.c.add(t.b) });
      break;
    case "leg":
      right = t.b;
      candidates.push({ error: "GEO.PITAGORA_IPOTENUSA", value: sqrtOf(t.a.pow(2).add(t.c.pow(2))) });
      candidates.push({ error: "ALG.RADICE_SOMMA", value: t.a.sub(t.c) });
      break;
    case "eucLeg":
      right = t.c;
      candidates.push({ error: "GEO.EUCLIDE_SCAMBIO", value: t.b });
      candidates.push({ error: "GEO.EUCLIDE_SCAMBIO", value: t.h });
      candidates.push({ error: "GEO.PITAGORA_IPOTENUSA", value: sqrtOf(t.a.pow(2).sub(p.pow(2))) });
      break;
    case "eucH":
      right = t.h as Surd;
      candidates.push({ error: "GEO.PITAGORA_IPOTENUSA", value: sqrtOf(p.pow(2).add(q.pow(2))) });
      candidates.push({ error: "GEO.EUCLIDE_SCAMBIO", value: t.c });
      candidates.push({ error: "GEO.EUCLIDE_SCAMBIO", value: t.b });
      break;
    case "eucHfromA":
      right = t.h as Surd;
      candidates.push({ error: "GEO.EUCLIDE_SCAMBIO", value: t.c });
      candidates.push({ error: "GEO.EUCLIDE_SCAMBIO", value: t.b });
      candidates.push({ error: "GEO.PITAGORA_IPOTENUSA", value: sqrtOf(p.pow(2).add(q.pow(2))) });
      break;
    case "hFromLeg":
      right = t.h as Surd;
      candidates.push({ error: "GEO.PITAGORA_IPOTENUSA", value: sqrtOf(t.c.pow(2).add(p.pow(2))) });
      candidates.push({ error: "ALG.RADICE_SOMMA", value: t.c.sub(p) });
      // Il primo teorema al posto del secondo: √(a·p), cioè il cateto stesso.
      candidates.push({ error: "GEO.EUCLIDE_SCAMBIO", value: t.c });
      break;
    case "otherLeg":
      right = t.b;
      candidates.push({ error: "GEO.PITAGORA_IPOTENUSA", value: sqrtOf(t.a.pow(2).add(t.c.pow(2))) });
      candidates.push({ error: "ALG.RADICE_SOMMA", value: t.a.sub(t.c) });
      // Primo teorema con la proiezione sbagliata: √(a·p), cioè di nuovo il cateto dato.
      candidates.push({ error: "GEO.EUCLIDE_SCAMBIO", value: t.c });
      break;
  }
  const wrong = distinctWrongExpressions(
    surdExpr(right),
    candidates.map((c) => (c.value === null || c.value.sign() <= 0 ? null : { error: c.error, value: surdExpr(c.value) })),
  ).slice(0, 4);
  return { right: surdExpr(right), wrong };
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

/** I nomi dei segmenti dalla parte scelta: il cateto vicino, la sua proiezione, l'altro cateto, l'altra proiezione. */
function names(model: Model): { leg: string; proj: string; other: string; otherProj: string } {
  return model.side === "B" ? { leg: "AB", proj: "BH", other: "AC", otherProj: "HC" } : { leg: "AC", proj: "HC", other: "AB", otherProj: "BH" };
}

const seg = (name: string): string => `\\overline{${name}}`;

function promptOf(model: Model): string {
  const t = parts(model);
  const n = names(model);
  const tail = "Scrivi il valore esatto.";
  if (model.form === "hyp") return `Il triangolo $ABC$ è rettangolo in $A$, con $${seg(n.leg)} = ${surdLatex(t.c)}$ e $${seg(n.other)} = ${surdLatex(t.b)}$. Quanto è lunga l'ipotenusa $BC$? ${tail}`;
  if (model.form === "leg") return `Il triangolo $ABC$ è rettangolo in $A$, con l'ipotenusa $${seg("BC")} = ${surdLatex(t.a)}$ e $${seg(n.leg)} = ${surdLatex(t.c)}$. Quanto è lungo il cateto $${n.other}$? ${tail}`;
  const intro = "Il triangolo $ABC$ è rettangolo in $A$ e $AH$ è l'altezza relativa all'ipotenusa $BC$.";
  const p = surdLatex(t.p as Surd);
  switch (model.form) {
    case "eucLeg":
      return `${intro} Sai che $${seg("BC")} = ${surdLatex(t.a)}$ e $${seg(n.proj)} = ${p}$. Quanto è lungo il cateto $${n.leg}$? ${tail}`;
    case "eucH":
      return `${intro} Sai che $${seg(n.proj)} = ${p}$ e $${seg(n.otherProj)} = ${surdLatex(t.q as Surd)}$. Quanto è lunga l'altezza $AH$? ${tail}`;
    case "eucHfromA":
      return `${intro} Sai che $${seg("BC")} = ${surdLatex(t.a)}$ e $${seg(n.proj)} = ${p}$. Quanto è lunga l'altezza $AH$? ${tail}`;
    case "hFromLeg":
      return `${intro} Sai che $${seg(n.leg)} = ${surdLatex(t.c)}$ e $${seg(n.proj)} = ${p}$. Quanto è lunga l'altezza $AH$? ${tail}`;
    default:
      return `${intro} Sai che $${seg(n.leg)} = ${surdLatex(t.c)}$ e $${seg(n.proj)} = ${p}$. Quanto è lungo l'altro cateto, $${n.other}$? ${tail}`;
  }
}

function stepsOf(model: Model): SolutionStep[] {
  const t = parts(model);
  const n = names(model);
  const L = surdLatex;
  const sqrtStep = (label: string, inside: string, value: Surd): SolutionStep => step(label, `\\sqrt{${inside}} = ${L(value)}`);
  switch (model.form) {
    case "hyp":
      return [step("**Pitagora.** Cerchi l'ipotenusa: i quadrati dei cateti si sommano ([[V1.M11.T07]])."), sqrtStep(`**Il conto.** $${seg("BC")} = \\sqrt{${seg(n.leg)}^2 + ${seg(n.other)}^2}$:`, `${L(t.c)}^2 + ${L(t.b)}^2`, t.a)];
    case "leg":
      return [step("**Pitagora.** Cerchi un cateto: dal quadrato dell'ipotenusa togli il quadrato dell'altro cateto ([[V1.M11.T07]])."), sqrtStep(`**Il conto.** $${seg(n.other)} = \\sqrt{${seg("BC")}^2 - ${seg(n.leg)}^2}$:`, `${L(t.a)}^2 - ${L(t.c)}^2`, t.b)];
    case "eucLeg":
      return [step(`**Primo teorema di Euclide.** Il quadrato del cateto $${n.leg}$ è l'ipotenusa per la proiezione di quel cateto, $${n.proj}$ ([[V1.M11.T08]]).`), sqrtStep(`**Il conto.** $${seg(n.leg)} = \\sqrt{${seg("BC")} \\cdot ${seg(n.proj)}}$:`, `${L(t.a)} \\cdot ${L(t.p as Surd)}`, t.c)];
    case "eucH":
      return [step("**Secondo teorema di Euclide.** Il quadrato dell'altezza è il prodotto delle due proiezioni ([[V1.M11.T09]])."), sqrtStep(`**Il conto.** $${seg("AH")} = \\sqrt{${seg("BH")} \\cdot ${seg("HC")}}$:`, `${L(t.p as Surd)} \\cdot ${L(t.q as Surd)}`, t.h as Surd)];
    case "eucHfromA":
      return [
        step(`**L'altra proiezione.** Le due proiezioni insieme formano l'ipotenusa:`, `${seg(n.otherProj)} = ${L(t.a)} - ${L(t.p as Surd)} = ${L(t.q as Surd)}`),
        step("**Secondo teorema di Euclide.** Il quadrato dell'altezza è il prodotto delle due proiezioni ([[V1.M11.T09]])."),
        sqrtStep("**Il conto.**", `${L(t.p as Surd)} \\cdot ${L(t.q as Surd)}`, t.h as Surd),
      ];
    case "hFromLeg":
      return [
        step(`**Il triangolo piccolo.** $AH$ è perpendicolare a $BC$, quindi il triangolo $${model.side === "B" ? "ABH" : "ACH"}$ è rettangolo in $H$: la sua ipotenusa è $${n.leg}$, i suoi cateti sono $AH$ e $${n.proj}$.`),
        sqrtStep(`**Pitagora.** $${seg("AH")} = \\sqrt{${seg(n.leg)}^2 - ${seg(n.proj)}^2}$:`, `${L(t.c)}^2 - ${L(t.p as Surd)}^2`, t.h as Surd),
      ];
    case "otherLeg":
      return [
        step(`**L'ipotenusa.** Dal primo teorema di Euclide ([[V1.M11.T08]]), $${seg(n.leg)}^2 = ${seg("BC")} \\cdot ${seg(n.proj)}$, quindi:`, `${seg("BC")} = \\frac{${seg(n.leg)}^2}{${seg(n.proj)}} = \\frac{${t.c.pow(2).toRational().toString()}}{${L(t.p as Surd)}} = ${L(t.a)}`),
        sqrtStep(`**Pitagora.** $${seg(n.other)} = \\sqrt{${seg("BC")}^2 - ${seg(n.leg)}^2}$:`, `${L(t.a)}^2 - ${t.c.pow(2).toRational().toString()}`, t.b),
        step(`**Controllo con Euclide.** $${seg(n.otherProj)} = ${L(t.a)} - ${L(t.p as Surd)} = ${L(t.q as Surd)}$ e $\\sqrt{${L(t.a)} \\cdot ${L(t.q as Surd)}} = ${L(t.b)}$.`),
      ];
  }
}

function hintsOf(model: Model): readonly [string, string] {
  switch (model.form) {
    case "hyp":
    case "leg":
      return ["Quale lato è l'ipotenusa? È quello opposto all'angolo retto, il più lungo.", "Per l'ipotenusa i quadrati dei cateti si sommano; per un cateto si sottraggono. Poi la radice."];
    case "eucLeg":
      return ["Ti servono il cateto, l'ipotenusa e la proiezione di quel cateto: quale teorema li lega?", "Primo teorema di Euclide: cateto² = ipotenusa · proiezione di quel cateto."];
    case "eucH":
    case "eucHfromA":
      return ["Quale teorema lega l'altezza relativa all'ipotenusa alle due proiezioni?", "Secondo teorema di Euclide: $\\overline{AH}^2 = \\overline{BH} \\cdot \\overline{HC}$. Le due proiezioni insieme fanno l'ipotenusa."];
    case "hFromLeg":
      return ["L'altezza $AH$ divide il triangolo in due triangoli rettangoli: in quale stanno il cateto e la proiezione dati?", "In quel triangolo il cateto del testo è l'ipotenusa: usa Pitagora, sottraendo i quadrati."];
    case "otherLeg":
      return ["Con il cateto e la sua proiezione puoi trovare l'ipotenusa: quale teorema li lega?", "Dal primo teorema di Euclide l'ipotenusa è cateto² diviso proiezione; poi Pitagora per l'altro cateto."];
  }
}

function draftOf(model: Model): ExerciseDraft {
  const { right, wrong } = answers(model);
  return { prompt: promptOf(model), answer: { kind: "number", correct: right, wrong, mode: exact }, steps: stepsOf(model), hints: hintsOf(model) };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

function verify(exercise: Exercise): boolean {
  if (exercise.answer.kind !== "number") return false;
  const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
  // Cateti in virgola mobile, per una strada diversa dai Surd: da Pitagora o da p e q.
  let near: number;
  let far: number;
  if (model.form === "hyp") [near, far] = [model.m, model.n];
  else if (model.form === "leg") [near, far] = [model.m, Math.sqrt((model.m + model.n) ** 2 - model.m ** 2)];
  else [near, far] = [Math.sqrt(model.m * (model.m + model.n)), Math.sqrt(model.n * (model.m + model.n))];
  // A nell'origine, il vertice scelto sull'asse x, l'altro sull'asse y.
  const V: [number, number] = [near, 0];
  const W: [number, number] = [0, far];
  const dx = W[0] - V[0];
  const dy = W[1] - V[1];
  const s = -(V[0] * dx + V[1] * dy) / (dx * dx + dy * dy);
  const H: [number, number] = [V[0] + s * dx, V[1] + s * dy];
  const dist = (P: readonly [number, number], Q: readonly [number, number]): number => Math.hypot(P[0] - Q[0], P[1] - Q[1]);
  const O: [number, number] = [0, 0];
  // Il segmento chiesto, misurato con le coordinate.
  const wanted = model.form === "hyp" ? dist(V, W) : model.form === "leg" || model.form === "otherLeg" ? dist(O, W) : model.form === "eucLeg" ? dist(O, V) : dist(O, H);
  // E i dati del testo devono essere quelli del triangolo costruito (p è la proiezione dalla parte scelta).
  const givenOk = model.form === "hyp" || model.form === "leg" || Math.abs(dist(V, H) - model.m) < 1e-9;
  return givenOk && Math.abs(evaluate(exercise.answer.correct) - wanted) < 1e-9;
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M11.A04",
  lesson: "V1.M11.L04",
  title: "Pitagora ed Euclide",
  levels: [1, 2, 3],
  errors: ["GEO.PITAGORA_IPOTENUSA", "ALG.RADICE_SOMMA", "GEO.EUCLIDE_SCAMBIO"],
  limits: { maxInteger: 800, maxDenominator: 1 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify,
});
