// V1.M12.A10.g1 — Riconoscere la conica da un'equazione; equazioni lette sul piano (risposte: vero o falso,
// oppure l'insieme delle soluzioni di un'equazione con la radice √(r² − x²)).
//
// Costruzione all'indietro. Per il riconoscimento si sceglie prima la figura (circonferenza, ellisse,
// iperbole, parabola, nessun punto), poi un'equazione Ax² + By² = F che la rappresenta, poi se
// l'affermazione è vera o falsa. Per le equazioni si sceglie la mezza circonferenza y = √(r² − x²) e la
// retta: orizzontale y = k (le soluzioni sono ±√(r² − k²)), oppure la retta per due punti a coordinate
// intere della circonferenza intera (terne pitagoriche): le soluzioni sono le ascisse dei punti con
// ordinata non negativa (lezione V1.M12.L09).
//
// Livello 1: vero o falso, «l'equazione Ax² + By² = F rappresenta un'ellisse» (o un'altra figura).
// Livello 2: √(r² − x²) = k con 0 < k < r.
// Livello 3: √(r² − x²) = mx + q, con una soluzione (l'altro punto sta sulla metà inferiore) o con due;
//            oppure √(r² − x²) = k con k < 0, senza soluzioni.
// Livello 4 «TOL», luoghi da equazioni e sistemi:
//   - che figura formano i punti che verificano un'equazione (risposta `choice`): un prodotto nullo (un asse e una
//     circonferenza, due rette), due quadrati uguali, x² + y² + ax + by + c = 0 che può essere anche un punto solo o
//     niente. La figura è un dato (`Locus`), il testo dell'opzione nasce dai dati;
//   - quante soluzioni ha il sistema tra una circonferenza e una parabola, con i punti (risposta `choice`);
//   - i k per cui √(r² − x²) = x + k (o k − x, o k) ha due soluzioni, o una sola (risposta `set`).
//
// Errori tipici, rifatti sui numeri:
//   ALG.RADICE_DEL_QUADRATO   da x² = r² − k² solo x = √(r² − k²);
//   ALG.RADICE_SOMMA          √(r² − k²) = r − k;
//   FUNZ.ORDINATA_SOLUZIONE   le ordinate dei punti comuni date come soluzioni;
//   COND.SOLUZIONI_ESTRANEE   dopo il quadrato si tengono anche le ascisse dei punti della metà inferiore;
//   ALG.QUADRATO_BINOMIO      (mx + q)² = m²x² + q², poi le soluzioni che rispettano mx + q ≥ 0.
// Solo al livello 4:
//   ALG.DIVISIONE_PER_INCOGNITA  il fattore comune semplificato: una figura si perde;
//   LOG.UNIONE_INTERSEZIONE      prodotto nullo letto «tutti e due i fattori»: solo i punti comuni;
//   LOG.COPPIA_ORDINATA          x = 0 letto come asse x, coordinate scambiate;
//   GEO.CENTRO_RAGGIO            centro o raggio letti male, r² preso per raggio;
//   ALG.SEGNI_FATTORI, CALC.MENO_PARENTESI, CALC.SEGNO_TRASPORTO  segni nelle equazioni delle rette;
//   ALG.FORMULA_RISOLUTIVA       le ordinate del sistema con i segni scambiati;
//   DISEQ.ESTREMI                gli estremi dell'intervallo di k (la retta per un estremo, la tangente);
//   LOG.ALTRA_DOMANDA            i k per una soluzione invece che per due, o il contrario.
// Le affermazioni sul riconoscimento non hanno un errore del catalogo (NON_CLASSIFICATO).
//
// Verifica: per le equazioni, ogni soluzione si sostituisce (valori esatti con surdAt) e si controlla che
// non ce ne siano altre su una griglia fitta; per il riconoscimento, si cercano numericamente i punti della
// curva su una griglia (nessuno, limitata o no, simmetrica) e si confronta con la figura.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, TOL_WRONG, type AnswerSpec, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { num, pow, sqrt as sqrtExpr, sub, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { interval, open, points, realSet, setToInequalityLatex, type RealSet, type SolutionSet } from "../../../motore/sets";
import { explicitLatex, linearCombination, nl, pointLatex, R, sl, X, Y } from "../../comuni/analytic";
import { cleanSurds, emptySet, pointSet, solutionLatex, step, surdAt } from "../../comuni/equations";
import { inSet } from "../../comuni/inequalities";
import { both, tolWrongs, type TolOption, type TolSlip } from "../../comuni/tol";
import { surdExpr } from "../../comuni/trig";
import { distinctWrongSets } from "../../comuni/wrong";

const CODE = "V1.M12.A10.g1";
type Rng_ = GeneratorContext["rng"];

type Figure = "circonferenza" | "ellisse" | "iperbole" | "parabola" | "vuoto";
type Pt = readonly [number, number];

type Model =
  /** Ax² + By² + Dx = F (D solo per la parabola, con A o B nullo); si afferma che è `claimed`. */
  | { readonly form: "recognize"; readonly A: number; readonly B: number; readonly D: number; readonly F: number; readonly figure: Figure; readonly claimed: Figure }
  /** √(R − x²) = k, con R = r² (r può essere irrazionale); k < 0 al livello 3: nessuna soluzione. */
  | { readonly form: "horizontal"; readonly R2: number; readonly k: number }
  /** √(r² − x²) = mx + q, retta per P1 e P2 della circonferenza di raggio r. */
  | { readonly form: "line"; readonly r: number; readonly P1: Pt; readonly P2: Pt };

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

const FIGURES: readonly Figure[] = ["circonferenza", "ellisse", "iperbole", "parabola", "vuoto"];
/** I punti a coordinate intere delle circonferenze di raggio 5, 10, 13 centrate nell'origine. */
const LATTICE: Readonly<Record<number, readonly Pt[]>> = {
  5: latticePoints(5),
  10: latticePoints(10),
  13: latticePoints(13),
  15: latticePoints(15),
  17: latticePoints(17),
  25: latticePoints(25),
};

function latticePoints(r: number): Pt[] {
  const out: Pt[] = [];
  for (let x = -r; x <= r; x++) {
    const y = Math.round(Math.sqrt(r * r - x * x));
    if (y * y + x * x === r * r) {
      out.push([x, y]);
      if (y !== 0) out.push([x, -y]);
    }
  }
  return out;
}

function recognizeModel(rng: Rng_): Model {
  const figure = rng.pick(FIGURES);
  const p = rng.int(1, 9);
  const q = rng.int(1, 9);
  const F = rng.int(1, 9) * rng.pick([1, 2, 4] as const);
  let A = p;
  let B = q;
  let D = 0;
  let G = F;
  switch (figure) {
    case "circonferenza":
      B = A;
      break;
    case "ellisse":
      if (A === B) B = A + 1;
      break;
    case "iperbole":
      if (rng.bool()) A = -A;
      else B = -B;
      break;
    case "parabola":
      // y² = Dx oppure x² = Dy, scritta come Ax² + By² + Dx = 0: uno dei due coefficienti nullo.
      if (rng.bool()) A = 0;
      else B = 0;
      D = rng.intExcept(-6, 6);
      G = 0;
      break;
    case "vuoto":
      // Somma di quadrati uguale a un numero negativo.
      G = -F;
      break;
  }
  // L'affermazione: vera metà delle volte; se falsa, un'altra figura.
  const drawn = rng.bool() ? figure : rng.pick(FIGURES.filter((f) => f !== figure && f !== "vuoto"));
  // Una circonferenza è anche un'ellisse (con i semiassi uguali, V1.M12.L07): l'affermazione non sarebbe falsa.
  const claimed = figure === "circonferenza" && drawn === "ellisse" ? rng.fork("affermazione").pick(["iperbole", "parabola"] as const) : drawn;
  return { form: "recognize", A, B, D, F: G, figure, claimed };
}

