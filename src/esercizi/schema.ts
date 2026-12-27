// Schema dei generatori e degli esercizi (specifica, sezioni 4 e 7), tradotto in tipi.
//
// Un generatore che non rispetta lo schema non compila: è la rete di sicurezza per i molti modelli
// che scriveranno generatori. Le regole che i tipi non possono esprimere le controlla
// generateExercise (generate.ts) a ogni esercizio e, più a fondo, la verifica automatica.

import type { GeneratorCode, LessonCode, SkillCode } from "../codici";
import type { ErrorCode, UNCLASSIFIED } from "../errori";
import type { LimitValue } from "../motore/calculus/limit";
import type { Expr } from "../motore/expr/types";
import type { FormConstraint } from "../motore/form/constraints";
import type { Matrix } from "../motore/linalg/matrix";
import type { Rng } from "../motore/random/rng";
import type { SolutionSet } from "../motore/sets/types";

/** Testo in Markdown con le formule in LaTeX tra $...$ (in riga) o $$...$$ (a centro pagina). */
export type RichText = string;

/**
 * Livelli di difficoltà, uguali per tutti i generatori:
 * 1 = applicazione diretta, numeri semplici, uno o due passaggi;
 * 2 = livello tipico di verifica, più passaggi;
 * 3 = casi particolari, parametri, più tecniche insieme, livello d'esame;
 * 4 = «TOL»: un quesito del TOL, sempre mostrato come scelta multipla a 5 opzioni;
 * 5 = «sfida»: oltre il TOL, sempre a risposta scritta.
 * I livelli 4 e 5 sono facoltativi (docs/COMPOSTI.md, sezione 2). Il livello finisce nel registro dei
 * tentativi: aggiungerne uno cambia il formato dei dati (DATA_VERSION in src/dati/types.ts).
 */
export type Level = 1 | 2 | 3 | 4 | 5;

/** Tutti i livelli, dal più basso. */
export const LEVELS: readonly Level[] = [1, 2, 3, 4, 5];

/** Dal livello 4 ogni esercizio ha almeno quattro risposte sbagliate previste: cinque opzioni, come al TOL. */
export const TOL_LEVEL: Level = 4;
export const TOL_WRONG = 4;

/** Una risposta sbagliata prevista: il risultato che si ottiene facendo un errore tipico preciso. */
export interface ExpectedWrong<V> {
  /** L'errore tipico che produce questa risposta. Deve essere tra quelli dichiarati dal generatore. */
  readonly error: ErrorCode;
  readonly value: V;
  /**
   * In un esercizio composto, l'abilità del pezzo in cui nasce l'errore: una di quelle in `parts` del
   * generatore. L'app rimanda alla sua lezione.
   */
  readonly part?: SkillCode;
  /** Il passaggio della soluzione in cui nasce l'errore, contato da 1 come lo vede Andrea. */
  readonly step?: number;
  /** Il secondo errore, se questa è la risposta di chi ne fa due insieme (livello 4, tol-options.ts). */
  readonly also?: ErrorCode;
  /**
   * La spiegazione scritta per questo caso, al posto di quella del catalogo (che resta per il nome). Serve
   * quando il testo del catalogo, scritto per la situazione più frequente, qui parlerebbe d'altro.
   */
  readonly note?: RichText;
  /**
   * Vero per un'opzione che in questo generatore non è mai quella giusta («non si può dire», l'insieme vuoto):
   * se ci fosse sempre si imparerebbe a scartarla, quindi al livello 4 si mostra solo ogni tanto.
   */
  readonly rare?: true;
}

// ───────────────────────────── tipi di risposta ─────────────────────────────

/** Scelta multipla «pura»: le opzioni sono testi. Le sbagliate sono 3 o 4 (4 o 5 opzioni in tutto). */
export interface ChoiceAnswer {
  readonly kind: "choice";
  readonly correct: RichText;
  readonly wrong: readonly ExpectedWrong<RichText>[];
}

/** Come si valuta una risposta numerica. */
export type EvaluationMode =
  /** Forma esatta (il caso normale): 1,414 non è √2. */
  | { readonly kind: "exact" }
  /** Approssimazione: si accetta uno scarto fino a `tolerance`. Il testo dell'esercizio deve dirlo. */
  | { readonly kind: "approx"; readonly tolerance: number };

export const exact: EvaluationMode = { kind: "exact" };
/** approx(0.005) per «arrotonda a due decimali». */
export const approx = (tolerance: number): EvaluationMode => ({ kind: "approx", tolerance });

