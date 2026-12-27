// V1.M15.A01.g1 — Deduzioni sui numeri: «quale deduzione è corretta?» (docs/COMPOSTI.md, sezione 3.3).
//
// La verità di un'affermazione non si scrive mai a mano. Ogni ipotesi porta con sé molte affermazioni possibili;
// per ognuna si provano i numeri (`comuni/integer-claims.ts`, `comuni/real-claims.ts`): se nessuno la smentisce è
// una deduzione corretta, altrimenti il controesempio finisce nella soluzione. Solo dopo si sceglie la giusta,
// estraendo prima la **forma della frase**, e poi le quattro sbagliate, di cui almeno una con la stessa forma
// (`comuni/deductions.ts`): così la giusta non si riconosce da com'è scritta.
//
// Livello 2: un'ipotesi su un numero naturale («n + 5 è multiplo di 12»), oppure la domanda al contrario, «quale
//   informazione basta per dedurre che n è multiplo di 12?».
// Livello 3: due interi legati da una relazione: 3a = 2b, ab multiplo di 10, a + b pari o multiplo di m, i resti
//   della divisione per m (esempio C12 di docs/COMPOSTI.md).
// Livello 4 «TOL»: numeri reali con segni, valori assoluti, radici e potenze («se x < 0, allora x − |x| < 0»;
//   «a < 3 e b ≤ 0, allora ab ≥ 3b»).
// Livello 5 «sfida», risposta scritta: quanti controesempi ha una deduzione, oppure per quali k «se k < x < k + 2,
//   allora x² < 9» vale per ogni x (o ha almeno un controesempio).
//
// Le ipotesi e le affermazioni dei livelli 2-4 sono in `comuni/deductions-integers.ts` e `deductions-reals.ts`, il
// livello 5 in `comuni/deductions-challenge.ts`. Errori: vedi `PART_OF`.
//
// Verifica: ipotesi e affermazioni si rileggono dal testo mostrato. Quelle sugli interi si provano su tutti i
// numeri fino a una soglia, quelle sui reali (lette con il parser dell'app) su altri punti; al livello 5 si
// contano i controesempi uno per uno, e per ogni k si prova la deduzione su una griglia di x.

import type { SkillCode } from "../../../codici";
import { defineGenerator, type AnswerSpec, type Exercise, type ExerciseDraft, type GeneratorContext, type Level } from "../../../esercizi";
import type { ErrorCode } from "../../../errori";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { chooseOptions, type ChosenQuestion } from "../../comuni/deductions";
import { inSet } from "../../comuni/inequalities";
import { holdsAt, readClaim } from "../../comuni/integer-claims";
import { challengeDraft, challengeModel, givenClaim, thesisSides, type ChallengeModel } from "../../comuni/deductions-challenge";
import { integerQuestion2, integerQuestion3 } from "../../comuni/deductions-integers";
import { checkRealTexts, realQuestion } from "../../comuni/deductions-reals";

type Rng_ = GeneratorContext["rng"];

/** L'abilità di base in cui nasce ogni errore. Un esempio preso per una dimostrazione è della strategia: porta a V1.M15.L01. */
const PART_OF: Partial<Record<ErrorCode, SkillCode>> = {
  "LOG.DIFFERENZA_INSIEMI": "V1.M01.A02",
  "LOG.NECESSARIA_SUFFICIENTE": "V1.M01.A05",
  "LOG.NEGAZIONE_PER_OGNI": "V1.M01.A07",
  "LOG.NEGAZIONE_DISUGUAGLIANZA": "V1.M01.A07",
  "LOG.INVERSA": "V1.M01.A08",
  "LOG.O_ESCLUSIVO": "V1.M01.A08",
  "CALC.CRITERIO_DIVISIBILITA": "V1.M02.A02",
  "CALC.RESTO_DIVISIONE": "V1.M02.A02",
  "ALG.COEFFICIENTE_INVERTITO": "V1.M05.A01",
  "ALG.RADICE_DEL_QUADRATO": "V1.M05.A07",
  "DISEQ.VERSO_NON_INVERTITO": "V1.M06.A01",
  "CALC.SEGNO_TRASPORTO": "V1.M06.A01",
  "DISEQ.ESTREMI": "V1.M06.A01",
  "CALC.REGOLA_SEGNI": "V1.M06.A03",
  "DISEQ.SECONDO_GRADO": "V1.M06.A03",
  "DISEQ.VALORE_ASSOLUTO": "V1.M06.A07",
  "ALG.VALORE_ASSOLUTO_CASO": "V1.M06.A07",
};

