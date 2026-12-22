// Età di due persone (a volte con una terza) per i problemi di V1.M15.A06: ogni frase del testo è un dato
// (`AgeFact`), con il suo testo, la sua equazione e la sua verità su tre età qualsiasi. Se due frasi bastano per
// trovare le età, o solo la loro somma o la loro differenza, lo decide l'elenco dei casi possibili, non chi scrive.

import type { GeneratorContext } from "../../esercizi";

type Rng_ = GeneratorContext["rng"];

/** Una frase sulle età: `when` sono gli anni da oggi (−3 = 3 anni fa). A e B sono i due di cui si chiede, C è un terzo. */
export type AgeFact =
  /** La somma delle età di A e B. */
  | { readonly kind: "sum"; readonly when: number; readonly total: number }
  /** A ha d anni più di B; con `birth` la frase parla della nascita di B, con `until` del giorno in cui A avrà quegli anni, altrimenti di `when`. */
  | { readonly kind: "diff"; readonly when: number; readonly d: number; readonly birth?: boolean; readonly until?: number }
  /** A ha k volte gli anni di B. */
  | { readonly kind: "ratio"; readonly when: number; readonly k: number }
  /** La somma delle due età è k volte quella di B: lo stesso che A = (k − 1)·B. */
  | { readonly kind: "sumTimes"; readonly k: number }
  | { readonly kind: "sumWith"; readonly who: Who; readonly total: number }
  /** `who` ha d anni più di C (con d negativo, C ne ha −d più di `who`). */
  | { readonly kind: "diffWith"; readonly who: Who; readonly d: number }
  | { readonly kind: "ratioWith"; readonly who: Who; readonly k: number }
  /** C ha k volte gli anni di B. */
  | { readonly kind: "ratioOf"; readonly k: number }
  | { readonly kind: "older"; readonly first: Who | "C"; readonly second: Who | "C" }
  | { readonly kind: "sumAll"; readonly total: number }
  /** La somma di A e B è k volte l'età di C. */
  | { readonly kind: "pairTimes"; readonly k: number };

export type Who = "A" | "B";
export type People = Readonly<Record<Who | "C", string>>;

const MULTIPLES: Readonly<Record<number, string>> = { 2: "il doppio", 3: "il triplo", 4: "il quadruplo", 5: "il quintuplo" };
export const multiple = (k: number): string => MULTIPLES[k] as string;

/** Vero se la frase vale per queste età; una frase sul passato vuole che le persone ci fossero già. */
export function factHolds(fact: AgeFact, a: number, b: number, c: number): boolean {
  const age = { A: a, B: b, C: c };
  switch (fact.kind) {
    case "sum":
      return a + fact.when >= 0 && b + fact.when >= 0 && a + fact.when + (b + fact.when) === fact.total;
    case "diff":
      return b + fact.when >= 0 && a - b === fact.d && (fact.until === undefined || a < fact.until);
    case "ratio":
      return b + fact.when > 0 && a + fact.when === fact.k * (b + fact.when);
    case "sumTimes":
      return a + b === fact.k * b;
    case "sumWith":
      return age[fact.who] + c === fact.total;
    case "diffWith":
      return age[fact.who] === c + fact.d;
    case "ratioWith":
      return age[fact.who] === fact.k * c;
    case "ratioOf":
      return c === fact.k * b;
    case "older":
      return age[fact.first] > age[fact.second];
    case "sumAll":
      return a + b + c === fact.total;
    case "pairTimes":
      return a + b === fact.k * c;
  }
}

export const usesThird = (facts: readonly AgeFact[]): boolean => facts.some((f) => !["sum", "diff", "ratio", "sumTimes"].includes(f.kind));

