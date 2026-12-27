// Le cinque opzioni del livello 4 «TOL» (specifica, sezioni 4 e 7). Il generatore dà almeno quattro
// risposte sbagliate previste, dalla più importante: qui si aggiungono quelle di chi fa due errori
// insieme, e si scelgono le quattro da mostrare.
//
// Perché: se ogni sbagliata è la giusta con un cambiamento solo, la giusta è quella che somiglia a tutte
// le altre, o quella che tra i numeri in ordine sta sempre allo stesso posto, e si indovina senza leggere
// la domanda (docs/controllo, D01-03, D01-08, D10-04). Qui si estraggono a sorte sia il «centro» delle
// opzioni sia il posto della giusta. La prima sbagliata, la trappola dell'esercizio, c'è sempre.

import type { ErrorCode } from "../errori";
import { exactValue } from "../motore/algebra/normalize";
import { simplify } from "../motore/algebra/simplify";
import { equivalent } from "../motore/equivalence/equivalence";
import { evaluate } from "../motore/expr/evaluate";
import { toLatex } from "../motore/expr/latex";
import type { Expr } from "../motore/expr/types";
import { children } from "../motore/expr/walk";
import { Rational } from "../motore/numbers/rational";
import type { Rng } from "../motore/random/rng";
import { canonicalSet, compareConstants, isAllReals, isEmptySet, setComplement, setsEqual, setToInequalityLatex, setToLatex, type Endpoint, type Interval, type RealSet, type SolutionSet } from "../motore/sets";
import { TOL_WRONG, type AnswerSpec, type CleanLimits, type ExpectedWrong, type RichText } from "./schema";

// ───────────────────────────── insiemi scritti come al TOL ─────────────────────────────

const isPoint = (piece: Interval): boolean => typeof piece.lower !== "string" && typeof piece.upper !== "string" && compareConstants(piece.lower, piece.upper) === 0;

/** «a», «a oppure b», «a, b oppure c». */
const listed = (parts: readonly string[], last: string): string => (parts.length < 2 ? parts.join("") : `${parts.slice(0, -1).join(", ")} ${last} ${parts[parts.length - 1]}`);

/**
 * Un insieme di soluzioni come lo scrivono i test ufficiali: «$x < 2$ oppure $x > 5$», «$x \ne 3$», «ogni
 * valore reale di $x$», «nessun valore di $x$». Gli intervalli restano dove si risponde scrivendo (D10-06).
 */
export function setInWords(set: SolutionSet, variable: string): RichText {
  if (set.kind === "periodic") return `$${setToLatex(set, { variable })}$`;
  const x = toLatex({ kind: "sym", name: variable });
  const real = canonicalSet(set) as RealSet;
  if (real.pieces.length === 0) return `nessun valore di $${x}$`;
  if (isAllReals(real)) return `ogni valore reale di $${x}$`;
  const holes = (setComplement(real) as RealSet).pieces;
  if (holes.every(isPoint)) return listed(holes.map((hole) => `$${x} \\ne ${toLatex(hole.lower as Expr)}$`), "e");
  return listed(real.pieces.map((piece) => `$${setToInequalityLatex({ kind: "realset", pieces: [piece] }, { variable })}$`), "oppure");
}

// ───────────────────────────── due errori insieme: insiemi ─────────────────────────────

const pieceCount = (set: RealSet): number => (canonicalSet(set) as RealSet).pieces.length;

/** Gli estremi finiti di più insiemi, in ordine e senza ripetizioni. */
function endpointsOf(sets: readonly RealSet[]): Expr[] {
  const all = sets.flatMap((set) => set.pieces.flatMap((piece) => [piece.lower, piece.upper])).filter((endpoint): endpoint is Expr => typeof endpoint !== "string");
  const sorted = [...all].sort(compareConstants);
  return sorted.filter((endpoint, i) => i === 0 || compareConstants(endpoint, sorted[i - 1] as Expr) !== 0);
}

/** L'insieme sulle caselle della retta: intervallo prima del primo estremo, primo estremo, intervallo dopo… */
function cellsOf(set: RealSet, endpoints: readonly Expr[]): boolean[] {
  const place = (endpoint: Endpoint): number => (endpoint === "-inf" ? -1 : endpoint === "+inf" ? 2 * endpoints.length + 1 : 2 * endpoints.findIndex((other) => compareConstants(other, endpoint) === 0) + 1);
  const spans = set.pieces.map((piece) => [place(piece.lower) + (piece.lowerClosed ? 0 : 1), place(piece.upper) - (piece.upperClosed ? 0 : 1)] as const);
  return Array.from({ length: 2 * endpoints.length + 1 }, (_, cell) => spans.some(([from, to]) => cell >= from && cell <= to));
}

