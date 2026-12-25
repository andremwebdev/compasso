// Teoria → Dimostrazioni: tutti i teoremi dimostrati nelle lezioni, con la dimostrazione completa da rileggere.
// Gli esercizi sulle dimostrazioni (riordina, trova l'errore, completa) stanno in Ripasso.tsx.

import { signal } from "@preact/signals";
import { Fragment } from "preact";
import { useMemo } from "preact/hooks";
import { moduleOf, type ModuleCode, type TheoremCode } from "../../codici";
import { loadLesson } from "../../contenuti";
import { findModule } from "../../contenuti/programma";
import { WithModules } from "../caricamento";
import { BackButton, GroupTitle, SearchField } from "../componenti/Common";
import { RichText } from "../componenti/RichText";
import { referenceLesson, searchGlossary, theoremEntries, type TheoremEntry } from "../lezione/glossary";
import { ProofText } from "../lezione/proof";
import { proofsOfLesson } from "../ripasso/cards";
import { open } from "../state";

/** I teoremi di cui una lezione scritta ha la dimostrazione, in ordine di programma. */
export const provedTheorems: readonly TheoremEntry[] = theoremEntries.filter((theorem) => theorem.proved);

/** La ricerca resta com'è quando si legge una dimostrazione e poi si torna all'elenco. */
const proofQuery = signal("");

export function ProofsView() {
  const query = proofQuery.value;
  const found = query.trim() === "" ? provedTheorems : searchGlossary(query).theorems.filter((theorem) => theorem.proved);
  const modules = [...new Set(found.map((theorem) => moduleOf(theorem.id)))];
  return (
    <section class="section">
      <BackButton label="Teoria" />
      <header class="lesson-header">
        <h1>Dimostrazioni</h1>
        <p class="muted">Le dimostrazioni delle lezioni, complete: ogni passaggio con il suo perché. Per allenarti, da ogni dimostrazione si va ai suoi esercizi.</p>
      </header>
      <SearchField value={query} onChange={(text) => (proofQuery.value = text)} label="Cerca un teorema" />
      {found.length === 0 && (
        <p class="muted" role="status">
          Nessun teorema dimostrato per «{query.trim()}».
        </p>
      )}
      {modules.map((code) => (
        <Fragment key={code}>
          <GroupTitle>{findModule(code)?.title ?? code}</GroupTitle>
          <TheoremRows theorems={found.filter((theorem) => moduleOf(theorem.id) === (code as ModuleCode))} />
        </Fragment>
      ))}
    </section>
  );
}

const TheoremRows = ({ theorems }: { theorems: readonly TheoremEntry[] }) => (
  <div class="list">
    {theorems.map((theorem) => (
      <button key={theorem.id} type="button" class="list-row" onClick={() => open({ kind: "proof-text", theorem: theorem.id })}>
        <span class="list-row-name">{theorem.name}</span>
        <span class="muted-inline">{theorem.lesson}</span>
      </button>
    ))}
  </div>
);

/** La dimostrazione completa di un teorema (il testo sta nella sua lezione, che va caricata). */
export function ProofTextScreen({ theorem }: { theorem: TheoremCode }) {
  return <WithModules modules={[moduleOf(theorem)]}>{() => <FullProof theorem={theorem} />}</WithModules>;
}

function FullProof({ theorem }: { theorem: TheoremCode }) {
  const lesson = referenceLesson(theorem);
  const proof = useMemo(() => {
    const source = lesson ? loadLesson(lesson) : null;
    return source ? proofsOfLesson(source).find((entry) => entry.theorem === theorem) : undefined;
  }, [lesson, theorem]);
  const back = <BackButton label="Dimostrazioni" fallback={{ kind: "proofs" }} />;
  if (!proof) {
    return (
      <section class="section">
        {back}
        <p>Questa dimostrazione non esiste ancora.</p>
      </section>
    );
  }
  return (
    <section class="section">
      {back}
      <header class="lesson-header">
        <p class="eyebrow">
          {proof.theorem} · {proof.lesson}
        </p>
        <h1>{proof.name}</h1>
      </header>
      <div class="box box-theorem">
        <p class="box-label">Teorema</p>
        <RichText text={proof.statement} />
      </div>
      <ProofText intro={proof.intro} steps={proof.steps} />
      <div class="exercise-actions">
        <button type="button" class="button button-primary" onClick={() => open({ kind: "proof", lesson: proof.lesson, theorem: proof.theorem }, "esercizi")}>
          Allenati su questa dimostrazione
        </button>
        <button type="button" class="button" onClick={() => open({ kind: "lesson", code: proof.lesson }, "teoria")}>
          Apri la lezione
        </button>
      </div>
    </section>
  );
}