/** L'età di C che una frase impone, note le altre due; null se la frase non la fissa. */
function thirdAge(fact: AgeFact, a: number, b: number): number | null {
  switch (fact.kind) {
    case "sum":
    case "diff":
    case "ratio":
    case "sumTimes":
    case "older":
      return null;
    case "sumWith":
      return fact.total - (fact.who === "A" ? a : b);
    case "diffWith":
      return (fact.who === "A" ? a : b) - fact.d;
    case "ratioWith":
      return (fact.who === "A" ? a : b) / fact.k;
    case "ratioOf":
      return fact.k * b;
    case "sumAll":
      return fact.total - a - b;
    case "pairTimes":
      return (a + b) / fact.k;
  }
}

/** Le coppie di età (A; B), intere da 1 a `max`, che rendono vere tutte le frasi. */
export function possibleAges(facts: readonly AgeFact[], max = 60): (readonly [number, number])[] {
  const pairs: (readonly [number, number])[] = [];
  const third = usesThird(facts);
  for (let a = 1; a <= max; a++) {
    for (let b = 1; b <= max; b++) {
      const fixed = facts.map((fact) => thirdAge(fact, a, b)).find((c) => c !== null) ?? null;
      const cs = !third ? [0] : fixed !== null ? [fixed] : Array.from({ length: max }, (_, i) => i + 1);
      if (cs.some((c) => (!third || (Number.isInteger(c) && c >= 1)) && facts.every((fact) => factHolds(fact, a, b, c)))) pairs.push([a, b]);
    }
  }
  return pairs;
}

/** Che cosa si può dedurre: tutte e due le età, la differenza, la somma, solo chi ha più anni, niente. */
export type Deducible = "ages" | "difference" | "sum" | "older" | "nothing";

/** Le quattro informazioni che possono seguire dalle frasi. */
export interface Knowledge {
  readonly ages: boolean;
  readonly sum: boolean;
  readonly difference: boolean;
  readonly older: boolean;
}

/** Che cosa è uguale in tutti i casi possibili. */
export function knowledgeOf(pairs: readonly (readonly [number, number])[]): Knowledge {
  const same = (f: (a: number, b: number) => number): boolean => new Set(pairs.map(([a, b]) => f(a, b))).size === 1;
  return { ages: pairs.length === 1, sum: same((a, b) => a + b), difference: same((a, b) => a - b), older: same((a, b) => Math.sign(a - b)) };
}

// ───────────────────────────── i testi ─────────────────────────────

export const years = (n: number): string => `$${Math.abs(n)}$ anni`;
/** «oggi», «tra $3$ anni», «$3$ anni fa». */
export const moment = (when: number): string => (when === 0 ? "oggi" : when > 0 ? `tra ${years(when)}` : `${years(when)} fa`);
const WORDS = ["", "un", "due", "tre", "quattro", "cinque", "sei", "sette", "otto", "nove", "dieci", "undici", "dodici", "tredici", "quattordici", "quindici", "sedici", "diciassette", "diciotto", "diciannove", "venti"] as const;
/** Il momento all'inizio di una frase: «Otto anni fa» in lettere, perché «la somma è 55. 8 anni fa…» si legge 55,8. */
export const startMoment = (when: number): string => upper(when < 0 ? `${WORDS[-when]} anni fa` : moment(when));
const has = (when: number): string => (when === 0 ? "ha" : when > 0 ? "avrà" : "aveva");
const is = (when: number): string => (when === 0 ? "è" : when > 0 ? "sarà" : "era");
export const upper = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

