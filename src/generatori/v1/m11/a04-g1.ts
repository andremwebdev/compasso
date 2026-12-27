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
// Livello 4 «TOL», tre domande in cui il teorema da usare non è scritto nel testo:
//   - dai due cateti all'altezza relativa all'ipotenusa, o alla proiezione di un cateto (i due teoremi in fila);
//   - dal rapporto tra i cateti a quello tra le parti dell'ipotenusa, e viceversa (risposta `choice`): si passa
//     per i quadrati, e le misure che mancano si semplificano;
//   - dall'ipotenusa e dal rapporto tra i cateti a un cateto (Pitagora con un'incognita).
//
// Errori tipici, rifatti sui numeri:
//   GEO.PITAGORA_IPOTENUSA  i quadrati sommati invece che sottratti, o il contrario; le proiezioni trattate
//                           come cateti (√(p² + q²));
//   ALG.RADICE_SOMMA        √(a² − c²) = a − c, √(b² + c²) = b + c;
//   GEO.EUCLIDE_SCAMBIO     la proiezione dell'altro cateto, oppure un teorema di Euclide al posto dell'altro.
// Solo al livello 4:
//   GEO.EUCLIDE_SCAMBIO        anche: le proiezioni nello stesso rapporto dei cateti, invece che dei loro quadrati;
//   CALC.RAPPORTO_PARTE_TUTTO  il rapporto con l'ipotenusa intera invece che con l'altra parte;
//   CALC.PROPRIETA_POTENZE     (kx)² = k·x²;
//   LOG.DATI_INSUFFICIENTI     «non si può dire», perché le lunghezze non sono date;
//   LOG.ALTRA_DOMANDA          l'altro cateto.
//
// Verifica: si mette il triangolo nel piano (A nell'origine, i cateti sugli assi, lunghezze in virgola
// mobile ricavate da p e q o dai cateti), si trova il piede H dell'altezza proiettando A sulla retta BC e
// si misura il segmento chiesto con le coordinate.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, TOL_WRONG, type AnswerSpec, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { evaluate, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { step } from "../../comuni/equations";
import { missingData, numberOption, tolWrongs, type TolSlip } from "../../comuni/tol";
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

/** √(BH² + HC²): qui non c'è un'ipotenusa trattata da cateto, manca proprio il triangolo (D04-03). */
const NO_PYTHAGORAS = "$AH$, $BH$ e $HC$ non sono i tre lati di uno stesso triangolo rettangolo, quindi qui il teorema di Pitagora non si applica. Il secondo teorema di Euclide dice che il quadrato dell'altezza è il **prodotto** delle due proiezioni.";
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
  const candidates: { error: ErrorCode; value: Surd | null; note?: string }[] = [];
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
      candidates.push({ error: "GEO.PITAGORA_IPOTENUSA", value: sqrtOf(p.pow(2).add(q.pow(2))), note: NO_PYTHAGORAS });
      candidates.push({ error: "GEO.EUCLIDE_SCAMBIO", value: t.c });
      candidates.push({ error: "GEO.EUCLIDE_SCAMBIO", value: t.b });
      break;
    case "eucHfromA":
      right = t.h as Surd;
      candidates.push({ error: "GEO.EUCLIDE_SCAMBIO", value: t.c });
      candidates.push({ error: "GEO.EUCLIDE_SCAMBIO", value: t.b });
      candidates.push({ error: "GEO.PITAGORA_IPOTENUSA", value: sqrtOf(p.pow(2).add(q.pow(2))), note: NO_PYTHAGORAS });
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
    candidates.map((c) => (c.value === null || c.value.sign() <= 0 ? null : { ...c, value: surdExpr(c.value) })),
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

// ───────────────────────────── livello 4 «TOL» ─────────────────────────────

