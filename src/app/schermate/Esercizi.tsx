// Sezione Esercizi (specifica, sezione 3): tre schede. Esercizi: scelta di argomento (volume, modulo,
// lezione o abilità), difficoltà (automatica o un livello delle abilità scelte) e quantità, ripasso misto su più moduli,
// controllo «Lo so già» del modulo scelto. Flashcard: ripasso a scelta. Dimostrazioni: le tre modalità.

import { signal } from "@preact/signals";
import { useState } from "preact/hooks";
import type { GeneratorCode, LessonCode, ModuleCode, SkillCode } from "../../codici";
import { findModule, lessonOfSkill, programme } from "../../contenuti/programma";
import { cardSchedules, dueCards } from "../../dati";
import { findGeneratorInfo, generatorInfos as generators, type GeneratorInfo } from "../../generatori";
import { contentIndex } from "../../moduli/indice";
import { modulesWithLessons, WithModules } from "../caricamento";
import { Choice, GroupTitle, Tabs } from "../componenti/Common";
import { difficultyOptions, levelLabel, withDifficulty, type Difficulty } from "../difficolta";
import { allProofs } from "../ripasso/cards";
import { DRILL_MODES } from "../ripasso/drill";
import { eligibleGenerators, generatorsOfModule, isWritten, knownModules, lessonCovered, lessonTitle } from "../programma";
import { lessonProgress, open, reviews, saveSeries, seriesSession, today, type PracticeItem, type PracticePlan } from "../state";
import { canCheckModule, knownCheckPlan } from "./checks";
import { nextPosition } from "./Practice";

type ExerciseTab = "esercizi" | "flashcard" | "dimostrazioni";
/** La scheda aperta resta quella anche tornando indietro da una serie. */
const currentTab = signal<ExerciseTab>("esercizi");

const TABS: readonly { id: ExerciseTab; label: string }[] = [
  { id: "esercizi", label: "Esercizi" },
  { id: "flashcard", label: "Flashcard" },
  { id: "dimostrazioni", label: "Dimostrazioni" },
];

export function Esercizi() {
  return (
    <section class="section" aria-labelledby="section-title">
      <h1 id="section-title">Esercizi</h1>
      <OpenSeries />
      <Tabs tabs={TABS} current={currentTab.value} onChange={(id) => (currentTab.value = id)} label="Tipo di ripasso" />
      {currentTab.value === "esercizi" && <ExerciseChooser />}
      {currentTab.value === "flashcard" && <FlashcardChooser />}
      {currentTab.value === "dimostrazioni" && <ProofChooser />}
    </section>
  );
}

// ───────────────────────────── Serie in corso ─────────────────────────────

/** La serie lasciata a metà: da dove si riparte, e i pulsanti per riprenderla o chiuderla. */
function OpenSeries() {
  const series = seriesSession.value;
  // Un generatore che non c'è più (l'app è cambiata): la serie non si può riprendere.
  if (!series || !series.plan.items.every((item) => findGeneratorInfo(item.generator))) return null;
  const { plan, results } = series;
  const total = plan.endless ? "" : ` di ${plan.items.length}`;
  return (
    <div class="card">
      <span class="card-title">Serie in corso</span>
      <p class="card-text">
        {plan.title}: esercizio {nextPosition(series)}
        {total}.{results.length > 0 && ` Finora ${results.filter((result) => result.outcome === "correct").length} giuste su ${results.length}.`}
      </p>
      <div class="exercise-actions">
        <button type="button" class="button button-primary" onClick={() => open({ kind: "practice", plan, key: series.id })}>
          Riprendi
        </button>
        <button type="button" class="button" onClick={() => saveSeries(null)}>
          Chiudi la serie
        </button>
      </div>
    </div>
  );
}

// ───────────────────────────── Esercizi ─────────────────────────────