/** La frase del testo, senza il punto finale. */
export function factText(fact: AgeFact, { A, B, C }: People): string {
  const name = { A, B, C };
  switch (fact.kind) {
    case "sum":
      return `${startMoment(fact.when)} la somma delle età di ${A} e di ${B} ${is(fact.when)} $${fact.total}$`;
    case "diff":
      if (fact.birth) return `Alla nascita di ${B}, ${A} aveva ${years(fact.d)}`;
      if (fact.until !== undefined) return `Quando ${A} avrà ${years(fact.until)}, ${B} ne avrà $${fact.until - fact.d}$`;
      return fact.when === 0 ? `${A} ha ${years(fact.d)} più di ${B}` : fact.when > 0 ? `${startMoment(fact.when)} ${B} avrà ${years(fact.d)} meno di ${A}` : `${startMoment(fact.when)} ${A} aveva ${years(fact.d)} più di ${B}`;
    case "ratio":
      return `${startMoment(fact.when)} ${A} ${has(fact.when)} ${multiple(fact.k)} degli anni di ${B}`;
    case "sumTimes":
      return `La somma delle due età è ${multiple(fact.k)} degli anni di ${B}`;
    case "sumWith":
      return `La somma delle età di ${name[fact.who]} e di ${C} è $${fact.total}$`;
    case "diffWith":
      return fact.d > 0 ? `${name[fact.who]} ha ${years(fact.d)} più di ${C}` : `${C} ha ${years(fact.d)} più di ${name[fact.who]}`;
    case "ratioWith":
      return `${name[fact.who]} ha ${multiple(fact.k)} degli anni di ${C}`;
    case "ratioOf":
      return `${C} ha ${multiple(fact.k)} degli anni di ${B}`;
    case "older":
      return `${name[fact.first]} ha più anni di ${name[fact.second]}`;
    case "sumAll":
      return `La somma delle età di ${A}, ${B} e ${C} è $${fact.total}$`;
    case "pairTimes":
      return `La somma delle età di ${A} e di ${B} è ${multiple(fact.k)} degli anni di ${C}`;
  }
}

/** Le due frasi una dopo l'altra: «Oggi Marco ha il quadruplo degli anni di Luca; tra 2 anni ne avrà il triplo.» */
export function factsText([first, second]: readonly [AgeFact, AgeFact], people: People): string {
  if (first.kind === "ratio" && second.kind === "ratio") return `${factText(first, people)}; ${moment(second.when)} ne ${has(second.when)} ${multiple(second.k)}.`;
  if (first.kind === "sum" && second.kind === "sum") return `${factText(first, people)}. ${startMoment(second.when)} la somma ${is(second.when)} $${second.total}$.`;
  return `${factText(first, people)}. ${factText(second, people)}.`;
}

const signed = (n: number): string => (n === 0 ? "" : n > 0 ? ` + ${n}` : ` - ${-n}`);
/** kB + c, con il coefficiente 1 e lo zero nascosti. */
export const lineLatex = (k: number, letter: string, c: number): string => `${k === 1 ? "" : k}${letter}${signed(c)}`;

/** La frase tradotta in un'equazione sulle età di oggi, con i passaggi. */
export function factEquation(fact: AgeFact, { A, B, C }: People): string {
  const l = { A: A.charAt(0), B: B.charAt(0), C: C.charAt(0) };
  switch (fact.kind) {
    case "sum": {
      const { when: t, total } = fact;
      if (t === 0) return `$${l.A} + ${l.B} = ${total}$`;
      return `${moment(t)} $(${l.A}${signed(t)}) + (${l.B}${signed(t)}) = ${total}$, cioè $${l.A} + ${l.B} = ${total}${signed(-2 * t)} = ${total - 2 * t}$`;
    }
    case "diff":
      if (fact.until !== undefined) return `la differenza tra due età è la stessa in ogni momento, e qui è $${fact.until} - ${fact.until - fact.d} = ${fact.d}$: $${l.A} = ${l.B} + ${fact.d}$`;
      return `$${l.A} = ${l.B} + ${fact.d}$${fact.when === 0 && !fact.birth ? "" : " (la differenza tra due età è la stessa in ogni momento)"}`;
    case "ratio": {
      const { when: t, k } = fact;
      if (t === 0) return `$${l.A} = ${k}${l.B}$`;
      return `${moment(t)} $${l.A}${signed(t)} = ${k}(${l.B}${signed(t)})$, cioè $${l.A} = ${k}${l.B}${signed(k * t)}${signed(-t)} = ${lineLatex(k, l.B, (k - 1) * t)}$`;
    }
    case "sumTimes":
      return `$${l.A} + ${l.B} = ${fact.k}${l.B}$, cioè $${l.A} = ${fact.k - 1}${l.B}$`;
    case "sumWith":
      return `$${l[fact.who]} + ${l.C} = ${fact.total}$`;
    case "diffWith":
      return fact.d > 0 ? `$${l[fact.who]} = ${l.C} + ${fact.d}$` : `$${l.C} = ${l[fact.who]} + ${-fact.d}$`;
    case "ratioWith":
      return `$${l[fact.who]} = ${fact.k}${l.C}$`;
    case "ratioOf":
      return `$${l.C} = ${fact.k}${l.B}$`;
    case "older":
      return `$${l[fact.first]} > ${l[fact.second]}$`;
    case "sumAll":
      return `$${l.A} + ${l.B} + ${l.C} = ${fact.total}$`;
    case "pairTimes":
      return `$${l.A} + ${l.B} = ${fact.k}${l.C}$`;
  }
}

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

