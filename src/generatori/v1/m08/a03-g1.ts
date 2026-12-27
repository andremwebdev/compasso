// V1.M08.A03.g1 — Insieme immagine, funzioni iniettive, suriettive, biiettive: un'affermazione su
// f: A → B, vera o falsa (risposta: vero o falso, come V1.M01.A01.g1).
//
// Costruzione all'indietro: si sceglie prima se l'affermazione è vera o falsa, poi la funzione, il
// dominio e il codominio che la rendono tale. Le funzioni sono quelle della lezione V1.M08.L03:
// mx + q, x³ + c, ±(x − h)² + c, |x − h| + c; il dominio è ℝ, una semiretta che parte dal vertice o
// un intervallo chiuso; il codominio è ℝ o una semiretta.
//
// Livello 1: dominio e codominio ℝ; «f è iniettiva», «f è suriettiva», Im f di x² + c.
// Livello 2: dominio o codominio ristretti (semiretta dal vertice), funzione lineare su un intervallo;
//            «f è biiettiva»; Im f della lineare su un intervallo.
// Livello 3: vertice spostato, rami decrescenti ((−∞; h]), −(x − h)² + c, valore assoluto; Im f con
//            l'estremo sbagliato.
//
// Errori tipici (il codice va sulle affermazioni a cui risponde il contrario chi fa quell'errore):
//   FUNZ.DOMINIO_CODOMINIO  iniettività giudicata sulla formula senza guardare il dominio ristretto,
//                           suriettività giudicata senza guardare il codominio (o un dominio limitato);
//   DISEQ.ESTREMI           Im f scritto con l'estremo (il valore del vertice o di un estremo del
//                           dominio) escluso, anche se è raggiunto.
// Le altre affermazioni false (per esempio «x² è iniettiva su ℝ») danno NON_CLASSIFICATO.
//
// Verifica: proprietà ricalcolate dalla formula del testo su una griglia fitta del dominio (coppie con
// la stessa immagine; valori minimi e massimi raggiunti; valori lontani per i lati illimitati).