/** Le caselle di nuovo come insieme. */
function setOfCells(cells: readonly boolean[], endpoints: readonly Expr[]): RealSet {
  const pieces: Interval[] = [];
  for (let from = 0; from < cells.length; from++) {
    if (!cells[from]) continue;
    let to = from;
    while (cells[to + 1]) to += 1;
    // Una casella dispari è un estremo (compreso), una pari l'intervallo aperto tra i due vicini.
    const lower: Endpoint = from % 2 === 1 ? (endpoints[(from - 1) / 2] as Expr) : (endpoints[from / 2 - 1] ?? "-inf");
    const upper: Endpoint = to % 2 === 1 ? (endpoints[(to - 1) / 2] as Expr) : (endpoints[to / 2] ?? "+inf");
    pieces.push({ lower, upper, lowerClosed: from % 2 === 1, upperClosed: to % 2 === 1 });
    from = to;
  }
  return { kind: "realset", pieces };
}

const opposite = (endpoint: Endpoint): Endpoint => (endpoint === "-inf" ? "+inf" : endpoint === "+inf" ? "-inf" : simplify({ kind: "neg", arg: endpoint }));
/** Tutti i numeri dell'insieme con il segno cambiato. */
const mirrored = (set: RealSet): RealSet => canonicalSet({ kind: "realset", pieces: set.pieces.map((piece) => ({ lower: opposite(piece.upper), upper: opposite(piece.lower), lowerClosed: piece.upperClosed, upperClosed: piece.lowerClosed })) }) as RealSet;

/** Un insieme fatto solo di punti. */
const onlyPoints = (set: RealSet): boolean => set.pieces.length > 0 && set.pieces.every(isPoint);
/** Vero se i punti di `part` stanno tutti tra quelli di `whole`. */
const isPart = (part: RealSet, whole: RealSet): boolean => onlyPoints(whole) && part.pieces.every((piece) => whole.pieces.some((other) => compareConstants(piece.lower as Expr, other.lower as Expr) === 0));

/**
 * Le risposte di chi fa due degli errori previsti insieme. Un errore è il cambiamento che porta dalla
 * giusta alla sua sbagliata: due cambiamenti in zone diverse della retta si sommano, il verso rovesciato
 * rovescia anche l'altra sbagliata, un segno scambiato cambia i segni anche all'altra.
 */
function doubledSets(correct: RealSet, wrong: readonly ExpectedWrong<RealSet>[]): ExpectedWrong<RealSet>[] {
  const endpoints = endpointsOf([correct, ...wrong.map((item) => item.value)]);
  const right = cellsOf(correct, endpoints);
  const cells = wrong.map((item) => cellsOf(item.value, endpoints));
  const changes = cells.map((mine) => mine.map((inside, cell) => inside !== right[cell]));
  const turned = changes.map((change) => change.every((changed, cell) => changed || cell % 2 === 1));
  // Chi ha scambiato i segni: ha l'opposto della giusta, o numeri mai visti che sono opposti di quelli di un'altra sbagliata.
  const plain = wrong.findIndex(({ value }) => !isEmptySet(value) && setsEqual(value, mirrored(correct)));
  const signs = plain >= 0 ? plain : wrong.findIndex(({ value }, i) => onlyPoints(value) && !isPart(value, correct) && wrong.some((other, j) => j !== i && onlyPoints(other.value) && !isPart(value, other.value) && isPart(mirrored(value), other.value)));
  const found: ExpectedWrong<RealSet>[] = [];
  const add = (first: number, second: number, value: RealSet, most: number): void => {
    if (isEmptySet(value) || isAllReals(value) || pieceCount(value) > most) return;
    if ([correct, ...wrong.map((item) => item.value), ...found.map((item) => item.value)].some((other) => setsEqual(other, value))) return;
    const [a, b] = [wrong[first] as ExpectedWrong<RealSet>, wrong[second] as ExpectedWrong<RealSet>];
    found.push({ ...a, value: canonicalSet(value) as RealSet, ...(a.error === b.error ? {} : { also: b.error }) });
  };
  for (let sum = 1; sum <= 2 * wrong.length - 3; sum++) {
    for (let i = 0; i < sum - i; i++) {
      const j = sum - i;
      if (j >= wrong.length) continue;
      const [a, b] = [wrong[i] as ExpectedWrong<RealSet>, wrong[j] as ExpectedWrong<RealSet>];
      const most = Math.max(pieceCount(correct), pieceCount(a.value), pieceCount(b.value));
      const [mine, other] = [changes[i] as boolean[], changes[j] as boolean[]];
      if (i === signs || j === signs) add(i, j, mirrored(i === signs ? b.value : a.value), most);
      else if (turned[i] || turned[j] || !mine.some((changed, cell) => changed && other[cell])) add(i, j, setOfCells(right.map((inside, cell) => inside !== (mine[cell] !== other[cell])), endpoints), most);
    }
  }
  return found;
}