const QUANTITIES: readonly { value: number; label: string }[] = [
  { value: 5, label: "5" },
  { value: 10, label: "10" },
  { value: 20, label: "20" },
];

/** Mescola un elenco (il caso dell'app: qui non serve il seme). */
function shuffle<T>(items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return out;
}

/**
 * Gli esercizi di una serie: i generatori a turno (mescolati a ogni giro, così due esercizi di fila
 * sono di tipo diverso quando si può), al livello scelto o con la difficoltà automatica. Con un livello
 * fisso le abilità che non ce l'hanno restano fuori.
 */
export function seriesItems(pool: readonly GeneratorInfo[], count: number, difficulty: Difficulty): PracticeItem[] {
  const items: PracticeItem[] = [];
  const usable = withDifficulty(pool, difficulty);
  while (items.length < count && usable.length > 0) {
    for (const generator of shuffle(usable)) {
      if (items.length >= count) break;
      items.push({ generator: generator.code, level: difficulty });
    }
  }
  return items;
}

/** I moduli che hanno almeno un generatore. */
const modulesWithExercises = (): { code: ModuleCode; title: string }[] =>
  programme.flatMap((volume) => volume.modules.filter((module) => generatorsOfModule(module.code).length > 0).map((module) => ({ code: module.code, title: module.title })));

function startPlan(plan: PracticePlan): void {
  open({ kind: "practice", plan, key: `${plan.title}-${Date.now()}` });
}