function buildLevel(level: number, rng: Rng_): Model {
  if (level === 1) return recognizeModel(rng);
  if (level === 2) {
    const R2 = rng.int(4, 80);
    return { form: "horizontal", R2, k: rng.int(1, Math.ceil(Math.sqrt(R2)) - 1) };
  }
  if (rng.bool(0.3)) {
    const R2 = rng.int(4, 80);
    return { form: "horizontal", R2, k: -rng.int(1, Math.ceil(Math.sqrt(R2)) - 1) };
  }
  const r = rng.pick([5, 10, 13, 15, 17, 25] as const);
  const points = LATTICE[r] as readonly Pt[];
  return { form: "line", r, P1: rng.pick(points), P2: rng.pick(points) };
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = buildLevel(level, rng);
    if (model.form === "line") {
      const [P1, P2] = [model.P1, model.P2];
      if (P1[0] === P2[0]) continue;
      // Almeno un punto sulla metà superiore (y ≥ 0): l'equazione ha almeno una soluzione.
      if (P1[1] < 0 && P2[1] < 0) continue;
    }
    if (model.form === "recognize") return model;
    const { wrong } = setAnswers(model);
    if (wrong.length >= 3) return model;
  }
}

// ───────────────────────────── i conti esatti ─────────────────────────────

const lineOf = (model: Model & { form: "line" }): { m: Rational; q: Rational } => {
  const m = Rational.of(model.P2[1] - model.P1[1], model.P2[0] - model.P1[0]);
  return { m, q: R(model.P1[1]).sub(m.mul(model.P1[0])) };
};

const S = (values: readonly (number | Rational | Surd)[]): SolutionSet => pointSet(values.map((v) => (v instanceof Surd ? v : Surd.from(R(v)))));