type TolModel =
  /** Cateti s·m·√N e s·n·√N con N = m² + n²: ipotenusa s·N, proiezioni s·m² e s·n², altezza s·m·n. Dai cateti all'altezza o alla proiezione del primo. */
  | { readonly kind: "altitude"; readonly m: number; readonly n: number; readonly s: number; readonly ask: "height" | "projection"; readonly side: "B" | "C" }
  /** Rapporto (maggiore su minore) tra i cateti, e si chiede quello tra le parti dell'ipotenusa; o il contrario. `skip` sposta la giusta tra le opzioni. */
  | { readonly kind: "ratio"; readonly ratio: Rational; readonly from: "legs" | "parts"; readonly skip: boolean }
  /** Ipotenusa a, un cateto è k volte l'altro. */
  | { readonly kind: "multiple"; readonly k: number; readonly a: number; readonly ask: "minor" | "major" };

type Of<K extends TolModel["kind"]> = Extract<TolModel, { kind: K }>;

/** Le coppie (m, n) con i fattori di scala che danno numeri interi anche negli errori principali. */
const SHAPES: Readonly<Record<Of<"altitude">["ask"], readonly (readonly [m: number, n: number, scales: readonly number[]])[]>> = {
  height: [
    [3, 4, [1, 2, 3, 4]],
    [1, 2, [1, 2, 3, 4, 5, 6, 8, 9]],
    [1, 3, [1, 2, 3, 4, 5, 6]],
    [2, 3, [1, 2, 3, 4, 5]],
  ],
  projection: [
    [1, 2, [3, 6, 9, 12]],
    [1, 3, [4, 8, 12]],
    [2, 3, [5, 10]],
  ],
};

const LEG_RATIOS: readonly Rational[] = [R(2), R(3), R(4), R(5), Rational.of(3, 2), Rational.of(4, 3), Rational.of(5, 2), Rational.of(5, 3), Rational.of(5, 4)];
const PART_RATIOS: readonly Rational[] = [R(2), R(3), R(4), R(5), R(9), R(16), Rational.of(9, 4), Rational.of(16, 9), Rational.of(25, 4), Rational.of(25, 9)];
const MULTIPLES: readonly (readonly [k: number, hypotenuses: readonly number[]])[] = [
  [2, [15, 30, 45, 60]],
  [3, [10, 20, 30, 40, 50, 60]],
  [7, [40, 80]],
];

function drawLevel4(rng: Rng_, kind: TolModel["kind"]): TolModel {
  switch (kind) {
    case "altitude": {
      const ask = rng.pick(["height", "height", "projection"] as const);
      const [x, y, scales] = rng.pick(SHAPES[ask]);
      const [m, n] = rng.bool() ? [x, y] : [y, x];
      return { kind, m, n, s: rng.pick(scales), ask, side: rng.pick(["B", "C"] as const) };
    }
    case "ratio": {
      const from = rng.pick(["legs", "parts"] as const);
      return { kind, ratio: rng.pick(from === "legs" ? LEG_RATIOS : PART_RATIOS), from, skip: rng.bool() };
    }
    case "multiple": {
      const [k, hypotenuses] = rng.pick(MULTIPLES);
      return { kind, k, a: rng.pick(hypotenuses), ask: rng.pick(["minor", "major"] as const) };
    }
  }
}

function buildLevel4(rng: Rng_): TolModel {
  const kind = rng.pick(["altitude", "altitude", "ratio", "multiple"] as const);
  for (;;) {
    const model = drawLevel4(rng, kind);
    if (tolAnswer(model).wrong.length >= TOL_WRONG) return model;
  }
}

/** I segmenti del triangolo dei cateti dati. */
function altitudeParts({ m, n, s }: Of<"altitude">): { near: Surd; far: Surd; a: number; p: number; q: number; h: number } {
  const N = m * m + n * n;
  return { near: sq(N).mul(s * m), far: sq(N).mul(s * n), a: s * N, p: s * m * m, q: s * n * n, h: s * m * n };
}

const tolRatio = ({ ratio, from }: Of<"ratio">): Surd => (from === "legs" ? Surd.from(ratio.mul(ratio)) : Surd.sqrt(ratio));

