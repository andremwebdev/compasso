// V1.M01.A05.g1 — Condizione necessaria, sufficiente: riconoscere quale delle due.
//
// Scelta multipla con le quattro risposte possibili («sufficiente ma non necessaria», «necessaria ma
// non sufficiente», «necessaria e sufficiente», «né necessaria né sufficiente»). All'indietro: si
// costruiscono due condizioni con «forte ⇒ debole» vera e il viceversa falso (`implicationPair`), poi
// si decide quale delle due mettere per prima. Se la prima è la forte, è sufficiente ma non necessaria;
// se è la debole, è necessaria ma non sufficiente. Un esercizio su cinque ha due condizioni equivalenti
// («multiplo di 12» e «multiplo di 3 e di 4»), uno su sette due condizioni che non si comportano: così
// tutte e quattro le risposte a volte sono quella giusta (docs/controllo, D01-06). Le opzioni sbagliate:
// - LOG.NECESSARIA_SUFFICIENTE: «necessaria» e «sufficiente» scambiate (anche «né… né…», di chi prova
//   l'implicazione nel verso sbagliato e non la trova);
// - LOG.INVERSA: «necessaria e sufficiente», di chi dà per vero anche il viceversa.
//
// Livello 1: multipli («multiplo di 12» e «multiplo di 4», «multiplo di 6» e «pari»).
// Livello 2: disuguaglianze tra naturali («n > 15» e «n > 7»), ultime cifre e multipli.
// Livello 3: numeri reali con i quadrati («x > 3» e «x² > 9», «x = −2» e «x² = 4») e condizioni negate
//   («n è dispari» e «n non è multiplo di 4»).
//
// Verifica: decide le due implicazioni provando i numeri uno per uno (`checkImplication`) e ne ricava
// la risposta giusta.

import { defineGenerator, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type Level } from "../../../esercizi";
import { Rng } from "../../../motore/random/rng";
import { checkImplication, domainText, equivalentPair, implicationPair, unrelatedPair, type Condition, type Domain, type PairFamily } from "../../comuni/conditions";
import { basicLevel, type BasicLevel } from "../../comuni/levels";

type Rng_ = GeneratorContext["rng"];

const LABELS = "LOG.NECESSARIA_SUFFICIENTE";
const CONVERSE = "LOG.INVERSA";

const SUFFICIENT = "sufficiente ma non necessaria.";
const NECESSARY = "necessaria ma non sufficiente.";
const BOTH = "necessaria e sufficiente.";
const NEITHER = "né necessaria né sufficiente.";

const VERDICTS = [SUFFICIENT, NECESSARY, BOTH, NEITHER] as const;
type Verdict = (typeof VERDICTS)[number];

interface Model {
  readonly domain: Domain;
  readonly first: Condition;
  readonly second: Condition;
  /** Che cosa è la prima condizione per la seconda. */
  readonly verdict: Verdict;
}

const FAMILIES: Record<BasicLevel, readonly PairFamily[]> = {
  1: ["multiples", "multiples", "even"],
  2: ["thresholds", "thresholds", "multiples", "multiples", "digits"],
  3: ["squares", "squares", "negated"],
};

function buildModel(level: Level, rng: Rng_): Model {
  const pair = implicationPair(rng, rng.pick(FAMILIES[basicLevel(level)]));
  const strongFirst = rng.bool();
  // Un'estrazione a parte: gli altri esercizi restano quelli di prima.
  const other = rng.fork("altri verdetti");
  const chance = other.next();
  if (chance < 0.34) {
    const verdict = chance < 0.2 ? BOTH : NEITHER;
    const { domain, first, second } = (verdict === BOTH ? equivalentPair : unrelatedPair)(other, basicLevel(level));
    return other.bool() ? { domain, first, second, verdict } : { domain, first: second, second: first, verdict };
  }
  return strongFirst ? { domain: pair.domain, first: pair.strong, second: pair.weak, verdict: SUFFICIENT } : { domain: pair.domain, first: pair.weak, second: pair.strong, verdict: NECESSARY };
}

/** Le spiegazioni che quelle del catalogo non danno: lì i due versi non valgono tutti e due, o nessuno. */
const NOTES: Partial<Record<Verdict, string>> = {
  [BOTH]: "Hai guardato un verso solo. Qui valgono tutti e due: la prima condizione comporta la seconda, e la seconda comporta la prima. Quando succede, ognuna è necessaria **e** sufficiente per l'altra («se e solo se»).",
  [NEITHER]: "Per ogni verso basta un controesempio, e qui ci sono tutti e due: un numero che verifica la prima condizione ma non la seconda, e uno che verifica la seconda ma non la prima. Nessuna delle due comporta l'altra.",
};