/** Un numero: un'espressione costante (intero, frazione, radicale, multiplo di π…). */
export interface NumberAnswer {
  readonly kind: "number";
  readonly correct: Expr;
  readonly wrong: readonly ExpectedWrong<Expr>[];
  readonly mode: EvaluationMode;
  /** Vincoli di forma, se il testo li chiede («riduci ai minimi termini», «razionalizza»). */
  readonly form?: readonly FormConstraint[];
  /** Vero se la risposta è un numero complesso: la lettera i è l'unità immaginaria. */
  readonly complex?: boolean;
  /**
   * L'unità è già nella domanda, e il simbolo si può scrivere o no: «Che percentuale…?» accetta 12 e 12%
   * (`correct` è il numero, 12), «Quanto misura β in gradi?» accetta 30° e 30 (`correct` è 30°). Dove il
   * testo chiede il simbolo del grado non si mette: lì il numero da solo è TRIG.GRADI_RADIANTI.
   */
  readonly unit?: "percent" | "degrees";
  /** Vero se il testo permette il decimale («come frazione o come decimale») e `correct` è una frazione. */
  readonly decimals?: boolean;
}

/** Un'espressione con lettere: si valuta per equivalenza, più gli eventuali vincoli di forma. */
export interface ExpressionAnswer {
  readonly kind: "expression";
  readonly correct: Expr;
  readonly wrong: readonly ExpectedWrong<Expr>[];
  /** Vincoli di forma, se il testo li chiede («scomponi», «sviluppa»). Senza vincoli vale qualunque forma equivalente. */
  readonly form?: readonly FormConstraint[];
  readonly complex?: boolean;
  /**
   * Controllo speciale, quando l'equivalenza con `correct` non basta a dire se la risposta scritta è
   * giusta: una primitiva (vale qualunque costante abbia) o la soluzione di un'equazione differenziale
   * (vale se risolve l'equazione, con il numero giusto di costanti e le condizioni iniziali).
   * `correct` resta la scrittura mostrata ad Andrea e deve superare lei stessa il controllo.
   * Con un controllo speciale i vincoli di forma non si usano.
   */
  readonly check?: ExpressionCheck;
  /**
   * Vero se la risposta vale a meno del segno (MCD e mcm di polinomi): 6x(5 − x) è giusta quanto 6x(x − 5).
   * Il testo chiede che il numero davanti sia positivo: −6x(x − 5) è un errore di forma. Nemmeno le
   * risposte sbagliate previste possono essere uguali alla giusta a meno del segno (controllo 5).
   */
  readonly upToSign?: boolean;
}

/**
 * Primitiva (integrale indefinito): la risposta è giusta se la sua derivata è la funzione integranda
 * e contiene una costante arbitraria, comunque si chiami.
 */
export interface AntiderivativeCheck {
  readonly kind: "antiderivative";
  /** La funzione integranda, nella variabile `variable`. */
  readonly integrand: Expr;
  readonly variable: string;
  /** L'errore di chi scrive una primitiva giusta senza la costante arbitraria. */
  readonly missingConstant: ErrorCode;
  /**
   * L'errore di chi scrive una primitiva che esiste solo su una parte del dominio di `correct`
   * (ln x al posto di ln|x|). Se manca, quella risposta è accettata.
   */
  readonly smallerDomain?: ErrorCode;
}

/** I nomi delle lettere con cui un controllo «differentialEquation» scrive l'equazione: y, y′ e y″. */
export const ODE_SYMBOLS = { y: "y", first: "dy", second: "ddy" } as const;

/** Una condizione di Cauchy: y(at) = value (order 0) oppure y′(at) = value (order 1). */
export interface CauchyCondition {
  readonly order: 0 | 1;
  readonly at: Expr;
  readonly value: Expr;
}

/**
 * Soluzione di un'equazione differenziale: la risposta è giusta se, sostituita nell'equazione, la
 * rende vera, ha il numero richiesto di costanti arbitrarie indipendenti (comunque si chiamino) e
 * rispetta le condizioni di Cauchy.
 */
