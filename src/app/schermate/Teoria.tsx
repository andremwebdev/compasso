// Sezione Teoria (specifica, sezione 3): volume → modulo → lezione, con lo stato di ogni lezione.
// Le lezioni previste dalle scalette ma non ancora scritte compaiono come «in arrivo». C'è anche il
// glossario, con i termini definiti dalle lezioni scritte, i simboli e la ricerca.

import { signal } from "@preact/signals";
import { Fragment } from "preact";
import { isLessonCode, type ModuleCode } from "../../codici";
import { findModule, findVolume, programme, skillsOfModule } from "../../contenuti/programma";
import type { TrackId } from "../../dati";
import { SYMBOL_GROUPS, SYMBOLS, type SymbolEntry, type SymbolGroup } from "../../glossario/symbols";
import { BackButton, GroupTitle, MasteryBadge, SearchField, Tabs } from "../componenti/Common";
import { RichText } from "../componenti/RichText";
import { openReference } from "../componenti/ReferenceSheet";
import { glossaryEntries, searchGlossary, type GlossaryEntry } from "../lezione/glossary";
import { generatorsOfModule, groupLevel, isWritten, knownModules, lessonState, lessonTitle } from "../programma";
import { checks, masteries, open } from "../state";
import { canCheckModule, knownCheckPlan } from "./checks";
import { provedTheorems } from "./Dimostrazioni";

/** Quante lezioni di un gruppo sono scritte e quante completate. */
function counts(lessons: readonly { code: string }[]): { total: number; written: number; done: number } {
  const states = lessons.map((lesson) => (isWritten(lesson.code) ? lessonState(lesson.code) : "in arrivo"));
  return { total: lessons.length, written: states.filter((s) => s !== "in arrivo").length, done: states.filter((s) => s === "completata").length };
}

export function TeoriaHome() {
  return (
    <section class="section" aria-labelledby="section-title">
      <h1 id="section-title">Teoria</h1>
      {programme.map((volume) => {
        const lessons = volume.modules.flatMap((module) => module.lessons);
        const c = counts(lessons);
        const skills = volume.modules.flatMap((module) => skillsOfModule(module.code));
        return (
          <button key={volume.code} type="button" class="card card-link" onClick={() => open({ kind: "volume", code: volume.code })}>
            <span class="eyebrow">
              Volume {volume.code.slice(1)} · {volume.modules.length} moduli
            </span>
            <span class="card-title">{volume.title}</span>
            <span class="card-text">
              {c.written} lezioni scritte su {c.total} · {c.done} completate
            </span>
            <MasteryBadge level={groupLevel(skills, masteries.value)} />
          </button>
        );
      })}
      <button type="button" class="card card-link" onClick={() => open({ kind: "glossary" })}>
        <span class="eyebrow">Glossario</span>
        <span class="card-title">Termini e simboli</span>
        <span class="card-text">
          {glossaryEntries.length} termini delle lezioni, {SYMBOLS.length} simboli matematici
        </span>
      </button>
      <button type="button" class="card card-link" onClick={() => open({ kind: "proofs" })}>
        <span class="eyebrow">Dimostrazioni</span>
        <span class="card-title">Le dimostrazioni complete</span>
        <span class="card-text">{provedTheorems.length} teoremi delle lezioni, da rileggere passaggio per passaggio</span>
      </button>
    </section>
  );
}

export function VolumeView({ code }: { code: TrackId }) {
  const volume = findVolume(code);
  const known = knownModules();
  if (!volume) return null;
  return (
    <section class="section">
      <BackButton label="Teoria" />
      <header class="lesson-header">
        <p class="eyebrow">Volume {code.slice(1)}</p>
        <h1>{volume.title}</h1>
      </header>
      {volume.modules.map((module) => {
        const c = counts(module.lessons);
        return (
          <button key={module.code} type="button" class="card card-link" onClick={() => open({ kind: "module", code: module.code })}>
            <span class="eyebrow">{module.code}</span>
            <span class="card-title">{module.title}</span>
            <span class="card-text">
              {c.written === 0 ? `${c.total} lezioni in arrivo` : `${c.written} lezioni scritte su ${c.total} · ${c.done} completate`}
            </span>
            <span class="row-between">
              <MasteryBadge level={groupLevel(skillsOfModule(module.code), masteries.value)} />
              {known.has(module.code) && <span class="tag">Lo so già</span>}
            </span>
          </button>
        );
      })}
    </section>
  );
}