// ───────────────────────────── due errori insieme: numeri ─────────────────────────────

/** I rapporti che si riconoscono a occhio tra una sbagliata e la giusta: il doppio, la metà, un terzo, l'opposto… */
const PLAIN_RATIOS = [Rational.of(-1), ...[[2, 1], [3, 1], [4, 1], [3, 2], [4, 3]].flatMap(([n, d]) => [Rational.of(n as number, d as number), Rational.of(d as number, n as number)])];

const isSum = (expr: Expr): boolean => expr.kind === "add" || children(expr).some(isSum);

function withinLimits(expr: Expr, limits: CleanLimits): boolean {
  if (expr.kind === "num") {
    const { n, d } = expr.value.abs();
    return n <= BigInt(limits.maxInteger) && d <= BigInt(limits.maxDenominator);
  }
  return children(expr).every((child) => withinLimits(child, limits));
}

/** Se una sbagliata è il doppio della giusta (raggio e diametro), il doppio di un'altra sbagliata è chi ha fatto tutti e due gli errori. */
function doubledNumbers(correct: Expr, wrong: readonly ExpectedWrong<Expr>[], limits: CleanLimits): ExpectedWrong<Expr>[] {
  if (Math.abs(evaluate(correct)) < 1e-9) return [];
  const ratios = wrong.map((item) => {
    if (isSum(item.value) || isSum(correct)) return null;
    const ratio = exactValue({ kind: "div", num: item.value, den: correct });
    return ratio?.isRational() ? (PLAIN_RATIOS.find((plain) => plain.cmp(ratio.toRational()) === 0) ?? null) : null;
  });
  const found: ExpectedWrong<Expr>[] = [];
  const values = [correct, ...wrong.map((item) => item.value)].map((value) => evaluate(value));
  const allWhole = values.every((value) => Math.abs(value - Math.round(value)) < 1e-9);
  wrong.forEach((first, i) => {
    const ratio = ratios[i];
    if (!ratio) return;
    wrong.forEach((second, j) => {
      if (i === j || isSum(second.value)) return;
      const value = simplify({ kind: "mul", factors: [{ kind: "num", value: ratio }, second.value] });
      const size = evaluate(value);
      if (!withinLimits(value, limits) || isSum(value) || (allWhole && Math.abs(size - Math.round(size)) > 1e-9)) return;
      if (values.some((other) => Math.abs(other - size) < 1e-9 * Math.max(1, Math.abs(size))) || found.some((other) => equivalent(other.value, value))) return;
      const [a, b] = i < j ? [first, second] : [second, first];
      found.push({ ...a, value, ...(a.error === b.error ? {} : { also: b.error }) });
    });
  });
  return found;
}

// ───────────────────────────── due errori insieme: numeri scritti nelle opzioni ─────────────────────────────

const PLAIN_NUMBER = /^(-?)(?:(\d+)(?:\{,\}(\d+))?|\\(d?)frac\{(\d+)\}\{(\d+)\})(\\%|(?:\\ )?\\text\{[^}]*\}(?:\^\d)?)?$/;

/** Le opzioni fatte tutte dello stesso testo intorno a un numero: «$24\%$», «$12$ modi». */
interface NumberedTexts {
  readonly values: readonly Rational[];
  /** Vero se qualche numero è scritto con la virgola: può essere un valore arrotondato («circa 4,7 radianti»). */
  readonly decimals: boolean;
  /** Un altro numero scritto come loro; null se con quella scrittura non ci sta (troppe cifre, non è un intero…). */
  readonly write: (value: Rational) => RichText | null;
  readonly percent: boolean;
}

