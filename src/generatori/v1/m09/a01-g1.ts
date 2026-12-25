// V1.M09.A01.g1 — Proprietà e grafico di aˣ, confronto tra potenze: un'affermazione vera o falsa
// (risposta: vero o falso, come V1.M08.A03.g1).
//
// Costruzione all'indietro: si sceglie prima il tipo di affermazione, poi se è vera o falsa, poi i
// numeri. Per i confronti l'ordine vero si ricava dagli esponenti scritti nella stessa base (con la
// regola della lezione V1.M09.L01: base maggiore di 1 conserva l'ordine, base tra 0 e 1 lo rovescia);
// l'affermazione falsa ha il verso rovesciato.
//
// Livello 1: a^m e a^n con la stessa base e gli esponenti interi; «a^(−n) > 0»; «y = aˣ è crescente».
// Livello 2: basi diverse, potenze della stessa base (4⁵ e 8³, (1/4)³ e 2⁻⁵); stessa base con
//            esponenti frazionari ((1/4)^(2/3) e (1/4)³).
// Livello 3: esponenti irrazionali (3^√2 e 3^1,5); stesso esponente e basi diverse, anche e
//            (e⁻² e 2⁻²); radici con indici diversi (∛4 e √2, scritte come potenze di 2).
// Livello 4 «TOL» (scelta multipla, risposta `choice`): «quale è vera» o «quale è falsa» tra cinque
//            confronti, ognuno costruito come ai livelli 2 e 3 e ognuna delle quattro sbagliate con un
//            errore diverso; oppure quattro potenze dello stesso numero (una radice, un esponente
//            negativo, una potenza di potenza, una base tra 0 e 1) da mettere in ordine.
//
// Errori tipici (il codice va sulle affermazioni a cui risponde il contrario chi fa quell'errore):
//   DISEQ.BASE_MINORE_DI_UNO   con la base tra 0 e 1 tiene l'ordine degli esponenti (anche «crescente»);
//   CALC.ESPONENTE_NEGATIVO    crede negativa una potenza con l'esponente negativo;
//   CALC.PROPRIETA_POTENZE     (a^k)^m scritta a^(k+m): solo se così il confronto si rovescia;
//   CALC.ESPONENTE_FRAZIONARIO ⁿ√(a^m) scritta a^(n/m): solo se così il confronto si rovescia.
// Le altre affermazioni false danno NON_CLASSIFICATO. Nell'ordine del livello 4 ogni errore rifà
// l'elenco sbagliando le sole potenze a cui si applica.
//
// Verifica: le due potenze del testo si calcolano con `evaluate` (lontane tra loro, quindi il confronto
// in virgola mobile è sicuro); per le altre affermazioni si controlla il segno e la monotonia su una
// griglia di punti. Al livello 4 si ricalcola così ogni affermazione, e l'ordine dai valori numerici.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, TOL_WRONG, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type RichText, type SolutionStep } from "../../../esercizi";
import { decimal, e, evaluate, num, pow, root, sym, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { step } from "../../comuni/equations";
import { distinctWrong } from "../../comuni/wrong";

const CODE = "V1.M09.A01.g1";
type Rng_ = GeneratorContext["rng"];
const x = sym("x");

/** Una base: un numero positivo diverso da 1 (scritto come frazione o come decimale) oppure e. */
type Base = { readonly kind: "rational"; readonly value: Rational } | { readonly kind: "e" };

/** Una potenza del testo: la sua scrittura e l'esponente nella base comune (se c'è). */
interface Power {
  readonly shown: Expr;
  /** L'esponente nella base comune, per il confronto (razionale). */
  readonly exponent?: Rational;
}

/** Un'affermazione vera o falsa: l'esercizio dei livelli 1-3, un'opzione del livello 4. */
type Statement =
  | { readonly kind: "compare"; readonly truth: boolean; readonly form: "same" | "common" | "irrational" | "bases" | "roots"; readonly left: Power; readonly right: Power; readonly rel: "<" | ">"; readonly common: Base; readonly error?: ErrorCode; readonly detail: string }
  | { readonly kind: "sign"; readonly truth: boolean; readonly base: Base; readonly n: number }
  | { readonly kind: "monotone"; readonly truth: boolean; readonly base: Base; readonly word: "crescente" | "decrescente" };

/** Il livello 4: quale tra cinque affermazioni, oppure quattro potenze da ordinare. */
type TolModel =
  | { readonly kind: "which"; readonly ask: "vera" | "falsa"; readonly right: Statement; readonly wrong: readonly Statement[] }
  | { readonly kind: "order"; readonly p: number; readonly items: readonly OrderItem[] };

/** Una potenza di p da ordinare: come è scritta, il suo esponente e il valore che le dà ogni errore. */
interface OrderItem {
  readonly letter: string;
  readonly shown: Expr;
  readonly exponent: Rational;
  /** La riscrittura in base p, per la soluzione. */
  readonly rewrite: string;
  /** L'errore che si può fare su questa potenza e il valore (approssimato) che ne esce. */
  readonly slip: { readonly error: ErrorCode; readonly value: number };
}

// ───────────────────────────── numeri ─────────────────────────────

const rat = (n: number, d = 1): Base => ({ kind: "rational", value: Rational.of(n, d) });
const baseExpr = (b: Base): Expr => (b.kind === "e" ? e : num(b.value));
const baseValue = (b: Base): number => (b.kind === "e" ? Math.E : b.value.toNumber());
const baseLatex = (b: Base): string => toLatex(baseExpr(b));
const isSmall = (b: Base): boolean => baseValue(b) < 1;
const ratLatex = (r: Rational): string => toLatex(num(r));

/** a^m con m razionale (o un'espressione). */
const powerOf = (b: Base, m: Rational | Expr): Expr => pow(baseExpr(b), m instanceof Rational ? num(m) : m);

/** Il segno del confronto tra due esponenti, tenendo conto della base: 1 se la prima potenza è maggiore. */
const orderFromExponents = (b: Base, m: Rational, n: Rational): number => m.cmp(n) * (isSmall(b) ? -1 : 1);

const relOf = (order: number, truth: boolean): "<" | ">" => ((order > 0) === truth ? ">" : "<");

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

const LEVEL1_BASES: readonly Base[] = [rat(2), rat(3), rat(5), rat(10), rat(1, 2), rat(1, 3), rat(2, 3), rat(3, 4)];

function sameForm(rng: Rng_, truth: boolean, level: number): Statement {
  const base = level === 1 ? rng.pick(LEVEL1_BASES) : rng.pick([rat(1, 4), rat(1, 5), rat(3, 2), rat(4, 5), rat(4, 3), rat(3, 5)]);
  let m: Rational;
  let n: Rational;
  if (level === 1) {
    const [p, q] = rng.sample([-4, -3, -2, -1, 0, 2, 3, 4], 2) as [number, number];
    [m, n] = [Rational.of(p), Rational.of(q)];
  } else {
    const pool = [Rational.of(1, 2), Rational.of(-3, 2), Rational.of(2, 3), Rational.of(-1, 3), Rational.of(5, 2), Rational.of(-2), Rational.of(3), Rational.of(-1, 2)];
    [m, n] = rng.sample(pool, 2) as [Rational, Rational];
  }
  const order = orderFromExponents(base, m, n);
  const [big, small] = m.cmp(n) > 0 ? [m, n] : [n, m];
  const detail = `**Gli esponenti.** Le due potenze hanno la stessa base $${baseLatex(base)}$; tra gli esponenti, $${ratLatex(big)} > ${ratLatex(small)}$.`;
  return { kind: "compare", form: "same", truth, left: { shown: powerOf(base, m), exponent: m }, right: { shown: powerOf(base, n), exponent: n }, rel: relOf(order, truth), common: base, error: isSmall(base) ? "DISEQ.BASE_MINORE_DI_UNO" : undefined, detail };
}

function commonForm(rng: Rng_, truth: boolean): Statement {
  for (;;) {
    const p = rng.pick([2, 2, 3]);
    // Le basi: potenze di p con esponente k (k negativo = frazione 1/p^|k|).
    const ks = p === 2 ? [1, 2, 3, 4, -1, -2] : [1, 2, 3, -1];
    const [k1, k2] = rng.sample(ks, 2) as [number, number];
    if (k1 < 0 && k2 < 0) continue;
    const m1 = rng.intExcept(-3, 5, [0, 1]);
    const m2 = rng.intExcept(-3, 5, [0, 1]);
    const e1 = k1 * m1;
    const e2 = k2 * m2;
    if (e1 === e2) continue;
    const common = rat(p);
    const order = Math.sign(e1 - e2);
    // L'errore: (p^k)^m scritta p^(k+m).
    const wrongOrder = Math.sign(k1 + m1 - (k2 + m2));
    const error: ErrorCode | undefined = wrongOrder !== 0 && wrongOrder !== order ? "CALC.PROPRIETA_POTENZE" : undefined;
    const shownBase = (k: number): Base => (k > 0 ? rat(p ** k) : rat(1, p ** -k));
    const write = (k: number, m: number): string => `${toLatex(powerOf(shownBase(k), Rational.of(m)))} = \\left(${p}^{${k}}\\right)^{${m}} = ${p}^{${k * m}}`;
    const detail = `**Stessa base.** Scrivi le due potenze in base $${p}$, moltiplicando gli esponenti: $${write(k1, m1)}$ e $${write(k2, m2)}$.`;
    return {
      kind: "compare", form: "common", truth, rel: relOf(order, truth), common, error, detail,
      left: { shown: powerOf(shownBase(k1), Rational.of(m1)), exponent: Rational.of(e1) },
      right: { shown: powerOf(shownBase(k2), Rational.of(m2)), exponent: Rational.of(e2) },
    };
  }
}

/** √n e i decimali con un posto vicini, per il confronto con l'esponente irrazionale. */
function irrationalForm(rng: Rng_, truth: boolean): Statement {
  const n = rng.pick([2, 3, 5, 7]);
  const below = Math.floor(Math.sqrt(n) * 10);
  const d = rng.pick([below - 1, below, below + 1, below + 2]);
  const dText = `${Math.floor(d / 10)},${d % 10}`;
  const base = rng.pick([rat(2), rat(3), rat(5), rat(1, 2), rat(1, 3), rat(2, 5), { kind: "e" } as const]);
  // √n > d/10 ⇔ n > d²/100 (d > 0): confronto esatto.
  const sqrtBigger = n * 100 > d * d;
  const order = (sqrtBigger ? 1 : -1) * (isSmall(base) ? -1 : 1);
  const sqrtFirst = rng.bool();
  const sqrtPower: Power = { shown: powerOf(base, root(2, n)) };
  const decPower: Power = { shown: powerOf(base, decimal(dText)) };
  const sq = sqrtBigger ? ">" : "<";
  const square = d * d;
  const squareText = `${Math.floor(square / 100)},${String(square % 100).padStart(2, "0")}`;
  const detail = `**Gli esponenti.** Stessa base $${baseLatex(base)}$: confronta gli esponenti. I due esponenti sono positivi, quindi basta confrontare i quadrati: $\\left(\\sqrt{${n}}\\right)^2 = ${n}$ e $${toLatex(decimal(dText))}^2 = ${toLatex(decimal(squareText))}$. Quindi $\\sqrt{${n}} ${sq} ${toLatex(decimal(dText))}$.`;
  return {
    kind: "compare", form: "irrational", truth, common: base, detail,
    rel: relOf(sqrtFirst ? order : -order, truth),
    left: sqrtFirst ? sqrtPower : decPower,
    right: sqrtFirst ? decPower : sqrtPower,
    error: isSmall(base) ? "DISEQ.BASE_MINORE_DI_UNO" : undefined,
  };
}

/** Stesso esponente, basi diverse (anche e): con esponente positivo vince la base più grande, con esponente negativo la più piccola. */
function basesForm(rng: Rng_, truth: boolean): Statement {
  const [b1, b2] = rng.sample([rat(2), { kind: "e" } as const, rat(3), rat(5), rat(3, 2)] as readonly Base[], 2) as [Base, Base];
  const m = rng.pick([Rational.of(-3), Rational.of(-2), Rational.of(-1), Rational.of(-3, 2), Rational.of(1, 2), Rational.of(-1, 2)]);
  const order = Math.sign(baseValue(b1) - baseValue(b2)) * m.sign();
  const detail = `**I grafici.** Gli esponenti sono uguali ($${ratLatex(m)}$) e le basi diverse: guarda i grafici di $y = ${toLatex(powerOf(b1, x))}$ e $y = ${toLatex(powerOf(b2, x))}$ in $x = ${ratLatex(m)}$. Per $x > 0$ sta più in alto la curva con la base maggiore, per $x < 0$ quella con la base minore (le due curve si incontrano in $(0;\\ 1)$).`;
  return { kind: "compare", form: "bases", truth, common: b1, detail, rel: relOf(order, truth), left: { shown: powerOf(b1, m) }, right: { shown: powerOf(b2, m) } };
}

/** Due radici di potenze di p: ⁿ√(p^a) = p^(a/n). */
function rootsForm(rng: Rng_, truth: boolean): Statement {
  for (;;) {
    const p = rng.pick([2, 3]);
    const pick = (): [number, number] => {
      const n = rng.pick([2, 3, 4, 5]);
      const a = rng.int(1, p === 2 ? 5 : 3);
      return [n, a];
    };
    const [n1, a1] = pick();
    const [n2, a2] = pick();
    if (a1 % n1 === 0 || a2 % n2 === 0 || n1 === n2) continue;
    const r1 = Rational.of(a1, n1);
    const r2 = Rational.of(a2, n2);
    if (r1.eq(r2)) continue;
    const order = r1.cmp(r2);
    // L'errore: indice ed esponente scambiati, p^(n/a).
    const wrongOrder = Rational.of(n1, a1).cmp(Rational.of(n2, a2));
    const error: ErrorCode | undefined = wrongOrder !== 0 && wrongOrder !== order ? "CALC.ESPONENTE_FRAZIONARIO" : undefined;
    const shown = (n: number, a: number): Expr => root(n, p ** a);
    const write = (n: number, a: number): string => `${toLatex(shown(n, a))} = \\sqrt${n === 2 ? "" : `[${n}]`}{${p}^{${a}}} = ${p}^{${ratLatex(Rational.of(a, n))}}`;
    const detail = `**Stessa base.** Scrivi le due radici come potenze di $${p}$: $${write(n1, a1)}$ e $${write(n2, a2)}$ (l'indice va al denominatore dell'esponente).`;
    return { kind: "compare", form: "roots", truth, common: rat(p), error, detail, rel: relOf(order, truth), left: { shown: shown(n1, a1), exponent: r1 }, right: { shown: shown(n2, a2), exponent: r2 } };
  }
}

function buildModel(level: number, rng: Rng_): Statement {
  const truth = rng.bool();
  if (level === 1) {
    const kind = rng.pick(["same", "same", "sign", "monotone"] as const);
    switch (kind) {
      case "same":
        return sameForm(rng, truth, 1);
      case "sign":
        return { kind: "sign", truth, base: rng.pick(LEVEL1_BASES), n: rng.int(1, 4) };
      case "monotone": {
        const base = rng.pick([...LEVEL1_BASES, rat(1, 5), rat(6, 5), rat(5, 2), { kind: "e" } as const]);
        const increasing = !isSmall(base);
        return { kind: "monotone", truth, base, word: increasing === truth ? "crescente" : "decrescente" };
      }
    }
  }
  if (level === 2) {
    const kind = rng.pick(["common", "common", "common", "same"] as const);
    return kind === "common" ? commonForm(rng, truth) : sameForm(rng, truth, 2);
  }
  const kind = rng.pick(["irrational", "irrational", "bases", "roots", "roots"] as const);
  switch (kind) {
    case "irrational":
      return irrationalForm(rng, truth);
    case "bases":
      return basesForm(rng, truth);
    case "roots":
      return rootsForm(rng, truth);
  }
}

// ───────────────────────────── livello 4 «TOL» ─────────────────────────────

/** I quattro errori delle opzioni sbagliate: uno per opzione. */
const TOL_ERRORS = ["DISEQ.BASE_MINORE_DI_UNO", "CALC.PROPRIETA_POTENZE", "CALC.ESPONENTE_FRAZIONARIO", "CALC.ESPONENTE_NEGATIVO"] as const;

/** Un'affermazione vera o falsa su cui chi fa quell'errore risponde il contrario. */
function statementWithError(rng: Rng_, truth: boolean, error: (typeof TOL_ERRORS)[number]): Statement {
  for (;;) {
    let made: Statement;
    switch (error) {
      case "DISEQ.BASE_MINORE_DI_UNO":
        made = rng.bool() ? sameForm(rng, truth, 2) : irrationalForm(rng, truth);
        break;
      case "CALC.PROPRIETA_POTENZE":
        made = commonForm(rng, truth);
        break;
      case "CALC.ESPONENTE_FRAZIONARIO":
        made = rootsForm(rng, truth);
        break;
      case "CALC.ESPONENTE_NEGATIVO":
        return { kind: "sign", truth, base: rng.pick(LEVEL1_BASES), n: rng.int(2, 5) };
    }
    if (errorOf(made) === error) return made;
  }
}

/** «Quale è vera» (o falsa): la giusta di una forma qualsiasi, le sbagliate una per errore. */
function whichForm(rng: Rng_): TolModel {
  const ask = rng.pick(["vera", "vera", "falsa"] as const);
  const truth = ask === "vera";
  const rightForm = rng.pick(["same", "irrational", "common", "roots", "bases"] as const);
  const wrong = TOL_ERRORS.map((error) => statementWithError(rng, !truth, error));
  for (;;) {
    const right = rightForm === "same" ? sameForm(rng, truth, 2) : rightForm === "irrational" ? irrationalForm(rng, truth) : rightForm === "common" ? commonForm(rng, truth) : rightForm === "roots" ? rootsForm(rng, truth) : basesForm(rng, truth);
    // Due opzioni non parlano mai delle stesse due potenze.
    if (wrong.every((other) => samePowers(right, other) === false)) return { kind: "which", ask, right, wrong };
  }
}

/** Vero se due confronti hanno le stesse due potenze (in qualunque ordine). */
function samePowers(a: Statement, b: Statement): boolean {
  if (a.kind !== "compare" || b.kind !== "compare") return false;
  const pair = (s: typeof a): string => [toLatex(s.left.shown), toLatex(s.right.shown)].sort().join("|");
  return pair(a) === pair(b);
}

const fractions = (...pairs: readonly (readonly [number, number])[]): readonly Rational[] => pairs.map(([n, d]) => Rational.of(n, d));
/** Gli esponenti da ordinare: m in p^(−m), r in (p^k)^r, s in (1/p)^s. */
const NEGATIVE_EXPONENTS = fractions([1, 1], [2, 1], [3, 1], [1, 2], [3, 2], [1, 3], [2, 3], [5, 2]);
const OUTER_EXPONENTS = fractions([1, 3], [2, 3], [1, 4], [3, 4], [3, 5], [4, 3], [-1, 4], [-2, 3], [-3, 4], [-4, 3], [-2, 1]);
const SMALL_BASE_EXPONENTS = fractions([1, 3], [1, 2], [2, 3], [4, 3], [3, 2], [5, 3], [2, 1], [5, 2], [3, 1], [7, 2], [-1, 2], [-2, 3], [-4, 3], [-3, 2], [-5, 3]);

/** Quattro potenze di p, ognuna scritta in un modo che invita a un errore diverso. */
function orderForm(rng: Rng_): TolModel {
  for (;;) {
    const p = rng.pick([2, 2, 3]);
    const of = (exponent: Rational): number => p ** exponent.toNumber();
    const item = (shown: Expr, exponent: Rational, rewrite: string, error: ErrorCode, value: number) => ({ shown, exponent, rewrite, slip: { error, value } });
    // ⁿ√(p^a) = p^(a/n); l'errore scrive p^(n/a).
    const [n, a] = [rng.pick([2, 3, 4, 5]), rng.int(1, p === 2 ? 5 : 3)];
    if (a % n === 0) continue;
    const radical = root(n, p ** a);
    const indexed = `\\sqrt${n === 2 ? "" : `[${n}]`}{${a === 1 ? p : `${p}^{${a}}`}}`;
    // p^(−m); l'errore la crede −p^m.
    const m = rng.pick(NEGATIVE_EXPONENTS);
    // (p^k)^r = p^(kr); l'errore scrive p^(k + r).
    const [k, r] = [rng.pick(p === 2 ? [2, 3] : [2]), rng.pick(OUTER_EXPONENTS)];
    // (1/p)^s = p^(−s); l'errore tiene l'ordine degli esponenti, come se la base fosse p.
    const s = rng.pick(SMALL_BASE_EXPONENTS);
    const drawn = [
      item(radical, Rational.of(a, n), `${toLatex(radical)} = ${indexed === toLatex(radical) ? "" : `${indexed} = `}${p}^{${ratLatex(Rational.of(a, n))}}`, "CALC.ESPONENTE_FRAZIONARIO", of(Rational.of(n, a))),
      item(powerOf(rat(p), m.neg()), m.neg(), `${toLatex(powerOf(rat(p), m.neg()))}`, "CALC.ESPONENTE_NEGATIVO", -of(m)),
      item(powerOf(rat(p ** k), r), r.mul(k), `${toLatex(powerOf(rat(p ** k), r))} = \\left(${p}^{${k}}\\right)^{${ratLatex(r)}} = ${p}^{${ratLatex(r.mul(k))}}`, "CALC.PROPRIETA_POTENZE", of(r.add(k))),
      item(powerOf(rat(1, p), s), s.neg(), `${toLatex(powerOf(rat(1, p), s))} = \\left(${p}^{-1}\\right)^{${ratLatex(s)}} = ${p}^{${ratLatex(s.neg())}}`, "DISEQ.BASE_MINORE_DI_UNO", of(s)),
    ];
    const items = rng.shuffle(drawn).map((entry, index): OrderItem => ({ ...entry, letter: ["a", "b", "c", "d"][index] as string }));
    if (orderOf(items, p) === null) continue;
    const model: TolModel = { kind: "order", p, items };
    if (orderWrongs(model).length >= TOL_WRONG) return model;
  }
}

/** L'elenco crescente «b < d < a < c»; con un errore, la potenza a cui si applica prende il valore sbagliato. Null se due valori coincidono. */
function orderOf(items: readonly OrderItem[], p: number, error?: ErrorCode): string | null {
  const valued = items.map((item) => ({ letter: item.letter, value: item.slip.error === error ? item.slip.value : p ** item.exponent.toNumber() })).sort((u, v) => u.value - v.value);
  if (valued.some((entry, index) => index > 0 && entry.value - (valued[index - 1]?.value ?? 0) < 1e-6)) return null;
  return `$${valued.map((entry) => entry.letter).join(" < ")}$`;
}

function orderWrongs(model: Extract<TolModel, { kind: "order" }>): ExpectedWrong<RichText>[] {
  const correct = orderOf(model.items, model.p) ?? "";
  const candidates: (ExpectedWrong<RichText> | null)[] = TOL_ERRORS.map((error) => {
    const value = orderOf(model.items, model.p, error);
    return value === null ? null : { error, value };
  });
  // Anche: scrive tutto in base 1/p e tiene l'ordine degli esponenti. Viene l'elenco rovesciato.
  candidates.push({ error: "DISEQ.BASE_MINORE_DI_UNO", value: `$${correct.replace(/\$/g, "").split(" < ").reverse().join(" < ")}$` });
  // Una scelta multipla ha al più quattro opzioni sbagliate.
  return distinctWrong<RichText>(correct, candidates, (a, b) => a === b).slice(0, TOL_WRONG);
}

const buildLevel4 = (rng: Rng_): TolModel => (rng.bool(0.6) ? whichForm(rng) : orderForm(rng));

/** La spiegazione di un'affermazione in un passaggio solo. */
function explained(statementModel: Statement): SolutionStep {
  const said = statement(statementModel);
  const verdictWord = statementModel.truth ? "vera" : "falsa";
  if (statementModel.kind !== "compare") return step(`${said} è **${verdictWord}**: una potenza con la base positiva è sempre positiva, anche con l'esponente negativo (è il reciproco, non l'opposto).`);
  // Senza il titolo in grassetto, e senza «(3¹)⁻²» quando la potenza è già nella base comune.
  const reason = statementModel.detail.replace(/^\*\*[^*]+\*\*\s*/, "").replace(/ = \\left\((\d+)\^\{1\}\\right\)\^\{(-?\d+)\} = \1\^\{\2\}/g, "");
  const rule = statementModel.form === "bases" ? "" : ` La base $${baseLatex(statementModel.common)}$ è ${isSmall(statementModel.common) ? "tra $0$ e $1$: l'ordine si **rovescia**" : "maggiore di $1$: l'ordine si conserva"}.`;
  return step(`${said} è **${verdictWord}**. ${reason}${rule}`);
}

function tolDraft(model: TolModel): ExerciseDraft {
  switch (model.kind) {
    case "which": {
      const { ask, right, wrong } = model;
      return {
        prompt: `Quale delle seguenti disuguaglianze è **${ask}**?`,
        answer: { kind: "choice", correct: statement(right), wrong: wrong.map((item) => ({ error: errorOf(item) as ErrorCode, value: statement(item) })) },
        steps: [
          ...wrong.map(explained),
          explained(right),
          step(`**Conclusione.** L'unica disuguaglianza ${ask} è ${statement(right)}.`),
        ],
        hints: [
          "In ogni opzione le due potenze si possono confrontare senza calcolarle: hanno la stessa base, o una base in comune.",
          "Scrivi le due potenze con la stessa base (una radice è una potenza con esponente frazionario), poi confronta gli esponenti. Attento alla base: tra $0$ e $1$ l'ordine si rovescia.",
        ],
      };
    }
    case "order": {
      const { p, items } = model;
      const sorted = [...items].sort((u, v) => u.exponent.cmp(v.exponent));
      return {
        prompt: `Siano ${items.map((item) => `$${item.letter} = ${toLatex(item.shown)}$`).join(", ").replace(/, ([^,]*)$/, " e $1")}. Quale ordine è corretto?`,
        answer: { kind: "choice", correct: orderOf(items, p) ?? "", wrong: orderWrongs(model) },
        steps: [
          step(`**Stessa base.** Scrivi ogni numero come potenza di $${p}$: ${items.map((item) => `$${item.letter} = ${item.rewrite}$`).join("; ")}.`),
          step("**Gli esponenti in ordine crescente:**", sorted.map((item) => ratLatex(item.exponent)).join(" < ")),
          step(`**La base.** $${p}$ è maggiore di $1$: l'ordine degli esponenti si conserva. Quindi ${orderOf(items, p) ?? ""}.`),
        ],
        hints: [
          `Non serve calcolare: i quattro numeri sono tutti potenze di $${p}$.`,
          `Scrivi ogni numero come $${p}$ elevato a un esponente (radice: esponente frazionario; $\\frac{1}{${p}} = ${p}^{-1}$; potenza di potenza: gli esponenti si moltiplicano), poi metti in ordine gli esponenti.`,
        ],
      };
    }
  }
}

/** Il ricalcolo del livello 4: la verità di ogni opzione, o l'ordine dai valori numerici. */
function checkTol(model: TolModel, exercise: Exercise): boolean {
  const { answer } = exercise;
  if (answer.kind !== "choice") return false;
  if (model.kind === "which") {
    const wanted = model.ask === "vera";
    const texts = [answer.correct, ...answer.wrong.map((wrong) => wrong.value)];
    return [model.right, ...model.wrong].every((item, index) => statement(item) === texts[index] && checkedTruth(item) === (index === 0 ? wanted : !wanted));
  }
  const values = new Map(model.items.map((item) => [item.letter, evaluate(item.shown)]));
  const chain = answer.correct.replace(/\$/g, "").split(" < ").map((letter) => values.get(letter) ?? NaN);
  return chain.length === 4 && chain.every((value, index) => index === 0 || value - (chain[index - 1] ?? NaN) > 1e-9);
}

// ───────────────────────────── testo, passaggi, indizi ─────────────────────────────

const REL: Readonly<Record<"<" | ">", string>> = { "<": "<", ">": ">" };

function statement(model: Statement): string {
  switch (model.kind) {
    case "compare":
      return `$${toLatex(model.left.shown)} ${REL[model.rel]} ${toLatex(model.right.shown)}$`;
    case "sign":
      return `$${toLatex(powerOf(model.base, Rational.of(-model.n)))} ${model.truth ? ">" : "<"} 0$`;
    case "monotone":
      return `la funzione $y = ${toLatex(powerOf(model.base, x))}$ è strettamente ${model.word}`;
  }
}

const verdict = (truth: boolean): string => (truth ? "L'affermazione è **vera**." : "L'affermazione è **falsa**.");

function stepsOf(model: Statement): SolutionStep[] {
  switch (model.kind) {
    case "sign": {
      const p = toLatex(powerOf(model.base, Rational.of(model.n)));
      return [
        step(`**Esponente negativo.** $${toLatex(powerOf(model.base, Rational.of(-model.n)))} = \\dfrac{1}{${p}}$: è il reciproco di una potenza positiva, non il suo opposto.`),
        step(`**Segno.** Ogni potenza $a^x$ con $a > 0$ è positiva, per ogni esponente: l'insieme immagine di $y = a^x$ è $(0;\\ +\\infty)$. Quindi $${toLatex(powerOf(model.base, Rational.of(-model.n)))} > 0$. ${verdict(model.truth)}`),
      ];
    }
    case "monotone": {
      const small = isSmall(model.base);
      return [
        step(`**La base.** $a = ${baseLatex(model.base)}$ è ${small ? "compresa tra $0$ e $1$" : "maggiore di $1$"}${model.base.kind === "e" ? " ($e \\approx 2{,}718$)" : ""}.`),
        step(`**La regola.** Con $a > 1$ la funzione $y = a^x$ è strettamente crescente, con $0 < a < 1$ strettamente decrescente. Quindi $y = ${toLatex(powerOf(model.base, x))}$ è strettamente ${small ? "decrescente" : "crescente"}. ${verdict(model.truth)}`),
      ];
    }
    case "compare": {
      const exponentRule = step(model.detail);
      const ruleBase = model.form === "bases"
        ? null
        : step(`**La base.** La base comune $${baseLatex(model.common)}$ è ${isSmall(model.common) ? "tra $0$ e $1$: l'ordine degli esponenti si **rovescia**" : "maggiore di $1$: l'ordine degli esponenti si **conserva**"}.`);
      const truthful: "<" | ">" = model.truth ? model.rel : model.rel === "<" ? ">" : "<";
      const conclusion = step(`**Conclusione.** $${toLatex(model.left.shown)} ${REL[truthful]} ${toLatex(model.right.shown)}$. ${verdict(model.truth)}`);
      return ruleBase ? [exponentRule, ruleBase, conclusion] : [exponentRule, conclusion];
    }
  }
}

function hintsOf(model: Statement): [string, string] {
  switch (model.kind) {
    case "sign":
      return ["Che valori può avere una potenza $a^x$ con la base positiva? Pensa all'insieme immagine.", "Un esponente negativo indica il reciproco: $a^{-n} = \\dfrac{1}{a^n}$."];
    case "monotone":
      return ["Il verso della funzione esponenziale dipende solo dalla base.", "Confronta la base con $1$."];
    case "compare":
      switch (model.form) {
        case "same":
        case "irrational":
          return ["Le due potenze hanno la stessa base: basta confrontare gli esponenti. Ma prima guarda la base.", "Con la base maggiore di $1$ l'ordine degli esponenti si conserva, con la base tra $0$ e $1$ si rovescia."];
        case "common":
          return ["Le basi sono diverse, ma sono potenze dello stesso numero: quale?", "Scrivi tutte e due le potenze in quella base: nella potenza di una potenza gli esponenti si moltiplicano."];
        case "roots":
          return ["Le due radici hanno radicandi che sono potenze dello stesso numero: scrivile come potenze di quel numero.", "$\\sqrt[n]{a^m} = a^{\\frac{m}{n}}$: l'indice della radice va al denominatore dell'esponente."];
        case "bases":
          return ["Gli esponenti sono uguali: immagina i grafici delle due esponenziali.", "Le curve $y = a^x$ si incontrano tutte in $(0;\\ 1)$: a destra di $0$ sta più in alto quella con la base maggiore, a sinistra quella con la base minore."];
      }
  }
}

function errorOf(model: Statement): ErrorCode | undefined {
  switch (model.kind) {
    case "compare":
      return model.error;
    case "sign":
      return "CALC.ESPONENTE_NEGATIVO";
    case "monotone":
      return isSmall(model.base) ? "DISEQ.BASE_MINORE_DI_UNO" : undefined;
  }
}

function draftOf(model: Statement): ExerciseDraft {
  const said = statement(model);
  const prompt = model.kind === "monotone" ? `Vero o falso? ${said.charAt(0).toUpperCase()}${said.slice(1)}.` : `Vero o falso? ${said}`;
  const error = errorOf(model);
  return {
    prompt,
    answer: error ? { kind: "truefalse", correct: model.truth, error } : { kind: "truefalse", correct: model.truth },
    steps: stepsOf(model),
    hints: hintsOf(model),
  };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

/** La verità ricalcolata dai numeri del testo. */
function checkedTruth(model: Statement): boolean | null {
  switch (model.kind) {
    case "compare": {
      const [l, r] = [evaluate(model.left.shown), evaluate(model.right.shown)];
      if (!(Number.isFinite(l) && Number.isFinite(r)) || Math.abs(l - r) <= 1e-6 * Math.max(Math.abs(l), Math.abs(r))) return null;
      return model.rel === "<" ? l < r : l > r;
    }
    case "sign": {
      const v = evaluate(powerOf(model.base, Rational.of(-model.n)));
      return model.truth ? v > 0 : v < 0;
    }
    case "monotone": {
      const f = powerOf(model.base, x);
      const values = Array.from({ length: 21 }, (_, k) => evaluate(f, { x: -5 + k / 2 }));
      const increasing = values.every((v, k) => k === 0 || v > (values[k - 1] ?? Infinity));
      const decreasing = values.every((v, k) => k === 0 || v < (values[k - 1] ?? -Infinity));
      return model.word === "crescente" ? increasing : decreasing;
    }
  }
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M09.A01",
  lesson: "V1.M09.L01",
  title: "Funzione esponenziale e confronto tra potenze",
  levels: [1, 2, 3, 4],
  errors: ["DISEQ.BASE_MINORE_DI_UNO", "CALC.ESPONENTE_NEGATIVO", "CALC.PROPRIETA_POTENZE", "CALC.ESPONENTE_FRAZIONARIO"],
  limits: { maxInteger: 60, maxDenominator: 1 },
  generate: ({ level, rng }) => (level === 4 ? tolDraft(buildLevel4(rng)) : draftOf(buildModel(level, rng))),
  verify(exercise: Exercise) {
    const rng = Rng.forExercise(exercise.generator, exercise.level, exercise.seed);
    if (exercise.level === 4) return checkTol(buildLevel4(rng), exercise);
    const model = buildModel(exercise.level, rng);
    return exercise.answer.kind === "truefalse" && exercise.answer.correct === model.truth && checkedTruth(model) === model.truth;
  },
});