/** Nomi con iniziali diverse: l'iniziale è l'incognita. */
const PAIRS = [["Marco", "Luca"], ["Anna", "Sara"], ["Paolo", "Giulia"], ["Franco", "Bruno"], ["Teresa", "Davide"], ["Rita", "Nicola"], ["Vera", "Hassan"], ["Gianni", "Marta"]] as const;
const THIRDS = ["Carla", "Ugo", "Zoe"] as const;

export function drawPeople(rng: Rng_): People {
  const [A, B] = rng.pick(PAIRS);
  return { A, B, C: rng.pick(THIRDS) };
}

/** Due frasi che insieme fissano le due età di oggi. */
export interface AgePair {
  readonly facts: readonly [AgeFact, AgeFact];
  readonly a: number;
  readonly b: number;
}

/** Quali frasi si mettono insieme. */
export type AgeCombo = "sum+diff" | "sum+ratio" | "diff+ratio" | "ratio+ratio";

const drawDiff = (rng: Rng_, a: number, d: number, plain: boolean): AgeFact => {
  const style = plain ? 0 : rng.int(0, 5);
  if (style > 3) return { kind: "diff", when: 0, d, until: a + rng.int(3, 20) };
  return style === 1 ? { kind: "diff", when: 0, d, birth: true } : { kind: "diff", when: style === 0 ? 0 : style === 2 ? rng.int(2, 9) : -rng.int(2, 5), d };
};
const drawMoment = (rng: Rng_): number => (rng.bool() ? rng.int(2, 12) : -rng.int(2, 8));

/** Prima le età, poi le frasi. null se con questi numeri non vengono età credibili. `plain`: la prima frase parla di oggi. */
export function drawAgePair(rng: Rng_, combo: AgeCombo, plain: boolean): AgePair | null {
  const credible = (a: number, b: number, ...whens: number[]): boolean => b >= 3 && a > b && a - b <= 48 && a <= 84 && whens.every((t) => b + t >= 1);
  switch (combo) {
    case "sum+diff": {
      const [b, d, t] = [rng.int(5, 40), rng.int(2, 30), drawMoment(rng)];
      const diff = drawDiff(rng, b + d, d, plain);
      return credible(b + d, b, t, diff.kind === "diff" ? diff.when : 0) ? { facts: [{ kind: "sum", when: t, total: 2 * b + d + 2 * t }, diff], a: b + d, b } : null;
    }
    case "sum+ratio": {
      const [k, t1, t2] = [rng.int(2, 4), plain ? 0 : drawMoment(rng), drawMoment(rng)];
      const then = rng.int(3, 24);
      const [a, b] = [k * then - t2, then - t2];
      return t1 !== t2 && credible(a, b, t1, t2) ? { facts: [{ kind: "sum", when: t1, total: a + b + 2 * t1 }, { kind: "ratio", when: t2, k }], a, b } : null;
    }
    case "diff+ratio": {
      const [k, t] = [rng.int(2, 5), drawMoment(rng)];
      const then = rng.int(3, 24);
      const [a, b] = [k * then - t, then - t];
      const diff = drawDiff(rng, a, a - b, plain);
      return credible(a, b, t, diff.kind === "diff" ? diff.when : 0) ? { facts: [diff, { kind: "ratio", when: t, k }], a, b } : null;
    }
    case "ratio+ratio": {
      // Il rapporto scende con il tempo: prima k1, poi k2 < k1.
      const [k2, t] = [rng.int(2, 4), plain ? 0 : -rng.int(2, 8)];
      const k1 = rng.int(k2 + 1, 5);
      const later = plain ? rng.int(2, 20) : rng.int(2, 16);
      const then = ((later - t) * (k2 - 1)) / (k1 - k2);
      const [a, b] = [k1 * then - t, then - t];
      const facts: readonly [AgeFact, AgeFact] = [{ kind: "ratio", when: t, k: k1 }, { kind: "ratio", when: later, k: k2 }];
      if (!Number.isInteger(then) || !credible(a, b, t)) return null;
      // Con la prima frase su oggi, la seconda può parlare del passato: si guarda la stessa storia dalla fine.
      if (!plain || rng.bool()) return { facts, a, b };
      return { facts: [{ kind: "ratio", when: 0, k: k2 }, { kind: "ratio", when: -later, k: k1 }], a: a + later, b: b + later };
    }
  }
}