export function ModuleView({ code }: { code: ModuleCode }) {
  const module = findModule(code);
  if (!module) return null;
  const known = knownModules().has(code);
  const lastCheck = [...checks.value].reverse().find((check) => check.module === code);
  const canCheck = canCheckModule(code);
  return (
    <section class="section">
      <BackButton label={`Volume ${code.slice(1, 2)}`} fallback={{ kind: "volume", code: code.slice(0, 2) as TrackId }} />
      <header class="lesson-header">
        <p class="eyebrow">{code}</p>
        <h1>{module.title}</h1>
        {!module.approved && <p class="muted">Scaletta ancora da approvare: titoli e lezioni possono cambiare.</p>}
      </header>

      <GroupTitle>Lezioni</GroupTitle>
      {module.lessons.map((lesson) => {
        const state = isWritten(lesson.code) ? lessonState(lesson.code) : "in arrivo";
        const body = (
          <>
            <span class="eyebrow">
              {lesson.code} · {lesson.minutes} min
            </span>
            <span class="card-title">{lessonTitle(lesson.code)}</span>
            <span class="status">
              <span class={`state-mark state-${state.replace(" ", "-")}`} aria-hidden="true" /> {state === "in arrivo" ? "In arrivo" : state[0]?.toUpperCase() + state.slice(1)}
            </span>
          </>
        );
        return isWritten(lesson.code) ? (
          <button key={lesson.code} type="button" class="card card-link" onClick={() => open({ kind: "lesson", code: lesson.code })}>
            {body}
          </button>
        ) : (
          <div key={lesson.code} class="card card-coming" aria-disabled="true">
            {body}
          </div>
        );
      })}

      <GroupTitle>Lo so già</GroupTitle>
      <div class="card">
        {known ? (
          <p class="card-text">
            <span aria-hidden="true">✓</span> Controllo superato: le abilità del modulo partono da «consolidato» e sono nel ripasso.
          </p>
        ) : (
          <p class="card-text">Se questo modulo lo sai già, un controllo rapido di 5 esercizi te lo fa saltare. Le lezioni restano aperte.</p>
        )}
        {lastCheck && !lastCheck.passed && <p class="muted">L'ultimo controllo non è stato superato: guarda le lezioni indicate e riprova quando vuoi.</p>}
        {canCheck ? (
          <button type="button" class="button" onClick={() => open({ kind: "practice", plan: knownCheckPlan(code), key: `check-${Date.now()}` })}>
            {known ? "Rifai il controllo" : "Lo so già"}
          </button>
        ) : (
          <p class="muted">Il controllo arriva quando il modulo ha i suoi esercizi.</p>
        )}
      </div>
    </section>
  );
}

// ───────────────────────────── glossario ─────────────────────────────

const GLOSSARY_TABS = [
  { id: "termini", label: "Termini" },
  { id: "simboli", label: "Simboli" },
] as const;

/** Linguetta e ricerca restano come sono quando si apre una lezione e poi si torna. */
const glossaryTab = signal<(typeof GLOSSARY_TABS)[number]["id"]>("termini");
const glossaryQuery = signal("");

export function GlossaryView() {
  const query = glossaryQuery.value;
  return (
    <section class="section">
      <BackButton label="Teoria" />
      <header class="lesson-header">
        <h1>Glossario</h1>
        <p class="muted">Che cosa vuol dire un termine, come si legge un simbolo. Tocca una voce per la spiegazione.</p>
      </header>
      <SearchField value={query} onChange={(text) => (glossaryQuery.value = text)} label="Cerca un termine o un simbolo" />
      {query.trim() !== "" ? (
        <GlossaryResults query={query} />
      ) : (
        <>
          <Tabs tabs={GLOSSARY_TABS} current={glossaryTab.value} onChange={(id) => (glossaryTab.value = id)} label="Parti del glossario" />
          {glossaryTab.value === "termini" ? (
            <TermRows entries={glossaryEntries} />
          ) : (
            (Object.keys(SYMBOL_GROUPS) as SymbolGroup[]).map((group) => (
              <Fragment key={group}>
                <GroupTitle>{SYMBOL_GROUPS[group]}</GroupTitle>
                <SymbolRows symbols={SYMBOLS.filter((symbol) => symbol.group === group)} />
              </Fragment>
            ))
          )}
        </>
      )}
    </section>
  );
}

function GlossaryResults({ query }: { query: string }) {
  const { symbols, terms, theorems } = searchGlossary(query);
  if (symbols.length + terms.length + theorems.length === 0) {
    return (
      <p class="muted" role="status">
        Niente per «{query.trim()}». Prova con una parola sola, o con l'inizio della parola.
      </p>
    );
  }
  return (
    <>
      {symbols.length > 0 && <GroupTitle>Simboli</GroupTitle>}
      {symbols.length > 0 && <SymbolRows symbols={symbols} />}
      {terms.length > 0 && <GroupTitle>Termini</GroupTitle>}
      {terms.length > 0 && <TermRows entries={terms} />}
      {theorems.length > 0 && <GroupTitle>Teoremi</GroupTitle>}
      {theorems.length > 0 && (
        <div class="list">
          {theorems.map((theorem) => (
            <ReferenceRow key={theorem.id} target={theorem.id} name={theorem.name} place={theorem.lesson} />
          ))}
        </div>
      )}
    </>
  );
}

/** Una voce del glossario: un tocco apre la sua scheda (il testo si legge dalla lezione in quel momento). */
function ReferenceRow({ target, name, place, latex }: { target: string; name: string; place: string; latex?: string }) {
  return (
    <button type="button" class="list-row" onClick={() => openReference(target)}>
      {latex !== undefined && <RichText text={`$${latex}$`} inline class="symbol" />}
      <span class="list-row-name">{name}</span>
      <span class="muted-inline">{place}</span>
    </button>
  );
}

const TermRows = ({ entries }: { entries: readonly GlossaryEntry[] }) => (
  <div class="list">
    {entries.map((entry) => (
      <ReferenceRow key={entry.term} target={entry.term} name={entry.name} place={entry.lesson} />
    ))}
  </div>
);

const SymbolRows = ({ symbols }: { symbols: readonly SymbolEntry[] }) => (
  <div class="list">
    {symbols.map((symbol) => (
      <ReferenceRow key={symbol.code} target={symbol.code} name={symbol.name} place={isLessonCode(symbol.lesson) ? symbol.lesson : `Volume ${symbol.lesson.slice(1)}`} latex={symbol.latex} />
    ))}
  </div>
);