/** Il cateto minore: x² + (kx)² = a². */
const minorLeg = ({ k, a }: Of<"multiple">): Surd => sq(Rational.of(a * a, k * k + 1));

type NumberOrChoice = Extract<AnswerSpec, { kind: "number" | "choice" }>;

function tolAnswer(model: TolModel): NumberOrChoice {
  if (model.kind === "ratio") {
    const { ratio, from, skip } = model;
    const slip = (error: ErrorCode, value: Surd | Rational): TolSlip => ({ ...numberOption(value), error });
    const same = slip("GEO.EUCLIDE_SCAMBIO", ratio);
    const noData = missingData("le lunghezze dei cateti non sono date");
    const slips: TolSlip[] =
      from === "legs"
        ? [
            same,
            noData,
            slip("CALC.RAPPORTO_PARTE_TUTTO", ratio.mul(ratio).add(1)),
            // La radice al posto del quadrato; il quadrato preso come il doppio.
            skip ? null : slip("GEO.EUCLIDE_SCAMBIO", Surd.sqrt(ratio)),
            slip("CALC.PROPRIETA_POTENZE", ratio.mul(2)),
            slip("GEO.EUCLIDE_SCAMBIO", Surd.sqrt(ratio)),
          ]
        : [
            same,
            noData,
            slip("CALC.RAPPORTO_PARTE_TUTTO", Surd.sqrt(ratio.add(1))),
            // Il quadrato al posto della radice; maggiore su ipotenusa.
            skip ? slip("CALC.RAPPORTO_PARTE_TUTTO", Surd.sqrt(ratio.div(ratio.add(1)))) : null,
            slip("GEO.EUCLIDE_SCAMBIO", ratio.mul(ratio)),
          ];
    const correct = numberOption(tolRatio(model));
    return { kind: "choice", correct: correct.text, wrong: tolWrongs(correct, slips) };
  }
  const candidates: { error: ErrorCode; value: Surd; note?: string }[] = [];
  const add = (error: ErrorCode, value: Surd | number): void => void candidates.push({ error, value: Surd.from(value) });
  let right: Surd;
  if (model.kind === "altitude") {
    const { near, far, a, p, q, h } = altitudeParts(model);
    // L'ipotenusa trovata sottraendo i quadrati dei cateti, o sommando i cateti: poi il conto prosegue giusto, quindi
    // l'altezza è il prodotto dei cateti diviso quel numero (prima c'era il numero stesso, che nessuno risponde: D04-02).
    const badHypotenuse = sq(near.pow(2).sub(far.pow(2)).toRational().abs());
    if (model.ask === "height") {
      right = Surd.from(h);
      add("ALG.RADICE_SOMMA", near.mul(far).div(near.add(far)));
      add("GEO.EUCLIDE_SCAMBIO", sq(near.mul(far).toRational()));
      add("GEO.PITAGORA_IPOTENUSA", badHypotenuse.isZero() ? 0 : Surd.from(near.mul(far)).div(badHypotenuse));
      add("LOG.ALTRA_DOMANDA", a);
      add("GEO.EUCLIDE_SCAMBIO", Math.max(p, q));
      add("GEO.EUCLIDE_SCAMBIO", Math.min(p, q));
    } else {
      right = Surd.from(p);
      add("GEO.EUCLIDE_SCAMBIO", q);
      add("ALG.RADICE_SOMMA", near.pow(2).div(near.add(far)));
      add("GEO.EUCLIDE_SCAMBIO", h);
      // Proiezioni nello stesso rapporto dei cateti.
      add("GEO.EUCLIDE_SCAMBIO", Surd.from(a).mul(near).div(near.add(far)));
    }
  } else {
    const { k, a, ask } = model;
    const x = minorLeg(model);
    const scale = ask === "minor" ? 1 : k;
    right = x.mul(scale);
    add("LOG.ALTRA_DOMANDA", x.mul(ask === "minor" ? k : 1));
    add("ALG.RADICE_SOMMA", Surd.from(Rational.of(a * scale, k + 1)));
    add("CALC.PROPRIETA_POTENZE", sq(Rational.of(a * a, k + 1)).mul(scale));
    add("GEO.PITAGORA_IPOTENUSA", sq(Rational.of(a * a, k * k - 1)).mul(scale));
    // La proiezione del cateto sull'ipotenusa.
    add("GEO.EUCLIDE_SCAMBIO", Surd.from(Rational.of(a * scale * scale, k * k + 1)));
  }
  const tidy = (value: Surd): boolean => smallNumbers(surdExpr(value), 800) && !surdLatex(value).includes("\\frac");
  const wrong = distinctWrongExpressions(surdExpr(right), candidates.map((c) => (c.value.sign() > 0 && tidy(c.value) ? { ...c, value: surdExpr(c.value) } : null)));
  return { kind: "number", correct: surdExpr(right), wrong, mode: exact };
}