export interface DifferentialEquationCheck {
  readonly kind: "differentialEquation";
  /** La variabile indipendente (di solito x). */
  readonly variable: string;
  /** L'equazione `left = right`, scritta nelle lettere `variable` e ODE_SYMBOLS (y, y′, y″). */
  readonly left: Expr;
  readonly right: Expr;
  /** Quante costanti arbitrarie deve avere la risposta: l'ordine dell'equazione per l'integrale generale, 0 per un problema di Cauchy. */
  readonly constants: number;
  /** Le condizioni iniziali (nessuna per l'integrale generale). */
  readonly conditions: readonly CauchyCondition[];
  /** L'errore di chi dà una soluzione dell'equazione con il numero sbagliato di costanti arbitrarie. */
  readonly wrongConstants: ErrorCode;
  /** L'errore di chi dà una soluzione dell'equazione che non rispetta le condizioni iniziali. */
  readonly wrongConditions?: ErrorCode;
}

export type ExpressionCheck = AntiderivativeCheck | DifferentialEquationCheck;

/** Un intervallo o un insieme di soluzioni: si confronta per struttura (estremi, inclusione, periodo). */
export interface SetAnswer {
  readonly kind: "set";
  readonly correct: SolutionSet;
  readonly wrong: readonly ExpectedWrong<SolutionSet>[];
  /** La variabile di cui si cercano i valori (di solito x). */
  readonly variable: string;
  /**
   * Vero se il testo chiede l'insieme in forma canonica (intervalli in ordine, separati, già uniti
   * dove si toccano): [1; 2] ∪ [2; 3] al posto di [1; 3] è allora un errore di forma.
   */
  readonly canonicalForm?: boolean;
}

/** Il valore di un limite: un numero, +∞, −∞ oppure «non esiste». */
export interface LimitAnswer {
  readonly kind: "limit";
  readonly correct: LimitValue;
  readonly wrong: readonly ExpectedWrong<LimitValue>[];
}

/** Una matrice o un vettore: elemento per elemento, in forma esatta. */
export interface MatrixAnswer {
  readonly kind: "matrix";
  readonly correct: Matrix;
  readonly wrong: readonly ExpectedWrong<Matrix>[];
}

/** Vero o falso. */
export interface TrueFalseAnswer {
  readonly kind: "truefalse";
  readonly correct: boolean;
  /** L'errore tipico di chi risponde il contrario, se ce n'è uno preciso. */
  readonly error?: ErrorCode;
}

/** Riordino: gli elementi sono elencati nell'ordine giusto; l'app li mostra mescolati. */
export interface OrderingAnswer {
  readonly kind: "ordering";
  readonly items: readonly OrderingItem[];
  readonly error?: ErrorCode;
}

export interface OrderingItem {
  readonly content: RichText;
  /** Un elemento fisso resta al suo posto e non si può spostare. */
  readonly fixed?: boolean;
}

export type AnswerSpec =
  | ChoiceAnswer
  | NumberAnswer
  | ExpressionAnswer
  | SetAnswer
  | LimitAnswer
  | MatrixAnswer
  | TrueFalseAnswer
  | OrderingAnswer;

export type AnswerKind = AnswerSpec["kind"];

// ───────────────────────────── esercizio ─────────────────────────────

/** Un passaggio della soluzione. */
export interface SolutionStep {
  readonly text: RichText;
}

/** Quello che un generatore restituisce. */
export interface ExerciseDraft {
  /** Testo dell'esercizio. Deve rendere chiaro se serve la forma esatta o un'approssimazione, e quale forma è richiesta. */
  readonly prompt: RichText;
  /** Tipo di risposta, risposta giusta, risposte sbagliate previste, modalità di valutazione, vincoli di forma. */
  readonly answer: AnswerSpec;
  /** Passaggi della soluzione, almeno uno. */
  readonly steps: readonly SolutionStep[];
  /** Due indizi progressivi: il primo orienta, il secondo dice come cominciare. */
  readonly hints: readonly [RichText, RichText];
}

/** Un esercizio completo: la bozza del generatore più la sua identità (generatore, livello, seme). */
export interface Exercise extends ExerciseDraft {
  readonly generator: GeneratorCode;
  readonly level: Level;
  readonly seed: number;
}

// ───────────────────────────── generatore ─────────────────────────────

/** Quello che un generatore riceve. */
export interface GeneratorContext {
  readonly level: Level;
  readonly seed: number;
  /** Generatore casuale dell'esercizio: l'unica fonte di casualità ammessa. */
  readonly rng: Rng;
}