/** I numeri delle opzioni; null se non sono tutte un numero solo con lo stesso testo intorno. */
function numberedTexts(texts: readonly RichText[]): NumberedTexts | null {
  const parts = texts.map((text) => /^([^$]*)\$([^$]+)\$([^$]*)$/.exec(text));
  const [first] = parts;
  if (!first) return null;
  const read = parts.map((part) => (part && part[1] === first[1] && part[3] === first[3] ? PLAIN_NUMBER.exec((part[2] as string).trim()) : null));
  const matches = read.filter((match) => match !== null);
  if (matches.length < texts.length || new Set(matches.map((match) => match[7] ?? "")).size > 1) return null;
  const values = matches.map(([, sign, whole, decimals = "", , top, bottom]) => {
    const size = whole === undefined ? Rational.of(Number(top), Number(bottom)) : Rational.of(Number(whole + decimals), 10 ** decimals.length);
    return sign === "-" ? size.neg() : size;
  });
  const places = Math.max(...matches.map((match) => match[3]?.length ?? 0));
  const frac = matches.find((match) => match[5] !== undefined);
  const tail = matches[0]?.[7] ?? "";
  const write = (value: Rational): RichText | null => {
    const { n, d } = value.abs();
    let size: string;
    if (d === 1n) size = String(n);
    else if (frac) size = `\\${frac[4]}frac{${n}}{${d}}`;
    else {
      const scaled = value.abs().mul(10 ** places);
      if (!scaled.isInteger()) return null;
      const digits = String(scaled.n).padStart(places + 1, "0");
      size = `${digits.slice(0, -places)}{,}${digits.slice(-places).replace(/0+$/, "")}`;
    }
    // «del 80%», «il 1%»: davanti a questi numeri l'articolo del testo sarebbe sbagliato.
    if (/(?:^|\s)(?:il|del|al|dal|nel|sul)\s$/i.test(first[1] as string) && /^(?:8|11?(?!\d))/.test(size)) return null;
    return `${first[1]}$${value.sign() < 0 ? "-" : ""}${size}${tail}$${first[3]}`;
  };
  return { values, decimals: places > 0, write, percent: tail === "\\%" };
}

/**
 * I numeri delle opzioni, per metterli in ordine; null se non sono numeri. Conta il primo numero di ognuna: «del
 * $\\dfrac{100}{3}\\%$, cioè circa il $33{,}3\\%$», «dell'$80\\%$» e «del $25\\%$» stanno nello stesso elenco.
 */