import type { ErrorCode } from "../../../errori";
import { defineGenerator, type Exercise, type ExerciseDraft, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { abs, add, mul, neg, num, pow, sub, sym, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { allReals, atLeast, atMost, closed, greaterThan, lessThan, open as openInterval, setsEqual, setToLatex, type RealSet } from "../../../motore/sets";
import { surdAt } from "../../comuni/equations";

const CODE = "V1.M08.A03.g1";
type Rng_ = GeneratorContext["rng"];
const x = sym("x");
const SETS = "FUNZ.DOMINIO_CODOMINIO";

/** La legge di f. */
type Law =
  | { readonly kind: "linear"; readonly m: number; readonly q: number }
  | { readonly kind: "cube"; readonly c: number }
  /** s·(x − h)² + c. */
  | { readonly kind: "square"; readonly s: 1 | -1; readonly h: number; readonly c: number }
  /** s·|x − h| + c. */
  | { readonly kind: "abs"; readonly s: 1 | -1; readonly h: number; readonly c: number };

/** Un insieme di numeri reali: ℝ, una semiretta chiusa, un intervallo chiuso. */
type Range =
  | { readonly kind: "all" }
  | { readonly kind: "from"; readonly at: number }
  | { readonly kind: "upTo"; readonly at: number }
  | { readonly kind: "between"; readonly a: number; readonly b: number };

type Statement =
  | { readonly kind: "injective" }
  | { readonly kind: "surjective" }
  | { readonly kind: "bijective" }
  /** Im f = S, con S giusto o sbagliato (`slip` dice quale errore lo ha prodotto). */
  | { readonly kind: "image"; readonly shown: Range; readonly open: boolean };

interface Model {
  readonly law: Law;
  readonly domain: Range;
  readonly codomain: Range;
  readonly statement: Statement;
  readonly truth: boolean;
}

// ───────────────────────────── teoria: immagine e proprietà ─────────────────────────────

const ALL: Range = { kind: "all" };

/** Il vertice (o il punto di svolta) di una legge che ne ha uno. */
const turning = (law: Law): number | null => (law.kind === "square" || law.kind === "abs" ? law.h : null);

/** Il valore di f nel numero dato (interi, conti esatti). */
function valueAt(law: Law, at: number): number {
  switch (law.kind) {
    case "linear":
      return law.m * at + law.q;
    case "cube":
      return at ** 3 + law.c;
    case "square":
      return law.s * (at - law.h) ** 2 + law.c;
    case "abs":
      return law.s * Math.abs(at - law.h) + law.c;
  }
}

/** L'insieme immagine dalla teoria della lezione. */
function imageOf(law: Law, domain: Range): Range {
  switch (law.kind) {
    case "linear":
    case "cube": {
      if (domain.kind !== "between") return ALL;
      const [u, v] = [valueAt(law, domain.a), valueAt(law, domain.b)];
      return { kind: "between", a: Math.min(u, v), b: Math.max(u, v) };
    }
    case "square":
    case "abs":
      return law.s > 0 ? { kind: "from", at: law.c } : { kind: "upTo", at: law.c };
  }
}

/** Iniettiva: le leggi monotone sempre; quelle con il vertice solo su una semiretta che parte dal vertice. */
function injective(law: Law, domain: Range): boolean {
  const h = turning(law);
  if (h === null) return true;
  return (domain.kind === "from" || domain.kind === "upTo") && domain.at === h;
}

const sameRange = (a: Range, b: Range): boolean => JSON.stringify(a) === JSON.stringify(b);
const surjective = (model: { readonly law: Law; readonly domain: Range; readonly codomain: Range }): boolean => sameRange(imageOf(model.law, model.domain), model.codomain);

function truthOf(model: Omit<Model, "truth">): boolean {
  const { statement } = model;
  switch (statement.kind) {
    case "injective":
      return injective(model.law, model.domain);
    case "surjective":
      return surjective(model);
    case "bijective":
      return injective(model.law, model.domain) && surjective(model);
    case "image":
      return !statement.open && sameRange(statement.shown, imageOf(model.law, model.domain));
  }
}

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

const sign = (rng: Rng_): 1 | -1 => (rng.bool() ? 1 : -1);
const linearLaw = (rng: Rng_): Law => ({ kind: "linear", m: rng.intExcept(-4, 4, [0]), q: rng.int(-6, 6) });
const vertexLaw = (rng: Rng_, kind: "square" | "abs", s: 1 | -1, centered: boolean): Law =>
  ({ kind, s, h: centered ? 0 : rng.intExcept(-4, 4, [0]), c: rng.int(-5, 5) });

type Setup = Pick<Model, "law" | "domain" | "codomain">;

function setupLevel1(rng: Rng_): Setup {
  switch (rng.pick(["linear", "cube", "square", "square"] as const)) {
    case "linear":
      return { law: linearLaw(rng), domain: ALL, codomain: ALL };
    case "cube":
      return { law: { kind: "cube", c: rng.int(-5, 5) }, domain: ALL, codomain: ALL };
    case "square":
      return { law: vertexLaw(rng, "square", 1, true), domain: ALL, codomain: ALL };
  }
}

function setupLevel2(rng: Rng_): Setup {
  switch (rng.pick(["restricted", "restricted", "codomain", "interval"] as const)) {
    case "restricted": {
      // (x − h)² + c sulla semiretta che parte dal vertice, con codominio ℝ oppure l'immagine.
      const law = vertexLaw(rng, "square", 1, rng.bool());
      const domain: Range = { kind: "from", at: turning(law) ?? 0 };
      return { law, domain, codomain: rng.bool() ? ALL : imageOf(law, domain) };
    }
    case "codomain": {
      const law = vertexLaw(rng, "square", 1, rng.bool());
      return { law, domain: ALL, codomain: imageOf(law, ALL) };
    }
    case "interval": {
      const a = rng.int(-4, 2);
      return { law: linearLaw(rng), domain: { kind: "between", a, b: a + rng.int(2, 5) }, codomain: ALL };
    }
  }
}

function setupLevel3(rng: Rng_): Setup {
  const kind = rng.pick(["square", "square", "abs"] as const);
  switch (rng.pick(["branch", "branch", "codomain", "interval"] as const)) {
    case "branch": {
      const law = vertexLaw(rng, kind, sign(rng), false);
      const h = turning(law) ?? 0;
      const domain: Range = rng.bool() ? { kind: "from", at: h } : { kind: "upTo", at: h };
      return { law, domain, codomain: rng.bool() ? ALL : imageOf(law, domain) };
    }
    case "codomain": {
      const law = vertexLaw(rng, kind, sign(rng), false);
      return { law, domain: ALL, codomain: imageOf(law, ALL) };
    }
    case "interval": {
      const a = rng.int(-4, 2);
      const domain: Range = { kind: "between", a, b: a + rng.int(2, 4) };
      const law = linearLaw(rng);
      return { law, domain, codomain: rng.bool() ? ALL : imageOf(law, domain) };
    }
  }
}

const setup = (level: number, rng: Rng_): Setup => (level === 1 ? setupLevel1(rng) : level === 2 ? setupLevel2(rng) : setupLevel3(rng));

/** Le affermazioni possibili per la configurazione, ognuna con la sua verità. */
function statements(level: number, base: Setup): Statement[] {
  const image = imageOf(base.law, base.domain);
  const list: Statement[] = [{ kind: "injective" }, { kind: "surjective" }];
  if (level >= 2) list.push({ kind: "bijective" });
  if (image.kind !== "all") {
    list.push({ kind: "image", shown: image, open: false });
    if (level >= 2) list.push({ kind: "image", shown: image, open: true });
    // Im f = [0; +∞) per x² + c con c ≠ 0: il termine noto dimenticato.
    if (level === 1 && image.kind === "from" && image.at !== 0) list.push({ kind: "image", shown: { kind: "from", at: 0 }, open: false });
  }
  return list;
}

function buildModel(level: number, rng: Rng_): Model {
  const truth = rng.bool();
  // Prima il tipo di affermazione (così pesano come si vuole), poi la configurazione che la rende vera o falsa.
  const kind = rng.pick(level === 1 ? (["injective", "surjective", "image"] as const) : (["injective", "surjective", "bijective", "image", "image"] as const));
  for (;;) {
    const base = setup(level, rng);
    const options = statements(level, base).filter((statement) => statement.kind === kind).map((statement) => ({ ...base, statement })).filter((model) => truthOf(model) === truth);
    if (options.length > 0) return { ...rng.pick(options), truth };
  }
}

// ───────────────────────────── testo, passaggi, errore ─────────────────────────────

function lawExpr(law: Law): Expr {
  const shifted = (h: number): Expr => (h === 0 ? x : h > 0 ? sub(x, num(h)) : add(x, num(-h)));
  const plusC = (body: Expr, c: number): Expr => (c === 0 ? body : c > 0 ? add(body, num(c)) : sub(body, num(-c)));
  switch (law.kind) {
    case "linear": {
      const mx = law.m === 1 ? x : law.m === -1 ? neg(x) : mul(law.m, x);
      return plusC(mx, law.q);
    }
    case "cube":
      return plusC(pow(x, 3), law.c);
    case "square": {
      const body = pow(shifted(law.h), 2);
      return plusC(law.s > 0 ? body : neg(body), law.c);
    }
    case "abs": {
      const body = abs(shifted(law.h));
      return plusC(law.s > 0 ? body : neg(body), law.c);
    }
  }
}

function rangeSet(range: Range, open = false): RealSet {
  switch (range.kind) {
    case "all":
      return allReals;
    case "from":
      return open ? greaterThan(num(range.at)) : atLeast(num(range.at));
    case "upTo":
      return open ? lessThan(num(range.at)) : atMost(num(range.at));
    case "between":
      return open ? openInterval(num(range.a), num(range.b)) : closed(num(range.a), num(range.b));
  }
}
const rangeLatex = (range: Range, open = false): string => setToLatex(rangeSet(range, open));

function statementLatex(statement: Statement): string {
  switch (statement.kind) {
    case "injective":
      return "«$f$ è iniettiva»";
    case "surjective":
      return "«$f$ è suriettiva»";
    case "bijective":
      return "«$f$ è biiettiva»";
    case "image":
      return `$\\operatorname{Im} f = ${rangeLatex(statement.shown, statement.open)}$`;
  }
}

/** Le frasi che spiegano iniettività e immagine (usate nei passaggi). */
function injectiveText(model: Model): string {
  const { law, domain } = model;
  const h = turning(law);
  if (h === null) {
    return law.kind === "linear"
      ? `$f$ è iniettiva: da $f(x_1) = f(x_2)$, cioè $${law.m}x_1 = ${law.m}x_2$, viene $x_1 = x_2$.`
      : "$f$ è iniettiva: da $x_1^3 + c = x_2^3 + c$ viene $x_1^3 = x_2^3$, e una potenza dispari ha una sola radice, $x_1 = x_2$.";
  }
  if (injective(law, domain)) {
    return `$f$ è iniettiva: il dominio parte dal vertice $x = ${h}$ e contiene un solo ramo, dove $f$ è sempre crescente o sempre decrescente. Ogni retta orizzontale incontra quel ramo al più una volta.`;
  }
  const [u, v] = [h - 1, h + 1];
  return `$f$ non è iniettiva: $${u} \\ne ${v}$ ma $f(${u}) = f(${v}) = ${valueAt(law, u)}$ (sono simmetrici rispetto al vertice $x = ${h}$).`;
}

function imageText(model: Model): string {
  const { law, domain } = model;
  const image = imageOf(law, domain);
  const h = turning(law);
  if (domain.kind === "between") {
    return `$f$ è ${law.kind === "linear" && law.m < 0 ? "decrescente" : "crescente"} sull'intervallo: i valori vanno da $f(${domain.a}) = ${valueAt(law, domain.a)}$ a $f(${domain.b}) = ${valueAt(law, domain.b)}$, estremi compresi. $\\operatorname{Im} f = ${rangeLatex(image)}$.`;
  }
  if (h === null) return "Per ogni $y$ reale l'equazione $f(x) = y$ ha una soluzione: $\\operatorname{Im} f = \\mathbb{R}$.";
  if (law.kind !== "square" && law.kind !== "abs") return "";
  const inside = h === 0 ? x : h > 0 ? sub(x, num(h)) : add(x, num(-h));
  const piece = toLatex(law.kind === "square" ? pow(inside, 2) : abs(inside));
  // A parole: «quindi meno 4 f prende…» si leggeva −4f (docs/controllo, D03-09).
  const shift = law.c === 0 ? "" : law.c > 0 ? `aggiungendo $${law.c}$` : `togliendo $${-law.c}$`;
  const moves = [law.s > 0 ? "" : "cambiando il segno", shift].filter((move) => move !== "").join(" e poi ");
  const sides = `quindi${moves === "" ? "" : `, ${moves},`} $f$ prende tutti i valori ${law.s > 0 ? "maggiori" : "minori"} o uguali a $${law.c}$`;
  return `Sugli $x$ del dominio $${piece}$ prende tutti i valori maggiori o uguali a $0$ (il valore $0$ nel vertice $x = ${h}$, che sta nel dominio); ${sides}. Quindi $\\operatorname{Im} f = ${rangeLatex(image)}$, con l'estremo $${law.c}$ raggiunto.`;
}

function draftOf(model: Model): ExerciseDraft {
  const { law, domain, codomain, statement } = model;
  const prompt = `Sia $f\\colon ${rangeLatex(domain)} \\to ${rangeLatex(codomain)}$, $f(x) = ${toLatex(lawExpr(law))}$. L'affermazione ${statementLatex(statement)} è vera o falsa?`;
  const image = imageOf(law, domain);
  const isInjective = injective(law, domain);
  const isSurjective = surjective(model);
  const steps: SolutionStep[] = [];
  switch (statement.kind) {
    case "injective":
      steps.push({ text: injectiveText(model) });
      break;
    case "surjective":
    case "bijective":
      if (statement.kind === "bijective") steps.push({ text: injectiveText(model) });
      steps.push({ text: imageText(model) });
      steps.push({
        text: isSurjective
          ? `L'immagine coincide con il codominio $${rangeLatex(codomain)}$: $f$ è suriettiva.`
          : `Il codominio è $${rangeLatex(codomain)}$, più grande dell'immagine: $f$ non è suriettiva.`,
      });
      if (statement.kind === "bijective") steps.push({ text: isInjective && isSurjective ? "Iniettiva e suriettiva: $f$ è biiettiva." : "Per essere biiettiva deve essere iniettiva **e** suriettiva: non lo è." });
      break;
    case "image":
      steps.push({ text: imageText(model) });
      if (statement.open) steps.push({ text: "L'estremo dell'immagine è un valore raggiunto da $f$: va incluso, con la parentesi quadra." });
      break;
  }
  steps.push({ text: `Quindi l'affermazione ${statementLatex(statement)} è ${model.truth ? "vera" : "falsa"}.` });

  const restricted = domain.kind !== "all" || codomain.kind !== "all";
  const hints: [string, string] = statement.kind === "image"
    ? ["L'insieme immagine contiene tutti i valori $f(x)$ con $x$ nel dominio. Qual è il valore più piccolo (o più grande) che $f$ raggiunge?", "Guarda il vertice (o gli estremi del dominio): lì $f$ raggiunge il suo valore estremo, che va incluso."]
    : [
        "Iniettiva: immagini uguali solo per elementi uguali. Suriettiva: l'immagine è tutto il codominio. Quali insiemi sono scritti in $f\\colon A \\to B$?",
        restricted
          ? "Il dominio o il codominio non sono tutto $\\mathbb{R}$: ragiona solo con gli $x$ del dominio e con le $y$ del codominio. Le rette orizzontali $y = k$, con $k$ nel codominio, quante volte incontrano il grafico?"
          : "Pensa alle rette orizzontali $y = k$: quante volte incontrano il grafico? Per l'iniettività prova due numeri simmetrici, per la suriettività un valore $k$ che $f$ potrebbe non raggiungere.",
      ];

  const error = errorOf(model);
  return { prompt, answer: error ? { kind: "truefalse", correct: model.truth, error } : { kind: "truefalse", correct: model.truth }, steps, hints };
}

/** Il codice di chi risponde il contrario, quando nasce da un errore tipico. */
function errorOf(model: Model): ErrorCode | null {
  const { law, domain, codomain, statement } = model;
  const h = turning(law);
  switch (statement.kind) {
    case "injective":
      // Vera su un ramo solo: chi dice «falsa» guarda la formula su tutto ℝ.
      return h !== null && model.truth ? SETS : null;
    case "surjective":
    case "bijective": {
      if (statement.kind === "bijective" && !injective(law, domain)) return null;
      // Suriettiva con codominio ristretto (chi dice «falsa» pensa a ℝ), oppure non suriettiva perché il
      // codominio è più grande dell'immagine (chi dice «vera» guarda solo i valori che f prende).
      return codomain.kind !== "all" || domain.kind !== "all" || h !== null ? SETS : null;
    }
    case "image":
      return statement.open ? "DISEQ.ESTREMI" : null;
  }
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

/** Punti del dominio: una griglia di quarti (con gli estremi) e, se illimitato, numeri lontani. */
function grid(domain: Range): Rational[] {
  const result: Rational[] = [];
  const [lo, hi] = domain.kind === "all" ? [-12, 12] : domain.kind === "from" ? [domain.at, domain.at + 24] : domain.kind === "upTo" ? [domain.at - 24, domain.at] : [domain.a, domain.b];
  for (let k = lo * 4; k <= hi * 4; k++) result.push(Rational.of(k, 4));
  if (domain.kind === "all" || domain.kind === "upTo") result.push(Rational.of(-1000));
  if (domain.kind === "all" || domain.kind === "from") result.push(Rational.of(1000));
  return result;
}

function checkedTruth(model: Model): boolean | null {
  const f = lawExpr(model.law);
  const points = grid(model.domain);
  const values: Rational[] = [];
  for (const p of points) {
    const value = surdAt(f, "x", Surd.from(p));
    if (!value || !value.isRational()) return null;
    values.push(value.toRational());
  }
  const seen = new Set(values.map((v) => v.toString()));
  const injectiveOnGrid = seen.size === values.length;
  const min = values.reduce((a, b) => (a.cmp(b) < 0 ? a : b));
  const max = values.reduce((a, b) => (a.cmp(b) > 0 ? a : b));
  // L'immagine stimata: [min; max], con un lato illimitato se i valori lontani superano 500.
  const below = min.cmp(-500) < 0;
  const above = max.cmp(500) > 0;
  const image: RealSet = below && above ? allReals : below ? atMost(num(max)) : above ? atLeast(num(min)) : closed(num(min), num(max));
  const codomain = rangeSet(model.codomain);
  const { statement } = model;
  switch (statement.kind) {
    case "injective":
      return injectiveOnGrid;
    case "surjective":
      return setsEqual(image, codomain);
    case "bijective":
      return injectiveOnGrid && setsEqual(image, codomain);
    case "image":
      return setsEqual(image, rangeSet(statement.shown, statement.open));
  }
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M08.A03",
  lesson: "V1.M08.L03",
  title: "Immagine, iniettività e suriettività",
  levels: [1, 2, 3],
  errors: [SETS, "DISEQ.ESTREMI"],
  limits: { maxInteger: 60, maxDenominator: 1 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify(exercise: Exercise) {
    const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
    return exercise.answer.kind === "truefalse" && exercise.answer.correct === model.truth && checkedTruth(model) === model.truth;
  },
});