const TIMES: Readonly<Record<number, string>> = { 2: "il doppio", 3: "il triplo", 4: "il quadruplo", 5: "il quintuplo" };

/** «il triplo», «i 3/2», «7 volte»: quanto è il cateto maggiore rispetto al minore. */
const timesText = (ratio: Rational): string => TIMES[ratio.toNumber()] ?? (ratio.isInteger() ? `$${ratio.toString()}$ volte` : `i $\\dfrac{${ratio.n}}{${ratio.d}}$`);
/** L'articolo dopo «è»: «è il triplo dell'altro», «è 7 volte l'altro». */
const timesOther = (ratio: Rational): string => (TIMES[ratio.toNumber()] || !ratio.isInteger() ? `${timesText(ratio)} dell'altro` : `${timesText(ratio)} l'altro`);

function tolPrompt(model: TolModel): string {
  switch (model.kind) {
    case "altitude": {
      const { near, far } = altitudeParts(model);
      const [first, second] = model.side === "B" ? [near, far] : [far, near];
      const legs = `Un triangolo $ABC$, rettangolo in $A$, ha i cateti $${seg("AB")} = ${surdLatex(first)}$ e $${seg("AC")} = ${surdLatex(second)}$.`;
      return model.ask === "height"
        ? `${legs} L'altezza $AH$ relativa all'ipotenusa è lunga:`
        : `${legs} L'altezza relativa all'ipotenusa cade nel punto $H$. Il segmento $${model.side === "B" ? "BH" : "HC"}$ è lungo:`;
    }
    case "ratio": {
      const r = lengthRatio(model.ratio);
      return model.from === "legs"
        ? `In un triangolo rettangolo un cateto è ${timesOther(model.ratio)}. L'altezza relativa all'ipotenusa divide l'ipotenusa in due parti. Il rapporto tra la parte maggiore e la minore è:`
        : `In un triangolo rettangolo l'altezza relativa all'ipotenusa divide l'ipotenusa in due parti, e il rapporto tra la maggiore e la minore è $${r}$. Il rapporto tra il cateto maggiore e il minore è:`;
    }
    case "multiple":
      return `In un triangolo rettangolo l'ipotenusa è lunga $${model.a}$ e un cateto è ${timesOther(R(model.k))}. Il cateto ${model.ask === "minor" ? "minore" : "maggiore"} è lungo:`;
  }
}

const lengthRatio = (value: Rational | Surd): string => surdLatex(Surd.from(value)).replace(/\\frac/g, "\\dfrac");