function ExerciseChooser() {
  const withExercises = modulesWithExercises();
  const [volume, setVolume] = useState<string>(programme[0]?.code ?? "V1");
  const modules = withExercises.filter((module) => module.code.startsWith(`${volume}.`));
  const [module, setModule] = useState<string>("");
  const chosenModule = (modules.find((m) => m.code === module) ?? modules[0])?.code;
  const moduleGenerators = chosenModule ? generatorsOfModule(chosenModule) : [];
  // Dentro il modulo: tutto il modulo, oppure una lezione, oppure un'abilità.
  const [topic, setTopic] = useState<string>("tutto");
  const lessons = [...new Set(moduleGenerators.map((g) => g.lesson))];
  const pool = topic === "tutto" ? moduleGenerators : moduleGenerators.filter((g) => g.lesson === topic || g.skill === topic);
  // Solo i livelli che l'argomento ha: se cambiando argomento quello scelto non c'è più, si torna ad «Automatica».
  const difficulties = difficultyOptions(pool);
  const [wanted, setDifficulty] = useState<Difficulty>("auto");
  const difficulty = difficulties.some((option) => option.value === wanted) ? wanted : "auto";
  const [quantity, setQuantity] = useState(10);
  // Il livello più alto è in pochi moduli: se l'argomento scelto non ce l'ha si dice dove trovarlo.
  const hardest = difficulties.some((option) => option.value === 5) ? [] : modulesAt(withExercises, 5);

  return (
    <>
      <div class="card">
        <span class="card-title">Scegli l'argomento</span>
        <label class="field-label" for="scelta-volume">
          Volume
        </label>
        <select
          id="scelta-volume"
          class="select"
          value={volume}
          onChange={(event) => {
            setVolume((event.target as HTMLSelectElement).value);
            setModule("");
            setTopic("tutto");
          }}
        >
          {programme.map((v) => (
            <option key={v.code} value={v.code}>
              {v.title}
            </option>
          ))}
        </select>
        {modules.length === 0 ? (
          <p class="muted">Questo volume non ha ancora esercizi.</p>
        ) : (
          <>
            <label class="field-label" for="scelta-modulo">
              Modulo
            </label>
            <select
              id="scelta-modulo"
              class="select"
              value={chosenModule}
              onChange={(event) => {
                setModule((event.target as HTMLSelectElement).value);
                setTopic("tutto");
              }}
            >
              {modules.map((m) => (
                <option key={m.code} value={m.code}>
                  {m.code} · {m.title}
                </option>
              ))}
            </select>
            <label class="field-label" for="scelta-argomento">
              Lezione o abilità
            </label>
            <select id="scelta-argomento" class="select" value={topic} onChange={(event) => setTopic((event.target as HTMLSelectElement).value)}>
              <option value="tutto">Tutto il modulo</option>
              {lessons.map((lesson) => (
                <option key={lesson} value={lesson}>
                  Lezione: {lessonTitle(lesson)}
                </option>
              ))}
              {moduleGenerators.map((g) => (
                <option key={g.code} value={g.skill}>
                  Abilità: {g.title}
                </option>
              ))}
            </select>
            <span class="field-label">Difficoltà</span>
            <Choice options={difficulties} value={difficulty} onChange={setDifficulty} label="Difficoltà" />
            <p class="muted">Automatica: parte dalla tua padronanza, scende dopo due errori di fila, sale dopo tre risposte giuste di fila.</p>
            {hardest[0] && (
              <p class="muted">
                Il livello {levelLabel(5)} c'è solo in {hardest.map((m) => `«${m.title}»`).join(", ")}.{" "}
                {hardest.length === 1 && (
                  <button
                    type="button"
                    class="link"
                    onClick={() => {
                      const target = hardest[0] as { code: ModuleCode };
                      setVolume(target.code.slice(0, 2));
                      setModule(target.code);
                      setTopic("tutto");
                      setDifficulty(5);
                    }}
                  >
                    Passa a questo modulo
                  </button>
                )}
              </p>
            )}
            <span class="field-label">Quantità</span>
            <Choice options={QUANTITIES} value={quantity} onChange={setQuantity} label="Quantità" />
            <div class="exercise-actions">
              <button
                type="button"
                class="button button-primary"
                disabled={pool.length === 0}
                onClick={() =>
                  startPlan({
                    title: topic === "tutto" ? (findModule(chosenModule ?? "")?.title ?? "Esercizi") : pool.length === 1 ? (pool[0]?.title ?? "Esercizi") : lessonTitle(topic as LessonCode),
                    items: seriesItems(pool, quantity, difficulty),
                    endless: false,
                    context: "esercizi",
                    lesson: null,
                    check: null,
                  })
                }
              >
                Inizia
              </button>
              {chosenModule && canCheckModule(chosenModule) && (
                <button type="button" class="button" onClick={() => open({ kind: "practice", plan: knownCheckPlan(chosenModule), key: `check-${Date.now()}` })}>
                  Lo so già
                </button>
              )}
            </div>
            {chosenModule && knownModules().has(chosenModule) && <p class="muted">Questo modulo è già segnato «Lo so già».</p>}
          </>
        )}
      </div>
      <MixedReview modules={withExercises} />
      <SkillList />
    </>
  );
}

/** I moduli che hanno almeno un'abilità alla difficoltà scelta. */
const modulesAt = <T extends { readonly code: ModuleCode }>(modules: readonly T[], difficulty: Difficulty): readonly T[] =>
  modules.filter((module) => withDifficulty(generatorsOfModule(module.code), difficulty).length > 0);