/** Due frasi per cui si deduce proprio `what` e niente di più, con la frase che lo spiega. */
export function drawFacts(rng: Rng_, what: Exclude<Deducible, "ages">): { readonly facts: readonly [AgeFact, AgeFact]; readonly why: (p: People) => string } {
  const l = (name: string): string => name.charAt(0);
  switch (what) {
    case "difference":
      switch (rng.int(0, 3)) {
        case 0: {
          // Due frasi con numeri diversi: una sola parla della differenza in modo diretto.
          const d = rng.int(3, 28);
          const direct = rng.pick<AgeFact>([{ kind: "diff", when: 0, d }, { kind: "diff", when: 0, d, birth: true }, { kind: "diff", when: rng.int(2, 9), d }, { kind: "diff", when: -rng.int(2, 6), d }]);
          return { facts: rng.shuffle<AgeFact>([direct, { kind: "diff", when: 0, d, until: d + rng.int(24, 36) }]) as [AgeFact, AgeFact], why: ({ A, B }) => `Le due frasi danno la stessa equazione, $${l(A)} - ${l(B)} = ${d}$` };
        }
        case 1: {
          const c = rng.int(4, 12);
          const [x, y] = [c + rng.int(3, 24), c + rng.int(3, 24)];
          if (x === y) return drawFacts(rng, what);
          return { facts: [{ kind: "sumWith", who: "A", total: x }, { kind: "sumWith", who: "B", total: y }], why: ({ A, B, C }) => `Togliendo un'equazione dall'altra, $${l(C)}$ sparisce: $${l(A)} - ${l(B)} = ${x} - ${y} = ${x - y}$` };
        }
        case 2: {
          const [p, q] = rng.sample([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 2) as [number, number];
          return { facts: [{ kind: "diffWith", who: "A", d: p }, { kind: "diffWith", who: "B", d: q }], why: ({ A, B }) => `Le due età partono dallo stesso numero: $${l(A)} - ${l(B)} = ${p} - ${q} = ${p - q}$` };
        }
        default: {
          const [p, q] = [rng.int(2, 9), rng.int(2, 9)];
          return { facts: [{ kind: "diffWith", who: "A", d: p }, { kind: "diffWith", who: "B", d: -q }], why: ({ A, B }) => `Mettendo insieme le due frasi, $${l(A)} = ${l(B)} + ${q} + ${p}$, cioè $${l(A)} - ${l(B)} = ${p + q}$` };
        }
      }
    case "sum": {
      if (rng.int(0, 2) > 0) {
        const total = rng.int(16, 58);
        const [t1, t2] = rng.pick([[rng.int(2, 9), -rng.int(2, 6)], [-rng.int(2, 6), rng.int(2, 9)], [rng.int(2, 5), rng.int(6, 11)], [0, rng.int(2, 9)], [0, -rng.int(2, 6)]] as const);
        return { facts: [{ kind: "sum", when: t1, total: total + 2 * t1 }, { kind: "sum", when: t2, total: total + 2 * t2 }], why: ({ A, B }) => `Le due frasi danno la stessa equazione, $${l(A)} + ${l(B)} = ${total}$` };
      }
      const [k, c] = [rng.int(2, 4), rng.int(6, 16)];
      if (k * c > 58) return drawFacts(rng, what);
      return { facts: [{ kind: "sumAll", total: (k + 1) * c }, { kind: "pairTimes", k }], why: ({ A, B, C }) => `Al posto di $${l(A)} + ${l(B)}$ si mette $${k}${l(C)}$: $${k + 1}${l(C)} = ${(k + 1) * c}$, quindi $${l(C)} = ${c}$ e $${l(A)} + ${l(B)} = ${k * c}$` };
    }
    case "older":
      switch (rng.int(0, 4)) {
        case 0:
        case 1: {
          const k = rng.int(2, 4);
          const facts = rng.shuffle<AgeFact>([{ kind: "ratio", when: 0, k }, { kind: "sumTimes", k: k + 1 }]) as [AgeFact, AgeFact];
          return { facts, why: ({ A, B }) => `Le due frasi danno la stessa equazione, $${l(A)} = ${k}${l(B)}$: $${l(A)}$ è più grande di $${l(B)}$, ma la differenza $${k - 1 === 1 ? "" : k - 1}${l(B)}$ dipende da $${l(B)}$` };
        }
        case 2:
        case 3: {
          const [p, q] = [rng.int(2, 4), rng.int(2, 4)];
          return { facts: [{ kind: "ratioWith", who: "A", k: p }, { kind: "ratioOf", k: q }], why: ({ A, B }) => `Mettendo insieme le due frasi, $${l(A)} = ${p} \\cdot ${q}${l(B)} = ${p * q}${l(B)}$: $${l(A)}$ è più grande di $${l(B)}$, ma la differenza $${p * q - 1}${l(B)}$ dipende da $${l(B)}$` };
        }
        default:
          return { facts: rng.shuffle<AgeFact>([{ kind: "older", first: "A", second: "C" }, { kind: "older", first: "C", second: "B" }]) as [AgeFact, AgeFact], why: ({ A, B, C }) => `Mettendo insieme le due frasi, $${l(A)} > ${l(C)} > ${l(B)}$: si sa solo l'ordine` };
      }
    case "nothing":
      switch (rng.int(0, 4)) {
        case 0:
        case 1: {
          const [total, k] = [rng.int(24, 45), rng.int(2, 3)];
          return { facts: [{ kind: "sumWith", who: "A", total }, { kind: "ratioWith", who: "B", k }], why: ({ A, B, C }) => `$${l(A)} = ${total} - ${l(C)}$ e $${l(B)} = ${k}${l(C)}$: senza $${l(C)}$ non si va avanti` };
        }
        case 2:
        case 3: {
          const [d, k] = [rng.int(5, 20), rng.int(2, 3)];
          return { facts: [{ kind: "diffWith", who: "A", d }, { kind: "ratioWith", who: "B", k }], why: ({ A, B, C }) => `$${l(A)} = ${l(C)} + ${d}$ e $${l(B)} = ${k}${l(C)}$: senza $${l(C)}$ non si va avanti` };
        }
        default:
          return { facts: [{ kind: "older", first: "A", second: "C" }, { kind: "older", first: "B", second: "C" }], why: ({ A, B, C }) => `$${l(A)}$ e $${l(B)}$ sono tutti e due più grandi di $${l(C)}$: tra loro non si sa niente` };
      }
  }
}