/** Limiti di «pulizia» dei numeri che compaiono nelle risposte: la verifica automatica li controlla. */
export interface CleanLimits {
  /** Valore assoluto massimo di numeratori e interi. */
  readonly maxInteger: number;
  /** Denominatore massimo delle frazioni. */
  readonly maxDenominator: number;
}

export interface GeneratorDefinition {
  /** Codice fisso del generatore: V1.M06.A04.g1. */
  readonly code: GeneratorCode;
  /** Abilità che allena: deve essere il codice del generatore senza «.g1». */
  readonly skill: SkillCode;
  /** Lezione di riferimento. */
  readonly lesson: LessonCode;
  /** Titolo breve dell'abilità, mostrato ad Andrea («Disequazioni fratte»). */
  readonly title: string;
  /** Livelli supportati. */
  readonly levels: readonly Level[];
  /**
   * Solo per un esercizio composto (docs/COMPOSTI.md, sezione 3.0): le abilità di base che combina.
   * Averle dichiarate è quello che rende «composto» un generatore: entra nelle scelte automatiche
   * dell'app solo dopo la sua lezione.
   */
  readonly parts?: readonly SkillCode[];
  /** Codici di errore che il generatore può produrre nelle risposte sbagliate previste. */
  readonly errors: readonly ErrorCode[];
  readonly limits: CleanLimits;
  /**
   * Costruisce l'esercizio all'indietro: prima la soluzione, poi l'esercizio intorno.
   * Deterministica: usa solo `rng`, mai Math.random né l'ora.
   */
  readonly generate: (context: GeneratorContext) => ExerciseDraft;
  /**
   * Verifica indipendente della risposta giusta, con una strada diversa da quella usata per
   * costruirla (sostituire le soluzioni, derivare la primitiva, controllare che A·x = b).
   * Restituisce true se è giusta. Usata dalla verifica automatica.
   */
  readonly verify?: (exercise: Exercise) => boolean;
}

// ───────────────────────────── risposta di Andrea e valutazione ─────────────────────────────

/** Quello che Andrea ha risposto. */
export type Response =
  /** Testo scritto con la tastiera matematica: per numero, espressione, insieme, limite. */
  | { readonly kind: "text"; readonly text: string }
  /** Opzione scelta: l'indice restituito da choiceOptions (0 è sempre la giusta, ma l'ordine mostrato è mescolato). */
  | { readonly kind: "choice"; readonly index: number }
  /** Griglia di caselle, per righe. */
  | { readonly kind: "matrix"; readonly cells: readonly (readonly string[])[] }
  | { readonly kind: "truefalse"; readonly value: boolean }
  /** L'ordine dato agli elementi: order[k] è l'indice (nell'elenco originale) dell'elemento messo al posto k. */
  | { readonly kind: "ordering"; readonly order: readonly number[] }
  /** «Non lo so». */
  | { readonly kind: "skip" };

/** Perché una risposta è sbagliata. */
export type WrongCause =
  /** Coincide con una risposta sbagliata prevista: errore tipico riconosciuto. */
  | "expected"
  /** Valore giusto ma scritto come decimale: FORMA.DECIMALE. */
  | "decimal"
  /** Equivalente ma non nella forma richiesta: FORMA.NON_RICHIESTA. */
  | "form"
  /** Nessuna corrispondenza: NON_CLASSIFICATO. */
  | "unclassified";

export type Evaluation =
  | { readonly outcome: "correct" }
  | {
      readonly outcome: "wrong";
      /** Codice da salvare nel registro dei tentativi. */
      readonly error: ErrorCode | typeof UNCLASSIFIED;
      readonly cause: WrongCause;
      /** L'abilità e il passaggio (da 1) in cui nasce l'errore, se la risposta sbagliata prevista li dice. Non si salvano: si ricavano rigenerando l'esercizio. */
      readonly part?: SkillCode;
      readonly step?: number;
      /** Il secondo errore, quando la risposta è quella di chi ne fa due insieme. Non si salva. */
      readonly also?: ErrorCode;
      /** La spiegazione dell'errore scritta per questo esercizio, se c'è: prende il posto di quella del catalogo. */
      readonly note?: RichText;
      /** Messaggio specifico (quale forma serve, «valore giusto, ma serve la forma esatta»). */
      readonly message?: string;
    }
  /** Risposta non data («Non lo so»). */
  | { readonly outcome: "skipped" }
  /** Testo non interpretabile o incompleto: non si registra, si chiede ad Andrea di correggerlo. */
  | { readonly outcome: "invalid"; readonly message: string; readonly position?: number };