const withPart = <W extends { readonly error: ErrorCode }>(wrong: W): W & { part?: SkillCode } => {
  const part = PART_OF[wrong.error];
  return part === undefined ? wrong : { ...wrong, part };
};

// ───────────────────────────── costruzione ─────────────────────────────

const QUESTIONS = { 2: integerQuestion2, 3: integerQuestion3, 4: realQuestion } as const;

function buildQuestion(level: 2 | 3 | 4, rng: Rng_): ChosenQuestion {
  for (;;) {
    const chosen = chooseOptions(rng, QUESTIONS[level](rng));
    if (chosen) return chosen;
  }
}

type Model = { readonly kind: "question"; readonly question: ChosenQuestion } | { readonly kind: "challenge"; readonly challenge: ChallengeModel };

/** Un composto non ha il livello 1: chi lo chiedesse riceve il 2. */
function buildModel(level: Level, rng: Rng_): Model {
  if (level === 5) return { kind: "challenge", challenge: challengeModel(rng) };
  return { kind: "question", question: buildQuestion(level === 1 ? 2 : level, rng) };
}

const capital = (text: string): string => text.replace(/^./, (c) => c.toUpperCase());

function questionDraft({ prompt, given, hints, right, wrong }: ChosenQuestion): ExerciseDraft {
  return {
    prompt,
    // Un passaggio per ogni controesempio: i primi due sono l'ipotesi e la giusta.
    answer: { kind: "choice", correct: right.text, wrong: wrong.map((w, i) => withPart({ error: w.error as ErrorCode, value: w.text, step: 3 + i, ...(w.error === "CALC.CRITERIO_DIVISIBILITA" ? { note: w.why } : {}) })) },
    steps: [
      { text: given },
      { text: `**Passo 2. La risposta**: ${right.text}. ${capital(right.why)}.` },
      ...wrong.map((w, i) => ({ text: `${i === 0 ? "**Passo 3. I controesempi.** " : ""}${w.why}` })),
    ],
    hints,
  };
}

function draftOf(model: Model): ExerciseDraft {
  if (model.kind === "question") return questionDraft(model.question);
  const { answer, ...draft } = challengeDraft(model.challenge);
  const marked: AnswerSpec = answer.kind === "number" ? { ...answer, wrong: answer.wrong.map(withPart) } : { ...answer, wrong: answer.wrong.map(withPart) };
  return { ...draft, answer: marked };
}

// ───────────────────────────── verifica ─────────────────────────────

const optionTexts = (exercise: Exercise): string[] | null => (exercise.answer.kind === "choice" ? [exercise.answer.correct, ...exercise.answer.wrong.map((w) => w.value)] : null);

/** L'ipotesi riletta dal testo, come condizione sui numeri. */
function readHypothesis(prompt: string): ((a: number, b: number) => boolean) | null {
  const ratio = /interi positivi con \$(\d+)a = (\d+)b\$/.exec(prompt);
  if (ratio) return (a, b) => Number(ratio[1]) * a === Number(ratio[2]) * b;
  const remainders = /divisi per \$(\d+)\$, danno resto \$(\d+)\$ e \$(\d+)\$/.exec(prompt);
  if (remainders) return (a, b) => a % Number(remainders[1]) === Number(remainders[2]) && b % Number(remainders[1]) === Number(remainders[3]);
  const sentence = /interi positivi con (.+)\. Quale/.exec(prompt) ?? /sai che (.+)\. Quale/.exec(prompt) ?? /numero naturale (.+)\. Quale/.exec(prompt);
  const text = sentence?.[1] ?? "";
  // «con $ab$ multiplo di $10$», «con $a + b$ pari»: manca il verbo.
  const claim = readClaim(text) ?? readClaim(text.replace(/^(\$[^$]+\$) /, "$1 è "));
  return claim && ((a, b) => holdsAt(claim, a, b));
}

/** Interi: si prova ogni opzione su tutti i numeri fino a 2.000, o su tutte le coppie fino a 100. */
function checkIntegers(exercise: Exercise): boolean {
  const claims = optionTexts(exercise)?.map(readClaim);
  if (!claims) return false;
  const enough = /basta per dedurre che il numero naturale (.+)\?$/.exec(exercise.prompt);
  const target = enough && readClaim(enough[1] ?? "");
  const known = readHypothesis(exercise.prompt);
  const oneLetter = /numero naturale \$n\$/.test(exercise.prompt);
  const points: [number, number][] = oneLetter ? Array.from({ length: 2000 }, (_, i) => [i + 1, 0]) : Array.from({ length: 10_000 }, (_, i) => [(i % 100) + 1, Math.floor(i / 100) + 1]);
  const cases = target ? points : known ? points.filter(([a, b]) => known(a, b)) : [];
  if (cases.length === 0) return false;
  return claims.every((claim, i) => {
    if (!claim) return false;
    const sound = target ? cases.every(([n]) => !holdsAt(claim, n, 0) || holdsAt(target, n, 0)) : cases.every(([a, b]) => holdsAt(claim, a, b));
    return sound === (i === 0);
  });
}