function tolSteps(model: TolModel): SolutionStep[] {
  const L = surdLatex;
  switch (model.kind) {
    case "altitude": {
      const { near, far, a, p, q, h } = altitudeParts(model);
      const n = model.side === "B" ? { leg: "AB", proj: "BH", other: "AC", otherProj: "HC" } : { leg: "AC", proj: "HC", other: "AB", otherProj: "BH" };
      const [near2, far2] = [near.pow(2).toString(), far.pow(2).toString()];
      const first = [
        step("**L'ipotenusa.** I quadrati dei cateti si sommano ([[V1.M11.T07]]); l'ipotenusa non è la somma dei cateti.", `${seg("BC")} = \\sqrt{${near2} + ${far2}} = ${a}`),
        step(`**La proiezione di $${n.leg}$.** Primo teorema di Euclide ([[V1.M11.T08]]), con il cateto $${n.leg}$ e la **sua** proiezione $${n.proj}$:`, `${seg(n.proj)} = \\frac{${seg(n.leg)}^2}{${seg("BC")}} = \\frac{${near2}}{${a}} = ${p}`),
      ];
      if (model.ask === "projection") return [...first, step(`**Controllo.** L'altra proiezione è $\\dfrac{${far2}}{${a}} = ${q}$, e insieme fanno l'ipotenusa: $${p} + ${q} = ${a}$. Le proiezioni non stanno nel rapporto dei cateti, ma in quello dei loro quadrati.`)];
      return [
        ...first,
        step(`**L'altezza.** L'altra proiezione è $${seg(n.otherProj)} = ${a} - ${p} = ${q}$; poi il secondo teorema ([[V1.M11.T09]]):`, `${seg("AH")} = \\sqrt{${p} \\cdot ${q}} = ${h}`),
        step(`**La strada corta.** Il doppio dell'area è il prodotto dei cateti, ma anche ipotenusa per altezza:`, `${seg("AH")} = \\frac{${seg("AB")} \\cdot ${seg("AC")}}{${seg("BC")}} = \\frac{${near.mul(far).toString()}}{${a}} = ${h}`),
      ];
    }
    case "ratio": {
      const r = lengthRatio(model.ratio);
      const answer = lengthRatio(tolRatio(model));
      const euclid = step("**Primo teorema di Euclide.** Ogni cateto al quadrato è l'ipotenusa $a$ per la propria proiezione ([[V1.M11.T08]]). Con $c$ cateto minore e $b$ maggiore, $p$ e $q$ le loro proiezioni:", "c^2 = a \\cdot p \\qquad b^2 = a \\cdot q");
      const divide = step("**Il rapporto.** Dividendo, l'ipotenusa si semplifica: non serve sapere quanto è lunga. Le parti stanno nel rapporto dei **quadrati** dei cateti.", "\\frac{q}{p} = \\frac{b^2}{c^2} = \\left(\\frac{b}{c}\\right)^2");
      return model.from === "legs"
        ? [euclid, divide, step("**Il conto.**", `\\frac{q}{p} = ${model.ratio.isInteger() ? r : `\\left(${r}\\right)`}^2 = ${answer}`)]
        : [euclid, divide, step("**Il conto.** Dal quadrato si torna indietro con la radice.", `\\frac{b}{c} = ${answer === `\\sqrt{${r}}` ? answer : `\\sqrt{${r}} = ${answer}`}`)];
    }
    case "multiple": {
      const { k, a, ask } = model;
      const x = minorLeg(model);
      return [
        step(`**L'incognita.** Chiama $x$ il cateto minore: il maggiore è $${k}x$. Con Pitagora ([[V1.M11.T07]]):`, `x^2 + (${k}x)^2 = ${a}^2`),
        step(`**L'equazione.** $(${k}x)^2 = ${k * k}x^2$, non $${k}x^2$: anche il $${k}$ va al quadrato.`, `${k * k + 1}x^2 = ${a * a} \\quad\\Longrightarrow\\quad x^2 = ${x.pow(2).toString()}`),
        step(`**${ask === "minor" ? "Il cateto minore" : "I due cateti"}.**`, ask === "minor" ? `x = ${L(x)}` : `x = ${L(x)} \\qquad ${k}x = ${L(x.mul(k))}`),
      ];
    }
  }
}