/** Gli errori delle altre tre risposte. */
function wrongsOf(verdict: Verdict): ExpectedWrong<string>[] {
  const note = NOTES[verdict];
  // Prima le due che si scambiano, poi il doppio verso, poi «né… né…».
  const order: readonly Verdict[] = verdict === SUFFICIENT ? [NECESSARY, BOTH, NEITHER] : verdict === NECESSARY ? [SUFFICIENT, BOTH, NEITHER] : verdict === BOTH ? [SUFFICIENT, NECESSARY, NEITHER] : [BOTH, SUFFICIENT, NECESSARY];
  return order.map((value) => ({ error: value === BOTH ? CONVERSE : LABELS, value, ...(note === undefined ? {} : { note }) }));
}

function draftOf({ domain, first, second, verdict }: Model): ExerciseDraft {
  // Si parte dal verso vero, se ce n'è uno solo.
  const [strong, weak] = verdict === NECESSARY ? [second, first] : [first, second];
  const answers = (from: Condition, to: Condition, link: string): string => (checkImplication(domain, from.holds, to.holds) ? "è vero" : `è falso${link} ${counterexample(domain, from, to)}`);
  const conclusion =
    verdict === BOTH
      ? `Valgono tutti e due i versi: «${first.text}» comporta l'altra condizione, quindi è sufficiente, e ne è comportata, quindi è necessaria. È ${verdict}`
      : verdict === NEITHER
        ? `Non vale nessuno dei due versi: «${first.text}» non comporta l'altra condizione, quindi non è sufficiente, e non ne è comportata, quindi non è necessaria. È ${verdict}`
        : `In «${strong.text} $\\Rightarrow$ ${weak.text}» l'ipotesi è condizione sufficiente e la tesi è condizione necessaria. La condizione «${first.text}» è ${verdict === SUFFICIENT ? "l'ipotesi" : "la tesi"}, e il viceversa non vale: è ${verdict}`;
  return {
    prompt: `Per ${domainText(domain)}, la condizione «${first.text}» è, per la condizione «${second.text}», una condizione:`,
    answer: { kind: "choice", correct: verdict, wrong: wrongsOf(verdict) },
    steps: [
      { text: `**Passo 1.** Se ${strong.text}, allora ${weak.text}: ${answers(strong, weak, ", perché")}.` },
      { text: `**Passo 2.** Il viceversa, «se ${weak.text}, allora ${strong.text}», ${answers(weak, strong, ":")}.` },
      { text: `**Passo 3.** ${conclusion}` },
    ],
    hints: [
      "Scrivi l'implicazione nei due versi, «se prima allora seconda» e «se seconda allora prima»: quali sono vere?",
      "In $A \\Rightarrow B$ vera, $A$ è sufficiente per $B$ e $B$ è necessaria per $A$. Per mostrare che un verso è falso basta un numero.",
    ],
  };
}

/** Un numero che rende vera la prima condizione e falsa la seconda, scritto nel testo. */
function counterexample(domain: Domain, from: Condition, to: Condition): string {
  const candidates = domain === "natural" ? Array.from({ length: 3001 }, (_, i) => i) : Array.from({ length: 81 }, (_, i) => (i % 2 === 0 ? i / 2 : -(i + 1) / 2));
  const breaks = (v: number): boolean => from.holds(v) && !to.holds(v);
  const value = candidates.find((v) => breaks(v) && v !== 0) ?? candidates.find(breaks);
  if (value === undefined) throw new Error("nessun controesempio");
  return `per $${domain === "natural" ? "n" : "x"} = ${value}$ la prima è vera e la seconda no`;
}

function verifyModel({ domain, first, second }: Model, exercise: Exercise): boolean {
  const sufficient = checkImplication(domain, first.holds, second.holds);
  const necessary = checkImplication(domain, second.holds, first.holds);
  const expected = sufficient && necessary ? BOTH : sufficient ? SUFFICIENT : necessary ? NECESSARY : NEITHER;
  return exercise.answer.kind === "choice" && exercise.answer.correct === expected;
}

export default defineGenerator({
  code: "V1.M01.A05.g1",
  skill: "V1.M01.A05",
  lesson: "V1.M01.L05",
  title: "Condizioni necessarie e sufficienti",
  levels: [1, 2, 3],
  errors: [LABELS, CONVERSE],
  limits: { maxInteger: 100, maxDenominator: 1 },
  generate({ level, rng }) {
    return draftOf(buildModel(level, rng));
  },
  verify(exercise: Exercise) {
    return verifyModel(buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed)), exercise);
  },
});