function setAnswers(model: Model & { form: "horizontal" | "line" }): { right: SolutionSet; wrong: ExpectedWrong<SolutionSet>[] } {
  const candidates: ({ error: ErrorCode; value: SolutionSet } | null)[] = [];
  if (model.form === "horizontal") {
    const { R2, k } = model;
    const root = Surd.sqrt(R2 - k * k);
    const both = S([root, root.neg()]);
    candidates.push({ error: "ALG.RADICE_DEL_QUADRATO", value: S([root]) });
    candidates.push({ error: "FUNZ.ORDINATA_SOLUZIONE", value: S([k]) });
    if (k < 0) {
      // Una radice quadrata non è mai negativa: le soluzioni del quadrato sono estranee.
      candidates.push({ error: "COND.SOLUZIONI_ESTRANEE", value: both });
      return { right: emptySet, wrong: distinctWrongSets(emptySet, candidates) };
    }
    const r = Surd.sqrt(R2);
    candidates.push({ error: "ALG.RADICE_SOMMA", value: S([r.sub(Surd.from(R(k))), Surd.from(R(k)).sub(r)]) });
    return { right: both, wrong: distinctWrongSets(both, candidates) };
  }
  const { m, q } = lineOf(model);
  const pts = [model.P1, model.P2];
  const upper = pts.filter(([, y]) => y >= 0);
  const right = S(upper.map(([x]) => x));
  candidates.push({ error: "COND.SOLUZIONI_ESTRANEE", value: S(pts.map(([x]) => x)) });
  candidates.push({ error: "FUNZ.ORDINATA_SOLUZIONE", value: S(upper.map(([, y]) => y)) });
  // Senza il doppio prodotto: r² − x² = m²x² + q², cioè x² = (r² − q²)/(1 + m²); poi la condizione mx + q ≥ 0.
  const x2 = R(model.r * model.r).sub(q.mul(q)).div(m.mul(m).add(1));
  if (x2.sign() >= 0) {
    const root = Surd.sqrt(x2);
    const kept = [root, root.neg()].filter((x) => Surd.from(m).mul(x).add(Surd.from(q)).sign() >= 0);
    if (cleanSurds(kept, 40, 12)) candidates.push({ error: "ALG.QUADRATO_BINOMIO", value: kept.length === 0 ? emptySet : S(kept) });
  }
  return { right, wrong: distinctWrongSets(right, candidates).slice(0, 4) };
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const ARTICLE: Record<Figure, string> = {
  circonferenza: "una circonferenza",
  ellisse: "un'ellisse",
  iperbole: "un'iperbole",
  parabola: "una parabola",
  vuoto: "nessun punto",
};

const conicLatex = (m: Model & { form: "recognize" }): string =>
  `${toLatex(linearCombination([[m.A, pow(X, 2)], [m.B, pow(Y, 2)], [m.D, m.A === 0 ? X : Y]]))} = ${m.F}`;

/** √(R2 − x²). */
const radical = (R2: number): Expr => sqrtExpr(sub(num(R2), pow(X, 2)));

function promptOf(model: Model): string {
  if (model.form === "recognize")
    return model.claimed === "vuoto"
      ? `Nessun punto del piano risolve l'equazione $${conicLatex(model)}$: vero o falso?`
      : `L'equazione $${conicLatex(model)}$ rappresenta ${ARTICLE[model.claimed]}: vero o falso?`;
  if (model.form === "horizontal") return `Risolvi l'equazione $${toLatex(radical(model.R2))} = ${model.k}$, aiutandoti con il grafico dei due membri.`;
  const { m, q } = lineOf(model);
  return `Risolvi l'equazione $${toLatex(radical(model.r * model.r))} = ${toLatex(linearCombination([[m, X], [q, null]]))}$, aiutandoti con il grafico dei due membri.`;
}

/** Il motivo per cui l'equazione è quella figura. */
function recognizeSteps(model: Model & { form: "recognize" }): SolutionStep[] {
  const { A, B } = model;
  const reason: Record<Figure, () => string> = {
    circonferenza: () => `I coefficienti di $x^2$ e $y^2$ sono uguali ($${A}$) e il secondo membro, diviso per loro, è positivo: è una circonferenza di centro l'origine e raggio $${sl(Surd.sqrt(Rational.of(model.F, A)))}$.`,
    ellisse: () => `I coefficienti di $x^2$ e $y^2$ ($${A}$ e $${B}$) hanno lo stesso segno e sono diversi, e il secondo membro è positivo: dividendo per $${model.F}$ si ha la forma canonica di un'ellisse.`,
    iperbole: () => `I coefficienti di $x^2$ e $y^2$ ($${A}$ e $${B}$) hanno segni opposti e il secondo membro non è $0$: è un'iperbole.`,
    parabola: () => `Manca il termine in $${A === 0 ? "x" : "y"}^2$: uno solo dei due coefficienti è nullo, ed è una parabola con l'asse ${A === 0 ? "orizzontale" : "verticale"}.`,
    vuoto: () => `I coefficienti di $x^2$ e $y^2$ sono positivi, quindi il primo membro non è mai negativo, mentre il secondo vale $${model.F}$: nessun punto del piano risolve l'equazione.`,
  };
  return [
    step(`**Guarda i coefficienti di $x^2$ e $y^2$.** ${reason[model.figure]()}`),
    step(model.figure === model.claimed ? `**L'affermazione è vera.**` : `**L'affermazione è falsa**: è ${ARTICLE[model.figure]}, non ${ARTICLE[model.claimed]}.`),
  ];
}

function setSteps(model: Model & { form: "horizontal" | "line" }): SolutionStep[] {
  const { right } = setAnswers(model);
  const R2 = model.form === "horizontal" ? model.R2 : model.r * model.r;
  const semicircle = step(`**Il primo membro sul piano.** $y = ${toLatex(radical(R2))}$ è la metà superiore della circonferenza $x^2 + y^2 = ${R2}$ (centro l'origine, raggio $${sl(Surd.sqrt(R2))}$): i suoi punti hanno $y \\ge 0$.`);
  if (model.form === "horizontal") {
    const { k } = model;
    const root = Surd.sqrt(R2 - k * k);
    if (k < 0)
      return [
        semicircle,
        step(`**Il secondo membro.** $y = ${k}$ è una retta orizzontale **sotto** l'asse $x$: non incontra la mezza circonferenza, che sta sopra. Una radice quadrata non è mai negativa.`),
        step(`**Attento al quadrato.** Elevando al quadrato verrebbe $x^2 = ${R2 - k * k}$, cioè $x = \\pm ${sl(root)}$: sono le ascisse dei punti della metà **inferiore**, soluzioni estranee.`),
        step("**Le soluzioni.** Nessuna:", "S = \\varnothing"),
      ];
    return [
      semicircle,
      step(`**Il secondo membro.** $y = ${k}$ è una retta orizzontale con $0 < ${k} < ${sl(Surd.sqrt(R2))}$: taglia la mezza circonferenza in due punti simmetrici. Le soluzioni sono le loro **ascisse**.`),
      step("**I conti.** Si eleva al quadrato (i due membri sono positivi) e si prendono **tutte e due** le radici:", `${R2} - x^2 = ${k * k} \\quad\\Longrightarrow\\quad x^2 = ${R2 - k * k} \\quad\\Longrightarrow\\quad x = \\pm ${sl(root)}`),
      step("**Le soluzioni.**", solutionLatex(right)),
    ];
  }
  const { m, q } = lineOf(model);
  const pts = [model.P1, model.P2];
  const lower = pts.filter(([, y]) => y < 0);
  const lineLatex = toLatex(linearCombination([[m, X], [q, null]]));
  const squared = linearCombination([[m.mul(m).add(1), pow(X, 2)], [m.mul(q).mul(2), X], [q.mul(q).sub(R2), null]]);
  return [
    semicircle,
    step(`**Il secondo membro.** $y = ${lineLatex}$ è una retta: le soluzioni sono le **ascisse** dei punti in cui incontra la mezza circonferenza.`),
    step(`**I conti.** Con la condizione $${lineLatex} \\ge 0$ si eleva al quadrato, con il doppio prodotto:`, `${R2} - x^2 = \\left(${lineLatex}\\right)^2 \\quad\\Longrightarrow\\quad ${toLatex(squared)} = 0`),
    step(
      `**Le radici** sono $x = ${nl(model.P1[0])}$ e $x = ${nl(model.P2[0])}$: i punti $${pointLatex(model.P1)}$ e $${pointLatex(model.P2)}$ della circonferenza intera. ${
        lower.length === 0 ? "Tutti e due hanno $y \\ge 0$: stanno sulla mezza circonferenza." : `Il punto $${pointLatex(lower[0] as Pt)}$ ha $y < 0$ (la retta lì è negativa): sta sulla metà inferiore e va scartato.`
      }`,
    ),
    step("**Le soluzioni.**", solutionLatex(right)),
  ];
}

function hintsOf(model: Model): readonly [string, string] {
  if (model.form === "recognize")
    return ["Guarda i coefficienti di $x^2$ e $y^2$: sono uguali, dello stesso segno, di segno opposto, o uno è nullo?", "Uguali: circonferenza (un'ellisse con i semiassi uguali); stesso segno e diversi: ellisse; segni opposti: iperbole; uno nullo: parabola. Controlla anche il segno del secondo membro."];
  return [
    "$y = \\sqrt{r^2 - x^2}$ è una mezza circonferenza: quale metà? Disegna anche il secondo membro e conta i punti comuni.",
    "Eleva al quadrato (con la condizione che il secondo membro non sia negativo) e tieni le ascisse dei punti sulla metà superiore.",
  ];
}

function draftOf(model: Model): ExerciseDraft {
  if (model.form === "recognize") {
    return { prompt: promptOf(model), answer: { kind: "truefalse", correct: model.figure === model.claimed }, steps: recognizeSteps(model), hints: hintsOf(model) };
  }
  const { right, wrong } = setAnswers(model);
  return { prompt: promptOf(model), answer: { kind: "set", correct: right, wrong, variable: "x" }, steps: setSteps(model), hints: hintsOf(model) };
}

// ───────────────────────────── livello 4 «TOL» ─────────────────────────────

/** Le forme dei luoghi: un asse e una circonferenza, due rette parallele agli assi, due rette inclinate, un'equazione da completare. */
type LocusModel =
  /** x³ + xy² = R₂x (axis "y": il fattore è x) oppure x²y + y³ = R₂y (axis "x"). */
  | { readonly shape: "axisCircle"; readonly axis: "x" | "y"; readonly R2: number }
  /** x(y − b) = a(y − b) (common "y") oppure y(x − a) = b(x − a) (common "x"): le rette x = a e y = b. */
  | { readonly shape: "lines"; readonly a: number; readonly b: number; readonly common: "x" | "y" }
  /** (x − a)² = (y − b)². */
  | { readonly shape: "squares"; readonly a: number; readonly b: number }
  /** x² + y² − 2px − 2qy + p² + q² − r2 = 0, con r2 positivo, nullo o negativo. */
  | { readonly shape: "completed"; readonly p: number; readonly q: number; readonly r2: number };

type TolModel =
  | { readonly kind: "locus"; readonly locus: LocusModel }
  /** x² + y² = m2 + n² e y = x² − (m2 − n): y = n con x² = m2, oppure y = −(n + 1) con x² = m2 − 2n − 1. `skip` cambia una sbagliata. */
  | { readonly kind: "system"; readonly m2: number; readonly n: number; readonly skip: boolean }
  /** √(R2 − x²) = x + k (up), k − x (down) o k (flat): i k per cui le soluzioni sono due, o una sola. */
  | { readonly kind: "semicircle"; readonly R2: number; readonly line: "up" | "down" | "flat"; readonly ask: "two" | "one"; readonly skip: boolean };

type Of<K extends TolModel["kind"]> = Extract<TolModel, { kind: K }>;

function drawLocus(rng: Rng_, shape: LocusModel["shape"]): LocusModel {
  switch (shape) {
    case "axisCircle":
      return { shape, axis: rng.pick(["x", "y"] as const), R2: rng.pick([4, 9, 16, 25, 36, 49, 64, 81, 100, 2, 3, 5, 6, 7, 8, 10, 12]) };
    case "lines":
      return { shape, a: rng.intExcept(-6, 6), b: rng.intExcept(-6, 6), common: rng.pick(["x", "y"] as const) };
    case "squares":
      return { shape, a: rng.intExcept(-5, 5), b: rng.intExcept(-5, 5) };
    case "completed":
      return { shape, p: rng.int(-4, 4), q: rng.int(-4, 4), r2: rng.pick([0, 0, 0, -1, 1]) * rng.int(1, 9) };
  }
}

function drawLevel4(rng: Rng_, kind: TolModel["kind"], shape: LocusModel["shape"]): TolModel {
  switch (kind) {
    case "locus":
      return { kind, locus: drawLocus(rng, shape) };
    case "system": {
      const n = rng.int(1, 7);
      const solutions = rng.pick(["two", "three", "four"] as const);
      return { kind, n, m2: solutions === "three" ? 2 * n + 1 : solutions === "two" ? rng.int(1, 2 * n) : rng.int(2 * n + 2, 2 * n + 17), skip: rng.bool() };
    }
    case "semicircle": {
      const line = rng.pick(["up", "down", "flat"] as const);
      return { kind, R2: rng.pick([1, 4, 9, 16, 25, 36, 49, 64, 2, 8, 18, 32, 50, 3, 5, 6, 7, 10, 12]), line, ask: line === "flat" ? "two" : rng.pick(["two", "one"] as const), skip: rng.bool() };
    }
  }
}

const isSquare = (n: number): boolean => n >= 0 && Number.isInteger(Math.sqrt(n));

function tolIsClean(model: TolModel): boolean {
  switch (model.kind) {
    case "locus": {
      const { locus } = model;
      if (locus.shape === "lines" || locus.shape === "squares") return Math.abs(locus.a) !== Math.abs(locus.b);
      if (locus.shape === "completed") return !(locus.p === 0 && locus.q === 0) && locus.p ** 2 + locus.q ** 2 !== locus.r2;
      return true;
    }
    case "system": {
      const low = lowSquare(model);
      // Almeno una coppia di punti con le coordinate intere, tranne quando le soluzioni sono tre.
      return low === 0 || isSquare(model.m2) || isSquare(low);
    }
    case "semicircle":
      return true;
  }
}

function buildLevel4(rng: Rng_): TolModel {
  const kind = rng.pick(["locus", "locus", "system", "semicircle"] as const);
  const shape = rng.pick(["axisCircle", "lines", "lines", "squares", "squares", "completed", "completed"] as const);
  for (;;) {
    const model = drawLevel4(rng, kind, shape);
    if (tolIsClean(model) && tolAnswer(model).wrong.length >= TOL_WRONG) return model;
  }
}

// — I luoghi: la figura come dati, il testo ricavato dai dati —

interface Locus {
  readonly circles?: readonly { readonly center: Pt; readonly r2: number }[];
  /** Rette ax + by + c = 0. */
  readonly lines?: readonly (readonly [a: number, b: number, c: number])[];
  readonly points?: readonly Pt[];
}

function lineText([a, b, c]: readonly [number, number, number]): string {
  if (b === 0) return c === 0 ? "l'asse $y$" : `la retta $x = ${-c / a}$`;
  if (a === 0) return c === 0 ? "l'asse $x$" : `la retta $y = ${-c / b}$`;
  return `la retta $${explicitLatex(Rational.of(-a, b), Rational.of(-c, b))}$`;
}

function circleText({ center, r2 }: { readonly center: Pt; readonly r2: number }): string {
  const where = center[0] === 0 && center[1] === 0 ? "con centro nell'origine" : `con centro $${pointLatex(center)}$`;
  return `la circonferenza ${where} e raggio $${sl(Surd.sqrt(r2))}$`;
}

function locusText({ circles = [], lines = [], points = [] }: Locus): string {
  if (points.length === 1 && circles.length + lines.length === 0) return `il solo punto $${pointLatex(points[0] as Pt)}$`;
  if (points.length === 2) return `i due punti $${pointLatex(points[0] as Pt)}$ e $${pointLatex(points[1] as Pt)}$`;
  const parts = [...lines.map(lineText), ...circles.map(circleText)];
  if (parts.length === 0) return "nessun punto";
  if (parts.length === 1) return parts[0] as string;
  const [first, second] = parts as [string, string];
  if (first.startsWith("la retta ") && second.startsWith("la retta ")) return `le due rette ${first.slice(9)} e ${second.slice(9)}`;
  return `${first} e ${second}`;
}

const locusOption = (locus: Locus): TolOption => ({ text: locusText(locus), key: locusText(locus) });

/** (x − p)² + (y − q)² = r2: una circonferenza, un punto o niente. */
const roundLocus = (center: Pt, r2: number): Locus => (r2 > 0 ? { circles: [{ center, r2 }] } : r2 === 0 ? { points: [center] } : {});

/** Le due rette di (x − a)² = (y − b)²: y = x + b − a e y = −x + a + b. */
const slanted = (plus: number, minus: number): Locus => ({ lines: [[1, -1, plus], [1, 1, -minus]] });

function rightLocus(locus: LocusModel): Locus {
  switch (locus.shape) {
    case "axisCircle":
      return { lines: [locus.axis === "y" ? [1, 0, 0] : [0, 1, 0]], circles: [{ center: [0, 0], r2: locus.R2 }] };
    case "lines":
      return { lines: [[1, 0, -locus.a], [0, 1, -locus.b]] };
    case "squares":
      return slanted(locus.b - locus.a, locus.a + locus.b);
    case "completed":
      return roundLocus([locus.p, locus.q], locus.r2);
  }
}

function locusSlips(locus: LocusModel): TolSlip[] {
  const slip = (error: ErrorCode, wrong: Locus): TolSlip => ({ ...locusOption(wrong), error });
  /** Due errori insieme: così la figura giusta non è quella che somiglia a tutte le altre. */
  const twice = (error: ErrorCode, also: ErrorCode, wrong: Locus): TolSlip => ({ ...locusOption(wrong), ...both(error, also) });
  switch (locus.shape) {
    case "axisCircle": {
      const { axis, R2 } = locus;
      const circle = { center: [0, 0] as Pt, r2: R2 };
      const right = rightLocus(locus);
      return [
        // Diviso per x (o per y): sparisce l'asse.
        slip("ALG.DIVISIONE_PER_INCOGNITA", { circles: [circle] }),
        // x = 0 letto come asse x.
        slip("LOG.COPPIA_ORDINATA", { ...right, lines: [axis === "y" ? [0, 1, 0] : [1, 0, 0]] }),
        slip("GEO.CENTRO_RAGGIO", { ...right, circles: [{ center: [0, 0], r2: R2 * R2 }] }),
        isSquare(R2) ? slip("LOG.UNIONE_INTERSEZIONE", { points: axis === "y" ? [[0, Math.sqrt(R2)], [0, -Math.sqrt(R2)]] : [[Math.sqrt(R2), 0], [-Math.sqrt(R2), 0]] }) : { text: `i due punti dell'asse $${axis}$ a distanza $${sl(Surd.sqrt(R2))}$ dall'origine`, key: "punti", error: "LOG.UNIONE_INTERSEZIONE" },
        twice("ALG.DIVISIONE_PER_INCOGNITA", "GEO.CENTRO_RAGGIO", { circles: [{ center: [0, 0], r2: R2 * R2 }] }),
        twice("LOG.COPPIA_ORDINATA", "GEO.CENTRO_RAGGIO", { lines: [axis === "y" ? [0, 1, 0] : [1, 0, 0]], circles: [{ center: [0, 0], r2: R2 * R2 }] }),
        { text: `i due punti dell'asse $${axis === "y" ? "x" : "y"}$ a distanza $${sl(Surd.sqrt(R2))}$ dall'origine`, key: "punti dell'altro asse", ...both("LOG.UNIONE_INTERSEZIONE", "LOG.COPPIA_ORDINATA") },
      ];
    }
    case "lines": {
      const { a, b, common } = locus;
      return [
        slip("ALG.DIVISIONE_PER_INCOGNITA", { lines: [common === "y" ? [1, 0, -a] : [0, 1, -b]] }),
        slip("LOG.UNIONE_INTERSEZIONE", { points: [[a, b]] }),
        slip("LOG.COPPIA_ORDINATA", { lines: [[1, 0, -b], [0, 1, -a]] }),
        slip("ALG.SEGNI_FATTORI", { lines: common === "y" ? [[1, 0, -a], [0, 1, b]] : [[1, 0, a], [0, 1, -b]] }),
        twice("ALG.DIVISIONE_PER_INCOGNITA", "LOG.COPPIA_ORDINATA", { lines: [common === "y" ? [0, 1, -a] : [1, 0, -b]] }),
        twice("LOG.UNIONE_INTERSEZIONE", "LOG.COPPIA_ORDINATA", { points: [[b, a]] }),
        twice("LOG.COPPIA_ORDINATA", "ALG.SEGNI_FATTORI", { lines: common === "y" ? [[1, 0, b], [0, 1, -a]] : [[1, 0, -b], [0, 1, a]] }),
        twice("LOG.UNIONE_INTERSEZIONE", "ALG.SEGNI_FATTORI", { points: [common === "y" ? [a, -b] : [-a, b]] }),
      ];
    }
    case "squares": {
      const { a, b } = locus;
      return [
        slip("ALG.RADICE_DEL_QUADRATO", { lines: [[1, -1, b - a]] }),
        slip("LOG.UNIONE_INTERSEZIONE", { points: [[a, b]] }),
        // y − b = −(x − a) letto y − b = −x − a.
        slip("CALC.MENO_PARENTESI", slanted(b - a, b - a)),
        // Il −b portato a destra senza cambiare segno.
        slip("CALC.SEGNO_TRASPORTO", slanted(-a - b, a - b)),
        twice("ALG.RADICE_DEL_QUADRATO", "CALC.SEGNO_TRASPORTO", { lines: [[1, -1, -a - b]] }),
        twice("LOG.UNIONE_INTERSEZIONE", "CALC.SEGNO_TRASPORTO", { points: [[a, -b]] }),
        twice("CALC.MENO_PARENTESI", "CALC.SEGNO_TRASPORTO", slanted(-a - b, -a - b)),
      ];
    }
    case "completed": {
      const { p, q, r2 } = locus;
      const A = p * p + q * q;
      const c = A - r2;
      const center: Pt = [p, q];
      return [
        // Il segno di r² negativo perso; il centro con i segni sbagliati.
        r2 < 0 ? slip("GEO.CENTRO_RAGGIO", roundLocus(center, -r2)) : slip("GEO.CENTRO_RAGGIO", roundLocus([-p, -q], r2)),
        // Il quadrato completato senza compensare: (x − p)² + (y − q)² = −c.
        slip("ALG.QUADRATO_BINOMIO", roundLocus(center, -c)),
        // r² = a²/4 + b²/4 + c; r² = a² + b² − c.
        A + c > 0 ? slip("GEO.CENTRO_RAGGIO", roundLocus(center, A + c)) : null,
        slip("GEO.CENTRO_RAGGIO", roundLocus(center, 4 * A - c)),
        slip("GEO.CENTRO_RAGGIO", roundLocus([2 * p, 2 * q], 4 * A - c)),
        slip("GEO.CENTRO_RAGGIO", roundLocus([-p, -q], r2 < 0 ? -r2 : 4 * A - c)),
        A + c > 0 ? slip("GEO.CENTRO_RAGGIO", roundLocus([-p, -q], A + c)) : null,
        twice("GEO.CENTRO_RAGGIO", "ALG.QUADRATO_BINOMIO", roundLocus([-p, -q], -c)),
      ];
    }
  }
}

// — I sistemi —

/** x² per la seconda ordinata, −(n + 1): se è negativo non ci sono punti. */
const lowSquare = ({ m2, n }: Of<"system">): number => m2 - 2 * n - 1;

/** Le coppie (±√x2; y): due punti, uno se x2 = 0. */
interface Group {
  readonly x2: number;
  readonly y: number;
  /** Solo la radice positiva. */
  readonly single?: boolean;
}
const groupSize = ({ x2, single }: Group): number => (x2 === 0 || single ? 1 : 2);

function groupLatex({ x2, y, single }: Group, swapped = false): string {
  const x = x2 === 0 ? "0" : `${single ? "" : "\\pm "}${sl(Surd.sqrt(x2))}`;
  return swapped ? `(${y};\\ ${x})` : `(${x};\\ ${y})`;
}

const COUNT_WORDS = ["nessuna", "una", "due", "tre", "quattro"];
function groupsOption(groups: readonly Group[], swapped = false): TolOption {
  const count = groups.reduce((sum, g) => sum + groupSize(g), 0);
  const list = groups.map((g) => `$${groupLatex(g, swapped)}$`).join(" e ");
  return { text: `${COUNT_WORDS[count]}${list ? `: ${list}` : ""}`, key: `${count}${list}` };
}

function systemGroups(model: Of<"system">): Group[] {
  const low = lowSquare(model);
  return [{ x2: model.m2, y: model.n }, ...(low >= 0 ? [{ x2: low, y: -model.n - 1 }] : [])];
}

function systemSlips(model: Of<"system">): TolSlip[] {
  const { m2, n, skip } = model;
  const low = lowSquare(model);
  const groups = systemGroups(model);
  const slip = (error: ErrorCode, option: TolOption): TolSlip => ({ ...option, error });
  // Le ordinate con i segni scambiati: y = −n dà x² = m2 − 2n, y = n + 1 dà x² = m2 + 1.
  const flipped: Group[] = [...(m2 - 2 * n >= 0 ? [{ x2: m2 - 2 * n, y: -n }] : []), { x2: m2 + 1, y: n + 1 }];
  const swapped = slip("LOG.COPPIA_ORDINATA", groupsOption(groups, true));
  return [
    slip("ALG.RADICE_DEL_QUADRATO", groupsOption(groups.map((g) => ({ ...g, single: true })))),
    // Le due soluzioni dell'equazione in y contate come soluzioni del sistema.
    slip("FUNZ.ORDINATA_SOLUZIONE", { text: `due: $y = ${n}$ e $y = ${-n - 1}$`, key: "ordinate" }),
    // x² negativo: il segno perso, oppure x presa uguale a 0.
    low < 0 ? slip("COND.SOLUZIONI_ESTRANEE", groupsOption([...groups, { x2: skip ? -low : 0, y: -n - 1 }])) : null,
    skip ? swapped : slip("ALG.FORMULA_RISOLUTIVA", groupsOption(flipped)),
    swapped,
    slip("ALG.FORMULA_RISOLUTIVA", groupsOption(flipped)),
    // Due errori insieme.
    { ...groupsOption(flipped.map((g) => ({ ...g, single: true }))), ...both("ALG.RADICE_DEL_QUADRATO", "ALG.FORMULA_RISOLUTIVA") },
    { ...groupsOption(groups.map((g) => ({ ...g, single: true })), true), ...both("ALG.RADICE_DEL_QUADRATO", "LOG.COPPIA_ORDINATA") },
    { text: `due: $y = ${-n}$ e $y = ${n + 1}$`, key: "ordinate opposte", ...both("FUNZ.ORDINATA_SOLUZIONE", "ALG.FORMULA_RISOLUTIVA") },
    { ...groupsOption(flipped, true), ...both("LOG.COPPIA_ORDINATA", "ALG.FORMULA_RISOLUTIVA") },
  ];
}

// — La mezza circonferenza e la retta con il parametro —

/** I valori critici di k: r = √R2 (la retta passa per un estremo) e r√2 (la retta è tangente). */
const critical = (R2: number): { r: Expr; minusR: Expr; t: Expr; minusT: Expr } => {
  const [r, t] = [Surd.sqrt(R2), Surd.sqrt(2 * R2)];
  return { r: surdExpr(r), minusR: surdExpr(r.neg()), t: surdExpr(t), minusT: surdExpr(t.neg()) };
};

function semicircleSet({ R2, line, ask }: Of<"semicircle">): RealSet {
  const { r, minusR, t } = critical(R2);
  if (line === "flat") return realSet(interval(0, r, true, false));
  return ask === "two" ? realSet(interval(r, t, true, false)) : realSet(interval(minusR, r, true, false), points(t));
}

function semicircleWrongs(model: Of<"semicircle">): ExpectedWrong<SolutionSet>[] {
  const { R2, line, ask, skip } = model;
  const { r, minusR, t, minusT } = critical(R2);
  const right = semicircleSet(model);
  if (line === "flat")
    return distinctWrongSets(right, [
      { error: "COND.SOLUZIONI_ESTRANEE", value: open(minusR, r) },
      { error: "DISEQ.ESTREMI", value: open(0, r) },
      { error: "DISEQ.ESTREMI", value: realSet(interval(0, r, true, true)) },
      { error: "GEO.CENTRO_RAGGIO", value: realSet(interval(0, R2, true, false)) },
    ]);
  const oneSolution = realSet(interval(minusR, r, true, false), points(t));
  if (ask === "two")
    return distinctWrongSets(right, [
      // Δ > 0 sulla circonferenza intera.
      { error: "COND.SOLUZIONI_ESTRANEE", value: open(minusT, t) },
      { error: "DISEQ.ESTREMI", value: open(r, t) },
      { error: "LOG.ALTRA_DOMANDA", value: skip ? oneSolution : realSet(interval(minusR, r, true, false)) },
      { error: "DISEQ.ESTREMI", value: realSet(interval(r, t, true, true)) },
    ]);
  return distinctWrongSets(right, [
    // Δ = 0 sulla circonferenza intera.
    { error: "COND.SOLUZIONI_ESTRANEE", value: points(minusT, t) },
    { error: "DISEQ.ESTREMI", value: realSet(interval(minusR, r, true, true), points(t)) },
    { error: "LOG.ALTRA_DOMANDA", value: realSet(interval(r, t, true, false)) },
    { error: "DISEQ.ESTREMI", value: realSet(interval(minusR, r, false, false), points(t)) },
  ]);
}

type TolAnswer = Extract<AnswerSpec, { kind: "choice" | "set" }>;

function tolAnswer(model: TolModel): TolAnswer {
  if (model.kind === "semicircle") return { kind: "set", variable: "k", correct: semicircleSet(model), wrong: semicircleWrongs(model) };
  const correct = model.kind === "locus" ? locusOption(rightLocus(model.locus)) : groupsOption(systemGroups(model));
  return { kind: "choice", correct: correct.text, wrong: tolWrongs(correct, model.kind === "locus" ? locusSlips(model.locus) : systemSlips(model)) };
}

// — Testo —

/** x − a, con il segno giusto: x + 3, y − 2. */
const shift = (letter: string, v: number): string => (v === 0 ? letter : `${letter} ${v < 0 ? "+" : "-"} ${Math.abs(v)}`);
/** Un coefficiente davanti a una lettera o a una parentesi: 3x, −x. */
const front = (n: number, body: string): string => `${n === 1 ? "" : n === -1 ? "-" : n}${body}`;

function locusLatex(locus: LocusModel): string {
  switch (locus.shape) {
    case "axisCircle":
      return locus.axis === "y" ? `x^3 + xy^2 = ${locus.R2}x` : `x^2y + y^3 = ${locus.R2}y`;
    case "lines": {
      const { a, b, common } = locus;
      const factor = common === "y" ? `\\left(${shift("y", b)}\\right)` : `\\left(${shift("x", a)}\\right)`;
      return common === "y" ? `x${factor} = ${front(a, factor)}` : `y${factor} = ${front(b, factor)}`;
    }
    case "squares":
      return `\\left(${shift("x", locus.a)}\\right)^2 = \\left(${shift("y", locus.b)}\\right)^2`;
    case "completed": {
      const { p, q, r2 } = locus;
      return `${toLatex(linearCombination([[1, pow(X, 2)], [1, pow(Y, 2)], [-2 * p, X], [-2 * q, Y], [p * p + q * q - r2, null]]))} = 0`;
    }
  }
}

const parabola = ({ m2, n }: Of<"system">): string => `y = ${toLatex(linearCombination([[1, pow(X, 2)], [n - m2, null]]))}`;
const secondMember = ({ line }: Of<"semicircle">): string => (line === "up" ? "x + k" : line === "down" ? "k - x" : "k");

function tolPrompt(model: TolModel): string {
  switch (model.kind) {
    case "locus":
      return `I punti $(x;\\ y)$ del piano che verificano l'equazione $${locusLatex(model.locus)}$ formano:`;
    case "system":
      return `Quante soluzioni $(x;\\ y)$ ha il sistema $\\begin{cases} x^2 + y^2 = ${model.m2 + model.n ** 2} \\\\ ${parabola(model)} \\end{cases}$?`;
    case "semicircle":
      return `Per quali valori di $k$ l'equazione $${toLatex(radical(model.R2))} = ${secondMember(model)}$ ha ${model.ask === "two" ? "due soluzioni distinte" : "una sola soluzione"}?`;
  }
}

// — Passaggi —

function locusSteps(locus: LocusModel): SolutionStep[] {
  const answer = locusText(rightLocus(locus));
  const both = (first: string, second: string): SolutionStep => step("**Prodotto nullo.** Un prodotto è zero se lo è **almeno uno** dei fattori: si prendono i punti di tutte e due le figure, non solo quelli in comune.", `${first} = 0 \\quad\\text{oppure}\\quad ${second} = 0`);
  switch (locus.shape) {
    case "axisCircle": {
      const { axis, R2 } = locus;
      const letter = axis === "y" ? "x" : "y";
      const second = `x^2 + y^2 - ${R2}`;
      return [
        step(`**Non dividere per $${letter}$**: può essere zero, e quei punti andrebbero persi. Si porta tutto a sinistra e si raccoglie:`, `${letter}\\left(${second}\\right) = 0`),
        both(letter, second),
        step(`**Le due figure.** $${letter} = 0$ è l'asse $${axis}$ (i punti con ${axis === "y" ? "ascissa" : "ordinata"} nulla); $x^2 + y^2 = ${R2}$ è la circonferenza con centro nell'origine e raggio $${sl(Surd.sqrt(R2))}$.`),
        step(`**La risposta:** ${answer}.`),
      ];
    }
    case "lines": {
      const { a, b, common } = locus;
      const [kept, other] = common === "y" ? [shift("y", b), shift("x", a)] : [shift("x", a), shift("y", b)];
      return [
        step(`**Non dividere per $${kept}$**: può essere zero, e quei punti andrebbero persi. Si porta tutto a sinistra e si raccoglie:`, `\\left(${kept}\\right)\\left(${other}\\right) = 0`),
        both(kept, other),
        step(`**La risposta:** ${answer}. Il punto $${pointLatex([a, b])}$ è solo il loro incontro.`),
      ];
    }
    case "squares": {
      const { a, b } = locus;
      const [u, v] = [shift("x", a), shift("y", b)];
      return [
        step("**Due casi.** Due quadrati sono uguali quando le basi sono uguali **oppure** opposte:", `${v} = ${u} \\qquad ${v} = -\\left(${u}\\right)`),
        step("**Le due rette.** Nella seconda il meno cambia tutti i segni della parentesi:", `${explicitLatex(1, b - a)} \\qquad ${explicitLatex(-1, a + b)}`),
        step(`**Controllo.** Le due rette si incontrano in $${pointLatex([a, b])}$, dove i due quadrati valgono zero: ma non è l'unico punto, vanno bene tutti quelli delle due rette.`),
      ];
    }
    case "completed": {
      const { p, q, r2 } = locus;
      const square = (letter: string, v: number): string => (v === 0 ? `${letter}^2` : `\\left(${shift(letter, v)}\\right)^2`);
      const added = [p, q].filter((v) => v !== 0).map((v) => v * v);
      const last =
        r2 > 0
          ? step(`**La figura.** Il secondo membro è positivo: è una circonferenza, con centro $${pointLatex([p, q])}$ e raggio $${sl(Surd.sqrt(r2))}$.`)
          : r2 === 0
            ? step(`**La figura.** Una somma di quadrati è zero solo se sono zero tutti e due: resta **il solo punto** $${pointLatex([p, q])}$. Non è una circonferenza.`)
            : step("**La figura.** Una somma di quadrati non è mai negativa: **nessun punto** del piano verifica l'equazione.");
      return [
        step(`**Attento.** $x^2$ e $y^2$ hanno lo stesso coefficiente, ma non basta per dire che è una circonferenza: si completano i quadrati, aggiungendo $${added.join(" + ")}$ a tutti e due i membri.`),
        step("**I quadrati.**", `${square("x", p)} + ${square("y", q)} = ${r2}`),
        last,
      ];
    }
  }
}

function systemSteps(model: Of<"system">): SolutionStep[] {
  const { m2, n } = model;
  const c = m2 - n;
  const low = lowSquare(model);
  const line = (x2: number, y: number): string => `y = ${y}: \\quad x^2 = ${x2}${x2 < 0 ? " \\quad\\text{(impossibile)}" : x2 === 0 ? " \\quad\\Longrightarrow\\quad x = 0" : ` \\quad\\Longrightarrow\\quad x = \\pm ${sl(Surd.sqrt(x2))}`}`;
  const fromParabola = c === 0 ? "x^2 = y" : `x^2 = y ${c < 0 ? "-" : "+"} ${Math.abs(c)}`;
  return [
    step("**Una sola incognita.** Dalla seconda equazione si ricava $x^2$, non $x$, e si sostituisce nella prima:", `${fromParabola} \\quad\\Longrightarrow\\quad y^2 + y ${c - m2 - n * n < 0 ? "-" : "+"} ${Math.abs(c - m2 - n * n)} = 0`),
    step(`**Le ordinate.** Le soluzioni sono $y = ${n}$ e $y = ${-n - 1}$. Non sono ancora le soluzioni del sistema: per ognuna si cercano le $x$.`),
    step("**Le ascisse.**", `${line(m2, n)}`),
    step(low === 0 ? "**Attento:** qui la $x$ è una sola." : low < 0 ? "**Attento:** un quadrato non è mai negativo." : "**E anche:**", line(low, -n - 1)),
    step(`**La risposta.** ${groupsOption(systemGroups(model)).text.replace(/^./, (ch) => ch.toUpperCase())}. Sul piano sono i punti comuni alla circonferenza e alla parabola.`),
  ];
}

function semicircleSteps(model: Of<"semicircle">): SolutionStep[] {
  const { R2, line, ask } = model;
  const { r, minusR, t } = critical(R2);
  const [R_, T_] = [toLatex(r), toLatex(t)];
  const first = step(`**Il primo membro sul piano.** $y = ${toLatex(radical(R2))}$ è la metà **superiore** della circonferenza con centro nell'origine e raggio $${R_}$: va da $(-${R_};\\ 0)$ a $(${R_};\\ 0)$, estremi compresi.`);
  const answer = setToInequalityLatex(semicircleSet(model), { variable: "k" });
  if (line === "flat")
    return [
      first,
      step("**Il secondo membro.** $y = k$ è una retta orizzontale: il numero di soluzioni è il numero di punti in comune."),
      step(`**I casi.** Per $k < 0$ la retta sta sotto: nessun punto (elevando al quadrato si troverebbero soluzioni estranee). Per $k = 0$ i punti sono i due estremi. Fino a $k = ${R_}$ escluso sono due; per $k = ${R_}$ uno solo, in cima.`),
      step("**La risposta.**", answer),
    ];
  const [near, far] = line === "up" ? [`(-${R_};\\ 0)`, `(${R_};\\ 0)`] : [`(${R_};\\ 0)`, `(-${R_};\\ 0)`];
  return [
    first,
    step(`**Il secondo membro.** $y = ${secondMember(model)}$ è una retta inclinata di $45^\\circ$ che incontra l'asse $y$ in $k$: al crescere di $k$ sale. Contano tre posizioni.`),
    step(`**Le tre posizioni.** Passa per $${far}$ con $k = ${toLatex(minusR)}$; passa per $${near}$ con $k = ${R_}$; è tangente quando la sua distanza dall'origine è uguale al raggio:`, `\\frac{|k|}{\\sqrt2} = ${R_} \\quad\\Longrightarrow\\quad k = ${T_}`),
    step(`**Quanti punti comuni.** Da $k = ${toLatex(minusR)}$ (compreso) a $k = ${R_}$ (escluso) uno; da $k = ${R_}$ (compreso, c'è anche l'estremo) a $k = ${T_}$ (escluso) due; per $k = ${T_}$ di nuovo uno. La tangente con $k = -${T_}$ tocca la metà inferiore: non conta.`),
    step(ask === "one" ? "**La risposta**, con il caso della tangente a parte:" : "**La risposta.**", answer),
  ];
}

const tolSteps = (model: TolModel): SolutionStep[] => (model.kind === "locus" ? locusSteps(model.locus) : model.kind === "system" ? systemSteps(model) : semicircleSteps(model));

function tolHints(model: TolModel): readonly [string, string] {
  if (model.kind === "system") return ["Conviene ricavare $x^2$ dalla seconda equazione e sostituirlo nella prima.", "Resta un'equazione di secondo grado in $y$. Per ogni $y$ trovata, quante sono le $x$? Due, una o nessuna."];
  if (model.kind === "semicircle") return ["Disegna il primo membro: è una mezza circonferenza. Quale metà?", model.line === "flat" ? "Il secondo membro è una retta orizzontale all'altezza $k$: conta i punti comuni al variare di $k$, e guarda a parte gli estremi." : "Il secondo membro è una retta che si sposta al variare di $k$: segna quando passa per gli estremi della mezza circonferenza e quando è tangente."];
  switch (model.locus.shape) {
    case "axisCircle":
    case "lines":
      return ["C'è un fattore comune ai due membri: si può dividere?", "Porta tutto da una parte e raccogli: un prodotto è zero quando almeno un fattore è zero."];
    case "squares":
      return ["Due numeri con lo stesso quadrato sono per forza uguali?", "Le basi sono uguali oppure opposte: sono due equazioni di primo grado, cioè due rette."];
    case "completed":
      return ["Sembra una circonferenza, ma non tutte le equazioni di questo tipo lo sono: che cosa bisogna controllare?", "Completa i quadrati e guarda il segno del secondo membro."];
  }
}

const tolDraft = (model: TolModel): ExerciseDraft => ({ prompt: tolPrompt(model), answer: tolAnswer(model), steps: tolSteps(model), hints: tolHints(model) });

// — Verifica del livello 4 —

/** Primo membro meno secondo, in virgola mobile, com'è scritta nel testo. */
function locusValue(locus: LocusModel, x: number, y: number): number {
  switch (locus.shape) {
    case "axisCircle":
      return locus.axis === "y" ? x ** 3 + x * y ** 2 - locus.R2 * x : x ** 2 * y + y ** 3 - locus.R2 * y;
    case "lines":
      return locus.common === "y" ? x * (y - locus.b) - locus.a * (y - locus.b) : y * (x - locus.a) - locus.b * (x - locus.a);
    case "squares":
      return (x - locus.a) ** 2 - (y - locus.b) ** 2;
    case "completed":
      return x * x + y * y - 2 * locus.p * x - 2 * locus.q * y + locus.p ** 2 + locus.q ** 2 - locus.r2;
  }
}

/** Il luogo della risposta e l'equazione hanno gli stessi punti: su una griglia di mezzi, e su tanti punti presi sulle figure. */
function sameLocus(locus: LocusModel, { circles = [], lines = [], points: isolated = [] }: Locus): boolean {
  const zero = (v: number): boolean => Math.abs(v) < 1e-8;
  const described = (x: number, y: number): boolean =>
    circles.some(({ center, r2 }) => zero((x - center[0]) ** 2 + (y - center[1]) ** 2 - r2)) || lines.some(([a, b, c]) => zero(a * x + b * y + c)) || isolated.some(([p, q]) => zero(x - p) && zero(y - q));
  for (let i = -30; i <= 30; i++) for (let j = -30; j <= 30; j++) if (zero(locusValue(locus, i / 2, j / 2)) !== described(i / 2, j / 2)) return false;
  const on = (x: number, y: number): boolean => Math.abs(locusValue(locus, x, y)) < 1e-6;
  const turns = Array.from({ length: 24 }, (_, i) => 0.1 + (i * Math.PI) / 12);
  return (
    circles.every(({ center, r2 }) => turns.every((t) => on(center[0] + Math.sqrt(r2) * Math.cos(t), center[1] + Math.sqrt(r2) * Math.sin(t)))) &&
    lines.every(([a, b, c]) => turns.every((t) => on((-c * a) / (a * a + b * b) + b * (t - 3), (-c * b) / (a * a + b * b) - a * (t - 3)))) &&
    isolated.every(([p, q]) => on(p, q))
  );
}

/** Le ascisse delle soluzioni di √(R2 − x²) = ±x + k (o = k): intersezioni con la circonferenza intera, tenute se y ≥ 0. */
function semicircleSolutions({ R2, line }: Of<"semicircle">, k: number): number {
  const slope = line === "up" ? 1 : line === "down" ? -1 : 0;
  // (1 + s²)x² + 2skx + k² − R2 = 0.
  const [A, half, C] = [1 + slope * slope, slope * k, k * k - R2];
  const delta = half * half - A * C;
  if (delta < -1e-9) return 0;
  const root = Math.sqrt(Math.max(0, delta));
  const xs = root < 1e-6 ? [-half / A] : [(-half - root) / A, (-half + root) / A];
  return xs.filter((x) => slope * x + k >= -1e-9).length;
}

function verifyTol(exercise: Exercise, model: TolModel): boolean {
  const { answer } = exercise;
  switch (model.kind) {
    case "locus":
      return answer.kind === "choice" && answer.correct === locusText(rightLocus(model.locus)) && sameLocus(model.locus, rightLocus(model.locus));
    case "system": {
      // Per l'altra strada: si elimina y, e resta u² + (1 − 2c)u + c² − R² = 0 con u = x².
      const { m2, n } = model;
      const [c, R2] = [m2 - n, m2 + n * n];
      const root = Math.sqrt((1 - 2 * c) ** 2 - 4 * (c * c - R2));
      const us = [(2 * c - 1 + root) / 2, (2 * c - 1 - root) / 2].filter((u) => u >= 0);
      const groups = us.map((u) => ({ x2: Math.round(u), y: Math.round(u) - c }));
      return answer.kind === "choice" && us.every((u) => Number.isInteger(u)) && answer.correct === groupsOption(groups).text;
    }
    case "semicircle": {
      if (answer.kind !== "set" || answer.correct.kind !== "realset") return false;
      const set = answer.correct;
      const wanted = model.ask === "two" ? 2 : 1;
      const [r, t] = [Surd.sqrt(model.R2), Surd.sqrt(2 * model.R2)];
      const tests = [r, r.neg(), t, t.neg(), Surd.ZERO].flatMap((v) => [v, v.add(Rational.of(1, 50)), v.sub(Rational.of(1, 50))]);
      const grid = Array.from({ length: 81 }, (_, i) => Surd.from(Rational.of(i - 40, 3)));
      return [...tests, ...grid].every((k) => inSet(set, k) === (semicircleSolutions(model, k.toNumber()) === wanted));
    }
  }
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

/** La figura riconosciuta contando i punti di una griglia vicini alla curva, e guardando se è limitata. */
function figureFromGrid(model: Model & { form: "recognize" }): Figure {
  const { A, B, D, F } = model;
  const g = (x: number, y: number): number => A * x * x + B * y * y + D * (A === 0 ? x : y) - F;
  // Un solo coefficiente di secondo grado nullo, e il termine di primo grado nell'altra lettera: parabola.
  if (A === 0 || B === 0) return D !== 0 ? "parabola" : "vuoto";
  // Cerca cambi di segno lungo righe orizzontali, in un quadrato piccolo e in uno grande.
  const crossings = (size: number): number => {
    let count = 0;
    for (let i = -20; i <= 20; i++) {
      const y = (i * size) / 20;
      for (let j = -200; j < 200; j++) {
        const [x0, x1] = [(j * size) / 200, ((j + 1) * size) / 200];
        if (Math.sign(g(x0, y)) !== Math.sign(g(x1, y))) count++;
      }
    }
    return count;
  };
  const near = crossings(10);
  if (near === 0) return "vuoto";
  // Limitata (circonferenza o ellisse) se in un quadrato enorme non si trovano punti lontani.
  const far = Math.sign(g(1e4, 0)) === Math.sign(g(0, 1e4)) && Math.sign(g(1e4, 1e4)) === Math.sign(g(1e4, 0));
  if (!far) return "iperbole";
  return A === B ? "circonferenza" : "ellisse";
}

function verify(exercise: Exercise): boolean {
  if (exercise.level === 4) return verifyTol(exercise, buildLevel4(Rng.forExercise(exercise.generator, 4, exercise.seed)));
  const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
  const { answer } = exercise;
  if (model.form === "recognize") return answer.kind === "truefalse" && answer.correct === (figureFromGrid(model) === model.claimed);
  if (answer.kind !== "set" || answer.correct.kind !== "realset") return false;
  const R2 = model.form === "horizontal" ? model.R2 : model.r * model.r;
  const left = radical(R2);
  const right = model.form === "horizontal" ? num(model.k) : linearCombination([[lineOf(model).m, X], [lineOf(model).q, null]]);
  const diff = sub(left, right);
  // Ogni soluzione annulla la differenza (valori esatti)...
  const solutions = answer.correct.pieces.map((piece) => (typeof piece.lower === "string" ? null : piece.lower));
  if (solutions.some((s) => s === null)) return false;
  const exactOk = solutions.every((s) => {
    const v = surdAt(diff, "x", surdFromExpr(s as Expr));
    return v !== null && v.isZero();
  });
  // ...e su una griglia fitta di [−r; r] la differenza cambia segno (o si annulla) solo vicino alle soluzioni.
  const values = solutions.map((s) => surdFromExpr(s as Expr).toNumber());
  const f = (x: number): number => Math.sqrt(Math.max(0, R2 - x * x)) - (model.form === "horizontal" ? model.k : lineOf(model).m.toNumber() * x + lineOf(model).q.toNumber());
  let extra = false;
  const n = 4000;
  const rr = Math.sqrt(R2);
  for (let i = 0; i < n; i++) {
    const [x0, x1] = [-rr + (2 * rr * i) / n, -rr + (2 * rr * (i + 1)) / n];
    if (Math.sign(f(x0)) !== Math.sign(f(x1)) && !values.some((v) => v >= x0 - 1e-6 && v <= x1 + 1e-6)) extra = true;
  }
  return exactOk && !extra;
}

/** Il valore esatto di un'espressione costante con radicali quadrati. */
function surdFromExpr(e: Expr): Surd {
  const v = surdAt(e, "x", Surd.ZERO);
  if (v === null) throw new Error("A10: soluzione non esatta");
  return v;
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M12.A10",
  lesson: "V1.M12.L09",
  title: "Coniche, equazioni e sistemi",
  levels: [1, 2, 3, 4],
  errors: ["ALG.RADICE_DEL_QUADRATO", "ALG.RADICE_SOMMA", "FUNZ.ORDINATA_SOLUZIONE", "COND.SOLUZIONI_ESTRANEE", "ALG.QUADRATO_BINOMIO", "ALG.DIVISIONE_PER_INCOGNITA", "LOG.UNIONE_INTERSEZIONE", "LOG.COPPIA_ORDINATA", "GEO.CENTRO_RAGGIO", "ALG.SEGNI_FATTORI", "CALC.MENO_PARENTESI", "CALC.SEGNO_TRASPORTO", "ALG.FORMULA_RISOLUTIVA", "DISEQ.ESTREMI", "LOG.ALTRA_DOMANDA"],
  limits: { maxInteger: 200, maxDenominator: 12 },
  generate: ({ level, rng }) => (level === 4 ? tolDraft(buildLevel4(rng)) : draftOf(buildModel(level, rng))),
  verify,
});

