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
//
// Errori tipici, rifatti sui numeri:
//   ALG.RADICE_DEL_QUADRATO   da x² = r² − k² solo x = √(r² − k²);
//   ALG.RADICE_SOMMA          √(r² − k²) = r − k;
//   FUNZ.ORDINATA_SOLUZIONE   le ordinate dei punti comuni date come soluzioni;
//   COND.SOLUZIONI_ESTRANEE   dopo il quadrato si tengono anche le ascisse dei punti della metà inferiore;
//   ALG.QUADRATO_BINOMIO      (mx + q)² = m²x² + q², poi le soluzioni che rispettano mx + q ≥ 0.
// Le affermazioni sul riconoscimento non hanno un errore del catalogo (NON_CLASSIFICATO).
//
// Verifica: per le equazioni, ogni soluzione si sostituisce (valori esatti con surdAt) e si controlla che
// non ce ne siano altre su una griglia fitta; per il riconoscimento, si cercano numericamente i punti della
// curva su una griglia (nessuno, limitata o no, simmetrica) e si confronta con la figura.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { num, pow, sqrt as sqrtExpr, sub, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import type { SolutionSet } from "../../../motore/sets";
import { linearCombination, nl, pointLatex, R, sl, X, Y } from "../../comuni/analytic";
import { cleanSurds, emptySet, pointSet, solutionLatex, step, surdAt } from "../../comuni/equations";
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
  const claimed = rng.bool() ? figure : rng.pick(FIGURES.filter((f) => f !== figure && f !== "vuoto"));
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
    return ["Guarda i coefficienti di $x^2$ e $y^2$: sono uguali, dello stesso segno, di segno opposto, o uno è nullo?", "Uguali: circonferenza; stesso segno e diversi: ellisse; segni opposti: iperbole; uno nullo: parabola. Controlla anche il segno del secondo membro."];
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
  levels: [1, 2, 3],
  errors: ["ALG.RADICE_DEL_QUADRATO", "ALG.RADICE_SOMMA", "FUNZ.ORDINATA_SOLUZIONE", "COND.SOLUZIONI_ESTRANEE", "ALG.QUADRATO_BINOMIO"],
  limits: { maxInteger: 200, maxDenominator: 12 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify,
});