/** Ripasso misto: esercizi da più moduli, mescolati, per allenarsi a riconoscere che esercizio si ha davanti. */
function MixedReview({ modules }: { modules: readonly { code: ModuleCode; title: string }[] }) {
  const [chosen, setChosen] = useState<ReadonlySet<ModuleCode>>(new Set());
  const [quantity, setQuantity] = useState(10);
  const [difficulty, setDifficulty] = useState<Difficulty>("auto");
  // Si vedono solo i moduli che hanno il livello: per questo la difficoltà sta sopra l'elenco. Se ce l'ha uno
  // solo (il «5 · sfida», oggi, è solo in V1.M15) basta quello: chiederne un secondo non servirebbe a niente.
  const available = modulesAt(modules, difficulty);
  const only = available.length === 1 ? available[0] : undefined;
  const picked = only ? [only] : available.filter((m) => chosen.has(m.code));
  const enough = picked.length >= (only ? 1 : 2);
  const all = picked.flatMap((m) => generatorsOfModule(m.code));
  // Con la difficoltà automatica sceglie l'app: i composti aspettano la loro lezione. Con un livello
  // fisso (il «4 · TOL» per allenarsi al test) sceglie Andrea, ed entrano tutti.
  const pool = difficulty === "auto" ? eligibleGenerators(all) : all;
  const waiting = pool.length < all.length;
  return (
    <div class="card">
      <span class="card-title">Ripasso misto</span>
      <p class="card-text">Esercizi da più moduli, mescolati: il tipo di esercizio non te lo dice nessuno.</p>
      <span class="field-label">Difficoltà</span>
      <Choice options={difficultyOptions(generators)} value={difficulty} onChange={setDifficulty} label="Difficoltà del ripasso misto" />
      {difficulty !== "auto" && !only && <p class="muted">Le abilità che non hanno il livello {levelLabel(difficulty)} restano fuori.</p>}
      <span class="field-label">Moduli</span>
      {only && difficulty !== "auto" ? (
        <p class="muted">
          Il livello {levelLabel(difficulty)} c'è solo in «{only.title}»: basta questo modulo.
        </p>
      ) : (
        available.map((m) => (
          <label key={m.code} class="check-row">
            <input
              type="checkbox"
              checked={picked.includes(m)}
              onChange={(event) => {
                const next = new Set(chosen);
                if ((event.target as HTMLInputElement).checked) next.add(m.code);
                else next.delete(m.code);
                setChosen(next);
              }}
            />
            <span>
              {m.title} <span class="muted-inline">{m.code}</span>
            </span>
          </label>
        ))
      )}
      <span class="field-label">Quantità</span>
      <Choice options={QUANTITIES} value={quantity} onChange={setQuantity} label="Quantità del ripasso misto" />
      <button
        type="button"
        class="button button-primary"
        disabled={!enough || pool.length === 0}
        onClick={() => startPlan({ title: "Ripasso misto", items: seriesItems(pool, quantity, difficulty), endless: false, context: "esercizi", lesson: null, check: null })}
      >
        Inizia il ripasso misto
      </button>
      {!enough && <p class="muted">Scegli almeno due moduli.</p>}
      {waiting && <p class="muted">Gli esercizi composti entrano dopo aver completato la loro lezione, oppure se scegli tu il livello.</p>}
    </div>
  );
}

/** Tutte le abilità con un generatore, per allenarsi su una sola senza fine. */
function SkillList() {
  return (
    <>
      <GroupTitle>Tutte le abilità</GroupTitle>
      <div class="list">
        {generators.map((generator) => (
          <button
            key={generator.code}
            type="button"
            class="list-row"
            onClick={() => startPlan({ title: generator.title, items: [{ generator: generator.code, level: "auto" }], endless: true, context: "esercizi", lesson: null, check: null })}
          >
            <span>{generator.title}</span>
            <span class="muted-inline">{generator.skill}</span>
          </button>
        ))}
      </div>
    </>
  );
}

/** Una serie su un'abilità, con la difficoltà automatica (usata da «Allenati su questo» e dalla padronanza). */
export function skillPlan(skill: SkillCode, generator: GeneratorCode, title: string): PracticePlan {
  return { title, items: Array.from({ length: 5 }, () => ({ generator, level: "auto" as const })), endless: false, context: "esercizi", lesson: lessonOfSkill(skill)?.code ?? null, check: null };
}


// ───────────────────────────── Flashcard ─────────────────────────────

/** Le flashcard di ogni lezione scritta, dall'indice (senza caricare i moduli). */
const lessonCards = contentIndex.flatMap((module) => module.lessons.filter((lesson) => lesson.cards.length > 0).map((lesson) => ({ lesson: lesson.code, cards: lesson.cards })));