function tolHints(model: TolModel): readonly [string, string] {
  switch (model.kind) {
    case "altitude":
      return ["Dai due cateti trovi subito un altro lato: quale? Da lì servono i teoremi di Euclide.", "Prima l'ipotenusa con Pitagora, poi la proiezione di un cateto: cateto² diviso ipotenusa."];
    case "ratio":
      return ["Le lunghezze non sono date, ma ti serve solo un rapporto: dai dei nomi e guarda che cosa si semplifica.", "Primo teorema di Euclide per tutti e due i cateti, poi dividi un'uguaglianza per l'altra."];
    case "multiple":
      return ["Chiama $x$ il cateto minore: quanto è lungo l'altro?", "Pitagora dà un'equazione in $x$. Attento al quadrato del cateto maggiore."];
  }
}

const tolDraft = (model: TolModel): ExerciseDraft => ({ prompt: tolPrompt(model), answer: tolAnswer(model), steps: tolSteps(model), hints: tolHints(model) });

type XY = readonly [number, number];
const gap = (P: XY, Q: XY): number => Math.hypot(P[0] - Q[0], P[1] - Q[1]);
/** Il piede della perpendicolare da P alla retta per U e V. */
function footOf(P: XY, U: XY, V: XY): XY {
  const [dx, dy] = [V[0] - U[0], V[1] - U[1]];
  const t = ((P[0] - U[0]) * dx + (P[1] - U[1]) * dy) / (dx * dx + dy * dy);
  return [U[0] + t * dx, U[1] + t * dy];
}

/** Il triangolo messo nel piano: il piede dell'altezza si trova proiettando, le lunghezze si misurano. */
function verifyTol(exercise: Exercise, model: TolModel): boolean {
  const { answer } = exercise;
  const near0 = (u: number, v: number): boolean => Math.abs(u - v) < 1e-9 * Math.max(1, Math.abs(v));
  const A: XY = [0, 0];
  if (model.kind === "ratio") {
    const r = model.ratio.toNumber();
    let measured: number;
    if (model.from === "legs") {
      const [B, C]: [XY, XY] = [[1, 0], [0, r]];
      const H = footOf(A, B, C);
      measured = gap(H, C) / gap(H, B);
    } else {
      // H nell'origine, B e C sull'asse x: il vertice dell'angolo retto sta sulla circonferenza di diametro BC.
      const [B, C]: [XY, XY] = [[-1, 0], [r, 0]];
      const vertex: XY = [0, Math.sqrt(((r + 1) / 2) ** 2 - ((r - 1) / 2) ** 2)];
      measured = gap(vertex, C) / gap(vertex, B);
    }
    return answer.kind === "choice" && near0(tolRatio(model).toNumber(), measured) && answer.correct === numberOption(tolRatio(model)).text;
  }
  if (answer.kind !== "number") return false;
  const value = evaluate(answer.correct);
  if (model.kind === "multiple") {
    const minor = model.ask === "minor" ? value : value / model.k;
    return value > 0 && near0(gap([minor, 0], [0, model.k * minor]), model.a);
  }
  // I cateti in virgola mobile, sugli assi.
  const root = Math.sqrt(model.m ** 2 + model.n ** 2);
  const V: XY = [model.s * model.m * root, 0];
  const H = footOf(A, V, [0, model.s * model.n * root]);
  return near0(value, model.ask === "height" ? gap(A, H) : gap(V, H));
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

function verify(exercise: Exercise): boolean {
  if (exercise.level === 4) return verifyTol(exercise, buildLevel4(Rng.forExercise(exercise.generator, 4, exercise.seed)));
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
  levels: [1, 2, 3, 4],
  errors: ["GEO.PITAGORA_IPOTENUSA", "ALG.RADICE_SOMMA", "GEO.EUCLIDE_SCAMBIO", "CALC.RAPPORTO_PARTE_TUTTO", "CALC.PROPRIETA_POTENZE", "LOG.DATI_INSUFFICIENTI", "LOG.ALTRA_DOMANDA"],
  limits: { maxInteger: 800, maxDenominator: 1 },
  generate: ({ level, rng }) => (level === 4 ? tolDraft(buildLevel4(rng)) : draftOf(buildModel(level, rng))),
  verify,
});