/** Livello 5: si contano i controesempi, o si prova la deduzione per molti k e molti x. */
function checkChallenge(model: ChallengeModel, exercise: Exercise): boolean {
  const { answer } = exercise;
  if (model.kind === "count") {
    const claim = givenClaim(model);
    let count = 0;
    for (let n = 1; n <= model.top; n++) if (holdsAt(claim, n, 0) && n % model.thesis !== 0) count++;
    return answer.kind === "number" && answer.correct.kind === "num" && answer.correct.value.eq(count);
  }
  if (answer.kind !== "set" || answer.correct.kind !== "realset") return false;
  const { hypothesis: { low, high, closed }, thesis, ask } = model;
  const { inside, form } = thesis;
  const bound = Number(thesisSides(thesis).right.kind === "num" ? (thesisSides(thesis).right as { value: Rational }).value.n : 0n);
  // La tesi com'è scritta, senza passare dagli estremi u e v.
  const middle = (thesis.u + thesis.v) / 2;
  const left = (x: number): number => (form === "square" ? x * x : form === "abs" ? Math.abs(x - middle) : x * x - (thesis.u + thesis.v) * x + thesis.u * thesis.v);
  const holds = (x: number): boolean => (left(x) === bound ? thesis.closed : left(x) < bound === inside);
  const set = answer.correct;
  for (let i = -88; i <= 88; i++) {
    // Ogni quarto, e un punto subito dopo: gli estremi della risposta sono interi.
    for (const k of [i / 4, i / 4 + 1 / 64]) {
      let always = true;
      for (let j = 0; j <= 64 && always; j++) {
        if ((j === 0 || j === 64) && !closed) continue;
        always = holds(k + low + ((high - low) * j) / 64);
      }
      // Con l'ipotesi a estremi esclusi conta anche quello che succede vicinissimo agli estremi.
      if (!closed && always) always = holds(k + low + 2 ** -20) && holds(k + high - 2 ** -20);
      if ((always === (ask === "always")) !== inSet(set, Surd.from(Rational.of(Math.round(k * 64), 64)))) return false;
    }
  }
  return true;
}

export default defineGenerator({
  code: "V1.M15.A01.g1",
  skill: "V1.M15.A01",
  lesson: "V1.M15.L01",
  title: "Deduzioni sui numeri",
  levels: [2, 3, 4, 5],
  parts: ["V1.M01.A02", "V1.M01.A05", "V1.M01.A07", "V1.M01.A08", "V1.M02.A02", "V1.M05.A01", "V1.M05.A07", "V1.M06.A01", "V1.M06.A03", "V1.M06.A07"],
  errors: [
    "LOG.DA_UN_ESEMPIO", "LOG.INVERSA", "LOG.NECESSARIA_SUFFICIENTE", "LOG.O_ESCLUSIVO", "LOG.DIFFERENZA_INSIEMI", "LOG.NEGAZIONE_PER_OGNI",
    "LOG.NEGAZIONE_DISUGUAGLIANZA", "CALC.CRITERIO_DIVISIBILITA", "CALC.RESTO_DIVISIONE", "CALC.REGOLA_SEGNI", "CALC.SEGNO_TRASPORTO",
    "ALG.COEFFICIENTE_INVERTITO", "ALG.RADICE_DEL_QUADRATO", "ALG.VALORE_ASSOLUTO_CASO", "DISEQ.VERSO_NON_INVERTITO", "DISEQ.ESTREMI",
    "DISEQ.SECONDO_GRADO", "DISEQ.VALORE_ASSOLUTO", "LOG.ALTRA_DOMANDA",
  ],
  limits: { maxInteger: 100, maxDenominator: 1 },
  generate({ level, rng }) {
    return draftOf(buildModel(level, rng));
  },
  verify(exercise: Exercise) {
    if (exercise.level === 2 || exercise.level === 3) return checkIntegers(exercise);
    const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
    if (model.kind === "challenge") return checkChallenge(model.challenge, exercise);
    const { right, wrong } = model.question;
    return optionTexts(exercise)?.join("|") === [right, ...wrong].map((o) => o.text).join("|") && checkRealTexts(exercise.prompt, [right, ...wrong].map((o) => o.text));
  },
});