/**
 * Le flashcard da ripassare oggi: quelle delle lezioni completate e, dei moduli «Lo so già», quelle già viste almeno una volta.
 */
export function dueFlashcards(): string[] {
  const schedules = cardSchedules(reviews.value);
  const known = knownModules();
  const ready = lessonCards.flatMap(({ lesson, cards }) => {
    if (lessonProgress.value[lesson]?.completed) return cards;
    return lessonCovered(lesson, known) ? cards.filter((card) => schedules.has(card)) : [];
  });
  return dueCards(ready, schedules, today());
}

/**
 * Le flashcard mai viste dei moduli «Lo so già». Tutte insieme sarebbero centinaia, davanti a quelle delle lezioni nuove:
 * riempiono solo il tempo del ripasso che avanza.
 */
export function spareFlashcards(): string[] {
  const schedules = cardSchedules(reviews.value);
  const known = knownModules();
  return lessonCards.flatMap(({ lesson, cards }) => (!lessonProgress.value[lesson]?.completed && lessonCovered(lesson, known) ? cards.filter((card) => !schedules.has(card)) : []));
}

function FlashcardChooser() {
  const due = dueFlashcards();
  const spare = spareFlashcards().length;
  if (lessonCards.length === 0) return <p class="muted">Le flashcard arrivano con le lezioni.</p>;
  return (
    <>
      <div class="card">
        <span class="card-title">In scadenza</span>
        <p class="card-text">
          {due.length === 0 ? "Nessuna flashcard da ripassare oggi." : `${due.length} da ripassare oggi, dalle lezioni completate.`} Le flashcard compaiono anche nel ripasso di Oggi.
          {spare > 0 && ` Altre ${spare}, dei moduli segnati «Lo so già», arrivano un po' alla volta, quando nel ripasso avanza tempo.`}
        </p>
        <button type="button" class="button button-primary" disabled={due.length === 0} onClick={() => open({ kind: "flashcards", title: "Flashcard in scadenza", cards: due })}>
          Ripassa
        </button>
      </div>
      <GroupTitle>Per lezione</GroupTitle>
      <div class="list">
        {lessonCards.map(({ lesson, cards: ofLesson }) => {
          return (
            <button key={lesson} type="button" class="list-row" onClick={() => open({ kind: "flashcards", title: lessonTitle(lesson), cards: ofLesson })}>
              <span>{lessonTitle(lesson)}</span>
              <span class="muted-inline">{ofLesson.length} flashcard</span>
            </button>
          );
        })}
      </div>
    </>
  );
}

// ───────────────────────────── Dimostrazioni ─────────────────────────────

/** Le dimostrazioni sono dentro le lezioni: servono i moduli che ne hanno. */
function ProofChooser() {
  return <WithModules modules={modulesWithLessons}>{() => <ProofList />}</WithModules>;
}

function ProofList() {
  const proofs = allProofs();
  if (proofs.length === 0) {
    return (
      <div class="card">
        <span class="card-title">In arrivo</span>
        <p class="card-text">
          Le dimostrazioni interattive compaiono qui quando sono scritte le lezioni con i teoremi dimostrati (le prime nei moduli di Analisi). Per ognuna: riordina i passaggi, trova
          quello sbagliato, completa quello mancante.
        </p>
      </div>
    );
  }
  return (
    <div class="list">
      {proofs.map((proof) => (
        <button key={proof.theorem} type="button" class="list-row" onClick={() => open({ kind: "proof", lesson: proof.lesson, theorem: proof.theorem })}>
          <span>{proof.name}</span>
          <span class="muted-inline">{isWritten(proof.lesson) ? proof.theorem : ""}</span>
        </button>
      ))}
      <p class="muted">Modalità: {DRILL_MODES.map((mode) => mode.label).join(", ")}.</p>
    </div>
  );
}
