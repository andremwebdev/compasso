// La pagina iniziale della sezione Test (specifica, sezione 8): comincia o riprende la simulazione del
// TOL, riapre l'analisi dell'ultima. Mini-test e storico sono ancora «in arrivo».

import { useState } from "preact/hooks";
import { findGenerator, generatorInfos } from "../../generatori";
import { EngineError } from "../../motore/errors";
import { ensureModules } from "../../moduli/caricamento";
import { examModules, EXAM_QUESTIONS } from "../simulazione/areas";
import { examResult, lastExamGenerators, lastExamId, pointsText, tolText } from "../simulazione/analysis";
import { composeExam, type ExamPick } from "../simulazione/compose";
import { answeredCount, EXAM_MINUTES, newExam, remainingMillis } from "../simulazione/session";
import { attempts, dataLoaded, examSession, newId, open, randomSeed, saveExamSession } from "../state";
import { ExamClock, useNow } from "./Simulazione";

/** Compone una prova nuova; se un seme non riempie tutte le aree (rarissimo) ne prova un altro. */
function freshExam(): ExamPick[] {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return composeExam(randomSeed(), { infos: generatorInfos, find: findGenerator }, lastExamGenerators(attempts.value));
    } catch (error) {
      if (!(error instanceof EngineError) || attempt >= 5) throw error;
    }
  }
}

export function Test() {
  const lastId = lastExamId(attempts.value);
  const last = lastId ? examResult(attempts.value, lastId) : null;
  return (
    <section class="section" aria-labelledby="section-title">
      <h1 id="section-title">Test</h1>
      {examSession.value ? <RunningExam /> : <NewExam />}
      {last && (
        <button type="button" class="card card-link" onClick={() => open({ kind: "exam-result", id: last.id })}>
          <span class="eyebrow">Ultima simulazione · {new Date(last.at).toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" })}</span>
          <span class="card-title">
            {pointsText(last.total.quarters)} su {last.total.questions}
          </span>
          <span class="card-text">{tolText(last.total.quarters)} punti sul totale del TOL. Tocca per rivedere analisi e soluzioni.</span>
        </button>
      )}
      <div class="card card-coming">
        <span class="eyebrow">In arrivo</span>
        <span class="card-title">Mini-test di modulo</span>
        <span class="card-text">10 quesiti sulle abilità di un modulo, con il timer facoltativo.</span>
      </div>
      <div class="card card-coming">
        <span class="eyebrow">In arrivo</span>
        <span class="card-title">Storico dei punteggi</span>
        <span class="card-text">L'andamento delle simulazioni nel tempo, totale e per area.</span>
      </div>
      <p class="muted">Ogni tanto fai anche la Demo TOL ufficiale e gli esercizi del Politest: confrontarsi con i quesiti veri resta utile.</p>
    </section>
  );
}

function NewExam() {
  const [state, setState] = useState<"ready" | "preparing" | "failed">("ready");
  const start = async (): Promise<void> => {
    setState("preparing");
    try {
      await ensureModules(examModules);
      saveExamSession(newExam(newId(), Date.now(), freshExam()));
      open({ kind: "exam" });
    } catch {
      setState("failed");
    }
  };
  return (
    <div class="card">
      <span class="card-title">Simulazione del TOL</span>
      <span class="card-text">La sezione di logica, matematica e statistica, con le regole vere.</span>
      <ul class="exam-rules">
        <li>
          <strong>
            {EXAM_QUESTIONS} quesiti in {EXAM_MINUTES} minuti
          </strong>
          , cinque opzioni ciascuno. Il cronometro non si ferma, nemmeno se chiudi l'app.
        </li>
        <li>
          <strong>+1</strong> se è giusta, <strong>−0,25</strong> se è sbagliata, <strong>0</strong> se non rispondi.
        </li>
        <li>Puoi andare avanti e indietro e cambiare risposta fino alla consegna. Niente indizi né soluzioni prima.</li>
        <li>
          Segna <strong>«Dubbio»</strong> quando rispondi senza essere sicuro: alla fine vedi se ti è convenuto.
        </li>
      </ul>
      {state === "preparing" ? (
        <p class="muted loading" role="status">
          Preparo i quesiti…
        </p>
      ) : (
        <div class="exercise-actions">
          <button type="button" class="button button-primary" disabled={!dataLoaded.value} onClick={() => void start()}>
            Comincia la simulazione
          </button>
        </div>
      )}
      {state === "failed" && (
        <p class="answer-problem" role="alert">
          Non riesco a preparare la simulazione. Riprova.
        </p>
      )}
    </div>
  );
}

/** Una prova cominciata e non consegnata. */
function RunningExam() {
  const now = useNow();
  const [leaving, setLeaving] = useState(false);
  const exam = examSession.value;
  if (!exam) return null;
  const over = remainingMillis(exam, now) === 0;
  return (
    <div class="card">
      <span class="eyebrow">{over ? "Tempo finito" : "In corso"}</span>
      <span class="card-title">Simulazione del TOL</span>
      <span class="card-text">
        Risposte date: {answeredCount(exam)} su {exam.questions.length}.{" "}
        {over ? "Valgono le risposte date prima della fine." : <>Tempo rimasto: <ExamClock exam={exam} now={now} />. Il cronometro sta andando.</>}
      </span>
      {leaving ? (
        <div class="notice exam-confirm" role="alertdialog" aria-label="Conferma dell'abbandono">
          <p class="notice-title">Abbandonare la simulazione?</p>
          <p class="card-text">Le risposte date si perdono: niente punteggio e niente nel registro.</p>
          <div class="exercise-actions">
            <button type="button" class="button" onClick={() => setLeaving(false)}>
              No, resta
            </button>
            <button type="button" class="button" onClick={() => saveExamSession(null)}>
              Sì, abbandona
            </button>
          </div>
        </div>
      ) : (
        <div class="exercise-actions">
          <button type="button" class="button button-primary" onClick={() => open({ kind: "exam" })}>
            {over ? "Vedi il risultato" : "Riprendi"}
          </button>
          <button type="button" class="button" onClick={() => setLeaving(true)}>
            Abbandona
          </button>
        </div>
      )}
    </div>
  );
}