export function plainValues(texts: readonly RichText[]): number[] | null {
  const parts = texts.map((text) => /^([^$]*)\$([^$]+)\$/.exec(text));
  const before = parts.map((part) => (part?.[1] ?? "").replace(/(?:dell'|del |l'|il |all'|al )$/i, ""));
  if (new Set(before).size > 1) return null;
  const read = parts.map((part) => (part ? PLAIN_NUMBER.exec((part[2] as string).trim()) : null));
  const values = read.map((match) => (match === null ? Number.NaN : (match[1] === "-" ? -1 : 1) * (match[2] === undefined ? Number(match[5]) / Number(match[6]) : Number(`${match[2]}.${match[3] ?? 0}`))));
  return values.some(Number.isNaN) ? null : values;
}

/** Nei conteggi l'errore più comune è contare anche l'ordine, o non contarlo: il rapporto è un fattoriale. */
const COUNT_RATIOS = [...PLAIN_RATIOS, Rational.of(6), Rational.of(1, 6), Rational.of(24), Rational.of(1, 24)];

/** Come `doubledNumbers`, per le opzioni scritte come testo; con le percentuali anche «quello che manca a 100». */
function doubledTexts(correct: RichText, wrong: readonly ExpectedWrong<RichText>[]): ExpectedWrong<RichText>[] {
  const numbered = numberedTexts([correct, ...wrong.map((item) => item.value)]);
  if (!numbered) return [];
  const { values, decimals, write, percent } = numbered;
  const [right, ...others] = values as [Rational, ...Rational[]];
  if (right.isZero()) return [];
  const hundred = Rational.of(100);
  const sizes = values.map((value) => value.abs().toNumber());
  const [least, most] = [Math.min(...sizes), Math.max(...sizes)];
  const positive = values.every((value) => value.sign() > 0);
  const whole = values.every((value) => value.isInteger());
  // Le probabilità restano tra 0 e 1, le percentuali di un tutto tra 0 e 100.
  const top = values.every((value) => value.cmp(1) < 0) ? 1 : percent && values.every((value) => value.cmp(100) <= 0) ? 100 : 2 * most;
  const found: ExpectedWrong<RichText>[] = [];
  others.forEach((mine, i) => {
    const ratio = COUNT_RATIOS.find((plain) => plain.cmp(mine.div(right)) === 0);
    const rest = percent && mine.add(right).cmp(hundred) === 0;
    if (!ratio && !rest) return;
    others.forEach((other, j) => {
      if (i === j) return;
      const value = rest ? hundred.sub(other) : other.mul(ratio as Rational);
      const size = value.toNumber();
      if ((positive && size <= 0) || (whole && !value.isInteger()) || Math.abs(size) < least / 2 || size >= top) return;
      // Accanto a un valore arrotondato uno quasi uguale non si distingue: 4,7 e 4,8 radianti per 270°.
      if (decimals && sizes.some((seen) => Math.abs(seen - Math.abs(size)) < 0.15 * seen)) return;
      const text = write(value);
      if (text === null || values.some((seen) => seen.eq(value)) || found.some((item) => item.value === text)) return;
      const [a, b] = [wrong[Math.min(i, j)] as ExpectedWrong<RichText>, wrong[Math.max(i, j)] as ExpectedWrong<RichText>];
      found.push({ ...a, value: text, ...(a.error === b.error ? {} : { also: b.error }) });
    });
  });
  return found;
}

// ───────────────────────────── le quattro da mostrare ─────────────────────────────

const TOKENS = /\\[a-zA-Z]+|\d+(?:\{,\}\d+)?|[\p{L}]+|[^\s]/gu;

/** Quanti simboli cambiano tra due testi (distanza di Levenshtein sui simboli). */
function distance(a: readonly string[], b: readonly string[]): number {
  let row = Array.from({ length: b.length + 1 }, (_, k) => k);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min((row[j] as number) + 1, (next[j - 1] as number) + 1, (row[j - 1] as number) + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length] as number;
}

/** Ogni quanto si mostra un'opzione che non è mai quella giusta (`ExpectedWrong.rare`). */
const RARE_SHARE = 0.15;

/** Quante sbagliate si considerano al massimo: oltre, le combinazioni sono troppe e non servono. */
const MAX_CANDIDATES = 14;

/** I gruppi di `size` elementi di un elenco. */
function* groupsOf(items: readonly number[], size: number): Generator<number[]> {
  if (size === 0) {
    yield [];
    return;
  }
  for (let i = 0; i <= items.length - size; i++) for (const rest of groupsOf(items.slice(i + 1), size - 1)) yield [items[i] as number, ...rest];
}

/** I segni che si notano a colpo d'occhio in un'opzione: una radice, una frazione, un logaritmo, «circa», «oppure». */
const marksOf = (tokens: readonly string[]): ReadonlySet<string> => new Set(tokens.filter((token) => /^(?:\\[a-z]+|\p{L}{2,})$/iu.test(token)));

/**
 * Sceglie quattro sbagliate (posti in `texts`, dove 0 è la giusta): la prima sempre, le altre in modo che la
 * giusta sia il «centro» delle opzioni una volta su cinque, che tra i numeri in ordine il suo posto cambi, e
 * che non sia la sola con una radice o la sola senza, se si può evitare.
 * A parità passano gli errori più importanti e poi quelli doppi (dopo il posto `singles`).
 */
function chooseWrongs(texts: readonly RichText[], values: readonly number[] | null, singles: number, rng: Rng): number[] {
  const last = Math.min(texts.length - 1, MAX_CANDIDATES);
  const tokens = texts.map((text) => text.match(TOKENS) ?? []);
  const apart = tokens.map((mine) => tokens.map((other) => distance(mine, other)));
  const marks = tokens.map(marksOf);
  const right = marks[0] as ReadonlySet<string>;
  // Conta solo quello che le candidate permettono di evitare.
  const avoidable = [...new Set(marks.flatMap((mine) => [...mine]))].filter((mark) => marks.slice(1, last + 1).some((mine) => mine.has(mark) === right.has(mark)));
  const central = rng.bool(1 / (TOL_WRONG + 1));
  const place = rng.int(0, TOL_WRONG);
  let best: number[] = [];
  let lowest = Number.POSITIVE_INFINITY;
  for (const rest of groupsOf(Array.from({ length: last - 1 }, (_, k) => k + 2), TOL_WRONG - 1)) {
    const group = [0, 1, ...rest];
    const sums = group.map((mine) => group.reduce((sum, other) => sum + ((apart[mine] as number[])[other] as number), 0));
    const smallest = Math.min(...sums);
    const share = sums[0] === smallest ? 1 / sums.filter((sum) => sum === smallest).length : 0;
    const order = values === null ? 0 : Math.abs(group.filter((k) => (values[k] as number) < (values[0] as number)).length - place);
    const importance = rest.reduce((sum, k) => sum + (k <= singles ? k : singles + (k - singles) / 2), 0);
    const alone = avoidable.filter((mark) => group.slice(1).every((k) => (marks[k] as ReadonlySet<string>).has(mark) !== right.has(mark))).length;
    const score = 100 * Math.abs((central ? 1 : 0) - share) + 60 * order + 30 * Math.min(alone, 2) + importance;
    if (score < lowest) [best, lowest] = [[1, ...rest], score];
  }
  return best;
}

/** Le risposte di chi fa due degli errori dati insieme. Se il generatore ha già scritto le sue, sono più precise di quelle ricavate qui. */
function doubledOf(answer: Exclude<AnswerSpec, { kind: "truefalse" | "ordering" }>, wrong: readonly ExpectedWrong<unknown>[], limits: CleanLimits): readonly ExpectedWrong<unknown>[] {
  if (wrong.length < 2 || answer.wrong.some((item) => item.also !== undefined)) return [];
  if (answer.kind === "set") {
    return [answer.correct, ...answer.wrong.map((item) => item.value)].every((set) => set.kind === "realset") ? doubledSets(answer.correct as RealSet, wrong as readonly ExpectedWrong<RealSet>[]) : [];
  }
  if (answer.kind === "number") return answer.form || answer.unit ? [] : doubledNumbers(answer.correct, wrong as readonly ExpectedWrong<Expr>[], limits);
  return answer.kind === "choice" ? doubledTexts(answer.correct, wrong as readonly ExpectedWrong<RichText>[]) : [];
}

/** Le opzioni come testo ricco: la giusta e poi le sbagliate, nell'ordine dell'elenco. */
export type OptionText = (answer: AnswerSpec, value: unknown) => RichText;

/**
 * La risposta di un esercizio di livello 4 con le quattro sbagliate da mostrare. Dipende solo dalla
 * risposta e da `rng`: stesso esercizio, stesse opzioni.
 */
export function tolAnswer(answer: AnswerSpec, limits: CleanLimits, rng: Rng, textOf: OptionText): AnswerSpec {
  if (answer.kind === "truefalse" || answer.kind === "ordering" || answer.wrong.length < TOL_WRONG) return answer;
  const wrong: readonly ExpectedWrong<unknown>[] = answer.wrong;
  // Le opzioni che non sono mai giuste si tolgono quasi sempre, se ne restano abbastanza: così vederle non dice niente.
  const usual = wrong.filter((item) => !item.rare);
  const [few, all] = [[...usual, ...doubledOf(answer, usual, limits)], [...wrong, ...doubledOf(answer, wrong, limits)]];
  const without = few.length >= TOL_WRONG && !rng.bool(RARE_SHARE);
  const [kept, candidates] = without ? [usual, few] : [wrong, all];
  if (candidates.length === TOL_WRONG) return { ...answer, wrong: candidates } as AnswerSpec;
  const values: readonly unknown[] = [answer.correct, ...candidates.map((item) => item.value)];
  const texts = values.map((value) => textOf(answer, value));
  const numbers = answer.kind === "number" ? values.map((value) => evaluate(value as Expr)) : answer.kind === "choice" ? plainValues(texts) : null;
  const chosen = chooseWrongs(texts, numbers, kept.length, rng).map((k) => candidates[k - 1] as ExpectedWrong<unknown>);
  // I valori restano del tipo della risposta: vengono tutti da lei.
  return { ...answer, wrong: chosen } as AnswerSpec;
}

/** I codici di una sbagliata prevista: uno, o due per chi fa due errori insieme. */
export const codesOf = (wrong: { readonly error: ErrorCode; readonly also?: ErrorCode }): ErrorCode[] => (wrong.also ? [wrong.error, wrong.also] : [wrong.error]);
